// Alle Geräusche werden live erzeugt, es gibt keine Klangdateien.
let ctx = null, out, mus, noise, crowd; export const vol = { sfx: 0.8, music: 0.35 };
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A();
  const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination); out = ctx.createGain(); out.connect(comp); mus = ctx.createGain(); mus.connect(comp);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.5; crowd = ctx.createGain(); crowd.gain.value = 0; n.connect(f).connect(crowd).connect(out); n.start(); setVol(); step();
}
export function setVol() { if (!ctx) return; out.gain.value = vol.sfx; mus.gain.value = vol.music * 0.5; }
const T = () => ctx.currentTime;
function tone(f, d, { type = 'sine', to, v = 0.3, at = 0, dest = out } = {}) { if (!ctx || !Number.isFinite(v)) return; const t = T() + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + 0.02); }
function hiss(d, { f = 1200, to, q = 0.8, v = 0.3, type = 'bandpass', at = 0, dest = out } = {}) { if (!ctx || !Number.isFinite(v)) return; const t = T() + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + d + 0.02); }
export const S = {
  kick(p, v = 1) { tone(150 + p * 60, 0.13, { to: 48, v: (0.3 + p * 0.45) * v }); hiss(0.05, { f: 1800 + p * 1500, v: (0.12 + p * 0.25) * v }); if (p > 0.75) hiss(0.25, { f: 900, to: 300, v: 0.12 * v }); },
  bounce(p, v = 1) { tone(210, 0.08, { to: 100, v: 0.18 * p * v }); }, wall(p, v = 1) { tone(130, 0.14, { type: 'triangle', to: 70, v: 0.3 * p * v }); hiss(0.12, { f: 500, v: 0.16 * p * v }); },
  post(v = 1) { for (const f of [620, 1130, 1790]) tone(f, 0.7, { v: 0.16 * v }); }, net(v = 1) { hiss(0.3, { f: 2600, to: 900, v: 0.25 * v }); },
  squeak(v = 1) { tone(900, 0.16, { type: 'square', to: 1900, v: 0.09 * v }); tone(1500, 0.14, { type: 'square', to: 800, v: 0.07 * v, at: 0.14 }); },
  slide(v = 1) { hiss(0.4, { f: 1500, to: 400, v: 0.25 * v }); }, whoosh(v = 1) { hiss(0.22, { f: 500, to: 1900, q: 1.4, v: 0.2 * v }); },
  steal(v = 1) { tone(420, 0.07, { type: 'square', v: 0.09 * v }); tone(640, 0.1, { type: 'square', v: 0.09 * v, at: 0.06 }); }, hit(v = 1) { tone(110, 0.2, { type: 'sawtooth', to: 45, v: 0.3 * v }); hiss(0.12, { f: 700, v: 0.3 * v }); },
  whistle(n = 1) { for (let i = 0; i < n; i++) { const L = i === n - 1 ? 0.55 : 0.18; for (const f of [2350, 2480]) tone(f, L, { type: 'square', v: 0.05, at: i * 0.27 }); } },
  goal() { [262, 330, 392, 523].forEach((f, i) => { tone(f, 0.5, { type: 'sawtooth', v: 0.11, at: i * 0.09 }); tone(f / 2, 0.6, { type: 'square', v: 0.06, at: i * 0.09 }); }); cheer(1); }, sad() { [330, 311, 294, 277].forEach((f, i) => tone(f, i === 3 ? 0.9 : 0.26, { type: 'sawtooth', v: 0.09, at: i * 0.27 })); },
  style(c) { const f = 500 * Math.pow(1.122, Math.min(9, c * 2)); tone(f, 0.1, { type: 'triangle', v: 0.2 }); tone(f * 1.5, 0.16, { type: 'triangle', v: 0.2, at: 0.07 }); },
  abil(a) { const f = { blitz: [300, 1800], magnet: [180, 420], eis: [1800, 2600], riese: [160, 60], mauer: [90, 60], tausch: [700, 1400], feuer: [140, 500], geist: [900, 300] }[a] || [400, 800]; tone(f[0], 0.4, { type: 'sawtooth', to: f[1], v: 0.14 }); hiss(0.35, { f: f[1], v: 0.14 }); },
  pop() { tone(170, 0.25, { to: 50, v: 0.28 }); hiss(0.5, { f: 2400, to: 500, v: 0.16, at: 0.03 }); },
  tick() { tone(1100, 0.05, { type: 'square', v: 0.07 }); }, beep(hi) { tone(hi ? 880 : 440, hi ? 0.45 : 0.14, { type: 'square', v: 0.1 }); }, ui() { tone(520, 0.05, { type: 'triangle', v: 0.13 }); }, ok() { tone(520, 0.06, { type: 'triangle', v: 0.16 }); tone(780, 0.09, { type: 'triangle', v: 0.16, at: 0.05 }); },
  boom() { tone(90, 0.9, { type: 'sawtooth', to: 28, v: 0.5 }); hiss(1, { f: 900, to: 90, type: 'lowpass', v: 0.8 }); }, call() { tone(620, 0.09, { type: 'square', v: 0.09 }); tone(820, 0.13, { type: 'square', v: 0.09, at: 0.1 }); }, box() { [523, 659, 784].forEach((f, i) => tone(f, 0.12, { type: 'square', v: 0.07, at: i * 0.05 })); },
};
export function cheer(k) { if (!ctx) return; const g = crowd.gain, t = T(); g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.1 + k * 0.3, t + 0.15); g.exponentialRampToValueAtTime(0.03, t + 2 + k * 2); }
export function ambience(on) { if (ctx) crowd.gain.setTargetAtTime(on ? 0.03 : 0, T(), 0.6); }
// Kleines Schleifchen aus Bass, Schlagzeug und Orgel
let n16 = 0, next = 0; const BASS = [45, 0, 0, 45, 0, 0, 48, 0, 50, 0, 0, 50, 0, 52, 50, 48, 41, 0, 0, 41, 0, 0, 45, 0, 43, 0, 0, 43, 0, 47, 43, 40], CH = [[57, 60, 64], [57, 62, 65], [53, 57, 60], [55, 59, 62]], hz = m => 440 * Math.pow(2, (m - 69) / 12);
function step() { if (!ctx) return; if (!next || next < T() - 0.5) next = T() + 0.05; while (next < T() + 0.25) { const at = next - T(), i = n16 % 32; if (vol.music > 0) { if (BASS[i]) tone(hz(BASS[i]), 0.2, { type: 'triangle', v: 0.5, at, dest: mus }); if (i % 8 === 0) tone(120, 0.16, { to: 42, v: 0.7, at, dest: mus }); if (i % 8 === 4) hiss(0.12, { f: 1900, v: 0.3, at, dest: mus }); if (i % 2 === 0) hiss(0.03, { f: 8000, type: 'highpass', v: i % 4 === 2 ? 0.2 : 0.09, at, dest: mus }); if (i % 8 === 3 || i % 8 === 6) for (const m of CH[i >> 3]) tone(hz(m), 0.09, { type: 'square', v: 0.06, at, dest: mus }); } next += (n16 % 2 ? 0.135 : 0.155); n16++; } setTimeout(step, 90); }
