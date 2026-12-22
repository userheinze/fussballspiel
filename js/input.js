// Maus, Tastatur und Controller. Liefert Tasten-Bits, Laufrichtung und Kamerabewegung.
import { B } from './config.js';
export const ACTIONS = [
  ['up', 'Vor', 'KeyW'], ['down', 'Zurück', 'KeyS'], ['left', 'Links', 'KeyA'], ['right', 'Rechts', 'KeyD'],
  ['shoot', 'Schuss (halten)', 'Mouse0'], ['pass', 'Pass', 'Mouse2'], ['mod', 'Lupfen (dazu halten)', 'KeyR'], ['sprint', 'Sprint, doppelt: Vollgas', 'ShiftLeft'], ['stance', 'Abschirmen', 'KeyC'],
  ['push', 'Vorlegen / Ausweichen', 'KeyF'], ['flick', 'Regenbogen-Flick', 'KeyX'], ['tackle', 'Tackling / Rempler', 'KeyE'], ['dive', 'Trick / Hechtsprung', 'Space'], ['abil', 'Superkraft', 'KeyQ'], ['call', '„Hierher!“', 'KeyT'],
  ['em1', 'Tanzen', 'Digit1'], ['em2', 'Meckern', 'Digit2'], ['em3', 'Muskeln', 'Digit3'], ['em4', 'Heulen', 'Digit4'],
  ['ballcam', 'Ballkamera', 'KeyB'], ['viewm', 'Ego / Verfolger', 'KeyV'], ['score', 'Spielstand', 'Tab'], ['full', 'Vollbild', 'KeyG'], ['menu', 'Menü', 'Escape'],
];
const BIT = { shoot: B.SHOOT, pass: B.PASS, mod: B.MOD, sprint: B.SPRINT, stance: B.STANCE, push: B.PUSH, flick: B.PUSH | B.MOD, tackle: B.TACKLE, dive: B.DIVE, abil: B.ABIL, call: B.CALL, em1: B.EM1, em2: B.EM2, em3: B.EM3, em4: B.EM4 };
const PAD = [[7, B.SHOOT], [2, B.PASS], [5, B.MOD], [4, B.SPRINT], [6, B.STANCE], [0, B.PUSH], [1, B.TACKLE], [3, B.DIVE], [10, B.ABIL], [11, B.CALL], [14, B.EM1], [15, B.EM2]];
export const PADNAMES = {
  ps: { 0: '✕', 1: '○', 2: '□', 3: '△', 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 8: 'Create', 9: 'Options', 10: 'L3', 11: 'R3', 12: '↑', 13: '↓', 14: '←', 15: '→' },
  xbox: { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'Ansicht', 9: 'Menü', 10: 'LS', 11: 'RS', 12: '↑', 13: '↓', 14: '←', 15: '→' },
};
export const keyName = c => ({ Mouse0: 'Linksklick', Mouse1: 'Mausrad', Mouse2: 'Rechtsklick', Space: 'Leertaste', ShiftLeft: 'Shift', ShiftRight: 'Shift rechts', Tab: 'Tab', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[c] || c.replace(/^(Key|Digit)/, ''));

export class Input {
  constructor(set) {
    this.set = set; this.keys = new Set(); this.latch = 0; this.dx = this.dy = 0; this.pad = null; this.src = 'kb'; this.ev = []; this.on = false; this.pb = []; this.lastSprint = 0; this.navT = 0; this.padMove = [0, 0];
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
  down(c) { this.keys.add(c); this.src = 'kb'; const a = this.act(c); if (a) this.press(a, BIT[a] || 0); if (c === 'Mouse1') this.latch |= B.MOD | B.PASS; }
  up(c) { this.keys.delete(c); }
  press(a, bit) { this.latch |= bit; if (a === 'sprint') this.sprintTap(); if (['ballcam', 'viewm', 'menu', 'full'].includes(a)) this.ev.push(a); }
  sprintTap() { const n = performance.now(); if (n - this.lastSprint < 300) { this.latch |= B.EFFORT; this.lastSprint = 0; } else this.lastSprint = n; }
  held(a) { return this.keys.has(this.bind(a)); }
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
    this.pbits = 0; if (!g) { this.padMove = [0, 0]; this.look = [0, 0]; this.pb = []; return; }
    this.padMove = ax(g.axes[0], g.axes[1]); this.look = ax(g.axes[2] || 0, g.axes[3] || 0); const pr = g.down, ed = i => pr[i] && !this.pb[i];
    for (const [i, bit] of PAD) if (pr[i]) { this.pbits |= bit; if (ed(i)) { this.latch |= bit; if (i === 4) this.sprintTap(); } }
    if (ed(9)) this.ev.push('menu'); if (ed(12)) this.ev.push('ballcam'); if (ed(13)) this.ev.push('viewm'); this.padScore = pr[8] || pr[17];
    for (const [i, a] of [[0, 'ok'], [1, 'back'], [12, 'nup'], [13, 'ndown'], [14, 'nleft'], [15, 'nright'], [3, 'alt']]) if (ed(i)) this.ev.push(a);
    const [mx, my] = this.padMove, n = performance.now(); if (Math.hypot(mx, my) > 0.6) { if (n > this.navT) { this.ev.push(Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'nright' : 'nleft') : my > 0 ? 'ndown' : 'nup'); this.navT = n + (this.navH ? 140 : 380); this.navH = true; } } else { this.navT = 0; this.navH = false; }
    this.pb = pr;
  }
  bits() { let b = this.pbits; for (const a in BIT) if (this.held(a)) b |= BIT[a]; b |= this.latch; this.latch = 0; if (this.set.assist) b |= B.ASSIST; return b; }
  move() { let x = 0, y = 0; if (this.held('up')) y -= 1; if (this.held('down')) y += 1; if (this.held('left')) x -= 1; if (this.held('right')) x += 1; const l = Math.hypot(x, y); return l ? [x / l, y / l] : this.padMove; }
  rumble(s, w, ms) { const v = this.pad && this.pad.vibrationActuator; if (this.src === 'pad' && this.set.rumble && v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: w }).catch(() => {}); }
  clear() { this.latch = 0; this.dx = this.dy = 0; this.keys.clear(); }
}
