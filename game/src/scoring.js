import { getHeatTier } from './state.js';

export function awardSliceCombo(state, kills, grazeCount, impactPos, labelKind = '') {
  if (kills <= 0) return 0;
  const isSnare = labelKind === 'snare';
  const heatGain = kills * 14 + grazeCount * 14 + (isSnare ? 22 : kills >= 3 ? 10 : 0);
  addThreadHeat(state, heatGain);

  const mult = state.multiplier;
  const chainFactor = kills >= 2 ? kills : 1;
  const snareBonus = isSnare ? 2 : 1;
  const basePoints = 200;
  const total = Math.round(basePoints * kills * chainFactor * mult * snareBonus * (1 + grazeCount * 0.25));

  state.score += total;
  state.totalKills += kills;
  state.waveKills += kills;
  if (state.overdriveTimer > 0) state.overdriveKills += kills;
  if (isSnare) state.snareCount++;
  if (kills * mult > state.bestChain) {
    state.bestChain = kills * mult;
  }
  updateRankGrade(state);
  commitHighScore(state);

  const tier = getHeatTier(mult, state.overdriveTimer > 0);
  let tag = '';
  if (isSnare) {
    tag = `×${mult} SILK SNARE!`;
  } else if (labelKind === 'lantern') {
    tag = `×${mult} LANTERN CHAIN!`;
  } else if (kills >= 3) {
    tag = `×${mult} CHAIN ×${kills}!`;
  } else if (grazeCount > 0) {
    tag = `×${mult} RAZOR GRAZE!`;
  } else if (mult >= 2) {
    tag = `×${mult} ${tier.name}`;
  }

  const formatted = `+${total.toLocaleString('en-US')}${tag ? ' ' + tag : ''}`;
  const popupColor = isSnare ? '#FFE97D' : mult >= 8 ? '#FFF4CC' : '#FFD84D';
  const offsetX = isSnare ? impactPos.x - 42 : impactPos.x;
  const offsetY = isSnare ? impactPos.y - 146 : impactPos.y - 84;
  spawnPopup(state, offsetX, offsetY, formatted, popupColor, isSnare || kills >= 3 ? 32 : 26);

  if (isSnare || kills >= 2 || mult >= 4) {
    triggerHitstop(state, isSnare ? 0.068 : kills >= 3 ? 0.055 : 0.038);
    triggerShake(state, Math.min(11, 4.5 + kills * 1.8), 0.18);
  }
  return total;
}

export function spawnGoldSpools(state, x, y, count = 2) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / Math.max(1, count) + (state.time * 2.1) + 0.45;
    const spd = 135 + (i % 3) * 42;
    state.spools.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, age: 0, life: 7.5, value: 150 });
  }
}

export function updateGoldSpools(state, dt, audio) {
  const p = state.player;
  const magnetRange = p.snapActive > 0 ? 340 : p.inSlipstream ? 220 : 165;
  for (let i = state.spools.length - 1; i >= 0; i--) {
    const sp = state.spools[i];
    sp.age += dt;
    if (sp.age >= sp.life) {
      state.spools.splice(i, 1);
      continue;
    }
    const dx = p.x - sp.x;
    const dy = p.y - sp.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (p.alive && dist < magnetRange) {
      const pull = (1 - dist / magnetRange) * 760 + 260;
      sp.vx += (dx / dist) * pull * dt * 4.5;
      sp.vy += (dy / dist) * pull * dt * 4.5;
    }
    sp.vx *= 0.92;
    sp.vy *= 0.92;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;

    if (p.alive && dist <= 26) {
      state.score += sp.value * state.multiplier;
      addThreadHeat(state, 4);
      commitHighScore(state);
      updateRankGrade(state);
      spawnShards(state, sp.x, sp.y, 4, '#FFD84D', '#FFF9EC', 140);
      if (audio) audio.playSpoolPickup(state.muted);
      state.spools.splice(i, 1);
    }
  }
}

export function addThreadHeat(state, amount) {
  state.heat = Math.max(0, Math.min(100, state.heat + amount));
  if (state.heat >= 100 && state.overdriveTimer <= 0 && state.mode === 'playing') {
    state.overdriveTimer = 6.5;
    state.overdriveKills = 0;
    spawnShockwave(state, state.player.x, state.player.y, 180, '#FF2A4B', 7);
    spawnPopup(state, state.player.x, state.player.y - 68, 'GALE OVERDRIVE ×16!', '#FFE97D', 30);
  }
  state.multiplier = computeMultiplierFromHeat(state.heat, state.overdriveTimer > 0);
}

export function decayThreadHeat(state, dt) {
  if (state.overdriveTimer > 0) {
    state.overdriveTimer = Math.max(0, state.overdriveTimer - dt);
    if (state.overdriveTimer === 0) {
      if (state.overdriveKills >= 12 && state.lives < state.maxLives) {
        state.lives++;
        spawnPopup(state, state.player.x, state.player.y - 52, '+1 LIFE OVERDRIVE!', '#4EF2C8', 24);
      }
      state.heat = 62;
    }
    state.multiplier = computeMultiplierFromHeat(state.heat, state.overdriveTimer > 0);
    return;
  }
  if (state.heat <= 0) {
    state.multiplier = 1;
    return;
  }
  const rate = state.heat > 72 ? 5.8 : state.heat > 42 ? 4.6 : 3.5;
  state.heat = Math.max(0, state.heat - rate * dt);
  state.multiplier = computeMultiplierFromHeat(state.heat, false);
}

export function computeMultiplierFromHeat(heat, overdrive = false) {
  if (overdrive) return 16;
  if (heat >= 78) return 8;
  if (heat >= 48) return 4;
  if (heat >= 20) return 2;
  return 1;
}

export function updateRankGrade(state) {
  const s = state.score;
  if (s >= 140000 || state.bestChain >= 48) state.rankGrade = 'SSS';
  else if (s >= 85000 || state.bestChain >= 28) state.rankGrade = 'SS';
  else if (s >= 45000 || state.bestChain >= 16) state.rankGrade = 'S';
  else if (s >= 20000) state.rankGrade = 'A';
  else if (s >= 8000) state.rankGrade = 'B';
  else state.rankGrade = 'C';
}

export function commitHighScore(state) {
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    state.newBest = true;
    saveBestScore(state.bestScore);
  }
}

export function spawnPopup(state, x, y, text, color = '#FFD84D', size = 26) {
  let py = Math.max(114, Math.min(state.height - 70, y));
  for (const existing of state.popups) {
    if (Math.abs(existing.x - x) < 220 && Math.abs(existing.y - py) < 38) {
      py = Math.max(114, py - 42);
    }
  }
  state.popups.push({
    x: Math.max(150, Math.min(state.width - 150, x)),
    y: py,
    vy: -52,
    text,
    color,
    size,
    age: 0,
    life: 0.95,
  });
}

export function spawnShockwave(state, x, y, maxRadius, color, width = 5) {
  state.shockwaves.push({
    x,
    y,
    radius: 12,
    maxRadius,
    color,
    width,
    age: 0,
    life: 0.36,
  });
}

export function spawnShards(state, x, y, count, primaryColor, accentColor, speed = 260) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + ((i * 1.618) % 0.6);
    const spd = speed * (0.45 + ((i * 37) % 100) / 110);
    const kind = i < 2 ? 'half' : i % 3 === 0 ? 'spark' : 'paper';
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      rot: angle,
      vrot: (i % 2 === 0 ? 1 : -1) * (4 + (i % 5)),
      size: kind === 'half' ? 15 : 6.5 + (i % 6) * 1.6,
      color: i % 3 === 0 ? accentColor : primaryColor,
      age: 0,
      life: 0.4 + (i % 4) * 0.08,
      kind,
    });
  }
}

export function triggerHitstop(state, seconds) {
  state.hitstop = Math.max(state.hitstop, seconds);
}

export function triggerShake(state, magnitude, duration) {
  state.shakeMag = Math.max(state.shakeMag, magnitude);
  state.shakeTime = Math.max(state.shakeTime, duration);
}

export function loadBestScore() {
  try {
    const raw = window.localStorage.getItem('rokkaku_best_score_v1');
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score) {
  try {
    window.localStorage.setItem('rokkaku_best_score_v1', String(Math.floor(score)));
  } catch {
    // Ignore storage errors in sandboxed contexts.
  }
}
