import { getHeatTier } from './state.js';

export function awardSliceCombo(state, kills, grazeCount, impactPos, labelKind = '') {
  if (kills <= 0) return 0;
  const heatGain = kills * 14 + grazeCount * 14 + (kills >= 3 ? 10 : 0);
  addThreadHeat(state, heatGain);
  const mult = state.multiplier;
  const chainFactor = kills >= 2 ? kills : 1;
  const basePoints = 200;
  const total = Math.round(basePoints * kills * chainFactor * mult * (1 + grazeCount * 0.25));

  state.score += total;
  state.totalKills += kills;
  state.waveKills += kills;
  if (kills * mult > state.bestChain) {
    state.bestChain = kills * mult;
  }
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    state.newBest = true;
    saveBestScore(state.bestScore);
  }

  const tier = getHeatTier(mult);
  let tag = '';
  if (labelKind === 'lantern') {
    tag = `×${mult} LANTERN CHAIN!`;
  } else if (kills >= 3) {
    tag = `×${mult} CHAIN ×${kills}!`;
  } else if (grazeCount > 0) {
    tag = `×${mult} RAZOR GRAZE!`;
  } else if (mult >= 2) {
    tag = `×${mult} ${tier.name}`;
  }

  const formatted = `+${total.toLocaleString('en-US')}${tag ? ' ' + tag : ''}`;
  const popupColor = mult >= 8 ? '#FFF4CC' : '#FFD84D';
  spawnPopup(state, impactPos.x, impactPos.y - 72, formatted, popupColor, kills >= 2 || grazeCount > 0 ? 30 : 24);

  if (kills >= 2 || mult >= 4) {
    triggerHitstop(state, kills >= 3 ? 0.055 : 0.038);
    triggerShake(state, Math.min(10, 4 + kills * 1.8), 0.16);
  }
  return total;
}

export function addThreadHeat(state, amount) {
  state.heat = Math.max(0, Math.min(100, state.heat + amount));
  state.multiplier = computeMultiplierFromHeat(state.heat);
}

export function decayThreadHeat(state, dt) {
  if (state.heat <= 0) {
    state.multiplier = 1;
    return;
  }
  const rate = state.heat > 72 ? 6.2 : state.heat > 42 ? 5.0 : 3.8;
  state.heat = Math.max(0, state.heat - rate * dt);
  state.multiplier = computeMultiplierFromHeat(state.heat);
}

export function computeMultiplierFromHeat(heat) {
  if (heat >= 78) return 8;
  if (heat >= 48) return 4;
  if (heat >= 20) return 2;
  return 1;
}

export function spawnPopup(state, x, y, text, color = '#FFD84D', size = 24) {
  state.popups.push({
    x: Math.max(120, Math.min(state.width - 120, x)),
    y: Math.max(104, Math.min(state.height - 60, y)),
    vy: -56,
    text,
    color,
    size,
    age: 0,
    life: 0.92,
  });
}

export function spawnShockwave(state, x, y, maxRadius, color, width = 5) {
  state.shockwaves.push({
    x,
    y,
    radius: 10,
    maxRadius,
    color,
    width,
    age: 0,
    life: 0.34,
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
      size: kind === 'half' ? 14 : 6 + (i % 6) * 1.6,
      color: i % 3 === 0 ? accentColor : primaryColor,
      age: 0,
      life: 0.38 + (i % 4) * 0.08,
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
    // Ignore storage errors in sandboxed/private contexts.
  }
}
