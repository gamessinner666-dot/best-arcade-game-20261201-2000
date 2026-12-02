import { drawWoodblockBackdrop } from './backdrop.js';
import { drawCombatEffects, drawForegroundFX } from './effects.js';
import { drawAllSprites } from './sprites.js';
import { drawCabinetHudAndOverlays } from './hud.js';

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

  drawCabinetHudAndOverlays(ctx, state, now);
}
