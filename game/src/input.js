// Pointer input: grab-and-throw, spawn on click, erase on right-click.

export function attachInput(canvas, world, game) {
  let dragging = null; // {particle, offsetX, offsetY}
  let spawnPreview = null;

  function pos(ev) {
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width / r.width, sy = canvas.height / r.height;
    const px = (ev.clientX - r.left) * sx, py = (ev.clientY - r.top) * sy;
    return game.toWorld ? game.toWorld(px, py) : { x: px, y: py };
  }

  function nearestParticle(x, y, maxD = 34) {
    let best = null, bestD = maxD;
    for (const p of world.particles) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  canvas.addEventListener('pointerdown', (ev) => {
    const { x, y } = pos(ev);
    canvas.setPointerCapture(ev.pointerId);
    const tool = game.tool;
    if (ev.button === 2 || tool === 'erase') {
      const p = nearestParticle(x, y, 44);
      if (p && p.body) { world.removeBody(p.body); game.onErase(); }
      return;
    }
    if (tool === 'grab') {
      const p = nearestParticle(x, y);
      if (p && !p.pinned) dragging = { p, ox: p.x - x, oy: p.y - y };
      return;
    }
    const body = game.spawnAt(tool, x, y);
    if (body) {
      game.onSpawn(body);
      if (body.kind === 'ball' || body.kind === 'box' || body.kind === 'wheel') {
        const p = body.particles[0];
        dragging = { p, ox: p.x - x, oy: p.y - y };
      }
    }
  });

  canvas.addEventListener('pointermove', (ev) => {
    const { x, y } = pos(ev);
    if (dragging) {
      const p = dragging.p;
      const nx = x + dragging.ox, ny = y + dragging.oy;
      // Throw by moving the particle toward the pointer (verlet velocity follows).
      p.px = p.x; p.py = p.y;
      p.x = nx; p.y = ny;
      game.view.grabLine = { x1: nx, y1: ny, x2: x, y2: y };
    } else if (game.tool !== 'grab') {
      spawnPreview = { x, y, tool: game.tool };
    }
    game.view.hover = { x, y };
  });

  function endDrag(ev) {
    if (dragging) {
      // Fling: keep the last velocity by leaving px/py behind the pointer motion.
      const { x, y } = pos(ev);
      const p = dragging.p;
      p.px = p.x - (x + dragging.ox - p.x) * 0.6;
      p.py = p.y - (y + dragging.oy - p.y) * 0.6;
    }
    dragging = null;
    game.view.grabLine = null;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    game.zoom(ev.deltaY < 0 ? 1.06 : 0.94);
  }, { passive: false });

  return {
    get spawnPreview() { return spawnPreview; },
  };
}
