// Verbindung zwischen den Browsern (WebRTC über PeerJS) und das Binärformat der Spielstände.
import { newPlayer } from './sim.js';
const PRE = 'bolzwerk-hz-';
const ABC = 'ABCDEFGHJKLMNPRSTUVWXYZ';
export const newCode = () => Array.from({ length: 4 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');

function options() { // ?peer=host:port nutzt einen eigenen Vermittlungsserver
  const q = new URLSearchParams(location.search).get('peer'); if (!q) return { debug: 0 };
  const [host, port] = q.split(':'); return { host, port: +port || 443, path: '/', secure: +port === 443 || !port, debug: 0 };
}
const errText = e => ({ 'peer-unavailable': 'Diesen Raum gibt es nicht (mehr).', 'browser-incompatible': 'Dieser Browser kann keine Direktverbindung aufbauen.', network: 'Der Vermittlungsserver ist nicht erreichbar.', 'server-error': 'Der Vermittlungsserver ist nicht erreichbar.', 'socket-error': 'Der Vermittlungsserver ist nicht erreichbar.' }[e.type] || 'Verbindungsfehler: ' + (e.type || e.message));

export class Host {
  constructor(cb) { this.cb = cb; this.c = new Map(); this.open(newCode(), 0); this.iv = setInterval(() => this.check(), 1000); }
  open(code, n) {
    this.code = code; const p = this.peer = new window.Peer(PRE + code, options());
    p.on('open', () => this.cb.open(code));
    p.on('error', e => { if (e.type === 'unavailable-id' && n < 5) { p.destroy(); this.open(newCode(), n + 1); } else if (e.type !== 'peer-unavailable' && !(this.c.size && /network|socket|server/.test(e.type))) this.cb.error(errText(e)); });
    p.on('disconnected', () => { if (!this.dead) setTimeout(() => { if (!this.dead && !p.destroyed && p.disconnected) p.reconnect(); }, 2000); });
    p.on('connection', c => {
      let q = this.c.get(c.peer); if (!q) this.c.set(c.peer, q = { peer: c.peer, seen: performance.now(), rtt: 0 }); q[c.label] = c;
      c.on('data', d => { q.seen = performance.now(); if (this.dead) return; if (c.label === 'ctl') this.cb.msg(q, d); else this.raw(q, d); });
      c.on('close', () => this.drop(q)); c.on('error', () => this.drop(q));
    });
  }
  raw(q, d) { const v = new DataView(d), t = v.getUint8(0); if (t === 3) { q.rtt = v.getUint16(9); v.setUint8(0, 4); this.rt(q, d); } else if (t === 1) this.cb.input(q, v); }
  rt(q, buf) { const c = q.rt; if (c && c.open && (!c.dataChannel || c.dataChannel.bufferedAmount < 20000)) try { c.send(buf); } catch { /* Verbindung geht gerade zu */ } }
  send(q, m) { if (q.ctl && q.ctl.open) try { q.ctl.send(m); } catch { /* s. o. */ } }
  all(m) { for (const q of this.c.values()) if (q.id) this.send(q, m); }
  check() { const n = performance.now(); for (const q of [...this.c.values()]) if (n - q.seen > 12000) this.drop(q); }
  drop(q) { if (this.c.get(q.peer) !== q) return; this.c.delete(q.peer); for (const k of ['ctl', 'rt']) if (q[k]) try { q[k].close(); } catch { /* egal */ } if (!this.dead) this.cb.left(q); }
  close() { this.dead = true; clearInterval(this.iv); this.all({ t: 'bye' }); setTimeout(() => this.peer.destroy(), 300); }
}

export class Client {
  constructor(code, hello, cb) { this.code = code.toUpperCase(); this.hello = hello; this.cb = cb; this.tries = 0; this.rtt = 0; this.start(); this.iv = setInterval(() => this.ping(), 700); }
  start() {
    this.ok = false; const p = this.peer = new window.Peer(options()); this.seen = performance.now(); const my = p;
    p.on('error', e => { if (my === this.peer) this.fail(errText(e), e.type === 'peer-unavailable'); });
    p.on('open', () => {
      this.ctl = p.connect(PRE + this.code, { label: 'ctl', reliable: true, serialization: 'json' });
      this.ctl.on('open', () => { this.ctl.send({ t: 'hello', ...this.hello }); this.rtc = p.connect(PRE + this.code, { label: 'rt', reliable: false, serialization: 'raw' }); this.rtc.on('data', d => { this.seen = performance.now(); const v = new DataView(d); if (v.getUint8(0) === 4) this.rtt = Math.round(performance.now() - v.getFloat64(1)); else this.cb.snap(v); }); });
      this.ctl.on('data', d => { this.seen = performance.now(); if (d.t === 'welcome') { this.ok = true; this.was = true; this.tries = 0; } this.cb.msg(d); });
      this.ctl.on('close', () => { if (my === this.peer) this.fail('Verbindung zum Host verloren.'); });
    });
    clearTimeout(this.to); this.to = setTimeout(() => { if (!this.ok && my === this.peer) this.fail('Keine Verbindung zum Host möglich. Meist blockt eines der beiden Netze (Uni-WLAN, Hotspot).'); }, 14000);
  }
  fail(txt, final) {
    if (this.dead) return; const p = this.peer; this.peer = null; if (p) p.destroy();
    if (this.was && this.tries < 6) { this.tries++; this.cb.wait(this.tries); setTimeout(() => { if (!this.dead) this.start(); }, 800 + this.tries * 700); } else { this.dead = true; clearInterval(this.iv); this.cb.error(txt, final); }
  }
  ping() { if (!this.ok) return; if (performance.now() - this.seen > 6000) { this.fail('Verbindung zum Host verloren.'); return; } const v = new DataView(new ArrayBuffer(11)); v.setUint8(0, 3); v.setFloat64(1, performance.now()); v.setUint16(9, Math.min(9999, this.rtt)); this.rt(v.buffer); }
  rt(b) { const c = this.rtc; if (c && c.open) try { c.send(b); } catch { /* Verbindung geht gerade zu */ } }
  send(m) { if (this.ctl && this.ctl.open) try { this.ctl.send(m); } catch { /* s. o. */ } }
  close() { this.dead = true; clearInterval(this.iv); clearTimeout(this.to); this.send({ t: 'bye' }); const p = this.peer; setTimeout(() => p && p.destroy(), 200); }
}

// ---------- Binärformat ----------
const PF = [ // [Feld, Typ, Skalierung]
  ['x', 'f'], ['z', 'f'], ['y', 'i', 1000], ['vx', 'i', 500], ['vz', 'i', 500], ['vy', 'i', 1000], ['yaw', 'i', 10000], ['ay', 'i', 10000], ['ap', 'i', 10000], ['st', 'b'], ['t', 'u', 1000], ['dur', 'b', 50], ['dx', 'c', 120], ['dz', 'c', 120],
  ['sta', 'u', 60000], ['eff', 'u', 60000], ['effT', 'b', 100], ['chg', 'b', 250], ['chp', 'b', 250], ['btn', 'w'], ['ball', 'c'], ['nb', 'b', 200], ['vol', 'b', 200], ['cd', 'u', 1000], ['abT', 'u', 1000], ['pen', 'u', 1000], ['emT', 'b', 80], ['slip', 'b', 200], ['sd', 'b', 200], ['spd', 'b', 200], ['dph', 'b', 250], ['bf', 'w'], ['bfT', 'b', 200], ['tr', 'c', 8], ['ac', 'c', 2], ['yr', 'c', 5], ['sk', 'c'], ['tf', 'b', 200], ['hard', 'b'],
];
const BF = [['x', 'f'], ['y', 'f'], ['z', 'f'], ['vx', 'i', 400], ['vy', 'i', 400], ['vz', 'i', 400], ['sp', 'i', 10000], ['own', 'c'], ['last', 'c'], ['r', 'b', 200], ['fire', 'b'], ['wait', 'b', 2]];
const OF = [['k', 'b'], ['x', 'f'], ['z', 'f'], ['yaw', 'i', 10000], ['team', 'b'], ['t', 'b', 8]];
const SZ = { w: 4, f: 4, i: 2, u: 2, b: 1, c: 1 };
const len = F => F.reduce((a, f) => a + SZ[f[1]], 0), PL = len(PF) + 3, BL = len(BF), OL = len(OF), HEAD = 26;
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
function put(v, o, F, s) { for (const [k, t, m = 1] of F) { const x = s[k] * m; if (t === 'f') { v.setFloat32(o, x); o += 4; } else if (t === 'w') { v.setUint32(o, x >>> 0); o += 4; } else if (t === 'i') { v.setInt16(o, cl(Math.round(x), -32767, 32767)); o += 2; } else if (t === 'u') { v.setUint16(o, cl(Math.round(x), 0, 65535)); o += 2; } else if (t === 'b') { v.setUint8(o, cl(Math.ceil(x), 0, 255)); o++; } else { v.setInt8(o, cl(Math.round(x), -127, 127)); o++; } } return o; }
function get(v, o, F, s) { for (const [k, t, m = 1] of F) { if (t === 'f') { s[k] = v.getFloat32(o); o += 4; } else if (t === 'w') { s[k] = v.getUint32(o); o += 4; } else if (t === 'i') { s[k] = v.getInt16(o) / m; o += 2; } else if (t === 'u') { s[k] = v.getUint16(o) / m; o += 2; } else if (t === 'b') { s[k] = v.getUint8(o) / m; o++; } else { s[k] = v.getInt8(o) / m; o++; } } return o; }

export function encode(sim) { // Kopf: Typ, Tick, Bestätigung (pro Empfänger), Phase, Stand, Zeit, Regeln
  const P = sim.players, B = sim.balls, O = sim.objs, v = new DataView(new ArrayBuffer(HEAD + P.length * PL + B.length * BL + O.length * OL));
  v.setUint8(0, 2); v.setUint32(1, sim.tick); v.setUint32(5, 0); v.setUint8(9, sim.phase); v.setUint16(10, Math.min(65535, sim.pt * 1000)); v.setUint8(12, sim.score[0]); v.setUint8(13, sim.score[1]); v.setUint16(14, Math.round(sim.time * 10)); v.setUint8(16, sim.ot | (sim.paused ? 2 : 0)); v.setInt8(17, sim.ev); v.setUint8(18, Math.max(0, Math.ceil(sim.evT))); v.setUint8(19, sim.cfg.mode === 'bombe' ? cl(Math.round(sim.fuse * 10), 0, 90) : 255);
  v.setUint8(20, P.length); v.setUint8(21, B.length); v.setUint8(22, O.length); let o = HEAD;
  for (const p of P) { o = put(v, o, PF, p); v.setUint8(o++, p.hold | p.gk << 1 | p.hit << 2 | p.tired << 3 | (p.kk & 7) << 4); v.setUint8(o++, p.lob | p.volk << 4 | (p.bot ? 64 : 0)); v.setUint8(o++, p.em | (p.abK & 7) << 3 | 0); }
  for (const b of B) o = put(v, o, BF, b); for (const q of O) o = put(v, o, OF, q); return v.buffer;
}
export function decode(v, roster) {
  const s = { tick: v.getUint32(1), ack: v.getUint32(5), phase: v.getUint8(9), pt: v.getUint16(10) / 1000, score: [v.getUint8(12), v.getUint8(13)], time: v.getUint16(14) / 10, ot: v.getUint8(16) & 1, paused: !!(v.getUint8(16) & 2), ev: v.getInt8(17), evT: v.getUint8(18), fuse: v.getUint8(19) === 255 ? -1 : v.getUint8(19) / 10, players: [], balls: [], objs: [] };
  const np = v.getUint8(20), nb = v.getUint8(21), no = v.getUint8(22); let o = HEAD; if (np !== roster.length) return null;
  for (let i = 0; i < np; i++) { const p = newPlayer(roster[i]); o = get(v, o, PF, p); const a = v.getUint8(o++), b = v.getUint8(o++), c = v.getUint8(o++); p.hold = a & 1; p.gk = a >> 1 & 1; p.hit = a >> 2 & 1; p.tired = a >> 3 & 1; p.kk = a >> 4 & 7; p.lob = b & 15; p.volk = b >> 4 & 3; p.bot = !!(b & 64); p.em = c & 7; p.abK = c >> 3 & 7; s.players.push(p); }
  for (let i = 0; i < nb; i++) { const b = {}; o = get(v, o, BF, b); s.balls.push(b); } for (let i = 0; i < no; i++) { const q = {}; o = get(v, o, OF, q); s.objs.push(q); } return s;
}
export const quant = i => ({ mx: Math.round(i.mx * 120) / 120, mz: Math.round(i.mz * 120) / 120, ay: Math.round(i.ay * 10000) / 10000, ap: Math.round(i.ap * 10000) / 10000, b: i.b, k: i.k | 0 });
export function encodeInputs(L) { const v = new DataView(new ArrayBuffer(2 + L.length * 15)); v.setUint8(0, 1); v.setUint8(1, L.length); L.forEach((i, k) => { const o = 2 + k * 15; v.setUint32(o, i.seq); v.setInt8(o + 4, Math.round(i.mx * 120)); v.setInt8(o + 5, Math.round(i.mz * 120)); v.setInt16(o + 6, Math.round(i.ay * 10000)); v.setInt16(o + 8, Math.round(i.ap * 10000)); v.setUint32(o + 10, i.b >>> 0); v.setInt8(o + 14, i.k | 0); }); return v.buffer; }
export function decodeInputs(v) { const L = [], n = v.getUint8(1); for (let k = 0; k < n; k++) { const o = 2 + k * 15; L.push({ seq: v.getUint32(o), mx: v.getInt8(o + 4) / 120, mz: v.getInt8(o + 5) / 120, ay: v.getInt16(o + 6) / 10000, ap: v.getInt16(o + 8) / 10000, b: v.getUint32(o + 10), k: v.getInt8(o + 14) }); } return L; }
