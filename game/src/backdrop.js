export function drawWoodblockBackdrop(ctx, state, now = 0) {
  const w = state.width;
  const h = state.height;
  const isStorm = state.wave % 5 === 0 || state.enemies.some((e) => e.kind === 'raijin');
  const isGameOver = state.mode === 'gameover';

  drawSkyGradient(ctx, w, h, isStorm, isGameOver);
  drawMoonAndLightning(ctx, w, h, isStorm, isGameOver, now);
  drawGoldRimmedClouds(ctx, w, isStorm, now);
  drawRisingSkyLanterns(ctx, w, h, isStorm, now);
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
    tctx.fillStyle = rand() > 0.5 ? 'rgba(246, 236, 214, 0.038)' : 'rgba(8, 10, 18, 0.048)';
    tctx.fillRect(x, y, 1 + rand() * 2.5, 1 + rand() * 1.4);
  }
  tctx.strokeStyle = 'rgba(235, 220, 192, 0.025)';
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

function drawSkyGradient(ctx, w, h, isStorm, isGameOver) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (isGameOver) {
    sky.addColorStop(0, '#0E0B14');
    sky.addColorStop(0.55, '#1D1420');
    sky.addColorStop(0.84, '#361B20');
    sky.addColorStop(1, '#261316');
  } else if (isStorm) {
    sky.addColorStop(0, '#10071A');
    sky.addColorStop(0.48, '#2C0E2C');
    sky.addColorStop(0.76, '#641729');
    sky.addColorStop(0.90, '#9E292E');
    sky.addColorStop(1, '#3D111C');
  } else {
    sky.addColorStop(0, '#0B1734');
    sky.addColorStop(0.46, '#153457');
    sky.addColorStop(0.72, '#2B4A66');
    sky.addColorStop(0.84, '#8B3A2A');
    sky.addColorStop(0.92, '#D97438');
    sky.addColorStop(1, '#1A2638');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, 90, w * 0.5, h * 0.5, w * 0.66);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(5, 8, 15, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawMoonAndLightning(ctx, w, h, isStorm, isGameOver, now) {
  const mx = isStorm ? w * 0.22 : w * 0.78;
  const my = isStorm ? 185 : 196;
  const mr = isStorm ? 86 : 82;

  ctx.save();
  const halo = ctx.createRadialGradient(mx, my, mr * 0.55, mx, my, mr * 3.1);
  if (isStorm) {
    halo.addColorStop(0, 'rgba(255, 134, 62, 0.45)');
    halo.addColorStop(0.42, 'rgba(210, 56, 48, 0.18)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    halo.addColorStop(0, 'rgba(255, 232, 174, 0.42)');
    halo.addColorStop(0.45, 'rgba(240, 178, 102, 0.14)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(mx, my, mr * 3.1, 0, Math.PI * 2);
  ctx.fill();

  const disc = ctx.createRadialGradient(mx - mr * 0.22, my - mr * 0.22, mr * 0.12, mx, my, mr);
  if (isStorm) {
    disc.addColorStop(0, '#FFE4A8');
    disc.addColorStop(0.55, '#F57A38');
    disc.addColorStop(1, '#B82822');
  } else if (isGameOver) {
    disc.addColorStop(0, '#E8D8BE');
    disc.addColorStop(1, '#8C7462');
  } else {
    disc.addColorStop(0, '#FFFBF0');
    disc.addColorStop(0.65, '#F9E6B8');
    disc.addColorStop(1, '#E0B46C');
  }
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isStorm ? 'rgba(255, 224, 150, 0.5)' : 'rgba(255, 250, 232, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (isStorm && !isGameOver) {
    drawForkedLightning(ctx, w * 0.68, 72, w * 0.57, 360, '#FFF4CC', '#FF9442');
    drawForkedLightning(ctx, w * 0.89, 86, w * 0.94, 340, '#FFF4CC', '#FF7038');
    const shimmer = 0.08 + Math.sin(now * 0.015) * 0.03;
    ctx.fillStyle = `rgba(255, 210, 140, ${shimmer})`;
    ctx.beginPath();
    ctx.arc(w * 0.72, 210, 210, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawForkedLightning(ctx, x0, y0, x1, y1, core, glow) {
  const pts = [
    [x0, y0],
    [x0 - 24, y0 + (y1 - y0) * 0.25],
    [x0 + 14, y0 + (y1 - y0) * 0.48],
    [x1 + 18, y0 + (y1 - y0) * 0.72],
    [x1, y1],
  ];
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = glow;
  ctx.globalAlpha = 0.48;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();

  ctx.strokeStyle = core;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pts[2][0], pts[2][1]);
  ctx.lineTo(pts[2][0] + 46, pts[2][1] + 54);
  ctx.lineTo(pts[2][0] + 64, pts[2][1] + 92);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawGoldRimmedClouds(ctx, w, isStorm, now) {
  const drift = (now * 0.006) % w;
  const bands = [
    { x: 185 + drift * 0.12, y: 218, span: 320, h: 30 },
    { x: 970 - drift * 0.1, y: 245, span: 360, h: 34 },
    { x: 350 + drift * 0.08, y: 515, span: 410, h: 32 },
    { x: 960 - drift * 0.09, y: 545, span: 340, h: 28 },
  ];
  for (const b of bands) {
    ctx.save();
    ctx.fillStyle = isStorm ? 'rgba(34, 12, 34, 0.55)' : 'rgba(18, 38, 66, 0.48)';
    ctx.beginPath();
    ctx.moveTo(b.x - b.span * 0.5, b.y);
    ctx.quadraticCurveTo(b.x - b.span * 0.34, b.y - b.h * 1.1, b.x - b.span * 0.14, b.y - b.h * 0.65);
    ctx.quadraticCurveTo(b.x + b.span * 0.02, b.y - b.h * 1.35, b.x + b.span * 0.2, b.y - b.h * 0.6);
    ctx.quadraticCurveTo(b.x + b.span * 0.38, b.y - b.h * 0.95, b.x + b.span * 0.5, b.y);
    ctx.quadraticCurveTo(b.x + b.span * 0.2, b.y + b.h * 0.35, b.x - b.span * 0.5, b.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isStorm ? 'rgba(255, 168, 92, 0.36)' : 'rgba(246, 206, 128, 0.36)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x - b.span * 0.48, b.y - 2);
    ctx.quadraticCurveTo(b.x - b.span * 0.34, b.y - b.h * 1.1, b.x - b.span * 0.14, b.y - b.h * 0.65);
    ctx.quadraticCurveTo(b.x + b.span * 0.02, b.y - b.h * 1.35, b.x + b.span * 0.2, b.y - b.h * 0.6);
    ctx.quadraticCurveTo(b.x + b.span * 0.38, b.y - b.h * 0.95, b.x + b.span * 0.48, b.y - 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawRisingSkyLanterns(ctx, w, h, isStorm, now) {
  ctx.save();
  for (let i = 0; i < 28; i++) {
    const seed = (i * 2654435761) >>> 0;
    const x = ((seed % 1200) + 40 + Math.sin(now * 0.001 + i) * 14) % w;
    const yBase = 150 + ((seed >>> 8) % 520);
    const y = yBase - ((now * 0.012 + i * 29) % 140) * 0.35;
    const r = 2.4 + (i % 4) * 1.1;
    const alpha = isStorm ? 0.22 + (i % 3) * 0.08 : 0.28 + (i % 3) * 0.1;

    ctx.fillStyle = isStorm ? `rgba(255, 118, 52, ${alpha * 0.45})` : `rgba(255, 186, 78, ${alpha * 0.42})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isStorm ? `rgba(255, 198, 112, ${alpha})` : `rgba(255, 232, 168, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.85, r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHokusaiWindAndPetals(ctx, w, h, isStorm, now) {
  ctx.save();
  ctx.strokeStyle = isStorm ? 'rgba(255, 168, 128, 0.11)' : 'rgba(202, 224, 246, 0.11)';
  ctx.lineWidth = 2;
  const phase = (now * 0.045) % 280;
  for (let i = 0; i < 5; i++) {
    const y = 148 + i * 124;
    const x0 = ((i * 290 + phase) % (w + 300)) - 240;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.bezierCurveTo(x0 + 85, y - 20, x0 + 175, y + 18, x0 + 270, y - 6);
    ctx.stroke();
  }

  for (let i = 0; i < 16; i++) {
    const px = ((i * 97 + now * 0.055) % (w + 60)) - 30;
    const py = 120 + ((i * 73 + Math.sin(now * 0.002 + i) * 35) % 560);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(i * 0.7 + now * 0.002);
    ctx.fillStyle = isStorm ? 'rgba(255, 138, 86, 0.36)' : 'rgba(255, 196, 186, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawMatsuriHarborHorizon(ctx, w, h, isStorm, isGameOver) {
  ctx.save();
  const fujiX = w * 0.46;
  const fujiBaseY = h - 76;
  ctx.fillStyle = isStorm ? 'rgba(42, 14, 34, 0.68)' : 'rgba(24, 34, 58, 0.65)';
  ctx.beginPath();
  ctx.moveTo(fujiX - 280, fujiBaseY);
  ctx.quadraticCurveTo(fujiX - 110, fujiBaseY - 45, fujiX - 38, fujiBaseY - 128);
  ctx.lineTo(fujiX + 38, fujiBaseY - 128);
  ctx.quadraticCurveTo(fujiX + 110, fujiBaseY - 45, fujiX + 280, fujiBaseY);
  ctx.closePath();
  ctx.fill();

  if (!isGameOver) {
    ctx.fillStyle = isStorm ? 'rgba(255, 174, 132, 0.24)' : 'rgba(255, 238, 212, 0.28)';
    ctx.beginPath();
    ctx.moveTo(fujiX - 38, fujiBaseY - 128);
    ctx.lineTo(fujiX + 38, fujiBaseY - 128);
    ctx.lineTo(fujiX + 66, fujiBaseY - 94);
    ctx.lineTo(fujiX + 22, fujiBaseY - 102);
    ctx.lineTo(fujiX, fujiBaseY - 90);
    ctx.lineTo(fujiX - 24, fujiBaseY - 102);
    ctx.lineTo(fujiX - 66, fujiBaseY - 94);
    ctx.closePath();
    ctx.fill();
  }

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
  river.addColorStop(0.4, isStorm ? '#1E0B1A' : '#101F34');
  river.addColorStop(1, '#080D16');
  ctx.fillStyle = river;
  ctx.fillRect(0, riverTop, w, 54);

  const moonX = isStorm ? w * 0.22 : w * 0.78;
  ctx.strokeStyle = isStorm ? 'rgba(255, 166, 98, 0.42)' : 'rgba(255, 232, 174, 0.42)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    const ry = riverTop + 7 + i * 8;
    const rw = 84 - i * 11;
    ctx.beginPath();
    ctx.moveTo(moonX - rw, ry);
    ctx.lineTo(moonX + rw, ry);
    ctx.stroke();
  }

  ctx.strokeStyle = isStorm ? 'rgba(218, 120, 128, 0.16)' : 'rgba(156, 198, 234, 0.16)';
  ctx.lineWidth = 1.5;
  for (let rx = 20; rx < w; rx += 52) {
    ctx.beginPath();
    ctx.arc(rx, riverTop + 34, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  const bx = w * 0.5;
  const by = riverTop + 4;
  ctx.strokeStyle = '#0A0D14';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(bx - 160, by);
  ctx.quadraticCurveTo(bx, by - 44, bx + 160, by);
  ctx.stroke();
  ctx.strokeStyle = isStorm ? '#6B2226' : '#8C3226';
  ctx.lineWidth = 6;
  ctx.stroke();

  const tx = w * 0.16;
  const ty = h - 78;
  ctx.fillStyle = isStorm ? '#4D1218' : '#7A221C';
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
    ctx.fillStyle = 'rgba(255, 214, 118, 0.86)';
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
    ctx.arc(lx, ly, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE8A6';
    ctx.beginPath();
    ctx.arc(lx, ly, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
