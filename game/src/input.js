// Keyboard + mouse input. WASD/arrows fly, mouse aims the nose, hold
// click or Space to fire, E salvages and rescues, F docks at a station,
// G takes an open gate, 1-9 buys in the shop, Esc closes it.
export function createInput() {
  return {
    left: false, right: false, thrust: false, fire: false, salvage: false,
    mouseX: 0, mouseY: 0, mouseAim: false, clicked: false,
  };
}

export function bindInput(input, canvas) {
  const keys = {};
  const update = () => {
    input.left = !!(keys['ArrowLeft'] || keys['KeyA']);
    input.right = !!(keys['ArrowRight'] || keys['KeyD']);
    input.thrust = !!(keys['ArrowUp'] || keys['KeyW']);
    input.fire = !!(keys['Space'] || input.clicked);
    input.salvage = !!keys['KeyE'];
  };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    keys[e.code] = true;
    update();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; update(); });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
    input.mouseAim = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) { input.clicked = true; update(); }
  });
  window.addEventListener('mouseup', () => { input.clicked = false; update(); });
  return keys;
}
