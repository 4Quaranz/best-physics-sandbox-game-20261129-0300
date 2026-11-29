// Canvas rendering: sky, ground, static segments, bodies, effects.

export function drawWorld(ctx, world, view, fx) {
  const W = world.width, H = world.height, gy = world.groundY;
  ctx.clearRect(0, 0, W, H);

  // Sky gradient + sun + clouds.
  const sky = ctx.createLinearGradient(0, 0, 0, gy);
  sky.addColorStop(0, '#6fbdf0');
  sky.addColorStop(1, '#cfeefb');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, gy);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(W - 130, 84, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (const [cx, cy, s] of [[180, 90, 1], [520, 60, 0.7], [900, 110, 0.9]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 26 * s, cy + 4, 20 * s, 0, Math.PI * 2);
    ctx.arc(cx - 26 * s, cy + 6, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills.
  ctx.fillStyle = '#8fc98a';
  ctx.beginPath();
  ctx.moveTo(0, gy);
  ctx.quadraticCurveTo(W * 0.25, gy - 90, W * 0.5, gy);
  ctx.quadraticCurveTo(W * 0.75, gy - 70, W, gy);
  ctx.closePath(); ctx.fill();

  // Ground.
  ctx.fillStyle = '#7a9e5f';
  ctx.fillRect(0, gy, W, H - gy);
  ctx.fillStyle = '#5d7f47';
  ctx.fillRect(0, gy, W, 8);
  ctx.fillStyle = 'rgba(0,0,0,.12)';
  for (let x = 20; x < W; x += 64) ctx.fillRect(x, gy + 26, 26, 5);

  // Static segments (cliffs, stages, ramps).
  ctx.strokeStyle = '#6b4a26';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (const s of world.segments) {
    if (Math.abs(s.y1 - gy) < 1 && Math.abs(s.y2 - gy) < 1) continue; // ground itself
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
  }
  // Gap warning stripes under the bridge gap.
  ctx.fillStyle = 'rgba(255,93,93,.25)';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';

  // Bodies.
  for (const b of world.bodies) drawBody(ctx, b, world);

  // Blast + impact sparks.
  for (const e of fx) {
    if (e.blast) {
      const g = ctx.createRadialGradient(e.x, e.y, 4, e.x, e.y, e.r);
      g.addColorStop(0, 'rgba(255,240,170,.95)');
      g.addColorStop(0.5, 'rgba(255,140,40,.75)');
      g.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255,220,120,${e.a})`;
      ctx.beginPath(); ctx.arc(e.x, e.y, 3 + e.strength * 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Drag line for the grab tool.
  if (view.grabLine) {
    ctx.strokeStyle = 'rgba(30,30,40,.6)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(view.grabLine.x1, view.grabLine.y1);
    ctx.lineTo(view.grabLine.x2, view.grabLine.y2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBody(ctx, b, world) {
  if (b.kind === 'ball' || b.kind === 'bomb') {
    const p = b.particles[0];
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, b.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.lineWidth = 2; ctx.stroke();
    // Shine + fuse.
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.beginPath(); ctx.arc(p.x - b.radius * 0.3, p.y - b.radius * 0.35, b.radius * 0.28, 0, Math.PI * 2); ctx.fill();
    if (b.kind === 'bomb') {
      ctx.strokeStyle = '#ffb020';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - b.radius);
      ctx.quadraticCurveTo(p.x + 8, p.y - b.radius - 12, p.x + 14, p.y - b.radius - 6);
      ctx.stroke();
      if (b.fuse < 0.6) {
        ctx.fillStyle = '#ffdf3d';
        ctx.beginPath(); ctx.arc(p.x + 14, p.y - b.radius - 6, 4 + Math.random() * 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    return;
  }
  if (b.kind === 'wheel') {
    const p = b.particles[0];
    ctx.fillStyle = b.tire;
    ctx.beginPath(); ctx.arc(p.x, p.y, b.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d7dce6';
    ctx.beginPath(); ctx.arc(p.x, p.y, b.radius * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2b2f38';
    ctx.lineWidth = 3;
    b.spin += Math.hypot(p.x - p.px, p.y - p.py) * 0.06;
    for (let i = 0; i < 3; i++) {
      const a = b.spin + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(a) * b.radius * 0.85, p.y + Math.sin(a) * b.radius * 0.85);
      ctx.stroke();
    }
    return;
  }
  if (b.kind === 'balloon') {
    const p = b.particles[0], basket = b.particles[1];
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x - 12, p.y + 12); ctx.lineTo(basket.x - 6, basket.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x + 12, p.y + 12); ctx.lineTo(basket.x + 6, basket.y); ctx.stroke();
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, b.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.arc(p.x - 6, p.y - 7, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(basket.x - 9, basket.y - 7, 18, 14);
    return;
  }
  if (b.kind === 'box') {
    const [a, c, d, e] = [b.particles[0], b.particles[1], b.particles[2], b.particles[3]];
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.4)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(e.x, e.y); ctx.stroke();
    if (b.target) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const cx = (a.x + d.x) / 2, cy = (a.y + d.y) / 2;
      ctx.fillText('◎', cx, cy);
    }
    return;
  }
  if (b.kind === 'plank') {
    const [a, , c] = b.particles;
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.25)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    return;
  }
  if (b.kind === 'spring' || b.kind === 'rope') {
    const [a, c] = b.kind === 'rope' ? b.endpoints : b.particles;
    if (!a || !c) return;
    if (b.kind === 'rope' && b.sticks[0] && b.sticks[0].broken) return;
    ctx.strokeStyle = b.kind === 'rope' ? '#5b4636' : '#dfe6ef';
    ctx.lineWidth = b.kind === 'rope' ? 3 : 4;
    ctx.beginPath();
    const segs = 8;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = a.x + (c.x - a.x) * t;
      const y = a.y + (c.y - a.y) * t + (i % 2 ? 7 : -7) * (b.kind === 'spring' ? 1 : 0.3);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (b.kind === 'spring') {
      for (const p of b.particles) {
        ctx.fillStyle = '#9aa5b5';
        ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
      }
    }
    return;
  }
  if (b.kind === 'anchor') {
    const p = b.particles[0];
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a5b00';
    ctx.lineWidth = 2; ctx.stroke();
    return;
  }
}
