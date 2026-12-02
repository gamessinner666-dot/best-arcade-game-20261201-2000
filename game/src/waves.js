import { nextRandom } from './state.js';
import { spawnPopup, spawnShards, spawnShockwave, triggerHitstop, triggerShake } from './scoring.js';
import { distPointToSegment } from './ribbon.js';

export function spawnWave(state, wave) {
  state.wave = wave;
  state.waveKills = 0;
  state.waveProgress = 0;
  state.waveBannerTimer = 1.6;
  state.spawnQueue = buildFormationSpawns(state, wave);
  state.waveQuota = state.spawnQueue.length;
}

export function fireRaijinBossPattern(state, boss, toPlayer) {
  const liveDrums = (boss.drums || []).filter((d) => d.alive).length;
  boss.patternStep = (boss.patternStep || 0) + 1;

  if (liveDrums >= 3) {
    const spokes = 12;
    const spin = boss.patternStep * 0.24;
    for (let i = 0; i < spokes; i++) {
      const a = spin + (Math.PI * 2 * i) / spokes;
      pushOrb(state, boss.x + Math.cos(a) * 58, boss.y + Math.sin(a) * 58, Math.cos(a) * 225, Math.sin(a) * 225, 10);
    }
    boss.fireTimer = 1.45;
    return;
  }

  if (liveDrums === 2) {
    const spokes = 10;
    const spin = boss.patternStep * 0.32;
    for (let i = 0; i < spokes; i++) {
      const a = spin + (Math.PI * 2 * i) / spokes;
      pushOrb(state, boss.x + Math.cos(a) * 56, boss.y + Math.sin(a) * 56, Math.cos(a) * 245, Math.sin(a) * 245, 10);
    }
    state.thunderLanes.push({
      x1: boss.x, y1: boss.y, angle: toPlayer, width: 34, telegraph: 0.72, active: 0.26, age: 0,
    });
    boss.fireTimer = 1.35;
    return;
  }

  const ringCount = 14;
  const gapAngle = toPlayer + Math.sin(boss.patternStep) * 0.4;
  for (let i = 0; i < ringCount; i++) {
    const a = (Math.PI * 2 * i) / ringCount;
    const diff = Math.abs(Math.atan2(Math.sin(a - gapAngle), Math.cos(a - gapAngle)));
    if (diff < 0.36) continue;
    pushOrb(state, boss.x + Math.cos(a) * 58, boss.y + Math.sin(a) * 58, Math.cos(a) * 260, Math.sin(a) * 260, 10.5);
  }
  boss.fireTimer = 1.15;
}

export function stepWaveAndEnemies(state, dt, audio) {
  if (state.waveBannerTimer > 0) state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
  updateWindSlipstreams(state, dt);

  if (state.spawnQueue.length > 0) {
    state.spawnTimer -= dt;
    const maxConcurrent = Math.min(13, 5 + state.wave);
    const activeCount = state.enemies.filter((e) => e.alive).length;
    if (state.spawnTimer <= 0 && activeCount < maxConcurrent) {
      const next = state.spawnQueue.shift();
      spawnEnemyEntity(state, next.kind, next.pos);
      state.spawnTimer = Math.max(0.4, 1.25 - state.wave * 0.08);
    }
  }

  const p = state.player;
  let nearestId = null;
  let nearestDist = Infinity;

  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.grazeCooldown > 0) e.grazeCooldown = Math.max(0, e.grazeCooldown - dt);
    if (e.shieldFlash > 0) e.shieldFlash = Math.max(0, e.shieldFlash - dt);

    if (e.telegraph > 0) {
      e.telegraph = Math.max(0, e.telegraph - dt);
      e.angle = Math.atan2(p.y - e.y, p.x - e.x);
      continue;
    }

    e.age += dt;
    updateEnemyMovement(state, e, dt);

    const dist = Math.hypot(e.x - p.x, e.y - p.y);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearestId = e.id;
    }

    if (p.alive && p.invuln <= 0 && dist <= p.radius + e.radius - 2) {
      handlePlayerHit(state, e, e.label, { x: (p.x + e.x) * 0.5, y: (p.y + e.y) * 0.5 }, audio);
      return;
    }

    if (e.kind === 'dragon' && e.segments && p.alive && p.invuln <= 0) {
      for (const seg of e.segments) {
        if (Math.hypot(seg.x - p.x, seg.y - p.y) <= p.radius + 14) {
          handlePlayerHit(state, e, 'MUKADE DRAGON-TRAIN', { x: seg.x, y: seg.y }, audio);
          return;
        }
      }
    }
  }

  for (let i = state.thunderLanes.length - 1; i >= 0; i--) {
    const lane = state.thunderLanes[i];
    lane.age += dt;
    if (lane.age >= lane.telegraph + lane.active) {
      state.thunderLanes.splice(i, 1);
      continue;
    }
    if (lane.age >= lane.telegraph && p.alive && p.invuln <= 0) {
      const x2 = lane.x1 + Math.cos(lane.angle) * 1400;
      const y2 = lane.y1 + Math.sin(lane.angle) * 1400;
      if (distPointToSegment(p.x, p.y, lane.x1, lane.y1, x2, y2) <= lane.width * 0.45 + p.radius) {
        handlePlayerHit(state, { id: 0, kind: 'raijin', x: p.x, y: p.y, radius: 24 }, 'RAIJIN THUNDER LANE', { x: p.x, y: p.y }, audio);
        return;
      }
    }
  }

  for (const proj of state.projectiles) {
    if (!proj.alive) continue;
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.age += dt;
    if (proj.x < -30 || proj.x > state.width + 30 || proj.y < 50 || proj.y > state.height + 30 || proj.age > 5.5) {
      proj.alive = false;
      continue;
    }
    const d = Math.hypot(proj.x - p.x, proj.y - p.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearestId = proj.id;
    }
    if (p.alive && p.invuln <= 0 && d <= p.radius + proj.radius - 1) {
      proj.alive = false;
      handlePlayerHit(state, proj, 'RAIJIN THUNDER ORB', { x: proj.x, y: proj.y }, audio);
      return;
    }
  }

  state.nearestThreatId = nearestId;
  state.nearestThreatDist = nearestDist;
  state.enemies = state.enemies.filter((e) => e.alive);
  state.projectiles = state.projectiles.filter((pr) => pr.alive);

  const remaining = state.spawnQueue.length + state.enemies.length;
  state.waveProgress = Math.max(0, Math.min(1, 1 - remaining / Math.max(1, state.waveQuota)));

  if (state.mode === 'playing' && remaining === 0) {
    if (audio) audio.playWaveFanfare(state.muted);
    spawnWave(state, state.wave + 1);
  }
}

export function spawnEnemyEntity(state, kind, customPos = null) {
  const pos = customPos ?? pickSafeEdgeSpawn(state);
  const p = state.player;
  const angle = Math.atan2(p.y - pos.y, p.x - pos.x);
  const speedScale = 1 + (state.wave - 1) * 0.06;
  const id = state.nextEntityId++;

  const base = {
    id,
    kind,
    label: 'VERMILION DARTER',
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    angle,
    radius: 25,
    speed: 178 * speedScale,
    primaryColor: '#FF4422',
    accentColor: '#FFE4D6',
    telegraph: state.shotMode ? 0 : kind === 'raijin' ? 0.85 : customPos ? 0 : 0.45,
    age: 0,
    alive: true,
    grazeCooldown: 0,
    shieldFlash: 0,
    phase: nextRandom(state) * Math.PI * 2,
    fireTimer: kind === 'pinwheel' ? 1.8 : 1.4,
    patternStep: 0,
    segments: null,
    drums: null,
  };

  if (kind === 'swooper') {
    base.label = 'TWIN-TAIL ONI SWOOPER';
    base.radius = 27;
    base.speed = 192 * speedScale;
    base.primaryColor = '#FF384C';
    base.accentColor = '#FFD2C8';
  } else if (kind === 'lantern') {
    base.label = 'CHOCHIN LANTERN BOMBER';
    base.radius = 28;
    base.speed = 92 * speedScale;
    base.primaryColor = '#FFB020';
    base.accentColor = '#FFF3CC';
  } else if (kind === 'pinwheel') {
    base.label = 'KAZAGURUMA PINWHEEL';
    base.radius = 27;
    base.speed = 78 * speedScale;
    base.primaryColor = '#FF6A2B';
    base.accentColor = '#FFF3CC';
  } else if (kind === 'ironprow') {
    base.label = 'IRON-PROW ROKKAKU';
    base.radius = 32;
    base.speed = 128 * speedScale;
    base.primaryColor = '#E67A1E';
    base.accentColor = '#FFD84D';
  } else if (kind === 'dragon') {
    base.label = 'MUKADE DRAGON-TRAIN';
    base.radius = 26;
    base.speed = 165 * speedScale;
    base.primaryColor = '#FF4422';
    base.accentColor = '#FFD84D';
    base.segments = [];
    for (let i = 1; i <= 5; i++) {
      base.segments.push({ x: pos.x - Math.cos(angle) * i * 34, y: pos.y - Math.sin(angle) * i * 34 });
    }
  } else if (kind === 'raijin') {
    base.label = 'RAIJIN GREAT-KITE';
    base.x = customPos ? customPos.x : 940;
    base.y = customPos ? customPos.y : 275;
    base.radius = 88;
    base.speed = 70;
    base.primaryColor = '#E82924';
    base.accentColor = '#FFD84D';
    base.drums = [
      { ox: -108, oy: -42, alive: true },
      { ox: 0, oy: -98, alive: true },
      { ox: 108, oy: -42, alive: true },
    ];
  }

  state.enemies.push(base);
  return base;
}

export function spawnSlipstream(state, slot = 0) {
  const yBase = slot === 0 ? 275 + nextRandom(state) * 140 : 495 + nextRandom(state) * 125;
  const dir = slot % 2 === 0 ? 1 : -1;
  state.slipstreams.push({
    x0: dir > 0 ? 110 : state.width - 110,
    y0: yBase,
    cx: state.width * 0.5 + (nextRandom(state) - 0.5) * 180,
    cy: yBase + (dir > 0 ? -95 : 95),
    x2: dir > 0 ? state.width - 110 : 110,
    y2: yBase + (dir > 0 ? 55 : -55),
    width: 56,
    dir,
    age: 0,
    life: 13.5,
  });
}

function updateWindSlipstreams(state, dt) {
  if (state.wave < 2 && state.mode === 'playing') {
    state.slipstreams = [];
    state.player.inSlipstream = false;
    return;
  }
  if (state.slipstreams.length === 0) {
    spawnSlipstream(state, 0);
    if (state.wave >= 4) spawnSlipstream(state, 1);
  }
  const p = state.player;
  p.inSlipstream = false;
  for (let i = state.slipstreams.length - 1; i >= 0; i--) {
    const s = state.slipstreams[i];
    s.age += dt;
    if (s.age >= s.life) {
      state.slipstreams.splice(i, 1);
      continue;
    }
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const u = 1 - t;
      const sx = u * u * s.x0 + 2 * u * t * s.cx + t * t * s.x2;
      const sy = u * u * s.y0 + 2 * u * t * s.cy + t * t * s.y2;
      if (Math.hypot(p.x - sx, p.y - sy) <= s.width * 0.78) {
        p.inSlipstream = true;
        break;
      }
    }
  }
}

function buildFormationSpawns(state, waveNumber) {
  const queue = [];
  if (waveNumber % 5 === 0) {
    queue.push({ kind: 'raijin', pos: { x: 940, y: 275 } });
    const escorts = Math.min(6, 2 + Math.floor(waveNumber / 2));
    for (let i = 0; i < escorts; i++) queue.push({ kind: i % 2 === 0 ? 'lantern' : 'darter', pos: null });
    return queue;
  }

  const formations = Math.min(4, 1 + Math.floor(waveNumber / 2));
  for (let f = 0; f < formations; f++) {
    const roll = nextRandom(state);
    if (waveNumber >= 4 && roll < 0.24) {
      queue.push({ kind: 'ironprow', pos: null }, { kind: 'lantern', pos: null }, { kind: 'swooper', pos: null });
    } else if (waveNumber >= 3 && roll < 0.48) {
      queue.push({ kind: 'pinwheel', pos: null }, { kind: 'lantern', pos: null }, { kind: 'darter', pos: null });
    } else if (waveNumber >= 6 && roll < 0.68) {
      queue.push({ kind: 'dragon', pos: null }, { kind: 'lantern', pos: null });
    } else {
      queue.push({ kind: 'darter', pos: null }, { kind: 'darter', pos: null }, { kind: waveNumber >= 2 ? 'swooper' : 'darter', pos: null });
    }
  }
  return queue;
}

function updateEnemyMovement(state, e, dt) {
  const p = state.player;
  const toPlayer = Math.atan2(p.y - e.y, p.x - e.x);

  if (e.kind === 'darter') {
    const turn = wrapAngle(toPlayer - e.angle);
    e.angle += Math.max(-2.1 * dt, Math.min(2.1 * dt, turn));
    e.vx = Math.cos(e.angle) * e.speed;
    e.vy = Math.sin(e.angle) * e.speed;
  } else if (e.kind === 'swooper') {
    const curve = Math.sin(e.age * 3.8 + e.phase) * 0.85;
    const turn = wrapAngle(toPlayer + curve - e.angle);
    e.angle += Math.max(-2.9 * dt, Math.min(2.9 * dt, turn));
    e.vx = Math.cos(e.angle) * e.speed;
    e.vy = Math.sin(e.angle) * e.speed;
  } else if (e.kind === 'lantern') {
    e.angle = toPlayer + Math.sin(e.age * 2.2 + e.phase) * 0.35;
    e.vx = Math.cos(e.angle) * e.speed;
    e.vy = Math.sin(e.angle) * e.speed;
  } else if (e.kind === 'pinwheel') {
    e.angle += 2.6 * dt;
    e.vx = Math.cos(toPlayer + 0.6) * e.speed;
    e.vy = Math.sin(toPlayer + 0.6) * e.speed;
    e.fireTimer -= dt;
    if (e.fireTimer <= 0) {
      e.fireTimer = 2.1;
      for (let i = 0; i < 4; i++) {
        const a = e.angle + (Math.PI * 0.5 * i);
        pushOrb(state, e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 26, Math.cos(a) * 168, Math.sin(a) * 168, 8.5);
      }
    }
  } else if (e.kind === 'ironprow') {
    const turn = wrapAngle(toPlayer - e.angle);
    e.angle += Math.max(-1.45 * dt, Math.min(1.45 * dt, turn));
    e.vx = Math.cos(e.angle) * e.speed;
    e.vy = Math.sin(e.angle) * e.speed;
  } else if (e.kind === 'dragon') {
    const slither = Math.sin(e.age * 4.5 + e.phase) * 0.6;
    const turn = wrapAngle(toPlayer + slither - e.angle);
    e.angle += Math.max(-2.5 * dt, Math.min(2.5 * dt, turn));
    e.vx = Math.cos(e.angle) * e.speed;
    e.vy = Math.sin(e.angle) * e.speed;
  } else if (e.kind === 'raijin') {
    const targetX = 880 + Math.sin(e.age * 0.85) * 210;
    const targetY = 275 + Math.cos(e.age * 1.2) * 62;
    e.vx = (targetX - e.x) * 1.6;
    e.vy = (targetY - e.y) * 1.6;
    e.angle = toPlayer;
    e.fireTimer -= dt;
    if (e.fireTimer <= 0) fireRaijinBossPattern(state, e, toPlayer);
  }

  e.x = Math.max(42, Math.min(state.width - 42, e.x + e.vx * dt));
  e.y = Math.max(106, Math.min(state.height - 46, e.y + e.vy * dt));

  if (e.kind === 'dragon' && e.segments) {
    let leadX = e.x;
    let leadY = e.y;
    for (const seg of e.segments) {
      const dx = leadX - seg.x;
      const dy = leadY - seg.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 33) {
        seg.x = leadX - (dx / d) * 33;
        seg.y = leadY - (dy / d) * 33;
      }
      leadX = seg.x;
      leadY = seg.y;
    }
  }
}

function pushOrb(state, x, y, vx, vy, radius) {
  state.projectiles.push({ id: state.nextEntityId++, kind: 'raikyu', x, y, vx, vy, radius, age: 0, alive: true });
}

function handlePlayerHit(state, killer, causeLabel, hitPos, audio) {
  const p = state.player;
  state.lives = Math.max(0, state.lives - 1);
  state.overdriveTimer = 0;
  state.heat = Math.max(0, state.heat * 0.45);
  state.multiplier = state.heat >= 48 ? 4 : state.heat >= 20 ? 2 : 1;
  spawnShockwave(state, hitPos.x, hitPos.y, 145, '#FF4422', 6.5);
  spawnShards(state, hitPos.x, hitPos.y, 22, '#FFF9EC', '#FF4422', 330);

  if (state.lives <= 0) {
    p.alive = false;
    state.mode = 'gameover';
    state.deathCause = `SEVERED BY ${causeLabel}`;
    state.deathKiller = { id: killer.id, kind: killer.kind, label: causeLabel, x: killer.x, y: killer.y, radius: killer.radius ?? 26 };
    state.deathPos = { x: hitPos.x, y: hitPos.y };
    triggerHitstop(state, 0.14);
    triggerShake(state, 11, 0.28);
    if (audio) audio.playPlayerHit(true, state.muted);
    return;
  }

  p.invuln = 1.6;
  triggerHitstop(state, 0.085);
  triggerShake(state, 8, 0.22);
  spawnPopup(state, p.x, p.y - 32, `-1 LIFE · ${causeLabel}`, '#FF5A36', 22);
  if (audio) audio.playPlayerHit(false, state.muted);
}

function pickSafeEdgeSpawn(state) {
  const p = state.player;
  let best = { x: 80, y: 120 };
  let bestDist = -1;
  for (let i = 0; i < 8; i++) {
    const side = Math.floor(nextRandom(state) * 4);
    const cand = side === 0
      ? { x: 70 + nextRandom(state) * (state.width - 140), y: 112 }
      : side === 1
        ? { x: state.width - 46, y: 125 + nextRandom(state) * (state.height - 190) }
        : side === 2
          ? { x: 70 + nextRandom(state) * (state.width - 140), y: state.height - 48 }
          : { x: 46, y: 125 + nextRandom(state) * (state.height - 190) };
    const d = Math.hypot(cand.x - p.x, cand.y - p.y);
    if (d >= 240) return cand;
    if (d > bestDist) {
      bestDist = d;
      best = cand;
    }
  }
  return best;
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
