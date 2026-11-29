// Part factories: every spawnable piece of the sandbox, built from
// verlet particles + sticks so they bend, stack, roll and break apart.

import { makeParticle, makeStick } from './physics.js';

let seed = 1234567;
export function srand(s) { seed = s >>> 0 || 1; }
export function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
export function randRange(a, b) { return a + rand() * (b - a); }

const PALETTE = {
  ball: ['#ff5d5d', '#ffb020', '#37d67a', '#4aa8ff', '#c77dff'],
  box: ['#c98a3d', '#a06a2c', '#d9a45b'],
  plank: ['#8a5a2b', '#a9743c'],
};

export function spawnBall(world, x, y, r = 16) {
  const color = PALETTE.ball[Math.floor(rand() * PALETTE.ball.length)];
  const p = makeParticle(x, y, r, { mass: 1 });
  const body = { kind: 'ball', particles: [p], sticks: [], color, radius: r, spin: rand() * 6 };
  return world.addBody(body);
}

export function spawnBox(world, x, y, size = 44) {
  const h = size / 2;
  const pts = [
    makeParticle(x - h, y - h, 7, { mass: 1 }),
    makeParticle(x + h, y - h, 7, { mass: 1 }),
    makeParticle(x + h, y + h, 7, { mass: 1 }),
    makeParticle(x - h, y + h, 7, { mass: 1 }),
  ];
  const sticks = [
    makeStick(pts[0], pts[1]), makeStick(pts[1], pts[2]),
    makeStick(pts[2], pts[3]), makeStick(pts[3], pts[0]),
    makeStick(pts[0], pts[2]), makeStick(pts[1], pts[3]),
  ];
  const color = PALETTE.box[Math.floor(rand() * PALETTE.box.length)];
  const body = { kind: 'box', particles: pts, sticks, color, size, noSelfCollide: true };
  return world.addBody(body);
}

export function spawnPlank(world, x, y, len = 120, angle = 0) {
  const dx = Math.cos(angle) * len / 2, dy = Math.sin(angle) * len / 2;
  const a = makeParticle(x - dx, y - dy, 6, { mass: 1 });
  const b = makeParticle(x + dx, y + dy, 6, { mass: 1 });
  const mid = makeParticle(x, y, 6, { mass: 1 });
  const sticks = [
    makeStick(a, b, { stiff: 1 }),
    makeStick(a, mid, { rest: len / 2 }), makeStick(mid, b, { rest: len / 2 }),
  ];
  const color = PALETTE.plank[Math.floor(rand() * PALETTE.plank.length)];
  const body = { kind: 'plank', particles: [a, mid, b], sticks, color, len, noSelfCollide: true };
  return world.addBody(body);
}

export function spawnWheel(world, x, y, r = 22) {
  const p = makeParticle(x, y, r, { mass: 1.4 });
  const hub = makeParticle(x, y, 5, { mass: 0.5 });
  const body = {
    kind: 'wheel', particles: [p, hub], sticks: [makeStick(p, hub, { rest: 0 })],
    color: '#2b2f38', tire: '#1c1f27', radius: r, spin: 0,
  };
  return world.addBody(body);
}

export function spawnSpring(world, x, y, len = 90) {
  const a = makeParticle(x, y - len / 2, 7, { mass: 1 });
  const b = makeParticle(x, y + len / 2, 7, { mass: 1 });
  const stick = makeStick(a, b, { spring: true, k: 0.12, maxStretch: 2.6 });
  const body = { kind: 'spring', particles: [a, b], sticks: [stick], color: '#e8e8e8', len };
  return world.addBody(body);
}

export function spawnBalloon(world, x, y) {
  const p = makeParticle(x, y, 20, { mass: 0.4, balloon: true });
  const basket = makeParticle(x, y + 34, 8, { mass: 0.6 });
  const stick = makeStick(p, basket, { rest: 34 });
  const colors = ['#ff5d8f', '#4aa8ff', '#ffb020', '#37d67a'];
  const body = {
    kind: 'balloon', particles: [p, basket], sticks: [stick],
    color: colors[Math.floor(rand() * colors.length)], radius: 20,
  };
  return world.addBody(body);
}

export function spawnBomb(world, x, y) {
  const p = makeParticle(x, y, 13, { mass: 1 });
  const body = {
    kind: 'bomb', particles: [p], sticks: [], color: '#22242c', radius: 13,
    fuse: 1.6, exploded: false,
  };
  return world.addBody(body);
}

export function spawnAnchor(world, x, y) {
  const p = makeParticle(x, y, 6, { pinned: true });
  const body = { kind: 'anchor', particles: [p], sticks: [], color: '#ffd97a', radius: 6 };
  return world.addBody(body);
}

// Connect the two nearest free particles of different bodies with a spring rope.
export function spawnRope(world, x, y) {
  let best = null, bestD = 130;
  const ps = world.particles.filter((p) => !p.pinned && p.body && p.body.kind !== 'anchor');
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      if (ps[i].body === ps[j].body) continue;
      const d = Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y);
      if (d < bestD) { bestD = d; best = [ps[i], ps[j]]; }
    }
  }
  if (!best) return null;
  const stick = makeStick(best[0], best[1], { spring: true, k: 0.2, maxStretch: 3 });
  world.sticks.push(stick);
  const body = { kind: 'rope', particles: [], sticks: [stick], color: '#e8e8e8', endpoints: best };
  world.bodies.push(body);
  return body;
}

export const TOOL_DEFS = [
  { id: 'grab', icon: '✋', name: 'Pegang', cost: 'seret bagian' },
  { id: 'ball', icon: '🔴', name: 'Bola', cost: '1 bagian' },
  { id: 'box', icon: '📦', name: 'Kotak', cost: '1 bagian' },
  { id: 'plank', icon: '🪵', name: 'Papan', cost: '1 bagian' },
  { id: 'wheel', icon: '🛞', name: 'Roda', cost: '1 bagian' },
  { id: 'spring', icon: '🌀', name: 'Pegas', cost: 'elastis' },
  { id: 'balloon', icon: '🎈', name: 'Balon', cost: 'mengapung' },
  { id: 'bomb', icon: '💣', name: 'Bom', cost: 'meledak!' },
  { id: 'rope', icon: '🪢', name: 'Tali', cost: 'ikat 2 bagian' },
  { id: 'anchor', icon: '📌', name: 'Jangkar', cost: 'titik tetap' },
  { id: 'erase', icon: '🧽', name: 'Hapus', cost: 'klik bagian' },
];

export function spawnToolPart(world, toolId, x, y) {
  switch (toolId) {
    case 'ball': return spawnBall(world, x, y, 14 + rand() * 10);
    case 'box': return spawnBox(world, x, y, 38 + rand() * 16);
    case 'plank': return spawnPlank(world, x, y, 110 + rand() * 40, randRange(-0.3, 0.3));
    case 'wheel': return spawnWheel(world, x, y, 20 + rand() * 8);
    case 'spring': return spawnSpring(world, x, y, 80 + rand() * 30);
    case 'balloon': return spawnBalloon(world, x, y);
    case 'bomb': return spawnBomb(world, x, y);
    case 'anchor': return spawnAnchor(world, x, y);
    case 'rope': return spawnRope(world, x, y);
    default: return null;
  }
}
