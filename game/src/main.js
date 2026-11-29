// TumbleYard — game loop, toolbar, challenges, scoring, demo scenes.
// Plays offline from static files: no network request anywhere.

import { World } from './physics.js';
import { TOOL_DEFS, spawnToolPart, srand } from './parts.js';
import { CHALLENGES, setupChallenge, challengeProgress, demoScene } from './challenges.js';
import { drawWorld } from './render.js';
import { attachInput } from './input.js';
import { blip, thud, boom, winJingle } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

const world = new World(W, H);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (params.get('seed')) srand(Number(params.get('seed')) || 1);

const game = {
  tool: 'grab',
  view: { grabLine: null, hover: null, scale: 1 },
  score: 0,
  bestTower: 0,
  challengeId: 'bridge',
  challengeState: null,
  paused: false,
  fx: [],
  spawnAt(toolId, x, y) {
    const body = spawnToolPart(world, toolId, x, y);
    return body;
  },
  onSpawn(body) {
    blip(520 + Math.random() * 160, 0.06, 'sine', 0.06);
    updateCounts();
  },
  onErase() {
    blip(220, 0.06, 'square', 0.05);
    updateCounts();
  },
  zoom(f) {
    this.view.scale = Math.max(0.7, Math.min(1.6, this.view.scale * f));
  },
  toWorld(x, y) {
    const s = this.view.scale;
    return { x: W / 2 + (x - W / 2) / s, y: H / 2 + (y - H / 2) / s };
  },
};

// ---- toolbar ----
const toolsEl = document.getElementById('tools');
for (const t of TOOL_DEFS) {
  const b = document.createElement('button');
  b.className = 'tool' + (t.id === game.tool ? ' active' : '');
  b.dataset.tool = t.id;
  b.innerHTML = `<span class="icon">${t.icon}</span><span class="name">${t.name}</span><span class="cost">${t.cost}</span>`;
  b.addEventListener('click', () => {
    game.tool = t.id;
    document.querySelectorAll('.tool').forEach((el) => el.classList.toggle('active', el.dataset.tool === t.id));
    setStatus(`Alat: ${t.name} — ${t.cost}.`);
  });
  toolsEl.appendChild(b);
}

// ---- challenges ----
const chEl = document.getElementById('challenges');
const challengeCards = {};
for (const c of CHALLENGES) {
  const d = document.createElement('div');
  d.className = 'challenge';
  d.dataset.id = c.id;
  d.innerHTML = `<h3>${c.icon} ${c.title}</h3><p>${c.text}</p><div class="progress"><i></i></div>`;
  d.addEventListener('click', () => selectChallenge(c.id));
  chEl.appendChild(d);
  challengeCards[c.id] = d;
}

function selectChallenge(id) {
  game.challengeId = id;
  world.clearDynamic();
  game.challengeState = setupChallenge(world, id, W);
  game.challengeState.done = false;
  for (const [cid, el] of Object.entries(challengeCards)) {
    el.classList.toggle('active', cid === id);
    el.classList.remove('done');
    el.querySelector('.progress > i').style.width = '0%';
  }
  setStatus(`Tantangan: ${CHALLENGES.find((c) => c.id === id).title}.`);
  updateCounts();
}

// ---- top bar ----
const gravityEl = document.getElementById('gravity');
const windEl = document.getElementById('wind');
gravityEl.addEventListener('input', () => {
  world.gravity = Number(gravityEl.value);
  document.getElementById('gravityVal').textContent = gravityEl.value;
});
windEl.addEventListener('input', () => {
  world.wind = Number(windEl.value);
  document.getElementById('windVal').textContent = windEl.value;
});
const pauseBtn = document.getElementById('pauseBtn');
function togglePause() {
  game.paused = !game.paused;
  pauseBtn.textContent = game.paused ? '▶ Lanjut' : '⏸ Jeda';
}
pauseBtn.addEventListener('click', togglePause);
document.getElementById('clearBtn').addEventListener('click', () => {
  world.clearDynamic();
  game.challengeState = setupChallenge(world, game.challengeId, W);
  updateCounts();
  setStatus('Arena dibersihkan. Tantangan dimulai lagi dari awal.');
});
window.addEventListener('keydown', (ev) => {
  if (ev.code === 'Space') { ev.preventDefault(); togglePause(); }
  if (ev.key >= '1' && ev.key <= '9') {
    const t = TOOL_DEFS[Number(ev.key) - 1];
    if (t) document.querySelector(`.tool[data-tool="${t.id}"]`).click();
  }
});

function setStatus(text) { document.getElementById('status').textContent = text; }

let toastTimer = null;
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

function updateCounts() {
  document.getElementById('partCount').textContent = world.bodies.length;
  document.getElementById('score').textContent = game.score;
  document.getElementById('bestTower').textContent = `${Math.round(game.bestTower)} px`;
}

// ---- input ----
attachInput(canvas, world, game);

// ---- init ----
if (shot) {
  demoScene(world, shot, W);
  game.challengeId = shot === 'cover' ? 'bridge' : shot === 'collapse' ? 'knockdown' : 'tower';
  game.challengeState = { id: game.challengeId, done: false, targets: [] };
  // Mark the matching card active so the toolbar + challenge read as one scene.
  for (const [cid, el] of Object.entries(challengeCards)) {
    el.classList.toggle('active', cid === game.challengeId);
  }
  // Freeze the simulation at a dramatic moment (?freeze=N steps) so the
  // screenshot catches parts mid-motion instead of settled on the ground.
  const freezeSteps = Number(params.get('freeze') || 0);
  if (freezeSteps > 0) {
    for (let i = 0; i < freezeSteps; i++) world.step(1 / 60);
    game.paused = true;
    pauseBtn.textContent = '▶ Lanjut';
  }
  setStatus(`Mode demo: ${shot}.`);
} else {
  selectChallenge('bridge');
}
updateCounts();

// ---- loop ----
let last = performance.now();
let acc = 0;
let fpsEma = 60;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  fpsEma = fpsEma * 0.95 + (1 / Math.max(dt, 0.001)) * 0.05;
  document.getElementById('fps').textContent = `${Math.round(fpsEma)} fps · ${world.bodies.length} bagian`;

  if (!game.paused) {
    acc += dt;
    while (acc >= STEP) {
      world.step(STEP);
      acc -= STEP;
    }
    // Bombs tick and explode.
    for (const b of [...world.bodies]) {
      if (b.kind !== 'bomb' || b.exploded) continue;
      b.fuse -= dt;
      if (b.fuse <= 0) {
        b.exploded = true;
        const c = world.bodyCenter(b);
        world.explode(c.x, c.y, 190, 26);
        game.fx.push({ x: c.x, y: c.y, r: 190, blast: true, life: 0.35 });
        world.removeBody(b);
        boom();
      }
    }
    // Impact sounds + sparks.
    for (const imp of world.impacts) {
      if (imp.strength > 0.35) thud(imp.strength);
      if (!imp.blast) game.fx.push({ x: imp.x, y: imp.y, strength: imp.strength, a: 0.9, life: 0.25 });
    }
    world.impacts = [];
    // Challenge progress.
    if (game.challengeState && !shot) {
      const p = challengeProgress(world, game.challengeState);
      const card = challengeCards[game.challengeId];
      if (card) card.querySelector('.progress > i').style.width = `${Math.round(p * 100)}%`;
      game.score = Math.round(p * 100) + (game.challengeState.done ? 100 : 0);
      if (p >= 1 && !game.challengeState.done) {
        game.challengeState.done = true;
        if (card) card.classList.add('done');
        toast(`🎉 Tantangan selesai: ${CHALLENGES.find((c) => c.id === game.challengeId).title}! +100`);
        winJingle();
      }
      // Tower record (any mode).
      let top = world.groundY;
      for (const b of world.bodies) {
        if (b.kind === 'anchor' || b.kind === 'balloon') continue;
        for (const pt of b.particles) top = Math.min(top, pt.y);
      }
      game.bestTower = Math.max(game.bestTower, world.groundY - top);
    }
    updateCounts();
  }

  // FX decay.
  game.fx = game.fx.filter((e) => (e.life -= dt) > 0);
  for (const e of game.fx) { if (e.a !== undefined) e.a = Math.max(0, e.life / 0.25); }

  // Draw with camera zoom around the centre.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const s = game.view.scale;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(s, s);
  ctx.translate(-W / 2, -H / 2);
  drawWorld(ctx, world, game.view, game.fx);
  ctx.restore();
}
requestAnimationFrame(frame);
