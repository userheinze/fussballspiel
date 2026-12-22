// Bühne: Renderer, Kamera, Ball, Effekte. Bekommt pro Bild eine Ansicht der Partie und zeichnet sie.
import { THREE, Geo, prim, inkMat, outlineMat, G, INK } from './gfx.js';
import { buildArena, buildStudio } from './arenas.js';
import { Figure } from './figures.js';
import { SIZES, TEAMS, ABILITIES } from './config.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.toneMapping = THREE.NoToneMapping; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.shadowMap.enabled = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(70, 1, 0.12, 420); this.sun = new THREE.DirectionalLight(0xffffff, 1); this.sun.castShadow = true; this.scene.add(this.sun, this.sun.target);
    this.figs = []; this.balls = []; this.time = 0; this.shake = 0; this.quality = 'auto'; this.scale = 1; this.ft = 16; this.slowT = 0; this.fov = 70; this.evt = { x: 0, z: 0 };
    this.initFx(); this.setQuality('auto');
    // Speedlines: ein Dreieck über dem ganzen Bild, nur sichtbar bei Vollgas
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.lines = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uK: { value: 0 }, uTime: G.uTime, uAs: { value: 1.7 }, uC: { value: new THREE.Color('#fffaf0') } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; uniform float uK,uTime,uAs; uniform vec3 uC; float h(float x){ return fract(sin(x*78.23)*43758.5); } void main(){ vec2 p=vec2(v.x*uAs,v.y); float r=length(p),a=atan(p.y,p.x)*22.; float t=floor(uTime*18.); float i=floor(a),f=abs(fract(a)-.5); float n=h(i+t*7.1); float st=mix(1.75,.8,n)+ (1.-uK)*.7; float w=.06+.4*max(0.,r-st); if(n<.45||r<st||f>w) discard; gl_FragColor=vec4(uC,.8*uK); }' })); this.lines.frustumCulled = false; this.lines.renderOrder = 20; this.lines.visible = false; this.scene.add(this.lines); this.speed = 0;
    this.fwd = new THREE.Vector3(); this.tmp = new THREE.Vector3();
    addEventListener('resize', () => this.resize()); this.resize();
  }
  setQuality(q) {
    this.quality = q; this.auto = q === 'auto'; this.scale = { auto: 1, niedrig: 0.7, mittel: 1, hoch: 1.5 }[q] || 1; this.maxScale = { auto: 1.5, niedrig: 0.7, mittel: 1, hoch: 2 }[q] || 1;
    this.shadow(q === 'niedrig' ? 0 : q === 'hoch' ? 2048 : 1024); G.uFine.value = q === 'niedrig' ? 0 : 1; this.resize();
  }
  shadow(n) { if (this.sh === n) return; this.sh = n; this.sun.castShadow = n > 0; if (n) { this.sun.shadow.mapSize.set(n, n); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } } }
  resize() {
    const w = innerWidth, h = innerHeight, pr = Math.min(this.scale, Math.max(devicePixelRatio || 1, this.quality === 'hoch' ? 1.5 : 1)); this.pr = pr;
    this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); G.uDot.value = Math.max(3.2, 4.6 * pr * Math.max(0.8, h / 900)); G.uInkW.value = cl(900 / h, 0.7, 1.3);
  }
  // Auflösung folgt der Bildrate: runter, wenn es ruckelt, langsam wieder hoch, wenn Luft ist.
  adapt(ms) {
    this.ft += (Math.min(100, ms) - this.ft) * 0.05; if (!this.auto || document.hidden) return; const now = performance.now(); if (now < this.slowT) return;
    if (this.ft > 19.5 && this.scale > 0.55) { this.scale = Math.max(0.55, this.scale * 0.87); this.ft = 16; this.slowT = now + 1500; this.lastDown = now; if (this.scale < 0.8) G.uFine.value = 0; if (this.scale < 0.66) this.shadow(0); this.resize(); }
    else if (this.ft < 17.4 && this.scale < Math.min(this.maxScale, devicePixelRatio || 1) && now - (this.lastDown || -1e5) > 25000) { this.scale = Math.min(this.maxScale, this.scale * 1.12); this.slowT = now + 4000; this.resize(); }
  }
  setArena(id, size) {
    const key = id + size; if (this.akey === key) return; this.akey = key; if (this.arena) { this.scene.remove(this.arena.root); this.arena.dispose(); }
    if (id === 'studio') { this.F = SIZES.kaefig; this.arena = buildStudio(); this.scene.add(this.arena.root); const s = this.sun, c = s.shadow.camera; s.position.set(-24, 28, -8); s.target.position.set(0, 0, 0); s.target.updateMatrixWorld(); c.left = c.bottom = -11; c.right = c.top = 11; c.near = 1; c.far = 80; c.updateProjectionMatrix(); this.arenaId = id; return; }
    this.F = SIZES[size]; this.arena = buildArena(id, this.F, this.quality === 'niedrig'); this.scene.add(this.arena.root);
    const F = this.F, L = this.arena.look.light, s = this.sun; s.position.set(L[0] * 40, L[1] * 40, L[2] * 40); s.target.position.set(0, 0, 0); s.target.updateMatrixWorld(); const m = hyp(F.L, F.W) + 3, c = s.shadow.camera; c.left = -m; c.right = m; c.top = m; c.bottom = -m; c.near = 1; c.far = 110; c.updateProjectionMatrix(); s.shadow.bias = -0.0012; s.shadow.normalBias = 0.03; s.shadow.radius = 1.5;
    this.arenaId = id;
  }
  setPlayers(list) {
    list.forEach((p, i) => { const num = p.kb ? 1 : 2 + [...(p.name || p.id || 'x')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 97, 7), k = p.team + p.head + !!p.kb + num; if (this.figs[i] && this.figs[i].key === k) return; if (this.figs[i]) { this.scene.remove(this.figs[i].root); this.figs[i].dispose(); } this.figs[i] = new Figure(p.team, p.head, !!p.kb, num); this.scene.add(this.figs[i].root); });
    while (this.figs.length > list.length) { const f = this.figs.pop(); this.scene.remove(f.root); f.dispose(); }
  }
  makeBall() {
    const g = new Geo(); g.add(prim.ball(1, 28, 20), '#ffffff'); for (let i = 0; i < g.p.length / 3; i++) { for (let k = 0; k < 3; k++) g.c[i * 4 + k] = g.p[i * 3 + k] * 0.5 + 0.5; g.c[i * 4 + 3] = 2; }
    const grp = new THREE.Group(), geo = g.build(), mat = inkMat(), m = new THREE.Mesh(geo, mat), l = new THREE.Mesh(geo, outlineMat(2)); mat.uniforms.uGloss.value = 1; m.castShadow = true; grp.add(m, l); grp.mat = mat; grp.spinner = m; this.scene.add(grp); grp.last = new THREE.Vector3(); return grp;
  }
  initFx() {
    const N = this.N = 620, g = new Geo(); g.add(prim.box(1, 1, 1), '#ffffff'); const m = inkMat(); this.pm = new THREE.InstancedMesh(g.build(), m, N); this.pm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); this.pm.frustumCulled = false; this.pm.count = 0; this.scene.add(this.pm);
    this.P = []; this.o = new THREE.Object3D(); this.col = new THREE.Color();
    // Schweif
    const T = this.T = 26; this.trails = [0, 1, 2].map(() => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(T * 6), 3)); geo.setAttribute('a', new THREE.BufferAttribute(new Float32Array(T * 2).map((_, i) => 1 - (i >> 1) / (T - 1)), 1)); const ix = []; for (let i = 0; i < T - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(ix); const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color('#ffffff') }, uK: { value: 0 }, uDot: G.uDot }, vertexShader: 'attribute float a; varying float vA; void main(){ vA=a; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 uC; uniform float uK,uDot; varying float vA; void main(){ gl_FragColor=vec4(mix(uC,vec3(1.),vA*vA*.55),vA*uK*.62); }' }); const me = new THREE.Mesh(geo, mat); me.frustumCulled = false; me.renderOrder = 3; this.scene.add(me); return { me, mat, geo, pts: [], k: 0 }; });
    this.ptr = [];
    // Ringe am Boden: eigener Spieler, Stoßwellen
    const ring = (c, w) => { const me = new THREE.Mesh(new THREE.RingGeometry(1 - w, 1, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); me.rotation.x = -Math.PI / 2; me.renderOrder = 2; me.visible = false; this.scene.add(me); return me; };
    this.me = ring('#ffffff', 0.12); this.waves = Array.from({ length: 6 }, () => ({ m: ring('#ffffff', 0.18), t: 9, s: 1 })); this.own = ring('#ffc93c', 0.1); this.drop = Array.from({ length: 3 }, () => ring(INK, 0.35));
    const ag = new Geo(); ag.add(prim.lathe([[0, 0], [0.22, 0.34], [0, 0.34]], 4), '#ffffff', [0, 0, 0], { em: 0.6 }); this.arrow = ag.mesh(1); this.arrow.visible = false; this.scene.add(this.arrow);
    // Mauer, Eis, Kiste
    const wg = new Geo(); for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) { const z = -2.6 + (k + (r % 2 ? 0.5 : 0)) * 1.04 + 0.5; if (z > 2.7) continue; wg.add(prim.box(0.5, 0.44, 0.98), r % 2 ? '#e2704a' : '#d95d3f', [0, 0.23 + r * 0.47, Math.min(z, 2.2)]); } this.gWall = wg.build();
    const bg = new Geo(); bg.add(prim.pill(0.95, 0.95, 0.95, 0.12), '#ffc93c'); for (const [r, x, y, z] of [[[0, 0, 0], 0, 0, 0.48], [[0, Math.PI / 2, 0], 0.48, 0, 0], [[0, Math.PI, 0], 0, 0, -0.48], [[0, -Math.PI / 2, 0], -0.48, 0, 0]]) { const A = (a, b, w, h) => bg.add(prim.box(w, h, 0.03), INK, [x + Math.cos(r[1]) * a, y + b, z - Math.sin(r[1]) * a], { r }); A(0, 0.22, 0.36, 0.1); A(0.14, 0.12, 0.1, 0.2); A(0, 0.02, 0.1, 0.16); A(0, -0.22, 0.11, 0.11); } this.gBox = bg.build();
    const eg = new Geo(); eg.add(prim.cyl(2.7, 2.7, 0.02, 26), '#dff6ff', [0, 0.012, 0]); for (let k = 0; k < 7; k++) eg.add(prim.box(1.2, 0.022, 0.05), '#9fd8f0', [Math.cos(k * 2.1) * (0.4 + k * 0.28), 0.014, Math.sin(k * 2.1) * (0.4 + k * 0.28)], { r: [0, k * 1.3, 0] }); this.gIce = eg.build(); this.oMat = inkMat(); this.oLine = outlineMat(1.2); this.objs = [];
  }
  // Comic-Schriftzüge im Raum
  bam(txt, x, y, z, s = 1.6, c = '#ffc93c') {
    const key = txt + c; this.bamT = this.bamT || new Map(); let t = this.bamT.get(key);
    if (!t) { const k = document.createElement('canvas'); k.width = 512; k.height = 320; const q = k.getContext('2d'), n = 15; q.translate(256, 160); q.rotate(-0.09); for (const [m, f] of [[1, '#1f1a3d'], [0.92, c]]) { q.fillStyle = f; q.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * 6.283, r = (i % 2 ? 0.66 : 1 - ((i * 7) % 5) * 0.035) * m; q.lineTo(Math.cos(a) * 246 * r, Math.sin(a) * 150 * r); } q.fill(); } let fs = 120; q.font = fs + 'px Druck, Impact'; const w = q.measureText(txt).width; if (w > 320) fs *= 320 / w; q.font = fs + 'px Druck, Impact'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 20; q.strokeStyle = '#1f1a3d'; q.strokeText(txt, 0, 8); q.fillStyle = '#fffaf0'; q.fillText(txt, 0, 8); t = new THREE.CanvasTexture(k); this.bamT.set(key, t); }
    this.bams = this.bams || Array.from({ length: 6 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false })); sp.renderOrder = 9; sp.visible = false; this.scene.add(sp); return { sp, t: 9, s: 1 }; }); const b = this.bams.reduce((a, q) => q.t > a.t ? q : a); b.t = 0; b.s = s; b.sp.material.map = t; b.sp.material.needsUpdate = true; b.sp.material.rotation = (Math.random() - 0.5) * 0.3; b.sp.position.set(x, y, z);
  }
  firework(x, y, z, c) { for (let k = 0; k < 46 && this.P.length < this.N; k++) { const a = Math.random() * 6.283, u = Math.acos(2 * Math.random() - 1), v = 11 + Math.random() * 3; this.P.push({ x, y, z, vx: Math.cos(a) * Math.sin(u) * v, vy: Math.cos(u) * v, vz: Math.sin(a) * Math.sin(u) * v, t: 0, l: 0.9 + Math.random() * 0.5, s: 0.34, c: k % 3 ? c : '#fff6cf', g: 6, r: 0, w: 9, d: 0.94 }); } }
  burst(x, y, z, n, o = {}) {
    if (this.quality === 'niedrig' || this.sh === 0) n = Math.ceil(n * 0.5);
    for (let i = 0; i < n && this.P.length < this.N; i++) { const a = Math.random() * 6.283, s = (o.v || 4) * (0.3 + Math.random() * 0.7), u = (o.up ?? 3) * (0.4 + Math.random()); this.P.push({ x, y, z, vx: Math.cos(a) * s + (o.dx || 0), vy: u, vz: Math.sin(a) * s + (o.dz || 0), t: 0, l: (o.life || 0.7) * (0.6 + Math.random() * 0.6), s: (o.size || 0.12) * (0.6 + Math.random() * 0.8), c: Array.isArray(o.c) ? o.c[i % o.c.length] : o.c || '#fff6e2', g: o.g ?? 9, f: o.flat, r: Math.random() * 6, w: (Math.random() - 0.5) * 14, d: o.drag || 1 }); }
  }
  wave(x, z, c, s, y = 0.04) { const w = this.waves.reduce((a, b) => b.t > a.t ? b : a); w.t = 0; w.s = s; w.m.position.set(x, y, z); w.m.material.color.set(c); }
  confetti(x, z, team) { const c = [TEAMS[team].color, '#ffc93c', '#fffaf0', '#37cfc0', TEAMS[team].color]; this.burst(x, 2.2, z, 130, { c, v: 7, up: 9, life: 2.6, size: 0.17, g: 5, flat: 1, drag: 0.97 }); }

  // view: {players, balls, objs, me, ev, fuse}; cam: {mode, yaw, pitch, fp, ...}
  draw(view, cam, dt) {
    this.time += dt; G.uTime.value = this.time; const F = this.F, now = this.time;
    view.players.forEach((v, i) => { const f = this.figs[i]; if (!f) return; const fp = (cam.fp || (i === cam.i && !cam.cine && cam.D > 0 && cam.D < 1.15)) && i === cam.i; f.update(v, dt, fp); f.root.visible = !(v.pen > 0 && v.x === 0 && v.z === 0); f.mat.uniforms.uFlash.value = 0;
      if (v.st === 3 && v.t < 0.6 || v.effT > 0 || v.st === 8) { if (Math.random() < dt * 38) this.burst(v.x, 0.08, v.z, 1, { c: this.arena.look.pitch.b, v: 1, up: 1.4, size: 0.2, life: 0.45, g: 2 }); }
      if ((v.effT > 0 || v.st === 5 || (v.st === 4 && v.t < 0.5)) && Math.random() < dt * 60) { const q = 0.3 + Math.random() * 1.2; this.P.length < this.N && this.P.push({ x: v.x, y: v.y + q, z: v.z, vx: 0, vy: 0, vz: 0, t: 0, l: 0.32, s: 0.3 - q * 0.08, c: Math.random() < 0.3 ? '#fff6cf' : TEAMS[v.team].color, g: 0, r: Math.random() * 3, w: 0, d: 1 }); }
      if (v.abT > 0 && v.abK === 6 && Math.random() < dt * 40) this.burst(v.x + (Math.random() - 0.5) * 0.4, 0.2, v.z + (Math.random() - 0.5) * 0.4, 1, { c: ['#ff7a2e', '#ffd34d'], v: 0.5, up: 3, size: 0.16, life: 0.45, g: -2 });
      if (v.abT > 0 && v.abK === 1 && Math.random() < dt * 30) { const a = Math.random() * 6.28, r = 3; this.P.length < this.N && this.P.push({ x: v.x + Math.cos(a) * r, y: 0.6 + Math.random(), z: v.z + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.4, vy: 0, vz: -Math.sin(a) * r * 2.4, t: 0, l: 0.4, s: 0.12, c: '#d85fa0', g: 0, r: 0, w: 5, d: 1 }); }
    });
    // Bälle
    while (this.balls.length < view.balls.length) this.balls.push(this.makeBall());
    this.balls.forEach((m, k) => {
      const b = view.balls[k], tr = this.trails[k], dr = this.drop[k]; m.visible = !!b && b.y > -1; if (!m.visible) { if (tr) { tr.me.visible = false; tr.pts.length = 0; } if (dr) dr.visible = false; return; }
      const dx = b.x - m.last.x, dy = b.y - m.last.y, dz = b.z - m.last.z, d = hyp(dx, dz); if (d > 0.0005 && d < 3) { this.tmp.set(dz / d, 0, -dx / d); m.spinner.rotateOnWorldAxis(this.tmp, d / b.r * 0.8); } m.last.set(b.x, b.y, b.z); m.position.set(b.x, b.y, b.z); m.scale.setScalar(b.r);
      const fz = view.fuse >= 0 && view.fuse < 8 ? (Math.sin(now * (4 + (8 - view.fuse) * 3.2)) > 0 ? 1 : 0) : 0; m.mat.uniforms.uTint.value.set(b.fire ? '#ff9a4a' : fz ? '#ff3a3a' : view.bomb ? '#b9b2d8' : '#ffffff'); if (view.bomb && Math.random() < dt * 25) this.burst(b.x, b.y + b.r, b.z, 1, { c: ['#ffd34d', '#ff7a2e'], v: 1, up: 2, size: 0.07, life: 0.3 });
      if (b.fire && Math.random() < dt * 90) this.burst(b.x, b.y, b.z, 1, { c: ['#ff5340', '#ff7a2e', '#ffd34d'], v: 1, up: 1.5, size: 0.24, life: 0.4, g: -2 });
      const sp = hyp(dx, dy, dz) / Math.max(dt, 0.001);
      if (tr) { const own = b.own >= 0; tr.k += ((!own && sp > 11 ? Math.min(1, sp / 24) : 0) - tr.k) * Math.min(1, dt * 9); tr.mat.uniforms.uK.value = tr.k; tr.mat.uniforms.uC.value.set(b.fire ? '#ff7a2e' : b.last >= 0 && view.players[b.last] ? TEAMS[view.players[b.last].team].color : '#fffaf0'); tr.acc = (tr.acc || 0) + dt; if (hyp(dx, dy, dz) > 3) tr.pts.length = 0; if (tr.acc > 0.012 || !tr.pts.length) { tr.acc = 0; tr.pts.unshift([b.x, b.y, b.z]); if (tr.pts.length > this.T) tr.pts.pop(); } tr.me.visible = tr.k > 0.05 && tr.pts.length > 3;
        if (tr.me.visible) { const A = tr.geo.attributes.position, c = this.cam.position; for (let i = 0; i < this.T; i++) { const p = tr.pts[Math.min(i, tr.pts.length - 1)], q = tr.pts[Math.min(i + 1, tr.pts.length - 1)], e = tr.pts[Math.max(0, Math.min(i, tr.pts.length - 1) - 1)]; let ax = e[0] - q[0], ay = e[1] - q[1], az = e[2] - q[2], bx = c.x - p[0], by = c.y - p[1], bz = c.z - p[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = hyp(nx, ny, nz) || 1, w = b.r * (b.fire ? 1.5 : 1.05) * (1 - i / this.T); nx *= w / l; ny *= w / l; nz *= w / l; A.setXYZ(i * 2, p[0] + nx, p[1] + ny, p[2] + nz); A.setXYZ(i * 2 + 1, p[0] - nx, p[1] - ny, p[2] - nz); } A.needsUpdate = true; } }
      if (dr) { dr.visible = b.own < 0 && b.y > 0.9; if (dr.visible) { dr.position.set(b.x, 0.03, b.z); dr.scale.setScalar(0.3 + b.y * 0.07); dr.material.opacity = 0.55; } }
    });
    // Eigener Spieler: Ring; Pfeil über Ballführendem im Team
    const me = view.players[view.me]; this.me.visible = !!me && !cam.fp && !cam.cine && me.pen <= 0; if (this.me.visible) { this.me.position.set(me.x, 0.035, me.z); this.me.scale.setScalar(0.78 * (this.figs[view.me] ? this.figs[view.me].sc : 1)); this.me.material.color.set(me.gk ? '#ffc93c' : '#ffffff'); }
    const b0 = view.balls.find(b => b.own >= 0 && b.own !== view.me), bo = b0 && view.players[b0.own]; this.arrow.visible = !!bo && !cam.cine; if (bo) { this.arrow.position.set(bo.x, bo.y + 3.0 * this.figs[b0.own].sc + Math.sin(now * 6) * 0.06, bo.z); this.arrow.rotation.y = now * 3; this.arrow.main.material.uniforms.uTint.value.set(TEAMS[bo.team].color); }
    this.speed += ((cam.cine ? 0 : cam.rush || 0) - this.speed) * Math.min(1, dt * 9); this.lines.visible = this.speed > 0.05; this.lines.material.uniforms.uK.value = this.speed; this.lines.material.uniforms.uAs.value = this.cam.aspect;
    if (this.bams) for (const b of this.bams) { b.t += dt; const v = b.t < 0.62; b.sp.visible = v; if (v) { const k = b.t < 0.09 ? 0.3 + b.t / 0.09 * 0.95 : b.t < 0.16 ? 1.25 - (b.t - 0.09) / 0.07 * 0.25 : 1, d = Math.max(1, this.cam.position.distanceTo(b.sp.position) / 9); b.sp.scale.set(b.s * k * 1.6 * d, b.s * k * d, 1); b.sp.material.opacity = b.t > 0.48 ? 1 - (b.t - 0.48) / 0.14 : 1; b.sp.position.y += dt * 0.7; } }
    for (const w of this.waves) { w.t += dt; w.m.visible = w.t < 0.45; if (w.m.visible) { const k = w.t / 0.45; w.m.scale.setScalar(w.s * (0.25 + 0.75 * (1 - (1 - k) * (1 - k)))); w.m.material.opacity = 1 - k; } }
    // Objekte auf dem Feld
    const O = view.objs || []; while (this.objs.length < O.length) { const g = new THREE.Group(), a = new THREE.Mesh(this.gBox, this.oMat), b = new THREE.Mesh(this.gBox, this.oLine); a.castShadow = true; g.add(a, b); g.b = 0; this.scene.add(g); this.objs.push(g); }
    this.objs.forEach((g, i) => { const o = O[i]; g.visible = !!o; if (!o) { g.b = 0; return; } const geo = o.k === 1 ? this.gWall : o.k === 2 ? this.gIce : this.gBox; if (g.children[0].geometry !== geo) { g.children[0].geometry = g.children[1].geometry = geo; g.b = 0; } g.b = Math.min(1, g.b + dt * 6); const out = Math.min(1, o.t * 4); if (o.k === 1) { g.position.set(o.x, (g.b * out - 1) * 2.4, o.z); g.rotation.y = -o.yaw; g.scale.setScalar(1); } else if (o.k === 2) { g.position.set(o.x, 0.01, o.z); g.rotation.y = 0; g.scale.setScalar(Math.max(0.01, g.b * out)); } else { g.position.set(o.x, 0.75 + Math.sin(now * 3 + i) * 0.12, o.z); g.rotation.y = now * 1.6; g.scale.setScalar(Math.max(0.01, g.b * out)); } });
    // Partikel
    let n = 0; for (let i = this.P.length - 1; i >= 0; i--) { const p = this.P[i]; p.t += dt; if (p.t > p.l) { this.P[i] = this.P[this.P.length - 1]; this.P.pop(); } }
    for (const p of this.P) { p.vy -= p.g * dt; if (p.d < 1) { const q = Math.pow(p.d, dt * 60); p.vx *= q; p.vz *= q; if (p.vy < -2.5) p.vy = -2.5; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.03) { p.y = 0.03; p.vy = 0; p.vx *= 0.8; p.vz *= 0.8; } p.r += p.w * dt; const s = p.s * Math.min(1, (p.l - p.t) / p.l * 2.5); this.o.position.set(p.x, p.y, p.z); this.o.rotation.set(p.r, p.r * 0.7, 0); this.o.scale.set(s, p.f ? s * 0.12 : s, s * (p.f ? 0.6 : 1)); this.o.updateMatrix(); this.pm.setMatrixAt(n, this.o.matrix); this.pm.setColorAt(n, this.col.set(p.c)); n++; }
    this.pm.count = n; this.pm.instanceMatrix.needsUpdate = true; this.pm.instanceColor.needsUpdate = true;
    if (this.arena.pitch.material.uniforms.uSlick) { const u = this.arena.pitch.material.uniforms.uSlick; u.value += ((view.ev === 3 ? 1 : 0) - u.value) * Math.min(1, dt * 4); }
    for (const nm of this.arena.nets) nm.uniforms.uHit.value.w *= Math.exp(-dt * 3.5);
    const vb = view.balls.find(b => b.y > -1) || { x: 0, z: 0 }; this.evt.x = vb.x; this.evt.z = vb.z; this.evt.score = view.score; this.arena.update(now, dt, this.evt); this.evt.hit = this.evt.goal = this.evt.bell = 0;
    this.shake *= Math.exp(-dt * 7); if (this.shake > 0.002) { const s = this.shake; this.cam.position.x += Math.sin(now * 61) * s * 0.12; this.cam.position.y += Math.sin(now * 73) * s * 0.12; this.cam.rotateZ(Math.sin(now * 53) * s * 0.012); }
    this.cam.updateMatrixWorld(); this.r.render(this.scene, this.cam);
  }
  netHit(x, y, z, k) { const n = this.arena.nets[x < 0 ? 0 : 1]; n.uniforms.uHit.value.set(x, y, z, Math.min(1.1, k)); }
  setFov(f, dt) { this.fov += (f - this.fov) * Math.min(1, dt * 8); if (Math.abs(this.cam.fov - this.fov) > 0.05) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); } }
  project(x, y, z) { const v = this.tmp.set(x, y, z).project(this.cam); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight, on: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1, back: v.z >= 1, nx: v.x, ny: v.y }; }
}
