// Keyboard + mouse controls. Arrows / A,D steer, W/S throttle, SPACE drops,
// mouse drag also steers for pilots who fly with one hand on the stick.
export const keys = new Set();
export let mouseSteer = null;
let dragging = false;

export function initInput(canvas, onKey) {
  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) onKey(e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  canvas.addEventListener('pointerdown', e => { dragging = true; setMouse(canvas, e); });
  addEventListener('pointermove', e => { if (dragging) setMouse(canvas, e); });
  addEventListener('pointerup', () => { dragging = false; mouseSteer = null; });
}
function setMouse(canvas, e) {
  const r = canvas.getBoundingClientRect();
  mouseSteer = {
    roll: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.6)),
    pitch: Math.max(-1, Math.min(1, (0.5 - (e.clientY - r.top) / r.height) * 2.6)),
  };
}

export function readControls() {
  const ctl = { throttle: 0, pitch: 0, roll: 0, drop: false };
  if (keys.has('KeyW') || keys.has('ShiftLeft')) ctl.throttle += 1;
  if (keys.has('KeyS') || keys.has('ControlLeft')) ctl.throttle -= 1;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) ctl.roll -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) ctl.roll += 1;
  if (keys.has('ArrowUp')) ctl.pitch += 0.9;
  if (keys.has('ArrowDown')) ctl.pitch -= 0.9;
  if (mouseSteer) { ctl.roll = mouseSteer.roll; ctl.pitch = mouseSteer.pitch; }
  ctl.drop = keys.has('Space') || keys.has('KeyF');
  return ctl;
}
