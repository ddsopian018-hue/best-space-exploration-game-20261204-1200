// Keyboard + mouse input. WASD/arrows thrust, click a station to fly
// there, F docks, T trades, D talks diplomacy, B builds at home,
// J jumps to a picked station, 1-6 buy, Shift+1-6 sell, A autopilot,
// P pause, M mute, R restart, Esc closes panels.
export function createInput() {
  return {
    left: false, right: false, thrust: false,
    mouseX: 0, mouseY: 0, clicked: false, clickX: 0, clickY: 0,
  };
}

export function bindInput(input, canvas, onKey) {
  const keys = {};
  const update = () => {
    input.left = !!(keys['ArrowLeft'] || keys['KeyA']);
    input.right = !!(keys['ArrowRight'] || keys['KeyD']);
    input.thrust = !!(keys['ArrowUp'] || keys['KeyW']);
  };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    if (!e.repeat) onKey(e.code, e.shiftKey);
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
    if (e.button === 0) {
      const r = canvas.getBoundingClientRect();
      input.clicked = true;
      input.clickX = e.clientX - r.left;
      input.clickY = e.clientY - r.top;
    }
  });
  window.addEventListener('mouseup', () => { input.clicked = false; });
  return keys;
}
