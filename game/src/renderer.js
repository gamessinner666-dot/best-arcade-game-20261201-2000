import { getHeatTier } from './state.js';

export function renderArcadeFrame(ctx, state, now = 0) {
  const w = state.width;
  const h = state.height;
  ctx.save();

  if (state.shakeTime > 0 && state.mode !== 'gameover') {
    ctx.translate(state.shakeX, state.shakeY);
  }

  drawIndigoWoodblockSky(ctx, w, h, state, now);
  drawArenaMarkings(ctx, w, h, state);
  drawTelegraphs(ctx, state);
  drawLanternLightPools(ctx, state);
  drawSlashArcs(ctx, state);
  drawSilkRibbon(ctx, state);
  drawShockwaves(ctx, state);
  drawProjectiles(ctx, state);
  drawEnemies(ctx, state, now);
  drawNearestThreatLink(ctx, state);
  drawPlayerKite(ctx, state, now);
  drawParticles(ctx, state);
  drawPopups(ctx, state);

  ctx.restore();

  if (state.mode === 'gameover') {
    drawGameOverSpotlight(ctx, state);
  }

  drawCabinetBezel(ctx, w, h);
  drawArcadeHud(ctx, state, now);

  if (state.waveBannerTimer > 0 && state.mode === 'playing') {
    drawWaveBanner(ctx, state);
  }
  if (state.mode === 'title') {
    drawTitleOverlay(ctx, state, now);
  } else if (state.mode === 'gameover') {
    drawGameOverPlaque(ctx, state, now);
  }
}

let cachedGrainPattern = null;

function getWashiGrainPattern(ctx) {
  if (cachedGrainPattern) return cachedGrainPattern;
  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 256;
  const tctx = tile.getContext('2d');
  let s = 1337;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const bright = rand() > 0.5;
    tctx.fillStyle = bright ? 'rgba(220, 232, 248, 0.032)' : 'rgba(6, 10, 18, 0.045)';
    tctx.fillRect(x, y, 1 + rand() * 2.2, 1 + rand() * 1.4);
  }
  tctx.strokeStyle = 'rgba(180, 208, 238, 0.022)';
  tctx.lineWidth = 1;
  for (let y = 16; y < 256; y += 32) {
    tctx.beginPath();
    tctx.moveTo(0, y);
    tctx.lineTo(256, y);
    tctx.stroke();
  }
  cachedGrainPattern = ctx.createPattern(tile, 'repeat');
  return cachedGrainPattern;
}

function drawIndigoWoodblockSky(ctx, w, h, state, now) {
  const storm = state.wave >= 5;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (storm) {
    sky.addColorStop(0, '#120D1E');
    sky.addColorStop(0.52, '#221733');
    sky.addColorStop(0.84, '#3B1E32');
    sky.addColorStop(1, '#4A2431');
  } else {
    sky.addColorStop(0, '#0B1526');
    sky.addColorStop(0.55, '#162A44');
    sky.addColorStop(1, '#224061');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.5, h * 0.48, 40, w * 0.5, h * 0.5, w * 0.64);
  glow.addColorStop(0, storm ? 'rgba(130, 56, 86, 0.22)' : 'rgba(64, 114, 168, 0.24)');
  glow.addColorStop(0.65, 'rgba(18, 30, 50, 0.08)');
  glow.addColorStop(1, 'rgba(6, 9, 16, 0.54)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const moonX = storm ? w * 0.2 : w * 0.8;
  const moonY = 178;
  const moonHalo = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 155);
  moonHalo.addColorStop(0, storm ? 'rgba(255, 206, 154, 0.30)' : 'rgba(232, 236, 212, 0.28)');
  moonHalo.addColorStop(0.45, storm ? 'rgba(220, 128, 96, 0.10)' : 'rgba(148, 184, 220, 0.09)');
  moonHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 155, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = storm ? 'rgba(255, 224, 184, 0.72)' : 'rgba(246, 240, 216, 0.76)';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 44, 0, Math.PI * 2);
  ctx.fill();

  const drift = (now * 0.008) % w;
  const cloudFill = storm ? 'rgba(168, 108, 128, 0.13)' : 'rgba(138, 178, 218, 0.13)';
  const cloudBright = storm ? 'rgba(218, 146, 134, 0.10)' : 'rgba(186, 214, 240, 0.11)';
  drawCloudBand(ctx, moonX - 24, moonY + 26, 240, 22, cloudBright);
  drawCloudBand(ctx, 210 + drift * 0.18, 225, 320, 28, cloudFill);
  drawCloudBand(ctx, 920 - drift * 0.14, 295, 360, 32, cloudFill);
  drawCloudBand(ctx, 310 + drift * 0.11, 560, 410, 34, cloudFill);
  drawCloudBand(ctx, 970 - drift * 0.1, 610, 310, 26, cloudFill);

  drawWindCurrents(ctx, w, h, storm, now);
  drawDistantHorizon(ctx, w, h, storm);

  const grain = getWashiGrainPattern(ctx);
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawWindCurrents(ctx, w, h, storm, now) {
  ctx.save();
  ctx.strokeStyle = storm ? 'rgba(255, 178, 140, 0.10)' : 'rgba(168, 206, 240, 0.10)';
  ctx.lineWidth = 2;
  const phase = (now * 0.04) % 240;
  for (let i = 0; i < 4; i++) {
    const y = 165 + i * 148;
    const x0 = ((i * 310 + phase) % (w + 260)) - 220;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.bezierCurveTo(x0 + 80, y - 16, x0 + 160, y + 16, x0 + 250, y - 4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDistantHorizon(ctx, w, h, storm) {
  ctx.save();
  ctx.fillStyle = storm ? 'rgba(26, 12, 28, 0.52)' : 'rgba(10, 22, 38, 0.48)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h - 112);
  ctx.quadraticCurveTo(w * 0.14, h - 168, w * 0.32, h - 108);
  ctx.quadraticCurveTo(w * 0.5, h - 76, w * 0.7, h - 148);
  ctx.quadraticCurveTo(w * 0.87, h - 182, w, h - 118);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = storm ? 'rgba(15, 8, 19, 0.82)' : 'rgba(7, 14, 24, 0.78)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h - 68);
  ctx.quadraticCurveTo(w * 0.17, h - 112, w * 0.35, h - 72);
  ctx.quadraticCurveTo(w * 0.54, h - 52, w * 0.71, h - 92);
  ctx.quadraticCurveTo(w * 0.86, h - 120, w, h - 76);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  const riverTop = h - 42;
  const riverGrad = ctx.createLinearGradient(0, riverTop, 0, h);
  riverGrad.addColorStop(0, storm ? 'rgba(42, 18, 34, 0.90)' : 'rgba(14, 29, 48, 0.90)');
  riverGrad.addColorStop(1, storm ? 'rgba(16, 8, 18, 0.98)' : 'rgba(7, 13, 22, 0.98)');
  ctx.fillStyle = riverGrad;
  ctx.fillRect(0, riverTop, w, 42);

  const moonX = storm ? w * 0.2 : w * 0.8;
  ctx.strokeStyle = storm ? 'rgba(255, 196, 138, 0.26)' : 'rgba(232, 238, 220, 0.26)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const ry = riverTop + 7 + i * 7;
    const rw = 64 - i * 9;
    ctx.beginPath();
    ctx.moveTo(moonX - rw, ry);
    ctx.lineTo(moonX + rw, ry);
    ctx.stroke();
  }

  ctx.strokeStyle = storm ? 'rgba(196, 118, 136, 0.14)' : 'rgba(130, 174, 214, 0.14)';
  ctx.lineWidth = 1.5;
  for (let rx = 24; rx < w; rx += 56) {
    ctx.beginPath();
    ctx.arc(rx, riverTop + 26, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  const tx = w * 0.18;
  const ty = h - 78;
  ctx.fillStyle = 'rgba(8, 12, 20, 0.92)';
  ctx.fillRect(tx - 16, ty - 34, 5, 40);
  ctx.fillRect(tx + 11, ty - 34, 5, 40);
  ctx.fillRect(tx - 24, ty - 36, 48, 5);
  ctx.fillRect(tx - 19, ty - 26, 38, 4);

  const px = w * 0.85;
  const py = h - 82;
  ctx.fillStyle = 'rgba(6, 10, 18, 0.92)';
  ctx.fillRect(px - 12, py - 62, 24, 66);
  for (let tier = 0; tier < 3; tier++) {
    const rty = py - 16 - tier * 19;
    const tw = 36 - tier * 6;
    ctx.beginPath();
    ctx.moveTo(px - tw, rty);
    ctx.lineTo(px, rty - 11);
    ctx.lineTo(px + tw, rty);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 212, 120, 0.78)';
    ctx.fillRect(px - 3, rty - 6, 6, 4);
    ctx.fillStyle = 'rgba(6, 10, 18, 0.92)';
  }

  const lanterns = [
    [118, h - 54], [156, h - 60], [198, h - 62], [244, h - 60],
    [742, h - 54], [790, h - 58], [945, h - 62], [1110, h - 64], [1156, h - 58],
  ];
  for (const [lx, ly] of lanterns) {
    ctx.fillStyle = 'rgba(255, 198, 96, 0.25)';
    ctx.beginPath();
    ctx.arc(lx, ly, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 228, 152, 0.82)';
    ctx.beginPath();
    ctx.arc(lx, ly, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLanternLightPools(ctx, state) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.kind === 'lantern') {
      const r = 92;
      const g = ctx.createRadialGradient(e.x, e.y, 8, e.x, e.y, r);
      g.addColorStop(0, 'rgba(255, 188, 56, 0.30)');
      g.addColorStop(0.55, 'rgba(255, 120, 32, 0.11)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'raijin') {
      const r = 135;
      const g = ctx.createRadialGradient(e.x, e.y, 16, e.x, e.y, r);
      g.addColorStop(0, 'rgba(255, 86, 42, 0.24)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const sw of state.shockwaves) {
    const t = 1 - sw.age / sw.life;
    if (t <= 0) continue;
    const g = ctx.createRadialGradient(sw.x, sw.y, 6, sw.x, sw.y, sw.radius * 1.15);
    g.addColorStop(0, `rgba(255, 200, 96, ${0.26 * t})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCloudBand(ctx, cx, cy, span, height, fill) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx - span * 0.5, cy);
  ctx.quadraticCurveTo(cx - span * 0.35, cy - height, cx - span * 0.15, cy - height * 0.65);
  ctx.quadraticCurveTo(cx, cy - height * 1.25, cx + span * 0.18, cy - height * 0.6);
  ctx.quadraticCurveTo(cx + span * 0.38, cy - height * 0.9, cx + span * 0.5, cy);
  ctx.quadraticCurveTo(cx + span * 0.25, cy + height * 0.35, cx, cy + height * 0.22);
  ctx.quadraticCurveTo(cx - span * 0.28, cy + height * 0.38, cx - span * 0.5, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawArenaMarkings(ctx, w, h, state) {
  const cx = w * 0.5;
  const cy = h * 0.53;
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 170, 212, 0.13)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 175, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, 315, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(140, 116, 68, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 24, cy);
  ctx.lineTo(cx + 24, cy);
  ctx.moveTo(cx, cy - 24);
  ctx.lineTo(cx, cy + 24);
  ctx.stroke();

  if (state.multiplier >= 4 && state.mode === 'playing') {
    const tier = getHeatTier(state.multiplier);
    ctx.strokeStyle = tier.edge;
    ctx.globalAlpha = 0.12;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 175, 0, Math.PI * 2);
    ctx.stroke();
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
      ctx.fillStyle = 'rgba(255, 68, 34, 0.16)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ratio > 0.72 ? '#FFF3DC' : '#FF6A3D';
      ctx.lineWidth = ratio > 0.72 ? 4 : 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(e.angle) * 90, e.y + Math.sin(e.angle) * 90);
      ctx.stroke();
      ctx.restore();
    } else if (e.kind === 'lantern') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 176, 32, 0.22)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(e.x, e.y, 145, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (e.kind === 'swooper') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 90, 72, 0.22)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(e.angle) * 72, e.y + Math.sin(e.angle) * 72);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawSilkRibbon(ctx, state) {
  const p = state.player;
  const trail = p.trail;
  if (!trail || trail.length < 2) return;
  const tier = getHeatTier(state.multiplier);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(trail[0].x, trail[0].y);
  for (let i = 1; i < trail.length; i++) {
    ctx.lineTo(trail[i].x, trail[i].y);
  }
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.strokeStyle = tier.edge;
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

function drawSlashArcs(ctx, state) {
  for (const arc of state.slashArcs) {
    const t = 1 - arc.age / arc.life;
    if (t <= 0) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (arc.curve && arc.curve.length >= 3) {
      const wash = ctx.createLinearGradient(arc.x1, arc.y1, arc.x2, arc.y2);
      wash.addColorStop(0, arc.core);
      wash.addColorStop(0.5, arc.color);
      wash.addColorStop(1, 'rgba(255, 68, 34, 0.15)');
      ctx.fillStyle = wash;
      ctx.globalAlpha = 0.30 * t;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      for (const pt of arc.curve) ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(arc.x2, arc.y2);
      ctx.closePath();
      ctx.fill();
    }

    ctx.globalAlpha = Math.min(1, t * 1.25);
    ctx.strokeStyle = '#090D12';
    ctx.lineWidth = 14 * t + 4;
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    ctx.lineTo(arc.x2, arc.y2);
    ctx.stroke();

    ctx.strokeStyle = arc.color;
    ctx.lineWidth = 9 * t + 2.5;
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    ctx.lineTo(arc.x2, arc.y2);
    ctx.stroke();

    ctx.strokeStyle = arc.core;
    ctx.lineWidth = 4 * t + 1.5;
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    ctx.lineTo(arc.x2, arc.y2);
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
  ctx.globalAlpha = 0.28 + urgency * 0.42;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#FFF0DC';
  ctx.globalAlpha = 0.72 * urgency;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(target.x, target.y, (target.radius || 22) + 8, 0, Math.PI * 2);
  ctx.stroke();

  if (p.grazeFlash > 0 && state.nearestThreatDist < 175) {
    const mx = (p.x + target.x) * 0.5;
    const my = (p.y + target.y) * 0.5 - 18;
    ctx.globalAlpha = 1;
    drawStrokedText(ctx, `GRAZE ×${state.multiplier}!`, mx, my, '900 18px "Trebuchet MS", "Arial Black", sans-serif', '#4EF2C8', 5, 'center');
  }
  ctx.restore();
}

function drawPlayerKite(ctx, state, now) {
  const p = state.player;
  if (!p.alive && state.mode !== 'gameover') return;
  const tier = getHeatTier(state.multiplier);

  ctx.save();
  ctx.translate(p.x, p.y);

  if (p.alive) {
    ctx.strokeStyle = p.grazeFlash > 0 ? '#4EF2C8' : 'rgba(78, 242, 200, 0.24)';
    ctx.lineWidth = p.grazeFlash > 0 ? 3.5 : 2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, p.grazeRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (p.invuln > 0 && p.alive) {
    ctx.strokeStyle = '#FFD84D';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 38 + Math.sin(now * 0.025) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.rotate(p.angle + Math.PI / 2);

  ctx.fillStyle = 'rgba(4, 7, 12, 0.5)';
  ctx.beginPath();
  ctx.ellipse(5, 11, 22, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  const flutter = Math.sin(now * 0.015) * 6;
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-8, 24);
  ctx.quadraticCurveTo(-14 + flutter, 42, -6 - flutter * 0.5, 56);
  ctx.moveTo(8, 24);
  ctx.quadraticCurveTo(14 + flutter, 42, 6 - flutter * 0.5, 56);
  ctx.stroke();

  ctx.strokeStyle = tier.edge;
  ctx.lineWidth = 3;
  ctx.stroke();

  const drawHexKite = () => {
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(24, -12);
    ctx.lineTo(20, 16);
    ctx.lineTo(0, 30);
    ctx.lineTo(-20, 16);
    ctx.lineTo(-24, -12);
    ctx.closePath();
  };

  drawHexKite();
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 7.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const bodyGrad = ctx.createLinearGradient(-22, -28, 22, 28);
  bodyGrad.addColorStop(0, '#FFFDF7');
  bodyGrad.addColorStop(0.55, '#F6EDD9');
  bodyGrad.addColorStop(1, '#D8C9AA');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.fillStyle = '#F5C542';
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(24, -12);
  ctx.lineTo(0, -4);
  ctx.lineTo(-24, -12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(200, 44, 34, 0.82)';
  ctx.beginPath();
  ctx.arc(0, 14, 9, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#2B2218';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -27);
  ctx.lineTo(0, 27);
  ctx.moveTo(-21, -11);
  ctx.lineTo(21, -11);
  ctx.moveTo(-17, 14);
  ctx.lineTo(17, 14);
  ctx.stroke();

  ctx.fillStyle = '#4EF2C8';
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 1, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-2, -1, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawEnemies(ctx, state, now) {
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.kind === 'darter') drawDarterKite(ctx, e, now);
    else if (e.kind === 'swooper') drawSwooperKite(ctx, e, now);
    else if (e.kind === 'lantern') drawLanternKite(ctx, e, now);
    else if (e.kind === 'ironprow') drawIronProwKite(ctx, e);
    else if (e.kind === 'dragon') drawDragonTrain(ctx, e, now);
    else if (e.kind === 'raijin') drawRaijinBoss(ctx, e, now);
  }
}

function drawDarterKite(ctx, e, now) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);

  ctx.fillStyle = 'rgba(4, 7, 12, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-2, 9, 24, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  const tailWave = Math.sin(now * 0.018 + e.phase) * 7;
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.quadraticCurveTo(-34, tailWave, -48, -tailWave * 0.6);
  ctx.stroke();
  ctx.strokeStyle = '#FF7048';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(-18, -20);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-18, 20);
  ctx.closePath();

  ctx.strokeStyle = '#180605';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const grad = ctx.createLinearGradient(28, -16, -18, 16);
  grad.addColorStop(0, '#FF7248');
  grad.addColorStop(0.45, '#FF3E22');
  grad.addColorStop(1, '#B81C12');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.fillStyle = '#FFE4D6';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-6, -7);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#FFD84D';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(8, -9);
  ctx.lineTo(-8, -14);
  ctx.moveTo(8, 9);
  ctx.lineTo(-8, 14);
  ctx.stroke();
  ctx.restore();
}

function drawSwooperKite(ctx, e, now) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);

  ctx.fillStyle = 'rgba(4, 7, 12, 0.46)';
  ctx.beginPath();
  ctx.ellipse(-2, 10, 22, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  const wag = Math.sin(now * 0.02 + e.phase) * 6;
  ctx.strokeStyle = '#16060C';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-10, -14);
  ctx.quadraticCurveTo(-28, -22 + wag, -44, -14);
  ctx.moveTo(-10, 14);
  ctx.quadraticCurveTo(-28, 22 - wag, -44, 14);
  ctx.stroke();
  ctx.strokeStyle = '#FF6070';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.quadraticCurveTo(8, -28, -20, -24);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-20, 24);
  ctx.quadraticCurveTo(8, 28, 26, 0);
  ctx.closePath();

  ctx.strokeStyle = '#14060A';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const grad = ctx.createLinearGradient(24, -22, -20, 22);
  grad.addColorStop(0, '#FF4A5E');
  grad.addColorStop(0.55, '#C91D3A');
  grad.addColorStop(1, '#3A1838');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.fillStyle = '#FFE4D6';
  ctx.beginPath();
  ctx.arc(8, 0, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFD84D';
  ctx.beginPath();
  ctx.arc(-2, -13, 3.6, 0, Math.PI * 2);
  ctx.arc(-2, 13, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLanternKite(ctx, e, now) {
  const pulse = 1 + Math.sin(now * 0.012 + e.phase) * 0.06;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = 'rgba(4, 7, 12, 0.45)';
  ctx.beginPath();
  ctx.ellipse(4, 12, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 27, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#1C1004';
  ctx.lineWidth = 7.5;
  ctx.stroke();

  const grad = ctx.createRadialGradient(-6, -8, 4, 0, 0, 28);
  grad.addColorStop(0, '#FFF7D6');
  grad.addColorStop(0.45, '#FFB829');
  grad.addColorStop(1, '#D95B14');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#522208';
  ctx.lineWidth = 2;
  for (const ry of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.moveTo(-21, ry);
    ctx.quadraticCurveTo(0, ry + 5, 21, ry);
    ctx.stroke();
  }

  ctx.fillStyle = '#24150A';
  ctx.fillRect(-10, -29, 20, 6);
  ctx.fillRect(-9, 23, 18, 6);

  ctx.strokeStyle = '#FFD84D';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 29);
  ctx.lineTo(0, 44);
  ctx.stroke();
  ctx.restore();
}

function drawIronProwKite(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);

  ctx.fillStyle = 'rgba(4, 7, 12, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-2, 11, 30, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(26, -16);
  ctx.lineTo(26, 16);
  ctx.lineTo(0, 28);
  ctx.lineTo(-26, 18);
  ctx.lineTo(-26, -18);
  ctx.lineTo(0, -28);
  ctx.closePath();

  ctx.strokeStyle = '#120C06';
  ctx.lineWidth = 7.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const grad = ctx.createLinearGradient(-24, -24, 24, 24);
  grad.addColorStop(0, '#FF9E1B');
  grad.addColorStop(0.5, '#C85616');
  grad.addColorStop(1, '#3B1D12');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#120C06';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(6, 0, 25, -Math.PI * 0.44, Math.PI * 0.44);
  ctx.stroke();

  ctx.strokeStyle = e.shieldFlash > 0 ? '#FFFFFF' : '#FFD84D';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(6, 0, 25, -Math.PI * 0.44, Math.PI * 0.44);
  ctx.stroke();

  ctx.fillStyle = '#FF3B1F';
  ctx.strokeStyle = '#120C06';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-10, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawDragonTrain(ctx, e, now) {
  const segs = e.segments || [];
  for (let i = segs.length - 1; i >= 0; i--) {
    const seg = segs[i];
    const r = 17 - i * 1.6;
    ctx.save();
    ctx.translate(seg.x, seg.y);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#180705';
    ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.fillStyle = i % 2 === 0 ? '#FF5A24' : '#FFB020';
    ctx.fill();
    ctx.fillStyle = '#FFF3CC';
    ctx.beginPath();
    ctx.arc(-3, -3, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);

  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(6, -22);
  ctx.lineTo(-18, -16);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-18, 16);
  ctx.lineTo(6, 22);
  ctx.closePath();

  ctx.strokeStyle = '#160604';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.fillStyle = '#FF3B1F';
  ctx.fill();

  const horn = Math.sin(now * 0.014) * 2;
  ctx.strokeStyle = '#FFD84D';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, -6);
  ctx.quadraticCurveTo(34, -18, 28, -26);
  ctx.moveTo(22, 6);
  ctx.quadraticCurveTo(34, 18, 28, 26);
  ctx.stroke();

  ctx.fillStyle = '#FFD84D';
  ctx.beginPath();
  ctx.arc(8, -7 + horn * 0.3, 4.5, 0, Math.PI * 2);
  ctx.arc(8, 7 - horn * 0.3, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRaijinBoss(ctx, e, now) {
  ctx.save();
  ctx.translate(e.x, e.y);

  ctx.fillStyle = 'rgba(4, 7, 12, 0.52)';
  ctx.beginPath();
  ctx.ellipse(6, 16, 66, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(64, -18);
  ctx.lineTo(52, 34);
  ctx.lineTo(0, 56);
  ctx.lineTo(-52, 34);
  ctx.lineTo(-64, -18);
  ctx.closePath();
  ctx.strokeStyle = '#140504';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const grad = ctx.createLinearGradient(-56, -54, 56, 54);
  grad.addColorStop(0, '#FF5C28');
  grad.addColorStop(0.5, '#C81E1A');
  grad.addColorStop(1, '#3A0E16');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#FFD84D';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-48, -14);
  ctx.lineTo(48, -14);
  ctx.moveTo(0, -46);
  ctx.lineTo(0, 44);
  ctx.stroke();

  const liveDrums = (e.drums || []).filter((d) => d.alive);
  if (liveDrums.length >= 2) {
    ctx.strokeStyle = '#FFF3CC';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < liveDrums.length; i++) {
      const a = liveDrums[i];
      const b = liveDrums[(i + 1) % liveDrums.length];
      ctx.moveTo(a.ox, a.oy);
      ctx.lineTo((a.ox + b.ox) * 0.5, (a.oy + b.oy) * 0.5 - 6);
      ctx.lineTo(b.ox, b.oy);
    }
    ctx.stroke();
  }

  for (const d of liveDrums) {
    const pulse = 1 + Math.sin(now * 0.015) * 0.09;
    ctx.save();
    ctx.translate(d.ox, d.oy);
    ctx.scale(pulse, pulse);
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.strokeStyle = '#140604';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#FFD84D';
    ctx.fill();
    ctx.fillStyle = '#180705';
    ctx.beginPath();
    ctx.arc(-4, -3, 3.2, 0, Math.PI * 2);
    ctx.arc(4, -3, 3.2, 0, Math.PI * 2);
    ctx.arc(0, 5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF3B1F';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawStrokedText(ctx, `RAIJIN · ${liveDrums.length}/3 DRUMS`, 0, 78, '900 15px "Trebuchet MS", sans-serif', '#FFD84D', 4, 'center');
  ctx.restore();
}

function drawProjectiles(ctx, state) {
  for (const pr of state.projectiles) {
    if (!pr.alive) continue;
    ctx.save();
    const ang = Math.atan2(pr.vy, pr.vx);
    ctx.strokeStyle = 'rgba(255, 130, 56, 0.72)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pr.x, pr.y);
    ctx.lineTo(pr.x - Math.cos(ang) * 26, pr.y - Math.sin(ang) * 26);
    ctx.stroke();

    ctx.translate(pr.x, pr.y);
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#1A0605';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#FF5526';
    ctx.fill();
    ctx.fillStyle = '#FFF3DC';
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawShockwaves(ctx, state) {
  for (const sw of state.shockwaves) {
    const t = 1 - sw.age / sw.life;
    if (t <= 0) continue;
    ctx.save();
    ctx.globalAlpha = t * 0.9;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = Math.max(1.5, sw.width * t);
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    const t = 1 - pt.age / pt.life;
    if (t <= 0) continue;
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    ctx.globalAlpha = Math.min(1, t * 1.3);
    if (pt.kind === 'spark') {
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size * 0.85, -2.2, pt.size * 1.7, 4.4);
    } else if (pt.kind === 'half') {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#090D12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -pt.size * 0.9);
      ctx.lineTo(pt.size * 0.75, 0);
      ctx.lineTo(0, pt.size * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#090D12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -pt.size * 0.7);
      ctx.lineTo(pt.size * 0.65, 0);
      ctx.lineTo(0, pt.size * 0.7);
      ctx.lineTo(-pt.size * 0.65, 0);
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
    ctx.globalAlpha = Math.min(1, t * 1.4);
    drawStrokedText(ctx, pop.text, pop.x, pop.y, `900 ${pop.size}px "Trebuchet MS", "Arial Black", sans-serif`, pop.color, 5, 'center');
    ctx.restore();
  }
}

function drawCabinetBezel(ctx, w, h) {
  ctx.save();
  ctx.strokeStyle = '#080B10';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  ctx.strokeStyle = '#3B4E64';
  ctx.lineWidth = 2;
  ctx.strokeRect(11, 11, w - 22, h - 22);

  ctx.strokeStyle = 'rgba(245, 197, 66, 0.5)';
  ctx.lineWidth = 3;
  const c = 26;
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
  const scrim = ctx.createLinearGradient(0, 0, 0, 96);
  scrim.addColorStop(0, 'rgba(7, 11, 18, 0.86)');
  scrim.addColorStop(0.65, 'rgba(7, 11, 18, 0.34)');
  scrim.addColorStop(1, 'rgba(7, 11, 18, 0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, 96);

  drawStrokedText(ctx, 'LIVES', 32, 26, '800 15px "Trebuchet MS", sans-serif', '#A4B9CE', 4, 'left');
  for (let i = 0; i < state.maxLives; i++) {
    drawLifeKiteIcon(ctx, 46 + i * 38, 56, i < state.lives);
  }

  drawStrokedText(ctx, 'SCORE', w * 0.5, 24, '800 14px "Trebuchet MS", sans-serif', '#A4B9CE', 4, 'center');
  const scoreStr = String(state.score).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  drawStrokedText(ctx, scoreStr, w * 0.5, 62, '900 46px "Trebuchet MS", "Arial Black", sans-serif', '#FFF9EC', 7, 'center');

  if (state.multiplier >= 2 || state.heat > 4) {
    const tier = getHeatTier(state.multiplier);
    const pulse = state.multiplier >= 8 ? 1 + Math.sin(now * 0.02) * 0.05 : 1;
    ctx.save();
    ctx.translate(w * 0.5, 92);
    ctx.scale(pulse, pulse);
    drawStrokedText(ctx, `×${state.multiplier} ${tier.name} THREAD`, 0, 0, '900 22px "Trebuchet MS", "Arial Black", sans-serif', tier.edge, 5, 'center');
    ctx.restore();

    const barW = 154;
    const barX = w * 0.5 - barW * 0.5;
    const barY = 100;
    ctx.fillStyle = '#090D12';
    ctx.fillRect(barX - 2, barY - 2, barW + 4, 9);
    ctx.fillStyle = '#1C2A3B';
    ctx.fillRect(barX, barY, barW, 5);
    ctx.fillStyle = tier.edge;
    ctx.fillRect(barX, barY, barW * (state.heat / 100), 5);
  }

  const topRightMeta = state.wave % 5 === 0 ? 'BOSS WAVE' : `HIGH ${String(state.bestScore).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  drawStrokedText(ctx, topRightMeta, w - 32, 26, '800 15px "Trebuchet MS", sans-serif', state.wave % 5 === 0 ? '#FFD84D' : '#A4B9CE', 4, 'right');
  const waveNum = String(state.wave).padStart(2, '0');
  drawStrokedText(ctx, `WAVE ${waveNum}`, w - 32, 62, '900 38px "Trebuchet MS", "Arial Black", sans-serif', '#4EF2C8', 6, 'right');

  const wpW = 136;
  const wpX = w - 32 - wpW;
  const wpY = 72;
  ctx.fillStyle = '#090D12';
  ctx.fillRect(wpX - 2, wpY - 2, wpW + 4, 9);
  ctx.fillStyle = '#1B2838';
  ctx.fillRect(wpX, wpY, wpW, 5);
  ctx.fillStyle = '#4EF2C8';
  ctx.fillRect(wpX, wpY, wpW * state.waveProgress, 5);
}

function drawLifeKiteIcon(ctx, cx, cy, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(12, -5);
  ctx.lineTo(10, 8);
  ctx.lineTo(0, 14);
  ctx.lineTo(-10, 8);
  ctx.lineTo(-12, -5);
  ctx.closePath();

  if (filled) {
    ctx.strokeStyle = '#090D12';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#FFF9EC';
    ctx.fill();
    ctx.fillStyle = '#F5C542';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(12, -5);
    ctx.lineTo(0, -1);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = '#33465B';
    ctx.lineWidth = 2.5;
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
  drawStrokedText(ctx, label, state.width * 0.5, 164, '900 34px "Trebuchet MS", "Arial Black", sans-serif', '#FFD84D', 6, 'center');
  ctx.restore();
}

function drawTitleOverlay(ctx, state, now) {
  const w = state.width;
  const h = state.height;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 13, 22, 0.56)';
  ctx.fillRect(0, 0, w, h);

  drawStrokedText(ctx, 'ROKKAKU', w * 0.5, 290, '900 92px "Trebuchet MS", "Arial Black", sans-serif', '#FFF9EC', 10, 'center');
  drawStrokedText(ctx, 'EDO KITE-CUTTING ARCADE', w * 0.5, 342, '800 24px "Trebuchet MS", sans-serif', '#F5C542', 5, 'center');
  drawStrokedText(ctx, 'WEAVE YOUR SILK TRAIL · SNAP-WHIP TO SEVER WAR-KITES', w * 0.5, 412, '800 22px "Trebuchet MS", sans-serif', '#E8F2FC', 5, 'center');
  drawStrokedText(ctx, 'GRAZE CLOSE TO HEAT YOUR THREAD:  ×1 IVORY → ×2 GOLD → ×4 AMBER → ×8 SCARLET', w * 0.5, 448, '800 18px "Trebuchet MS", sans-serif', '#4EF2C8', 4, 'center');

  const pulse = 0.78 + Math.sin(now * 0.008) * 0.22;
  ctx.globalAlpha = pulse;
  drawStrokedText(ctx, 'PRESS SPACE OR CLICK TO LAUNCH', w * 0.5, 540, '900 30px "Trebuchet MS", "Arial Black", sans-serif', '#FFD84D', 6, 'center');
  ctx.globalAlpha = 1;
  drawStrokedText(ctx, 'WASD / ARROWS / MOUSE: STEER   ·   SPACE / CLICK: SNAP-WHIP   ·   R: INSTANT RESTART', w * 0.5, 600, '700 16px "Trebuchet MS", sans-serif', '#A4B9CE', 4, 'center');
  ctx.restore();
}

function drawGameOverSpotlight(ctx, state) {
  const w = state.width;
  const h = state.height;
  const hit = state.deathPos ?? { x: state.player.x, y: state.player.y };

  ctx.save();
  const spot = ctx.createRadialGradient(hit.x, hit.y, 95, hit.x, hit.y, 260);
  spot.addColorStop(0, 'rgba(7, 10, 16, 0.04)');
  spot.addColorStop(0.55, 'rgba(7, 10, 16, 0.56)');
  spot.addColorStop(1, 'rgba(7, 10, 16, 0.76)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#FF4422';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(hit.x, hit.y, 44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FFF3DC';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(hit.x, hit.y, 64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 + 0.35;
    ctx.strokeStyle = i % 2 === 0 ? '#FFD84D' : '#FF5A36';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hit.x + Math.cos(a) * 18, hit.y + Math.sin(a) * 18);
    ctx.lineTo(hit.x + Math.cos(a) * 34, hit.y + Math.sin(a) * 34);
    ctx.stroke();
  }

  drawStrokedText(ctx, 'FATAL HIT', hit.x, Math.max(126, hit.y - 78), '900 22px "Trebuchet MS", "Arial Black", sans-serif', '#FF5A36', 5, 'center');
  ctx.restore();
}

function drawGameOverPlaque(ctx, state, now) {
  const w = state.width;
  const h = state.height;
  const hit = state.deathPos ?? { x: state.player.x, y: state.player.y };

  ctx.save();
  const panelW = 560;
  const panelH = 336;
  let px = w * 0.5 - panelW * 0.5;
  let py = h * 0.52 - panelH * 0.5;
  if (hit.x > px - 60 && hit.x < px + panelW + 60 && hit.y > py - 50 && hit.y < py + panelH + 50) {
    px = hit.x < w * 0.5 ? w - panelW - 56 : 56;
    py = 232;
  }

  drawChamferPanel(ctx, px, py, panelW, panelH, 18);

  const cx = px + panelW * 0.5;
  drawStrokedText(ctx, 'GAME OVER', cx, py + 62, '900 54px "Trebuchet MS", "Arial Black", sans-serif', '#FF5232', 7, 'center');

  const causeText = state.deathCause || 'SEVERED IN FLIGHT';
  ctx.fillStyle = '#731710';
  ctx.strokeStyle = '#FF5A36';
  ctx.lineWidth = 2.5;
  ctx.fillRect(px + 34, py + 82, panelW - 68, 38);
  ctx.strokeRect(px + 34, py + 82, panelW - 68, 38);
  drawStrokedText(ctx, causeText, cx, py + 108, '900 20px "Trebuchet MS", sans-serif', '#FFF2EC', 4, 'center');

  drawStrokedText(ctx, 'FINAL SCORE', cx, py + 152, '800 15px "Trebuchet MS", sans-serif', '#A4B9CE', 4, 'center');
  const finalStr = String(state.score).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  drawStrokedText(ctx, finalStr, cx, py + 206, '900 58px "Trebuchet MS", "Arial Black", sans-serif', '#FFD84D', 7, 'center');

  const statsLine = `WAVE ${String(state.wave).padStart(2, '0')}   ·   BEST CHAIN ×${state.bestChain}   ·   HIGH ${String(state.bestScore).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  drawStrokedText(ctx, statsLine, cx, py + 248, '800 19px "Trebuchet MS", sans-serif', '#FFF9EC', 4, 'center');

  const pulse = 0.8 + Math.sin(now * 0.01) * 0.2;
  ctx.globalAlpha = pulse;
  drawStrokedText(ctx, 'PRESS R / SPACE / CLICK — INSTANT RETRY', cx, py + 302, '900 22px "Trebuchet MS", "Arial Black", sans-serif', '#4EF2C8', 5, 'center');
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

  ctx.fillStyle = 'rgba(10, 15, 24, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#F5C542';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 68, 34, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
}

function drawStrokedText(ctx, text, x, y, font, fill, strokeWidth, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.fillStyle = 'rgba(4, 7, 12, 0.75)';
  ctx.fillText(text, x, y + 3);

  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = strokeWidth;
  ctx.strokeText(text, x, y);

  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}
