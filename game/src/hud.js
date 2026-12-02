import { getHeatTier } from './state.js';

export function drawArcadeHud(ctx, state, now = 0) {
  if (state.mode === 'gameover') {
    drawGameOverSpotlight(ctx, state);
  }
  drawCabinetBezel(ctx, state.width, state.height);
  if (state.mode !== 'title') {
    drawTopTelemetry(ctx, state, now);
  }
  if (state.waveBannerTimer > 0 && state.mode === 'playing') {
    drawWaveBanner(ctx, state);
  }
  if (state.mode === 'title') {
    drawAttractTitleOverlay(ctx, state, now);
  } else if (state.mode === 'gameover') {
    drawGameOverPlaque(ctx, state, now);
  }
}

export function drawGameOverPlaque(ctx, state, now = 0) {
  const w = state.width;
  const h = state.height;
  const hit = state.deathPos ?? { x: state.player.x, y: state.player.y };

  ctx.save();
  const panelW = 620;
  const panelH = 396;
  let px = w * 0.5 - panelW * 0.5;
  let py = h * 0.53 - panelH * 0.5;
  if (hit.x > px - 60 && hit.x < px + panelW + 60 && hit.y > py - 50 && hit.y < py + panelH + 50) {
    px = hit.x < w * 0.5 ? w - panelW - 46 : 46;
    py = 212;
  }

  drawChamferPanel(ctx, px, py, panelW, panelH, 20);
  drawHankoStamp(ctx, px + panelW - 48, py + 50, '終');

  const cx = px + panelW * 0.5;
  drawStrokedText(ctx, 'GAME OVER', cx, py + 72, '900 66px "Trebuchet MS", "Arial Black", sans-serif', '#FF5232', 8, 'center');

  const causeText = state.deathCause || 'SEVERED IN FLIGHT';
  ctx.fillStyle = '#731710';
  ctx.strokeStyle = '#FF5A36';
  ctx.lineWidth = 3;
  ctx.fillRect(px + 28, py + 94, panelW - 56, 48);
  ctx.strokeRect(px + 28, py + 94, panelW - 56, 48);
  drawStrokedText(ctx, causeText, cx, py + 127, '900 25px "Trebuchet MS", sans-serif', '#FFF2EC', 4, 'center');

  drawStrokedText(ctx, 'FINAL SCORE', cx, py + 174, '900 18px "Trebuchet MS", sans-serif', '#B8CAE0', 4, 'center');
  const finalStr = String(state.score).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  drawStrokedText(ctx, finalStr, cx, py + 240, '900 72px "Trebuchet MS", "Arial Black", sans-serif', '#FFE46B', 8, 'center');

  const statsLine = `WAVE ${String(state.wave).padStart(2, '0')} · RANK ${state.rankGrade} · CHAIN ×${state.bestChain} · ${state.snareCount} SNARES`;
  drawStrokedText(ctx, statsLine, cx, py + 292, '900 23px "Trebuchet MS", sans-serif', '#FFF9EC', 5, 'center');

  const pulse = 0.82 + Math.sin(now * 0.01) * 0.18;
  ctx.globalAlpha = pulse;
  drawStrokedText(ctx, 'PRESS R / SPACE / CLICK — INSTANT RETRY', cx, py + 356, '900 26px "Trebuchet MS", "Arial Black", sans-serif', '#4EF2C8', 6, 'center');
  ctx.restore();
}

function drawCabinetBezel(ctx, w, h) {
  ctx.save();
  ctx.strokeStyle = '#080B10';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.strokeStyle = 'rgba(218, 174, 82, 0.44)';
  ctx.lineWidth = 2;
  ctx.strokeRect(11, 11, w - 22, h - 22);
  ctx.strokeStyle = '#F5C542';
  ctx.lineWidth = 3.5;
  const c = 30;
  for (const [cx, cy, dx, dy] of [[14, 14, 1, 1], [w - 14, 14, -1, 1], [14, h - 14, 1, -1], [w - 14, h - 14, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * c, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * c);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTopTelemetry(ctx, state, now) {
  const w = state.width;
  const scrim = ctx.createLinearGradient(0, 0, 0, 122);
  scrim.addColorStop(0, 'rgba(6, 9, 16, 0.90)');
  scrim.addColorStop(0.65, 'rgba(6, 9, 16, 0.36)');
  scrim.addColorStop(1, 'rgba(6, 9, 16, 0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, 122);

  drawStrokedText(ctx, 'LIVES', 34, 28, '900 16px "Trebuchet MS", sans-serif', '#B8CAE0', 4, 'left');
  for (let i = 0; i < state.maxLives; i++) drawLifeKiteIcon(ctx, 48 + i * 42, 60, i < state.lives);

  drawStrokedText(ctx, 'SCORE', w * 0.5, 25, '900 15px "Trebuchet MS", sans-serif', '#B8CAE0', 4, 'center');
  const scoreStr = String(state.score).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  drawStrokedText(ctx, scoreStr, w * 0.5, 68, '900 52px "Trebuchet MS", "Arial Black", sans-serif', '#FFF9EC', 8, 'center');

  if (state.multiplier >= 2 || state.heat > 4 || state.overdriveTimer > 0) {
    const isOD = state.overdriveTimer > 0;
    const tier = getHeatTier(state.multiplier, isOD);
    const pulse = isOD || state.multiplier >= 8 ? 1 + Math.sin(now * 0.02) * 0.05 : 1;
    ctx.save();
    ctx.translate(w * 0.5, 99);
    ctx.scale(pulse, pulse);
    const label = isOD ? `×16 GALE OVERDRIVE · RANK ${state.rankGrade}` : `×${state.multiplier} ${tier.name} THREAD · RANK ${state.rankGrade}`;
    drawStrokedText(ctx, label, 0, 0, '900 22px "Trebuchet MS", "Arial Black", sans-serif', isOD ? '#FFE97D' : tier.edge, 5, 'center');
    ctx.restore();

    const barW = 196;
    const barX = w * 0.5 - barW * 0.5;
    const barY = 107;
    ctx.fillStyle = '#090D12';
    ctx.fillRect(barX - 2, barY - 2, barW + 4, 10);
    ctx.fillStyle = '#1B2838';
    ctx.fillRect(barX, barY, barW, 6);
    ctx.fillStyle = isOD ? '#FFE97D' : tier.edge;
    const fillRatio = isOD ? state.overdriveTimer / 6.5 : state.heat / 100;
    ctx.fillRect(barX, barY, barW * Math.max(0, Math.min(1, fillRatio)), 6);
  }

  const boss = state.enemies.find((e) => e.alive && e.kind === 'raijin');
  if (boss && state.mode === 'playing') {
    const liveDrums = (boss.drums || []).filter((d) => d.alive).length;
    const bw = 350;
    const bx = w * 0.5 - bw * 0.5;
    const by = 144;
    drawStrokedText(ctx, `RAIJIN GREAT-KITE · ${liveDrums}/3 DRUMS`, w * 0.5, by - 4, '900 21px "Trebuchet MS", "Arial Black", sans-serif', '#FFD84D', 5, 'center');
    ctx.fillStyle = '#090D12';
    ctx.fillRect(bx - 3, by + 2, bw + 6, 17);
    ctx.fillStyle = '#2B1018';
    ctx.fillRect(bx, by + 5, bw, 11);
    ctx.fillStyle = '#FF3B24';
    ctx.fillRect(bx, by + 5, bw * (liveDrums / 3), 11);
  }

  const topRightMeta = state.wave % 5 === 0 ? 'BOSS WAVE' : `HIGH ${String(state.bestScore).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  drawStrokedText(ctx, topRightMeta, w - 34, 28, '900 16px "Trebuchet MS", sans-serif', state.wave % 5 === 0 ? '#FFD84D' : '#B8CAE0', 4, 'right');
  drawStrokedText(ctx, `WAVE ${String(state.wave).padStart(2, '0')}`, w - 34, 68, '900 42px "Trebuchet MS", "Arial Black", sans-serif', '#4EF2C8', 7, 'right');

  const wpW = 148;
  const wpX = w - 34 - wpW;
  const wpY = 78;
  ctx.fillStyle = '#090D12';
  ctx.fillRect(wpX - 2, wpY - 2, wpW + 4, 10);
  ctx.fillStyle = '#1B2838';
  ctx.fillRect(wpX, wpY, wpW, 6);
  ctx.fillStyle = '#4EF2C8';
  ctx.fillRect(wpX, wpY, wpW * state.waveProgress, 6);
}

function drawLifeKiteIcon(ctx, cx, cy, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  if (filled) {
    ctx.strokeStyle = '#C92822';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-4, 14);
    ctx.lineTo(-7, 23);
    ctx.moveTo(4, 14);
    ctx.lineTo(7, 23);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(14, -6);
  ctx.lineTo(11, 9);
  ctx.lineTo(0, 16);
  ctx.lineTo(-11, 9);
  ctx.lineTo(-14, -6);
  ctx.closePath();
  if (filled) {
    ctx.strokeStyle = '#090D12';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#FFF9EC';
    ctx.fill();
    ctx.fillStyle = '#F5C542';
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(14, -6);
    ctx.lineTo(0, -1);
    ctx.lineTo(-14, -6);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = '#33465B';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.fillStyle = 'rgba(12, 18, 28, 0.65)';
    ctx.fill();
  }
  ctx.restore();
}

function drawWaveBanner(ctx, state) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.waveBannerTimer * 1.4);
  const label = state.wave % 5 === 0 ? `WAVE ${String(state.wave).padStart(2, '0')} · RAIJIN GREAT-KITE` : `WAVE ${String(state.wave).padStart(2, '0')}`;
  drawStrokedText(ctx, label, state.width * 0.5, 206, '900 38px "Trebuchet MS", "Arial Black", sans-serif', '#FFD84D', 7, 'center');
  ctx.restore();
}

function drawAttractTitleOverlay(ctx, state, now) {
  const w = state.width;
  const h = state.height;
  ctx.save();
  const veil = ctx.createRadialGradient(w * 0.5, 255, 110, w * 0.5, h * 0.5, w * 0.65);
  veil.addColorStop(0, 'rgba(10, 16, 32, 0.14)');
  veil.addColorStop(1, 'rgba(6, 10, 20, 0.56)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w, h);

  drawHeroRokkakuCrest(ctx, w * 0.5, 238, now);

  drawHankoStamp(ctx, w * 0.5 + 318, 330, '六');
  drawStrokedText(ctx, 'ROKKAKU', w * 0.5, 396, '900 124px "Trebuchet MS", "Arial Black", sans-serif', '#FFF9EC', 14, 'center');
  drawStrokedText(ctx, 'LOOP & SNAP TO SEVER · GRAZE FOR ×16', w * 0.5, 456, '900 34px "Trebuchet MS", "Arial Black", sans-serif', '#FFE46B', 7, 'center');

  const pillW = 680;
  const pillH = 74;
  const px = w * 0.5 - pillW * 0.5;
  const py = 516;
  drawChamferPanel(ctx, px, py, pillW, pillH, 14);
  const pulse = 0.84 + Math.sin(now * 0.008) * 0.16;
  ctx.globalAlpha = pulse;
  drawStrokedText(ctx, 'PRESS SPACE OR CLICK TO LAUNCH', w * 0.5, py + 49, '900 34px "Trebuchet MS", "Arial Black", sans-serif', '#4EF2C8', 6, 'center');
  ctx.restore();
}

function drawHeroRokkakuCrest(ctx, cx, cy, now) {
  ctx.save();
  ctx.translate(cx, cy);
  const sway = Math.sin(now * 0.004) * 10;

  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-46, 72);
  ctx.quadraticCurveTo(-130 + sway, 130, -210, 118);
  ctx.moveTo(46, 72);
  ctx.quadraticCurveTo(130 - sway, 130, 210, 118);
  ctx.stroke();
  ctx.strokeStyle = '#FF4A28';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -108);
  ctx.lineTo(86, -46);
  ctx.lineTo(72, 54);
  ctx.lineTo(0, 102);
  ctx.lineTo(-72, 54);
  ctx.lineTo(-86, -46);
  ctx.closePath();
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const grad = ctx.createRadialGradient(-10, -24, 12, 0, 0, 112);
  grad.addColorStop(0, '#FFFDF7');
  grad.addColorStop(0.65, '#F8EDD2');
  grad.addColorStop(1, '#D5B98A');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.fillStyle = '#F5C542';
  ctx.beginPath();
  ctx.moveTo(0, -108);
  ctx.lineTo(86, -46);
  ctx.lineTo(0, -16);
  ctx.lineTo(-86, -46);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#C92822';
  ctx.beginPath();
  ctx.arc(0, 44, 34, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#2B2116';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -102);
  ctx.lineTo(0, 96);
  ctx.moveTo(-78, -42);
  ctx.lineTo(78, -42);
  ctx.moveTo(-64, 46);
  ctx.lineTo(64, 46);
  ctx.stroke();

  ctx.fillStyle = '#4EF2C8';
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 2, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGameOverSpotlight(ctx, state) {
  const w = state.width;
  const h = state.height;
  const hit = state.deathPos ?? { x: state.player.x, y: state.player.y };

  ctx.save();
  const spot = ctx.createRadialGradient(hit.x, hit.y, 128, hit.x, hit.y, 330);
  spot.addColorStop(0, 'rgba(6, 9, 15, 0.0)');
  spot.addColorStop(0.55, 'rgba(6, 9, 15, 0.42)');
  spot.addColorStop(1, 'rgba(6, 9, 15, 0.66)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#FF4422';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.arc(hit.x, hit.y, 64, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hit.x - 58, hit.y + 44);
  ctx.lineTo(hit.x + 58, hit.y - 44);
  ctx.stroke();
  ctx.strokeStyle = '#FF4422';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  drawStrokedText(ctx, 'FATAL HIT', hit.x, Math.max(140, hit.y - 82), '900 32px "Trebuchet MS", "Arial Black", sans-serif', '#FF5A36', 6, 'center');
  ctx.restore();
}

function drawHankoStamp(ctx, cx, cy, glyph) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#B8221A';
  ctx.strokeStyle = '#FFF2DF';
  ctx.lineWidth = 3;
  ctx.fillRect(-23, -23, 46, 46);
  ctx.strokeRect(-23, -23, 46, 46);
  ctx.fillStyle = '#FFF6E8';
  ctx.font = '900 28px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, 0, 2);
  ctx.restore();
}

function drawChamferPanel(ctx, x, y, w, h, cut) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
  ctx.fillStyle = 'rgba(10, 14, 24, 0.93)';
  ctx.fill();
  ctx.strokeStyle = '#F5C542';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 68, 34, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x + 9, y + 9, w - 18, h - 18);
}

function drawStrokedText(ctx, text, x, y, font, fill, strokeWidth, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(4, 7, 12, 0.8)';
  ctx.fillText(text, x, y + 3);
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = strokeWidth;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}
