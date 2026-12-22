// Baukasten für Geometrie: Grundformen werden in ein gemeinsames Netz gesammelt.
import * as THREE from '../vendor/three.module.min.js';
// ---------- Geometrie-Baukasten ----------
const V = THREE.Vector3;
export const prim = {
  box(w, h, d) {
    const g = new THREE.BoxGeometry(w, h, d), p = [...g.attributes.position.array], n = [...g.attributes.normal.array], o = [];
    for (let i = 0; i < p.length; i += 3) { const v = new V(Math.sign(p[i]), Math.sign(p[i + 1]), Math.sign(p[i + 2])).normalize(); o.push(v.x, v.y, v.z); }
    return { p, n, o, i: [...g.index.array] };
  },
  ball(r, a = 14, b = 10, flat = false) {
    let g = new THREE.SphereGeometry(r, a, b); const p0 = g.attributes.position.array; let n = [...g.attributes.normal.array], p = [...p0], o = n, i = [...g.index.array];
    if (flat) { g = g.toNonIndexed(); o = [...g.attributes.normal.array]; g.computeVertexNormals(); p = [...g.attributes.position.array]; n = [...g.attributes.normal.array]; i = p.map((_, k) => k).slice(0, p.length / 3); }
    return { p, n, o, i };
  },
  // Rundes Kissen: Quader mit weichen Kanten
  pill(w, h, d, r, s = 4) {
    const g = new THREE.BoxGeometry(w, h, d, s, s, s), p = [...g.attributes.position.array], n = [];
    const a = w / 2 - r, b = h / 2 - r, c = d / 2 - r, cl = (v, m) => Math.max(-m, Math.min(m, v));
    for (let i = 0; i < p.length; i += 3) {
      const cx = cl(p[i], a), cy = cl(p[i + 1], b), cz = cl(p[i + 2], c), v = new V(p[i] - cx, p[i + 1] - cy, p[i + 2] - cz).normalize();
      p[i] = cx + v.x * r; p[i + 1] = cy + v.y * r; p[i + 2] = cz + v.z * r; n.push(v.x, v.y, v.z);
    }
    return { p, n, o: n, i: [...g.index.array] };
  },
  // Drehkörper aus [Radius, Höhe]-Punkten, harte Kanten zwischen den Segmenten wenn hard
  lathe(pts, seg = 14, hard = true) {
    if (pts[pts.length - 1][1] < pts[0][1]) pts = [...pts].reverse();
    const p = [], n = [], o = [], idx = [], N = pts.length, sn = [];
    for (let k = 0; k < N - 1; k++) { const dx = pts[k + 1][0] - pts[k][0], dy = pts[k + 1][1] - pts[k][1], l = Math.hypot(dx, dy) || 1; sn.push([dy / l, -dx / l]); }
    const avg = k => { const a = sn[Math.max(0, k - 1)], b = sn[Math.min(N - 2, k)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    for (let k = 0; k < N - 1; k++) {
      const base = p.length / 3;
      for (const e of [0, 1]) for (let s = 0; s <= seg; s++) {
        const a = s / seg * Math.PI * 2, c = Math.cos(a), z = Math.sin(a), [r, y] = pts[k + e], nn = hard ? sn[k] : avg(k + e), oo = avg(k + e);
        p.push(c * r, y, z * r); n.push(c * nn[0], nn[1], z * nn[0]); o.push(c * oo[0], oo[1], z * oo[0]);
      }
      for (let s = 0; s < seg; s++) { const a = base + s, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    }
    return { p, n, o, i: idx };
  },
  cyl(r0, r1, h, seg = 12) { return prim.lathe([[0, 0], [r0, 0], [r1, h], [0, h]], seg); },
  torus(R, r, a = 18, b = 8, arc = Math.PI * 2) { const g = new THREE.TorusGeometry(R, r, b, a, arc), n = [...g.attributes.normal.array]; return { p: [...g.attributes.position.array], n, o: n, i: [...g.index.array] }; },
};

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), NM = new THREE.Matrix3(), c3 = new THREE.Color();
export class Geo {
  constructor() { this.p = []; this.n = []; this.o = []; this.c = []; this.b = []; this.w = []; this.i = []; }
  // at: [x,y,z], o: {r:[rx,ry,rz], ord:Drehfolge, s:Skalierung, em:Leuchten 0..1, bone, weight:fn(x,y,z)->[b0,b1,w1], col:fn(x,y,z)->Farbe}
  add(g, color, at = [0, 0, 0], o = {}) {
    const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s, r = o.r || [0, 0, 0];
    M.compose(new V(...at), Q.setFromEuler(E.set(r[0], r[1], r[2], o.ord || 'XYZ')), new V(...s)); NM.getNormalMatrix(M);
    const base = this.p.length / 3, v = new V(); c3.set(color); const em = o.em || 0;
    for (let k = 0; k < g.p.length; k += 3) {
      if (o.col) { c3.set(o.col(g.p[k], g.p[k + 1], g.p[k + 2])); }
      v.set(g.p[k], g.p[k + 1], g.p[k + 2]).applyMatrix4(M); this.p.push(v.x, v.y, v.z);
      if (o.weight) { const w = o.weight(v.x, v.y, v.z); this.b.push(w[0], w[1], 0, 0); this.w.push(1 - w[2], w[2], 0, 0); } else { this.b.push(o.bone | 0, 0, 0, 0); this.w.push(1, 0, 0, 0); }
      v.set(g.n[k], g.n[k + 1], g.n[k + 2]).applyMatrix3(NM).normalize(); this.n.push(v.x, v.y, v.z);
      v.set(g.o[k], g.o[k + 1], g.o[k + 2]).applyMatrix3(NM).normalize(); if (o.flat) v.set(0, 0, 0); this.o.push(v.x, v.y, v.z);
      this.c.push(c3.r, c3.g, c3.b, em);
    }
    const flip = s[0] * s[1] * s[2] < 0;
    for (let k = 0; k < g.i.length; k += 3) flip ? this.i.push(base + g.i[k], base + g.i[k + 2], base + g.i[k + 1]) : this.i.push(base + g.i[k], base + g.i[k + 1], base + g.i[k + 2]);
    return this;
  }
  build(skin) {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('onorm', f(this.o, 3)); g.setAttribute('col', f(this.c, 4));
    if (skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.b, 4)); g.setAttribute('skinWeight', f(this.w, 4)); }
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
