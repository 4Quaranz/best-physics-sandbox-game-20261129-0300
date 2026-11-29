// Challenges: three goals beyond free play, each with live progress.
// Progress is measured from the world state every frame.

import { spawnBox, spawnPlank, spawnBall, spawnWheel, spawnSpring, spawnBalloon, srand, randRange } from './parts.js';

export const CHALLENGES = [
  {
    id: 'bridge',
    icon: '🌉',
    title: 'Jembatan Jurang',
    text: 'Rentangkan papan melewati jurang di tengah arena. Bola uji harus bisa menggelinding sampai ke sisi kanan.',
    target: 1,
  },
  {
    id: 'tower',
    icon: '🗼',
    title: 'Menara Tertinggi',
    text: 'Tumpuk bagian setinggi mungkin. Menara diukur dari tanah sampai bagian buatanmu yang paling tinggi.',
    target: 420,
  },
  {
    id: 'knockdown',
    icon: '🎯',
    title: 'Runtuhkan Menara',
    text: 'Jatuhkan semua kotak target dari panggungnya. Bom, bola, dan roda boleh dipakai — kreativitasmu yang menentukan.',
    target: 6,
  },
];

// Static arena for a challenge: segments + target crates. Returns state.
export function setupChallenge(world, id, W) {
  world.segments = [];
  const gy = world.groundY;
  const state = { id, built: 0, done: false, targets: [] };
  if (id === 'bridge') {
    // Two cliffs with a gap in the middle.
    world.addSegment(0, gy, W * 0.36, gy);
    world.addSegment(W * 0.64, gy, W, gy);
    world.addSegment(0, gy, 0, gy + 70);
    world.addSegment(W, gy, W, gy + 70);
    // A test ball waiting on the left cliff.
    spawnBall(world, W * 0.30, gy - 60, 14);
    state.testBall = world.bodies[world.bodies.length - 1];
  } else if (id === 'tower') {
    world.addSegment(0, gy, W, gy);
    // A starter platform to build on.
    world.addSegment(W * 0.42, gy - 60, W * 0.58, gy - 60);
    world.addSegment(W * 0.42, gy - 60, W * 0.42, gy);
    world.addSegment(W * 0.58, gy - 60, W * 0.58, gy);
  } else if (id === 'knockdown') {
    world.addSegment(0, gy, W, gy);
    // A stage on the right holding 6 target crates.
    const sx = W * 0.68, sy = gy - 46;
    world.addSegment(sx - 10, gy - 92, sx + 210, gy - 92);
    world.addSegment(sx - 10, gy - 92, sx - 10, gy);
    world.addSegment(sx + 210, gy - 92, sx + 210, gy);
    for (let i = 0; i < 6; i++) {
      const col = i % 3, row = Math.floor(i / 3);
      const b = spawnBox(world, sx + 30 + col * 62, sy - row * 48, 44);
      b.target = true;
      b.color = '#ff5d5d';
      state.targets.push(b);
    }
    // A few balls on the left to throw.
    spawnBall(world, W * 0.12, gy - 40, 16);
    spawnBall(world, W * 0.17, gy - 40, 16);
    spawnWheel(world, W * 0.22, gy - 44, 24);
  }
  return state;
}

export function challengeProgress(world, state) {
  if (!state) return 0;
  const gy = world.groundY;
  if (state.id === 'bridge') {
    // How far right has any player-built part reached over the gap?
    let best = 0;
    for (const b of world.bodies) {
      if (b.kind === 'anchor') continue;
      if (state.testBall && b === state.testBall) continue;
      for (const p of b.particles) {
        if (p.y < gy - 4 && p.x > world.width * 0.36) {
          best = Math.max(best, (p.x - world.width * 0.36) / (world.width * 0.28));
        }
      }
    }
    // Bonus: test ball crossed to the right cliff.
    if (state.testBall) {
      const c = world.bodyCenter(state.testBall);
      if (c.x > world.width * 0.64 && c.y > gy - 80) return 1;
    }
    return Math.min(1, best);
  }
  if (state.id === 'tower') {
    let top = gy;
    for (const b of world.bodies) {
      if (b.kind === 'anchor' || b.kind === 'balloon') continue;
      for (const p of b.particles) top = Math.min(top, p.y);
    }
    return Math.min(1, (gy - top) / 420);
  }
  if (state.id === 'knockdown') {
    let down = 0;
    for (const b of state.targets) {
      const c = world.bodyCenter(b);
      if (c.y > world.groundY - 96 || c.x < world.width * 0.66 || c.x > world.width * 0.68 + 230) down++;
    }
    return down / state.targets.length;
  }
  return 0;
}

// Demo scenes for screenshots (?shot=...): pre-built structures in motion.
export function demoScene(world, shot, W) {
  srand(20261129 + shot.length * 77);
  world.segments = [];
  const gy = world.groundY;
  world.addSegment(0, gy, W, gy);
  if (shot === 'cover') {
    // Bridge across a gap + tower + rolling balls: everything at once.
    world.segments = [];
    world.addSegment(0, gy, W * 0.34, gy);
    world.addSegment(W * 0.66, gy, W, gy);
    for (let i = 0; i < 5; i++) {
      spawnPlank(world, W * 0.34 + 24 + i * 52, gy - 26 - (i % 2) * 6, 62, i % 2 ? 0.12 : -0.1);
    }
    spawnBall(world, W * 0.30, gy - 90, 15);
    spawnBall(world, W * 0.50, gy - 70, 13);
    spawnBall(world, W * 0.72, gy - 80, 16);
    // A leaning tower of crates on the left, mid-topple.
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 2; c++) {
        spawnBox(world, W * 0.10 + c * 48 + r * 4, gy - 24 - r * 46, 44);
      }
    }
    spawnWheel(world, W * 0.82, gy - 50, 24);
    spawnBalloon(world, W * 0.88, gy - 220);
  } else if (shot === 'collapse') {
    // Tall crate tower + wrecking ball on a rope, mid-swing.
    const tx = W * 0.62;
    for (let r = 0; r < 6; r++) {
      const n = r < 4 ? 3 : 2;
      for (let c = 0; c < n; c++) {
        spawnBox(world, tx + c * 48 - (n - 1) * 24, gy - 24 - r * 46, 44);
      }
    }
    const anchor = spawnBall(world, W * 0.30, gy - 330, 10);
    anchor.particles[0].pinned = true;
    const wreck = spawnBall(world, W * 0.44, gy - 200, 30);
    wreck.color = '#2b2f38';
    world.sticks.push({
      a: anchor.particles[0], b: wreck.particles[0],
      rest: 210, stiff: 1, spring: false, broken: false, maxStretch: 2.2,
    });
    wreck.particles[0].px -= 26; // give the swing a push
    spawnBox(world, W * 0.20, gy - 24, 44);
    spawnBox(world, W * 0.24, gy - 24, 44);
  } else if (shot === 'build') {
    // A plank-and-wheel vehicle mid-flight off a ramp + toolbar scene.
    world.addSegment(W * 0.05, gy - 120, W * 0.34, gy - 10);
    world.addSegment(W * 0.05, gy - 120, W * 0.05, gy);
    spawnPlank(world, W * 0.16, gy - 190, 150, -0.45);
    const w1 = spawnWheel(world, W * 0.11, gy - 150, 22);
    const w2 = spawnWheel(world, W * 0.22, gy - 150, 22);
    w1.particles[0].px -= 14; w2.particles[0].px -= 14;
    w1.particles[0].py -= 6; w2.particles[0].py -= 6;
    spawnPlank(world, W * 0.55, gy - 160, 120, 0.2);
    spawnBall(world, W * 0.58, gy - 220, 15);
    spawnSpring(world, W * 0.72, gy - 120, 90);
    spawnBox(world, W * 0.80, gy - 24, 44);
    spawnBox(world, W * 0.85, gy - 24, 44);
    spawnBox(world, W * 0.825, gy - 70, 44);
    spawnBalloon(world, W * 0.45, gy - 260);
  } else {
    // Default free-play scene.
    spawnBox(world, W * 0.20, gy - 24, 44);
    spawnBox(world, W * 0.25, gy - 24, 44);
    spawnPlank(world, W * 0.225, gy - 70, 130, 0);
    spawnBall(world, W * 0.60, gy - 60, 15);
    spawnWheel(world, W * 0.75, gy - 44, 24);
  }
}
