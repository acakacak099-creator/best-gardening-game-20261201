// Mouse + keyboard input. The game keeps one pointer position and a queue of
// clicks; world.js consumes the clicks once per frame.
export function createInput(canvas) {
  const input = {
    x: 640, y: 400, down: false,
    clicks: [], // {x, y, button}
    keys: [], // key strings pressed since last consume
    hoverBed: -1,
  };
  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width / r.width;
    const sy = canvas.height / r.height;
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  }
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    input.x = p.x; input.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    input.x = p.x; input.y = p.y; input.down = true;
  });
  canvas.addEventListener('mouseup', (e) => {
    const p = toGame(e);
    input.x = p.x; input.y = p.y; input.down = false;
    input.clicks.push({ x: p.x, y: p.y, button: e.button });
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.push(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  input.consumeClicks = () => {
    const out = input.clicks;
    input.clicks = [];
    return out;
  };
  input.consumeKeys = () => {
    const out = input.keys;
    input.keys = [];
    return out;
  };
  // Test/automation hook: stage a pointer position without a real mouse.
  input.setPointer = (x, y) => { input.x = x; input.y = y; };
  input.clickAt = (x, y) => input.clicks.push({ x, y, button: 0 });
  return input;
}
