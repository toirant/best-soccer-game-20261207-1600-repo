// Sunset Strikers — keyboard and mouse input.
// Movement: WASD or arrow keys. Pass: X or left-click toward a teammate.
// Shoot: hold Space (or hold left-click toward goal) to charge, release to strike.
// Sprint: Shift. Pause: P. Restart after full time: R. Mute: M.

'use strict';

function createInput(canvas) {
  const keys = Object.create(null);
  const mouse = { x: VIEW_W / 2, y: VIEW_H / 2, down: false, clicked: false, clickX: 0, clickY: 0 };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    Space: 'shoot',
    KeyX: 'pass',
    KeyP: 'pause',
    KeyR: 'restart',
    KeyM: 'mute',
    Enter: 'confirm',
  };

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (action === 'up' || action === 'down' || action === 'left' || action === 'right' || action === 'shoot') {
      event.preventDefault();
    }
    if (!event.repeat) keys[action] = true;
    if (action === 'pause' && !event.repeat) keys.pausePressed = true;
    if (action === 'restart' && !event.repeat) keys.restartPressed = true;
    if (action === 'mute' && !event.repeat) keys.mutePressed = true;
    if (action === 'confirm' && !event.repeat) keys.confirmPressed = true;
  }

  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    keys[action] = false;
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW_W / rect.width),
      y: (event.clientY - rect.top) * (VIEW_H / rect.height),
    };
  }

  function onMouseMove(event) {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
  }

  function onMouseDown(event) {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
    mouse.clickX = p.x;
    mouse.clickY = p.y;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    keys,
    mouse,
    // A unit vector from the held movement keys, or null when idle.
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.left) x -= 1;
      if (keys.right) x += 1;
      if (keys.up) y -= 1;
      if (keys.down) y += 1;
      if (x === 0 && y === 0) return null;
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    // One-shot flags, cleared by the game loop after it reads them.
    consumePress(name) {
      const pressed = !!keys[name];
      keys[name] = false;
      return pressed;
    },
    consumeClick() {
      const clicked = mouse.clicked;
      mouse.clicked = false;
      return clicked ? { x: mouse.clickX, y: mouse.clickY } : null;
    },
  };
}
