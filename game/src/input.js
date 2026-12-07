// input.js — keyboard + mouse input, kept apart from the game rules.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    moveX: 0,
    moveY: 0,
    passPressed: false,
    shootHeld: false,
    shootReleased: false,
    sprint: false,
    clickX: null,
    clickY: null,
    clickPass: false,
    enterPressed: false,
    restartPressed: false,
    mutePressed: false,
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    KeyJ: 'pass', KeyX: 'pass',
    KeyK: 'shoot', KeyZ: 'shoot',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    Enter: 'enter',
    KeyR: 'restart',
    KeyM: 'mute',
  };

  function refreshMove() {
    input.moveX = (input.keys.has('right') ? 1 : 0) - (input.keys.has('left') ? 1 : 0);
    input.moveY = (input.keys.has('down') ? 1 : 0) - (input.keys.has('up') ? 1 : 0);
    const len = Math.hypot(input.moveX, input.moveY);
    if (len > 0) {
      input.moveX /= len;
      input.moveY /= len;
    }
    input.sprint = input.keys.has('sprint');
  }

  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['up', 'down', 'left', 'right'].includes(action)) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(action);
    if (action === 'pass') input.passPressed = true;
    if (action === 'shoot') input.shootHeld = true;
    if (action === 'enter') input.enterPressed = true;
    if (action === 'restart') input.restartPressed = true;
    if (action === 'mute') input.mutePressed = true;
    refreshMove();
  });

  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    input.keys.delete(action);
    if (action === 'shoot') {
      input.shootHeld = false;
      input.shootReleased = true;
    }
    refreshMove();
  });

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.clickX = (e.clientX - rect.left) * scaleX;
    input.clickY = (e.clientY - rect.top) * scaleY;
    input.clickPass = true;
  });

  // Edge-triggered flags are consumed once per frame by the game loop.
  input.consumeEdges = () => {
    const edges = {
      pass: input.passPressed,
      shootReleased: input.shootReleased,
      clickPass: input.clickPass,
      enter: input.enterPressed,
      restart: input.restartPressed,
      mute: input.mutePressed,
    };
    input.passPressed = false;
    input.shootReleased = false;
    input.clickPass = false;
    input.enterPressed = false;
    input.restartPressed = false;
    input.mutePressed = false;
    return edges;
  };

  return input;
}
