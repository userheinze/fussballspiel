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
// Schutz vor Zugriffen. tf: Trickmüdigkeit, wer nur noch zaubert, wird berechenbar.
export const safe = p => { const T = trickOf(p), f = p.tf || 0; return !!(T && T.inv && p.st === 5 && p.t > T.inv[0] + 0.05 * f && p.t < T.inv[1] * (0.82 + 0.18 * p.S.technik) * (1 - 0.38 * f) + (p.S.id === 'tottimax' ? 0.06 : 0)); };

// Trick-Taste halten, dazu eine Aktionstaste. Die Richtung des linken Sticks (aus Sicht der Figur) entscheidet, welcher Trick kommt.
export const TAFEL = {
  pass: { mitte: 'roller', vor: 'hacke', seite: 'finte', zurueck: 'zurueck' },
  lob: { mitte: 'croqueta', vor: 'roulette', seite: 'uebersteiger', zurueck: 'cruyff' },
  thru: { mitte: 'lupfer', vor: 'regenbogen', seite: 'elastico', zurueck: 'spin' },
};
export function richtung(f, s) { if (hyp(f, s) < 0.35) return 'mitte'; const a = abs(Math.atan2(s, f)); return a < 0.62 ? 'vor' : a > 2.15 ? 'zurueck' : 'seite'; }
// [Trick, Tasten, Richtung, Hinweis]; 'mod' = Trick-Taste
export const LISTE = [['finte', ['mod', 'pass'], 'seite'], ['uebersteiger', ['mod', 'lob'], 'seite'], ['elastico', ['mod', 'thru'], 'seite'], ['hacke', ['mod', 'pass'], 'vor'], ['roulette', ['mod', 'lob'], 'vor'], ['regenbogen', ['mod', 'thru'], 'vor'], ['zurueck', ['mod', 'pass'], 'zurueck'], ['cruyff', ['mod', 'lob'], 'zurueck'], ['spin', ['mod', 'thru'], 'zurueck'], ['roller', ['mod', 'pass'], 'mitte'], ['croqueta', ['mod', 'lob'], 'mitte'], ['lupfer', ['mod', 'thru'], 'mitte'], ['tunnel', ['mod', 'fin'], ''], ['vorlegen', ['fin', 'fin'], ''], ['schussfinte', ['shoot', 'pass'], '']];
export const WOHIN = { mitte: 'Stick loslassen', vor: 'geradeaus laufen', seite: 'Stick zur Seite', zurueck: 'Stick nach hinten' };
void PI; void min; void max;
