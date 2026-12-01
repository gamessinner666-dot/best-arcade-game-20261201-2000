import { nextRandom } from './state.js';
import { spawnPopup, spawnShards, spawnShockwave, triggerHitstop, triggerShake } from './scoring.js';

export function spawnWave(state, waveNumber) {
  state.wave = waveNumber;
  state.waveKills = 0;
  state.waveProgress = 0;
  state.waveBannerTimer = 1.6;
  state.spawnQueue = [];

  const isBossWave = waveNumber % 5 === 0;
  if (isBossWave) {
    state.spawnQueue.push('raijin');
    const escorts = Math.min(6, 2 + Math.floor(waveNumber / 2));
    for (let i = 0; i < escorts; i++) {
      state.spawnQueue.push(i % 2 === 0 ? 'darter' : 'lantern');
    }
    state.waveQuota = state.spawnQueue.length;
    return;
  }

  const count = Math.min(24, 6 + waveNumber * 2);
  state.waveQuota = count;
  for (let i = 0; i < count; i++) {
    const roll = nextRandom(state);
    if (waveNumber >= 6 && roll < 0.16) {
      state.spawnQueue.push('dragon');
    } else if (waveNumber >= 4 && roll < 0.36) {
      state.spawnQueue.push('ironprow');
    } else if (waveNumber >= 3 && roll < 0.56) {
      state.spawnQueue.push('lantern');
    } else if (waveNumber >= 2 && roll < 0.78) {
      state.spawnQueue.push('swooper');
    } else {
      state.spawnQueue.push('darter');
    }
  }
}

export function stepWaveAndEnemies(state, dt, audio) {
  if (state.waveBannerTimer > 0) {
    state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
  }

  if (state.spawnQueue.length > 0) {
    state.spawnTimer -= dt;
    const maxConcurrent = Math.min(11, 4 + state.wave);
    const activeCount = state.enemies.filter((e) => e.alive).length;
    if (state.spawnTimer <= 0 && activeCount < maxConcurrent) {
      const kind = state.spawnQueue.shift();
      spawnEnemyEntity(state, kind);
      state.spawnTimer = Math.max(0.45, 1.35 - state.wave * 0.08);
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
          handlePlayerHit(state, e, 'DRAGON-TRAIN CENTIPEDE', { x: seg.x, y: seg.y }, audio);
          return;
        }
      }
    }
  }

  for (const proj of state.projectiles) {
    if (!proj.alive) continue;
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.age += dt;
    if (proj.x < -30 || proj.x > state.width + 30 || proj.y < 50 || proj.y > state.height + 30 || proj.age > 5) {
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
      handlePlayerHit(state, proj, 'RAIJIN EMBER STREAMER', { x: proj.x, y: proj.y }, audio);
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
  const pos = customPos ?? pickEdgeSpawn(state);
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
    radius: 22,
    speed: 175 * speedScale,
    primaryColor: '#FF4422',
    accentColor: '#FFE4D6',
    telegraph: customPos ? 0 : 0.45,
    age: 0,
    alive: true,
    grazeCooldown: 0,
    shieldFlash: 0,
    phase: nextRandom(state) * Math.PI * 2,
    fireTimer: 1.5,
    segments: null,
    drums: null,
  };

  if (kind === 'swooper') {
    base.label = 'TWIN-TAIL SWOOPER';
    base.radius = 24;
    base.speed = 190 * speedScale;
    base.primaryColor = '#FF384C';
    base.accentColor = '#FFD2C8';
  } else if (kind === 'lantern') {
    base.label = 'PAPER LANTERN BOMBER';
    base.radius = 25;
    base.speed = 92 * speedScale;
    base.primaryColor = '#FFB020';
    base.accentColor = '#FFF3CC';
  } else if (kind === 'ironprow') {
    base.label = 'IRON-PROW ROKKAKU';
    base.radius = 29;
    base.speed = 128 * speedScale;
    base.primaryColor = '#E67A1E';
    base.accentColor = '#FFD84D';
  } else if (kind === 'dragon') {
    base.label = 'DRAGON-TRAIN CENTIPEDE';
    base.radius = 23;
    base.speed = 162 * speedScale;
    base.primaryColor = '#FF4422';
    base.accentColor = '#FFD84D';
    base.segments = [];
    for (let i = 1; i <= 4; i++) {
      base.segments.push({
        x: pos.x - Math.cos(angle) * i * 32,
        y: pos.y - Math.sin(angle) * i * 32,
      });
    }
  } else if (kind === 'raijin') {
    base.label = 'RAIJIN GREAT-KITE';
    base.x = customPos ? customPos.x : 640;
    base.y = customPos ? customPos.y : 190;
    base.radius = 52;
    base.speed = 74;
    base.primaryColor = '#FF3B1F';
    base.accentColor = '#FFD84D';
    base.drums = [
      { ox: -54, oy: -12, alive: true },
      { ox: 0, oy: -46, alive: true },
      { ox: 54, oy: -12, alive: true },
    ];
  }

  state.enemies.push(base);
  return base;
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
    const target = toPlayer + curve;
    const turn = wrapAngle(target - e.angle);
    e.angle += Math.max(-2.9 * dt, Math.min(2.9 * dt, turn));
    e.vx = Math.cos(e.angle) * e.speed;
    e.vy = Math.sin(e.angle) * e.speed;
  } else if (e.kind === 'lantern') {
    const drift = Math.sin(e.age * 2.2 + e.phase) * 0.35;
    e.angle = toPlayer + drift;
    e.vx = Math.cos(e.angle) * e.speed;
    e.vy = Math.sin(e.angle) * e.speed;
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
    const targetX = 640 + Math.sin(e.age * 0.9) * 320;
    const targetY = 220 + Math.cos(e.age * 1.3) * 58;
    e.vx = (targetX - e.x) * 1.8;
    e.vy = (targetY - e.y) * 1.8;
    e.angle = toPlayer;
    e.fireTimer -= dt;
    if (e.fireTimer <= 0) {
      e.fireTimer = 1.65;
      const fan = 6;
      for (let i = 0; i < fan; i++) {
        const a = toPlayer + (i - (fan - 1) / 2) * 0.34;
        state.projectiles.push({
          id: state.nextEntityId++,
          kind: 'ember',
          x: e.x + Math.cos(a) * 44,
          y: e.y + Math.sin(a) * 44,
          vx: Math.cos(a) * 235,
          vy: Math.sin(a) * 235,
          radius: 10,
          age: 0,
          alive: true,
        });
      }
    }
  }

  e.x = Math.max(36, Math.min(state.width - 36, e.x + e.vx * dt));
  e.y = Math.max(96, Math.min(state.height - 36, e.y + e.vy * dt));

  if (e.kind === 'dragon' && e.segments) {
    let leadX = e.x;
    let leadY = e.y;
    for (const seg of e.segments) {
      const dx = leadX - seg.x;
      const dy = leadY - seg.y;
      const d = Math.hypot(dx, dy) || 1;
      const spacing = 30;
      if (d > spacing) {
        seg.x = leadX - (dx / d) * spacing;
        seg.y = leadY - (dy / d) * spacing;
      }
      leadX = seg.x;
      leadY = seg.y;
    }
  }
}

function handlePlayerHit(state, killer, causeLabel, hitPos, audio) {
  const p = state.player;
  state.lives = Math.max(0, state.lives - 1);
  state.heat = Math.max(0, state.heat * 0.45);
  state.multiplier = state.heat >= 48 ? 4 : state.heat >= 20 ? 2 : 1;
  spawnShockwave(state, hitPos.x, hitPos.y, 130, '#FF4422', 6);
  spawnShards(state, hitPos.x, hitPos.y, 20, '#FFF9EC', '#FF4422', 320);

  if (state.lives <= 0) {
    p.alive = false;
    state.mode = 'gameover';
    state.deathCause = `SEVERED BY ${causeLabel}`;
    state.deathKiller = {
      id: killer.id,
      kind: killer.kind,
      label: causeLabel,
      x: killer.x,
      y: killer.y,
      radius: killer.radius ?? 24,
    };
    state.deathPos = { x: hitPos.x, y: hitPos.y };
    triggerHitstop(state, 0.14);
    triggerShake(state, 11, 0.28);
    if (audio) audio.playPlayerHit(true, state.muted);
    return;
  }

  p.invuln = 1.6;
  triggerHitstop(state, 0.085);
  triggerShake(state, 8, 0.22);
  spawnPopup(state, p.x, p.y - 28, `-1 LIFE · ${causeLabel}`, '#FF5A36', 20);
  if (audio) audio.playPlayerHit(false, state.muted);
}

function pickEdgeSpawn(state) {
  const side = Math.floor(nextRandom(state) * 4);
  if (side === 0) return { x: 60 + nextRandom(state) * (state.width - 120), y: 102 };
  if (side === 1) return { x: state.width - 42, y: 120 + nextRandom(state) * (state.height - 180) };
  if (side === 2) return { x: 60 + nextRandom(state) * (state.width - 120), y: state.height - 42 };
  return { x: 42, y: 120 + nextRandom(state) * (state.height - 180) };
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
