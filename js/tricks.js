// Tricks: Weg der Figur, Weg des Balls und Drehung als Kurven über der Zeit, dazu die Erkennung der Stick- und Tastenmuster.
// Alles im Rahmen der Laufrichtung beim Start: [Zeit, vor, zur Seite]. Seite zählt in Trickrichtung (rechts = 1, links = -1).
const { hypot: hyp, PI, abs, min, max } = Math;
export const TRICKS = [null,
  { id: 'uebersteiger', name: 'Übersteiger', dur: 0.46, out: 0.32, inv: [0.08, 0.40], sta: 0.07, v: [[0, 5.2, 0], [0.16, 5.0, -1.4], [0.27, 5.6, 3.2], [0.46, 6.6, 5.0]], b: [[0, 0.72, 0.06], [0.18, 0.80, 0.0], [0.28, 0.74, 0.16], [0.46, 0.92, 0.46]], y: [[0, 0], [0.2, -0.12], [0.46, 0.66]] },
  { id: 'finte', name: 'Körpertäuschung', dur: 0.36, out: 0.24, inv: [0.06, 0.30], sta: 0.05, v: [[0, 5.4, 0], [0.12, 5.0, -2.2], [0.21, 5.8, 3.8], [0.36, 6.6, 5.6]], b: [[0, 0.66, 0.05], [0.14, 0.70, 0.02], [0.23, 0.70, 0.26], [0.36, 0.90, 0.52]], y: [[0, 0], [0.12, -0.2], [0.36, 0.74]] },
  { id: 'roller', name: 'Ballroller', dur: 0.42, out: 0.32, inv: [0.08, 0.36], sta: 0.05, v: [[0, 3.6, 0], [0.12, 2.4, 4.6], [0.30, 2.8, 5.2], [0.42, 4.4, 3.6]], b: [[0, 0.60, -0.02], [0.12, 0.54, 0.12], [0.26, 0.54, 0.52], [0.42, 0.66, 0.18]], y: [[0, 0], [0.42, 0.18]] },
  { id: 'croqueta', name: 'Croqueta', dur: 0.36, out: 0.26, inv: [0.05, 0.32], sta: 0.08, v: [[0, 4.2, 0], [0.08, 3.2, 6.6], [0.20, 4.6, 6.6], [0.36, 8.0, 1.6]], b: [[0, 0.46, -0.20], [0.09, 0.44, 0.05], [0.18, 0.46, 0.46], [0.36, 0.95, 0.12]], y: [[0, 0], [0.36, 0.16]] },
  { id: 'elastico', name: 'Elastico', dur: 0.42, out: 0.30, inv: [0.06, 0.38], sta: 0.10, v: [[0, 5.0, 0], [0.12, 4.8, -2.2], [0.21, 5.4, 4.6], [0.42, 7.2, 5.8]], b: [[0, 0.64, 0.02], [0.11, 0.70, -0.46], [0.17, 0.72, -0.30], [0.25, 0.70, 0.36], [0.42, 0.95, 0.50]], y: [[0, 0], [0.13, -0.25], [0.42, 0.80]] },
  { id: 'roulette', name: 'Roulette', dur: 0.60, out: 0.48, inv: [0.08, 0.50], sta: 0.12, v: [[0, 4.8, 0], [0.18, 3.2, 3.0], [0.40, 4.2, 2.4], [0.60, 7.4, 0.6]], b: [[0, 0.52, 0.02], [0.14, 0.30, 0.10], [0.30, 0.18, 0.36], [0.44, 0.44, 0.30], [0.60, 0.95, 0.06]], y: [[0, 0], [0.60, 0.05]] },
  { id: 'hacke', name: 'Hackentrick', dur: 0.44, out: 0.36, inv: [0.12, 0.34], sta: 0.09, v: [[0, 5.6, 0], [0.18, 5.2, 0], [0.30, 8.6, 0], [0.44, 9.6, 0]], b: [[0, 0.42, 0.04], [0.10, 0.10, 0.04], [0.18, -0.22, 0.02], [0.32, 0.80, 0.0], [0.44, 1.25, 0.04]], y: [[0, 0], [0.44, 0]] },
  { id: 'regenbogen', name: 'Regenbogen', kick: 4, sta: 0.10 },
  { id: 'zurueck', name: 'Zurückziehen', dur: 0.46, out: 0.36, inv: [0.06, 0.32], sta: 0.05, v: [[0, 2.6, 0], [0.14, 0.2, 0], [0.28, -2.6, 0.3], [0.46, -5.6, 0]], b: [[0, 0.62, 0.02], [0.12, 0.34, 0.10], [0.26, -0.30, 0.16], [0.46, -0.82, 0.05]], y: [[0, 0], [0.12, 0.35], [0.46, PI]] },
  { id: 'schussfinte', name: 'Schusstäuschung', dur: 0.46, out: 0.36, inv: [0.12, 0.42], sta: 0.06, v: [[0, 3.6, 0], [0.18, 1.8, 0.2], [0.28, 3.8, 4.4], [0.46, 5.4, 6.0]], b: [[0, 0.70, 0.08], [0.18, 0.62, 0.10], [0.30, 0.52, 0.48], [0.46, 0.72, 0.62]], y: [[0, 0], [0.18, 0.05], [0.46, 0.95]] },
  { id: 'tunnel', name: 'Tunnel', kick: 7, sta: 0.08 },
  { id: 'vorlegen', name: 'Vorlegen', kick: 3, sta: 0.0 },
  { id: 'lupfer', name: 'Lupfer', kick: 5, sta: 0.06 },
  { id: 'cruyff', name: 'Cruyff-Drehung', dur: 0.48, out: 0.38, inv: [0.10, 0.42], sta: 0.07, v: [[0, 4.0, 0], [0.16, 1.6, 0.2], [0.30, -0.8, 3.0], [0.48, -3.0, 6.0]], b: [[0, 0.70, 0.06], [0.14, 0.60, 0.14], [0.26, 0.10, 0.40], [0.48, -0.24, 0.90]], y: [[0, 0], [0.14, -0.15], [0.48, 2.05]] },
  { id: 'spin', name: 'McGeady-Drehung', dur: 0.46, out: 0.36, inv: [0.08, 0.42], sta: 0.09, v: [[0, 4.6, 0], [0.14, 3.0, 1.0], [0.28, 2.0, 5.0], [0.46, 1.2, 7.4]], b: [[0, 0.62, 0.0], [0.12, 0.62, -0.10], [0.24, 0.50, 0.50], [0.46, 0.22, 0.98]], y: [[0, 0], [0.12, -0.3], [0.46, 1.42]] },
];
export const TK = {}; TRICKS.forEach((t, i) => { if (t) TK[t.id] = i; });
export function curve(K, t, i) { // weiche Kurve durch die Stützpunkte
  const n = K.length; if (t <= K[0][0]) return K[0][i]; if (t >= K[n - 1][0]) return K[n - 1][i]; let k = 0; while (K[k + 1][0] < t) k++;
  const tan = j => { const A = K[j - 1], B = K[j + 1]; return A && B ? (B[i] - A[i]) / (B[0] - A[0]) : 0; }, h = K[k + 1][0] - K[k][0], u = (t - K[k][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[k][i] + (u3 - 2 * u2 + u) * tan(k) * h + (3 * u2 - 2 * u3) * K[k + 1][i] + (u3 - u2) * tan(k + 1) * h;
}
export const trickOf = p => TRICKS[abs(p.sk || 0)];
export const safe = p => { const T = trickOf(p); return !!(T && T.inv && p.st === 5 && p.t > T.inv[0] && p.t < T.inv[1] * (0.86 + 0.18 * p.S.technik) + (p.S.id === 'tottimax' ? 0.07 : 0)); };

// Muster des rechten Sticks (oder Trick-Taste + Laufrichtung), alles relativ zur Blickrichtung der Figur.
// feed(vor, seite, l1, r1, jetzt) liefert die Nummer des Tricks, negativ für links, sonst 0.
export class Gesten {
  constructor() { this.reset(); }
  reset() { this.on = false; this.path = []; this.wait = null; this.t0 = 0; this.busy = false; this.last = 0; }
  feed(f, s, l1, r1, now) {
    const m = hyp(f, s); let out = 0; if (m > 0.62 && !this.on) this.l1 = l1; else if (this.on) this.l1 = l1 = l1 || this.l1;
    if (m > 0.62) {
      const o = ((Math.round(Math.atan2(s, f) / (PI / 4)) % 8) + 8) % 8; // 0 vor, 2 rechts, 4 zurück, 6 links
      if (!this.on) { this.on = true; this.path = [o]; this.t0 = now; this.busy = false; this.hold = now; } else if (this.path[this.path.length - 1] !== o) { this.path.push(o); this.hold = now; }
      if (!this.busy) {
        const P = this.path, r = this.rot(P);
        if (abs(r) >= 6) { this.busy = true; this.wait = null; return TK.roulette * (r > 0 ? 1 : -1); }
        if (P.length === 1 && (o === 2 || o === 6) && !this.wait && now - this.hold > 190) { this.busy = true; return TK.roller * (o === 2 ? 1 : -1); }
      }
    } else if (m < 0.35 && this.on) { this.on = false; if (!this.busy) out = this.end(l1, r1, now); this.path = []; }
    if (!out && !this.on && this.wait && now - this.wait.t > 210) { const w = this.wait; this.wait = null; out = this.single(w); }
    return out;
  }
  rot(P) { let r = 0; for (let i = 1; i < P.length; i++) { let d = P[i] - P[i - 1]; if (d > 4) d -= 8; if (d < -4) d += 8; if (abs(d) === 4) return 0; r += d; } return r; }
  single(w) { return w.seq === 'v' ? (w.l1 ? TK.tunnel : TK.vorlegen) : w.seq === 'z' ? (w.l1 ? TK.lupfer : TK.zurueck) : w.seq === 'zv' ? TK.lupfer : 0; }
  end(l1, r1, now) {
    const P = this.path, a = P[0], z = P[P.length - 1], r = this.rot(P), side = o => o >= 1 && o <= 3 ? 1 : o >= 5 ? -1 : 0, card = o => o === 0 || o === 7 && 0 ? 'v' : o === 4 ? 'z' : side(o) > 0 ? 'r' : 'l';
    if (abs(r) >= 3 && side(a) && side(z) && side(a) !== side(z)) { this.wait = null; return TK.elastico * side(z); }
    if (abs(r) >= 1 && P.length > 1) {
      const e = side(z) || side(a); if (e) { const w = this.wait; this.wait = null; void w; if (a === 4 || a === 3 || a === 5) { if (side(z) && z !== a) return TK.cruyff * side(z); } if (a === 0 || a === 1 || a === 7) return (abs(r) >= 3 ? TK.cruyff : TK.uebersteiger) * e; if (z === 4 || z === 3 || z === 5) return TK.cruyff * e; return TK.uebersteiger * -e; }
    }
    const c = card(z), w = this.wait && now - this.wait.t < 330 ? this.wait : null; this.wait = null;
    if (c === 'r' || c === 'l') { const s = c === 'r' ? 1 : -1; if (w && w.seq === 'v') return TK.spin * s; return (l1 ? TK.croqueta : TK.finte) * s; }
    if (w) { const q = w.seq + c; if (q === 'vz') return TK.hacke; if (q === 'zvv') return TK.regenbogen; if (q === 'zv') { this.wait = { seq: 'zv', t: now, l1 }; return 0; } if (q === 'vv') return TK.vorlegen; }
    this.wait = { seq: c, t: now, l1: l1 || (w && w.l1) }; return 0;
  }
}
// Für Steuerungsseite und Trickschule: [Trick, Stickmuster, Zusatz]
export const LISTE = [['finte', '→', 'Kurz zur Seite tippen'], ['uebersteiger', '↑→', 'Von vorn zur Seite rollen'], ['roller', '→…', 'Zur Seite drücken und halten'], ['zurueck', '↓', 'Kurz nach hinten tippen'], ['hacke', '↑ ↓', 'Vor, dann zurück'], ['elastico', '←↓→', 'Halbkreis über hinten'], ['roulette', '↓←↑→', 'Dreiviertelkreis oder mehr'], ['cruyff', '↓→', 'Von hinten zur Seite rollen'], ['spin', '↑ →', 'Vor tippen, dann zur Seite tippen'], ['croqueta', 'L1 + →', 'L1 halten, zur Seite tippen'], ['regenbogen', '↓ ↑ ↑', 'Zurück, vor, vor'], ['lupfer', '↓ ↑', 'Zurück, vor'], ['tunnel', 'L1 + ↑', 'L1 halten, vor tippen'], ['vorlegen', '↑', 'Kurz nach vorn tippen'], ['schussfinte', '○ ✕', 'Schuss antippen, sofort Pass']];
void min; void max;
