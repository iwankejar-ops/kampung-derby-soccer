// Kampung Derby Soccer — keyboard and mouse input.
// Held keys feed the movement vector; edge-triggered keys (shoot, pass,
// switch) fire once per press and are consumed by the game loop.

export function createInput(canvas) {
  const keys = new Set();
  let shootQueued = false;
  let passQueued = false;
  let switchQueued = false;
  let mouseTarget = null;

  const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

  function keyDown(e) {
    if (MOVE_KEYS.includes(e.code) || e.code === 'Space') e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') shootQueued = true;
    if (e.code === 'KeyX') passQueued = true;
    if (e.code === 'Tab') { e.preventDefault(); switchQueued = true; }
    if (e.code === 'KeyQ') switchQueued = true;
  }
  function keyUp(e) {
    keys.delete(e.code);
  }
  function mouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    mouseTarget = {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
  }
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousedown', mouseDown);

  function read() {
    let mx = 0;
    let my = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    const out = {
      mx, my,
      shoot: shootQueued,
      pass: passQueued,
      sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      switch: switchQueued,
      mouseTarget,
    };
    shootQueued = false;
    passQueued = false;
    switchQueued = false;
    return out;
  }

  function clearMouse() {
    mouseTarget = null;
  }

  function isDown(code) {
    return keys.has(code);
  }

  return { read, clearMouse, isDown };
}
