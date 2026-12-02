import { getHeatTier } from './state.js';

export function drawCabinetHudAndOverlays(ctx, state, now = 0) {
  if (state.mode === 'gameover') {
    drawGameOverSpotlight(ctx, state);
  }
  drawCabinetBezel(ctx, state.width, state.height);
  if (state.mode !== 'title') {
    drawArcadeHud(ctx, state, now);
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

function drawCabinetBezel(ctx, w, h) {
  ctx.save();
  ctx.strokeStyle = '#080B10';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  ctx.strokeStyle = 'rgba(218, 174, 82, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(11, 11, w - 22, h - 22);

  ctx.strokeStyle = '#F5C542';
  ctx.lineWidth = 3.5;
  const c = 30;
  const corners = [
    [14, 14, 1, 1],
    [w - 14, 14, -1, 1],
    [14, h - 14, 1, -1],
    [w - 14, h - 14, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * c, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * c);
    ctx.stroke();
  }
  ctx.restore();
}

function drawArcadeHud(ctx, state, now) {
  const w = state.width;
  const scrim = ctx.createLinearGradient(0, 0, 0, 118);
  scrim.addColorStop(0, 'rgba(6, 9, 16, 0.90)');
  scrim.addColorStop(0.65, 'rgba(6, 9, 16, 0.38)');
  scrim.addColorStop(1, 'rgba(6, 9, 16, 0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, 118);

  drawStrokedText(ctx, 'LIVES', 34, 28, '900 16px "Trebuchet MS", sans-serif', '#B8CAE0', 4, 'left');
  for (let i = 0; i < state.maxLives; i++) {
    drawLifeKiteIcon(ctx, 48 + i * 42, 60, i < state.lives);
  }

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
    const bw = 320;
    const bx = w * 0.5 - bw * 0.5;
    const by = 132;
    drawStrokedText(ctx, `RAIJIN GREAT-KITE · ${liveDrums}/3 DRUMS`, w * 0.5, by - 4, '900 18px "Trebuchet MS", "Arial Black", sans-serif', '#FFD84D', 5, 'center');
    ctx.fillStyle = '#090D12';
    ctx.fillRect(bx - 3, by + 2, bw + 6, 15);
    ctx.fillStyle = '#2B1018';
    ctx.fillRect(bx, by + 5, bw, 9);
    ctx.fillStyle = '#FF3B24';
    ctx.fillRect(bx, by + 5, bw * (liveDrums / 3), 9);
  }

  const topRightMeta = state.wave % 5 === 0 ? 'BOSS WAVE' : `HIGH ${String(state.bestScore).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  drawStrokedText(ctx, topRightMeta, w - 34, 28, '900 16px "Trebuchet MS", sans-serif', state.wave % 5 === 0 ? '#FFD84D' : '#B8CAE0', 4, 'right');
  const waveNum = String(state.wave).padStart(2, '0');
  drawStrokedText(ctx, `WAVE ${waveNum}`, w - 34, 68, '900 42px "Trebuchet MS", "Arial Black", sans-serif', '#4EF2C8', 7, 'right');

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
  const alpha = Math.min(1, state.waveBannerTimer * 1.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  const label = state.wave % 5 === 0 ? `WAVE ${String(state.wave).padStart(2, '0')} · RAIJIN GREAT-KITE` : `WAVE ${String(state.wave).padStart(2, '0')}`;
  drawStrokedText(ctx, label, state.width * 0.5, 196, '900 38px "Trebuchet MS", "Arial Black", sans-serif', '#FFD84D', 7, 'center');
  ctx.restore();
}

function drawAttractTitleOverlay(ctx, state, now) {
  const w = state.width;
  const h = state.height;
  ctx.save();
  const veil = ctx.createRadialGradient(w * 0.5, h * 0.45, 90, w * 0.5, h * 0.5, w * 0.62);
  veil.addColorStop(0, 'rgba(8, 12, 24, 0.52)');
  veil.addColorStop(1, 'rgba(6, 10, 18, 0.72)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w, h);

  drawHankoStamp(ctx, w * 0.5 + 266, 206, '六');
  drawStrokedText(ctx, 'ROKKAKU', w * 0.5, 272, '900 108px "Trebuchet MS", "Arial Black", sans-serif', '#FFF9EC', 12, 'center');
  drawStrokedText(ctx, 'EDO KITE-CUTTING ARCADE', w * 0.5, 324, '900 28px "Trebuchet MS", sans-serif', '#FFD84D', 6, 'center');

  const cardW = 860;
  const cardH = 148;
  const cx = w * 0.5 - cardW * 0.5;
  const cy = 368;
  drawChamferPanel(ctx, cx, cy, cardW, cardH, 16);

  const cols = [
    { x: cx + 145, title: '1 · WEAVE', desc: 'WASD / MOUSE STEER', color: '#4EF2C8' },
    { x: cx + 430, title: '2 · GRAZE ×16', desc: 'CLOSE CALLS HEAT SILK', color: '#FFD84D' },
    { x: cx + 715, title: '3 · SNAP & SNARE', desc: 'SPACE / CLICK TO SEVER', color: '#FF5E3A' },
  ];
  for (const col of cols) {
    drawStrokedText(ctx, col.title, col.x, cy + 58, '900 26px "Trebuchet MS", "Arial Black", sans-serif', col.color, 5, 'center');
    drawStrokedText(ctx, col.desc, col.x, cy + 104, '800 19px "Trebuchet MS", sans-serif', '#F2F6FC', 4, 'center');
  }

  const pulse = 0.8 + Math.sin(now * 0.008) * 0.2;
  ctx.globalAlpha = pulse;
  drawStrokedText(ctx, 'PRESS SPACE OR CLICK TO LAUNCH', w * 0.5, 594, '900 36px "Trebuchet MS", "Arial Black", sans-serif', '#FFE97D', 7, 'center');
  ctx.globalAlpha = 1;
  drawStrokedText(ctx, 'CLOSE A SILK LOOP FOR 2× SILK SNARE & BULLET CANCEL   ·   R: INSTANT RETRY', w * 0.5, 646, '800 19px "Trebuchet MS", sans-serif', '#B8CAE0', 4, 'center');
  ctx.restore();
}

function drawGameOverSpotlight(ctx, state) {
  const w = state.width;
  const h = state.height;
  const hit = state.deathPos ?? { x: state.player.x, y: state.player.y };

  ctx.save();
  const spot = ctx.createRadialGradient(hit.x, hit.y, 118, hit.x, hit.y, 310);
  spot.addColorStop(0, 'rgba(6, 9, 15, 0.02)');
  spot.addColorStop(0.55, 'rgba(6, 9, 15, 0.44)');
  spot.addColorStop(1, 'rgba(6, 9, 15, 0.68)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#FF4422';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(hit.x, hit.y, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FFF3DC';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 6]);
  ctx.beginPath();
  ctx.arc(hit.x, hit.y, 76, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * 2 * i) / 10 + 0.2;
    ctx.strokeStyle = i % 2 === 0 ? '#FFE97D' : '#FF5A36';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(hit.x + Math.cos(a) * 20, hit.y + Math.sin(a) * 20);
    ctx.lineTo(hit.x + Math.cos(a) * 42, hit.y + Math.sin(a) * 42);
    ctx.stroke();
  }

  drawStrokedText(ctx, 'FATAL HIT', hit.x, Math.max(140, hit.y - 90), '900 28px "Trebuchet MS", "Arial Black", sans-serif', '#FF5A36', 6, 'center');
  ctx.restore();
}

function drawGameOverPlaque(ctx, state, now) {
  const w = state.width;
  const h = state.height;
  const hit = state.deathPos ?? { x: state.player.x, y: state.player.y };

  ctx.save();
  const panelW = 600;
  const panelH = 382;
  let px = w * 0.5 - panelW * 0.5;
  let py = h * 0.53 - panelH * 0.5;
  if (hit.x > px - 60 && hit.x < px + panelW + 60 && hit.y > py - 50 && hit.y < py + panelH + 50) {
    px = hit.x < w * 0.5 ? w - panelW - 52 : 52;
    py = 216;
  }

  drawChamferPanel(ctx, px, py, panelW, panelH, 20);
  drawHankoStamp(ctx, px + panelW - 46, py + 48, '終');

  const cx = px + panelW * 0.5;
  drawStrokedText(ctx, 'GAME OVER', cx, py + 70, '900 62px "Trebuchet MS", "Arial Black", sans-serif', '#FF5232', 8, 'center');

  const causeText = state.deathCause || 'SEVERED IN FLIGHT';
  ctx.fillStyle = '#731710';
  ctx.strokeStyle = '#FF5A36';
  ctx.lineWidth = 3;
  ctx.fillRect(px + 32, py + 92, panelW - 64, 44);
  ctx.strokeRect(px + 32, py + 92, panelW - 64, 44);
  drawStrokedText(ctx, causeText, cx, py + 122, '900 22px "Trebuchet MS", sans-serif', '#FFF2EC', 4, 'center');

  drawStrokedText(ctx, 'FINAL SCORE', cx, py + 168, '900 17px "Trebuchet MS", sans-serif', '#B8CAE0', 4, 'center');
  const finalStr = String(state.score).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  drawStrokedText(ctx, finalStr, cx, py + 230, '900 68px "Trebuchet MS", "Arial Black", sans-serif', '#FFE46B', 8, 'center');

  const statsLine = `WAVE ${String(state.wave).padStart(2, '0')} · RANK ${state.rankGrade} · CHAIN ×${state.bestChain} · ${state.snareCount} SNARES`;
  drawStrokedText(ctx, statsLine, cx, py + 280, '900 20px "Trebuchet MS", sans-serif', '#FFF9EC', 4, 'center');

  const pulse = 0.8 + Math.sin(now * 0.01) * 0.2;
  ctx.globalAlpha = pulse;
  drawStrokedText(ctx, 'PRESS R / SPACE / CLICK — INSTANT RETRY', cx, py + 342, '900 24px "Trebuchet MS", "Arial Black", sans-serif', '#4EF2C8', 6, 'center');
  ctx.restore();
}

function drawHankoStamp(ctx, cx, cy, glyph) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#B8221A';
  ctx.strokeStyle = '#FFF2DF';
  ctx.lineWidth = 2.5;
  ctx.fillRect(-20, -20, 40, 40);
  ctx.strokeRect(-20, -20, 40, 40);
  ctx.fillStyle = '#FFF6E8';
  ctx.font = '900 24px serif';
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
