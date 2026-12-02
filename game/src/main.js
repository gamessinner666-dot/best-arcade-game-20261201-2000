import { createGameState, resetRun } from './state.js';
import { createInputController } from './input.js';
import { createArcadeAudio } from './audio.js';
import { updateSilkRibbon, executeSnapWhip } from './ribbon.js';
import { spawnWave, spawnEnemyEntity, stepWaveAndEnemies } from './waves.js';
import { addThreadHeat, decayThreadHeat, loadBestScore } from './scoring.js';
import { renderArcadeFrame } from './renderer.js';

export function bootArcadeGame(canvas) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed')) || 7;

  const state = createGameState(loadBestScore(), seed);
  const input = createInputController(canvas);
  const audio = createArcadeAudio();

  if (shot) {
    state.shotMode = shot;
    stageDeterministicShot(state, shot);
    renderArcadeFrame(ctx, state, 1200);
    requestAnimationFrame(() => {
      renderArcadeFrame(ctx, state, 1216);
      window.__shotReady = true;
    });
    window.__ROKKAKU__ = { state };
    return state;
  }

  seedTitleDemoScene(state);
  let lastTime = performance.now();
  let accumulator = 0;
  const fixedDt = 1 / 60;

  function tickFrame(now) {
    const rawDt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    accumulator += rawDt;

    const actions = input.consumeFrameActions();
    if (actions.mute) {
      state.muted = !state.muted;
    }
    let startedThisFrame = false;
    if (actions.restart) {
      startFreshRun(state);
      startedThisFrame = true;
    } else if (state.mode === 'title' && actions.start) {
      startFreshRun(state);
      startedThisFrame = true;
    } else if (state.mode === 'gameover' && actions.start) {
      startFreshRun(state);
      startedThisFrame = true;
    }

    let snapPending = !startedThisFrame && actions.snap && state.mode === 'playing';
    while (accumulator >= fixedDt) {
      stepSimulation(state, fixedDt, input, snapPending, audio);
      snapPending = false;
      accumulator -= fixedDt;
    }

    renderArcadeFrame(ctx, state, now);
    requestAnimationFrame(tickFrame);
  }

  requestAnimationFrame(tickFrame);
  window.__ROKKAKU__ = { state, restart: () => startFreshRun(state) };
  return state;
}

export function startFreshRun(state) {
  resetRun(state, 'playing');
  spawnWave(state, 1);
  const statusEl = document.getElementById('status');
  if (statusEl) statusEl.textContent = 'ROKKAKU started — Wave 01';
}

export function stepSimulation(state, dt, input, snapTriggered, audio) {
  state.time += dt;

  if (state.shakeTime > 0) {
    state.shakeTime = Math.max(0, state.shakeTime - dt);
    const amp = state.shakeMag * (state.shakeTime / 0.25);
    state.shakeX = Math.sin(state.time * 95) * amp;
    state.shakeY = Math.cos(state.time * 110) * amp;
  } else {
    state.shakeX = 0;
    state.shakeY = 0;
  }

  if (state.mode === 'title') {
    stepTitleAttract(state, dt);
    stepVisualEffects(state, dt);
    return;
  }

  if (state.mode === 'gameover') {
    stepVisualEffects(state, dt * 0.35);
    return;
  }

  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - dt);
    stepVisualEffects(state, dt * 0.25);
    return;
  }

  state.runTime += dt;
  stepPlayerMovement(state, dt, input);
  updateSilkRibbon(state, dt, snapTriggered, audio);
  decayThreadHeat(state, dt);
  stepWaveAndEnemies(state, dt, audio);
  stepVisualEffects(state, dt);
}

function stepPlayerMovement(state, dt, input) {
  const p = state.player;
  if (!p.alive) return;
  if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

  const speed = 440;
  if (input.mode === 'mouse' && input.mouseActive) {
    const dx = input.mouseX - p.x;
    const dy = input.mouseY - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 3) {
      const step = Math.min(dist, speed * 1.15 * dt);
      p.vx = (dx / dist) * (step / dt);
      p.vy = (dy / dist) * (step / dt);
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
      p.angle = Math.atan2(dy, dx);
    } else {
      p.vx = 0;
      p.vy = 0;
    }
  } else {
    p.vx = input.moveX * speed;
    p.vy = input.moveY * speed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (Math.hypot(p.vx, p.vy) > 10) {
      p.angle = Math.atan2(p.vy, p.vx);
    }
  }

  p.x = Math.max(36, Math.min(state.width - 36, p.x));
  p.y = Math.max(96, Math.min(state.height - 36, p.y));
}

function stepVisualEffects(state, dt) {
  for (const pt of state.particles) {
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.94;
    pt.vy *= 0.94;
    pt.rot += pt.vrot * dt;
  }
  state.particles = state.particles.filter((pt) => pt.age < pt.life);

  for (const sw of state.shockwaves) {
    sw.age += dt;
    const t = Math.min(1, sw.age / sw.life);
    sw.radius = 12 + (sw.maxRadius - 12) * (1 - Math.pow(1 - t, 3));
  }
  state.shockwaves = state.shockwaves.filter((sw) => sw.age < sw.life);

  for (const pop of state.popups) {
    pop.age += dt;
    pop.y += pop.vy * dt;
    pop.vy *= 0.92;
  }
  state.popups = state.popups.filter((pop) => pop.age < pop.life);

  for (const arc of state.slashArcs) {
    arc.age += dt;
  }
  state.slashArcs = state.slashArcs.filter((arc) => arc.age < arc.life);
}

function seedTitleDemoScene(state) {
  state.mode = 'title';
  state.player.x = 640;
  state.player.y = 480;
  state.enemies = [];
  spawnEnemyEntity(state, 'darter', { x: 260, y: 240 });
  spawnEnemyEntity(state, 'swooper', { x: 990, y: 270 });
  spawnEnemyEntity(state, 'lantern', { x: 340, y: 610 });
  spawnEnemyEntity(state, 'ironprow', { x: 940, y: 580 });
}

function stepTitleAttract(state, dt) {
  const p = state.player;
  const a = state.time * 0.95;
  const nx = 640 + Math.cos(a) * 260;
  const ny = 450 + Math.sin(a * 2) * 120;
  p.angle = Math.atan2(ny - p.y, nx - p.x);
  p.x = nx;
  p.y = ny;
  p.trail.unshift({ x: p.x, y: p.y, age: 0 });
  if (p.trail.length > 26) p.trail.pop();
  for (const e of state.enemies) {
    e.angle = Math.atan2(p.y - e.y, p.x - e.x);
  }
}

function stageDeterministicShot(state, shot) {
  resetRun(state, 'playing');
  state.waveBannerTimer = 0;

  if (shot === 'action') {
    state.wave = 4;
    state.waveProgress = 0.62;
    state.score = 17600;
    state.bestScore = 17600;
    state.lives = 3;
    addThreadHeat(state, 12);

    const p = state.player;
    p.x = 770;
    p.y = 335;
    p.angle = -0.38;
    p.invuln = 0;
    p.grazeFlash = 0.24;
    p.trail = buildArcTrail(770, 335, 310, 565, 520, 625, 22);

    spawnEnemyEntity(state, 'darter', { x: 560, y: 448 });
    spawnEnemyEntity(state, 'darter', { x: 445, y: 505 });
    spawnEnemyEntity(state, 'lantern', { x: 645, y: 398 });
    spawnEnemyEntity(state, 'lantern', { x: 1030, y: 380 });
    spawnEnemyEntity(state, 'darter', { x: 880, y: 245 });
    spawnEnemyEntity(state, 'swooper', { x: 965, y: 555 });
    spawnEnemyEntity(state, 'ironprow', { x: 240, y: 270 });
    spawnEnemyEntity(state, 'darter', { x: 280, y: 650 });

    executeSnapWhip(state, null);
    p.trail = buildArcTrail(770, 335, 625, 235, 705, 245, 12);
    stepVisualEffects(state, 0.04);
    state.nearestThreatId = state.enemies.find((e) => e.x > 800 && e.y < 300)?.id ?? state.enemies[0]?.id ?? null;
    state.nearestThreatDist = 128;
    return;
  }

  if (shot === 'escalation') {
    state.wave = 5;
    state.waveProgress = 0.72;
    state.score = 79620;
    state.bestScore = 79620;
    state.lives = 2;
    addThreadHeat(state, 92);

    const p = state.player;
    p.x = 390;
    p.y = 245;
    p.angle = -1.35;
    p.invuln = 0;
    p.grazeFlash = 0.28;
    p.trail = buildArcTrail(390, 245, 535, 650, 250, 465, 24);

    spawnEnemyEntity(state, 'lantern', { x: 465, y: 440 });
    spawnEnemyEntity(state, 'darter', { x: 425, y: 345 });
    spawnEnemyEntity(state, 'swooper', { x: 505, y: 540 });

    const boss = spawnEnemyEntity(state, 'raijin', { x: 965, y: 235 });
    boss.drums[0].alive = false;
    const bossAngle = Math.atan2(p.y - boss.y, p.x - boss.x);
    for (let i = 0; i < 6; i++) {
      const a = bossAngle + (i - 2.5) * 0.28;
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'ember',
        x: boss.x + Math.cos(a) * (115 + (i % 2) * 35),
        y: boss.y + Math.sin(a) * (115 + (i % 2) * 35),
        vx: Math.cos(a) * 235,
        vy: Math.sin(a) * 235,
        radius: 10,
        age: 0.4,
        alive: true,
      });
    }

    const dragon = spawnEnemyEntity(state, 'dragon', { x: 755, y: 560 });
    dragon.angle = -2.8;
    dragon.segments = [
      { x: 792, y: 584 },
      { x: 834, y: 598 },
      { x: 878, y: 592 },
      { x: 920, y: 572 },
    ];
    spawnEnemyEntity(state, 'ironprow', { x: 195, y: 525 });
    spawnEnemyEntity(state, 'lantern', { x: 1085, y: 490 });
    spawnEnemyEntity(state, 'swooper', { x: 255, y: 215 });
    spawnEnemyEntity(state, 'darter', { x: 670, y: 205 });

    executeSnapWhip(state, null);
    p.trail = buildArcTrail(390, 245, 285, 330, 315, 240, 12);
    stepVisualEffects(state, 0.042);
    state.nearestThreatId = state.enemies.find((e) => e.kind === 'swooper')?.id ?? state.enemies[0]?.id ?? null;
    state.nearestThreatDist = 138;
    return;
  }

  if (shot === 'gameover') {
    state.wave = 8;
    state.waveProgress = 0.88;
    state.score = 118450;
    state.bestScore = 118450;
    state.bestChain = 24;
    state.lives = 0;
    addThreadHeat(state, 36);

    const p = state.player;
    p.x = 290;
    p.y = 430;
    p.angle = 0.4;
    p.invuln = 0;
    p.alive = false;
    p.trail = buildArcTrail(290, 430, 120, 290, 180, 420, 16);

    const killer = spawnEnemyEntity(state, 'swooper', { x: 332, y: 405 });
    killer.angle = Math.atan2(p.y - killer.y, p.x - killer.x);
    spawnEnemyEntity(state, 'ironprow', { x: 210, y: 625 });
    spawnEnemyEntity(state, 'darter', { x: 440, y: 205 });
    spawnEnemyEntity(state, 'lantern', { x: 1030, y: 210 });
    spawnEnemyEntity(state, 'dragon', { x: 1010, y: 620 });

    state.mode = 'gameover';
    state.deathCause = 'SEVERED BY TWIN-TAIL SWOOPER';
    state.deathKiller = {
      id: killer.id,
      kind: killer.kind,
      label: killer.label,
      x: killer.x,
      y: killer.y,
      radius: killer.radius,
    };
    state.deathPos = { x: 311, y: 418 };
  }
}

function buildArcTrail(x0, y0, x2, y2, cx, cy, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    pts.push({
      x: u * u * x0 + 2 * u * t * cx + t * t * x2,
      y: u * u * y0 + 2 * u * t * cy + t * t * y2,
      age: t * 0.75,
    });
  }
  return pts;
}

const canvasEl = document.getElementById('game');
if (canvasEl) {
  bootArcadeGame(canvasEl);
}
