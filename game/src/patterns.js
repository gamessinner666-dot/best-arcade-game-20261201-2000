import { nextRandom } from './state.js';

export function updateWindSlipstreams(state, dt) {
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
    if (isPointInSlipstream(p.x, p.y, s)) {
      p.inSlipstream = true;
    }
  }
}

export function spawnSlipstream(state, slot = 0) {
  const yBase = slot === 0 ? 275 + nextRandom(state) * 140 : 495 + nextRandom(state) * 125;
  const dir = slot % 2 === 0 ? 1 : -1;
  const x0 = dir > 0 ? 110 : state.width - 110;
  const x2 = dir > 0 ? state.width - 110 : 110;
  const cx = state.width * 0.5 + (nextRandom(state) - 0.5) * 180;
  const cy = yBase + (dir > 0 ? -95 : 95);
  state.slipstreams.push({
    x0,
    y0: yBase,
    cx,
    cy,
    x2,
    y2: yBase + (dir > 0 ? 55 : -55),
    width: 58,
    dir,
    age: 0,
    life: 13.5,
  });
}

export function fireRaijinBossPattern(state, boss, toPlayer) {
  const liveDrums = (boss.drums || []).filter((d) => d.alive).length;
  boss.patternStep = (boss.patternStep || 0) + 1;

  if (liveDrums >= 3) {
    const spokes = 12;
    const spin = boss.patternStep * 0.24;
    for (let i = 0; i < spokes; i++) {
      const a = spin + (Math.PI * 2 * i) / spokes;
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'raikyu',
        x: boss.x + Math.cos(a) * 58,
        y: boss.y + Math.sin(a) * 58,
        vx: Math.cos(a) * 225,
        vy: Math.sin(a) * 225,
        radius: 10,
        age: 0,
        alive: true,
      });
    }
    boss.fireTimer = 1.45;
    return;
  }

  if (liveDrums === 2) {
    const spokes = 10;
    const spin = boss.patternStep * 0.32;
    for (let i = 0; i < spokes; i++) {
      const a = spin + (Math.PI * 2 * i) / spokes;
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'raikyu',
        x: boss.x + Math.cos(a) * 56,
        y: boss.y + Math.sin(a) * 56,
        vx: Math.cos(a) * 245,
        vy: Math.sin(a) * 245,
        radius: 10,
        age: 0,
        alive: true,
      });
    }
    state.thunderLanes.push({
      x1: boss.x,
      y1: boss.y,
      angle: toPlayer,
      width: 34,
      telegraph: 0.72,
      active: 0.26,
      age: 0,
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
    state.projectiles.push({
      id: state.nextEntityId++,
      kind: 'raikyu',
      x: boss.x + Math.cos(a) * 58,
      y: boss.y + Math.sin(a) * 58,
      vx: Math.cos(a) * 260,
      vy: Math.sin(a) * 260,
      radius: 10.5,
      age: 0,
      alive: true,
    });
  }
  boss.fireTimer = 1.15;
}

export function buildFormationSpawns(state, waveNumber) {
  const queue = [];
  if (waveNumber % 5 === 0) {
    queue.push({ kind: 'raijin', pos: { x: 960, y: 245 } });
    const escorts = Math.min(6, 2 + Math.floor(waveNumber / 2));
    for (let i = 0; i < escorts; i++) {
      queue.push({ kind: i % 2 === 0 ? 'lantern' : 'darter', pos: null });
    }
    return queue;
  }

  const formations = Math.min(4, 1 + Math.floor(waveNumber / 2));
  for (let f = 0; f < formations; f++) {
    const roll = nextRandom(state);
    if (waveNumber >= 4 && roll < 0.25) {
      queue.push({ kind: 'ironprow', pos: null });
      queue.push({ kind: 'lantern', pos: null });
      queue.push({ kind: 'swooper', pos: null });
    } else if (waveNumber >= 3 && roll < 0.5) {
      queue.push({ kind: 'lantern', pos: null });
      queue.push({ kind: 'darter', pos: null });
      queue.push({ kind: 'darter', pos: null });
    } else if (waveNumber >= 6 && roll < 0.7) {
      queue.push({ kind: 'dragon', pos: null });
      queue.push({ kind: 'lantern', pos: null });
    } else {
      queue.push({ kind: 'darter', pos: null });
      queue.push({ kind: 'darter', pos: null });
      queue.push({ kind: waveNumber >= 2 ? 'swooper' : 'darter', pos: null });
    }
  }
  return queue;
}

export function isPointInSlipstream(px, py, s) {
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const sx = u * u * s.x0 + 2 * u * t * s.cx + t * t * s.x2;
    const sy = u * u * s.y0 + 2 * u * t * s.cy + t * t * s.y2;
    if (Math.hypot(px - sx, py - sy) <= s.width * 0.75) return true;
  }
  return false;
}
