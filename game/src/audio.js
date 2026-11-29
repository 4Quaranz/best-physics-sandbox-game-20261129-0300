// Tiny WebAudio blips: no audio files, everything synthesized.

let ctx = null;
function audioCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function blip(freq = 440, dur = 0.08, type = 'sine', vol = 0.08) {
  const ac = audioCtx();
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + dur);
}

export function thud(strength = 0.5) {
  blip(90 + strength * 60, 0.12, 'triangle', 0.05 + strength * 0.1);
}

export function boom() {
  const ac = audioCtx();
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(160, ac.currentTime);
  o.frequency.exponentialRampToValueAtTime(40, ac.currentTime + 0.35);
  g.gain.setValueAtTime(0.18, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.4);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + 0.4);
}

export function winJingle() {
  [523, 659, 784, 1046].forEach((f, i) => {
    setTimeout(() => blip(f, 0.16, 'sine', 0.1), i * 110);
  });
}
