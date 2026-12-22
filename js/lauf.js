// Laufmodell: Eine Figur hat Tempo und Laufrichtung, keine frei drehbare Geschwindigkeit.
// Antritt flacht nach oben ab, Kurven haben einen Radius, Kehrtwenden brauchen einen Stemmschritt, und jede Kraft baut sich in wenigen Hundertsteln auf.
const hyp = Math.hypot, wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; }, cl = (v, a, b) => v < a ? a : v > b ? b : v;

// tx, tz: Wunschgeschwindigkeit. o: A Antritt, br Bremse, grip Seitenhalt
export function locomote(p, tx, tz, dt, o) {
  const w = hyp(tx, tz); let v = hyp(p.vx, p.vz); const k = 1 - Math.exp(-dt / 0.042);
  if (v < 1.1 || (w < 0.15 && v < 1.6)) { // fast im Stand: Richtung frei wählen, Kraft trotzdem weich aufbauen
    const ex = tx - p.vx, ez = tz - p.vz, e = hyp(ex, ez), a = Math.min(w > 0.15 ? o.A : o.br, e * 16); p.tr *= 1 - k; p.ac += (a - Math.max(0, p.ac)) * k; if (p.ac < 0) p.ac = 0;
    const s = Math.min(e, Math.max(p.ac, 5) * dt); if (e > 1e-5) { p.vx += ex / e * s; p.vz += ez / e * s; } if (w < 0.15 && hyp(p.vx, p.vz) < 0.05) p.vx = p.vz = 0; return;
  }
  let h = Math.atan2(p.vz, p.vx), wr = 0, ac;
  if (w < 0.15) ac = -o.br * (0.55 + 0.45 * Math.min(1, v / 4)); // auslaufen
  else {
    const d = wrap(Math.atan2(tz, tx) - h), ad = Math.abs(d);
    if (ad > 1.95 && v > 1.8) { ac = -o.br * 1.45; wr = 0; } // Stemmschritt: erst abfangen, dann neu antreten
    else {
      wr = cl(d * 9.5, -1, 1) * 0; const mx = Math.min(13, o.grip / v); wr = cl(d * 9.5, -mx, mx);
      const u = Math.min(1, ad / 1.9), T = w * (1 - 0.46 * u * u * (3 - 2 * u) * Math.min(1, v / 7));
      ac = T >= v ? o.A * cl(1.12 - v / T, 0, 1) : Math.max(-o.br, (T - v) * 8);
    }
  }
  p.tr += (wr - p.tr) * k; p.ac += (ac - p.ac) * k; h += p.tr * dt; v = Math.max(0, v + p.ac * dt); p.vx = Math.cos(h) * v; p.vz = Math.sin(h) * v;
}

// Körper dreht wie eine gedämpfte Feder: läuft an, schwingt nicht über.
export function turnBody(p, face, dt, w0) { const e = wrap(face - p.yaw); p.yr += (w0 * w0 * e - 2 * w0 * p.yr) * dt; p.yr = cl(p.yr, -22, 22); p.yaw = wrap(p.yaw + p.yr * dt); }
