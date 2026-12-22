// Maus, Tastatur und Controller. Liefert Tasten-Bits, Laufrichtung und Kamerabewegung.
import { B } from './config.js';
import { TAFEL, TK, richtung } from './tricks.js';
export const ACTIONS = [
  ['up', 'Vor', 'KeyW'], ['down', 'Zurück', 'KeyS'], ['left', 'Links', 'KeyA'], ['right', 'Rechts', 'KeyD'],
  ['shoot', 'Schuss · Zugriff (halten: hart)', 'Mouse0'], ['pass', 'Kurzpass · Stellen', 'Mouse2'], ['lob', 'Flanke · Grätsche', 'KeyR'], ['thru', 'Steilpass · Torwart raus', 'KeyE'],
  ['sprint', 'Sprint, doppelt: Vollgas', 'ShiftLeft'], ['stance', 'Abschirmen · Seitlich verteidigen', 'KeyC'], ['fin', 'Gezirkelt · Zweiter Mann', 'KeyX'], ['mod', 'Trick-Taste · Rempler', 'Space'], ['dive', 'Hechtsprung', 'KeyF'],
  ['abil', 'Superkraft', 'KeyQ'], ['call', '„Hierher!“', 'KeyT'], ['em1', 'Tanzen', 'Digit1'], ['em2', 'Meckern', 'Digit2'], ['em3', 'Muskeln', 'Digit3'], ['em4', 'Heulen', 'Digit4'],
  ['ballcam', 'Ballkamera', 'KeyB'], ['viewm', 'Kamera wechseln', 'KeyV'], ['score', 'Spielstand', 'Tab'], ['full', 'Vollbild', 'KeyG'], ['menu', 'Menü', 'Escape'],
];
// Diese vier Tasten bedeuten je nach Lage etwas anderes: am Ball, gegen den Ball, bei freiem Ball. Was sie beim Drücken bedeutet haben, bleibt bis zum Loslassen.
const LAGE = {
  ball: { shoot: B.SHOOT, pass: B.PASS, lob: B.LOB, thru: B.THRU }, gegner: { shoot: B.TACKLE, pass: 'stell', lob: B.SLIDE, thru: 'raus' },
  frei: { shoot: B.SHOOT, pass: B.PASS, lob: B.LOB, thru: B.THRU }, hoch: { shoot: B.SHOOT, pass: B.PASS, lob: B.LOB, thru: B.DIVE }, team: { shoot: B.SHOOT, pass: B.PASS | B.CALL, lob: B.LOB, thru: B.THRU | B.CALL },
};
const BIT = { dive: B.DIVE, mod: B.MOD, fin: B.FIN, sprint: B.SPRINT, stance: B.STANCE, abil: B.ABIL, call: B.CALL, em1: B.EM1, em2: B.EM2, em3: B.EM3, em4: B.EM4 };
export const LAYOUT = { // Belegung wie in FIFA, "alternativ" tauscht Schuss und Flanke
  fifa: { 0: 'pass', 1: 'shoot', 2: 'lob', 3: 'thru', 4: 'mod', 5: 'fin', 6: 'stance', 7: 'sprint', 10: 'call', 11: 'abil', 14: 'em1', 15: 'em2' },
  alt: { 0: 'pass', 2: 'shoot', 1: 'lob', 3: 'thru', 4: 'mod', 5: 'fin', 6: 'stance', 7: 'sprint', 10: 'call', 11: 'abil', 14: 'em1', 15: 'em2' },
};
export const PADNAMES = {
  ps: { 0: '✕', 1: '○', 2: '□', 3: '△', 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 8: 'Create', 9: 'Options', 10: 'L3', 11: 'R3', 12: '↑', 13: '↓', 14: '←', 15: '→' },
  xbox: { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'Ansicht', 9: 'Menü', 10: 'LS', 11: 'RS', 12: '↑', 13: '↓', 14: '←', 15: '→' },
};
export const keyName = c => ({ Mouse0: 'Linksklick', Mouse1: 'Mausrad', Mouse2: 'Rechtsklick', Space: 'Leertaste', ShiftLeft: 'Shift', ShiftRight: 'Shift rechts', Tab: 'Tab', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[c] || c.replace(/^(Key|Digit)/, ''));

const { abs } = Math;
export class Input {
  constructor(set) {
    this.set = set; this.keys = new Set(); this.latch = 0; this.dx = this.dy = 0; this.pad = null; this.src = 'kb'; this.ev = []; this.on = false; this.pb = []; this.lastSprint = 0; this.navT = 0; this.padMove = [0, 0]; this.lage = 'frei'; this.mean = {}; this.tap = new Set(); this.pads_ = new Set(); this.trk = 0; this.modT = 0; this.modUsed = false; this.finT = 0; this.stell = false; this.raus = false;
    addEventListener('keydown', e => { if (this.capture) { e.preventDefault(); const c = this.capture; this.capture = null; c(e.code); return; } if (this.typing(e)) return; if (this.on || e.code === 'Tab') { if (e.code !== 'F11' && e.code !== 'F12' && e.code !== 'F5' && !e.ctrlKey && !e.metaKey) e.preventDefault(); } if (!e.repeat) this.down(e.code); });
    addEventListener('keyup', e => this.up(e.code)); addEventListener('blur', () => { this.keys.clear(); });
    addEventListener('mousedown', e => { if (this.capture) { e.preventDefault(); const c = this.capture; this.capture = null; c('Mouse' + e.button); return; } if (this.on && this.locked()) this.down('Mouse' + e.button); });
    addEventListener('mouseup', e => this.up('Mouse' + e.button)); addEventListener('contextmenu', e => { if (this.on || this.capture) e.preventDefault(); });
    addEventListener('mousemove', e => { if (this.on && this.locked()) { const m = 400; this.dx += Math.max(-m, Math.min(m, e.movementX)); this.dy += Math.max(-m, Math.min(m, e.movementY)); if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) this.src = 'kb'; } });
  }
  typing(e) { return e.target && /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type === 'text'; }
  locked() { return !!document.pointerLockElement; }
  act(c) { const b = this.set.binds; for (const a of ACTIONS) if ((b[a[0]] || a[2]) === c) return a[0]; return null; }
  bind(a) { return this.set.binds[a] || ACTIONS.find(q => q[0] === a)[2]; }
  down(c) { this.keys.add(c); this.src = 'kb'; const a = this.act(c); if (a) this.press(a); }
  up(c) { this.keys.delete(c); const a = this.act(c); if (a) this.release(a); }
  release(a) { // Trick-Taste nur angetippt: Tastatur zeigt den passenden Trick, am Controller läuft ein Mitspieler los
    if (a !== 'mod' || this.modUsed || performance.now() - this.modT > 240) return; if (this.src === 'kb' && this.lage === 'ball') this.trk = this.auto(); else this.latch |= B.CALL;
  }
  press(a) {
    const n = performance.now(); if (a === 'mod') { this.modT = n; this.modUsed = false; if (this.onmod) this.onmod(); } else if (this.held('mod')) this.modUsed = true;
    if (this.lage === 'ball' && this.held('mod') && (TAFEL[a] || a === 'fin')) { this.trk = a === 'fin' ? TK.tunnel : this.trickOf(a); this.mean[a] = 0; this.finT = 0; return; }
    if (a === 'fin') { if (this.lage === 'ball' && n - this.finT < 300) { this.trk = TK.vorlegen; this.finT = 0; } else this.finT = n; }
    if (a in LAGE.ball) { this.mean[a] = LAGE[this.lage][a]; this.tap.add(a); } else if (BIT[a]) this.latch |= BIT[a];
    if (a === 'sprint') this.sprintTap(); if (['ballcam', 'viewm', 'menu', 'full'].includes(a)) this.ev.push(a);
  }
  // Stickrichtung aus Sicht der Figur, dazu die Seite (rechts 1, links -1)
  dir() { const [x, y] = this.move(), [f, s] = this.rel ? this.rel(x, -y) : [1, 0]; return [f, s, abs(s) < 0.12 ? (this.frei ? this.frei() : 1) : s > 0 ? 1 : -1]; }
  trickOf(a) { const [f, s, g] = this.dir(); return TK[TAFEL[a][richtung(f, s)]] * g; }
  auto() { const [f, s, g] = this.dir(), r = richtung(f, s); return TK[r === 'mitte' ? 'roller' : r === 'zurueck' ? 'cruyff' : 'uebersteiger'] * g; }
  sprintTap() { const n = performance.now(); if (n - this.lastSprint < 300) { this.latch |= B.EFFORT; this.lastSprint = 0; } else this.lastSprint = n; }
  held(a) { return this.keys.has(this.bind(a)) || this.pads_.has(a); }
  key(a) { return this.keys.has(this.bind(a)); }
  get type() { return this.pad && /xbox|045e|xinput|microsoft/i.test(this.pad.id) ? 'xbox' : this.pad && /054c|dualsense|dualshock|playstation|wireless controller|sony/i.test(this.pad.id) ? 'ps' : 'xbox'; }
  // Alle Controller auf dieselbe Belegung bringen. Aktiv ist nur, wer sich gegenüber seiner Ruhelage verändert:
  // Manche Tastaturen, Mäuse und Treiber melden sich als Gamepad mit dauerhaft ausgelenkten Achsen.
  pads() {
    this.rest = this.rest || new Map(); const out = [], seen = new Set();
    for (const p of navigator.getGamepads ? [...navigator.getGamepads()] : []) {
      if (!p || !p.connected || p.buttons.length < 10) continue; const key = p.index + p.id, n = p.buttons.length, raw = p.buttons.map(b => b.pressed || b.value > 0.35); seen.add(key);
      let r = this.rest.get(key); if (!r) this.rest.set(key, r = { ax: p.axes.map(a => Math.abs(a) > 0.45 ? a : 0), last: raw, moved: p.axes.map(a => Math.abs(a) <= 0.45) });
      const A = p.axes.map((a, i) => { if (!r.moved[i]) { if (Math.abs(a - r.ax[i]) > 0.25) r.moved[i] = true; else return 0; } return a; });
      const std = p.mapping === 'standard'; let down = raw, axes = A;
      if (!std) {
        const sony = /054c|dualshock|dualsense|wireless controller|playstation/i.test(p.id); axes = [A[0] || 0, A[1] || 0, A[2] || 0, (p.axes.length > 5 ? A[5] : A[3]) || 0];
        if (sony) { const d = Array(18).fill(false); [2, 0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 16, 17].forEach((to, from) => { d[to] = !!raw[from]; }); if (n >= 18) [12, 13, 14, 15].forEach((to, k) => { d[to] = raw[14 + k]; }); down = d; }
        const h = p.axes[9]; if (h !== undefined && h >= -1.05 && h <= 1.05 && r.moved[9]) { const k = Math.round((h + 1) * 3.5) % 8; down = down.slice(); if (k === 7 || k <= 1) down[12] = true; if (k >= 1 && k <= 3) down[15] = true; if (k >= 3 && k <= 5) down[13] = true; if (k >= 5 && k <= 7) down[14] = true; }
      }
      const active = raw.some((b, i) => b && !r.last[i]) || axes.slice(0, 4).some(a => Math.abs(a) > 0.5); r.last = raw;
      out.push({ id: p.id, index: p.index, std, mapping: p.mapping, axes, down, active, vibrationActuator: p.vibrationActuator });
    }
    for (const k of this.rest.keys()) if (!seen.has(k)) this.rest.delete(k); this.list = out; return out;
  }
  // einmal pro Bild: Controller lesen
  poll() {
    const L = this.pads(); let g = null;
    for (const p of L) if (p.active) { if (!g || p.std || !g.std) g = p; this.src = 'pad'; }
    if (!g) g = L.find(p => this.pad && p.index === this.pad.index) || L.find(p => p.std) || L[0] || null;
    if (!!g !== !!this.pad || (g && this.pad && g.id !== this.pad.id)) { this.pad = g; this.pb = []; if (this.onpad) this.onpad(g); } this.pad = g;
    const dz = this.set.dead, ax = (x, y) => { const l = Math.hypot(x, y); if (l < dz) return [0, 0]; const k = Math.min(1, (l - dz) / (0.95 - dz)) / l; return [x * k, y * k]; };
    this.pads_.clear(); if (!g) { this.padMove = [0, 0]; this.look = [0, 0]; this.pb = []; return; }
    this.padMove = ax(g.axes[0], g.axes[1]); this.look = ax(g.axes[2] || 0, g.axes[3] || 0); const pr = g.down, ed = i => pr[i] && !this.pb[i];
    const LY = LAYOUT[this.set.layout] || LAYOUT.fifa; for (const i in LY) if (pr[i]) this.pads_.add(LY[i]); if (ed(4)) this.press(LY[4]); for (const i in LY) if (+i !== 4 && ed(i)) this.press(LY[i]); if (!pr[4] && this.pb[4]) this.release(LY[4]);
    if (ed(9)) this.ev.push('menu'); if (ed(12)) this.ev.push('ballcam'); if (ed(13)) this.ev.push('viewm'); this.padScore = pr[8] || pr[17];
    for (const [i, a] of [[0, 'ok'], [1, 'back'], [12, 'nup'], [13, 'ndown'], [14, 'nleft'], [15, 'nright'], [3, 'alt']]) if (ed(i)) this.ev.push(a);
    const [mx, my] = this.padMove, n = performance.now(); if (Math.hypot(mx, my) > 0.6) { if (n > this.navT) { this.ev.push(Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'nright' : 'nleft') : my > 0 ? 'ndown' : 'nup'); this.navT = n + (this.navH ? 140 : 380); this.navH = true; } } else { this.navT = 0; this.navH = false; }
    this.pb = pr;
  }
  // Eingabe für einen Rechenschritt: Tasten-Bits und Tricknummer
  bits() {
    let b = this.latch; this.latch = 0; this.stell = this.raus = false;
    for (const a in BIT) if (this.held(a)) b |= BIT[a];
    for (const a in LAGE.ball) if (this.tap.has(a) || this.held(a)) { const m = this.mean[a] || 0; if (m === 'stell') this.stell = true; else if (m === 'raus') this.raus = true; else b |= m; } this.tap.clear();
    if (this.set.assist) b |= B.ASSIST; if (this.src === 'pad') b |= B.STICK; return b;
  }
  trick() { const k = this.trk; this.trk = 0; return this.lage === 'ball' ? k : 0; }
  move() { let x = 0, y = 0; if (this.key('up')) y -= 1; if (this.key('down')) y += 1; if (this.key('left')) x -= 1; if (this.key('right')) x += 1; const l = Math.hypot(x, y); return this.mv0 = l ? [x / l, y / l] : this.padMove; }
  rumble(s, w, ms) { const v = this.pad && this.pad.vibrationActuator; if (this.src === 'pad' && this.set.rumble && v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: w }).catch(() => {}); }
  clear() { this.latch = 0; this.tap.clear(); this.mean = {}; this.trk = 0; this.dx = this.dy = 0; this.keys.clear(); }
}
