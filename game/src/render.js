import { getHeatTier } from './state.js';
import { drawArcadeHud } from './hud.js';

export function renderArcadeFrame(ctx, state, now = 0) {
  ctx.save();
  if (state.shakeTime > 0 && state.mode !== 'gameover') {
    ctx.translate(state.shakeX, state.shakeY);
  }
  drawWoodblockBackdrop(ctx, state, now);
  drawCombatEffects(ctx, state, now);
  drawAllSprites(ctx, state, now);
  drawForegroundFX(ctx, state);
  ctx.restore();
  drawArcadeHud(ctx, state, now);
}

export function drawWoodblockBackdrop(ctx, state, now = 0) {
  const w = state.width;
  const h = state.height;
  const isStorm = state.wave % 5 === 0 || state.enemies.some((e) => e.kind === 'raijin');
  const isGameOver = state.mode === 'gameover';
  const isTitle = state.mode === 'title';

  drawSkyGradient(ctx, w, h, isStorm, isGameOver, isTitle);
  drawMoonAndLightning(ctx, w, h, isStorm, isGameOver, isTitle, now);
  drawGoldRimmedClouds(ctx, w, isStorm, now);
  drawHokusaiWindAndPetals(ctx, w, h, isStorm, now);
  drawMatsuriHarborHorizon(ctx, w, h, isStorm, isGameOver);

  const grain = getWashiGrainPattern(ctx);
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, w, h);
  }
}

let cachedWashiPattern = null;

function getWashiGrainPattern(ctx) {
  if (cachedWashiPattern) return cachedWashiPattern;
  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 256;
  const tctx = tile.getContext('2d');
  let s = 2026;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 2800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    tctx.fillStyle = rand() > 0.5 ? 'rgba(246, 236, 214, 0.036)' : 'rgba(8, 10, 18, 0.046)';
    tctx.fillRect(x, y, 1 + rand() * 2.5, 1 + rand() * 1.4);
  }
  tctx.strokeStyle = 'rgba(235, 220, 192, 0.024)';
  tctx.lineWidth = 1;
  for (let y = 12; y < 256; y += 24) {
    tctx.beginPath();
    tctx.moveTo(0, y);
    tctx.lineTo(256, y);
    tctx.stroke();
  }
  cachedWashiPattern = ctx.createPattern(tile, 'repeat');
  return cachedWashiPattern;
}

function drawSkyGradient(ctx, w, h, isStorm, isGameOver, isTitle) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (isGameOver) {
    sky.addColorStop(0, '#0D0B14');
    sky.addColorStop(0.54, '#1B1320');
    sky.addColorStop(0.84, '#381B22');
    sky.addColorStop(1, '#221116');
  } else if (isStorm) {
    sky.addColorStop(0, '#10071A');
    sky.addColorStop(0.46, '#2D0E2D');
    sky.addColorStop(0.75, '#68182B');
    sky.addColorStop(0.89, '#A62B30');
    sky.addColorStop(1, '#3A101B');
  } else if (isTitle) {
    sky.addColorStop(0, '#0E2046');
    sky.addColorStop(0.42, '#1C4570');
    sky.addColorStop(0.70, '#445C78');
    sky.addColorStop(0.84, '#B54B30');
    sky.addColorStop(0.93, '#EB8642');
    sky.addColorStop(1, '#1A2738');
  } else {
    sky.addColorStop(0, '#0B1734');
    sky.addColorStop(0.46, '#153457');
    sky.addColorStop(0.72, '#2B4A66');
    sky.addColorStop(0.84, '#8F3C2A');
    sky.addColorStop(0.92, '#DE7638');
    sky.addColorStop(1, '#1A2638');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, 90, w * 0.5, h * 0.5, w * 0.68);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(5, 8, 15, 0.4)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawMoonAndLightning(ctx, w, h, isStorm, isGameOver, isTitle, now) {
  const mx = isTitle ? w * 0.5 : isGameOver ? w * 0.24 : isStorm ? w * 0.19 : w * 0.78;
  const my = isTitle ? 255 : isGameOver ? 186 : isStorm ? 188 : 194;
  const mr = isTitle ? 108 : isStorm ? 86 : 82;

  ctx.save();
  const halo = ctx.createRadialGradient(mx, my, mr * 0.55, mx, my, mr * 3.1);
  if (isStorm) {
    halo.addColorStop(0, 'rgba(255, 134, 62, 0.46)');
    halo.addColorStop(0.42, 'rgba(210, 56, 48, 0.18)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    halo.addColorStop(0, 'rgba(255, 232, 174, 0.44)');
    halo.addColorStop(0.45, 'rgba(240, 178, 102, 0.14)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(mx, my, mr * 3.1, 0, Math.PI * 2);
  ctx.fill();

  const disc = ctx.createRadialGradient(mx - mr * 0.22, my - mr * 0.22, mr * 0.12, mx, my, mr);
  if (isStorm) {
    disc.addColorStop(0, '#FFE8B0');
    disc.addColorStop(0.55, '#F57A38');
    disc.addColorStop(1, '#B82822');
  } else if (isGameOver) {
    disc.addColorStop(0, '#EFE0C6');
    disc.addColorStop(1, '#9A806A');
  } else {
    disc.addColorStop(0, '#FFFDF4');
    disc.addColorStop(0.65, '#FAE8BC');
    disc.addColorStop(1, '#E0B46C');
  }
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isStorm ? 'rgba(255, 224, 150, 0.52)' : 'rgba(255, 250, 232, 0.56)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (isStorm && !isGameOver) {
    drawTaperedThunderbolt(ctx, w * 0.67, 68, w * 0.58, 345);
    drawTaperedThunderbolt(ctx, w * 0.90, 76, w * 0.94, 330);
    const shimmer = 0.08 + Math.sin(now * 0.015) * 0.03;
    ctx.fillStyle = `rgba(255, 210, 140, ${shimmer})`;
    ctx.beginPath();
    ctx.arc(w * 0.72, 220, 215, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTaperedThunderbolt(ctx, x0, y0, x1, y1) {
  const pts = [
    [x0, y0],
    [x0 - 26, y0 + (y1 - y0) * 0.26],
    [x0 + 16, y0 + (y1 - y0) * 0.49],
    [x1 + 20, y0 + (y1 - y0) * 0.73],
    [x1, y1],
  ];
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 118, 48, 0.55)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();

  ctx.strokeStyle = '#FFE47A';
  ctx.lineWidth = 6.5;
  ctx.stroke();

  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pts[2][0], pts[2][1]);
  ctx.lineTo(pts[2][0] + 44, pts[2][1] + 52);
  ctx.lineTo(pts[2][0] + 62, pts[2][1] + 92);
  ctx.strokeStyle = '#FFE47A';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawGoldRimmedClouds(ctx, w, isStorm, now) {
  const drift = (now * 0.006) % w;
  const bands = [
    { x: 185 + drift * 0.12, y: 218, span: 330, h: 30 },
    { x: 970 - drift * 0.1, y: 245, span: 360, h: 34 },
    { x: 350 + drift * 0.08, y: 545, span: 420, h: 30 },
    { x: 960 - drift * 0.09, y: 565, span: 350, h: 28 },
  ];
  for (const b of bands) {
    ctx.save();
    ctx.fillStyle = isStorm ? 'rgba(34, 12, 34, 0.56)' : 'rgba(18, 38, 66, 0.48)';
    ctx.beginPath();
    ctx.moveTo(b.x - b.span * 0.5, b.y);
    ctx.quadraticCurveTo(b.x - b.span * 0.34, b.y - b.h * 1.1, b.x - b.span * 0.14, b.y - b.h * 0.65);
    ctx.quadraticCurveTo(b.x + b.span * 0.02, b.y - b.h * 1.35, b.x + b.span * 0.2, b.y - b.h * 0.6);
    ctx.quadraticCurveTo(b.x + b.span * 0.38, b.y - b.h * 0.95, b.x + b.span * 0.5, b.y);
    ctx.quadraticCurveTo(b.x + b.span * 0.2, b.y + b.h * 0.35, b.x - b.span * 0.5, b.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isStorm ? 'rgba(255, 178, 102, 0.42)' : 'rgba(248, 212, 134, 0.42)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(b.x - b.span * 0.48, b.y - 2);
    ctx.quadraticCurveTo(b.x - b.span * 0.34, b.y - b.h * 1.1, b.x - b.span * 0.14, b.y - b.h * 0.65);
    ctx.quadraticCurveTo(b.x + b.span * 0.02, b.y - b.h * 1.35, b.x + b.span * 0.2, b.y - b.h * 0.6);
    ctx.quadraticCurveTo(b.x + b.span * 0.38, b.y - b.h * 0.95, b.x + b.span * 0.48, b.y - 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawHokusaiWindAndPetals(ctx, w, h, isStorm, now) {
  ctx.save();
  ctx.strokeStyle = isStorm ? 'rgba(255, 168, 128, 0.12)' : 'rgba(202, 224, 246, 0.12)';
  ctx.lineWidth = 2;
  const phase = (now * 0.045) % 280;
  for (let i = 0; i < 4; i++) {
    const y = 160 + i * 145;
    const x0 = ((i * 290 + phase) % (w + 300)) - 240;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.bezierCurveTo(x0 + 85, y - 18, x0 + 175, y + 16, x0 + 270, y - 5);
    ctx.stroke();
  }

  for (let i = 0; i < 14; i++) {
    const px = ((i * 97 + now * 0.055) % (w + 60)) - 30;
    const py = 128 + ((i * 73 + Math.sin(now * 0.002 + i) * 35) % 520);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(i * 0.7 + now * 0.002);
    ctx.fillStyle = isStorm ? 'rgba(255, 138, 86, 0.38)' : 'rgba(255, 204, 192, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawMatsuriHarborHorizon(ctx, w, h, isStorm, isGameOver) {
  ctx.save();
  const fujiX = w * 0.46;
  const fujiBaseY = h - 76;
  ctx.fillStyle = isStorm ? 'rgba(42, 14, 34, 0.72)' : 'rgba(24, 34, 58, 0.68)';
  ctx.beginPath();
  ctx.moveTo(fujiX - 285, fujiBaseY);
  ctx.quadraticCurveTo(fujiX - 110, fujiBaseY - 45, fujiX - 38, fujiBaseY - 132);
  ctx.lineTo(fujiX + 38, fujiBaseY - 132);
  ctx.quadraticCurveTo(fujiX + 110, fujiBaseY - 45, fujiX + 285, fujiBaseY);
  ctx.closePath();
  ctx.fill();

  if (!isGameOver) {
    ctx.fillStyle = isStorm ? 'rgba(255, 184, 138, 0.30)' : 'rgba(255, 242, 216, 0.36)';
    ctx.beginPath();
    ctx.moveTo(fujiX - 38, fujiBaseY - 132);
    ctx.lineTo(fujiX + 38, fujiBaseY - 132);
    ctx.lineTo(fujiX + 68, fujiBaseY - 94);
    ctx.lineTo(fujiX + 22, fujiBaseY - 103);
    ctx.lineTo(fujiX, fujiBaseY - 91);
    ctx.lineTo(fujiX - 24, fujiBaseY - 103);
    ctx.lineTo(fujiX - 68, fujiBaseY - 94);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = isStorm ? 'rgba(218, 126, 98, 0.14)' : 'rgba(248, 210, 144, 0.16)';
  ctx.beginPath();
  ctx.ellipse(fujiX, fujiBaseY - 14, 240, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isStorm ? 'rgba(18, 8, 22, 0.88)' : 'rgba(10, 18, 30, 0.86)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h - 88);
  ctx.quadraticCurveTo(w * 0.16, h - 134, w * 0.34, h - 84);
  ctx.quadraticCurveTo(w * 0.52, h - 62, w * 0.72, h - 116);
  ctx.quadraticCurveTo(w * 0.88, h - 142, w, h - 92);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  const riverTop = h - 54;
  const river = ctx.createLinearGradient(0, riverTop, 0, h);
  river.addColorStop(0, isStorm ? '#361326' : '#192E4A');
  river.addColorStop(0.42, isStorm ? '#1E0B1A' : '#101F34');
  river.addColorStop(1, '#080D16');
  ctx.fillStyle = river;
  ctx.fillRect(0, riverTop, w, 54);

  const moonX = isStorm ? w * 0.19 : w * 0.78;
  ctx.strokeStyle = isStorm ? 'rgba(255, 166, 98, 0.44)' : 'rgba(255, 234, 178, 0.44)';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 6; i++) {
    const ry = riverTop + 7 + i * 8;
    const rw = 86 - i * 11;
    ctx.beginPath();
    ctx.moveTo(moonX - rw, ry);
    ctx.lineTo(moonX + rw, ry);
    ctx.stroke();
  }

  ctx.strokeStyle = isStorm ? 'rgba(255, 168, 148, 0.28)' : 'rgba(204, 228, 250, 0.30)';
  ctx.lineWidth = 1.8;
  for (let row = 0; row < 2; row++) {
    for (let rx = 20 + row * 24; rx < w; rx += 48) {
      ctx.beginPath();
      ctx.arc(rx, riverTop + 26 + row * 16, 15, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  }

  const bx = w * 0.5;
  const by = riverTop + 4;
  ctx.strokeStyle = '#0A0D14';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(bx - 160, by);
  ctx.quadraticCurveTo(bx, by - 44, bx + 160, by);
  ctx.stroke();
  ctx.strokeStyle = isStorm ? '#732428' : '#963628';
  ctx.lineWidth = 6;
  ctx.stroke();

  const tx = w * 0.16;
  const ty = h - 78;
  ctx.fillStyle = isStorm ? '#52141A' : '#85251E';
  ctx.strokeStyle = '#090C12';
  ctx.lineWidth = 2.5;
  ctx.fillRect(tx - 24, ty - 54, 7, 60);
  ctx.fillRect(tx + 17, ty - 54, 7, 60);
  ctx.beginPath();
  ctx.moveTo(tx - 40, ty - 58);
  ctx.quadraticCurveTo(tx, ty - 48, tx + 40, ty - 58);
  ctx.lineTo(tx + 36, ty - 50);
  ctx.quadraticCurveTo(tx, ty - 42, tx - 36, ty - 50);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(tx - 28, ty - 41, 56, 5);

  const px = w * 0.87;
  const py = h - 82;
  ctx.fillStyle = '#090E18';
  ctx.fillRect(px - 15, py - 84, 30, 88);
  for (let tier = 0; tier < 4; tier++) {
    const rty = py - 14 - tier * 20;
    const tw = 44 - tier * 7;
    ctx.beginPath();
    ctx.moveTo(px - tw, rty);
    ctx.quadraticCurveTo(px, rty - 14, px + tw, rty);
    ctx.lineTo(px + tw - 8, rty + 4);
    ctx.lineTo(px - tw + 8, rty + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 218, 122, 0.90)';
    ctx.fillRect(px - 4, rty - 7, 8, 5);
    ctx.fillStyle = '#090E18';
  }

  const festivalLights = [
    [90, h - 58], [132, h - 64], [198, h - 62], [250, h - 60],
    [bx - 115, by - 14], [bx - 58, by - 24], [bx, by - 28], [bx + 58, by - 24], [bx + 115, by - 14],
    [760, h - 58], [818, h - 62], [965, h - 64], [1165, h - 62], [1208, h - 58],
  ];
  for (const [lx, ly] of festivalLights) {
    ctx.fillStyle = 'rgba(255, 192, 82, 0.30)';
    ctx.beginPath();
    ctx.arc(lx, ly, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE8A6';
    ctx.beginPath();
    ctx.arc(lx, ly, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCombatEffects(ctx, state, now) {
  drawHokusaiSlipstreams(ctx, state, now);
  drawThunderLanes(ctx, state);
  drawLanternLightPools(ctx, state);
  drawTelegraphs(ctx, state);
  drawArmedLoopPreview(ctx, state);
  drawBraidedSnareSeals(ctx, state);
  drawSlashArcs(ctx, state);
  drawSilkRibbon(ctx, state);
  drawGoldSpools(ctx, state, now);
  drawShockwaves(ctx, state);
}

function drawHokusaiSlipstreams(ctx, state, now) {
  for (const s of state.slipstreams) {
    ctx.save();
    ctx.lineCap = 'round';
    const offsets = [-16, -4, 9, 20];
    const widths = [2.2, 4.4, 3.0, 1.8];
    const colors = [
      'rgba(128, 240, 224, 0.24)',
      'rgba(196, 252, 244, 0.42)',
      'rgba(96, 230, 206, 0.32)',
      'rgba(255, 228, 152, 0.20)',
    ];
    for (let i = 0; i < offsets.length; i++) {
      const oy = offsets[i];
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = widths[i];
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0 + oy);
      ctx.quadraticCurveTo(s.cx, s.cy + oy * 1.15, s.x2, s.y2 + oy);
      ctx.stroke();
    }

    drawWindSpiralHook(ctx, s.x0 + 18, s.y0 - 4, 15, 'rgba(184, 250, 240, 0.38)');
    drawWindSpiralHook(ctx, s.x2 - 18, s.y2 + 6, 15, 'rgba(184, 250, 240, 0.38)');

    const drift = ((now * 0.0005) % 1);
    for (let k = 0; k < 4; k++) {
      const t = (k * 0.24 + drift) % 1;
      const u = 1 - t;
      const wx = u * u * s.x0 + 2 * u * t * s.cx + t * t * s.x2;
      const wy = u * u * s.y0 + 2 * u * t * s.cy + t * t * s.y2;
      const tx = 2 * u * (s.cx - s.x0) + 2 * t * (s.x2 - s.cx);
      const ty = 2 * u * (s.cy - s.y0) + 2 * t * (s.y2 - s.cy);
      const ang = Math.atan2(ty, tx);
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(ang);
      ctx.strokeStyle = 'rgba(218, 255, 248, 0.52)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(4, 0);
      ctx.lineTo(-10, 8);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}

function drawWindSpiralHook(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 2.4; a += 0.25) {
    const rr = r * (1 - a / (Math.PI * 3.1));
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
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
      g.addColorStop(0, 'rgba(255, 200, 72, 0.44)');
      g.addColorStop(0.55, 'rgba(255, 116, 30, 0.14)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 118, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'raijin') {
      const g = ctx.createRadialGradient(e.x, e.y, 24, e.x, e.y, 225);
      g.addColorStop(0, 'rgba(255, 92, 42, 0.36)');
      g.addColorStop(0.6, 'rgba(196, 28, 48, 0.12)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 225, 0, Math.PI * 2);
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
      const ratio = 1 - e.telegraph / (e.kind === 'raijin' ? 0.85 : 0.45);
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
      ctx.strokeStyle = 'rgba(255, 84, 72, 0.36)';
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

function drawArmedLoopPreview(ctx, state) {
  const loop = state.player.armedLoop;
  if (!loop || !loop.poly || loop.poly.length < 3) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(loop.poly[0].x, loop.poly[0].y);
  for (let i = 1; i < loop.poly.length; i++) ctx.lineTo(loop.poly[i].x, loop.poly[i].y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(78, 242, 200, 0.14)';
  ctx.fill();
  ctx.strokeStyle = '#FFE97D';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawBraidedSnareSeals(ctx, state) {
  for (const seal of state.snareSeals) {
    const t = 1 - seal.age / seal.life;
    if (t <= 0 || !seal.poly || seal.poly.length < 3) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.35);

    const traceLoop = () => {
      ctx.beginPath();
      ctx.moveTo(seal.poly[0].x, seal.poly[0].y);
      for (let i = 1; i < seal.poly.length; i++) ctx.lineTo(seal.poly[i].x, seal.poly[i].y);
      ctx.closePath();
    };

    traceLoop();
    const grad = ctx.createRadialGradient(seal.center.x, seal.center.y, 12, seal.center.x, seal.center.y, 190);
    grad.addColorStop(0, 'rgba(255, 242, 168, 0.34)');
    grad.addColorStop(0.55, 'rgba(255, 134, 38, 0.16)');
    grad.addColorStop(1, 'rgba(255, 48, 36, 0.04)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = '#090D12';
    ctx.lineWidth = 10 * t + 3;
    ctx.stroke();

    ctx.strokeStyle = '#FF5828';
    ctx.lineWidth = 6 * t + 2;
    ctx.stroke();

    ctx.strokeStyle = '#FFE97D';
    ctx.lineWidth = 3.5 * t + 1.5;
    ctx.setLineDash([14, 8]);
    ctx.stroke();

    ctx.strokeStyle = '#FFFDF5';
    ctx.lineWidth = 2.2 * t + 1;
    ctx.lineDashOffset = 11;
    ctx.stroke();
    ctx.setLineDash([]);

    for (let ring = 0; ring < 2; ring++) {
      ctx.strokeStyle = ring === 0 ? 'rgba(255, 244, 198, 0.82)' : 'rgba(255, 184, 68, 0.55)';
      ctx.lineWidth = ring === 0 ? 2.6 : 1.8;
      ctx.beginPath();
      const rad = (54 + ring * 38) * (1.12 - t * 0.2);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
        const px = seal.center.x + Math.cos(a) * rad;
        const py = seal.center.y + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    for (let i = 0; i < seal.poly.length; i += 4) {
      const pt = seal.poly[i];
      ctx.fillStyle = '#FFFDF0';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2 * t + 1, 0, Math.PI * 2);
      ctx.fill();
    }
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

    if (arc.curve && arc.curve.length >= 3 && !arc.isSnare) {
      const fanGrad = ctx.createLinearGradient(arc.x1, arc.y1, arc.x2, arc.y2);
      fanGrad.addColorStop(0, 'rgba(255, 240, 180, 0.48)');
      fanGrad.addColorStop(0.5, arc.color);
      fanGrad.addColorStop(1, 'rgba(255, 48, 36, 0.14)');
      ctx.fillStyle = fanGrad;
      ctx.globalAlpha = 0.36 * t;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      for (const pt of arc.curve) ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(arc.x2, arc.y2);
      ctx.closePath();
      ctx.fill();
    }

    const halfW = 11 * t + 3.5;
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
    ctx.moveTo(0, -12);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 12);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.strokeStyle = '#090D12';
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.fillStyle = '#FFE46B';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -2, 2.8, 0, Math.PI * 2);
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

function drawAllSprites(ctx, state, now) {
  drawProjectiles(ctx, state, now);
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.kind === 'darter') drawDarterKite(ctx, e, now);
    else if (e.kind === 'swooper') drawSwooperKite(ctx, e, now);
    else if (e.kind === 'lantern') drawLanternKite(ctx, e, now);
    else if (e.kind === 'pinwheel') drawPinwheelKite(ctx, e, now);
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
    ctx.lineWidth = 4.2;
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
  drawBillowingTail(ctx, -10, 28, -24 + flutter, 58, -12 - flutter * 0.6, 84, tier.edge, '#FFD84D');
  drawBillowingTail(ctx, 10, 28, 24 + flutter, 58, 12 - flutter * 0.6, 84, tier.edge, '#FFD84D');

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
    { dx: -18, dy: -11, rot: -0.46, side: -1 },
    { dx: 18, dy: 13, rot: 0.44, side: 1 },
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
  drawBillowingTail(ctx, -22, 0, -44, tailWave, -68, -tailWave * 0.6, '#FF4422', '#FFD84D');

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
  drawBillowingTail(ctx, -14, -18, -38, -28 + wag, -62, -18, '#FF2E4D', '#FFD84D');
  drawBillowingTail(ctx, -14, 18, -38, 28 - wag, -62, 18, '#FF2E4D', '#FFD84D');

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

function drawPinwheelKite(ctx, e, now) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle + now * 0.002);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((Math.PI * 0.5) * i);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(28, -8);
    ctx.lineTo(22, 16);
    ctx.closePath();
    ctx.strokeStyle = '#160604';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fillStyle = i % 2 === 0 ? '#FF5A24' : '#FFF2D6';
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.strokeStyle = '#160604';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#FFD84D';
  ctx.fill();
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
  drawBillowingTail(ctx, -68, 56, -104 + flutter, 114, -80 - flutter * 0.6, 160, '#C81E1A', '#FFD84D');
  drawBillowingTail(ctx, 68, 56, 104 - flutter, 114, 80 + flutter * 0.6, 160, '#C81E1A', '#FFD84D');

  ctx.strokeStyle = 'rgba(255, 214, 92, 0.72)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -18, 112, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.lineTo(74, -74);
  ctx.lineTo(120, -24);
  ctx.lineTo(96, 56);
  ctx.lineTo(0, 94);
  ctx.lineTo(-96, 56);
  ctx.lineTo(-120, -24);
  ctx.lineTo(-74, -74);
  ctx.closePath();
  ctx.strokeStyle = '#120405';
  ctx.lineWidth = 11;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const grad = ctx.createRadialGradient(0, -14, 16, 0, 0, 124);
  grad.addColorStop(0, '#FF6830');
  grad.addColorStop(0.5, '#C4181E');
  grad.addColorStop(1, '#2E0914');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#FFD84D';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.strokeStyle = '#180608';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-104, -22);
  ctx.lineTo(104, -22);
  ctx.moveTo(0, -90);
  ctx.lineTo(0, 86);
  ctx.stroke();

  ctx.strokeStyle = '#FFE47A';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-64, -44);
  ctx.quadraticCurveTo(-34, -56, -12, -26);
  ctx.moveTo(64, -44);
  ctx.quadraticCurveTo(34, -56, 12, -26);
  ctx.stroke();

  ctx.fillStyle = '#1A0508';
  ctx.beginPath();
  ctx.moveTo(-54, -28);
  ctx.lineTo(-14, -12);
  ctx.lineTo(-46, 6);
  ctx.closePath();
  ctx.moveTo(54, -28);
  ctx.lineTo(14, -12);
  ctx.lineTo(46, 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFE97D';
  ctx.beginPath();
  ctx.ellipse(-32, -13, 10, 6, 0.2, 0, Math.PI * 2);
  ctx.ellipse(32, -13, 10, 6, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1A0508';
  ctx.beginPath();
  ctx.ellipse(-32, -13, 2.5, 6, 0.2, 0, Math.PI * 2);
  ctx.ellipse(32, -13, 2.5, 6, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#180508';
  ctx.beginPath();
  ctx.moveTo(-46, 26);
  ctx.quadraticCurveTo(0, 62, 46, 26);
  ctx.quadraticCurveTo(0, 38, -46, 26);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFF6DF';
  for (const fx of [-28, -11, 11, 28]) {
    ctx.beginPath();
    ctx.moveTo(fx - 6, 28);
    ctx.lineTo(fx, 44);
    ctx.lineTo(fx + 6, 28);
    ctx.closePath();
    ctx.fill();
  }

  for (const d of e.drums || []) {
    ctx.save();
    ctx.translate(d.ox, d.oy);
    if (d.alive) {
      const pulse = 1 + Math.sin(now * 0.015) * 0.08;
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.strokeStyle = '#140604';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.fillStyle = '#FFF3C8';
      ctx.fill();
      ctx.strokeStyle = '#E6A822';
      ctx.lineWidth = 3.8;
      ctx.stroke();
      ctx.fillStyle = '#180705';
      ctx.beginPath();
      ctx.arc(-6, -5, 4.8, 0, Math.PI * 2);
      ctx.arc(6, -5, 4.8, 0, Math.PI * 2);
      ctx.arc(0, 7, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF3B1F';
      ctx.beginPath();
      ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.strokeStyle = '#3A282E';
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(26, 16, 22, 0.72)';
      ctx.fill();
      ctx.strokeStyle = '#FF5A36';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(10, 10);
      ctx.moveTo(10, -10);
      ctx.lineTo(-10, 10);
      ctx.stroke();
    }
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

function drawForegroundFX(ctx, state) {
  drawNearestThreatLink(ctx, state);
  drawParticles(ctx, state);
  drawPopups(ctx, state);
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
    const mx = p.x * 0.4 + target.x * 0.6;
    const my = Math.min(p.y, target.y) - 54;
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
      ctx.fillRect(-pt.size * 0.95, -2.4, pt.size * 1.9, 4.8);
    } else if (pt.kind === 'half') {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#090D12';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, -pt.size);
      ctx.lineTo(pt.size * 0.85, 0);
      ctx.lineTo(0, pt.size);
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
  ctx.fillStyle = 'rgba(4, 7, 12, 0.8)';
  ctx.fillText(text, x, y + 3);
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = strokeWidth;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}
