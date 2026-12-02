import { getHeatTier } from './state.js';

export function drawCombatEffects(ctx, state, now = 0) {
  drawSlipstreams(ctx, state, now);
  drawThunderLanes(ctx, state);
  drawLanternLightPools(ctx, state);
  drawTelegraphs(ctx, state);
  drawSnareSeals(ctx, state);
  drawSlashArcs(ctx, state);
  drawSilkRibbon(ctx, state);
  drawGoldSpools(ctx, state, now);
  drawShockwaves(ctx, state);
}

export function drawForegroundFX(ctx, state) {
  drawNearestThreatLink(ctx, state);
  drawParticles(ctx, state);
  drawPopups(ctx, state);
}

function drawSlipstreams(ctx, state, now) {
  for (const s of state.slipstreams) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(78, 242, 200, 0.14)';
    ctx.lineWidth = s.width;
    ctx.beginPath();
    ctx.moveTo(s.x0, s.y0);
    ctx.quadraticCurveTo(s.cx, s.cy, s.x2, s.y2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(180, 252, 236, 0.34)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 16]);
    ctx.lineDashOffset = -(now * 0.08 * s.dir);
    ctx.beginPath();
    ctx.moveTo(s.x0, s.y0);
    ctx.quadraticCurveTo(s.cx, s.cy, s.x2, s.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

function drawThunderLanes(ctx, state) {
  for (const lane of state.thunderLanes) {
    const x2 = lane.x1 + Math.cos(lane.angle) * 1400;
    const y2 = lane.y1 + Math.sin(lane.angle) * 1400;
    const isFiring = lane.age >= lane.telegraph;
    ctx.save();
    ctx.lineCap = 'round';
    if (isFiring) {
      ctx.strokeStyle = 'rgba(255, 68, 34, 0.55)';
      ctx.lineWidth = lane.width + 16;
      ctx.beginPath();
      ctx.moveTo(lane.x1, lane.y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#FFD84D';
      ctx.lineWidth = lane.width * 0.52;
      ctx.stroke();

      ctx.strokeStyle = '#FFFDF5';
      ctx.lineWidth = 7;
      ctx.stroke();
    } else {
      const ratio = Math.min(1, lane.age / Math.max(0.01, lane.telegraph));
      ctx.strokeStyle = `rgba(255, 72, 42, ${0.18 + ratio * 0.24})`;
      ctx.lineWidth = lane.width;
      ctx.beginPath();
      ctx.moveTo(lane.x1, lane.y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = ratio > 0.7 ? '#FFF3CC' : '#FF5A36';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.moveTo(lane.x1, lane.y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
}

function drawLanternLightPools(ctx, state) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.kind === 'lantern') {
      const g = ctx.createRadialGradient(e.x, e.y, 10, e.x, e.y, 118);
      g.addColorStop(0, 'rgba(255, 200, 72, 0.42)');
      g.addColorStop(0.55, 'rgba(255, 116, 30, 0.14)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 118, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'raijin') {
      const g = ctx.createRadialGradient(e.x, e.y, 24, e.x, e.y, 210);
      g.addColorStop(0, 'rgba(255, 92, 42, 0.34)');
      g.addColorStop(0.6, 'rgba(196, 28, 48, 0.12)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 210, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const sw of state.shockwaves) {
    const t = 1 - sw.age / sw.life;
    if (t <= 0) continue;
    const g = ctx.createRadialGradient(sw.x, sw.y, 6, sw.x, sw.y, sw.radius * 1.25);
    g.addColorStop(0, `rgba(255, 212, 104, ${0.34 * t})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius * 1.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTelegraphs(ctx, state) {
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.telegraph > 0) {
      const ratio = 1 - e.telegraph / 0.45;
      const r = e.radius + (1 - ratio) * 34;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 68, 34, 0.18)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ratio > 0.72 ? '#FFF3DC' : '#FF6A3D';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (e.kind === 'swooper') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 84, 72, 0.34)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(e.angle) * 90, e.y + Math.sin(e.angle) * 90);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawSnareSeals(ctx, state) {
  for (const seal of state.snareSeals) {
    const t = 1 - seal.age / seal.life;
    if (t <= 0 || !seal.poly || seal.poly.length < 3) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.3);
    ctx.beginPath();
    ctx.moveTo(seal.poly[0].x, seal.poly[0].y);
    for (let i = 1; i < seal.poly.length; i++) ctx.lineTo(seal.poly[i].x, seal.poly[i].y);
    ctx.closePath();

    const grad = ctx.createRadialGradient(seal.center.x, seal.center.y, 10, seal.center.x, seal.center.y, 175);
    grad.addColorStop(0, 'rgba(255, 232, 128, 0.42)');
    grad.addColorStop(0.65, 'rgba(255, 140, 36, 0.22)');
    grad.addColorStop(1, 'rgba(255, 58, 36, 0.08)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = '#FFD84D';
    ctx.lineWidth = 4.5 * t + 1.5;
    ctx.stroke();

    ctx.strokeStyle = '#FFFDF0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
      const r = 46 * (1.15 - t * 0.25);
      const px = seal.center.x + Math.cos(a) * r;
      const py = seal.center.y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

function drawSlashArcs(ctx, state) {
  for (const arc of state.slashArcs) {
    const t = 1 - arc.age / arc.life;
    if (t <= 0) continue;
    ctx.save();
    const dx = arc.x2 - arc.x1;
    const dy = arc.y2 - arc.y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const mx = (arc.x1 + arc.x2) * 0.5 + nx * 28;
    const my = (arc.y1 + arc.y2) * 0.5 + ny * 28;

    if (arc.curve && arc.curve.length >= 3) {
      const fanGrad = ctx.createLinearGradient(arc.x1, arc.y1, arc.x2, arc.y2);
      fanGrad.addColorStop(0, 'rgba(255, 240, 180, 0.48)');
      fanGrad.addColorStop(0.5, arc.color);
      fanGrad.addColorStop(1, 'rgba(255, 48, 36, 0.14)');
      ctx.fillStyle = fanGrad;
      ctx.globalAlpha = 0.38 * t;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      for (const pt of arc.curve) ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(arc.x2, arc.y2);
      ctx.closePath();
      ctx.fill();
    }

    const halfW = (11 * t + 3.5);
    ctx.globalAlpha = Math.min(1, t * 1.35);
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    ctx.quadraticCurveTo(mx + nx * halfW, my + ny * halfW, arc.x2, arc.y2);
    ctx.quadraticCurveTo(mx - nx * halfW * 0.55, my - ny * halfW * 0.55, arc.x1, arc.y1);
    ctx.closePath();

    ctx.strokeStyle = '#090D12';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = arc.color;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    ctx.quadraticCurveTo(mx + nx * halfW * 0.42, my + ny * halfW * 0.42, arc.x2, arc.y2);
    ctx.quadraticCurveTo(mx - nx * halfW * 0.2, my - ny * halfW * 0.2, arc.x1, arc.y1);
    ctx.closePath();
    ctx.fillStyle = arc.core;
    ctx.fill();

    ctx.restore();
  }
}

function drawSilkRibbon(ctx, state) {
  const p = state.player;
  const trail = p.trail;
  if (!trail || trail.length < 2) return;
  const tier = getHeatTier(state.multiplier, state.overdriveTimer > 0);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(trail[0].x, trail[0].y);
  for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i].x, trail[i].y);
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.strokeStyle = p.armedLoop ? '#FFE97D' : tier.edge;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  ctx.strokeStyle = tier.core;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const tail = trail[trail.length - 1];
  ctx.fillStyle = tier.edge;
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(tail.x, tail.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGoldSpools(ctx, state, now) {
  for (const sp of state.spools) {
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(now * 0.008 + sp.age * 4);
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.strokeStyle = '#090D12';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#FFE46B';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawShockwaves(ctx, state) {
  for (const sw of state.shockwaves) {
    const t = 1 - sw.age / sw.life;
    if (t <= 0) continue;
    ctx.save();
    ctx.globalAlpha = t * 0.92;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = Math.max(2, sw.width * t);
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawNearestThreatLink(ctx, state) {
  if (state.mode !== 'playing' || !state.player.alive) return;
  if (!state.nearestThreatId || state.nearestThreatDist > 210) return;
  const target = state.enemies.find((e) => e.id === state.nearestThreatId) ||
    state.projectiles.find((pr) => pr.id === state.nearestThreatId);
  if (!target) return;

  const p = state.player;
  const urgency = Math.max(0.25, 1 - state.nearestThreatDist / 210);
  ctx.save();
  ctx.strokeStyle = urgency > 0.65 ? '#FF6A3D' : '#4EF2C8';
  ctx.globalAlpha = 0.34 + urgency * 0.42;
  ctx.lineWidth = 2.8;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);

  if (p.grazeFlash > 0 && state.nearestThreatDist < 175) {
    const mx = (p.x + target.x) * 0.5;
    const my = Math.min(p.y, target.y) - 34;
    ctx.globalAlpha = 1;
    drawStrokedText(ctx, `GRAZE ×${state.multiplier}!`, mx, my, '900 20px "Trebuchet MS", "Arial Black", sans-serif', '#4EF2C8', 5, 'center');
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    const t = 1 - pt.age / pt.life;
    if (t <= 0) continue;
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    ctx.globalAlpha = Math.min(1, t * 1.35);
    if (pt.kind === 'spark') {
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size * 0.9, -2.4, pt.size * 1.8, 4.8);
    } else if (pt.kind === 'half') {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#090D12';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, -pt.size * 0.95);
      ctx.lineTo(pt.size * 0.8, 0);
      ctx.lineTo(0, pt.size * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#090D12';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -pt.size * 0.72);
      ctx.lineTo(pt.size * 0.68, 0);
      ctx.lineTo(0, pt.size * 0.72);
      ctx.lineTo(-pt.size * 0.68, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPopups(ctx, state) {
  for (const pop of state.popups) {
    const t = 1 - pop.age / pop.life;
    if (t <= 0) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.45);
    drawStrokedText(ctx, pop.text, pop.x, pop.y, `900 ${pop.size}px "Trebuchet MS", "Arial Black", sans-serif`, pop.color, 6, 'center');
    ctx.restore();
  }
}

function drawStrokedText(ctx, text, x, y, font, fill, strokeWidth, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(4, 7, 12, 0.78)';
  ctx.fillText(text, x, y + 3);
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = strokeWidth;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}
