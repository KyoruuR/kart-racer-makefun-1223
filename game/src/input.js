// Keyboard + mouse + touch input. Held keys for driving, one-shot flags
// for actions, and pointer zones so the game also plays on a touchscreen.
export const keys = { left: false, right: false, up: false, down: false, drift: false };
export const pressed = { item: false, pause: false, mute: false, restart: false, confirm: false, track: -1 };
export const pointer = { x: 0, y: 0, down: false, clicked: false, steer: 0 };

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'drift', ShiftRight: 'drift',
};

export function initInput(canvas, view) {
  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'KeyE') { pressed.item = true; e.preventDefault(); }
    if (e.code === 'KeyP' || e.code === 'Escape') pressed.pause = true;
    if (e.code === 'KeyM') pressed.mute = true;
    if (e.code === 'KeyR') pressed.restart = true;
    if (e.code === 'Enter') pressed.confirm = true;
    const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (digit >= 0) pressed.track = digit;
  });
  window.addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });

  const toView = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * view.w;
    pointer.y = ((e.clientY - r.top) / r.height) * view.h;
  };
  canvas.addEventListener('pointermove', toView);
  canvas.addEventListener('pointerdown', (e) => {
    toView(e); pointer.down = true; pointer.clicked = true;
    // Touch steering: hold the left or right third of the screen.
    pointer.steer = pointer.x < view.w / 3 ? -1 : pointer.x > (view.w * 2) / 3 ? 1 : 0;
    if (pointer.steer === 0) keys.up = true;
  });
  const release = () => { pointer.down = false; pointer.steer = 0; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', release);
}

export function clearPressed() {
  pressed.item = pressed.pause = pressed.mute = pressed.restart = pressed.confirm = false;
  pressed.track = -1;
  pointer.clicked = false;
}

export function steerInput() {
  return (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + pointer.steer;
}
