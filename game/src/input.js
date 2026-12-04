// Keyboard + mouse input. WASD/arrows fly, mouse aims the nose, click or
// Space scans, E warps between charted sites, F refuels at a station.
export function createInput() {
  return {
    left: false, right: false, thrust: false, scan: false,
    mouseX: 0, mouseY: 0, mouseAim: false, clicked: false,
  };
}

export function bindInput(input, canvas) {
  const keys = {};
  const update = () => {
    input.left = keys['ArrowLeft'] || keys['KeyA'] || false;
    input.right = keys['ArrowRight'] || keys['KeyD'] || false;
    input.thrust = keys['ArrowUp'] || keys['KeyW'] || input.mouseAim;
    input.scan = keys['Space'] || keys['KeyS'] || input.clicked;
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
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) { input.clicked = true; input.mouseAim = true; update(); }
  });
  window.addEventListener('mouseup', () => { input.clicked = false; input.mouseAim = false; update(); });
  return keys;
}
