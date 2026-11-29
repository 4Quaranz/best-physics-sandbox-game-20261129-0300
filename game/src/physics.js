// TumbleYard physics: a small verlet engine written for this game.
// Bodies are particles joined by sticks (rigid) or springs (elastic).
// Collisions: particles vs walls, vs static segments, vs each other.

export function makeParticle(x, y, radius, opts = {}) {
  return {
    x, y, px: x, py: y, r: radius,
    pinned: !!opts.pinned,
    mass: opts.mass ?? 1,
    balloon: !!opts.balloon,
    id: opts.id ?? 0,
  };
}

export function makeStick(a, b, opts = {}) {
  const dx = b.x - a.x, dy = b.y - a.y;
  return {
    a, b,
    rest: opts.rest ?? Math.hypot(dx, dy),
    stiff: opts.stiff ?? 1,
    spring: !!opts.spring,
    k: opts.k ?? 0.08,
    broken: false,
    maxStretch: opts.maxStretch ?? 2.2,
  };
}

export class World {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.gravity = 900;
    this.wind = 0;
    this.particles = [];
    this.sticks = [];
    this.bodies = [];
    this.segments = []; // static {x1,y1,x2,y2, oneWay}
    this.groundY = height - 70;
    this.time = 0;
    this.nextId = 1;
    this.impacts = []; // {x,y,strength} for sound + sparks
  }

  addBody(body) {
    body.id = this.nextId++;
    for (const p of body.particles) { p.body = body; this.particles.push(p); }
    for (const s of body.sticks) this.sticks.push(s);
    this.bodies.push(body);
    return body;
  }

  removeBody(body) {
    this.particles = this.particles.filter((p) => p.body !== body);
    this.sticks = this.sticks.filter((s) => s.a.body !== body && s.b.body !== body);
    this.bodies = this.bodies.filter((b) => b !== body);
  }

  addSegment(x1, y1, x2, y2, oneWay = false) {
    this.segments.push({ x1, y1, x2, y2, oneWay });
  }

  clearDynamic() {
    this.particles = [];
    this.sticks = [];
    this.bodies = [];
  }

  step(dt) {
    this.time += dt;
    const sub = 3;
    const h = dt / sub;
    for (let s = 0; s < sub; s++) {
      this.integrate(h);
      for (let i = 0; i < 8; i++) this.satisfy();
      this.collide();
    }
  }

  integrate(h) {
    const g = this.gravity * h * h;
    const w = this.wind * h * h;
    for (const p of this.particles) {
      if (p.pinned) { p.px = p.x; p.py = p.y; continue; }
      const vx = (p.x - p.px) * 0.995;
      const vy = (p.y - p.py) * 0.995;
      p.px = p.x; p.py = p.y;
      p.x += vx + w;
      p.y += vy + (p.balloon ? -g * 0.55 : g);
    }
  }

  satisfy() {
    for (const s of this.sticks) {
      if (s.broken) continue;
      const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      if (s.spring) {
        // Hooke-ish pull toward rest length; springs may stretch and snap.
        if (d > s.rest * s.maxStretch) { s.broken = true; continue; }
        const diff = (d - s.rest) / d * s.k;
        const m1 = s.a.pinned ? 0 : 1 / s.a.mass;
        const m2 = s.b.pinned ? 0 : 1 / s.b.mass;
        const sum = m1 + m2 || 1;
        s.a.x += dx * diff * (m1 / sum);
        s.a.y += dy * diff * (m1 / sum);
        s.b.x -= dx * diff * (m2 / sum);
        s.b.y -= dy * diff * (m2 / sum);
      } else {
        const diff = (d - s.rest) / d;
        const w1 = s.a.pinned ? 0 : 1;
        const w2 = s.b.pinned ? 0 : 1;
        const sum = w1 + w2 || 1;
        const k = s.stiff * 0.5;
        s.a.x += dx * diff * k * (w1 / sum) * 2 * 0.5;
        s.a.y += dy * diff * k * (w1 / sum) * 2 * 0.5;
        s.b.x -= dx * diff * k * (w2 / sum) * 2 * 0.5;
        s.b.y -= dy * diff * k * (w2 / sum) * 2 * 0.5;
      }
    }
  }

  collide() {
    const W = this.width, H = this.height, gy = this.groundY;
    for (const p of this.particles) {
      if (p.pinned) continue;
      // Walls and floor.
      if (p.x < p.r) { p.x = p.r; }
      if (p.x > W - p.r) { p.x = W - p.r; }
      if (p.y < p.r) { p.y = p.r; }
      if (p.y > gy - p.r) {
        if (p.py > p.y - 2 && Math.abs(p.y - p.py) > 3) {
          this.impacts.push({ x: p.x, y: gy, strength: Math.min(1, Math.abs(p.y - p.py) / 14) });
        }
        p.y = gy - p.r;
      }
      // Static segments.
      for (const seg of this.segments) {
        this.collideSegment(p, seg);
      }
    }
    // Particle vs particle.
    const ps = this.particles;
    for (let i = 0; i < ps.length; i++) {
      for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j];
        if (a.body === b.body && a.body && a.body.noSelfCollide) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const rr = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 < rr * rr && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const push = (rr - d) / d * 0.5;
          const wa = a.pinned ? 0 : 1, wb = b.pinned ? 0 : 1;
          const sum = wa + wb || 1;
          a.x -= dx * push * (wa / sum) * 2 * 0.5 * 2;
          a.y -= dy * push * (wa / sum) * 2 * 0.5 * 2;
          b.x += dx * push * (wb / sum) * 2 * 0.5 * 2;
          b.y += dy * push * (wb / sum) * 2 * 0.5 * 2;
        }
      }
    }
  }

  collideSegment(p, seg) {
    const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((p.x - seg.x1) * dx + (p.y - seg.y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = seg.x1 + dx * t, cy = seg.y1 + dy * t;
    const ox = p.x - cx, oy = p.y - cy;
    const d = Math.hypot(ox, oy);
    if (d < p.r && d > 0.001) {
      const nx = ox / d, ny = oy / d;
      p.x = cx + nx * p.r;
      p.y = cy + ny * p.r;
    } else if (d <= 0.001) {
      p.y = cy - p.r;
    }
  }

  explode(x, y, radius, power) {
    for (const p of this.particles) {
      if (p.pinned) continue;
      const dx = p.x - x, dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < radius) {
        const f = (1 - d / radius) * power;
        p.px -= (dx / d) * f;
        p.py -= (dy / d) * f - f * 0.4;
      }
    }
    this.impacts.push({ x, y, strength: 1, blast: true });
  }

  bodyCenter(body) {
    let x = 0, y = 0;
    for (const p of body.particles) { x += p.x; y += p.y; }
    return { x: x / body.particles.length, y: y / body.particles.length };
  }
}
