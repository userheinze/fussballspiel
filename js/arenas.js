// Drei Schauplätze. Alles Unbewegliche landet in einem einzigen Netz pro Arena.
import { THREE, Geo, prim, inkMat, pitchMat, tileMat, netMat, skyMat, outlineMat, beamMat, glowMat, G, INK } from './gfx.js';
import { TEAMS } from './config.js';

export const LOOK = {
  dach: { sunC: [1.1, 1.01, 0.9], shade: '#6d5a9e', fog: '#d9846a', fogR: [60, 280], light: [-0.75, 0.72, 0.42], big: [-0.55, -0.83, 0.62, 1], pitch: { a: '#b9574a', b: '#d98a5a', c: '#5b3a6b', d: '#f0c98a', line: '#fff0d6', kind: 0 },
    sky: { top: '#3a3f7e', mid: '#c96f78', low: '#ffc27a', sun: '#fff0c0', sunDir: [0.86, 0.2, 0.3], sunR: 0.2, cloud: '#ffd2a8', clouds: 1 }, board: '#5a3f55', fence: '#2b2540', op: 0.42, ads: ['BOLZWERK', 'KABEL & CO.', 'TAUBENALARM', 'DACHPAPPE DIETER', 'RUHE AB 22 UHR'] },
  bar: { sunC: [1.14, 1.02, 0.84], shade: '#4f3f86', fog: '#241532', fogR: [45, 150], light: [0.3, 1, 0.25], big: [1, 0, 99, 0], pitch: { a: '#1f6b52', b: '#2b8262', c: '#d9b25a', d: '#a83236', line: '#f3dfae', kind: 1 },
    sky: { top: '#130c22', mid: '#2c1534', low: '#4a1f3c', sun: '#000000', sunDir: [0, 1, 0], sunR: 0, cloud: '#000000', clouds: 0 }, board: '#5a2f26', fence: '#d9b25a', op: 0.35, ads: ['ZUM LÜGNER', 'HIER WIRD NIE BESCHISSEN', 'ANSCHREIBEN VERBOTEN', 'EHRLICHES BIER', 'WER LÜGT, ZAHLT'] },
  bad: { sunC: [1.1, 1.05, 0.94], shade: '#3f6f8f', fog: '#c5e6e2', fogR: [80, 320], light: [0.62, 0.9, -0.5], big: [0.62, -0.78, 0.48, 1], pitch: { a: '#63aca6', b: '#3f8a8a', c: '#e07a4a', d: '#f0e2c0', line: '#f6f3e6', kind: 2 },
    sky: { top: '#3f86bd', mid: '#8fc7d6', low: '#f2ead0', sun: '#fff7d8', sunDir: [0.55, 0.62, -0.5], sunR: 0.09, cloud: '#fffaf0', clouds: 1 }, board: '#ffffff', fence: '#ffffff', op: 0.3, ads: ['FREIBAD SÜD'] },
};

// ---------- Motive auf dem Boden: Rot = Fläche 2, Grün = Akzent, Blau = Hell ----------
function artTexture(id, F) {
  const tile = id === 'bad', k = tile ? 4 : 1024 / (2 * F.L), W = Math.round(2 * F.L * k), H = Math.round(2 * F.W * k), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
  const R = '#f00', Gr = '#0f0', Bl = '#00f', K = '#000', at = (px, pz, rot, s, fn) => { x.save(); x.translate((px + F.L) * k, (pz + F.W) * k); x.rotate(rot); x.scale(k * s, k * s); fn(); x.restore(); }, P = (col, fn) => { x.fillStyle = col; x.beginPath(); fn(); x.fill(); };
  if (id === 'bad') { // zwei Karpfen umkreisen sich, dazu Wellenkante
    const koi = (px, pz, r, s) => at(px, pz, r, s, () => {
      const B = [[-5.2, 0.4], [-3.2, -0.55], [-1, -1.35], [1.4, -1.5], [3.4, -0.9], [4.4, 0]];
      P(R, () => { x.moveTo(-4.4, 0.1); x.quadraticCurveTo(-6.6, -2.8, -8, -2.4); x.quadraticCurveTo(-7, -0.4, -6.2, 0.2); x.quadraticCurveTo(-7.4, 1.4, -7.6, 2.8); x.quadraticCurveTo(-5.6, 2.4, -4.2, 0.6); }); P(R, () => { x.moveTo(1.6, -1.2); x.quadraticCurveTo(0.4, -3.6, -1.6, -3.7); x.quadraticCurveTo(-0.8, -2.2, -0.6, -1); }); P(R, () => { x.moveTo(2, 1.1); x.quadraticCurveTo(1, 3.4, -1.2, 3.8); x.quadraticCurveTo(-0.6, 2, -0.2, 1); });
      P(Bl, () => { x.moveTo(...B[0]); x.bezierCurveTo(-3, -1.2, 0, -2.1, 2.6, -1.4); x.quadraticCurveTo(4.6, -0.7, 4.8, 0.1); x.quadraticCurveTo(4.4, 1.1, 2.4, 1.5); x.bezierCurveTo(-0.4, 2, -3.4, 1.2, -5.2, 0.4); });
      P(Gr, () => x.ellipse(2.5, -0.4, 1.2, 0.95, 0.1, 0, 7)); P(Gr, () => x.ellipse(-0.6, 0.35, 1.5, 0.95, 0.4, 0, 7)); P(Gr, () => x.ellipse(-3, -0.1, 0.9, 0.5, 0.2, 0, 7)); P(K, () => { x.arc(3.6, -0.75, 0.24, 0, 7); x.arc(3.6, 0.75, 0.24, 0, 7); });
      x.strokeStyle = R; x.lineWidth = 0.22; for (let a = -3; a < 2; a++) { x.beginPath(); x.arc(a, 0.1, 0.8, -1.1, 1.1); x.stroke(); } x.beginPath(); x.moveTo(4.4, -0.5); x.lineTo(5.6, -1.3); x.moveTo(4.4, 0.6); x.lineTo(5.6, 1.4); x.stroke(); });
    const s = F.W / 9.5 * 0.86, r = Math.min(F.L * 0.42, 8 * s); koi(r * 0.95, -F.W * 0.34, 0.35 + Math.PI, s); koi(-r * 0.95, F.W * 0.34, 0.35, s);
    x.strokeStyle = R; x.lineWidth = 1.6; for (const z of [2.4, 5, H - 5, H - 2.4]) { x.beginPath(); for (let q = 0; q <= W; q += 1) x.lineTo(q, z + Math.sin(q * 0.42 + z) * 1.5); x.stroke(); }
  } else if (id === 'dach') { // zwei Tauben mit Krone, dazu Strahlen
    at(0, 0, 0, 1, () => { for (let a = 0; a < 18; a += 2) P(R, () => { x.moveTo(0, 0); x.arc(0, 0, F.L * 1.3, a / 18 * 6.283 + 0.1, (a + 1) / 18 * 6.283 + 0.1); }); });
    const bird = (px, pz, rot, s) => at(px, pz, rot, s, () => {
      P(Gr, () => { x.moveTo(-6.4, 5.6); x.bezierCurveTo(-5.6, 1.2, -4.4, -0.8, -2.6, -2.2); x.bezierCurveTo(-2.4, -5.4, 0.2, -6.4, 2.2, -5.4); x.bezierCurveTo(4, -4.6, 3.9, -2.6, 3.2, -1.4); x.bezierCurveTo(4.6, 0.6, 5.4, 3.2, 5.4, 5.6); });
      P(Bl, () => { x.moveTo(3.3, -4.2); x.lineTo(6, -3); x.lineTo(3.4, -2.6); }); P(Bl, () => x.ellipse(3.1, -4.1, 0.6, 0.36, 0.4, 0, 7)); P(Bl, () => x.arc(1.3, -4, 0.72, 0, 7)); P(K, () => x.arc(1.42, -3.95, 0.34, 0, 7));
      x.strokeStyle = R; x.lineWidth = 0.34; for (let q = 0; q < 6; q++) { x.beginPath(); for (let a = -4; a <= 4; a++) { const X = 0.4 + a * (0.55 + q * 0.1), Y = -1.2 + q * 0.85 + Math.abs(a) * 0.05; x.moveTo(X + 0.42, Y); x.arc(X, Y, 0.42, 0, 3.1416); } x.stroke(); }
      P(Bl, () => { x.moveTo(-1.7, -6); x.lineTo(-2.1, -8.4); x.lineTo(-0.7, -7.2); x.lineTo(0.3, -9.1); x.lineTo(1.3, -7.4); x.lineTo(2.9, -8.6); x.lineTo(2.6, -6.2); x.quadraticCurveTo(0.4, -7, -1.7, -6); }); });
    const s = F.W / 9.5 * 0.92; bird(F.L * 0.5, 0, Math.PI / 2, s); bird(-F.L * 0.5, 0, -Math.PI / 2, s); at(0, 0, 0, 1, () => P(K, () => x.arc(0, 0, Math.min(F.W * 0.3, 3.4), 0, 7)));
  } else { // Kartenrückseite
    const l = (q, w, col, rr) => { x.strokeStyle = col; x.lineWidth = w * k; x.beginPath(); x.roundRect(q * k, q * k, W - 2 * q * k, H - 2 * q * k, rr * k); x.stroke(); }; l(1.1, 0.12, Gr, F.R - 1); l(1.55, 0.05, Gr, F.R - 1.3);
    at(0, 0, 0, 1, () => { for (let a = 0; a < 24; a++) P(a % 2 ? R : K, () => { x.moveTo(0, 0); x.arc(0, 0, F.W * 0.78, a / 24 * 6.283, (a + 1) / 24 * 6.283); }); }); x.strokeStyle = Gr; at(0, 0, 0, 1, () => { x.lineWidth = 0.1; x.beginPath(); x.arc(0, 0, F.W * 0.78, 0, 7); x.stroke(); x.lineWidth = 0.05; x.beginPath(); x.arc(0, 0, F.W * 0.82, 0, 7); x.stroke(); });
    const suit = { h: s => { x.moveTo(0, 0.9 * s); x.bezierCurveTo(-1.5 * s, -0.2 * s, -0.8 * s, -1.2 * s, 0, -0.45 * s); x.bezierCurveTo(0.8 * s, -1.2 * s, 1.5 * s, -0.2 * s, 0, 0.9 * s); }, d: s => { x.moveTo(0, -s); x.quadraticCurveTo(0.25 * s, -0.25 * s, 0.75 * s, 0); x.quadraticCurveTo(0.25 * s, 0.25 * s, 0, s); x.quadraticCurveTo(-0.25 * s, 0.25 * s, -0.75 * s, 0); x.quadraticCurveTo(-0.25 * s, -0.25 * s, 0, -s); }, s: s => { x.moveTo(0, -s); x.bezierCurveTo(1.6 * s, 0.1 * s, 0.7 * s, 0.9 * s, 0.1 * s, 0.35 * s); x.lineTo(0.35 * s, 0.95 * s); x.lineTo(-0.35 * s, 0.95 * s); x.lineTo(-0.1 * s, 0.35 * s); x.bezierCurveTo(-0.7 * s, 0.9 * s, -1.6 * s, 0.1 * s, 0, -s); } };
    const S = F.W * 0.2; for (const [px, pz, r, q, col] of [[F.L * 0.56, 0, Math.PI / 2, 's', Gr], [-F.L * 0.56, 0, -Math.PI / 2, 'h', Bl]]) at(px, pz, r, 1, () => P(col, () => suit[q](S * 1.35))); for (const [a, b, q, col] of [[1, 1, 'd', Bl], [-1, -1, 'd', Bl], [1, -1, 's', Gr], [-1, 1, 'h', Bl]]) at(a * F.L * 0.28, b * F.W * 0.66, b > 0 ? 0 : Math.PI, 1, () => P(col, () => suit[q](S * 0.5)));
  }
  const t = new THREE.CanvasTexture(c); if (tile) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; } t.anisotropy = 8; t.flipY = false; return t;
}

function neon(txt, w, h, col) { // leuchtende Röhrenschrift mit Schein
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext('2d'); let s = c.height * 0.62; x.font = s + 'px Druck, Impact, sans-serif'; const m = x.measureText(txt).width; if (m > 860) s *= 860 / m; x.font = s + 'px Druck, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.shadowColor = col; x.strokeStyle = col; for (const [b, l] of [[60, 14], [30, 10], [12, 8]]) { x.shadowBlur = b; x.lineWidth = l; x.strokeText(txt, 512, c.height / 2 + s * 0.04); } x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = 3.5; x.strokeText(txt, 512, c.height / 2 + s * 0.04);
  const t = new THREE.CanvasTexture(c); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: t }, uK: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D uT; uniform float uK; varying vec2 vUv; void main(){ vec4 c=texture2D(uT,vUv); gl_FragColor=vec4(c.rgb*c.a*uK*1.15,1.); }' }));
}

function track(F, off, steps = 7) { // Umlaufende Linie mit runden Ecken, im Uhrzeigersinn
  const P = [], R = F.R + off, cx = F.L - F.R, cz = F.W - F.R;
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= steps; k++) { const a = (a0 + k / steps) * Math.PI / 2; P.push([sx * cx + Math.cos(a) * R, sz * cz + Math.sin(a) * R]); }
  return P;
}
function strip(P, y0, y1, skip, uvScale = 1) { // senkrechtes Band entlang der Linie
  const p = [], uv = [], n = []; let u = 0;
  for (let k = 0; k < P.length; k++) {
    const a = P[k], b = P[(k + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) continue;
    const segs = skip(a, b) || [[0, 1]];
    for (const [s, e] of segs) {
      const A = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], C = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e], us = (u + l * s) * uvScale, ue = (u + l * e) * uvScale;
      p.push(A[0], y0, A[1], C[0], y0, C[1], C[0], y1, C[1], A[0], y0, A[1], C[0], y1, C[1], A[0], y1, A[1]);
      const nx = -(C[1] - A[1]) / l, nz = (C[0] - A[0]) / l; for (let q = 0; q < 6; q++) n.push(nx, 0, nz);
      uv.push(us, y0 * uvScale, ue, y0 * uvScale, ue, y1 * uvScale, us, y0 * uvScale, ue, y1 * uvScale, us, y1 * uvScale);
    } u += l;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}

function adTexture(L) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const x = c.getContext('2d');
  const cols = [['#c94a2c', '#f6ead2'], ['#2b2540', '#e0b14a'], ['#e0b14a', '#2b2540'], ['#2f5f9e', '#f6ead2'], ['#efe2c4', '#8a2f3a']];
  const W = []; x.font = '900 96px Druck, Impact, sans-serif'; for (const a of L.ads) W.push(x.measureText(a).width + 90); const tot = W.reduce((a, b) => a + b, 0);
  for (const row of [0, 1]) { let u = 0; for (let k = 0; k < L.ads.length; k++) { const i = row ? (k + 2) % L.ads.length : k, w = W[i] / tot * 2048; x.fillStyle = cols[i][0]; x.fillRect(u, row * 128, w + 1, 128); x.save(); x.beginPath(); x.rect(u, row * 128, w, 128); x.clip(); x.fillStyle = cols[i][1]; x.textAlign = 'center'; x.textBaseline = 'middle'; x.translate(u + w / 2, row * 128 + 68); x.scale(2048 / tot, 1); x.fillText(L.ads[i], 0, 0); x.restore(); u += w; } }
  for (let q = 0; q < 900; q++) { x.fillStyle = `rgba(${q % 2 ? '30,20,50' : '255,240,215'},${0.05 + Math.random() * 0.1})`; x.fillRect(Math.random() * 2048, Math.random() * 256, 20 + Math.random() * 120, 1 + Math.random() * 3); } x.fillStyle = 'rgba(30,20,50,.45)'; for (let q = 0; q < 2048; q += 128) x.fillRect(q, 0, 3, 256);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function adMat(tex, shade) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: { value: tex }, uFogC: G.uFogC, uFogR: G.uFogR, uSunC: G.uSunC, uShade: G.uShade, uK: { value: shade ? 1 : 0 }, uSunW: G.uSunW }, vertexShader: 'uniform vec3 uSunW; uniform float uK; varying float vS; varying vec2 vUv; varying float vD; void main(){ vS=uK*step(dot(normal,uSunW)*-1.,.05); vUv=uv; vec4 m=modelViewMatrix*vec4(position,1.); vD=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform sampler2D uT; uniform vec3 uFogC,uSunC,uShade; uniform vec2 uFogR; varying vec2 vUv; varying float vD,vS; void main(){ vec3 c=texture2D(uT,vUv).rgb; c*=mix(uSunC,uShade*1.2,vS);  gl_FragColor=vec4(mix(c,uFogC,smoothstep(uFogR.x,uFogR.y,vD)),1.); }' });
}
export function textPlane(txt, w, h, bg, fg, size = 110) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 512, c.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const L = txt.split('\n'); x.font = size + 'px Druck, Impact, sans-serif'; const m = Math.max(...L.map(t => x.measureText(t).width)); if (m > 470) { size *= 470 / m; x.font = size + 'px Druck, Impact, sans-serif'; } L.forEach((t, k) => x.fillText(t, 256, c.height / 2 + (k - (L.length - 1) / 2) * size * 1.12 + size * 0.05));
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), adMat(new THREE.CanvasTexture(c)));
}

export function buildArena(id, F, low) {
  const L = LOOK[id], root = new THREE.Group(), g = new Geo(), an = []; const rnd = (s => () => (s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(F.L * 7 + id.length * 91);
  G.uShade.value.set(L.shade); G.uSunC.value.setRGB(...L.sunC); G.uSunW.value.set(...L.light).normalize(); { const [a, b, o, w] = L.big, l = Math.hypot(a, b); G.uBig.value.set(a / l, b / l, o > 50 ? o : o * F.W, w); } G.uFogC.value.set(L.fog); G.uFogR.value.set(...L.fogR);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat(L.sky)); sky.frustumCulled = false; sky.renderOrder = -10; root.add(sky);
  const pg = new THREE.PlaneGeometry(1, 1); pg.setAttribute('col', new THREE.Float32BufferAttribute(new Float32Array(16).fill(1), 4));
  const shp = new THREE.Shape(track(F, 0.35, 8).map(p => new THREE.Vector2(p[0], -p[1]))), pgeo = new THREE.ShapeGeometry(shp); pgeo.setAttribute('col', new THREE.Float32BufferAttribute(new Float32Array(pgeo.attributes.position.count * 4).fill(1), 4));
  const pitch = new THREE.Mesh(pgeo, pitchMat(F, L.pitch, artTexture(id, F))); pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; root.add(pitch);

  // Banden und Zaun, Lücke an den Toren
  const pool = id === 'bad';
  const gap = (a, b) => { if (Math.abs(a[0] - b[0]) > 0.5 || Math.abs(a[0]) < F.L) return null; const l = Math.abs(b[1] - a[1]), m = l / 2, h = F.gw / l; return m > F.gw ? [[0, 0.5 - h], [0.5 + h, 1]] : null; };
  const T0 = track(F, 0.06), tex = adTexture(L), per = 2 / (2 * Math.PI * F.R + 4 * (F.L + F.W - 2 * F.R));
  const adg = strip(T0, 0.06, 0.92, gap), uv = adg.attributes.uv; const rep = Math.max(2, Math.round(1 / (per * 26))); for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * rep * per / 2, uv.getY(k) > 0.5 ? 1 : 0.5);
  if (!pool) root.add(new THREE.Mesh(adg, adMat(tex, L.shade)));
  const bandGeo = strip(track(F, 0.3), 0, 0.98, gap); const nIdx = bandGeo.attributes.position.count; bandGeo.setAttribute('col', new THREE.Float32BufferAttribute(Array.from({ length: nIdx * 4 }, (_, k) => [...new THREE.Color(L.board).toArray(), 0][k % 4]), 4));
  const bm = inkMat(); bm.side = THREE.DoubleSide; if (!pool) root.add(new THREE.Mesh(bandGeo, bm));
  const TR = track(F, 0.06), TR2 = track(F, 0.3); { // Oberkante
    const p = [], n = [], c = [], cc = new THREE.Color(L.board); const q = (a, b, y) => { p.push(a[0], y, a[1]); n.push(0, 1, 0); c.push(cc.r, cc.g, cc.b, 0); };
    for (let k = 0; k < TR.length; k++) { const a = TR[k], b = TR[(k + 1) % TR.length], a2 = TR2[k], b2 = TR2[(k + 1) % TR.length]; const S = gap(a, b) || [[0, 1]]; for (const [s, e] of S) { const m = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; const A = m(a, b, s), Bb = m(a, b, e), A2 = m(a2, b2, s), B2 = m(a2, b2, e); for (const v of [A, A2, B2, A, B2, Bb]) q(v, 0, 0.95); } }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); tg.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); tg.setAttribute('col', new THREE.Float32BufferAttribute(c, 4)); const m2 = inkMat(); m2.side = THREE.DoubleSide; if (!pool) root.add(new THREE.Mesh(tg, m2));
  }
  const fence = new THREE.Mesh(strip(track(F, 0.18), 0.95, 4.2, (a, b) => { const s = gap(a, b); return s && null; }), netMat(L.fence, 0.36, 0.035, true, 9, L.op)); fence.renderOrder = 5; if (!pool) root.add(fence);
  if (!pool) { const P = track(F, 0.18), step = 4.2; let acc = 0; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (acc < l) { const x = a[0] + (b[0] - a[0]) * acc / l, z = a[1] + (b[1] - a[1]) * acc / l; if (!(Math.abs(x) > F.L && Math.abs(z) < F.gw + 0.3)) g.add(prim.cyl(0.05, 0.05, 4.25, 6), L.fence, [x, 0, z]); acc += step; } acc -= l; } }
  // Tore
  const nets = [];
  for (const sx of [-1, 1]) {
    const x = sx * F.L, c = '#fffdf2', d = 1.6, y = F.gh;
    for (const z of [-F.gw, F.gw]) { g.add(prim.cyl(0.09, 0.09, y + 0.09, 10), c, [x, 0, z]); g.add(prim.cyl(0.04, 0.04, y * 0.98, 6), TEAMS[sx < 0 ? 0 : 1].color, [x + sx * d, 0, z]); }
    g.add(prim.cyl(0.09, 0.09, F.gw * 2 + 0.18, 10), c, [x, y, -F.gw - 0.09], { r: [Math.PI / 2, 0, 0] }); g.add(prim.cyl(0.04, 0.04, F.gw * 2, 6), TEAMS[sx < 0 ? 0 : 1].color, [x + sx * d, y * 0.98, -F.gw], { r: [Math.PI / 2, 0, 0] });
    g.add(prim.box(d + 0.3, 0.04, F.gw * 2 + 0.3), id === 'bar' ? '#1c6b4b' : L.pitch.b, [x + sx * (d / 2 + 0.1), -0.03, 0]);
    const nm = netMat(id === 'bad' ? '#2f6fb8' : '#fff6e2', 0.24, 0.07, false); const back = new THREE.Mesh(new THREE.PlaneGeometry(F.gw * 2, y, 12, 6), nm); back.geometry.attributes.uv.array.forEach((v, k, a) => { a[k] = v * (k % 2 ? y : F.gw * 2); }); back.position.set(x + sx * d, y / 2, 0); back.rotation.y = -sx * Math.PI / 2;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(F.gw * 2, d), nm); top.geometry.attributes.uv.array.forEach((v, k, a) => { a[k] = v * (k % 2 ? d : F.gw * 2); }); top.rotation.set(-Math.PI / 2, 0, Math.PI / 2); top.position.set(x + sx * d / 2, y, 0);
    const grp = [back, top]; for (const z of [-F.gw, F.gw]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(d, y), nm); s.geometry.attributes.uv.array.forEach((v, k, a) => { a[k] = v * (k % 2 ? y : d); }); s.position.set(x + sx * d / 2, y / 2, z); grp.push(s); }
    grp.forEach(m => { m.renderOrder = 4; root.add(m); }); nets.push(nm);
  }
  // Flutlicht und Anzeigetafel
  const beams = []; if (id !== 'bad') for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    if (id === 'bar') continue; const x = sx * (F.L + 3.2), z = sz * (F.W + 6.4), y = 13; g.add(prim.cyl(0.16, 0.24, y, 8), INK, [x, 0, z]); const ry = Math.atan2(-x, -z); g.add(prim.box(3.4, 1.9, 0.4), INK, [x, y + 0.6, z], { r: [0.45, ry, 0] });
    for (let a = -1; a <= 1; a++) for (let b = 0; b < 2; b++) g.add(prim.ball(0.4, 10, 8), '#fff6cf', [x + Math.cos(ry) * a * 1.05 + Math.sin(ry) * 0.28, y + 0.2 + b * 0.85, z - Math.sin(ry) * a * 1.05 + Math.cos(ry) * 0.28], { em: 1, s: [1, 1, 0.5] });
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat('#ffdf9a', 0.75)); gl.position.set(x, y + 0.6, z); gl.scale.setScalar(11); gl.renderOrder = 6; gl.frustumCulled = false; root.add(gl);
    const len = Math.hypot(x * 0.75, y, z * 0.9), bm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 5.5, len, 18, 1, true), beamMat('#ffd9a0', 0.3)); const from = new THREE.Vector3(x, y + 0.6, z), to = new THREE.Vector3(x * 0.25, 0, z * 0.1); bm2.position.copy(from).add(to).multiplyScalar(0.5); bm2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize()); bm2.renderOrder = 6; root.add(bm2);
  }
  const bc = document.createElement('canvas'); bc.width = 512; bc.height = 200; const bt = new THREE.CanvasTexture(bc), bmat = adMat(bt), boardS = { v: '' };
  const drawBoard = (a, b, big) => { const k = a + ':' + b + big; if (boardS.v === k) return; boardS.v = k; const x = bc.getContext('2d'); x.fillStyle = '#140f2e'; x.fillRect(0, 0, 512, 200); x.textAlign = 'center'; x.textBaseline = 'middle'; if (big) { x.fillStyle = big; x.fillRect(0, 0, 512, 200); x.fillStyle = '#fff6e2'; x.font = '150px Druck, Impact'; x.fillText('TOR!', 256, 110); } else { x.fillStyle = TEAMS[0].color; x.fillRect(14, 14, 200, 172); x.fillStyle = TEAMS[1].color; x.fillRect(298, 14, 200, 172); x.fillStyle = '#fff6e2'; x.font = '140px Druck, Impact'; x.fillText(a, 114, 108); x.fillText(b, 398, 108); x.fillText(':', 256, 96); } x.fillStyle = 'rgba(20,15,46,.35)'; for (let q = 0; q < 200; q += 5) x.fillRect(0, q, 512, 1.6); bt.needsUpdate = true; };
  drawBoard(0, 0, ''); let bigT = 0; for (const sx of [-1, 1]) { const w = Math.min(9, F.W * 0.8), m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.39), bmat), x = sx * (F.L + (id === 'bar' ? 5.2 : 4.4)), y = 7.4; m.position.set(x - sx * 0.26, y, 0); m.rotation.y = -sx * Math.PI / 2; root.add(m); g.add(prim.box(0.4, w * 0.39 + 0.5, w + 0.5), INK, [x, y, 0]); for (const z of [-w * 0.36, w * 0.36]) g.add(prim.box(0.3, y, 0.3), INK, [x + sx * 0.1, y / 2 - 0.3, z]); }
  an.push((t, dt, b) => { if (!b) return; if (b.goal) { bigT = 2.6; boardS.c = b.team; } bigT -= dt; if (b.score) drawBoard(b.score[0], b.score[1], bigT > 0 && Math.sin(t * 14) > -0.3 ? TEAMS[boardS.c || 0].color : ''); });
  // Strafbank
  g.add(prim.box(6.4, 0.12, 0.7), '#d99a55', [0, 0.42, -(F.W + 1.75)]); for (const x of [-2.8, 2.8]) g.add(prim.box(0.14, 0.42, 0.6), INK, [x, 0.21, -(F.W + 1.75)]);
  g.add(prim.box(6.8, 0.05, 1.8), '#6b5a7a', [0, 0.0, -(F.W + 1.7)]);
  { const s = textPlane('SÜNDERBANK', 3.4, 0.6, '#ffc93c', INK, 90); s.position.set(0, 1.5, -(F.W + 2.3)); root.add(s); g.add(prim.box(0.08, 1.5, 0.08), INK, [-1.5, 0.75, -(F.W + 2.34)]); g.add(prim.box(0.08, 1.5, 0.08), INK, [1.5, 0.75, -(F.W + 2.34)]); }

  ({ dach, bar, bad })[id](g, F, root, an, rnd, low);
  fans(id, F, root, an, rnd, low, g);
  const stat = g.mesh(1.6, { recv: true }); root.add(stat);
  return { root, pitch, nets, look: L, update(t, dt, ball) { for (const f of an) f(t, dt, ball); }, dispose() { root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.uniforms.uT) o.material.uniforms.uT.value.dispose(); if (o.material.uniforms.uArt) o.material.uniforms.uArt.value.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); } };
}

// Publikum: ein Netz, viele Kopien. Hüpft bei Toren und schaut dem Ball nach.
function fans(id, F, root, an, rnd, low, g) {
  const P = [], step = low ? 1.9 : 1.15, rows = id === 'bad' ? 1 : 2, y0 = id === 'bad' ? poolH(F) + 0.05 : 0.3, off = id === 'bad' ? 0.62 : 2.7;
  for (const s of [-1, 1]) for (let r = 0; r < rows; r++) {
    const z = s * (F.W + off + r * 1.25), y = y0 + (id === 'bad' ? 0 : 0.35 + r * 0.65);
    for (let x = -F.L + 1 + r * 0.5; x < F.L - 0.5; x += step) { if (s < 0 && Math.abs(x) < 4.6 && id !== 'bad') continue; if (rnd() < (id === 'bad' ? 0.34 : 0.2)) continue; P.push({ x: x + (rnd() - 0.5) * 0.3, y, z, r: s > 0 ? Math.PI : 0, p: rnd() * 6.28, s: 1.12 + rnd() * 0.22, w: (rnd() - 0.5) * 0.4, c: rnd() < 0.42 ? TEAMS[0].color : rnd() < 0.72 ? TEAMS[1].color : ['#ffc93c', '#fff6e2', '#37cfc0', '#ff8fc0'][Math.floor(rnd() * 4)], e: rnd() }); }
    if (id !== 'bad') { const seg = s < 0 ? [[-F.L + 0.4, -4.4], [4.4, F.L - 0.4]] : [[-F.L + 0.4, F.L - 0.4]]; for (const [a, b] of seg) g.add(prim.box(b - a, 0.35 + r * 0.65, 1.2), id === 'bar' ? ['#5a2430', '#7a3a3a'][r] : ['#6a4a5a', '#7a5a68'][r], [(a + b) / 2, (0.35 + r * 0.65) / 2, z]); }
  }
  if (id === 'bad') for (const sx of [-1, 1]) for (let z = -F.W + F.R; z < F.W - F.R + 0.5; z += step) { if (rnd() < 0.4) continue; P.push({ x: sx * (F.L + off), y: y0, z, r: -sx * Math.PI / 2, p: rnd() * 6.28, s: 1.12 + rnd() * 0.22, w: (rnd() - 0.5) * 0.4, e: rnd() }); }
  const sit = id === 'bad', b = new Geo(), sk = new Geo(), pa = new Geo(), ha = new Geo();
  b.add(prim.lathe([[0.02, 0.02], [0.19, 0.05], [0.17, 0.3], [0.21, 0.55], [0.17, 0.64], [0.07, 0.68]], 8, false), '#ffffff', [0, 0, 0], { s: [1.12, 1, 0.75] });
  for (const s of [-1, 1]) {
    b.add(prim.pill(0.12, 0.2, 0.13, 0.05, 1), '#ffffff', [s * 0.25, 0.52, 0.02], { r: [-0.3, 0, s * 0.25] }); sk.add(prim.pill(0.075, 0.26, 0.08, 0.035, 1), '#ffffff', [s * 0.29, 0.36, 0.08], { r: [-0.5, 0, s * 0.12] }); sk.add(prim.pill(0.07, 0.07, 0.24, 0.03, 1), '#ffffff', [s * 0.24, 0.24, 0.25], { r: [0.1, -s * 0.4, 0] });
    pa.add(prim.pill(0.17, 0.16, 0.46, 0.07, 1), '#ffffff', [s * 0.12, 0.07, 0.22]); if (sit) { sk.add(prim.pill(0.095, 0.5, 0.1, 0.045, 1), '#ffffff', [s * 0.13, -0.2, 0.43], { r: [0.1, 0, 0] }); pa.add(prim.pill(0.11, 0.09, 0.25, 0.035, 1), '#ffffff', [s * 0.13, -0.45, 0.49], { r: [0.25, 0, 0] }); } else { sk.add(prim.pill(0.095, 0.4, 0.1, 0.045, 1), '#ffffff', [s * 0.13, -0.13, 0.42]); pa.add(prim.pill(0.11, 0.09, 0.25, 0.035, 1), '#ffffff', [s * 0.13, -0.32, 0.48]); }
  }
  sk.add(prim.cyl(0.055, 0.055, 0.12, 8), '#ffffff', [0, 0.64, 0]); sk.add(prim.pill(0.21, 0.26, 0.22, 0.09, 2), '#ffffff', [0, 0.83, 0.02]); for (const s of [-1, 1]) sk.add(prim.pill(0.04, 0.03, 0.02, 0.009, 2), INK, [s * 0.05, 0.85, 0.13]);
  ha.add(prim.ball(0.135, 8, 5), '#ffffff', [0, 0.91, -0.02], { s: [0.95, 0.75, 1.02] });
  const n = P.length, all = [b, sk, pa, ha].map(q => q.build()), full = new Geo(); for (const q of [b, sk, pa, ha]) { const o0 = full.p.length / 3; for (const a of ['p', 'n', 'o', 'c', 'b', 'w']) for (const v of q[a]) full[a].push(v); for (const v of q.i) full.i.push(v + o0); }
  const M = [...all.map(q => [q, inkMat()]), [full.build(), outlineMat(1.2)]].map(([q, m]) => { const i = new THREE.InstancedMesh(q, m, n); i.frustumCulled = false; root.add(i); return i; }), o = new THREE.Object3D(), c = new THREE.Color();
  const SK = ['#f0c4a0', '#e3a57e', '#c98a62', '#8a5238', '#5a3426'], SH = ['#c94a2c', '#2f5f9e', '#e0b14a', '#efe2c4', '#3f8a6a', '#8a3f6a', '#d98a5a', '#4a4a6a'], PA = ['#2b2540', '#3f5a7a', '#6a4a3a', '#c9b48a', '#7a2f3a'], HA = ['#1f1a2a', '#4a2a1e', '#a8562c', '#d9b86a', '#c94a2c', '#e8e2d6', '#2f5f9e'];
  P.forEach((q, k) => { const p = (a, m) => a[Math.floor(q.e * m) % a.length]; M[0].setColorAt(k, c.set(p(SH, 977))); M[1].setColorAt(k, c.set(p(SK, 761))); M[2].setColorAt(k, c.set(p(PA, 353))); M[3].setColorAt(k, c.set(p(HA, 1231))); });
  let joy = 0, T = 0; an.push((t, dt, bb) => { if (bb && bb.goal) joy = 1; joy *= Math.exp(-dt * 0.45); T += dt; if (T < 0.03) return; T = 0; P.forEach((q, k) => { const w = Math.sin(t * (5 + q.e * 3) + q.p), u = Math.max(0, w) * (0.07 + q.e * 0.07 + joy * 0.6); o.position.set(q.x, q.y + u * (sit ? 0.25 : 1), q.z); const a = q.r + (bb && !sit ? Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(Math.atan2(bb.x - q.x, bb.z - q.z) - q.r), Math.cos(Math.atan2(bb.x - q.x, bb.z - q.z) - q.r)))) : q.w); o.rotation.set(joy * 0.12 * w, a, w * 0.035); o.scale.setScalar(q.s); o.updateMatrix(); for (const m of M) m.setMatrixAt(k, o.matrix); }); for (const m of M) m.instanceMatrix.needsUpdate = true; });
}

function dach(g, F, root, an, rnd, low) {
  const X = F.L + 9, Z = F.W + 8;
  g.add(prim.box(X * 2, 1, Z * 2), '#8a6a78', [0, -0.56, 0]); g.add(prim.box(X * 2 - 1, 40, Z * 2 - 1), '#7a4a94', [0, -21, 0], { em: 0.3 });
  for (const [x, z, w, d] of [[0, Z, X * 2 + 0.6, 0.6], [0, -Z, X * 2 + 0.6, 0.6], [X, 0, 0.6, Z * 2], [-X, 0, 0.6, Z * 2]]) g.add(prim.box(w, 1.1, d), '#b98a78', [x, 0.45, z]);
  // Schornsteine, Lüfter, Treppenhaus, Wasserturm, Schüsseln
  g.add(prim.box(6, 4.2, 4.4), '#b06a55', [-F.L * 0.45, 2, Z - 3]); g.add(prim.box(6.6, 0.4, 5), '#5b4a80', [-F.L * 0.45, 4.2, Z - 3]); g.add(prim.box(1.4, 2.5, 0.12), '#2f7df6', [-F.L * 0.45 + 1, 1.2, Z - 5.26]);
  const wt = [F.L * 0.55, Z - 3.4]; for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) g.add(prim.cyl(0.13, 0.13, 4.2, 6), INK, [wt[0] + a, 0, wt[1] + b]);
  g.add(prim.lathe([[0, 4.1], [2.3, 4.1], [2.3, 7.4], [2.45, 7.4], [0, 9]], 16), '#e2574c', [wt[0], 0, wt[1]], { col: (x, y) => y > 7.3 ? '#5b4a80' : '#a8483c' }); g.add(prim.torus(2.32, 0.07, 22, 5), INK, [wt[0], 5, wt[1]], { r: [Math.PI / 2, 0, 0] }); g.add(prim.torus(2.32, 0.07, 22, 5), INK, [wt[0], 6.4, wt[1]], { r: [Math.PI / 2, 0, 0] });
  for (const [x, z] of [[-X + 3, -4], [-X + 3, 5], [X - 3, -6], [X - 3, 3], [F.L * 0.2, Z - 2.4]]) { g.add(prim.box(1.5, 2.4, 1.1), '#c9604f', [x, 1.1, z]); for (const s of [-0.35, 0.35]) g.add(prim.cyl(0.2, 0.24, 0.6, 8), '#7a3b4a', [x + s, 2.3, z]); }
  for (const [x, z, r] of [[X - 2.6, Z - 3, -2.3], [-X + 2.5, Z - 6, 0.8]]) { g.add(prim.cyl(0.08, 0.1, 1.6, 6), INK, [x, 0, z]); g.add(prim.lathe([[0, 0], [0.6, 0.14], [1.0, 0.45], [0.6, 0.2], [0, 0.06]], 14), '#fff6e2', [x, 1.8, z], { r: [1.1, r, 0] }); }
  // Wäscheleinen
  for (const z of [-Z + 1.4]) { const n = Math.floor(F.L / 5); for (let k = -n; k <= n; k++) { if (Math.abs(k * 5) < 6) continue; g.add(prim.cyl(0.07, 0.07, 3, 6), INK, [k * 5, 0, z]); } }
  const cloth = new Geo(), C = ['#ff5340', '#fff6e2', '#2f7df6', '#ffc93c', '#37cfc0']; for (let k = 0; k < Math.floor(F.L / 1.4); k++) { const x = -F.L + 1 + k * 2.8 * (F.L / (F.L + 1)); if (Math.abs(x) < 6 || x > F.L) continue; const c = C[k % 5]; if (k % 3 === 2) { cloth.add(prim.box(0.8, 0.9, 0.04), c, [x, 2.35, 0]); cloth.add(prim.box(0.3, 1, 0.04), c, [x - 0.24, 1.6, 0]); cloth.add(prim.box(0.3, 1, 0.04), c, [x + 0.24, 1.6, 0]); } else { cloth.add(prim.box(0.8, 1.15, 0.04), c, [x, 2.2, 0]); for (const s of [-1, 1]) cloth.add(prim.box(0.42, 0.34, 0.04), c, [x + s * 0.52, 2.6, 0], { r: [0, 0, -s * 0.5] }); } }
  g.add(prim.box(F.L * 2, 0.03, 0.03), INK, [0, 2.85, -Z + 1.4]); if (cloth.p.length) { const m = cloth.mesh(0.8); m.position.set(0, 0, -Z + 1.4); root.add(m); an.push(t => { m.rotation.x = Math.sin(t * 1.4) * 0.05; }); }
  // Skyline
  for (let k = 0; k < (low ? 26 : 44); k++) { const a = k / 44 * 6.283 * (low ? 1.7 : 1) + rnd() * 0.1, r = 70 + rnd() * 95, w = 12 + rnd() * 16, d = 10 + rnd() * 12, h = 22 + rnd() * 34, x = Math.cos(a) * r, z = Math.sin(a) * r; g.add(prim.box(w, h, d), ['#8a5a78', '#6a4a7a', '#a8687a', '#574070', '#7a5080'][k % 5], [x, h / 2 - 30, z], { em: 0.3, r: [0, Math.floor(rnd() * 2) * 0.4, 0] }); if (k % 3 === 0) g.add(prim.box(3, 3, 3), '#7a4a86', [x, h - 29, z]); }
  // Fernsehturm
  g.add(prim.lathe([[2.4, -30], [1.1, 20], [1.0, 42]], 10), '#8f63ae', [-120, 0, -45]); g.add(prim.ball(6, 16, 12), '#ffd3a0', [-120, 44, -45]); g.add(prim.lathe([[0.8, 49], [0.5, 60], [0.5, 60], [0.15, 78]], 8), '#ff5340', [-120, 0, -45], { col: (x, y) => y > 59 && y < 70 ? '#fff6e2' : '#ff5340' });
  { const nx = F.L * 0.1, nz = Z + 5; const s = neon('BOLZWERK', 26, 5.2, '#ff8a4a'); s.position.set(nx, 12.5, nz); s.rotation.y = Math.PI; root.add(s); const s2 = neon('KIOSK 24H', 15, 3.4, '#38e0ff'); s2.position.set(-F.L * 0.4, 9.5, -Z - 6); root.add(s2); const s3 = neon('DÖNER', 11, 3.6, '#ffd34d'); s3.position.set(F.L * 0.55, 13, -Z - 12); root.add(s3); for (const [x, y, z, w] of [[nx, 6, nz + 0.5, 20], [-F.L * 0.4, 4, -Z - 6.5, 11], [F.L * 0.55, 6, -Z - 12.5, 8]]) for (const k of [-0.4, 0, 0.4]) g.add(prim.box(0.25, 26, 0.25), INK, [x + k * w, y - 10, z]); let fl = 0; an.push(t => { fl = Math.sin(t * 31) > 0.96 && Math.sin(t * 1.7) > 0.4 ? 0.25 : 1; s2.material.uniforms.uK.value = fl; }); }
  // Tauben
  const pg = new Geo(); pg.add(prim.ball(0.22, 8, 6), '#8d8bb0', [0, 0.24, 0], { s: [0.8, 0.75, 1.3] }); pg.add(prim.ball(0.11, 8, 6), '#5a5f94', [0, 0.45, 0.2]); pg.add(prim.box(0.04, 0.03, 0.09), '#ffc93c', [0, 0.44, 0.32]); for (const s of [-1, 1]) pg.add(prim.ball(0.028, 6, 5), '#ff5340', [s * 0.09, 0.47, 0.25], { em: 0.7 });
  const pgeo = pg.build(), n = 14, im = new THREE.InstancedMesh(pgeo, inkMat(), n), il = new THREE.InstancedMesh(pgeo, outlineMat(0.8), n), B = []; for (let k = 0; k < n; k++) B.push({ x: (rnd() - 0.5) * F.L * 2, z: rnd() < 0.5 ? -Z : Z, f: 0, p: rnd() * 9 }); root.add(im, il); im.frustumCulled = il.frustumCulled = false; const o = new THREE.Object3D();
  let scare = 0; an.push((t, dt, b) => { if (b && b.hit) scare = 1; B.forEach((q, k) => { if (scare && Math.abs(q.x - b.x) < 8 && q.f <= 0) q.f = 3.5; if (q.f > 0) q.f -= dt; const u = q.f > 0 ? Math.sin(q.f / 3.5 * 3.14) : 0; o.position.set(q.x + Math.sin(t * 2 + k) * u * 4, 1 + u * 5 + (u ? 0 : Math.max(0, Math.sin(t * 5 + q.p)) * 0.02), q.z * (1 + u * 0.3)); o.rotation.set(u ? 0 : Math.max(0, Math.sin(t * 1.7 + q.p * 3)) * 0.5, (q.z > 0 ? Math.PI : 0) + Math.sin(t * 0.5 + q.p) * 0.8, u * Math.sin(t * 30) * 0.5); o.scale.setScalar(1.5); o.updateMatrix(); im.setMatrixAt(k, o.matrix); il.setMatrixAt(k, o.matrix); }); scare = 0; im.instanceMatrix.needsUpdate = il.instanceMatrix.needsUpdate = true; });
  // Lichterkette
  for (const z of [-F.W - 0.2, F.W + 0.2]) { const m = Math.floor(F.L / 1.1); for (let k = -m; k <= m; k++) { const x = k * 1.0, y = 4.9 - Math.abs(Math.sin(x * 0.374)) * 0.7; if (Math.abs(x) > F.L - F.R) continue; g.add(prim.ball(0.09, 6, 5), ['#ffd34d', '#ff8f6a', '#fff6e2'][((k % 3) + 3) % 3], [x, y, z], { em: 1 }); } }
}

function bar(g, F, root, an, rnd, low) {
  const X = F.L + 7, Z = F.W + 6.5;
  g.add(prim.pill(X * 2, 1.6, Z * 2, 0.7, 6), '#1f6f50', [0, -0.86, 0]); g.add(prim.pill(X * 2 + 4, 2.4, Z * 2 + 4, 1.1, 6), '#8a4a30', [0, -1.5, 0]); g.add(prim.cyl(10, 14, 40, 14), '#4a2438', [0, -42, 0]);
  g.add(prim.box(400, 1, 400), '#331a30', [0, -42, 0]);
  // Bierkrüge
  const mug = (x, z, s) => { g.add(prim.lathe([[0, 0], [2.1, 0], [2.3, 0.5], [2.1, 1], [2.1, 5.4], [2.25, 5.6]], 16), '#f5a92e', [x, -0.05, z], { s, col: (a, y) => y > 4.4 ? '#fff6e2' : y < 0.9 ? '#ffd98a' : '#f5a92e' }); for (let k = 0; k < 9; k++) { const a = k * 0.7; g.add(prim.ball(0.85, 9, 7), '#fffaf0', [x + Math.cos(a) * 1.4 * s, 5.5 * s, z + Math.sin(a) * 1.4 * s], { s }); } g.add(prim.ball(1.5, 10, 7), '#fffaf0', [x, 5.6 * s, z], { s }); g.add(prim.torus(1.4, 0.32, 14, 8, Math.PI), '#ffd98a', [x + 2.2 * s, 2.9 * s, z], { r: [0, 0, -Math.PI / 2], s: [s, s, s] }); };
  mug(-F.L * 0.55, Z - 2.6, 1); mug(F.L + 3.8, -F.W * 0.75, 0.95);
  // Würfel
  const die = (x, z, s, r) => { const at = [x, s * 0.5 - 0.06, z], c = Math.cos(r), n = Math.sin(r); g.add(prim.pill(s, s, s, s * 0.14, 5), '#fff3dc', at, { r: [0, r, 0] }); const pip = (lx, ly, lz, rot) => g.add(prim.cyl(s * 0.09, s * 0.09, 0.05, 10), '#d92f3a', [x + lx * c + lz * n, at[1] + ly, z - lx * n + lz * c], { r: rot }); const q = s * 0.26, e = s * 0.5; for (const [a, b] of [[-q, -q], [q, q], [-q, q], [q, -q], [-q, 0], [q, 0]]) pip(a, e, b, [0, 0, 0]); for (const [a, b] of [[-q, -q], [q, q], [0, 0]]) { g.add(prim.cyl(s * 0.09, s * 0.09, 0.05, 10), '#d92f3a', [x + a * c + e * n, at[1] + b, z - a * n + e * c], { r: [Math.PI / 2, 0, r] }); g.add(prim.cyl(s * 0.09, s * 0.09, 0.05, 10), '#d92f3a', [x + a * c - e * n, at[1] + b, z - a * n - e * c], { r: [Math.PI / 2, 0, r] }); } };
  die(F.L * 0.5, Z - 3, 3.4, 0.4); die(F.L * 0.5 + 4.2, Z - 2, 2.6, 1.1); die(-F.L - 3.8, -F.W * 0.6, 3, 0.8);
  // Spielkarten, an die Krüge gelehnt und als Fächer
  const card = (x, y, z, r, t, c, s = 1) => { const m = textPlane(t, 3 * s, 4.4 * s, '#fffaf0', c, 230), bk = new Geo(); bk.add(prim.box(3.25 * s, 4.65 * s, 0.06), '#d92f3a', [0, 0, -0.06]); m.add(bk.mesh(1)); m.position.set(x, y, z); m.rotation.set(...r); root.add(m); };
  card(-F.L * 0.1, 2.1, Z - 2.2, [-0.25, Math.PI + 0.15, 0.06], 'A\n♠', INK); card(-F.L * 0.1 + 2.9, 2.0, Z - 2.0, [-0.25, Math.PI - 0.1, -0.1], 'K\n♥', '#d92f3a'); card(-F.L * 0.1 + 5.6, 1.9, Z - 2.1, [-0.25, Math.PI - 0.25, -0.2], '?\n?', '#7a3b9c');
  card(F.L + 4.4, 2, F.W * 0.45, [0, -Math.PI / 2, 0.05], 'Q\n♦', '#d92f3a'); card(-F.L - 4.4, 2, F.W * 0.5, [0, Math.PI / 2, -0.05], 'J\n♣', INK);
  // Kerze, Aschenbecher, Schnapsglas, Chips
  g.add(prim.lathe([[0, 0], [1.5, 0], [1.6, 0.4], [0.9, 0.5], [0.9, 4], [0, 4.1]], 12), '#fff0cf', [-F.L - 4, 0, 0], { col: (x, y) => y < 0.45 ? '#ffc93c' : '#fff0cf' }); const fl = new Geo(); fl.add(prim.lathe([[0, 0], [0.32, 0.35], [0.2, 0.9], [0, 1.6]], 8, false), '#ffd34d', [0, 0, 0], { em: 1 }); const fm = fl.mesh(0); fm.position.set(-F.L - 4, 4.2, 0); root.add(fm); an.push(t => { fm.scale.set(1 + Math.sin(t * 17) * 0.1, 1 + Math.sin(t * 11) * 0.18, 1); fm.rotation.z = Math.sin(t * 6) * 0.12; });
  for (const [x, z, n] of [[F.L + 3.6, 1.5, 6], [F.L + 5.6, 3, 9], [-F.L * 0.8, -Z + 2.6, 7], [F.L * 0.7, -Z + 2.4, 5], [F.L * 0.7 + 2.2, -Z + 2.6, 9]]) for (let k = 0; k < n; k++) g.add(prim.cyl(0.95, 0.95, 0.24, 14), ['#d92f3a', '#fff3dc', '#2f7df6', '#ffc93c'][(k + n) % 4], [x + (rnd() - 0.5) * 0.18, k * 0.25, z + (rnd() - 0.5) * 0.18]);
  // Glocken über den Toren: Treffer lohnt sich
  for (const sx of [-1, 1]) { const b = new Geo(); b.add(prim.lathe([[0.62, 0], [0.5, 0.18], [0.4, 0.6], [0.22, 0.85], [0, 0.92]], 14, false), '#ffc93c', [0, -0.9, 0]); b.add(prim.ball(0.13, 8, 6), INK, [0, -0.94, 0]); b.add(prim.torus(0.12, 0.03, 10, 5), INK, [0, 0.08, 0]); const m = b.mesh(1.1); m.position.set(sx * (F.L + 0.12), F.gh + 1.75, 0); root.add(m); m.userData.bell = 0; g.add(prim.box(0.12, 0.12, 1.6), '#8a4a30', [sx * (F.L + 0.2), F.gh + 1.9, 0]); g.add(prim.box(0.12, 1.9, 0.12), '#8a4a30', [sx * (F.L + 0.2), F.gh + 0.95, -0.75]); g.add(prim.box(0.12, 1.9, 0.12), '#8a4a30', [sx * (F.L + 0.2), F.gh + 0.95, 0.75]); an.push((t, dt, b2) => { if (b2 && b2.bell && Math.sign(b2.bell) === sx) m.userData.bell = 1; m.userData.bell *= Math.exp(-dt * 1.3); m.rotation.x = Math.sin(t * 13) * m.userData.bell * 0.9; }); }
  // Lampe
  g.add(prim.lathe([[7.5, 0], [2.2, 4], [1, 4.4], [1, 5], [0, 5]], 18), '#1f8a6a', [0, 24, 0]); g.add(prim.cyl(6.9, 6.9, 0.2, 18), '#fff2b8', [0, 24.1, 0], { em: 1 }); g.add(prim.cyl(0.15, 0.15, 40, 5), INK, [0, 29, 0]);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(7, X * 0.98, 25, 28, 1, true), beamMat('#ffcf8a', 0.26)); m.position.set(0, 12, 0); m.renderOrder = 6; root.add(m); }
  // Theke mit Flaschen
  const shelf = -Z - 42; g.add(prim.box(130, 60, 3), '#4a2040', [0, -8, shelf - 5]); for (const y of [-6, 6, 17]) { g.add(prim.box(120, 0.8, 5), '#8a4a30', [0, y, shelf]); for (let k = 0; k < (low ? 14 : 26); k++) { const x = -56 + k * (low ? 8.4 : 4.4) + rnd() * 2, h = 5 + rnd() * 3, r = 0.9 + rnd() * 0.5; g.add(prim.lathe([[r, 0], [r, h * 0.55], [r * 0.4, h * 0.72], [r * 0.4, h], [0, h]], 8), ['#37cfc0', '#ff8f6a', '#ffc93c', '#8fd06a', '#d85fa0', '#6a8ff5'][Math.floor(rnd() * 6)], [x, y + 0.4, shelf], { em: 0.45 }); } }
  { const s = neon('ZUM LÜGNER', 58, 12, '#ff4f7a'); s.position.set(0, 30, shelf + 2); root.add(s); }
  // Vier Gäste. Sie schauen dem Ball nach.
  const guest = (x, z, col, hat) => {
    const b = new Geo(); b.add(prim.lathe([[13, -24], [12, -4], [10, 3], [4, 8], [3, 10]], 14, false), col, [0, 0, 0]);
    for (const s of [-1, 1]) { b.add(prim.pill(5, 5, 20, 2.4, 4), col, [s * 10.5, -5, 10], { r: [0.12, -s * 0.35, 0] }); b.add(prim.ball(2.7, 10, 8), '#6b4a7a', [s * 7.2, -3, 19.5], { s: [1.2, 0.75, 1.1] }); }
    const m = b.mesh(1.2), h = new Geo(); h.add(prim.pill(9.4, 10, 9, 4, 5), '#6b4a7a', [0, 4.5, 0]);
    if (hat === 0) { h.add(prim.cyl(8, 8, 0.8, 18), INK, [0, 8, 0]); h.add(prim.cyl(5, 4.6, 6, 16), INK, [0, 8.5, 0]); h.add(prim.cyl(5.05, 5, 1.4, 16), '#d92f3a', [0, 8.8, 0]); }
    if (hat === 1) for (const s of [-1, 1]) h.add(prim.lathe([[1.6, 0], [1.1, 3], [0, 6.5]], 9, false), '#fff0cf', [s * 4, 7, 0], { r: [0, 0, -s * 0.7] });
    if (hat === 2) { h.add(prim.lathe([[5.6, 6], [5, 9.5], [0, 11.4]], 14, false), '#ffc93c', [0, 0, 0]); h.add(prim.pill(10.4, 1.6, 10.4, 0.8), '#d92f3a', [0, 6.6, 0]); }
    if (hat === 3) for (const s of [-1, 1]) h.add(prim.lathe([[2.2, 0], [1.6, 3], [0, 6]], 4), '#8a5a92', [s * 3.2, 7.6, 0], { r: [0, 0, -s * 0.25] });
    h.add(prim.box(3.4, 0.5, 0.6), INK, [0.4, 1.8, 4.5], { r: [0, 0, hat % 2 ? 0.2 : -0.12] }); const head = h.mesh(1.2); const ey = new Geo(); for (const s of [-1, 1]) { ey.add(prim.ball(1.15, 10, 8), '#fff2b8', [s * 2, 5.2, 4.3], { s: [1.1, 0.8, 0.5], em: 1 }); ey.add(prim.box(3, 0.7, 0.8), '#54386a', [s * 2, 6.25, 4.6], { r: [0, 0, s * 0.18] }); } head.add(ey.mesh(0)); const pu = new Geo(); for (const s of [-1, 1]) pu.add(prim.ball(0.5, 8, 6), INK, [s * 2, 5.1, 4.85], { s: [0.8, 1, 0.5] }); const pm = pu.mesh(0); head.add(pm);
    head.position.y = 10.5; m.add(head); m.position.set(x, 0, z); m.rotation.y = Math.atan2(-x, -z); root.add(m); let bl = 0, a = 0, e = 0;
    an.push((t, dt, bb) => { if (!bb) return; const w = Math.atan2(bb.x - x, bb.z - z) - m.rotation.y, wr = Math.atan2(Math.sin(w), Math.cos(w)); a += (Math.max(-0.7, Math.min(0.7, wr)) - a) * Math.min(1, dt * 2.5); e += (Math.max(-0.5, Math.min(0.5, wr - a)) - e) * Math.min(1, dt * 7); head.rotation.set(0.28 + Math.sin(t * 0.9 + x) * 0.03, a, Math.sin(t * 0.6 + z) * 0.05); pm.position.x = e * 1.4; bl = (t * 0.31 + x * 0.1) % 1 < 0.025 ? 0.1 : 1; ey.sc = bl; pm.scale.y = bl; if (bb.goal) m.position.y = 1.2; m.position.y += (0 - m.position.y) * Math.min(1, dt * 3); });
  };
  const gx = X + 17, gz = Z + 17; guest(-gx, 0, '#3f2c66', 0); guest(gx, 0, '#5a2348', 1); guest(-F.L * 0.45, gz, '#2a4a6a', 2); guest(F.L * 0.6, gz + 1, '#3a5a3a', 3);
}

export const poolH = F => Math.max(3.1, F.gh + 0.55);
function ring(F, a, b, y, mat, root) { // waagerechtes Band zwischen zwei Umlauflinien
  const A = track(F, a), Bb = track(F, b), p = [], n = [], c = []; for (let k = 0; k < A.length; k++) { const q = (k + 1) % A.length; for (const v of [A[k], Bb[k], Bb[q], A[k], Bb[q], A[q]]) { p.push(v[0], y, v[1]); n.push(0, 1, 0); c.push(...mat.c, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('col', new THREE.Float32BufferAttribute(c, 4)); const m = inkMat(); m.side = THREE.DoubleSide; root.add(new THREE.Mesh(g, m));
}
export function decal(txt, w, h, col, size = 150) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d'); x.font = '900 ' + size + 'px Druck, Impact, sans-serif'; const m = x.measureText(txt).width; if (m > 490) x.font = '900 ' + size * 490 / m + 'px Druck, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(txt, 256, c.height / 2); x.globalCompositeOperation = 'destination-out'; for (let q = 0; q < 260; q++) { x.globalAlpha = Math.random() * 0.6; x.fillRect(Math.random() * 512, Math.random() * c.height, 2 + Math.random() * 14, 1 + Math.random() * 3); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const m2 = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); m2.uniforms = {}; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m2);
}
function bad(g, F, root, an, rnd, low) {
  const H = poolH(F), X = F.L + 1.7, Z = F.W + 1.7, gapW = (a, b) => { if (Math.abs(a[0] - b[0]) > 0.5 || Math.abs(a[0]) < F.L) return null; const l = Math.abs(b[1] - a[1]), h = F.gw / l; return l / 2 > F.gw ? [[0, 0.5 - h], [0.5 + h, 1]] : null; };
  const wm = tileMat({ a: '#4a9a98', b: '#2f7478', top: '#e8e3cf', h: H }); wm.side = THREE.DoubleSide; root.add(new THREE.Mesh(strip(track(F, 0.1), 0, H, gapW), wm)); const C0 = h => new THREE.Color(h).toArray();
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(F.gw * 2, H - F.gh), wm); m.position.set(s * (F.L + 0.1), (H + F.gh) / 2, 0); m.rotation.y = -s * Math.PI / 2; root.add(m); g.add(prim.box(0.3, H, 0.3), '#2f7478', [s * (F.L + 1.75), H / 2, 0]); const dk = new THREE.Mesh(new THREE.PlaneGeometry(F.gw * 2 + 0.2, F.gh), tileMat({ a: '#2a5f66', b: '#1f4a52', top: '#2a5f66', h: 50 })); dk.position.set(s * (F.L + 1.72), F.gh / 2, 0); dk.rotation.y = -s * Math.PI / 2; root.add(dk); }
  ring(F, 0.02, 0.5, H + 0.06, { c: C0('#f3ecd8') }, root); ring(F, 0.5, 1.5, H + 0.05, { c: C0('#d9cba8') }, root); ring(F, 1.5, 3.2, H + 0.04, { c: C0('#cdb98f') }, root); ring(F, 3.2, 90, H + 0.02, { c: C0('#a9b878') }, root);
  for (let q = 0; q < 2; q++) { const P = track(F, 0.02); const lip = strip(P, H - 0.16, H + 0.06, () => null); const n = lip.attributes.position.count, col = C0('#fbf6e6'); lip.setAttribute('col', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, k) => [...col, 0][k % 4]), 4)); if (!q) { const m = inkMat(); m.side = THREE.DoubleSide; root.add(new THREE.Mesh(lip, m)); } }
  // Lampen, Leitern, Beschriftung
  for (const s of [-1, 1]) { const m = Math.floor((F.L - F.R) / 4.4); for (let k = -m; k <= m; k++) { const x = k * 4.4 + 2.2; if (Math.abs(x) > F.L - F.R) continue; g.add(prim.cyl(0.3, 0.3, 0.08, 16), '#cfd8d2', [x, H * 0.52, s * (F.W + 0.12)], { r: [-s * Math.PI / 2, 0, 0] }); g.add(prim.cyl(0.22, 0.22, 0.1, 16), '#f4f0de', [x, H * 0.52, s * (F.W + 0.12)], { r: [-s * Math.PI / 2, 0, 0], em: 0.5 }); } }
  const T = (t, x, z, w, h, r, y = H * 0.885) => { const d = decal(t, w, h, '#24404a'); d.position.set(x, y, z); d.rotation.y = r; root.add(d); };
  T('TIEF', -F.L * 0.35, F.W + 0.07, 2.4, 0.55, Math.PI); T('2,1 M', F.L * 0.3, F.W + 0.07, 1.8, 0.5, Math.PI); T('NICHT VOM BECKENRAND SCHIESSEN', F.L * 0.28, -F.W - 0.07, 6.6, 0.55, 0); T('2,1 M', -F.L * 0.45, -F.W - 0.07, 1.8, 0.5, 0); for (const s of [-1, 1]) T('SPRINGEN VERBOTEN', s * (F.L + 0.06), -s * (F.gw + (F.W - F.gw) * 0.42), 3, 0.5, -s * Math.PI / 2);
  for (const [x, s] of [[-F.L * 0.62, 1], [F.L * 0.62, -1]]) { const z = s * (F.W + 0.02); for (const d of [-0.36, 0.36]) { g.add(prim.cyl(0.05, 0.05, H + 0.5, 7), '#e6ebe8', [x + d, 0.5, z]); g.add(prim.torus(0.3, 0.05, 10, 6, Math.PI), '#e6ebe8', [x + d, H + 1, z + s * 0.3], { r: [0, Math.PI / 2, 0] }); } for (let k = 0; k < 6; k++) g.add(prim.cyl(0.04, 0.04, 0.72, 6), '#c9d2cf', [x - 0.36, 0.7 + k * 0.45, z], { r: [0, 0, -Math.PI / 2] }); }
  for (const [x, s, c1] of [[-F.L * 0.08, 1, '#d1493a'], [F.L * 0.42, -1, '#e0a63a'], [-F.L * 0.25, -1, '#3f6fa8']]) for (let k = 0; k < 5; k++) g.add(prim.pill(0.2, 1.15, 0.06, 0.025, 2), k % 2 ? '#f6f0dc' : c1, [x + k * 0.2, H - 0.45, s * (F.W + 0.0)]);
  // Sonnenschirme und Liegen
  const par = (x, z, c) => { g.add(prim.cyl(0.1, 0.1, 4.4, 6), '#fff6e2', [x, H - 0.4, z]); const P = prim.lathe([[2.7, 0], [0, 1.2]], 10); g.add(P, c, [x, H + 3.4, z], { col: (a, y, b) => Math.floor((Math.atan2(b, a) + 3.1416) / 0.6284 + 0.01) % 2 ? c : '#fffaf0' }); }, lie = (x, z, r, c) => { g.add(prim.box(0.95, 0.14, 1.7), c, [x, H + 0.15, z], { r: [0, r, 0] }); g.add(prim.box(0.95, 0.12, 0.9), c, [x + Math.sin(r) * 1.1, H + 0.48, z + Math.cos(r) * 1.1], { r: [-0.75, r, 0] }); };
  const C = ['#cf4e36', '#e0a63a', '#3f6fa8', '#c96a86', '#4f9a7a']; for (let k = 0; k < 7; k++) { const x = -F.L + k * F.L / 3; par(x, Z + 3.4 + (k % 2) * 2.5, C[k % 5]); lie(x + 1.6, Z + 2.8 + (k % 2) * 2.5, Math.PI * 0, C[(k + 2) % 5]); if (k % 2) { par(x, -Z - 4.5, C[(k + 1) % 5]); lie(x + 1.8, -Z - 3.6, Math.PI, C[(k + 3) % 5]); } }
  // Pommesbude
  const bx = -F.L * 0.35, bz = -Z - 9; g.add(prim.box(7, 4.2, 4), '#d9a441', [bx, H + 1.8, bz]); g.add(prim.box(5.6, 1.7, 0.2), '#4a2f5a', [bx, H + 2.4, bz + 2]); g.add(prim.box(6.4, 0.2, 1), '#fffaf0', [bx, H + 1.5, bz + 2.4]); for (let k = 0; k < 7; k++) g.add(prim.box(1.02, 0.14, 2), k % 2 ? '#fffaf0' : '#b9402e', [bx - 3.06 + k * 1.02, H + 4, bz + 2.7], { r: [0.4, 0, 0] });
  { const s = textPlane('POMMES', 5.6, 1.3, '#b9402e', '#f6ead2', 200); s.position.set(bx, H + 5.1, bz + 2.05); root.add(s); g.add(prim.box(5.9, 1.6, 0.2), INK, [bx, H + 5.1, bz + 1.93]); }
  // riesige Pommestüte
  const px = F.L * 0.5, pz = -Z - 9; g.add(prim.lathe([[1.5, 0], [2.6, 4], [2.6, 4]], 4), '#ff5340', [px, H - 0.3, pz], { r: [0, 0.785, 0], s: [1, 1, 0.8] }); for (let k = 0; k < 16; k++) g.add(prim.box(0.42, 4.5, 0.42), k % 3 ? '#ffd34d' : '#f7b733', [px + (rnd() - 0.5) * 2.6, H + 3.6 + rnd() * 1.4, pz + (rnd() - 0.5) * 1.8], { r: [(rnd() - 0.5) * 0.4, rnd(), (rnd() - 0.5) * 0.5] }); g.add(prim.ball(1.1, 10, 7), '#fffaf0', [px - 0.4, H + 5.7, pz + 0.6], { s: [1.2, 0.6, 1] });
  // Sprungturm
  const tx = X + 7; for (const s of [-1.6, 1.6]) { g.add(prim.box(0.6, 13, 0.6), '#ece4cf', [tx + 2, H + 6, s]); } for (const [y, l] of [[4, 5], [8, 6.4], [12.4, 7.4]]) { g.add(prim.box(l, 0.35, 3.8), '#ece4cf', [tx, H + y, 0]); g.add(prim.box(l, 0.12, 2.6), '#3f6fa8', [tx - 0.6, H + y + 0.22, 0]); }
  { const cx = -X - 4, cz = -Z - 9, T = []; for (let k = 0; k < 64; k++) { const a = k / 63 * Math.PI * 4.5, y = H + 15 - k / 63 * 13.5; T.push([cx + Math.cos(a) * 5, y, cz + Math.sin(a) * 5, a]); } for (let k = 0; k < 63; k++) { const [x, y, z, a] = T[k]; g.add(prim.cyl(1.25, 1.25, 1.45, 12), k % 8 < 4 ? '#c95a78' : '#e0b04a', [x, y, z], { r: [Math.PI / 2 - 0.06, -a, 0] }); } g.add(prim.cyl(0.6, 0.6, 18, 10), '#fffaf0', [cx, H - 0.5, cz]); g.add(prim.cyl(2.2, 2.2, 0.5, 12), '#2f7df6', [cx, H + 17, cz]); g.add(prim.lathe([[3, 0], [0, 2.2]], 12), '#ff5340', [cx, H + 19.6, cz]); g.add(prim.cyl(0.1, 0.1, 2.6, 6), INK, [cx, H + 17.2, cz]); }
  // Bäume und Badetücher
  for (let k = 0; k < (low ? 16 : 30); k++) { const a = k / (low ? 16 : 30) * 6.283, r = 50 + rnd() * 18, x = Math.cos(a) * (r + 6), z = Math.sin(a) * r, s = 1 + rnd() * 0.8; g.add(prim.cyl(0.5, 0.6, 5, 6), '#9a6440', [x, H - 0.5, z]); g.add(prim.ball(3.6, 9, 7), ['#5a8f5a', '#4a7d55', '#7a9f58'][k % 3], [x, H + 6, z], { s: [s, s * 1.15, s] }); }
  for (let k = 0; k < 12; k++) g.add(prim.box(1.6, 0.05, 3), C[k % 5], [-F.L + rnd() * F.L * 2, H - 0.3, Z + 11 + rnd() * 6], { r: [0, rnd() * 3, 0] });
  // Gummienten: eine riesige im Hintergrund, kleine am Rand
  const duck = new Geo(); duck.add(prim.ball(1, 14, 10), '#e8b838', [0, 0.8, 0], { s: [1, 0.78, 1.3] }); duck.add(prim.ball(0.62, 14, 10), '#e8b838', [0, 1.85, 0.62]); duck.add(prim.ball(0.3, 10, 6), '#ff7a2e', [0, 1.78, 1.2], { s: [1.15, 0.5, 1] }); duck.add(prim.ball(0.36, 8, 6), '#e8b838', [0, 1.35, -1.25], { s: [1, 1, 1.2] }); for (const s of [-1, 1]) { duck.add(prim.ball(0.12, 8, 6), INK, [s * 0.36, 2.02, 1.08]); duck.add(prim.ball(0.5, 9, 7), '#ffc02e', [s * 0.86, 0.95, -0.1], { s: [0.4, 0.75, 1.3] }); }
  const dg = duck.build(), dm = inkMat(), dl = outlineMat(1.2), mk = (x, y, z, s, r) => { const d = new THREE.Group(); d.add(new THREE.Mesh(dg, dm), new THREE.Mesh(dg, dl)); d.position.set(x, y, z); d.scale.setScalar(s); d.rotation.y = r; root.add(d); return d; };
  const big = mk(-X - 15, H - 1, 9, 5, 1.3); mk(X + 1, H, Z + 0.6, 0.7, 3.9); mk(-X - 0.8, H, -Z - 0.8, 0.85, 0.7); let hop = 0;
  an.push((t, dt, b) => { if (b && b.goal) hop = 1; hop *= Math.exp(-dt * 0.9); big.position.y = H - 1 + Math.abs(Math.sin(t * 7)) * hop * 4; big.rotation.z = Math.sin(t * 0.8) * 0.05; if (b) { const w = Math.atan2(b.x - big.position.x, b.z - big.position.z); big.rotation.y += (w - big.rotation.y) * Math.min(1, dt * 1.5); } });
}

// ---------- Dunkle Bühne für Titel und Lobby ----------
export function buildStudio() {
  const root = new THREE.Group(), g = new Geo(), an = []; G.uShade.value.set('#2a2f5c'); G.uFogC.value.set('#090812'); G.uFogR.value.set(26, 60); G.uSunC.value.setRGB(1.02, 0.98, 0.94); G.uSunW.value.set(-0.6, 0.7, -0.2).normalize(); G.uBig.value.set(1, 0, 99, 0); G.uRimA.value.set(1, 0.46, 0.16, 1); G.uRimB.value.set(0.24, 0.62, 1, 1);
  const fm = new THREE.ShaderMaterial({ uniforms: { uTime: G.uTime }, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: `varying vec3 w; uniform float uTime; float ln(float d,float t){ float a=fwidth(d); return 1.-smoothstep(t-a,t+a,abs(d)); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
    void main(){ vec2 p=w.xz; float r=length(p-vec2(1.2,0.)); vec3 c=vec3(.035,.032,.07); float g=n(p*2.)*.5+n(p*vec2(9.,30.))*.5; c+=vec3(.85,.34,.1)*exp(-length((p-vec2(0.,-4.6))*vec2(.5,.36))*1.3)*(.32+.2*g); c+=vec3(.12,.42,.85)*exp(-length((p-vec2(0.,4.6))*vec2(.5,.36))*1.3)*(.36+.2*g); c+=vec3(.75,.95,.9)*exp(-r*.8)*.1;
      float m=ln(r-3.4,.045)+ln(p.x-1.2,.035)*step(3.4,abs(p.y))+ln(r-.16,.1); c=mix(c,vec3(.86,.84,.8),clamp(m,0.,1.)*(.35+.45*g)); c*=1.-smoothstep(9.,20.,length(p)); gl_FragColor=vec4(c+vec3(.02,.018,.035),1.); }` });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), fm); fl.rotation.x = -Math.PI / 2; root.add(fl);
  const wm = new THREE.ShaderMaterial({ uniforms: { uTime: G.uTime }, vertexShader: 'varying vec2 u; void main(){ u=vec2(position.x,position.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform float uTime; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
    void main(){ float b=n(u*vec2(.35,1.4))*.6+n(u*vec2(1.6,6.))*.4; vec3 c=vec3(.03,.026,.06); float l=exp(-abs(u.x+8.5)*.2),r=exp(-abs(u.x-8.5)*.2); c+=vec3(.6,.2,.08)*l*(.22+.45*b)*exp(-max(0.,u.y)*.1); c+=vec3(.07,.27,.62)*r*(.24+.45*b)*exp(-max(0.,u.y)*.1); float s=step(.5,fract((u.x+u.y)*.16+uTime*.02)); c*=.88+.2*s; gl_FragColor=vec4(c,1.); }` });
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(70, 26), wm); wl.position.set(11, 8, 0); wl.rotation.y = -Math.PI / 2; root.add(wl);
  const glow = (x, y, z, sx, sy, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat(c, k)); m.position.set(x, y, z); m.scale.set(sx, sy, 1); m.renderOrder = 6; m.frustumCulled = false; root.add(m); return m; };
  const tube = (x, y, z, w, h, d, c, gc, gs) => { g.add(prim.box(w, h, d), c, [x, y, z], { em: 1 }); glow(x, y, z, gs[0], gs[1], gc, 0.55); };
  tube(6, 4, -12.6, 0.16, 8.4, 0.16, '#ffd9b0', '#ff7a2a', [3.6, 13]); tube(6, 4, 12.6, 0.16, 8.4, 0.16, '#c9ecff', '#2f8fff', [3.6, 13]);
  // Tor aus Leuchtröhren
  const gw = 3.7, gh = 4.7, gx = 7.4; tube(gx, gh / 2, -gw, 0.13, gh, 0.13, '#fffdf0', '#ffb070', [1.9, 7.6]); tube(gx, gh / 2, gw, 0.13, gh, 0.13, '#fffdf0', '#70b8ff', [1.9, 7.6]); tube(gx, gh, 0, 0.13, 0.13, gw * 2, '#fffdf0', '#cfe0d8', [11.5, 1.9]);
  const net = new THREE.Mesh(new THREE.PlaneGeometry(gw * 2, gh), netMat('#7f86b8', 0.42, 0.03, false, 0, 0.28)); net.geometry.attributes.uv.array.forEach((v, k, a) => { a[k] = v * (k % 2 ? gh : gw * 2); }); net.position.set(gx + 0.9, gh / 2, 0); net.rotation.y = -Math.PI / 2; root.add(net);
  root.add(g.mesh(0)); return { root, pitch: { material: { uniforms: {} } }, nets: [], look: LOOK.dach, update() {}, dispose() { G.uRimA.value.w = G.uRimB.value.w = 0; root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } };
}
