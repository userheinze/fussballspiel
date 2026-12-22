// Figuren: geladene Modelle, flaches Skelett mit 18 Knochen, Füße und Hände über Zielpunkte (IK).
import { THREE, figMat, shellMat, lin, W } from './paint.js';
import { ST, B, FIG } from './config.js';
import { CAST, TEAMC } from './cast.js';
import { TRICKS } from './tricks.js';
import { dress } from './extras.js';
import { ACT, POSE, EMOTE, sample, BASE, KEYS, NK, IX } from './moves.js';

const BN = ['hips', 'spine', 'chest', 'head', 'aL1', 'aL2', 'hL', 'aR1', 'aR2', 'hR', 'lL1', 'lL2', 'fL', 'lR1', 'lR2', 'fR', 'hair', 'tail'];
const N = BN.length, HY = 0.985;
const ss = (a, b, x) => { x = x < a ? 0 : x > b ? 1 : (x - a) / (b - a); return x * x * (3 - 2 * x); };
const cl = (v, a, b) => v < a ? a : v > b ? b : v, { sin, cos, hypot, exp, PI, abs, min, max } = Math, TAU = PI * 2;
const wr = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };

// ---------- Laden ----------
const models = new Map(); let texL = null;
export async function loadModel(id) {
  if (models.has(id)) return models.get(id);
  const p = (async () => {
    texL = texL || new THREE.TextureLoader(); const u = 'assets/figs/' + id, tex = f => new Promise((ok, no) => texL.load(f, t => { t.flipY = false; t.anisotropy = 4; ok(t); }, undefined, no));
    const [buf, map, mask] = await Promise.all([fetch(u + '.bin').then(r => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }), tex(u + '.webp'), tex(u + '_m.webp')]);
    const m = parse(buf, CAST[id]); m.map = map; m.mask = mask; m.id = id; return m;
  })(); models.set(id, p); return p;
}
export const model = id => ready.get(id); const ready = new Map();
export async function loadAll(ids, cb) { let k = 0; await Promise.all(ids.map(async id => { const m = await loadModel(id); ready.set(id, m); cb && cb(++k / ids.length, id); })); }
function parse(buf, C) {
  const d = new DataView(buf), n = d.getUint32(4, true), ni = d.getUint32(8, true); let o = 12; const P = new Float32Array(n * 3), q = new Uint16Array(buf.slice(o, o + n * 6)); o += n * 6; for (let i = 0; i < n * 3; i++) P[i] = q[i] / 65535 * 3.2 - 1;
  const uv = new Uint16Array(buf.slice(o, o + n * 4)); o += n * 4; const nn = new Int8Array(buf.slice(o, o + n * 3)); o += n * 3; const bi = new Uint8Array(buf.slice(o, o + n * 4)); o += n * 4; const bw = new Uint8Array(buf.slice(o, o + n * 4)); o += n * 4; o += (4 - o % 4) % 4; const idx = n < 65536 ? new Uint16Array(buf.slice(o, o + ni * 2)) : new Uint32Array(buf.slice(o, o + ni * 4));
  for (let i = 0; i < ni; i += 3) { const a = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = a; }
  const J = joints(C.J), F = new Float32Array(N), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  // Gewichte an den Gelenken weich auslaufen lassen
  for (let i = 0; i < n; i++) {
    F.fill(0); for (let k = 0; k < 4; k++) F[bi[i * 4 + k]] += bw[i * 4 + k] / 255; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const s = x >= 0 ? 0 : 1, a1 = s ? 7 : 4, a2 = a1 + 1, h = a1 + 2, l1 = s ? 13 : 10, l2 = l1 + 1, f = l1 + 2;
    const A = F[a1] + F[a2], along = (p, q) => { const a = J.p[p], b = J.p[q], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = hypot(dx, dy, dz); return ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l; };
    if (A > 0.5) { const t = along(a2, h), w = ss(-0.05, 0.05, t); F[a1] = A * (1 - w); F[a2] = A * w; const c = ss(0.055, -0.06, along(a1, a2)); F[2] += F[a1] * c; F[a1] *= 1 - c; }
    const Lg = F[l1] + F[l2]; if (Lg > 0.5) { const w = y > 0.62 ? 0 : ss(-0.065, 0.065, along(l2, f)); F[l1] = Lg * (1 - w); F[l2] = Lg * w; const c = ss(0.86, 1.02, y) * 0.9; F[0] += F[l1] * c; F[l1] *= 1 - c; }
    const T = F[0] + F[1] + F[2]; if (F[1] + F[2] > 0.5 && y < 1.47) { const c = ss(1.12, 1.36, y); let sp = ss(0.9, 1.1, y) * (1 - c); let hp = T - T * c - T * sp, lg = 0; if (y < 1.03) { lg = ss(1.03, 0.87, y) * 0.42 * ss(0.0, 0.1, abs(x)) * T; hp = max(0, hp - lg); F[l1] += lg; } F[2] = T * c; F[1] = T * sp; F[0] = hp; }
    if (hypot(x, z) < 0.12 && y > 1.45 && y < 1.62 && F[2] + F[3] > 0.6) { const w = ss(1.49, 1.6, y), q2 = F[2] + F[3]; if (F[2] < 0.98 || y > 1.52) { F[3] = q2 * w; F[2] = q2 * (1 - w); } }
    const o4 = [...F.keys()].sort((a, b) => F[b] - F[a]).slice(0, 4); let sum = 0; for (const k of o4) sum += F[k]; o4.forEach((k, e) => { SI[i * 4 + e] = k; SW[i * 4 + e] = F[k] / sum; });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3);
  return { geo: g, J };
}
function joints(j) { // Ruhelage aller Gelenke
  const m = (p, s) => [p[0] * s, p[1], p[2]], p = [[0, HY, 0], [0, 1.06, 0], [0, 1.24, 0], [0, 1.545, -0.005], j.sh, j.el, j.wr, m(j.sh, -1), m(j.el, -1), m(j.wr, -1), j.hip, j.kn, j.an, m(j.hip, -1), m(j.kn, -1), m(j.an, -1), [0, j.hair || 1.84, -0.09], [0, 1.0, -0.1]];
  const len = (a, b) => hypot(p[a][0] - p[b][0], p[a][1] - p[b][1], p[a][2] - p[b][2]);
  const lim = (a, b, c, leg, s) => { const n3 = v => { const l = hypot(...v); return v.map(q => q / l); }, sub = (q, r) => q.map((v, i) => v - r[i]), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d1 = n3(sub(p[b], p[a])), d2 = n3(sub(p[c], p[b])), h1 = n3(cr(d1, leg ? [0, 0, -1] : [0, 0, 1])), h2 = n3(cr(d2, leg ? [0, 0, -1] : [0, 0, 1])); const base = (d, h) => { const c3 = cr(d, h); return new THREE.Matrix4().makeBasis(new THREE.Vector3(...d), new THREE.Vector3(...h), new THREE.Vector3(...c3)).transpose(); }; return { a, b, c, l1: len(a, b), l2: len(b, c), i1: base(d1, h1), i2: base(d2, h2), s, leg }; };
  return { p, aL: lim(4, 5, 6, 0, 1), aR: lim(7, 8, 9, 0, -1), lL: lim(10, 11, 12, 1, 1), lR: lim(13, 14, 15, 1, -1) };
}

// ---------- Laufen ----------
// Schrittweite und Bodenkontakt je nach Tempo (in Körpermaßen). Der Fuß bleibt am Boden, weil er im Stand genau mit -v wandert.
export function gait(v) { const duty = v < 2.4 ? 0.6 - 0.04 * v : max(0.27, 0.50 - 0.036 * (v - 2.4)), Ls = min(1.0, 0.30 + 0.108 * v); return { duty, Ls, T: Ls / (max(v, 0.3) * duty) }; }

const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qh = new THREE.Quaternion(), qs = new THREE.Quaternion(), qc = new THREE.Quaternion(), qn = new THREE.Quaternion(), qr = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), V = () => new THREE.Vector3(), v0 = V(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), v7 = V(), ax = V();
const eul = (q, x, y, z) => q.setFromEuler(E.set(x, y, z, 'YXZ'));

export class Figure {
  constructor(id, team, o = {}) {
    const m = ready.get(id) || ready.values().next().value; this.m = m; this.id = m.id; this.C = CAST[m.id]; this.team = team; this.key = o.key; this.root = new THREE.Group();
    this.mat = figMat(m.map, m.mask); this.ghost = this.mat.uniforms.uGhost; this.bones = BN.map((_, i) => { const b = new THREE.Bone(); b.position.set(...m.J.p[i]); this.root.add(b); return b; }); this.root.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(this.bones); this.mesh = new THREE.SkinnedMesh(m.geo, this.mat); this.mesh.bind(sk, new THREE.Matrix4()); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.edge = { value: new THREE.Vector3() }; this.ink = new THREE.SkinnedMesh(m.geo, shellMat(o.line ?? 1.9, this.edge, this.ghost)); this.ink.bind(sk, new THREE.Matrix4()); this.ink.frustumCulled = false; this.root.add(this.mesh, this.ink); this.sk = sk; this.setTeam(team, o.rim ?? 1);
    this.o = new Float32Array(NK); this.tg = new Float32Array(NK); this.off = new Float32Array(NK); this.offK = 16; this.sig = ''; this.ph = Math.random(); this.idle = Math.random() * 9; this.sc = 1; this.acc = [0, 0]; this.wa = [0, 0]; this.yr = 0; this.pv = [0, 0]; this.hair = [0, 0, 0, 0]; this.tail = [0, 0, 0, 0]; this.lk = [0, 0]; this.fw = [null, null]; this.mv = 0; this.yaw = null; this.lean = [0, 0]; this.sx = 0; this.sw = 0; this.touch = 0; this.blink = 1; this.step = 0; const I = CAST[m.id].s, hv = (I[5] - 60) / 40, tp = (I[0] - 70) / 25; this.sty = { hv, bob: 1 + tp * 0.18 - hv * 0.12, arm: 1 + tp * 0.12, wide: 0.02 + max(0, hv) * 0.05, low: max(0, tp) * 0.012, sway: 1 + hv * 0.3 }; this.pl = null;
  }
  setTeam(t, rim = 1) { const c = TEAMC[t] || TEAMC[0]; this.mat.uniforms.uTeam.value.copy(lin(c.rim)); this.mat.uniforms.uRim.value = rim; this.edge.value.copy(lin(rim ? c.edge : '#0d0a18')); }
  skin(s) { // Farbwelten: je Bereich zwei Töne, dazu Glanz
    if (this.extra) { this.extra.free(); this.extra = null; } this.spez = s && s.art ? s : null; if (this.spez) { const o = this.mat, n = figMat(this.m.map, this.m.mask, s); for (const k of ['uTeam', 'uRim', 'uGhost', 'uLift', 'uFlash']) n.uniforms[k] = o.uniforms[k]; this.mat = this.mesh.material = n; o.dispose(); this.extra = dress(this, s.teile); }
    const u = this.mat.uniforms; u.uRk.value.set(0, 0, 0); u.uFx.value = s && s.fx || 0; if (!s || !s.r) return; s.r.forEach((p, i) => { if (!p) return; const a = new THREE.Color(p[0]), b = new THREE.Color(p[1]); u.uRa.value[i].set(a.r, a.g, a.b); u.uRb.value[i].set(b.r, b.g, b.b); u.uRk.value.setComponent(i, 1); });
  }
  dispose() { if (this.extra) this.extra.free(); this.mat.dispose(); this.ink.material.dispose(); this.sk.dispose(); }
  set(k, v) { this.tg[IX[k]] = v; }
  add(k, v) { this.tg[IX[k]] += v; }
  // v: Spieler, dt: Bildzeit, hide: eigene Figur in der Egoperspektive, look: Weltpunkt für den Blick
  update(v, dt, hide, look) {
    const t = this.tg, S = FIG * this.C.h * this.sc, big = v.abT > 0 && v.abK === 3 ? 1.65 : 1; this.idle += dt; this.sc += (big - this.sc) * (1 - exp(-9 * dt)); if (abs(big - this.sc) < 0.002) this.sc = big;
    const yaw = PI / 2 - v.yaw, cy = cos(yaw), sy = sin(yaw); // Figur schaut nach +z; lokal x = links
    const toL = (x, z) => [x * cy - z * sy, x * sy + z * cy];
    const [lvx, lvz] = toL(v.vx / S, v.vz / S), sp = hypot(lvx, lvz); const run = v.st === ST.RUN && !v.pose;
    if (dt > 0) { const k = 1 - exp(-9 * dt), ax_ = cl((v.vx - this.pv[0]) / dt, -60, 60), az_ = cl((v.vz - this.pv[1]) / dt, -60, 60); this.pv = [v.vx, v.vz]; this.wa[0] += (ax_ - this.wa[0]) * k; this.wa[1] += (az_ - this.wa[1]) * k; const [a, b] = toL(this.wa[0], this.wa[1]); this.acc[0] = a; this.acc[1] = b; }
    const dyaw = this.yaw === null ? 0 : wr(v.yaw - this.yaw); this.yaw = v.yaw; if (dt > 0) this.yr += (cl(dyaw / dt, -14, 14) - this.yr) * (1 - exp(-12 * dt));
    for (let i = 0; i < NK; i++) t[i] = BASE[i];
    const G = gait(sp), wantRun = sp > 0.7 && v.st !== ST.SLIDE && v.st !== ST.DIVE && v.st !== ST.DOWN, mv = min(1, sp / 4.2);
    G.T = min(G.T, 0.60) / (1 + cl(hypot(this.acc[0], this.acc[1]) * 0.006, 0, 0.3)); this.ph = (this.ph + dt / G.T) % 1; if (v.ball >= 0 && v.dph !== undefined && sp > 0.7) { let e = v.dph - this.ph; e -= Math.round(e); this.ph = (this.ph + e * min(1, dt * 14) + 1) % 1; }
    let sig = v.st + (v.pose ? 'p' + v.pose : ''), rate = 15;
    if (v.pen > 0) { sig = 'pen'; sample(POSE.bank, this.idle, t); }
    else if (v.pose) { const P = POSE[v.pose] || POSE.stand; sample(P, P.loop ? this.idle % P.loop : this.idle, t); }
    else if (v.em && v.st === 0) { sig = 'e' + v.em; const e = EMOTE[v.em] || EMOTE[1]; sample(e, this.idle % e.loop, t); }
    else if (wantRun || (v.st !== 0 && v.st !== ST.KICK && sp > 0.7)) { sig += 'r'; this.locomotion(v, sp, lvx, lvz, G, mv, dt, S, yaw); }
    else { sig += 'i'; this.stand(v, dt, S, dyaw); }
    if (run && !v.em && v.pen <= 0) this.upper(v, sp);
    const act = this.action(v, t); if (act) { sig = act.sig; rate = act.rate || 26; }
    // Übergang: Unterschied zur letzten Haltung merken und abklingen lassen
    if (sig !== this.sig) { if (this.sig) { for (let i = 0; i < NK; i++) this.off[i] = this.o[i] - t[i]; this.off[IX.spin] = wr(this.off[IX.spin]); this.offK = rate; } this.sig = sig; }
    const dec = exp(-this.offK * dt); for (let i = 0; i < NK; i++) { this.off[i] *= dec; this.o[i] = t[i] + this.off[i]; }
    this.solve(v, dt, S, yaw, hide, look, sp);
  }
  locomotion(v, sp, lvx, lvz, G, mv, dt, S, yaw) {
    const ang = Math.atan2(lvx, lvz), back = abs(ang) > 2.0, ha = back ? wr(ang + PI) : cl(ang, -1.15, 1.15), dx = lvx / sp, dz = lvz / sp, ph = this.ph, run = ss(2.2, 5, sp), acc = this.acc, side = abs(dx);
    const c = cos(TAU * ph), s = sin(TAU * ph), T = (k, x) => this.set(k, x), cY = cos(yaw), sY = sin(yaw), Y = this.sty, ta = back ? yaw : yaw + ha * 0.55;
    // Füße leben in der Welt: Sie setzen dort auf, wo der Körper sie gleich braucht, und bleiben bis zum Abdruck genau da stehen.
    // Beim Bremsen landen sie weiter vorn, in der Kurve weiter außen, beim Antritt weiter hinten.
    const wax = this.wa[0], waz = this.wa[1];
    for (const i of [0, 1]) {
      const n = i ? 'r' : 'l', sd = i ? -1 : 1, p = (ph + i * 0.5) % 1, w = sd * (0.115 - 0.055 * run * (1 - side) + Y.wide * 0.5), nx = (w * cY + 0.02 * sY) * S, nz = (-w * sY + 0.02 * cY) * S; let f = this.fw[i], y = 0, pt;
      if (!f || hypot(f.x - v.x, f.z - v.z) > 1.7 * S) f = this.fw[i] = { x: v.x + nx, z: v.z + nz, a: yaw, air: false };
      if (p < G.duty) {
        const q = p / G.duty; f.air = false; f.q = 1; pt = q < 0.18 ? -0.32 * (1 - q / 0.18) * (1 - 0.4 * run) : q > 0.6 ? (q - 0.6) / 0.4 * (0.55 + 0.35 * run) : 0;
        const rx = f.x - v.x, rz = f.z - v.z, r = hypot(rx, rz), m = (0.50 + 0.03 * sp) * S; if (r > m) { const k = 1 - (1 - m / r) * (1 - exp(-22 * dt)); f.x = v.x + rx * k; f.z = v.z + rz * k; }
      } else {
        const q = (p - G.duty) / (1 - G.duty); if (!f.air) { f.air = true; f.sx = f.x; f.sz = f.z; f.sa = f.a; f.q0 = min(0.8, q); } const u = cl((q - f.q0) / (1 - f.q0), 0, 1), e = u * u * (3 - 2 * u), tl = (1 - q) * (1 - G.duty) * G.T, ho = tl + G.T * G.duty * 0.46, cx = cl(-wax * 0.0105, -0.36, 0.36) * S, cz = cl(-waz * 0.0105, -0.36, 0.36) * S;
        f.x = f.sx + (v.x + nx + v.vx * ho + wax * tl * tl * 0.5 + cx - f.sx) * e; f.z = f.sz + (v.z + nz + v.vz * ho + waz * tl * tl * 0.5 + cz - f.sz) * e; f.a = f.sa + wr(ta - f.sa) * e; f.q = 1;
        y = (0.10 + 0.062 * sp) * Math.pow(sin(PI * Math.pow(u, 0.72)), 1.25) * (back ? 0.6 : 1); pt = q < 0.55 ? (0.9 + 0.35 * run) * (1 - ss(0.12, 0.55, q)) + 0.12 : -0.32 * ss(0.55, 0.95, q);
      }
      const ddx = (f.x - v.x) / S, ddz = (f.z - v.z) / S; T(n + 'x', ddx * cY - ddz * sY); T(n + 'z', ddx * sY + ddz * cY); T(n + 'y', y); T(n + 'p', pt * (back ? -0.5 : 1 - side * 0.5)); T(n + 'w', cl(wr(f.a - yaw), -0.9, 0.9));
    }
    const cro = 0.045 + 0.011 * sp + (v.btn & B.STANCE ? 0.1 : 0) + min(0.11, hypot(acc[0], acc[1]) * 0.0030) + Y.low; T('hy', -cro - 0.034 * Y.bob * mv * cos(2 * TAU * (ph - G.duty / 2))); const l0 = cl(acc[0] * 0.0082, -0.36, 0.36), l1 = cl(acc[1] * 0.0078, -0.30, 0.34); T('hx', 0.022 * Y.sway * mv * cos(TAU * (ph - G.duty / 2)) + l0 * 0.52); T('hz', l1 * 0.40); // der ganze Körper legt sich in Kurve, Antritt und Bremsung
    const hy = ha * 0.62; T('hw', hy - 0.20 * c * mv * (1 - side * 0.6)); T('hr', 0.055 * mv * s); T('hp', 0.10 * mv + 0.010 * sp * (back ? -1 : 1));
    T('sw', -hy + 0.40 * c * mv * (1 - side * 0.6)); T('sp', (0.07 + 0.030 * sp) * (back ? -0.35 : 1) + 0.02 * cos(2 * TAU * ph)); T('sr', -0.06 * mv * s - l0 * 0.28);
    this.add('hr', -l0 * 0.80); this.add('hp', l1 * 0.50); this.add('sp', l1 * 0.42); this.add('sw', cl(-(this.yr || 0) * 0.035, -0.32, 0.32));
    T('np', -(0.05 + 0.022 * sp)); const k = mv * (0.75 + 0.25 * run), arm = (e, sd) => { const f = 0.5 + 0.5 * e; return [sd * (0.115 + Y.wide + min(0.10, abs(acc[0]) * 0.0028) - 0.13 * f * run - 0.02 * f), -0.36 + 0.20 * f * run + 0.05 * abs(e), -0.24 * (1 - f) + 0.36 * f]; };
    const mixA = (n, a) => { T(n + 'x', BASE[IX[n + 'x']] * (1 - k) + a[0] * k); T(n + 'y', BASE[IX[n + 'y']] * (1 - k) + a[1] * k); T(n + 'z', BASE[IX[n + 'z']] * (1 - k) + a[2] * k); }; mixA('al', arm(-c, 1)); mixA('ar', arm(c, -1)); T('ale', 0.15); T('are', 0.15);
  }
  stand(v, dt, S, dyaw) { // Bereitschaft: Füße stehen fest auf dem Boden und setzen nach, wenn sich der Körper wegdreht
    const b = sin(this.idle * 2.1), w = sin(this.idle * 0.8), T = (k, x) => this.set(k, x), low = v.st === 0 && (v.btn & B.STANCE || (v.gk && !v.hold)) ? 1 : 0, wd = low ? 0.235 : 0.165, yaw = PI / 2 - v.yaw, c = cos(yaw), s = sin(yaw);
    T('hy', -0.055 - 0.13 * low + b * 0.008); T('hx', w * 0.025); T('hw', w * 0.05); T('sp', 0.14 + 0.18 * low + b * 0.018); T('sr', -w * 0.03); T('np', -0.12 - 0.12 * low);
    T('alx', 0.16 + 0.08 * low); T('aly', -0.40 + 0.08 * low + b * 0.012); T('alz', 0.15 + 0.08 * low); T('arx', -0.16 - 0.08 * low); T('ary', -0.40 + 0.08 * low - b * 0.012); T('arz', 0.15 + 0.08 * low);
    const rest = [[wd, 0.07], [-wd, -0.05]], pos = [0, 1].map(i => [v.x + (rest[i][0] * c + rest[i][1] * s) * S, v.z + (-rest[i][0] * s + rest[i][1] * c) * S]);
    for (const i of [0, 1]) { let f = this.fw[i]; if (f && f.air) { f.air = false; f.q = 0; f.sx = f.x; f.sz = f.z; f.sa = f.a; } if (!f || hypot(f.x - v.x, f.z - v.z) > 1.2) f = this.fw[i] = { x: pos[i][0], z: pos[i][1], q: 1, a: yaw }; const d = hypot(pos[i][0] - f.x, pos[i][1] - f.z) + abs(wr(f.a - yaw)) * 0.25; if (f.q >= 1 && d > 0.2 && (!this.fw[1 - i] || this.fw[1 - i].q > 0.6)) { f.q = 0; f.sx = f.x; f.sz = f.z; f.sa = f.a; } let y = 0; if (f.q < 1) { f.q = min(1, f.q + dt / 0.2); const e = f.q * f.q * (3 - 2 * f.q); f.x = f.sx + (pos[i][0] - f.sx) * e; f.z = f.sz + (pos[i][1] - f.sz) * e; f.a = f.sa + wr(yaw - f.sa) * e; y = 0.09 * sin(PI * f.q); }
      const dx = (f.x - v.x) / S, dz = (f.z - v.z) / S, n = i ? 'r' : 'l'; T(n + 'x', dx * c - dz * s); T(n + 'z', dx * s + dz * c); T(n + 'y', y); T(n + 'w', wr(f.a - yaw)); T(n + 'p', y * 3); }
    if (v.ball >= 0 && !v.hold && !v.pose) { T('rx', -0.03); T('rz', 0.40); T('ry', 0.27); T('rp', -0.25); T('rw', 0); T('hx', 0.05); T('arx', -0.22); T('alx', 0.24); this.fw[1] = null; }
  }
  upper(v, sp) { // Oberkörper-Zusätze beim Laufen
    const T = (k, x) => this.set(k, x);
    if (v.hold) { T('alx', -0.09); T('aly', -0.17); T('alz', 0.33); T('arx', 0.09); T('ary', -0.17); T('arz', 0.33); }
    else if (v.btn & B.STANCE && v.ball >= 0) { T('alx', 0.36); T('aly', -0.10); T('alz', 0.05); T('arx', -0.36); T('ary', -0.10); T('arz', 0.05); this.add('sp', 0.12); }
    const ch = v.ball >= 0 ? max(v.chg, v.chp * 0.6) : 0; if (ch > 0.02) { const k = min(1, 0.45 + ch * 0.55); this.add('sw', -0.62 * k); this.add('hw', -0.22 * k); this.add('sp', 0.06 * k); T('alx', 0.30 * k + 0.1); T('aly', -0.30 + 0.24 * k); T('alz', 0.24); T('arx', -0.26 * k - 0.08); T('ary', -0.34 + 0.06 * k); T('arz', -0.22 * k); if (sp < 0.7) { T('rx', -0.13); T('ry', 0.30 * k); T('rz', -0.40 * k); T('rp', 0.9 * k); T('lx', 0.09); T('lz', 0.05); T('ly', 0); T('lp', 0); T('hy', -0.09); } }
  }
  action(v, t) { // Einzelne Bewegungen mit Ausholen, Treffer und Nachschwung
    const T = v.t, dirA = wr(Math.atan2(v.dz, v.dx) - v.yaw), fx = -sin(dirA), fz = cos(dirA); // Richtung lokal: links positiv
    if (v.st === ST.KICK) { const vol = v.lob >= 10 ? v.lob - 10 : 0, k = vol === 1 ? 'header' : vol === 2 ? 'bike' : vol === 3 ? 'volley' : v.kk === 4 || v.kk === 5 ? 'flick' : v.kk === 3 || v.kk === 7 ? 'push' : v.kk === 2 || v.kk === 6 ? (v.lob ? 'chip' : 'pass') : v.lob ? 'chip' : 'shot'; sample(ACT[k], T, t);
      if (!vol && v.y < 0.05) { const yw = PI / 2 - v.yaw, c = cos(yw), s = sin(yw), S = FIG * this.C.h * this.sc; if (!this.pl || this.pl.t > T) { const x = t[IX.lx], z = t[IX.lz] + 0.02; this.pl = { t: T, x: v.x + (x * c + z * s) * S + v.vx * 0.07, z: v.z + (-x * s + z * c) * S + v.vz * 0.07 }; } this.pl.t = T; const dx = (this.pl.x - v.x) / S, dz = (this.pl.z - v.z) / S, w = 1 - ss(0.13, 0.24, T); t[IX.lx] += (cl(dx * c - dz * s, -0.1, 0.4) - t[IX.lx]) * w; t[IX.lz] += (cl(dx * s + dz * c, -0.5, 0.55) - t[IX.lz]) * w; } // Standbein bleibt neben dem Ball stehen
      return { sig: 'k' + k, rate: 40 }; }
    this.pl = null;
    if (v.st === ST.TACKLE) { sample(ACT.tackle, v.hard ? T * 0.68 : T, t); return { sig: 'tk', rate: 34 }; }
    if (v.st === ST.SLIDE) { sample(ACT.slide, T, t); return { sig: 'sl', rate: 22 }; }
    if (v.st === ST.SHOVE) { sample(ACT.shove, T, t); return { sig: 'sh', rate: 34 }; }
    if (v.st === ST.DASH) { sample(ACT.dash, T, t); this.set('ts', this.tg[IX.ts] + fx * 0.3); return { sig: 'da', rate: 24 }; }
    if (v.st === ST.DIVE) { sample(ACT.dive, T, t); const k = t[IX.tf]; t[IX.tf] = fz * k; t[IX.ts] = fx * k; t[IX.nw] = -fx * 0.5; return { sig: 'dv', rate: 26 }; }
    if (v.st === ST.SKILL) { const D = TRICKS[abs(v.sk || 1)] || TRICKS[1], n = ACT[D.id] ? D.id : 'uebersteiger'; sample(ACT[n], T, t); if (v.sk < 0) mirror(t); return { sig: 'sk' + v.sk, rate: 26 }; }
    if (v.st === ST.STUN) { sample(ACT.stun, min(T, 0.9), t); return { sig: 'st', rate: 24 }; }
    if (v.st === ST.DOWN) { const up = v.dur > 0 ? T - v.dur + 0.42 : -1; sample(up > 0 ? ACT.getup : ACT.fall, up > 0 ? up : T, t); const k = t[IX.tf]; t[IX.tf] = fz * k; t[IX.ts] = fx * k; return { sig: up > 0 ? 'gu' : 'dn', rate: up > 0 ? 14 : 24 }; }
    return null;
  }
  solve(v, dt, S, yaw, hide, look, sp) {
    const o = this.o, g = k => o[IX[k]], J = this.m.J, p = J.p, b = this.bones, put = (i, pos, q) => { b[i].position.copy(pos); b[i].quaternion.copy(q); };
    this.root.position.set(v.x, v.y, v.z); this.root.rotation.y = yaw + g('spin'); this.root.scale.setScalar(S);
    // Hüfte: erst Kippen des ganzen Körpers, dann Drehung
    const tf = g('tf'), ts = g('ts'), ta = hypot(tf, ts); if (ta > 1e-4) q0.setFromAxisAngle(ax.set(tf / ta, 0, -ts / ta), ta); else q0.identity();
    eul(qh, g('hp'), g('hw'), g('hr')).premultiply(q0); const H = v0.set(g('hx'), HY + g('hy') * 0.94, g('hz')); put(0, H, qh);
    const sPitch = g('sp'), sW = g('sw'), sR = g('sr'); eul(q1, sPitch * 0.42, sW * 0.42, sR * 0.42); qs.copy(qh).multiply(q1); const Sp = v1.set(...p[1]).sub(v7.set(...p[0])).applyQuaternion(qh).add(H); put(1, Sp, qs);
    eul(q1, sPitch * 0.58, sW * 0.58, sR * 0.58); qc.copy(qs).multiply(q1); const Ch = v2.set(...p[2]).sub(v7.set(...p[1])).applyQuaternion(qs).add(Sp); put(2, Ch, qc);
    // Kopf: Haltung plus Blick zum Ball
    let ny = 0, np = 0; if (look && !v.pose && v.st !== ST.DOWN) { const dx = look.x - v.x, dz = look.z - v.z, d = hypot(dx, dz); if (d > 0.3) { const a = wr(Math.atan2(dx, dz) - yaw - g('spin')); ny = cl(a, -1.05, 1.05) * (abs(a) > 2.4 ? 0 : 1); np = cl(-Math.atan2(look.y - 1.62 * S, d), -0.5, 0.5); } }
    const lkk = 1 - exp(-9 * dt), cw = abs(sW + g('hw')) > 0 ? cl(g('hw') + sW, -1, 1) : 0; this.lk[0] += (ny - this.lk[0]) * lkk; this.lk[1] += (np - this.lk[1]) * lkk; const lo = look && !v.pose ? 1 : 0;
    const nwT = g('nw') + (lo ? cl(this.lk[0] - cw, -1.1, 1.1) : 0), npT = g('np') + (lo ? this.lk[1] - 0.0 : 0); eul(q1, npT, nwT, g('nr')); qn.copy(qc).multiply(q1); const Hd = v3.set(...p[3]).sub(v7.set(...p[2])).applyQuaternion(qc).add(Ch); v7.set(0, -0.026, 0.004).applyQuaternion(qc); Hd.add(v7); put(3, Hd, qn);
    const limb = (L, root, target, poleX, poleY, poleZ, foot) => { // zwei Knochen auf einen Zielpunkt
      v5.copy(target).sub(root); let d = v5.length(); const mx = (L.l1 + L.l2) * 0.998, mn = abs(L.l1 - L.l2) + 0.02; if (d < 1e-4) { v5.set(0, -1, 0); d = 0.01; } v5.multiplyScalar(1 / d); const D = cl(d, mn, mx); if (foot && d > mx) this.over = max(this.over, d - mx);
      v6.set(poleX, poleY, poleZ); v6.addScaledVector(v5, -v6.dot(v5)); if (v6.lengthSq() < 1e-6) v6.set(0, 0, 1); v6.normalize(); const ca = cl((L.l1 * L.l1 + D * D - L.l2 * L.l2) / (2 * L.l1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
      const d1 = v7.copy(v5).multiplyScalar(ca).addScaledVector(v6, sa), hx = v6.y * v5.z - v6.z * v5.y, hy = v6.z * v5.x - v6.x * v5.z, hz = v6.x * v5.y - v6.y * v5.x; ax.set(hx, hy, hz); const kn = v4.copy(root).addScaledVector(d1, L.l1);
      M.makeBasis(d1, ax, v6.crossVectors(d1, ax)).multiply(L.i1); qr.setFromRotationMatrix(M); put(L.a, root, qr); const e = new THREE.Vector3().copy(root).addScaledVector(v5, D), d2 = new THREE.Vector3().copy(e).sub(kn).normalize(); M.makeBasis(d2, ax, v6.crossVectors(d2, ax)).multiply(L.i2); qr.setFromRotationMatrix(M); put(L.b, kn, qr); return e;
    };
    // Beine: Fußziele im Bodenraum oder, in der Luft, an der Hüfte hängend
    const air = cl(g('air'), 0, 1);
    for (const [n, L, s] of [['l', J.lL, 1], ['r', J.lR, -1]]) {
      const hipP = new THREE.Vector3(...p[L.a]).sub(v7.set(...p[0])).applyQuaternion(qh).add(H), pt = g(n + 'p'), ty = p[L.c][1] + g(n + 'y') + (pt > 0 ? sin(pt) * 0.125 : -sin(pt) * 0.03), tz = g(n + 'z') + p[L.c][2] + (pt > 0 ? (1 - cos(pt)) * 0.12 : 0), T = new THREE.Vector3(g(n + 'x'), ty, tz);
      const aT = new THREE.Vector3(g(n + 'x'), ty - HY, tz).applyQuaternion(qh).add(H); T.lerp(aT, air); if (T.y + v.y / S < 0.09) T.y = 0.09 - v.y / S * (v.y > 0.02 ? 0 : 1);
      const kw = g('hw') * 0.6 + g(n + 'w') * 0.5, pole = v7.set(sin(kw) + s * (0.10 + g(n + 'k')), 0.12, cos(kw)); if (air > 0.01) { const pa = new THREE.Vector3(s * (0.1 + g(n + 'k')), 0.1, 1).applyQuaternion(qh); pole.lerp(pa, air); }
      const e = limb(L, hipP, T, pole.x, pole.y, pole.z, true); eul(qr, pt, g(n + 'w') + g('hw') * 0.35, 0); if (air > 0.01) { q1.copy(qh).multiply(eul(new THREE.Quaternion(), pt, g(n + 'w'), 0)); qr.slerp(q1, air); } put(L.c, e, qr);
    }
    for (const [n, L, s] of [['al', J.aL, 1], ['ar', J.aR, -1]]) {
      const sh = new THREE.Vector3(...p[L.a]).sub(v7.set(...p[2])); sh.y += 0.02 * g(n + 's'); sh.applyQuaternion(qc).add(Ch); const T = new THREE.Vector3(g(n + 'x'), g(n + 'y'), g(n + 'z')).applyQuaternion(qc).add(sh), e0 = g(n + 'e'), pl = new THREE.Vector3(s * (0.55 + e0), -0.45 + e0 * 0.6, -0.75 + e0 * 0.3).applyQuaternion(qc); const e = limb(L, sh, T, pl.x, pl.y, pl.z, false); qr.copy(b[L.b].quaternion); if (g(n + 'h')) qr.multiply(eul(q1, g(n + 'h'), 0, 0)); put(L.c, e, qr);
    }
    // Haare und Schweif schwingen nach
    const spring = (st, i, from, qP, kx, damp, amt) => { const tx = cl(-this.acc[1] * 0.012 - sp * 0.045, -0.9, 0.7) * amt, tz = cl(this.acc[0] * 0.012, -0.7, 0.7) * amt, vy = cl(-(v.vy || 0) * 0.05, -0.5, 0.5) * amt; const h = min(dt, 0.033); st[2] += ((tx + vy - st[0]) * kx - st[2] * damp) * h; st[3] += ((tz - st[1]) * kx - st[3] * damp) * h; st[0] += st[2] * h; st[1] += st[3] * h; const P = new THREE.Vector3(...p[i]).sub(v7.set(...p[from])).applyQuaternion(qP).add(b[from].position); eul(q1, st[0], 0, st[1]); put(i, P, qr.copy(qP).multiply(q1)); };
    spring(this.hair, 16, 3, qn, 150, 13, 0.5); spring(this.tail, 17, 0, qh, 90, 7, 0.8); if (this.tail) { b[17].quaternion.multiply(eul(q1, -0.1, sin(this.idle * 3) * 0.22, 0)); }
    const hs = hide ? 0.001 : (this.C.head || 1); b[3].scale.setScalar(hs); b[16].scale.setScalar(hs); if (hide) { b[2].scale.setScalar(0.5); } else b[2].scale.setScalar(1);
    const gh = v.abT > 0 && v.abK === 7 ? 1 : 0; this.ghost.value += (gh - this.ghost.value) * (1 - exp(-10 * dt)); if (this.ghost.value < 0.01) this.ghost.value = 0; const fl = this.mat.uniforms.uFlash; fl.value = max(0, fl.value - dt * 7);
    if (this.extra) this.extra.tick(v, dt, W.uTime.value);
  }
  headPos(out) { return out.copy(this.bones[3].position).setY(this.bones[3].position.y + 0.3).applyMatrix4(this.root.matrixWorld); }
}
const PAIR = [['lx', 'rx', -1], ['ly', 'ry', 1], ['lz', 'rz', 1], ['lp', 'rp', 1], ['lw', 'rw', -1], ['lk', 'rk', 1], ['alx', 'arx', -1], ['aly', 'ary', 1], ['alz', 'arz', 1], ['ale', 'are', 1], ['als', 'ars', 1], ['alh', 'arh', 1]], NEG = ['hx', 'hw', 'hr', 'sw', 'sr', 'nw', 'nr', 'ts', 'spin'];
export function mirror(t) { for (const [a, b, s] of PAIR) { const x = t[IX[a]]; t[IX[a]] = t[IX[b]] * s; t[IX[b]] = x * s; } for (const k of NEG) t[IX[k]] *= -1; }
void KEYS;
