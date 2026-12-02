export function createInputController(canvas) {
  const keys = new Set();
  let lastRawX = null;
  let lastRawY = null;

  const input = {
    mode: 'keyboard',
    moveX: 0,
    moveY: 0,
    mouseX: 640,
    mouseY: 460,
    mouseActive: false,
    snapBuffer: 0,
    restartPressed: false,
    startPressed: false,
    mutePressed: false,
    consumeFrameActions(dt = 1 / 60) {
      if (input.snapBuffer > 0) input.snapBuffer = Math.max(0, input.snapBuffer - dt);
      const actions = {
        snap: input.snapBuffer > 0,
        restart: input.restartPressed,
        start: input.startPressed,
        mute: input.mutePressed,
      };
      input.restartPressed = false;
      input.startPressed = false;
      input.mutePressed = false;
      return actions;
    },
    clearSnapBuffer() {
      input.snapBuffer = 0;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };

  function recomputeKeyboardVector() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 0) {
      input.moveX = x / len;
      input.moveY = y / len;
      input.mode = 'keyboard';
    } else {
      input.moveX = 0;
      input.moveY = 0;
    }
  }

  function toCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: Math.max(24, Math.min(canvas.width - 24, (event.clientX - rect.left) * scaleX)),
      y: Math.max(78, Math.min(canvas.height - 24, (event.clientY - rect.top) * scaleY)),
    };
  }

  function onKeyDown(event) {
    const code = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      event.preventDefault();
    }
    const fresh = !keys.has(code);
    keys.add(code);
    recomputeKeyboardVector();
    if (!fresh) return;
    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyJ') {
      input.snapBuffer = 0.14;
      input.startPressed = true;
    } else if (code === 'Enter') {
      input.startPressed = true;
    } else if (code === 'KeyR') {
      input.restartPressed = true;
    } else if (code === 'KeyM') {
      input.mutePressed = true;
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    recomputeKeyboardVector();
  }

  function onBlur() {
    keys.clear();
    input.moveX = 0;
    input.moveY = 0;
    input.snapBuffer = 0;
  }

  function onPointerMove(event) {
    if (lastRawX !== null && input.mode === 'keyboard') {
      if (Math.hypot(event.clientX - lastRawX, event.clientY - lastRawY) < 8) return;
    }
    lastRawX = event.clientX;
    lastRawY = event.clientY;
    const pt = toCanvasCoords(event);
    input.mouseX = pt.x;
    input.mouseY = pt.y;
    input.mouseActive = true;
    input.mode = 'mouse';
  }

  function onPointerDown(event) {
    if (event.button !== 0) return;
    lastRawX = event.clientX;
    lastRawY = event.clientY;
    const pt = toCanvasCoords(event);
    input.mouseX = pt.x;
    input.mouseY = pt.y;
    input.mouseActive = true;
    input.mode = 'mouse';
    input.snapBuffer = 0.14;
    input.startPressed = true;
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  return input;
}
