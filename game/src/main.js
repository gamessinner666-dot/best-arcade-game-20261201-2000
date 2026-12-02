import { createGameState, resetRun } from './state.js';
import { createInputController } from './input.js';
import { createArcadeAudio } from './audio.js';
import { updateSilkRibbon, executeSnapWhip } from './ribbon.js';
import { spawnWave, spawnEnemyEntity, spawnSlipstream, stepWaveAndEnemies } from './waves.js';
import { addThreadHeat, decayThreadHeat, loadBestScore, spawnGoldSpools, updateGoldSpools, updateRankGrade } from './scoring.js';
import { renderArcadeFrame } from './render.js';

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

    const actions = input.consumeFrameActions(rawDt);
    if (actions.mute) state.muted = !state.muted;

    let startedThisFrame = false;
    if (actions.restart) {
      startFreshRun(state);
      input.clearSnapBuffer();
      startedThisFrame = true;
    } else if ((state.mode === 'title' || state.mode === 'gameover') && actions.start) {
      startFreshRun(state);
      input.clearSnapBuffer();
      startedThisFrame = true;
    }

    let snapPending = !startedThisFrame && actions.snap && state.mode === 'playing';
    while (accumulator >= fixedDt) {
      const snapped = stepSimulation(state, fixedDt, input, snapPending, audio);
      if (snapped) {
        input.clearSnapBuffer();
        snapPending = false;
      }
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
    return false;
  }

  if (state.mode === 'gameover') {
    stepVisualEffects(state, dt * 0.35);
    return false;
  }

  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - dt);
    stepVisualEffects(state, dt * 0.25);
    return false;
  }

  state.runTime += dt;
  stepPlayerMovement(state, dt, input);
  const snapped = updateSilkRibbon(state, dt, snapTriggered, audio);
  updateGoldSpools(state, dt, audio);
  decayThreadHeat(state, dt);
  stepWaveAndEnemies(state, dt, audio);
  stepVisualEffects(state, dt);
  return snapped;
}

function stepPlayerMovement(state, dt, input) {
  const p = state.player;
  if (!p.alive) return;
  if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

  const speed = p.inSlipstream ? 610 : 445;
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

  p.x = Math.max(38, Math.min(state.width - 38, p.x));
  p.y = Math.max(102, Math.min(state.height - 46, p.y));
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
    sw.radius = 14 + (sw.maxRadius - 14) * (1 - Math.pow(1 - t, 3));
  }
  state.shockwaves = state.shockwaves.filter((sw) => sw.age < sw.life);

  for (const pop of state.popups) {
    pop.age += dt;
    pop.y += pop.vy * dt;
    pop.vy *= 0.92;
  }
  state.popups = state.popups.filter((pop) => pop.age < pop.life);

  for (const arc of state.slashArcs) arc.age += dt;
  state.slashArcs = state.slashArcs.filter((arc) => arc.age < arc.life);

  for (const seal of state.snareSeals) seal.age += dt;
  state.snareSeals = state.snareSeals.filter((seal) => seal.age < seal.life);
}

function seedTitleDemoScene(state) {
  state.mode = 'title';
  state.wave = 3;
  state.score = 148450;
  state.bestScore = 148450;
  state.rankGrade = 'SSS';
  state.player.x = 220;
  state.player.y = 485;
  state.player.angle = -0.35;
  state.player.trail = buildArcTrail(220, 485, 85, 610, 130, 505, 18);
  state.enemies = [];
  state.slipstreams = [];
  spawnEnemyEntity(state, 'darter', { x: 175, y: 215 });
  spawnEnemyEntity(state, 'swooper', { x: 1105, y: 245 });
  spawnEnemyEntity(state, 'lantern', { x: 1110, y: 540 });
  spawnEnemyEntity(state, 'pinwheel', { x: 185, y: 635 });
}

function stepTitleAttract(state, dt) {
  const p = state.player;
  const a = state.time * 0.9;
  const nx = 640 + Math.cos(a) * 320;
  const ny = 470 + Math.sin(a * 2) * 145;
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

  if (shot === 'attract') {
    seedTitleDemoScene(state);
    return;
  }

  if (shot === 'action') {
    state.wave = 4;
    state.waveProgress = 0.64;
    state.score = 18400;
    state.bestScore = 36800;
    state.lives = 3;
    state.rankGrade = 'S';
    addThreadHeat(state, 22);

    state.slipstreams.push({
      x0: 85, y0: 575, cx: 610, cy: 495, x2: 1185, y2: 465, width: 56, dir: 1, age: 1, life: 13,
    });

    const p = state.player;
    p.x = 775;
    p.y = 335;
    p.angle = -0.35;
    p.invuln = 0;
    p.inSlipstream = true;
    p.grazeFlash = 0.28;
    p.trail = buildLoopTrail(775, 335, 585, 425, 195, 128, 28);

    spawnEnemyEntity(state, 'darter', { x: 545, y: 440 });
    spawnEnemyEntity(state, 'darter', { x: 475, y: 475 });
    spawnEnemyEntity(state, 'lantern', { x: 625, y: 410 });
    spawnEnemyEntity(state, 'lantern', { x: 1060, y: 385 });
    spawnEnemyEntity(state, 'darter', { x: 895, y: 245 });
    spawnEnemyEntity(state, 'swooper', { x: 965, y: 550 });
    spawnEnemyEntity(state, 'ironprow', { x: 215, y: 248 });
    spawnEnemyEntity(state, 'pinwheel', { x: 245, y: 585 });

    executeSnapWhip(state, null);
    spawnGoldSpools(state, 665, 390, 5);
    p.trail = buildArcTrail(775, 335, 635, 232, 718, 240, 14);
    stepVisualEffects(state, 0.042);
    state.nearestThreatId = state.enemies.find((e) => e.x > 820 && e.y < 300)?.id ?? state.enemies[0]?.id ?? null;
    state.nearestThreatDist = 132;
    return;
  }

  if (shot === 'boss') {
    state.wave = 5;
    state.waveProgress = 0.72;
    state.score = 94020;
    state.bestScore = 94020;
    state.lives = 2;
    state.heat = 100;
    state.overdriveTimer = 4.6;
    state.multiplier = 16;
    state.rankGrade = 'SS';
    state.snareCount = 4;

    const p = state.player;
    p.x = 395;
    p.y = 335;
    p.angle = -1.25;
    p.invuln = 0;
    p.grazeFlash = 0.28;
    p.trail = buildArcTrail(395, 335, 495, 665, 250, 510, 24);

    spawnEnemyEntity(state, 'lantern', { x: 445, y: 495 });
    spawnEnemyEntity(state, 'darter', { x: 422, y: 415 });
    spawnEnemyEntity(state, 'swooper', { x: 472, y: 575 });

    const boss = spawnEnemyEntity(state, 'raijin', { x: 945, y: 315 });
    boss.drums[0].alive = false;

    const spokes = 12;
    for (let i = 0; i < spokes; i++) {
      const a = 0.22 + (Math.PI * 2 * i) / spokes;
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'raikyu',
        x: boss.x + Math.cos(a) * (162 + (i % 2) * 52),
        y: boss.y + Math.sin(a) * (162 + (i % 2) * 52),
        vx: Math.cos(a) * 245,
        vy: Math.sin(a) * 245,
        radius: 10.5,
        age: 0.4,
        alive: true,
      });
    }

    for (const [bx, by] of [[432, 455], [454, 525], [478, 602]]) {
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'raikyu',
        x: bx,
        y: by,
        vx: -220,
        vy: 40,
        radius: 10.5,
        age: 0.4,
        alive: true,
      });
    }

    state.thunderLanes.push({
      x1: boss.x,
      y1: boss.y,
      angle: Math.atan2(590 - boss.y, 120 - boss.x),
      width: 34,
      telegraph: 0.72,
      active: 0.26,
      age: 0.56,
    });

    const dragon = spawnEnemyEntity(state, 'dragon', { x: 675, y: 595 });
    dragon.angle = -2.85;
    dragon.segments = [
      { x: 716, y: 616 },
      { x: 760, y: 626 },
      { x: 806, y: 618 },
      { x: 850, y: 598 },
      { x: 892, y: 574 },
    ];
    spawnEnemyEntity(state, 'ironprow', { x: 165, y: 525 });
    spawnEnemyEntity(state, 'lantern', { x: 1125, y: 545 });
    spawnEnemyEntity(state, 'swooper', { x: 265, y: 270 });

    executeSnapWhip(state, null);
    p.trail = buildArcTrail(395, 335, 285, 410, 320, 320, 14);
    stepVisualEffects(state, 0.044);
    state.nearestThreatId = state.enemies.find((e) => e.kind === 'swooper')?.id ?? state.enemies[0]?.id ?? null;
    state.nearestThreatDist = 142;
    updateRankGrade(state);
    return;
  }

  if (shot === 'gameover') {
    state.wave = 8;
    state.waveProgress = 0.88;
    state.score = 148450;
    state.bestScore = 148450;
    state.bestChain = 32;
    state.snareCount = 6;
    state.rankGrade = 'SSS';
    state.lives = 0;
    addThreadHeat(state, 36);

    const p = state.player;
    p.x = 290;
    p.y = 430;
    p.angle = 0.4;
    p.invuln = 0;
    p.alive = false;
    p.trail = buildArcTrail(290, 430, 118, 285, 178, 420, 16);

    const killer = spawnEnemyEntity(state, 'swooper', { x: 344, y: 400 });
    killer.angle = Math.atan2(p.y - killer.y, p.x - killer.x);
    spawnEnemyEntity(state, 'ironprow', { x: 205, y: 625 });
    spawnEnemyEntity(state, 'darter', { x: 445, y: 205 });
    spawnEnemyEntity(state, 'lantern', { x: 1030, y: 210 });
    spawnEnemyEntity(state, 'dragon', { x: 1015, y: 620 });

    state.mode = 'gameover';
    state.deathCause = 'SEVERED BY TWIN-TAIL ONI SWOOPER';
    state.deathKiller = {
      id: killer.id,
      kind: killer.kind,
      label: killer.label,
      x: killer.x,
      y: killer.y,
      radius: killer.radius,
    };
    state.deathPos = { x: 312, y: 416 };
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

function buildLoopTrail(px, py, cx, cy, rx, ry, steps) {
  const pts = [{ x: px, y: py, age: 0 }];
  const startAng = Math.atan2((py - cy) / ry, (px - cx) / rx);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const a = startAng + t * Math.PI * 2.0;
    pts.push({
      x: cx + Math.cos(a) * rx,
      y: cy + Math.sin(a) * ry,
      age: t * 0.9,
    });
  }
  pts.push({ x: px - 14, y: py + 12, age: 0.95 });
  return pts;
}

const canvasEl = document.getElementById('game');
if (canvasEl) {
  bootArcadeGame(canvasEl);
}
