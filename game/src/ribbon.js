import { getHeatTier } from './state.js';
import { addThreadHeat, awardSliceCombo, commitHighScore, spawnGoldSpools, spawnPopup, spawnShards, spawnShockwave, triggerHitstop, triggerShake, updateRankGrade } from './scoring.js';

export function updateSilkRibbon(state, dt, snap, audio) {
  const p = state.player;
  if (!p.alive) return false;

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
  for (let i = 0; i < trail.length; i++) trail[i].age += dt;
  const head = trail[0];
  if (!head || Math.hypot(p.x - head.x, p.y - head.y) >= 8) {
    trail.unshift({ x: p.x, y: p.y, age: 0 });
  }
  const maxNodes = p.inSlipstream ? 62 : 44;
  const maxAge = p.inSlipstream ? 1.45 : 1.15;
  while (trail.length > maxNodes || (trail.length > 6 && trail[trail.length - 1].age > maxAge)) {
    trail.pop();
  }

  const liveLoop = detectSilkLoop(trail);
  if (liveLoop) {
    p.armedLoop = liveLoop;
    p.armedLoopGrace = 0.28;
  } else if (p.armedLoopGrace > 0) {
    p.armedLoopGrace = Math.max(0, p.armedLoopGrace - dt);
    if (p.armedLoopGrace === 0) p.armedLoop = null;
  }

  checkPassiveGrazes(state, audio);

  if (snap && p.snapCooldown <= 0 && trail.length >= 4) {
    executeSnapWhip(state, audio);
    return true;
  }
  return false;
}

export function executeSnapWhip(state, audio) {
  const p = state.player;
  const tail = p.trail[p.trail.length - 1];
  const ax = p.x;
  const ay = p.y;
  const bx = tail.x;
  const by = tail.y;

  const chordLen = Math.hypot(bx - ax, by - ay);
  const effectiveBx = chordLen < 85 ? ax - Math.cos(p.angle) * 190 : bx;
  const effectiveBy = chordLen < 85 ? ay - Math.sin(p.angle) * 190 : by;

  const loop = p.armedLoop ?? detectSilkLoop(p.trail);
  const sweepPoly = p.trail.map((pt) => ({ x: pt.x, y: pt.y }));
  p.snapChord = { x1: ax, y1: ay, x2: effectiveBx, y2: effectiveBy };
  p.snapSweepPoly = sweepPoly;
  p.snapActive = 0.18;
  p.snapCooldown = state.overdriveTimer > 0 ? 0.16 : 0.28;

  const tier = getHeatTier(state.multiplier, state.overdriveTimer > 0);
  state.slashArcs.push({
    x1: ax,
    y1: ay,
    x2: effectiveBx,
    y2: effectiveBy,
    curve: sweepPoly.slice(0, 20),
    color: tier.edge,
    core: tier.core,
    glow: tier.glow,
    isSnare: Boolean(loop),
    age: 0,
    life: 0.30,
  });

  if (loop) {
    state.snareSeals.push({
      poly: loop.poly,
      center: loop.center,
      color: tier.glow,
      edge: tier.edge,
      age: 0,
      life: 0.44,
    });
    spawnShockwave(state, loop.center.x, loop.center.y, 148, '#FFD84D', 6);
    if (audio) audio.playSilkSnare(state.muted);
  } else if (audio) {
    audio.playSnapWhip(state.multiplier, state.muted);
  }

  let grazeNearPlayer = 0;
  const grazeRange = p.grazeRadius + (p.inSlipstream ? 20 : 0);
  for (const e of state.enemies) {
    if (!e.alive || e.telegraph > 0) continue;
    if (Math.hypot(e.x - p.x, e.y - p.y) <= grazeRange + e.radius + 14) {
      grazeNearPlayer++;
      p.grazeFlash = 0.3;
    }
  }

  const sliced = [];
  const deflected = [];
  let snareHitAny = false;

  for (const e of state.enemies) {
    if (!e.alive || e.telegraph > 0) continue;
    const insideSnare = loop && pointInPolygon(e.x, e.y, loop.poly);
    let hitChord = distPointToSegment(e.x, e.y, ax, ay, effectiveBx, effectiveBy) <= e.radius + 22;
    if (!hitChord && e.kind === 'raijin' && e.drums) {
      hitChord = e.drums.some((d) => d.alive && distPointToSegment(e.x + d.ox, e.y + d.oy, ax, ay, effectiveBx, effectiveBy) <= 36);
    }
    const hitTrail = isNearTrail(e.x, e.y, sweepPoly, e.radius + 15);
    if (!insideSnare && !hitChord && !hitTrail) continue;

    if (!insideSnare && e.kind === 'ironprow' && isFrontalShieldHit(e, ax, ay, effectiveBx, effectiveBy)) {
      deflected.push(e);
      continue;
    }
    if (insideSnare) snareHitAny = true;
    sliced.push(e);
  }

  for (const e of deflected) {
    e.shieldFlash = 0.24;
    e.vx -= Math.cos(e.angle) * 75;
    e.vy -= Math.sin(e.angle) * 75;
    spawnShards(state, e.x + Math.cos(e.angle) * 20, e.y + Math.sin(e.angle) * 20, 7, '#FFD84D', '#FFF9EC', 210);
    spawnPopup(state, e.x, e.y - 28, 'FLANK OR SNARE!', '#FFD84D', 18);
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
        if (damageRaijinBoss(state, e, ax, ay, effectiveBx, effectiveBy, audio)) {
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
      spawnShards(state, e.x, e.y, 12, e.primaryColor, '#FFF9EC', 300);
      spawnShockwave(state, e.x, e.y, 68, tier.edge, 4.5);
      spawnGoldSpools(state, e.x, e.y, 2);

      if (e.kind === 'lantern') lanternBlasts.push({ x: e.x, y: e.y });
    }

    for (const blast of lanternBlasts) {
      if (audio) audio.playLanternBoom(state.muted);
      spawnShockwave(state, blast.x, blast.y, 185, '#FFB020', 7.5);
      spawnShards(state, blast.x, blast.y, 18, '#FFB020', '#FF4422', 360);
      for (const other of state.enemies) {
        if (!other.alive || other.telegraph > 0) continue;
        if (Math.hypot(other.x - blast.x, other.y - blast.y) <= 185 + other.radius) {
          if (other.kind === 'raijin') {
            if (damageRaijinBoss(state, other, blast.x, blast.y, other.x, other.y, audio)) {
              totalKills++;
              sumX += other.x;
              sumY += other.y;
            }
          } else {
            other.alive = false;
            totalKills++;
            sumX += other.x;
            sumY += other.y;
            spawnShards(state, other.x, other.y, 10, other.primaryColor, '#FFD84D', 260);
            spawnGoldSpools(state, other.x, other.y, 2);
          }
        }
      }
    }

    if (totalKills > 0) {
      const center = { x: sumX / totalKills, y: sumY / totalKills };
      const labelKind = snareHitAny ? 'snare' : lanternBlasts.length > 0 ? 'lantern' : '';
      awardSliceCombo(state, totalKills, grazeNearPlayer, center, labelKind);
      if (audio) audio.playSliceChain(totalKills, state.multiplier, state.muted);
    }
  }

  let cancelled = 0;
  let cancelX = 0;
  let cancelY = 0;
  for (const proj of state.projectiles) {
    if (!proj.alive) continue;
    const bySnare = loop && pointInPolygon(proj.x, proj.y, loop.poly);
    const byChord = distPointToSegment(proj.x, proj.y, ax, ay, effectiveBx, effectiveBy) <= proj.radius + 18;
    if (bySnare || byChord) {
      proj.alive = false;
      cancelled++;
      cancelX += proj.x;
      cancelY += proj.y;
      spawnShockwave(state, proj.x, proj.y, 44, '#FFE46B', 4);
      spawnShards(state, proj.x, proj.y, 6, '#FFE46B', '#FFF9EC', 180);
      spawnGoldSpools(state, proj.x, proj.y, 1);
    }
  }

  if (cancelled > 0) {
    state.score += cancelled * 250 * state.multiplier;
    addThreadHeat(state, cancelled * 3);
    commitHighScore(state);
    updateRankGrade(state);
    if (audio) audio.playBulletCancel(state.muted);
    if (cancelled >= 2) {
      spawnPopup(state, cancelX / cancelled, cancelY / cancelled + 42, `BULLET CANCEL ×${cancelled}!`, '#FFE46B', 22);
    }
  }

  p.trail = [{ x: p.x, y: p.y, age: 0 }];
  p.armedLoop = null;
  p.armedLoopGrace = 0;
}

export function detectSilkLoop(trail) {
  if (!trail || trail.length < 10) return null;
  const head = trail[0];
  for (let i = 7; i < trail.length; i++) {
    if (Math.hypot(head.x - trail[i].x, head.y - trail[i].y) <= 58) {
      const poly = trail.slice(0, i + 1).map((pt) => ({ x: pt.x, y: pt.y }));
      const area = polygonArea(poly);
      if (area >= 2600) return { poly, center: polygonCentroid(poly), area };
    }
  }
  return null;
}

function checkPassiveGrazes(state, audio) {
  const p = state.player;
  const grazeMaxBase = p.grazeRadius + (p.inSlipstream ? 20 : 0);
  for (const e of state.enemies) {
    if (!e.alive || e.telegraph > 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    const safeMin = p.radius + e.radius + 4;
    if (d > safeMin && d <= grazeMaxBase + e.radius && e.grazeCooldown <= 0) {
      e.grazeCooldown = 0.72;
      p.grazeFlash = 0.28;
      state.grazeCount++;
      addThreadHeat(state, 10);
      state.score += 50 * state.multiplier;
      commitHighScore(state);
      updateRankGrade(state);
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
  return (dx / len) * Math.cos(enemy.angle) + (dy / len) * Math.sin(enemy.angle) > 0.42;
}

function severDragonTrain(state, head) {
  head.alive = false;
  let kills = 1;
  spawnShards(state, head.x, head.y, 14, '#FF4422', '#FFD84D', 310);
  spawnShockwave(state, head.x, head.y, 78, '#FF5A36', 5);
  spawnGoldSpools(state, head.x, head.y, 2);
  if (head.segments) {
    for (const seg of head.segments) {
      kills++;
      spawnShards(state, seg.x, seg.y, 7, '#FF7A28', '#FFF3DC', 240);
      spawnGoldSpools(state, seg.x, seg.y, 1);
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
    const d = distPointToSegment(boss.x + node.ox, boss.y + node.oy, x1, y1, x2, y2);
    if (d < bestDist) {
      bestDist = d;
      hitNode = node;
    }
  }
  if (!hitNode) return false;
  hitNode.alive = false;
  const wx = boss.x + hitNode.ox;
  const wy = boss.y + hitNode.oy;
  spawnShockwave(state, wx, wy, 108, '#FFD84D', 6.5);
  spawnShards(state, wx, wy, 18, '#FF4422', '#FFD84D', 360);
  triggerHitstop(state, 0.065);
  triggerShake(state, 10, 0.24);

  if (boss.drums.every((d) => !d.alive)) {
    boss.alive = false;
    state.score += 15000;
    commitHighScore(state);
    updateRankGrade(state);
    if (state.lives < state.maxLives) state.lives++;
    for (const pr of state.projectiles) {
      if (!pr.alive) continue;
      pr.alive = false;
      spawnGoldSpools(state, pr.x, pr.y, 1);
    }
    spawnShockwave(state, boss.x, boss.y, 280, '#FFD84D', 10);
    spawnShards(state, boss.x, boss.y, 34, '#FF4422', '#FFD84D', 430);
    spawnPopup(state, boss.x, boss.y - 44, 'RAIJIN SEVERED! +15,000', '#FFE97D', 34);
    if (audio) audio.playWaveFanfare(state.muted);
  }
  return true;
}

function polygonArea(poly) {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area) * 0.5;
}

function polygonCentroid(poly) {
  let x = 0;
  let y = 0;
  for (const pt of poly) {
    x += pt.x;
    y += pt.y;
  }
  return { x: x / poly.length, y: y / poly.length };
}

function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = (yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-6) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isNearTrail(px, py, pts, threshold) {
  for (let i = 0; i < pts.length - 1; i++) {
    if (distPointToSegment(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= threshold) return true;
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
