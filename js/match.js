// Eine laufende Partie. Als Host/lokal rechnet hier die Simulation, als Mitspieler wird vorhergesagt und geglättet.
import { TICK, SIZES, PH, CHAOS } from './config.js';
import { Sim, stepPlayer, stepBall, dribblePos, wrap, clamp } from './sim.js';
import { encode, decode, quant, encodeInputs } from './net.js';
const MS = TICK * 1000;
const POS = p => ({ x: p.x, y: p.y, z: p.z, yaw: p.yaw });
const lerpP = (o, a, b, k) => { if (Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 3.2) k = 1; o.x = a.x + (b.x - a.x) * k; o.y = a.y + (b.y - a.y) * k; o.z = a.z + (b.z - a.z) * k; if (b.yaw !== undefined) o.yaw = a.yaw + wrap(b.yaw - a.yaw) * k; return o; };

export class Match {
  constructor({ role, cfg, roster, me }) {
    this.role = role; this.cfg = cfg; this.roster = roster; this.me = me; this.F = SIZES[cfg.size]; this.acc = 0; this.last = performance.now(); this.events = []; this.sent = 0; this.out = null; this.outEv = null;
    this.view = { players: [], balls: [], objs: [], me, ev: -1, fuse: -1, bomb: cfg.mode === 'bombe', score: [0, 0], time: cfg.minutes * 60, ot: 0, phase: PH.COUNT, pt: 0, evT: 0, paused: false };
    if (role !== 'client') { this.sim = new Sim(cfg, roster); this.remote = new Map(); this.view.players = this.sim.players.map(p => Object.create(p)); this.save(); this.flush(); }
    else { this.snaps = []; this.pend = []; this.seq = 0; this.off = null; this.jit = 2; this.err = { x: 0, z: 0, y: 0 }; this.balls = []; this.env = { F: this.F, objs: [], frozen: true, speed: 1, slick: false, grav: 1 }; }
  }
  get ready() { return this.role !== 'client' || !!this.snap; }
  // ---------- Host ----------
  save() { this.pP = this.sim.players.map(POS); this.pB = this.sim.balls.map(POS); }
  flush() { const e = this.sim.events; if (!e.length) return; this.events.push(...e); if (this.outEv) this.outEv(e.map(q => ({ ...q }))); e.length = 0; }
  feed(i, list) { let r = this.remote.get(i); if (!r) this.remote.set(i, r = { q: [], ack: 0, last: 0 }); for (const n of list) if (n.seq > r.last) { r.q.push(n); r.last = n.seq; } if (r.q.length > 30) r.q.splice(0, r.q.length - 30); }
  resetRemote(i) { this.remote.delete(i); this.sim.inputs[i] = { mx: 0, mz: 0, ay: this.sim.players[i].yaw, ap: 0, b: 0 }; }
  tickHost(inp) {
    const s = this.sim; if (this.me >= 0 && inp) s.inputs[this.me] = inp;
    for (const [i, r] of this.remote) { if (!r.q.length) { r.dry = (r.dry || 0) + 1; if (r.dry > 40) { const c = s.inputs[i]; s.inputs[i] = { ...c, mx: 0, mz: 0, b: 0 }; } continue; } r.dry = 0; let n = r.q.shift(); while (r.q.length > 5) { const m = r.q.shift(); m.b |= n.b & ~s.inputs[i].b; n = m; } s.inputs[i] = n; r.ack = n.seq; }
    this.save(); s.step(); this.flush();
    if (this.out && ++this.sent % 2 === 0) { const b = encode(s); this.out(b, i => (this.remote.get(i) || { ack: 0 }).ack); }
  }
  // ---------- Mitspieler ----------
  onSnap(v) {
    const s = decode(v, this.roster); if (!s || (this.snap && s.tick < this.snap.tick)) return; const now = performance.now() / MS, d = s.tick - now;
    if (this.off === null || Math.abs(d - this.off) > 45) { if (!s.paused || this.off === null) this.off = d; } else if (!s.paused) { this.jit = Math.max(Math.abs(d - this.off), this.jit * 0.985); this.off += (d - this.off) * 0.06; }
    this.snap = s; this.snaps.push(s); if (this.snaps.length > 40) this.snaps.shift();
    const e = this.env, id = s.ev >= 0 ? CHAOS[s.ev].id : ''; e.objs = s.objs; e.frozen = s.phase === PH.COUNT || s.phase === PH.END; e.grav = id === 'mond' ? 0.35 : 1; e.slick = id === 'glatt'; e.speed = id === 'turbo' ? 1.3 : 1;
    this.pend = this.pend.filter(i => i.seq > s.ack); if (this.pend.length > 45) this.pend.splice(0, this.pend.length - 45);
    if (this.me >= 0) {
      const p = { ...s.players[this.me] }; if (!s.paused) for (const i of this.pend) stepPlayer(p, i, TICK, e);
      if (this.pred) { const dx = this.pred.x - p.x, dz = this.pred.z - p.z, dy = this.pred.y - p.y; if (Math.abs(dx) + Math.abs(dz) < 3) { this.err.x += dx; this.err.z += dz; this.err.y += dy; if (this.pPrev) { this.pPrev.x -= dx; this.pPrev.z -= dz; this.pPrev.y -= dy; } } else { this.err.x = this.err.y = this.err.z = 0; this.pPrev = null; } }
      this.pred = p; if (!this.pPrev) this.pPrev = POS(p);
    }
    const n = this.me >= 0 ? Math.min(16, this.pend.length) : 0;
    s.balls.forEach((b, k) => {
      const c = this.balls[k] || (this.balls[k] = { disp: null, err: { x: 0, y: 0, z: 0 }, mode: 0 }); const mode = b.own < 0 ? 0 : b.own === this.me ? 1 : 2;
      if (mode === 0) { const q = { ...b }; if (!s.paused && b.wait <= 0) for (let i = 0; i < n; i++) stepBall(q, TICK, e); c.q = q; c.prev = POS(q); } else if (mode === 1) { if (c.mode !== 1 || !c.q) c.q = { ...b }; else { Object.assign(c.q, { own: b.own, fire: b.fire, last: b.last, r: b.r }); } if (!c.prev) c.prev = POS(c.q); } c.mode = mode; c.b = b; c.jump = true;
    });
  }
  tickClient(inp) {
    if (!this.snap) return; const i = quant(inp); i.seq = ++this.seq; this.pend.push(i); const paused = this.snap.paused;
    if (this.me >= 0 && this.pred) { this.pPrev = POS(this.pred); if (!paused) stepPlayer(this.pred, i, TICK, this.env); if (this.seq % 2 === 0 && this.out) this.out(encodeInputs(this.pend.slice(-4))); }
    for (const c of this.balls) { if (!c.q) continue; c.prev = POS(c.q); if (paused) continue; if (c.mode === 0 && c.b.wait <= 0) stepBall(c.q, TICK, this.env); else if (c.mode === 1) { const [x, y, z] = dribblePos(this.pred, c.q.r), f = TICK * 24; c.q.x += (x - c.q.x) * f; c.q.y += (y - c.q.y) * f; c.q.z += (z - c.q.z) * f; } }
  }
  hold(ms) { this.last += ms; } // kurzer Stillstand beim Treffer, nur in lokalen Partien
  // ---------- pro Bild ----------
  advance(getInput) { // rechnet alle fälligen Ticks
    const now = performance.now(); let d = now - this.last; if (d < 0) return; this.last = now; if (d > 400) d = this.role === 'client' ? 60 : 400; this.acc += d; let n = 0;
    while (this.acc >= MS && n < 26) { this.acc -= MS; n++; const i = getInput(); if (this.sim) this.tickHost(i); else this.tickClient(i); } if (n >= 26) this.acc = 0;
  }
  buildView(dt) {
    const V = this.view, k = clamp(this.acc / MS, 0, 1);
    if (this.sim) {
      const s = this.sim; s.players.forEach((p, i) => { lerpP(V.players[i], this.pP[i] || p, p, k); });
      s.balls.forEach((b, i) => { const o = V.balls[i] || (V.balls[i] = Object.create(b)); lerpP(o, this.pB[i], b, k); });
      V.objs = s.objs; V.score = s.score; V.time = s.time; V.ot = s.ot; V.phase = s.phase; V.pt = s.pt; V.ev = s.ev; V.evT = s.evT; V.fuse = this.cfg.mode === 'bombe' && s.phase === PH.PLAY ? s.fuse : -1; V.paused = s.paused; return V;
    }
    const s = this.snap; if (!s) return null; const rt = performance.now() / MS + this.off - 2.5 - Math.min(9, this.jit * 1.3); let a = this.snaps[0], b = this.snaps[0];
    for (let i = this.snaps.length - 1; i >= 0; i--) if (this.snaps[i].tick <= rt) { a = this.snaps[i]; b = this.snaps[i + 1] || a; break; }
    const q = b.tick > a.tick ? clamp((rt - a.tick) / (b.tick - a.tick), 0, 1) : 0, dec = Math.exp(-dt * 11); this.err.x *= dec; this.err.y *= dec; this.err.z *= dec;
    V.players = b.players.map((p, i) => { if (i === this.me && this.pred) { const o = Object.create(this.pred); lerpP(o, this.pPrev, this.pred, k); o.x += this.err.x; o.y += this.err.y; o.z += this.err.z; o.name = p.name; return o; } return lerpP(Object.create(p), a.players[i], p, q); });
    V.balls = s.balls.map((sb, i) => {
      const c = this.balls[i], o = Object.create(sb); if (c.mode === 2) lerpP(o, a.balls[i], b.balls[i], q); else lerpP(o, c.prev, c.q, k); if (c.mode === 1) { o.x += this.err.x; o.z += this.err.z; }
      if (c.disp && c.jump) { const j = Math.hypot(c.disp.x - o.x, c.disp.y - o.y, c.disp.z - o.z); if (j < 5) { c.err.x = c.disp.x - o.x; c.err.y = c.disp.y - o.y; c.err.z = c.disp.z - o.z; } else c.err.x = c.err.y = c.err.z = 0; } c.jump = false; const m = Math.exp(-dt * 14); c.err.x *= m; c.err.y *= m; c.err.z *= m; o.x += c.err.x; o.y += c.err.y; o.z += c.err.z; c.disp = { x: o.x, y: o.y, z: o.z }; return o;
    });
    V.objs = s.objs; V.score = s.score; V.time = s.time; V.ot = s.ot; V.phase = s.phase; V.pt = s.pt; V.ev = s.ev; V.evT = s.evT; V.fuse = s.phase === PH.PLAY ? s.fuse : -1; V.paused = s.paused; return V;
  }
}
