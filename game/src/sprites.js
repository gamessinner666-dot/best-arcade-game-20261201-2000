import { getHeatTier } from './state.js';

export function drawAllSprites(ctx, state, now = 0) {
  drawProjectiles(ctx, state, now);
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.kind === 'darter') drawDarterKite(ctx, e, now);
    else if (e.kind === 'swooper') drawSwooperKite(ctx, e, now);
    else if (e.kind === 'lantern') drawLanternKite(ctx, e, now);
    else if (e.kind === 'ironprow') drawIronProwKite(ctx, e);
    else if (e.kind === 'dragon') drawDragonTrain(ctx, e, now);
    else if (e.kind === 'raijin') drawRaijinBoss(ctx, e, now);
  }
  drawPlayerKite(ctx, state, now);
}

function drawPlayerKite(ctx, state, now) {
  const p = state.player;
  const tier = getHeatTier(state.multiplier, state.overdriveTimer > 0);

  if (!p.alive && state.mode === 'gameover') {
    drawSeveredPlayerKite(ctx, p, tier);
    return;
  }
  if (!p.alive) return;

  ctx.save();
  ctx.translate(p.x, p.y);

  if (p.grazeFlash > 0) {
    ctx.strokeStyle = '#4EF2C8';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 56, p.angle - 0.9, p.angle + 0.9);
    ctx.stroke();
    ctx.strokeStyle = '#FFF9EC';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 56, p.angle - 0.55, p.angle + 0.55);
    ctx.stroke();
  }

  if (p.invuln > 0) {
    ctx.strokeStyle = '#FFD84D';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 44 + Math.sin(now * 0.025) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.rotate(p.angle + Math.PI / 2);

  ctx.fillStyle = 'rgba(4, 7, 14, 0.52)';
  ctx.beginPath();
  ctx.ellipse(6, 13, 28, 35, 0, 0, Math.PI * 2);
  ctx.fill();

  const flutter = Math.sin(now * 0.016) * 8;
  drawBillowingTail(ctx, -10, 28, -22 + flutter, 54, -10 - flutter * 0.6, 78, tier.edge, '#FFD84D');
  drawBillowingTail(ctx, 10, 28, 22 + flutter, 54, 10 - flutter * 0.6, 78, tier.edge, '#FFD84D');

  ctx.beginPath();
  ctx.moveTo(0, -37);
  ctx.lineTo(30, -15);
  ctx.lineTo(25, 20);
  ctx.lineTo(0, 36);
  ctx.lineTo(-25, 20);
  ctx.lineTo(-30, -15);
  ctx.closePath();

  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const bodyGrad = ctx.createRadialGradient(-4, -8, 4, 0, 0, 40);
  bodyGrad.addColorStop(0, '#FFFDF7');
  bodyGrad.addColorStop(0.62, '#F7ECD3');
  bodyGrad.addColorStop(1, '#D5C09B');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.fillStyle = '#F5C542';
  ctx.beginPath();
  ctx.moveTo(0, -37);
  ctx.lineTo(30, -15);
  ctx.lineTo(0, -5);
  ctx.lineTo(-30, -15);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#C92822';
  ctx.beginPath();
  ctx.arc(0, 17, 11, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#2B2116';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, 33);
  ctx.moveTo(-26, -13);
  ctx.lineTo(26, -13);
  ctx.moveTo(-21, 17);
  ctx.lineTo(21, 17);
  ctx.stroke();

  ctx.fillStyle = '#4EF2C8';
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 1, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-2, -1, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSeveredPlayerKite(ctx, p, tier) {
  const halves = [
    { dx: -16, dy: -10, rot: -0.45, side: -1 },
    { dx: 16, dy: 12, rot: 0.42, side: 1 },
  ];
  for (const h of halves) {
    ctx.save();
    ctx.translate(p.x + h.dx, p.y + h.dy);
    ctx.rotate(p.angle + Math.PI / 2 + h.rot);
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(h.side * 28, -14);
    ctx.lineTo(h.side * 24, 18);
    ctx.lineTo(0, 34);
    ctx.closePath();
    ctx.strokeStyle = '#090D12';
    ctx.lineWidth = 6.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fillStyle = '#F7ECD3';
    ctx.fill();
    ctx.fillStyle = '#F5C542';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(h.side * 28, -14);
    ctx.lineTo(0, -4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = tier.edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(0, 32);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBillowingTail(ctx, x0, y0, cx, cy, x1, y1, colorA, colorB) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 - 4, y0);
  ctx.quadraticCurveTo(cx - 5, cy, x1, y1);
  ctx.quadraticCurveTo(cx + 4, cy, x0 + 4, y0);
  ctx.closePath();
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 4;
  ctx.stroke();
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, colorB);
  grad.addColorStop(1, colorA);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

function drawDarterKite(ctx, e, now) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);

  ctx.fillStyle = 'rgba(4, 7, 14, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-2, 10, 30, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  const tailWave = Math.sin(now * 0.018 + e.phase) * 8;
  drawBillowingTail(ctx, -22, 0, -42, tailWave, -64, -tailWave * 0.6, '#FF4422', '#FFD84D');

  ctx.beginPath();
  ctx.moveTo(35, 0);
  ctx.lineTo(-22, -25);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-22, 25);
  ctx.closePath();

  ctx.strokeStyle = '#180504';
  ctx.lineWidth = 7.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const grad = ctx.createRadialGradient(8, 0, 3, 0, 0, 36);
  grad.addColorStop(0, '#FF9B6A');
  grad.addColorStop(0.45, '#FF3E22');
  grad.addColorStop(1, '#9E1410');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.fillStyle = '#FFF2DF';
  ctx.beginPath();
  ctx.moveTo(27, 0);
  ctx.lineTo(-7, -9);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-7, 9);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#FFD84D';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(10, -11);
  ctx.lineTo(-10, -17);
  ctx.moveTo(10, 11);
  ctx.lineTo(-10, 17);
  ctx.stroke();
  ctx.restore();
}

function drawSwooperKite(ctx, e, now) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);

  ctx.fillStyle = 'rgba(4, 7, 14, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-2, 11, 28, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  const wag = Math.sin(now * 0.02 + e.phase) * 7;
  drawBillowingTail(ctx, -14, -18, -36, -28 + wag, -58, -18, '#FF2E4D', '#FFD84D');
  drawBillowingTail(ctx, -14, 18, -36, 28 - wag, -58, 18, '#FF2E4D', '#FFD84D');

  ctx.beginPath();
  ctx.moveTo(33, 0);
  ctx.quadraticCurveTo(10, -34, -24, -29);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-24, 29);
  ctx.quadraticCurveTo(10, 34, 33, 0);
  ctx.closePath();

  ctx.strokeStyle = '#14050A';
  ctx.lineWidth = 7.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const grad = ctx.createRadialGradient(8, 0, 4, 0, 0, 36);
  grad.addColorStop(0, '#FF7280');
  grad.addColorStop(0.5, '#C91A3A');
  grad.addColorStop(1, '#331232');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.fillStyle = '#FFD84D';
  ctx.beginPath();
  ctx.moveTo(18, -10);
  ctx.lineTo(28, -22);
  ctx.lineTo(10, -16);
  ctx.closePath();
  ctx.moveTo(18, 10);
  ctx.lineTo(28, 22);
  ctx.lineTo(10, 16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFF5E0';
  ctx.beginPath();
  ctx.arc(8, -7, 4.4, 0, Math.PI * 2);
  ctx.arc(8, 7, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14050A';
  ctx.beginPath();
  ctx.arc(9.5, -7, 2, 0, Math.PI * 2);
  ctx.arc(9.5, 7, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLanternKite(ctx, e, now) {
  const pulse = 1 + Math.sin(now * 0.012 + e.phase) * 0.06;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = 'rgba(4, 7, 14, 0.46)';
  ctx.beginPath();
  ctx.ellipse(5, 14, 28, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 32, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#1C1004';
  ctx.lineWidth = 8;
  ctx.stroke();

  const grad = ctx.createRadialGradient(-5, -6, 5, 0, 0, 34);
  grad.addColorStop(0, '#FFFDF0');
  grad.addColorStop(0.45, '#FFC036');
  grad.addColorStop(1, '#D85414');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#522208';
  ctx.lineWidth = 2.2;
  for (const ry of [-14, 0, 14]) {
    ctx.beginPath();
    ctx.moveTo(-25, ry);
    ctx.quadraticCurveTo(0, ry + 6, 25, ry);
    ctx.stroke();
  }

  ctx.fillStyle = '#24140A';
  ctx.fillRect(-12, -35, 24, 7);
  ctx.fillRect(-11, 28, 22, 7);

  ctx.strokeStyle = '#FFD84D';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 35);
  ctx.lineTo(0, 52);
  ctx.stroke();
  ctx.restore();
}

function drawIronProwKite(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);

  ctx.fillStyle = 'rgba(4, 7, 14, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-2, 12, 34, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(31, -19);
  ctx.lineTo(31, 19);
  ctx.lineTo(0, 33);
  ctx.lineTo(-31, 21);
  ctx.lineTo(-31, -21);
  ctx.lineTo(0, -33);
  ctx.closePath();

  ctx.strokeStyle = '#120C06';
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const grad = ctx.createLinearGradient(-28, -28, 28, 28);
  grad.addColorStop(0, '#FFAE2B');
  grad.addColorStop(0.5, '#C05418');
  grad.addColorStop(1, '#2E1A16');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#120C06';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(8, 0, 30, -Math.PI * 0.46, Math.PI * 0.46);
  ctx.stroke();

  ctx.strokeStyle = e.shieldFlash > 0 ? '#FFFFFF' : '#FFE066';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.arc(8, 0, 30, -Math.PI * 0.46, Math.PI * 0.46);
  ctx.stroke();

  ctx.fillStyle = '#FF3B1F';
  ctx.strokeStyle = '#120C06';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(-13, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawDragonTrain(ctx, e, now) {
  const segs = e.segments || [];
  if (segs.length > 0) {
    ctx.save();
    ctx.strokeStyle = '#FFD84D';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    for (const seg of segs) ctx.lineTo(seg.x, seg.y);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = segs.length - 1; i >= 0; i--) {
    const seg = segs[i];
    const r = 20 - i * 1.6;
    ctx.save();
    ctx.translate(seg.x, seg.y);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#180705';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = i % 2 === 0 ? '#FF5522' : '#FFB020';
    ctx.fill();
    ctx.strokeStyle = '#FFD84D';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = '#FFF5D6';
    ctx.beginPath();
    ctx.arc(-4, -4, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);

  ctx.strokeStyle = '#FFD84D';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(26, -7);
  ctx.quadraticCurveTo(40, -22, 32, -32);
  ctx.moveTo(26, 7);
  ctx.quadraticCurveTo(40, 22, 32, 32);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.lineTo(8, -26);
  ctx.lineTo(-22, -19);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-22, 19);
  ctx.lineTo(8, 26);
  ctx.closePath();

  ctx.strokeStyle = '#160604';
  ctx.lineWidth = 7.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = '#FF381F';
  ctx.fill();

  const horn = Math.sin(now * 0.014) * 2;
  ctx.fillStyle = '#FFE47A';
  ctx.beginPath();
  ctx.arc(10, -8 + horn * 0.3, 5.2, 0, Math.PI * 2);
  ctx.arc(10, 8 - horn * 0.3, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRaijinBoss(ctx, e, now) {
  ctx.save();
  ctx.translate(e.x, e.y);

  const flutter = Math.sin(now * 0.012) * 10;
  drawBillowingTail(ctx, -64, 52, -96 + flutter, 108, -74 - flutter * 0.6, 152, '#C81E1A', '#FFD84D');
  drawBillowingTail(ctx, 64, 52, 96 - flutter, 108, 74 + flutter * 0.6, 152, '#C81E1A', '#FFD84D');

  ctx.fillStyle = 'rgba(4, 7, 14, 0.56)';
  ctx.beginPath();
  ctx.ellipse(8, 22, 118, 86, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.lineTo(68, -72);
  ctx.lineTo(116, -24);
  ctx.lineTo(94, 54);
  ctx.lineTo(0, 92);
  ctx.lineTo(-94, 54);
  ctx.lineTo(-116, -24);
  ctx.lineTo(-68, -72);
  ctx.closePath();

  ctx.strokeStyle = '#120405';
  ctx.lineWidth = 11;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const grad = ctx.createRadialGradient(0, -14, 16, 0, 0, 120);
  grad.addColorStop(0, '#FF6830');
  grad.addColorStop(0.52, '#C4181E');
  grad.addColorStop(1, '#320A16');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#FFD84D';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 216, 77, 0.72)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-98, -22);
  ctx.lineTo(98, -22);
  ctx.moveTo(0, -86);
  ctx.lineTo(0, 82);
  ctx.stroke();

  ctx.fillStyle = '#1A070A';
  ctx.beginPath();
  ctx.moveTo(-48, -26);
  ctx.lineTo(-14, -10);
  ctx.lineTo(-42, 4);
  ctx.closePath();
  ctx.moveTo(48, -26);
  ctx.lineTo(14, -10);
  ctx.lineTo(42, 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFE97D';
  ctx.beginPath();
  ctx.arc(-30, -12, 7, 0, Math.PI * 2);
  ctx.arc(30, -12, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#180508';
  ctx.beginPath();
  ctx.moveTo(-40, 26);
  ctx.quadraticCurveTo(0, 56, 40, 26);
  ctx.quadraticCurveTo(0, 38, -40, 26);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFF6DF';
  for (const fx of [-24, -10, 10, 24]) {
    ctx.beginPath();
    ctx.moveTo(fx - 5, 28);
    ctx.lineTo(fx, 41);
    ctx.lineTo(fx + 5, 28);
    ctx.closePath();
    ctx.fill();
  }

  const liveDrums = (e.drums || []).filter((d) => d.alive);
  if (liveDrums.length >= 2) {
    ctx.strokeStyle = '#FFE97D';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < liveDrums.length; i++) {
      const a = liveDrums[i];
      const b = liveDrums[(i + 1) % liveDrums.length];
      ctx.moveTo(a.ox, a.oy);
      ctx.lineTo((a.ox + b.ox) * 0.5, (a.oy + b.oy) * 0.5 - 12);
      ctx.lineTo(b.ox, b.oy);
    }
    ctx.stroke();
  }

  for (const d of liveDrums) {
    const pulse = 1 + Math.sin(now * 0.015) * 0.08;
    ctx.save();
    ctx.translate(d.ox, d.oy);
    ctx.scale(pulse, pulse);
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.strokeStyle = '#140604';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = '#FFF2C6';
    ctx.fill();
    ctx.strokeStyle = '#E6A822';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#180705';
    ctx.beginPath();
    ctx.arc(-6, -5, 4.5, 0, Math.PI * 2);
    ctx.arc(6, -5, 4.5, 0, Math.PI * 2);
    ctx.arc(0, 7, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF3B1F';
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawProjectiles(ctx, state, now) {
  for (const pr of state.projectiles) {
    if (!pr.alive) continue;
    ctx.save();
    const ang = Math.atan2(pr.vy, pr.vx);
    ctx.strokeStyle = 'rgba(255, 168, 56, 0.85)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pr.x, pr.y);
    ctx.lineTo(pr.x - Math.cos(ang) * 32, pr.y - Math.sin(ang) * 32);
    ctx.stroke();

    ctx.translate(pr.x, pr.y);
    ctx.rotate(now * 0.01);
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius + 1, 0, Math.PI * 2);
    ctx.strokeStyle = '#1A0605';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#FF4E24';
    ctx.fill();
    ctx.fillStyle = '#FFF8DC';
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius * 0.54, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
