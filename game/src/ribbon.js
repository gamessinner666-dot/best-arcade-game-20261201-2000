import { getHeatTier } from './state.js';
import { addThreadHeat, awardSliceCombo, saveBestScore, spawnPopup, spawnShards, spawnShockwave, triggerHitstop, triggerShake } from './scoring.js';

export function updateSilkRibbon(state, dt, snapTriggered, audio) {
  const p = state.player;
  if (!p.alive) return;

  if (p.snapCooldown > 0) p.snapCooldown = Math.max(0, p.snapCooldown - dt);
  if (p.snapActive > 0) {
    p.snapActive = Math.max(0, p.snapActive - dt);
    if (p.snapActive === 0) {
      p.snapChord = null;
      p.snapSweepPoly = null;
    }
  }
  if (p.grazeFlash > 0) p.grazeFlash = Math.max(0, p.grazeFlash - dt);

  const trail = p.trail;
  for (let i = 0; i < trail.length; i++) {
    trail[i].age += dt;
  }
  const head = trail[0];
  if (!head || Math.hypot(p.x - head.x, p.y - head.y) >= 8) {
    trail.unshift({ x: p.x, y: p.y, age: 0 });
  }
  while (trail.length > 42 || (trail.length > 6 && trail[trail.length - 1].age > 1.15)) {
    trail.pop();
  }

  checkPassiveGrazes(state, audio);

  if (snapTriggered && p.snapCooldown <= 0 && trail.length >= 4) {
    executeSnapWhip(state, audio);
  }
}

export function executeSnapWhip(state, audio) {
  const p = state.player;
  const tail = p.trail[p.trail.length - 1];
  const ax = p.x;
  const ay = p.y;
  const bx = tail.x;
  const by = tail.y;

  const chordLen = Math.hypot(bx - ax, by - ay);
  const effectiveBx = chordLen < 85 ? ax - Math.cos(p.angle) * 180 : bx;
  const effectiveBy = chordLen < 85 ? ay - Math.sin(p.angle) * 180 : by;

  const sweepPoly = p.trail.map((pt) => ({ x: pt.x, y: pt.y }));
  p.snapChord = { x1: ax, y1: ay, x2: effectiveBx, y2: effectiveBy };
  p.snapSweepPoly = sweepPoly;
  p.snapActive = 0.16;
  p.snapCooldown = 0.28;

  const tier = getHeatTier(state.multiplier);
  state.slashArcs.push({
    x1: ax,
    y1: ay,
    x2: effectiveBx,
    y2: effectiveBy,
    curve: sweepPoly.slice(0, 18),
    color: tier.edge,
    core: tier.core,
    age: 0,
    life: 0.26,
  });

  if (audio) audio.playSnapWhip(state.multiplier, state.muted);

  let grazeNearPlayer = 0;
  for (const e of state.enemies) {
    if (!e.alive || e.telegraph > 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d <= p.grazeRadius + e.radius + 14) {
      grazeNearPlayer++;
      p.grazeFlash = 0.28;
    }
  }

  const sliced = [];
  const deflected = [];
  for (const e of state.enemies) {
    if (!e.alive || e.telegraph > 0) continue;
    const hitChord = distPointToSegment(e.x, e.y, ax, ay, effectiveBx, effectiveBy) <= e.radius + 20;
    const hitTrail = isNearTrail(e.x, e.y, sweepPoly, e.radius + 14);
    if (!hitChord && !hitTrail) continue;

    if (e.kind === 'ironprow' && isFrontalShieldHit(e, ax, ay, effectiveBx, effectiveBy)) {
      deflected.push(e);
      continue;
    }
    sliced.push(e);
  }

  for (const e of deflected) {
    e.shieldFlash = 0.24;
    e.vx -= Math.cos(e.angle) * 75;
    e.vy -= Math.sin(e.angle) * 75;
    spawnShards(state, e.x + Math.cos(e.angle) * 20, e.y + Math.sin(e.angle) * 20, 7, '#FFD84D', '#FFF9EC', 210);
    spawnPopup(state, e.x, e.y - 26, 'FLANK SHIELD!', '#FFD84D', 18);
    if (audio) audio.playIronClang(state.muted);
  }

  if (sliced.length > 0) {
    let totalKills = 0;
    let sumX = 0;
    let sumY = 0;
    const lanternBlasts = [];

    for (const e of sliced) {
      if (!e.alive) continue;
      if (e.kind === 'raijin') {
        const nodeKilled = damageRaijinBoss(state, e, ax, ay, effectiveBx, effectiveBy, audio);
        if (nodeKilled) {
          totalKills++;
          sumX += e.x;
          sumY += e.y;
        }
        continue;
      }
      if (e.kind === 'dragon') {
        const chainKills = severDragonTrain(state, e);
        totalKills += chainKills;
        sumX += e.x * chainKills;
        sumY += e.y * chainKills;
        continue;
      }

      e.alive = false;
      totalKills++;
      sumX += e.x;
      sumY += e.y;
      spawnShards(state, e.x, e.y, 12, e.primaryColor, '#FFF9EC', 290);
      spawnShockwave(state, e.x, e.y, 64, tier.edge, 4.5);

      if (e.kind === 'lantern') {
        lanternBlasts.push({ x: e.x, y: e.y });
      }
    }

    for (const blast of lanternBlasts) {
      if (audio) audio.playLanternBoom(state.muted);
      spawnShockwave(state, blast.x, blast.y, 175, '#FFB020', 7);
      spawnShards(state, blast.x, blast.y, 18, '#FFB020', '#FF4422', 360);
      for (const other of state.enemies) {
        if (!other.alive || other.telegraph > 0) continue;
        if (Math.hypot(other.x - blast.x, other.y - blast.y) <= 175 + other.radius) {
          if (other.kind === 'raijin') {
            damageRaijinBoss(state, other, blast.x, blast.y, other.x, other.y, audio);
          } else {
            other.alive = false;
            totalKills++;
            sumX += other.x;
            sumY += other.y;
            spawnShards(state, other.x, other.y, 10, other.primaryColor, '#FFD84D', 260);
          }
        }
      }
    }

    if (totalKills > 0) {
      const center = { x: sumX / totalKills, y: sumY / totalKills };
      const labelKind = lanternBlasts.length > 0 ? 'lantern' : '';
      awardSliceCombo(state, totalKills, grazeNearPlayer, center, labelKind);
      if (audio) audio.playSliceChain(totalKills, state.multiplier, state.muted);
    }
  }

  for (const proj of state.projectiles) {
    if (!proj.alive) continue;
    if (distPointToSegment(proj.x, proj.y, ax, ay, effectiveBx, effectiveBy) <= proj.radius + 14) {
      proj.alive = false;
      spawnShards(state, proj.x, proj.y, 5, '#FF6A3D', '#FFF3DC', 150);
    }
  }

  p.trail = [{ x: p.x, y: p.y, age: 0 }];
}

function checkPassiveGrazes(state, audio) {
  const p = state.player;
  for (const e of state.enemies) {
    if (!e.alive || e.telegraph > 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    const safeMin = p.radius + e.radius + 4;
    const grazeMax = p.grazeRadius + e.radius;
    if (d > safeMin && d <= grazeMax && e.grazeCooldown <= 0) {
      e.grazeCooldown = 0.75;
      p.grazeFlash = 0.22;
      state.grazeCount++;
      addThreadHeat(state, 10);
      state.score += 50 * state.multiplier;
      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        state.newBest = true;
        saveBestScore(state.bestScore);
      }
      spawnShards(state, (p.x + e.x) * 0.5, (p.y + e.y) * 0.5, 4, '#4EF2C8', '#FFF9EC', 140);
      if (audio) audio.playGrazeTick(state.muted);
    }
  }
}

function isFrontalShieldHit(enemy, x1, y1, x2, y2) {
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const dx = mx - enemy.x;
  const dy = my - enemy.y;
  const len = Math.hypot(dx, dy) || 1;
  const fx = Math.cos(enemy.angle);
  const fy = Math.sin(enemy.angle);
  const dot = (dx / len) * fx + (dy / len) * fy;
  return dot > 0.42;
}

function severDragonTrain(state, head) {
  head.alive = false;
  let kills = 1;
  spawnShards(state, head.x, head.y, 14, '#FF4422', '#FFD84D', 310);
  spawnShockwave(state, head.x, head.y, 76, '#FF5A36', 5);
  if (head.segments) {
    for (const seg of head.segments) {
      kills++;
      spawnShards(state, seg.x, seg.y, 7, '#FF7A28', '#FFF3DC', 240);
    }
    head.segments = [];
  }
  return kills;
}

function damageRaijinBoss(state, boss, x1, y1, x2, y2, audio) {
  let hitNode = null;
  let bestDist = Infinity;
  for (const node of boss.drums) {
    if (!node.alive) continue;
    const wx = boss.x + node.ox;
    const wy = boss.y + node.oy;
    const d = distPointToSegment(wx, wy, x1, y1, x2, y2);
    if (d < bestDist) {
      bestDist = d;
      hitNode = node;
    }
  }
  if (!hitNode) return false;
  hitNode.alive = false;
  const wx = boss.x + hitNode.ox;
  const wy = boss.y + hitNode.oy;
  spawnShockwave(state, wx, wy, 92, '#FFD84D', 6);
  spawnShards(state, wx, wy, 16, '#FF4422', '#FFD84D', 340);
  triggerHitstop(state, 0.06);
  triggerShake(state, 9, 0.22);

  const remaining = boss.drums.filter((d) => d.alive).length;
  if (remaining === 0) {
    boss.alive = false;
    state.score += 10000;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      state.newBest = true;
      saveBestScore(state.bestScore);
    }
    if (state.lives < state.maxLives) state.lives++;
    spawnShockwave(state, boss.x, boss.y, 240, '#FFD84D', 9);
    spawnShards(state, boss.x, boss.y, 32, '#FF4422', '#FFD84D', 420);
    spawnPopup(state, boss.x, boss.y - 36, 'RAIJIN SEVERED! +10,000', '#FFD84D', 32);
    if (audio) audio.playWaveFanfare(state.muted);
  }
  return true;
}

function isNearTrail(px, py, pts, threshold) {
  for (let i = 0; i < pts.length - 1; i++) {
    if (distPointToSegment(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= threshold) {
      return true;
    }
  }
  return false;
}

export function distPointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
