// Spielfiguren: ein Netz, 13 Knochen, prozedurale Bewegung. Lange Gliedmaßen, weite Trikots, große Schuhe.
import { THREE, Geo, prim, inkMat, outlineMat, INK } from './gfx.js';
import { TEAMS, ST, B, FIG } from './config.js';

const HY = 1.02;
const BONES = [ // Name, Eltern, Position (Figur schaut nach +z)
  ['hips', -1, [0, HY, 0]], ['spine', 0, [0, 1.14, 0]], ['head', 1, [0, 1.63, 0]],
  ['aL1', 1, [0.235, 1.53, 0]], ['aL2', 3, [0.3, 1.24, 0]], ['aR1', 1, [-0.235, 1.53, 0]], ['aR2', 5, [-0.3, 1.24, 0]],
  ['lL1', 0, [0.115, 0.97, 0]], ['lL2', 7, [0.13, 0.54, 0]], ['fL', 8, [0.135, 0.11, 0]],
  ['lR1', 0, [-0.115, 0.97, 0]], ['lR2', 10, [-0.13, 0.54, 0]], ['fR', 11, [-0.135, 0.11, 0]],
];
const N = BONES.length;
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const HB = { bone: 2 };

// ---------- Charaktere ----------
function face(g, skin, o = {}) { // Kopf mit Kiefer, Nase, Ohren, wachem Blick
  const w = o.w || 1, y = 1.8;
  g.add(prim.ball(0.15, 18, 13), skin, [0, y + 0.03, -0.005], { bone: 2, s: [0.94 * w, 1.05, 1.02] });
  g.add(prim.pill(0.2 * w, 0.17, 0.2, 0.07, 5), skin, [0, y - 0.075, 0.025], HB);
  g.add(prim.pill(0.045, 0.085, 0.07, 0.02, 3), skin, [0, y - 0.02, 0.15], { bone: 2, r: [0.25, 0, 0] });
  for (const s of [-1, 1]) {
    g.add(prim.ball(0.036, 8, 6), skin, [s * 0.142 * w, y - 0.01, 0.0], { bone: 2, s: [0.55, 1.15, 0.9] });
    if (!o.shades) {
      g.add(prim.ball(0.04, 10, 8), '#fffaf0', [s * 0.058, y + 0.025, 0.122], { bone: 2, s: [1.05, 0.72, 0.45], r: [0, s * 0.25, s * 0.12], em: 0.35 });
      g.add(prim.ball(0.019, 8, 6), o.eye || INK, [s * 0.054, y + 0.022, 0.139], { bone: 2, s: [1, 1.1, 0.45] });
    }
    g.add(prim.pill(0.082, 0.021, 0.03, 0.01, 2), o.brow || INK, [s * 0.06, y + 0.068, 0.133], { bone: 2, r: [0, s * 0.25, s * 0.24] });
  }
  if (o.mouth !== 0) g.add(prim.pill(0.075, 0.014, 0.02, 0.006, 2), '#4a1f2c', [0.008, y - 0.1, 0.122], { bone: 2, r: [0, 0, 0.1] });
  if (o.shades) { for (const s of [-1, 1]) g.add(prim.pill(0.105, 0.062, 0.03, 0.014, 3), INK, [s * 0.06, y + 0.02, 0.143], { bone: 2, r: [0, s * 0.22, s * 0.05] }); g.add(prim.box(0.05, 0.014, 0.02), INK, [0, y + 0.032, 0.153], HB); for (const s of [-1, 1]) { g.add(prim.box(0.015, 0.02, 0.15), INK, [s * 0.138 * w, y + 0.03, 0.07], HB); g.add(prim.pill(0.05, 0.012, 0.01, 0.004, 2), o.shades, [s * 0.05, y + 0.032, 0.161], { bone: 2, r: [0, s * 0.22, 0.4], em: 0.7 }); } }
}
const band = (g, c, y = 1.875, r = 0.15) => g.add(prim.lathe([[r, y - 0.022], [r + 0.008, y], [r - 0.003, y + 0.022]], 18, false), c, [0, 0, 0], { bone: 2, s: [0.97, 1, 1.04] });
const tuft = (g, c, x, y, z, r, s = [1, 1, 1], rot) => g.add(prim.ball(r, 10, 8), c, [x, y, z], { bone: 2, s, r: rot });

export const CHARS = {
  mika: { skin: '#e3a57e', h: 1.03, w: 0.95, m: 1, shoe: '#19b5a5', sock: '#fbf0dc', shorts: '#23314f', head(g, k) { face(g, k.skin, { brow: '#2b2540' }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; tuft(g, '#2b2540', Math.cos(a) * 0.1, 1.9, Math.sin(a) * 0.1 - 0.02, 0.062, [1, 0.8, 1]); } tuft(g, '#2b2540', 0, 1.93, -0.02, 0.115, [1, 0.55, 1]); tuft(g, '#19b5a5', 0, 2.0, -0.075, 0.075); tuft(g, '#19b5a5', 0.02, 2.06, -0.1, 0.045); band(g, '#ff7a3c'); } },
  zora: { skin: '#7d4a35', h: 0.98, w: 0.9, m: 0.92, shoe: '#ffc23c', sock: '#c8427a', shorts: '#4a2b62', head(g, k) { face(g, k.skin, { brow: '#1f1830', w: 0.95 }); tuft(g, '#2a1d3a', 0, 1.9, -0.02, 0.15, [1, 0.62, 1.05]); for (const s of [-1, 1]) { for (const [x, y, z, r] of [[0.19, 1.97, -0.02, 0.1], [0.25, 2.03, -0.03, 0.075], [0.2, 2.06, 0.02, 0.07], [0.26, 1.95, 0.02, 0.06]]) tuft(g, '#2a1d3a', s * x, y, z, r); g.add(prim.torus(0.028, 0.013, 10, 5), '#ffc23c', [s * 0.135, 1.93, -0.01], { bone: 2, r: [0, 1.2, 0] }); g.add(prim.torus(0.034, 0.007, 12, 5), '#ffc23c', [s * 0.15, 1.73, 0.0], { bone: 2, r: [0, 1.3, 0] }); } } },
  bruno: { skin: '#c98a62', h: 1.06, w: 1.22, m: 1.25, shoe: '#d93a3f', sock: '#2b2540', shorts: '#5a4632', head(g, k) { face(g, k.skin, { brow: '#3a2018', w: 1.08, mouth: 0 }); g.add(prim.pill(0.23, 0.15, 0.17, 0.06, 5), '#4a2a1e', [0, 1.7, 0.055], HB); g.add(prim.pill(0.15, 0.12, 0.12, 0.05, 4), '#4a2a1e', [0, 1.62, 0.085], HB); g.add(prim.pill(0.13, 0.028, 0.03, 0.012, 3), '#4a2a1e', [0, 1.745, 0.148], HB); g.add(prim.pill(0.07, 0.014, 0.02, 0.006, 2), '#8a3a3a', [0, 1.715, 0.147], HB); band(g, '#e9e2cf', 1.88, 0.156); } },
  yuki: { skin: '#f0c4a0', h: 0.96, w: 0.86, m: 0.88, shoe: '#e94f8a', sock: '#22304f', shorts: '#2b2540', head(g, k) { face(g, k.skin, { brow: '#1c1a2e', w: 0.93, mouth: 0 }); g.add(prim.pill(0.2, 0.12, 0.16, 0.05, 4), '#22263f', [0, 1.725, 0.05], HB); tuft(g, '#1c1a2e', 0, 1.885, -0.025, 0.155, [1, 0.72, 1.05]); for (const s of [-1, 1]) g.add(prim.pill(0.05, 0.2, 0.05, 0.022, 3), '#1c1a2e', [s * 0.125, 1.83, 0.07], { bone: 2, r: [0.1, 0, s * 0.1] }); g.add(prim.pill(0.17, 0.05, 0.05, 0.022, 3), '#1c1a2e', [0.02, 1.9, 0.125], { bone: 2, r: [0.2, 0, -0.12] }); tuft(g, '#e94f8a', 0, 1.93, -0.17, 0.042); for (let i = 0; i < 6; i++) tuft(g, i > 3 ? '#e94f8a' : '#1c1a2e', Math.sin(i) * 0.012, 1.91 - i * 0.085, -0.2 - Math.sin(i * 0.6) * 0.06, 0.062 - i * 0.006, [0.9, 1.2, 0.9]); } },
  kofi: { skin: '#5a3426', h: 1.1, w: 0.95, m: 1.02, shoe: '#f4efe2', sock: '#ffc23c', shorts: '#1f4a4f', head(g, k) { face(g, k.skin, { brow: '#1a1420', shades: '#ff8a3c' }); g.add(prim.pill(0.27, 0.25, 0.26, 0.05, 4), '#1e1826', [0, 1.995, -0.012], HB); g.add(prim.pill(0.272, 0.022, 0.262, 0.01, 2), '#ff8a3c', [0, 2.06, -0.012], HB); g.add(prim.pill(0.075, 0.05, 0.05, 0.02, 3), '#1e1826', [0, 1.665, 0.11], HB); } },
  fuchs: { skin: '#d9692e', h: 1.0, w: 0.95, m: 0.95, shoe: '#2f6fde', sock: '#fbf0dc', shorts: '#3a2b3f', tail: '#d9692e', head(g) {
    g.add(prim.ball(0.165, 16, 12), '#d9692e', [0, 1.82, 0], { bone: 2, s: [1.05, 0.98, 1] }); g.add(prim.lathe([[0.1, 0], [0.07, 0.1], [0.032, 0.17], [0, 0.18]], 12, false), '#fbf0dc', [0, 1.765, 0.1], { bone: 2, r: [Math.PI / 2 + 0.12, 0, 0], s: [1, 1, 0.75] }); tuft(g, INK, 0, 1.765, 0.285, 0.026); for (const s of [-1, 1]) { tuft(g, '#fbf0dc', s * 0.09, 1.755, 0.07, 0.085, [1, 0.8, 0.9]); g.add(prim.lathe([[0.075, 0], [0.05, 0.1], [0, 0.23]], 8, false), '#d9692e', [s * 0.1, 1.92, -0.01], { bone: 2, r: [-0.1, 0, -s * 0.22], s: [1, 1, 0.55] }); g.add(prim.lathe([[0.042, 0], [0.026, 0.08], [0, 0.15]], 7, false), '#2b1d2e', [s * 0.103, 1.945, 0.018], { bone: 2, r: [-0.02, 0, -s * 0.22], s: [1, 1, 0.5] }); g.add(prim.ball(0.037, 10, 8), '#ffe9a8', [s * 0.068, 1.845, 0.132], { bone: 2, s: [1.1, 0.7, 0.45], r: [0, s * 0.3, s * 0.3], em: 0.5 }); tuft(g, INK, s * 0.062, 1.843, 0.15, 0.016, [0.8, 1.2, 0.5]); g.add(prim.pill(0.08, 0.02, 0.03, 0.009, 2), '#7a2f1a', [s * 0.07, 1.885, 0.14], { bone: 2, r: [0, s * 0.3, s * 0.36] }); } } },
  gecko: { skin: '#58a65c', h: 1.02, w: 0.9, m: 0.9, shoe: '#ff7a3c', sock: '#fbf0dc', shorts: '#5a2b52', tail: '#58a65c', head(g) {
    g.add(prim.ball(0.165, 16, 12), '#58a65c', [0, 1.81, 0], { bone: 2, s: [1.08, 0.88, 1.02] }); g.add(prim.pill(0.25, 0.12, 0.27, 0.055, 5), '#58a65c', [0, 1.77, 0.11], HB); g.add(prim.pill(0.24, 0.05, 0.255, 0.022, 4), '#cfe08a', [0, 1.715, 0.105], HB); g.add(prim.pill(0.252, 0.01, 0.262, 0.004, 2), '#22402c', [0, 1.742, 0.112], HB); for (const s of [-1, 1]) { tuft(g, '#58a65c', s * 0.115, 1.89, 0.055, 0.068); g.add(prim.ball(0.052, 12, 9), '#ffd34d', [s * 0.13, 1.9, 0.08], { bone: 2, em: 0.45 }); g.add(prim.ball(0.03, 8, 6), INK, [s * 0.142, 1.902, 0.118], { bone: 2, s: [0.35, 1.25, 0.5] }); g.add(prim.pill(0.1, 0.03, 0.09, 0.013, 3), '#3d7f47', [s * 0.13, 1.945, 0.075], { bone: 2, r: [0.12, 0, s * 0.3] }); } for (let i = 0; i < 6; i++) g.add(prim.lathe([[0.03, 0], [0, 0.1 - i * 0.008]], 5), '#ff7a3c', [0, 1.95 - i * 0.052, -0.04 - Math.sin(i * 0.55) * 0.12], { bone: 2, r: [-0.3 - i * 0.3, 0, 0], s: [0.5, 1, 1.2] }); } },
  rosa: { skin: '#eeb48f', h: 0.99, w: 1.0, m: 1.02, shoe: '#7a4fd0', sock: '#fbf0dc', shorts: '#2f5a3c', head(g, k) { face(g, k.skin, { brow: '#a83a24' }); for (let i = 0; i < 26; i++) { const a = i * 2.4, e = 0.1 + (i % 9) * 0.1; if (Math.sin(a) > 0.72 && e < 0.75) continue; tuft(g, i % 3 ? '#d14a2c' : '#e2603a', Math.cos(a) * 0.17 * Math.cos(e), 1.77 + Math.sin(e) * 0.2, Math.sin(a) * 0.15 * Math.cos(e) - 0.035, 0.062); } g.add(prim.lathe([[0.158, 1.895], [0.15, 1.96], [0.09, 2.01], [0, 2.025]], 16, false), '#25304f', [0, 0, 0], { bone: 2, s: [1, 1, 1.05] }); g.add(prim.pill(0.2, 0.02, 0.14, 0.009, 3), '#25304f', [0, 1.905, -0.2], { bone: 2, r: [-0.12, 0, 0] }); for (const s of [-1, 1]) for (const d of [0, 0.02]) tuft(g, '#c9774f', s * (0.075 + d), 1.77 + d * 0.6, 0.139 - d * 0.6, 0.006); } },
  wuerfel: { skin: '#f3e6c8', h: 1.0, w: 1.0, m: 1, shoe: '#d92f3a', sock: '#2b2540', shorts: '#2b2540', head(g) {
    g.add(prim.pill(0.36, 0.36, 0.36, 0.05), '#fff3dc', [0, 1.83, 0], HB); const d = (x, y, z, r) => g.add(prim.cyl(0.036, 0.036, 0.01, 9), '#c9242f', [x, y, z], { bone: 2, r });
    for (const [a, b] of [[-0.09, -0.09], [0.09, 0.09], [0, 0], [0.09, -0.09], [-0.09, 0.09]]) d(a, 2.007, b, [0, 0, 0]); for (const [a, b] of [[-0.09, -0.09], [0.09, 0.09]]) d(0.175, 1.83 + a, b, [0, 0, -Math.PI / 2]); for (const [a, b] of [[0, 0], [0.095, 0.095], [-0.095, -0.095]]) { d(-0.175, 1.83 + a, b, [0, 0, Math.PI / 2]); d(b, 1.83 + a, -0.175, [-Math.PI / 2, 0, 0]); }
    for (const s of [-1, 1]) { g.add(prim.ball(0.05, 12, 8), '#fffaf0', [s * 0.08, 1.86, 0.17], { bone: 2, s: [1, 0.75, 0.4], em: 0.4 }); tuft(g, INK, s * 0.075, 1.857, 0.19, 0.022, [1, 1.1, 0.4]); g.add(prim.pill(0.11, 0.03, 0.03, 0.013, 2), INK, [s * 0.082, 1.915, 0.183], { bone: 2, r: [0, 0, s * 0.35] }); } g.add(prim.pill(0.13, 0.022, 0.02, 0.009, 2), INK, [0.02, 1.735, 0.18], { bone: 2, r: [0, 0, 0.16] }); } },
};

// Eckige Rückennummern aus schmalen Balken
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd' };
function number(g, num, cy, H, rx, rz, c, sgnz, w) {
  const D = String(num).split(''), W = H * 0.5, t = H * 0.2, gap = H * 0.17, tot = D.length * W + (D.length - 1) * gap;
  D.forEach((d, k) => { const x0 = -tot / 2 + W / 2 + k * (W + gap); const bar = (x, y, bw, bh) => { const X = (x0 + x) * sgnz, a = Math.asin(Math.max(-0.95, Math.min(0.95, X / rx))); g.add(prim.box(bw, bh, 0.012), c, [Math.sin(a) * (rx + 0.005), cy + y, sgnz * Math.cos(a) * (rz + 0.005)], { r: [0, sgnz > 0 ? a : Math.PI - a, 0], weight: w, flat: true }); };
    const h2 = H / 2 - t / 2, q = W / 2 - t / 2, v = H / 2 + t * 0.4, S = { a: [0, h2, W, t], d: [0, -h2, W, t], g: [0, 0, W, t], f: [-q, H / 4, t, v], b: [q, H / 4, t, v], e: [-q, -H / 4, t, v], c: [q, -H / 4, t, v] }; for (const s of SEG[d]) { const [bx, by, bw, bh] = S[s]; if (bw > t * 1.5) for (let e = -1; e <= 1; e++) bar(bx + e * bw / 3, by, bw / 3 + 0.004, bh); else bar(bx, by, bw, bh); } });
}

const cache = new Map();
function figureGeo(team, id, kb, num) {
  const key = team + id + kb + num; if (cache.has(key)) return cache.get(key);
  const k = CHARS[id] || CHARS.mika, g = new Geo(), T = TEAMS[team], shirt = kb ? '#d8b23a' : T.color, dark = kb ? '#8a6420' : T.dark, trim = '#f6ead2', W = k.w, m = k.m, skin = k.skin;
  const tw = (x, y) => [0, 1, ss(0.96, 1.2, y)], th = (x, y) => [1, 2, ss(1.58, 1.66, y)];
  // Hose: weiter Bund, zwei lange weite Beine
  g.add(prim.lathe([[0.02, 0.84], [0.15, 0.86], [0.172, 0.96], [0.165, 1.07]], 18, false), k.shorts, [0, 0, 0], { s: [1.12 * W, 1, 0.82 * W], weight: tw });
  // Trikot: weit geschnitten, unten ausgestellt, dunkler Saum und Seitenstreifen
  const jw = 1.16 * W, jd = 0.76 * W;
  g.add(prim.lathe([[0.198, 0.9], [0.2, 0.925]], 22, false), trim, [0, 0, 0], { s: [jw, 1, jd], weight: tw });
  g.add(prim.lathe([[0.2, 0.925], [0.188, 1.05], [0.183, 1.2], [0.2, 1.36], [0.205, 1.44]], 22, false), shirt, [0, 0, 0], { s: [jw, 1, jd], weight: tw, col: (x) => Math.abs(x) > 0.172 ? dark : shirt });
  g.add(prim.lathe([[0.205, 1.44], [0.17, 1.535], [0.1, 1.575]], 22, false), shirt, [0, 0, 0], { s: [jw, 1, jd], weight: tw });
  g.add(prim.lathe([[0.1, 1.575], [0.078, 1.59], [0.07, 1.585]], 18, false), trim, [0, 0, 0], { s: [1.1, 1, 0.9], weight: tw });
  g.add(prim.lathe([[0.066, 1.54], [0.06, 1.62], [0.064, 1.74]], 12, false), skin, [0, 0, -0.005], { weight: th, s: [W, 1, W] });
  number(g, num, 1.27, 0.23, 0.196 * jw, 0.196 * jd, trim, -1, tw); number(g, num, 1.36, 0.12, 0.202 * jw, 0.202 * jd, trim, 1, tw);
  if (k.tail) for (let i = 0; i < 9; i++) g.add(prim.ball((id === 'fuchs' ? 0.05 + Math.sin(i / 8 * 3) * 0.06 : 0.07 - i * 0.006), 9, 7), i > 6 && id === 'fuchs' ? '#fbf0dc' : k.tail, [0, 0.98 - Math.sin(i * 0.36) * 0.12 + Math.max(0, i - 5) * 0.05, -0.15 - i * 0.062], { bone: 0 });
  for (const s of [1, -1]) {
    const a1 = s > 0 ? 3 : 5, l1 = s > 0 ? 7 : 10;
    // Röhre entlang x(y), Gewicht zwischen zwei Knochen
    const tube = (pts, c, xf, a, b, lo, hi, seg = 13, sz = 1) => { const P = prim.lathe(pts, seg, false); for (let q = 0; q < P.p.length; q += 3) { P.p[q + 2] *= sz; P.p[q] += xf(P.p[q + 1]); } g.add(P, c, [0, 0, 0], { weight: (X, Y) => [a, b, 1 - ss(lo, hi, Y)] }); };
    const ax = y => s * (0.225 * W + (1.53 - y) * 0.2), lx = y => s * (0.112 * W + (0.97 - y) * 0.028), arm = (p, c) => tube(p, c, ax, a1, a1 + 1, 1.18, 1.3), leg = (p, c, seg, z) => tube(p, c, lx, l1, l1 + 1, 0.47, 0.61, seg, z);
    g.add(prim.ball(0.078 * m, 12, 9), skin, [s * 0.222 * W, 1.52, 0], { bone: a1, s: [1, 1, 0.95] });
    arm([[0.066 * m, 1.5], [0.062 * m, 1.42], [0.05 * m, 1.27], [0.046 * m, 1.23]], skin); arm([[0.046 * m, 1.24], [0.054 * m, 1.16], [0.036 * m, 0.99]], skin); arm([[0.043 * m, 1.05], [0.045 * m, 1.02], [0.042 * m, 0.99]], s > 0 ? k.shoe : trim);
    const hx = ax(0.93), hc = kb ? '#ff7a3c' : skin, hs = kb ? 1.45 : 1.12;
    g.add(prim.pill(0.05 * hs, 0.095 * hs, 0.085 * hs, 0.022, 4), hc, [hx, 0.93, 0.005], { bone: a1 + 1 }); g.add(prim.pill(0.042 * hs, 0.075 * hs, 0.076 * hs, 0.018, 4), hc, [hx - s * 0.008, 0.86, 0.018], { bone: a1 + 1, r: [-0.3, 0, 0] }); g.add(prim.pill(0.026 * hs, 0.065 * hs, 0.028 * hs, 0.012, 3), hc, [hx - s * 0.02, 0.92, 0.052 * hs], { bone: a1 + 1, r: [-0.7, 0, 0] });
    leg([[0.115 * W, 0.98], [0.132 * W, 0.86], [0.142 * W, 0.66]], k.shorts, 15); leg([[0.142 * W, 0.66], [0.144 * W, 0.625]], s > 0 ? trim : shirt, 15); leg([[0.144 * W, 0.625], [0.146 * W, 0.6], [0.09, 0.615]], k.shorts, 15);
    leg([[0.078 * m, 0.7], [0.07 * m, 0.6], [0.062 * m, 0.53], [0.062 * m, 0.48], [0.074 * m, 0.38], [0.062 * m, 0.26]], skin); leg([[0.07 * m, 0.31], [0.073 * m, 0.29]], shirt); leg([[0.071 * m, 0.295], [0.064 * m, 0.22], [0.05 * m, 0.11]], k.sock);
    // Turnschuhe
    const fx = lx(0.08), f = { bone: l1 + 2 };
    g.add(prim.pill(0.128, 0.05, 0.36, 0.022, 4), '#fbf3e2', [fx, 0.026, 0.065], f); for (let e = 0; e < 5; e++) g.add(prim.box(0.09, 0.012, 0.035), k.shoe, [fx, 0.002, -0.07 + e * 0.066], { bone: l1 + 2, flat: true }); g.add(prim.pill(0.118, 0.095, 0.25, 0.043, 5), k.shoe, [fx, 0.078, 0.02], f); g.add(prim.pill(0.116, 0.07, 0.15, 0.033, 5), k.shoe, [fx, 0.064, 0.155], f); g.add(prim.pill(0.1, 0.09, 0.115, 0.04, 4), k.shoe, [fx, 0.13, -0.035], f); g.add(prim.pill(0.05, 0.05, 0.12, 0.02, 3), '#fbf3e2', [fx, 0.112, 0.07], { bone: l1 + 2, r: [0.45, 0, 0] }); g.add(prim.pill(0.121, 0.024, 0.09, 0.01, 2), dark, [fx, 0.082, 0.0], { bone: l1 + 2, r: [0.4, 0, 0] });
  }
  k.head(g, k); const r = g.build(true); r.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6); cache.set(key, r); return r;
}

export class Figure {
  constructor(team, head, kb, num = 7) {
    this.key = team + head + kb + num; this.k = CHARS[head] || CHARS.mika; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    this.bones = BONES.map(() => new THREE.Bone()); BONES.forEach(([, p, at], i) => { const b = this.bones[i]; if (p < 0) b.position.set(...at); else { b.position.set(at[0] - BONES[p][2][0], at[1] - BONES[p][2][1], at[2] - BONES[p][2][2]); this.bones[p].add(b); } });
    const geo = figureGeo(team, head, kb, num); this.mat = inkMat(); this.mat.uniforms.uGloss.value = 1; this.ghost = this.mat.uniforms.uGhost; this.mesh = new THREE.SkinnedMesh(geo, this.mat);
    this.body.add(this.bones[0]); this.body.updateMatrixWorld(true); const sk = new THREE.Skeleton(this.bones); this.mesh.bind(sk, new THREE.Matrix4()); this.mesh.castShadow = true; this.mesh.receiveShadow = false;
    this.line = new THREE.SkinnedMesh(geo, outlineMat(1.7, this.ghost)); this.line.bind(sk, new THREE.Matrix4());
    this.mesh.frustumCulled = this.line.frustumCulled = false; this.root.add(this.mesh, this.line);
    this.r = new Float32Array(N * 3); this.tg = new Float32Array(N * 3); this.ph = Math.random() * 6; this.lean = [0, 0, 0]; this.sc = 1; this.idle = Math.random() * 9; this.oy = 0;
  }
  dispose() { this.mat.dispose(); this.line.material.dispose(); this.mesh.skeleton.dispose(); }
  // v: Spieler-Ansicht, dt: Bildzeit, fp: eigene Figur in Egoperspektive
  update(v, dt, fp) {
    const t = this.tg, S = (b, x, y = 0, z = 0) => { t[b * 3] = x; t[b * 3 + 1] = y; t[b * 3 + 2] = z; }; t.fill(0); this.idle += dt;
    const sp = Math.hypot(v.vx, v.vz), mv = Math.min(1, sp / 5.5), rel = sp > 0.4 ? Math.atan2(v.vz, v.vx) - v.yaw : 0, fw = Math.cos(rel), sd = Math.sin(rel), back = fw < -0.3 ? -1 : 1;
    this.ph += dt * (2 + sp * 1.32) * back * (sp > 0.4 ? 1 : 0); const s = Math.sin(this.ph), c = Math.cos(this.ph), A = mv * (0.7 + Math.min(0.42, sp * 0.034)), id = 1 - mv;
    let rate = 20, y = Math.abs(c) * 0.09 * mv - 0.05 * id, lx = 0.13 * mv + Math.max(0, sp - 7) * 0.045, lz = 0, ry = 0, hipY = 0;
    if (sp > 0.4 && Math.abs(sd) > 0.4) hipY = -Math.sign(sd) * back * Math.min(0.9, Math.abs(sd)) * 0.8;
    const br = Math.sin(this.idle * 2.2) * 0.025, sw = Math.sin(this.idle * 1.1) * 0.05 * id;
    S(0, 0, hipY + sw, sw * 0.5); S(1, lx * 1.2 + 0.1 * id + br, -hipY * 0.9 + s * 0.2 * mv, sd * -0.1 * mv - sw); S(2, -lx * 0.9 - 0.08 * id - br, sw * 2);
    S(7, -s * A - 0.24 * id, 0, 0.06 + 0.1 * id); S(8, Math.max(0, c * 1.5 + 0.4) * mv + 0.42 * id); S(10, s * A - 0.24 * id, 0, -0.06 - 0.1 * id); S(11, Math.max(0, -c * 1.5 + 0.4) * mv + 0.42 * id);
    S(3, s * A * 0.95 + 0.12 * id, 0, 0.12 + 0.12 * id); S(4, -0.55 * id - 1.45 * mv); S(5, -s * A * 0.95 + 0.12 * id, 0, -0.12 - 0.12 * id); S(6, -0.55 * id - 1.45 * mv); S(9, -0.18 * id); S(12, -0.18 * id);
    const stance = v.btn & B.STANCE && v.st === 0, T = v.t;
    if (stance || (v.gk && v.st === 0 && sp < 5 && !v.hold)) { y -= 0.2; t[3] += 0.34; S(2, -0.32); t[21] -= 0.6; t[30] -= 0.6; t[24] += 0.95; t[33] += 0.95; t[23] += 0.26; t[32] -= 0.26; S(3, -0.35, 0, 0.85); S(5, -0.35, 0, -0.85); S(4, -0.7); S(6, -0.7); }
    if (v.hold) { S(3, -1.05, -0.35, 0.05); S(4, -0.75); S(5, -1.05, 0.35, -0.05); S(6, -0.75); }
    if (v.chg > 0.05 && v.ball >= 0) { S(10, 0.55 + v.chg * 0.6); S(11, 0.8 + v.chg * 0.6); S(3, -0.9, 0, 0.8); t[4] = -0.4 * v.chg; }
    if (v.st === ST.KICK) {
      rate = 42; const k = T < 0.06 ? -1 : 1, vol = v.lob >= 10 ? v.lob - 10 : 0;
      if (vol === 1) { S(1, T < 0.12 ? 0.75 : 0.2); S(2, T < 0.12 ? 0.6 : -0.2); y += 0.3 * Math.sin(Math.min(1, T / 0.27) * 3.14); S(3, 0.7, 0, 0.7); S(5, 0.7, 0, -0.7); }
      else if (vol === 2) { lx = -Math.min(1, T / 0.2) * 2.3; S(10, -1.9); S(11, 0.1); S(7, -0.5); S(8, 1.2); S(3, 0.4, 0, 1.4); S(5, 0.4, 0, -1.4); }
      else if (v.kk === 4) { S(10, 0.9); S(11, 1.7); S(7, 0.2); S(8, 1.2); S(1, 0.35); }
      else { S(10, k > 0 ? -1.6 : 1, 0, vol === 3 ? -0.8 : -0.1); S(11, k > 0 ? 0.08 : 1.5); S(12, 0.6); S(7, 0.18); S(8, 0.4); S(1, k > 0 ? -0.28 : 0.2, k > 0 ? 0.6 : -0.5, vol === 3 ? 0.45 : 0.08); S(3, -1.2, 0, 1); S(4, -0.4); S(5, 1, 0, -0.7); S(6, -0.4); }
    } else if (v.st === ST.TACKLE) { rate = 36; y -= 0.3; S(1, 0.4); S(10, -1.3); S(11, 0.15); S(7, 0.7); S(8, 1.1); S(3, -0.7, 0, 1); S(5, 0.7, 0, -1); }
    else if (v.st === ST.SLIDE) { rate = 32; const up = T > 0.72 ? (T - 0.72) / 0.2 : 0; lx = -1.15 * (1 - up); y -= 0.6 * (1 - up); S(10, -0.35); S(11, 0.05); S(7, -0.75); S(8, 1.6); S(3, 1, 0, 1.1); S(4, -0.2); S(5, 0.4, 0, -1.3); S(2, 0.6); }
    else if (v.st === ST.DIVE) {
      rate = 34; const up = T > 0.72 ? Math.min(1, (T - 0.72) / 0.22) : 0, k = Math.min(1, T / 0.12) * (1 - up), a = Math.atan2(v.dz, v.dx) - v.yaw;
      lx = Math.cos(a) * 1.35 * k; lz = Math.sin(a) * 1.35 * k; S(3, -2.8, 0, 0.15); S(4, -0.15); S(5, -2.8, 0, -0.15); S(6, -0.15); S(7, 0.3); S(8, 0.6); S(10, 0.1); S(11, 1);
    } else if (v.st === ST.SKILL) {
      rate = 32; const a = Math.atan2(v.dz, v.dx) - v.yaw, sdx = Math.sin(a), f = Math.cos(a);
      if (f < -0.35) ry = Math.min(1, T / 0.36) * 6.283; else if (Math.abs(sdx) > 0.5) { lz = sdx * 0.42 * Math.sin(Math.min(1, T / 0.38) * 3.14); S(10, -0.9, 0, T < 0.18 ? -0.8 : 0.5); S(7, -0.5, 0, T < 0.18 ? 0.5 : 0.8); } else { S(10, -1.1); S(11, 0.4); }
      y -= 0.14; S(3, -0.4, 0, 1.1); S(5, -0.4, 0, -1.1);
    } else if (v.st === ST.STUN) { const w = Math.sin(T * 22) * 0.3; lz = w * 0.6; lx = -0.2; S(2, 0.3, 0, w); S(3, 0.5, 0, 1.3 + w); S(5, 0.5, 0, -1.3 + w); }
    else if (v.st === ST.DOWN) {
      rate = 30; const up = v.dur > 0 && T > v.dur - 0.3 ? (T - v.dur + 0.3) / 0.3 : 0, k = Math.min(1, T / 0.25) * (1 - up), a = Math.atan2(v.dz, v.dx) - v.yaw;
      lx = Math.cos(a) * 1.5 * k; lz = Math.sin(a) * 1.5 * k; if (T < 0.45 && v.dur > 1.2) lx += T * 9; y -= 0.06; S(3, -2.2, 0, 1.2); S(5, -1.4, 0, -1.4); S(7, -0.5, 0, 0.4); S(8, 0.9); S(10, 0.4, 0, -0.4); S(11, 0.4); S(2, 0.35 * Math.sin(T * 14));
    } else if (v.st === ST.SHOVE) { rate = 38; S(1, 0.55, 0.5); S(3, -1.6, 0, 0.1); S(4, T < 0.14 ? -0.3 : -1.2); S(5, -1.4, 0, -0.1); S(6, T < 0.14 ? -0.3 : -1.2); } else if (v.st === ST.DASH) lx = 0.4;
    if (v.em && v.st === 0) {
      const e = this.idle * 9;
      if (v.em === 1) { y += Math.abs(Math.sin(e * 0.5)) * 0.16; hipY = Math.sin(e * 0.5) * 0.5; S(0, 0, hipY); S(3, -2.6 + Math.sin(e) * 0.5, 0, 0.5); S(5, -2.6 - Math.sin(e) * 0.5, 0, -0.5); S(1, 0, -hipY, Math.sin(e * 0.5) * 0.25); S(7, -0.35, 0, 0.2); S(8, 0.7); S(10, -0.35, 0, -0.2); S(11, 0.7); }
      if (v.em === 2) { S(1, 0.28, 0.25); S(5, -1.5 + Math.sin(e * 1.2) * 0.12, 0.12); S(6, -0.05); S(3, 0.35, 0, 0.75); S(4, -1.9); S(2, 0.1, 0, Math.sin(e * 0.8) * 0.1); S(7, -0.45); S(8, 0.3); }
      if (v.em === 3) { S(3, -0.1, 0, 1.65); S(4, 0, 0, 2.1 + Math.sin(e * 0.7) * 0.3); S(5, -0.1, 0, -1.65); S(6, 0, 0, -2.1 - Math.sin(e * 0.7) * 0.3); S(1, -0.15); S(2, 0.1, Math.sin(e * 0.35) * 0.6); }
      if (v.em === 4) { y -= 0.56; S(1, 0.7); S(2, 0.5 + Math.sin(e * 1.4) * 0.12); S(7, -1.8, 0, 0.25); S(8, 2.1); S(10, -1.8, 0, -0.25); S(11, 2.1); S(3, -1.5, -0.5); S(4, -1.7); S(5, -1.5, 0.5); S(6, -1.7); }
    }
    // Posen für Menü und Lobby
    if (v.pose === 1) { y -= 0.02; S(0, 0, 0.18, 0.06); S(1, -0.04 + br, -0.3, -0.08); S(2, 0.02, 0.35, 0.05); S(3, 0.25, 0.3, 0.32); S(4, -1.9, 0.9); S(5, 0.3, -0.3, -0.32); S(6, -1.9, -0.9); S(7, -0.05, 0, 0.16); S(8, 0.1); S(10, -0.12, 0, -0.14); S(11, 0.26); }
    if (v.pose === 2) { S(0, 0, -0.2, -0.05); S(1, 0.02 + br, 0.25); S(2, 0, -0.25, -0.08); S(3, -0.72, -0.62, 0.1); S(4, -1.75, -0.6); S(5, -0.72, 0.62, -0.1); S(6, -1.75, 0.6); S(7, -0.02, 0, 0.15); S(8, 0.06); S(10, -0.02, 0, -0.17); S(11, 0.06); y = 0; }
    if (v.pose === 3) { S(0, 0, 0.3); S(1, 0.06 + br, 0.15, 0.05); S(2, 0, -0.35); S(3, 0.1, 0, 0.16); S(4, -0.35); S(5, 0.35, 0, -0.5); S(6, -1.95, -0.6); S(7, 0.06, 0, 0.12); S(8, 0.05); S(10, -0.95, 0, -0.06); S(11, 1.05); S(12, 0.05); y = 0; }
    if (v.pen > 0) { y -= 0.5; S(0, 0); S(1, 0.4 + br); S(2, 0.3); S(7, -1.5, 0, 0.18); S(8, 1.5); S(10, -1.5, 0, -0.18); S(11, 1.5); S(3, -0.75); S(4, -0.6); S(5, -0.75); S(6, -0.6); }
    const k = 1 - Math.exp(-rate * dt); for (let i = 0; i < t.length; i++) this.r[i] += (t[i] - this.r[i]) * k;
    for (let i = 0; i < N; i++) this.bones[i].rotation.set(this.r[i * 3], this.r[i * 3 + 1], this.r[i * 3 + 2], 'YXZ');
    this.lean[0] += (lx * (v.st ? 1 : 0.4) - this.lean[0]) * k; this.lean[1] += (lz - this.lean[1]) * k; this.oy += (y - this.oy) * k; this.bones[0].position.y = HY + this.oy;
    const big = v.abT > 0 && v.abK === 3 ? 1.65 : 1; this.sc += (big - this.sc) * (1 - Math.exp(-9 * dt)); if (Math.abs(big - this.sc) < 0.002) this.sc = big;
    this.root.position.set(v.x, v.y, v.z); this.root.rotation.y = Math.PI / 2 - v.yaw + ry; this.root.scale.setScalar(this.sc * FIG * this.k.h);
    // Kippen um die Hüfte (lx nach vorn, lz zur Seite)
    const B0 = this.body, h = Math.min(HY, 0.24 + 0.78 * (1 - Math.min(1, Math.abs(this.lean[0]) + Math.abs(this.lean[1])))); B0.rotation.set(this.lean[0], 0, this.lean[1], 'XYZ'); B0.position.set(0, h, 0).applyEuler(B0.rotation).multiplyScalar(-1); B0.position.y += h;
    const b = this.bones; b[2].scale.setScalar(fp ? 0.001 : 1.12 * (Figure.head || 1)); b[1].scale.setScalar(fp ? 0.6 : 1); const arms = !fp || v.hold || v.st === ST.DIVE || v.st === ST.SHOVE ? 1 : 0.001; b[3].scale.setScalar(arms); b[5].scale.setScalar(arms);
    this.ghost.value += ((v.abT > 0 && v.abK === 7 ? 1 : 0) - this.ghost.value) * k; if (this.ghost.value < 0.01) this.ghost.value = 0;
  }
}
