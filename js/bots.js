// Computergegner. Liefert pro Tick eine Eingabe wie ein menschlicher Spieler.
import { B, ST, PH, ABILITIES } from './config.js';
import { clamp, wrap, sgn, GRAV } from './sim.js';
import { TK } from './tricks.js';
const hyp = Math.hypot;

const LEVEL = [
  { react: 0.42, err: 0.16, tackle: 0.35, trick: 0.15, spd: 0.7, save: 0.4, range: 0.8 },
  { react: 0.24, err: 0.085, tackle: 0.65, trick: 0.45, spd: 0.9, save: 0.62, range: 1 },
  { react: 0.12, err: 0.035, tackle: 0.95, trick: 0.85, spd: 1, save: 0.85, range: 1.15 },
];

// Bots drücken den Stick nicht ruckartig: Richtung läuft weich nach.
export function botInput(sim, i, m) {
  const o = think(sim, i, m), q = m.sm || (m.sm = [0, 0]), p = sim.players[i], hard = o.b & (B.TACKLE | B.SLIDE | B.DIVE) || o.k || p.gk ? 1 : 0.16; q[0] += (o.mx - q[0]) * hard; q[1] += (o.mz - q[1]) * hard; m.out = m.out || {}; const l = hyp(q[0], q[1]); return Object.assign(m.out, o, { mx: l < 0.05 ? 0 : q[0], mz: l < 0.05 ? 0 : q[1] });
}
function think(sim, i, m) {
  const p = sim.players[i], F = sim.F, L = LEVEL[sim.cfg.level] || LEVEL[1], s = sgn(p.team);
  const o = m.inp || (m.inp = { mx: 0, mz: 0, ay: p.yaw, ap: 0, b: 0 });
  o.b = 0; o.k = 0; if (m.go > 0) m.go -= 1 / 60; if (m.fool > 0) m.fool -= 1 / 60; if (m.run > 0) m.run -= 1 / 60;
  if (sim.phase === PH.COUNT || sim.phase === PH.END || p.pen > 0) { o.mx = o.mz = 0; o.ay = p.team ? Math.PI : 0; m.plan = null; if (sim.phase === PH.END && sim.tick % 170 === i * 9) o.b = B.EM1 << (i % 4); return o; }
  if (sim.phase === PH.GOAL) { m.plan = null; const won = 1 - sim.conceded === p.team; o.mx *= 0.9; o.mz *= 0.9; if (sim.pt > 0.4 && sim.pt < 0.45) o.b = won ? (B.EM1 << (i % 3 === 1 ? 2 : 0)) : B.EM4; return o; }

  if (sim.cfg.train) { const h = sim.players.find(q => !q.bot) || p, a = Math.atan2(h.z - p.z, h.x - p.x); o.ay = a; const x = clamp(h.x + Math.cos(h.yaw) * 5, -F.L + 3, F.L - 3), z = clamp(h.z + Math.sin(h.yaw) * 5, -F.W + 2, F.W - 2); if (!m.tr || hyp(m.tr[0] - h.x, m.tr[1] - h.z) > 9) m.tr = [x, z]; const dx = m.tr[0] - p.x, dz = m.tr[1] - p.z, d = hyp(dx, dz); o.mx = d > 0.5 ? dx / d * 0.7 : 0; o.mz = d > 0.5 ? dz / d * 0.7 : 0; return o; }

  // Den wichtigsten Ball wählen: den eigenen, sonst den nächstgelegenen
  let b = sim.balls[p.ball >= 0 ? p.ball : 0];
  if (p.ball < 0 && sim.balls.length > 1) { let bd = 1e9; for (const q of sim.balls) { if (q.wait > 0) continue; const d = hyp(q.x - p.x, q.z - p.z) + (q.own >= 0 && sim.players[q.own].team === p.team ? 9 : 0); if (d < bd) { bd = d; b = q; } } }
  const go = (x, z, fast, stop = 0.4) => {
    const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz);
    if (d < stop) { o.mx = o.mz = 0; return d; }
    const k = Math.min(1, d / 1.2) * (sim.cfg.level === 0 ? 0.88 : 1); o.mx = dx / d * k; o.mz = dz / d * k; if (fast && d > 2.5 && p.sta > 0.2) o.b |= B.SPRINT; return d;
  };
  const mates = sim.players.filter(q => q.team === p.team && q !== p && q.pen <= 0), foes = sim.players.filter(q => q.team !== p.team && q.pen <= 0);
  const owner = b.own >= 0 ? sim.players[b.own] : null;

  // Laufende Aktion zu Ende führen (Zielen, Aufladen, Loslassen)
  if (m.plan) {
    const q = m.plan; q.t -= 1 / 60;
    if (p.ball < 0 || p.st !== ST.RUN) { m.plan = null; } else {
      o.ay = q.ay; o.ap = q.ap; o.mx *= 0.8; o.mz *= 0.8;
      if (q.t > 0) o.b |= q.btn | (q.lob ? B.MOD : 0); else { o.b |= q.lob ? B.MOD : 0; m.plan = null; }
      return o;
    }
  }
  m.think = (m.think || 0) - 1 / 60;

  if (p.ball >= 0) return withBall();
  if (p.kb || (p.gk && !mates.some(q => q.kb) && (!owner || owner.team !== p.team))) return keeper();

  // Wer ist am nächsten dran? Der jagt, der Rest verteilt sich.
  const eta = q => hyp(b.x + b.vx * 0.35 - q.x, b.z + b.vz * 0.35 - q.z);
  const field = mates.filter(q => !q.kb), rank = m.run > 0 && !owner ? 0 : field.filter(q => eta(q) < eta(p) - (m.chase ? 0.8 : 0)).length;
  if (rank > 0 && sim.tick - sim.press[p.team] < 12 && owner && owner.team !== p.team && field.filter(q => q.bot && eta(q) < eta(p)).length === 0) return hunt();
  m.chase = rank === 0;
  o.ay = Math.atan2(b.z - p.z, b.x - p.x); o.ap = 0;
  if (owner && owner.team === p.team) return support();
  if (rank === 0) {
    if (!owner) {
      const t = clamp(eta(p) / 9, 0, 0.9), x = b.x + b.vx * t, z = b.z + b.vz * t;
      const d = go(clamp(x, -F.L + 0.5, F.L - 0.5), clamp(z, -F.W + 0.5, F.W - 0.5), true, 0.15);
      if (d > 5 && p.eff >= 1 && Math.random() < 0.02) o.b |= B.EFFORT;
      // Hoher Ball vor dem Tor: direkt abnehmen
      if (b.y > 0.7 && b.y < 2.4 && hyp(b.x - p.x, b.z - p.z) < 2 && s * p.x > F.L * 0.35 && Math.random() < 0.08 * L.trick) { aimGoal(0); o.b |= B.SHOOT; }
      return o;
    }
    return hunt();
  }
  // Zweite Reihe: Gegner decken oder Räume zustellen
  const k = rank - 1, tx = clamp(b.x - s * (5 + 3 * k), -F.L + 2.5, F.L - 2.5);
  let free = null, fd = 1e9; for (const q of foes) { if (q.kb || q === owner) continue; const d = hyp(q.x - p.x, q.z - p.z); if (d < fd) { fd = d; free = q; } }
  if (free && k === 0) go(free.x - s * 1.6, free.z * 0.85 + b.z * 0.15, fd > 6); else go(tx, (k % 2 ? -1 : 1) * F.W * 0.35 + b.z * 0.3, false, 1);
  return o;

  // Gegner hat den Ball: zwischen Ball und Tor kommen, seitlich stellen, im richtigen Moment zugreifen
  function hunt() {
    const d = hyp(owner.x - p.x, owner.z - p.z), gx = -s * F.L, ux = gx - owner.x, uz = -owner.z, ul = hyp(ux, uz) || 1, lv = sim.cfg.level, lead = clamp(d / 10, 0, 0.6);
    const side = ((p.x - owner.x) * ux + (p.z - owner.z) * uz) / ul, gap = d < 3.4 && side > 0.3 ? 1.35 : 0.7; // steht schon torseitig: Abstand halten statt reinrennen
    go(owner.x + owner.vx * lead + ux / ul * gap, owner.z + owner.vz * lead + uz / ul * gap, d > 2.6 || side < 0, 0.1); o.ay = Math.atan2(owner.z - p.z, owner.x - p.x); if (d < 3.4 && side > 0.3 && lv) { o.b |= B.STANCE; o.b &= ~B.SPRINT; }
    if (m.fool > 0) { const l = d || 1, sx = -(owner.z - p.z) / l * (m.foolS || 1), sz = (owner.x - p.x) / l * (m.foolS || 1); o.mx = sx * 0.8; o.mz = sz * 0.8; o.b &= ~B.SPRINT; return o; } // auf die Finte reingefallen
    if (m.keep > 0) { m.keep -= 1 / 60; o.b |= B.TACKLE; return o; }
    if (d < 2.0 && m.think <= 0 && !owner.hold) {
      const trick = owner.st === ST.SKILL, late = trick && owner.t > 0.3; m.think = L.react + 0.9 + Math.random() * 1.1;
      if (trick && lv && !late) { m.think = 0.12; return o; } // Trick abwarten
      if (Math.random() < L.tackle) { o.b |= B.TACKLE; o.b &= ~B.STANCE; o.mx = (owner.x + owner.vx * 0.12 - p.x) / d; o.mz = (owner.z + owner.vz * 0.12 - p.z) / d; if (d > 1.5 && Math.random() < 0.5) m.keep = 0.2; } else if (side < 0 && d > 1.2 && Math.random() < 0.03 * L.tackle) { o.b |= B.SLIDE; o.mx = (owner.x + owner.vx * 0.2 - p.x) / d; o.mz = (owner.z + owner.vz * 0.2 - p.z) / d; }
    }
    if (d < 5 && sim.mode.abil && Math.random() < 0.012) o.b |= B.ABIL;
    return o;
  }

  function support() {
    if (m.go > 0) { const z = clamp(p.z + (Math.abs(p.z) < 2 ? (p.id > owner.id ? 1 : -1) * 3 : 0), -F.W + 2, F.W - 2); go(clamp(owner.x + s * 13, -F.L + 3, F.L - 3), z * 0.8, true, 0.8); return o; } // losgeschickt
    const n = field.indexOf(owner) >= 0 ? field.filter(q => q !== owner && q.id < p.id).length : 0;
    if (!m.spot || m.think <= 0) {
      m.think = 0.7 + Math.random() * 0.8;
      const ahead = [0.28, -0.05, 0.5, -0.3][n % 4] * F.L, side = (owner.z > 0 ? -1 : 1) * (n % 2 ? -1 : 1);
      m.spot = [clamp(owner.x + s * ahead * (0.7 + Math.random() * 0.6), -F.L + 3, F.L - 3), side * F.W * (0.35 + Math.random() * 0.4)];
    }
    go(m.spot[0], m.spot[1], hyp(m.spot[0] - p.x, m.spot[1] - p.z) > 5, 0.8);
    if (sim.tick % 500 === i * 37 && s * p.x > s * owner.x) o.b |= B.CALL;
    return o;
  }

  function aimGoal(charge) {
    const gx = s * F.L, k = foes.find(q => q.gk), aimZ = (k && Math.abs(k.z) > 0.25 ? -Math.sign(k.z) : Math.random() < 0.5 ? -1 : 1) * (F.gw - 0.45) * (0.75 + Math.random() * 0.25);
    const aimY = 0.35 + Math.random() * (F.gh - 0.8), dx = gx - p.x, dz = aimZ - p.z, d = hyp(dx, dz);
    o.ay = wrap(Math.atan2(dz, dx) + (Math.random() - 0.5) * 2 * L.err); o.ap = Math.atan2(aimY - 1.2, d) + (Math.random() - 0.3) * L.err * 0.8;
    if (charge) m.plan = { btn: B.SHOOT, t: charge, ay: o.ay, ap: o.ap };
  }
  function passTo(q, lob) {
    m.plan = { btn: B.PASS, t: 0.1, ay: Math.atan2(q.z + q.vz * 0.3 - p.z, q.x + q.vx * 0.3 - p.x), ap: 0, lob };
  }
  function lane(x, z) { // Abstand des nächsten Gegners zur Linie Spieler–Punkt
    const dx = x - p.x, dz = z - p.z, l2 = dx * dx + dz * dz || 1; let md = 9;
    for (const q of foes) { const t = clamp(((q.x - p.x) * dx + (q.z - p.z) * dz) / l2, 0, 1); if (t < 0.05) continue; md = Math.min(md, hyp(p.x + dx * t - q.x, p.z + dz * t - q.z)); }
    return md;
  }
  function bestMate() {
    let best = null, bs = -1e9;
    for (const q of mates) {
      if (q.kb) continue; const d = hyp(q.x - p.x, q.z - p.z); if (d < 3 || d > 26) continue;
      const open = Math.min(5, ...foes.map(f => hyp(f.x - q.x, f.z - q.z))), v = s * (q.x - p.x) * 0.35 + open * 1.4 + Math.min(2, lane(q.x, q.z)) * 2 - (q.bot ? 0 : -1.5);
      if (v > bs) { bs = v; best = q; }
    }
    return best && { q: best, v: bs };
  }
  function withBall() {
    const gx = s * F.L, dg = hyp(gx - p.x, p.z), range = Math.min(15, F.L * 0.8) * L.range;
    let near = null, nd = 1e9; for (const q of foes) { const d = hyp(q.x - p.x, q.z - p.z); if (d < nd) { nd = d; near = q; } }
    if (p.hold) {
      o.mx = s * 0.4; o.mz = 0; o.ay = p.team ? Math.PI : 0; m.holdT = (m.holdT || 0) + 1 / 60;
      if (m.holdT > 0.7) { m.holdT = 0; const t = bestMate(); if (t && t.v > 3) passTo(t.q, hyp(t.q.x - p.x, t.q.z - p.z) > 11); else m.plan = { btn: B.SHOOT, t: 0.4, ay: (p.team ? Math.PI : 0) + (Math.random() - 0.5) * 0.8, ap: 0.25, lob: 1 }; }
      return o;
    }
    m.holdT = 0;
    const press = near && nd < 2.6;
    if (m.think <= 0) {
      m.think = L.react * (0.7 + Math.random() * 0.6);
      const ang = Math.abs(p.z) < F.gw + (F.L - s * p.x) * 1.1, clear = lane(gx, p.z * 0.2);
      if (dg < range && ang && (clear > 0.8 || dg < 7) && Math.random() < 0.65) { aimGoal(0.16 + Math.min(0.42, dg * 0.022)); return o; }
      const t = bestMate();
      if (t && ((press && t.v > 4) || (t.v > 9 && Math.random() < 0.3) || (s * p.x < -F.L * 0.55 && t.v > 5 && Math.random() < 0.4))) { passTo(t.q, lane(t.q.x, t.q.z) < 0.9); return o; }
      if (press && Math.random() < L.trick) {
        const a = Math.atan2(near.z - p.z, near.x - p.x), d = Math.random() < 0.5 ? 1 : -1, c = a + d * 1.35;
        o.mx = Math.cos(c); o.mz = Math.sin(c); const L2 = ['uebersteiger', 'finte', 'croqueta', 'roller', 'elastico', 'roulette', 'spin', 'schussfinte'], sd = -Math.sin(p.yaw) * o.mx + Math.cos(p.yaw) * o.mz > 0 ? 1 : -1; o.k = Math.random() < 0.88 ? TK[L2[Math.floor(Math.random() * L2.length)]] * sd : Math.random() < 0.5 ? TK.regenbogen : TK.tunnel; return o;
      }
      if (sim.mode.abil && Math.random() < 0.25) { const a = ABILITIES[sim.mode.chaos ? Math.max(0, p.box - 1) : p.abil].id; if (a === 'feuer' ? dg < range * 1.3 : a !== 'mauer' || press) o.b |= B.ABIL; }
      if (!press && nd > 7 && dg > 13 && Math.random() < 0.12) { o.mx = s; o.mz = 0; o.b |= B.PUSH; return o; }
    }
    // Dribbeln: Richtung Tor, Gegner und Banden ausweichen
    let vx = gx - p.x, vz = -p.z * 0.9 + (Math.abs(vx) > 8 ? Math.sin(sim.tick * 0.013 + i * 2) * 5 : 0); const l = hyp(vx, vz) || 1; vx /= l; vz /= l;
    for (const q of foes) { const dx = p.x - q.x, dz = p.z - q.z, d = hyp(dx, dz); if (d < 4.5 && d > 0.1 && -s * dx > -1) { const w = (4.5 - d) / 4.5 * 1.3; const side = dz * 1 >= 0 ? 1 : -1; vz += side * w; vx += dx / d * w * 0.3; } }
    if (Math.abs(p.z) > F.W - 1.8) vz -= Math.sign(p.z) * 0.8;
    const n = hyp(vx, vz) || 1; o.mx = vx / n; o.mz = vz / n; o.ay = Math.atan2(vz, vx);
    if (p.sta > 0.25 && (nd < 5 || dg > 9)) o.b |= B.SPRINT;
    if (press && Math.random() < 0.015) o.b |= B.TACKLE;
    return o;
  }

  function keeper() {
    const gx = -s * F.L, dx = b.x - gx, dz = b.z, d = hyp(dx, dz) || 1; o.ay = Math.atan2(b.z - p.z, b.x - p.x); o.ap = 0;
    const toward = b.vx * -s;
    if (!owner && toward > 8) {
      const t = (Math.abs(b.x - p.x)) / toward, cz = b.z + b.vz * t + (b.sp || 0) * b.vx * t * t * 0.5, cy = b.y + b.vy * t - GRAV * sim.env.grav * t * t / 2;
      if (Math.abs(cz) < F.gw + 0.8 && cy < F.gh + 0.6) {
        const e = cz - p.z; if (Math.abs(e) > 0.35) { o.mx = 0; o.mz = Math.sign(e); o.b |= B.SPRINT; } else o.mx = o.mz = 0;
        if (m.shot !== b.lastT) { m.shot = b.lastT; m.willSave = Math.random() < L.save; m.saw = sim.tick; }
        if (m.willSave && sim.tick - m.saw > L.react * 60 * 0.6 && t < 0.42 && (Math.abs(e) > 0.8 || cy > 1.7) && Math.abs(e) < 4.2) { o.mx = Math.abs(e) > 0.3 ? 0 : s * 0.3; o.mz = Math.sign(e); o.b |= B.DIVE; }
        return o;
      }
    }
    if (!owner && d < F.box + 1.5 && hyp(b.vx, b.vz) < 9 && !foes.some(q => hyp(q.x - b.x, q.z - b.z) < hyp(p.x - b.x, p.z - b.z) - 1)) { go(b.x, b.z, true, 0.1); return o; }
    if (owner && owner.team !== p.team && sim.tick - sim.rush[p.team] < 10 && !owner.hold) { const k = hyp(owner.x - p.x, owner.z - p.z); go(owner.x + owner.vx * 0.2, owner.z + owner.vz * 0.2, true, 0.1); if (k < 1.9 && m.think <= 0) { m.think = 0.6; o.b |= k > 1.3 ? B.DIVE : B.TACKLE; } return o; }
    if (owner && owner.team !== p.team && d < 5.5 && hyp(owner.x - p.x, owner.z - p.z) < 1.9 && m.think <= 0) { m.think = 0.5 + L.react; o.b |= B.TACKLE; o.mx = (owner.x - p.x); o.mz = (owner.z - p.z); return o; }
    const out = clamp(d * 0.16, 0.7, 2.6); go(gx + dx / d * out, clamp(dz / d * out * 1.15, -F.gw, F.gw), false, 0.15);
    if (owner && owner.team === p.team) o.ay = p.team ? Math.PI : 0;
    return o;
  }
}
