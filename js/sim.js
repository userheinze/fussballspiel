// Spielsimulation ohne Grafik. Läuft beim Host (oder lokal) mit 60 Hz.
// stepPlayer und stepBall sind reine Funktionen, damit Mitspieler sie zur Vorhersage nutzen können.
import { TICK, SIZES, CEIL, MODES, ABILITIES, CHAOS, B, ST, PH, FIG } from './config.js';
import { CAST, STATS, statOf } from './cast.js';
import { botInput } from './bots.js';
import { locomote, turnBody } from './lauf.js';
import { SKINS, passt } from './shop.js';
import { TRICKS, TK, curve, trickOf, safe } from './tricks.js';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
export const sgn = team => team ? -1 : 1; // Angriffsrichtung auf der x-Achse
const hyp = Math.hypot;
export const GRAV = 14;
export const BALL_R = 0.24;
export const KICK_AT = 0.085;
export const PERF = [0.76, 0.93]; // Ladung für den sauberen Treffer
const TOUCH = 0.47; // Schrittphase, in der der Fuß den Ball berührt
const lerp = (a, b, k) => a + (b - a) * k;
// Schrittdauer wie in der Bewegung der Figuren, damit Fuß und Ball zusammenpassen
function stride(v, h) { v = Math.max(0.3, v / (FIG * h)); const duty = v < 2.4 ? 0.6 - 0.04 * v : Math.max(0.27, 0.5 - 0.036 * (v - 2.4)), Ls = Math.min(1, 0.3 + 0.108 * v); return [Ls / (v * duty), Ls]; }
const BUF = B.PUSH | B.TACKLE | B.DIVE | B.SLIDE, PASSES = B.PASS | B.LOB | B.THRU;
export const inInv = safe;
export function statsOf(o) { const id = CAST[o.head] ? o.head : 'mika', S = { id, h: CAST[id].h }; for (const [k] of STATS) S[k] = statOf(id, k, o.up) / 100; const K = o.up && passt(id, o.skin) && SKINS[o.skin].plus; if (K) S[K[0]] = Math.min(0.99, S[K[0]] + K[1] / 100); return S; } // Skin-Bonus zählt nur, wenn Training zählt

export function newPlayer(o) {
  return {
    id: o.id, name: o.name, team: o.team, head: o.head, skin: o.skin, up: o.up, S: statsOf(o), abil: o.abil | 0, bot: !!o.bot, kb: !!o.kb,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, st: 0, t: 0, dur: 0, dx: 1, dz: 0,
    sta: 1, eff: 1, effT: 0, chg: 0, chp: 0, btn: 0, ball: -1, hold: 0, nb: 0, vol: 0, volk: 0,
    kk: 0, lob: 0, pw: 0, cd: 0, abT: 0, abK: 0, gk: 0, pen: 0, em: 0, emT: 0, hit: 0, slip: 0, ay: 0, ap: 0, sd: 0, tired: 0,
    spd: 1, dph: 0, kq: 0, kqT: 0, tr: 0, ac: 0, yr: 0, sk: 0, tf: 0, hard: 0, tc: 0, wx: 0, wz: 0, bf: 0, bfT: 0, perf: 0, strike: 0, holdT: 0, fouls: 0, box: 0, got: 0,
    s: { goals: 0, assists: 0, saves: 0, steals: 0, shots: 0, passes: 0, style: 0, fouls: 0 },
  };
}

export function scaleOf(p) { return p.abT > 0 && p.abK === 3 ? 1.65 : 1; }
export function setState(p, st, dur = 0) { p.st = st; p.t = 0; p.dur = dur; p.hit = 0; }

// Runde Ecken: schiebt zurück ins Feld und gibt die nach außen zeigende Normale zurück.
function corner(o, F, r) {
  const cx = F.L - F.R, cz = F.W - F.R, ax = Math.abs(o.x) - cx, az = Math.abs(o.z) - cz;
  if (ax <= 0 || az <= 0) return null;
  const d = hyp(ax, az), m = F.R - r;
  if (d <= m) return null;
  const nx = ax / d * Math.sign(o.x), nz = az / d * Math.sign(o.z);
  o.x -= nx * (d - m); o.z -= nz * (d - m);
  return [nx, nz];
}

function wallPush(o, w, r) {
  const c = Math.cos(w.yaw), s = Math.sin(w.yaw), dx = o.x - w.x, dz = o.z - w.z;
  const n = dx * c + dz * s, l = -dx * s + dz * c; // n: Abstand zur Wand, l: entlang der Wand
  const hn = 0.25 + r, hl = 2.6 + r * 0.6;
  if (Math.abs(n) > hn || Math.abs(l) > hl) return null;
  const sg = n >= 0 ? 1 : -1, push = hn - Math.abs(n);
  o.x += c * sg * push; o.z += s * sg * push;
  return [-c * sg, -s * sg];
}

// Ein Tick eines Spielers. env: {F, objs, frozen, speed, slick, grav}
export function stepPlayer(p, i, dt, env) {
  const F = env.F, S = p.S; let pr = i.b & ~p.btn; const rl = p.btn & ~i.b;
  p.btn = i.b; p.ay = i.ay; p.ap = i.ap; p.strike = 0;
  p.nb = Math.max(0, p.nb - dt); p.vol = Math.max(0, p.vol - dt); p.sd = Math.max(0, p.sd - dt);
  p.cd = Math.max(0, p.cd - dt); p.tf = Math.max(0, p.tf - dt * 0.17); p.slip = Math.max(0, p.slip - dt);
  if (p.emT > 0) { p.emT = Math.max(0, p.emT - dt); if (!p.emT) p.em = 0; }
  if (p.abT > 0) p.abT = Math.max(0, p.abT - dt);
  // Zu früh gedrückt? Kurz merken und nachholen, sobald die Figur frei ist.
  p.bfT = Math.max(0, p.bfT - dt); if (pr & BUF && p.st !== ST.RUN) { p.bf = pr & BUF | (i.b & B.MOD); p.bfT = 0.2; }
  if (i.k) { p.kq = i.k; p.kqT = 0.22; } p.kqT = Math.max(0, (p.kqT || 0) - dt); p.tc = 0;
  if (p.pen > 0) {
    p.pen = Math.max(0, p.pen - dt); p.vx = p.vz = p.vy = 0; p.st = 0; p.chg = p.chp = 0;
    if (!p.pen) { p.x = 0; p.z = -(F.W - 1.2); p.y = 0; }
    return;
  }
  for (let e = 0; e < 4; e++) if (pr & (B.EM1 << e)) { p.em = e + 1; p.emT = 2.6; }
  if (env.frozen) {
    p.vx *= 0.8; p.vz *= 0.8; p.tr = p.ac = p.yr = 0; p.kqT = 0; p.yaw = wrap(p.yaw + wrap(i.ay - p.yaw) * 0.2); p.chg = p.chp = 0; p.st = 0; p.t += dt; p.y = 0; p.vy = 0;
    p.x += p.vx * dt; p.z += p.vz * dt; return;
  }
  const has = p.ball >= 0, big = scaleOf(p) > 1;
  let mx = Number.isFinite(i.mx) ? i.mx : 0, mz = Number.isFinite(i.mz) ? i.mz : 0, ml = hyp(mx, mz);
  if (ml > 1) { mx /= ml; mz /= ml; ml = 1; }
  if (ml > 0.35 && p.em && p.emT < 2.3) { p.em = 0; p.emT = 0; }
  const spMul = env.speed * p.spd;
  p.t += dt;
  let acc = 40, tx = 0, tz = 0, face = null, turn = 17, run = null;
  const slick = env.slick || p.slip > 0;

  if ((p.st === ST.KICK && p.t > 0.17) || (p.st === ST.TACKLE && p.t > 0.32)) if (p.bfT > 0 || (p.st === ST.KICK && ml > 0.5 && p.t > 0.21)) setState(p, 0); // früh aus der Bewegung aussteigen
  if (p.st === ST.SKILL && p.kqT > 0 && has && p.t >= trickOf(p).out) startTrick(p, mx, mz, ml, true); // Trick an Trick hängen
  if (p.st === ST.RUN && p.kqT > 0 && has && !p.hold) startTrick(p, mx, mz, ml, false);
  if (p.st === ST.RUN) {
    if (p.bfT > 0) { pr |= p.bf; p.bfT = 0; }
    const sprint = (i.b & B.SPRINT) && ml > 0.3 && !p.tired;
    const stance = i.b & B.STANCE;
    if (pr & B.EFFORT && p.eff >= 1 && ml > 0.3) { p.effT = S.id === 'kretschmar' ? 1.65 : 1.15; p.eff = 0; }
    p.effT = Math.max(0, p.effT - dt);
    let sp = 5.6 + S.tempo * 0.8;
    if (stance) sp = has ? 4.2 : sprint ? 6.4 : 5.0; else if (p.effT > 0) sp = 10.0 + S.tempo * 1.6; else if (sprint) sp = 7.8 + S.tempo * 1.6;
    if (has) sp *= p.hold ? 0.72 : 0.86 + S.technik * 0.09;
    if ((p.chg > 0 || p.chp > 0) && has) sp *= 0.76;
    if (big) sp *= 1.08;
    if (sprint && !stance && p.effT <= 0) {
      p.sta -= dt / (S.id === 'rosa' ? 7 : 5.2); if (p.sta <= 0) { p.sta = 0; p.tired = 1; }
    } else {
      p.sta = Math.min(1, p.sta + dt / (ml > 0.3 ? 5 : 3.2)); if (p.sta > 0.25) p.tired = 0;
      if (p.effT <= 0) p.eff = Math.min(1, p.eff + dt / (S.id === 'fuchs' ? 3.2 : 6));
    }
    tx = mx * sp * spMul; tz = mz * sp * spMul;
    p.wx = tx; p.wz = tz;
    { const v = hyp(p.vx, p.vz), t = has ? 0.80 + S.technik * 0.2 : 1; // Kraftwerte: schwere Figuren brauchen länger, technische ziehen enger
      run = { A: (27 + S.tempo * 9) * t * (p.effT > 0 ? 1.25 : 1), br: 27 + S.technik * 3, grip: (36 + S.technik * 8 + S.tempo * 4) * (has ? 0.88 + S.technik * 0.14 : 1) * (stance ? 1.4 : 1) }; turn = v > 7.4 ? 12 : 16; }
    const aim = i.b & B.STICK, busy = p.chg > 0.12 || p.chp > 0.12; face = stance || p.hold || (busy && !aim) ? i.ay : ml > 0.12 ? Math.atan2(mz, mx) : hyp(p.vx, p.vz) > 1.5 ? Math.atan2(p.vz, p.vx) : p.yaw;
    // Schuss und Pass: halten lädt auf, loslassen löst aus
    if (i.b & B.SHOOT) p.chg = Math.min(1, p.chg + dt / 0.6);
    if (i.b & PASSES) p.chp = Math.min(1, p.chp + dt / 0.55);
    if (!has && pr & B.SHOOT) { p.vol = 0.5; p.volk = 1; }
    if (!has && pr & PASSES) { p.vol = 0.4; p.volk = pr & B.LOB ? 3 : 2; }
    if (has && p.chg > 0 && pr & PASSES && !p.hold) { p.kq = TK.schussfinte * sideOf(p, mx, mz, ml, 1); p.kqT = 0; startTrick(p, mx, mz, ml, false); p.chg = p.chp = 0; } else
    if (rl & B.SHOOT && p.chg > 0) {
      if (has) { p.kk = 1; p.pw = p.chg; p.perf = p.chg >= PERF[0] && p.chg <= PERF[1] ? 1 : 0; p.lob = i.b & B.MOD ? 1 : 0; setState(p, ST.KICK); } else { p.vol = 0.5; p.volk = 1; }
      p.chg = 0;
    } else if (rl & PASSES && p.chp > 0) {
      if (has) { p.kk = rl & B.THRU ? 6 : 2; p.pw = p.chp; p.lob = rl & B.LOB || i.b & B.MOD ? 1 : 0; setState(p, ST.KICK); }
      p.chp = 0;
    } else if (pr & B.PUSH) {
      if (has && !p.hold) { p.kq = TK.vorlegen; startTrick(p, mx, mz, ml, false); } else if (!has && p.sta > 0.12) { p.sta -= 0.12; dirTo(p, mx, mz, ml); setState(p, ST.DASH); }
    } else if (pr & B.DIVE) {
      dirTo(p, mx, mz, ml); if (!has) { setState(p, ST.DIVE); p.vy = p.gk ? 4.1 : 3.4; p.y = 0.01; }
    } else if (pr & (B.TACKLE | B.SLIDE)) {
      const v = hyp(p.vx, p.vz);
      if (has || (i.b & B.MOD && pr & B.TACKLE)) { if (!p.hold && p.sta > 0.2) { p.sta -= 0.2; dirTo(p, mx, mz, ml); setState(p, ST.SHOVE); } }
      else if (pr & B.SLIDE) { if (ml > 0.2) dirTo(p, mx, mz, ml); else dirTo(p, p.vx, p.vz, v); setState(p, ST.SLIDE); }
      else { dirTo(p, mx, mz, ml); p.hard = 1; setState(p, ST.TACKLE); }
    }
    if (p.st !== ST.RUN) { p.chg = p.chp = 0; p.em = p.emT = 0; }
  } else if (p.st === ST.KICK) {
    { const v = hyp(p.vx, p.vz), k = p.t < 0.12 ? 0.8 : 0.6; run = { A: 14, br: 13, grip: 22 }; tx = p.vx / (v || 1) * Math.min(v, 6.5) * k + mx * 1.6; tz = p.vz / (v || 1) * Math.min(v, 6.5) * k + mz * 1.6; } face = p.kk <= 2 || p.kk === 6 ? i.ay : null; turn = 24;
    if (!p.hit && has && p.t < KICK_AT && p.kk === 1 && pr & PASSES) { p.kq = TK.schussfinte * sideOf(p, mx, mz, ml, 1); startTrick(p, mx, mz, ml, false); } // Schuss angetäuscht
    else if (!p.hit && p.t >= KICK_AT) { p.hit = 1; p.strike = 1; }
    if (p.st === ST.KICK && p.t > 0.27) setState(p, 0);
  } else if (p.st === ST.TACKLE) {
    // Antippen: schneller Stocher. Halten: langer Ausfallschritt mit mehr Reichweite, dafür teurer, wenn er danebengeht.
    if (p.t < 0.13 && !(i.b & B.TACKLE)) p.hard = 0; const L = p.hard ? 0.30 : 0.19, E = p.hard ? 0.62 : 0.40, v = p.t < L ? 8.8 : 2.2; tx = p.dx * v; tz = p.dz * v; acc = p.t < L ? 75 : 42; face = Math.atan2(p.dz, p.dx);
    if (p.t > E) { p.hard = 0; setState(p, 0); }
  } else if (p.st === ST.SLIDE) {
    const v = Math.max(0.6, 11.6 - p.t * 14.5); tx = p.dx * v; tz = p.dz * v; acc = 60; face = Math.atan2(p.dz, p.dx);
    if (p.t > 0.92) setState(p, 0);
  } else if (p.st === ST.DIVE) {
    const v = p.t < 0.42 ? (p.gk ? 8.4 + S.halten * 1.6 + (S.id === 'dunja' ? 0.7 : 0) : 8.4) : p.t < 0.6 ? 4 : 0; tx = p.dx * v; tz = p.dz * v; acc = p.t < 0.42 ? 200 : 40;
    face = p.gk ? i.ay : Math.atan2(p.dz, p.dx);
    if (p.t > 0.95) setState(p, 0);
  } else if (p.st === ST.SKILL) {
    const T = trickOf(p) || TRICKS[1], g = p.sk < 0 ? -1 : 1, q = Math.min(p.t, T.dur), f = curve(T.v, q, 1) * (0.92 + S.technik * 0.14), l = curve(T.v, q, 2) * g; tx = p.dx * f - p.dz * l; tz = p.dz * f + p.dx * l; acc = 62;
    face = Math.atan2(p.dz, p.dx) + curve(T.y, q, 1) * g; turn = 26; p.wx = tx; p.wz = tz;
    if (p.t > T.dur || (p.t > T.out && ml > 0.5 && p.kqT <= 0 && !(i.b & B.STANCE))) setState(p, 0);
  } else if (p.st === ST.DASH) {
    tx = p.dx * 10.2; tz = p.dz * 10.2; acc = 95; if (p.t > 0.2) setState(p, 0);
  } else if (p.st === ST.SHOVE) {
    const v = p.t < 0.16 ? 8.6 : 2.2; tx = p.dx * v; tz = p.dz * v; acc = 72; face = Math.atan2(p.dz, p.dx);
    if (p.t > 0.34) setState(p, 0);
  } else { // STUN, DOWN
    acc = p.st === ST.DOWN ? 16 : 24;
    if (p.t > p.dur) setState(p, 0);
  }
  if (p.st !== ST.RUN) p.effT = 0;
  if (slick && p.st !== ST.DIVE) { acc *= 0.16; if (run) { run.A *= 0.2; run.br *= 0.12; run.grip *= 0.16; } }
  if (run) locomote(p, tx, tz, dt, run);
  else { const ex = tx - p.vx, ez = tz - p.vz, el = hyp(ex, ez), mxs = acc * dt; if (el > mxs) { p.vx += ex / el * mxs; p.vz += ez / el * mxs; } else { p.vx = tx; p.vz = tz; } p.tr = p.ac = 0; }
  if (face !== null) turnBody(p, face, dt, turn); else p.yr *= 0.8;
  { // Schrittphase läuft mit dem Weg; tc meldet den Tick, in dem der Fuß den Ball trifft
    const v = hyp(p.vx, p.vz), a = p.dph; if (v > 0.7) { p.dph = (p.dph + dt / stride(v, S.h)[0]) % 1; const c = q => ((q - TOUCH) % 1 + 1) % 1; if (c(p.dph) < c(a)) p.tc = 1; } else p.dph = TOUCH; }
  p.x += p.vx * dt; p.z += p.vz * dt;
  if (p.y > 0 || p.vy > 0) { p.vy -= 17 * (env.grav < 1 ? 0.5 : 1) * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; } }
  boundPlayer(p, env);
}
function sideOf(p, x, z, l, d) { if (l < 0.3) return d; const s = -Math.sin(p.yaw) * x + Math.cos(p.yaw) * z; return Math.abs(s) < 0.15 ? d : s > 0 ? 1 : -1; }
function startTrick(p, x, z, l, chain) { // Tricks laufen im Rahmen der Blickrichtung ab
  const T = TRICKS[Math.abs(p.kq)]; p.kqT = 0; if (!T) return; const c = T.sta * (1 + p.tf * 1.3) * (p.S.id === 'zora' ? 0.5 : 1); if (p.sta < c * 0.6) return; p.sta = Math.max(0, p.sta - c); if (T.inv || T.kick === 4 || T.kick === 7) p.tf = Math.min(1, p.tf + (p.S.id === 'zora' ? 0.24 : 0.34));
  p.dx = Math.cos(p.yaw); p.dz = Math.sin(p.yaw); p.chg = p.chp = 0; p.em = p.emT = 0; void chain;
  if (T.kick) { p.kk = T.kick; if (T.kick !== 4 && T.kick !== 5) dirTo(p, x, z, l); p.lob = 0; setState(p, ST.KICK); if (T.kick === 3 || T.kick === 7) { p.strike = 1; p.hit = 1; } return; }
  p.sk = p.kq; setState(p, ST.SKILL);
}
function dirTo(p, x, z, l) {
  if (l > 0.2) { p.dx = x / l; p.dz = z / l; } else { p.dx = Math.cos(p.yaw); p.dz = Math.sin(p.yaw); }
}
export function boundPlayer(p, env) {
  const F = env.F, r = 0.42 * scaleOf(p);
  corner(p, F, r);
  if (Math.abs(p.z) > F.W - r) p.z = Math.sign(p.z) * (F.W - r);
  const mouth = Math.abs(p.z) < F.gw - 0.35, lim = mouth ? F.L + 1.1 : F.L - r;
  if (Math.abs(p.x) > lim) {
    if (!mouth && Math.abs(p.x) > F.L + 0.3) { p.z = Math.sign(p.z) * (F.gw - 0.36); p.x = clamp(p.x, -F.L - 1.1, F.L + 1.1); } // steht im Tor
    else p.x = Math.sign(p.x) * lim;
  }
  for (const o of env.objs) if (o.k === 1 && o.t > 0) wallPush(p, o, r);
}

export const HIT = { ground: 1, wall: 2, post: 4, net: 8 };
export function stepBall(b, dt, env) {
  const n = hyp(b.vx, b.vy, b.vz) * dt > 0.2 ? 3 : 1;
  let h = 0; for (let k = 0; k < n; k++) h |= subBall(b, dt / n, env);
  return h;
}
function reflect(b, nx, ny, nz, e) { // n zeigt aus dem Feld heraus
  const d = b.vx * nx + b.vy * ny + b.vz * nz; if (d <= 0) return 0;
  b.vx -= (1 + e) * d * nx; b.vy -= (1 + e) * d * ny; b.vz -= (1 + e) * d * nz; b.sp *= 0.4; return d;
}
function subBall(b, dt, env) {
  const F = env.F, r = b.r; let h = 0;
  const v = hyp(b.vx, b.vy, b.vz), dr = Math.max(0, 1 - 0.011 * v * dt);
  b.vx *= dr; b.vy *= dr; b.vz *= dr;
  if (b.sp) { const vx = b.vx; b.vx -= b.sp * b.vz * dt; b.vz += b.sp * vx * dt; b.sp *= 1 - 0.6 * dt; }
  b.vy -= GRAV * env.grav * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (b.y < r) {
    b.y = r;
    if (b.vy < -1.4) { if (b.vy < -3) h |= HIT.ground; const vn = -b.vy, vt = hyp(b.vx, b.vz), q = vt > 0 ? 1 - Math.min(0.62 * vn, 0.286 * vt) * 0.62 / vt : 1; b.vy = vn * clamp(0.74 - vn * 0.017, 0.5, 0.72); b.vx *= q; b.vz *= q; } // Reibung bremst nur, bis der Ball rollt else b.vy = 0;
    const s = hyp(b.vx, b.vz);
    if (s > 0) { const f = Math.max(0, s - (1.05 + s * 0.37) * dt * (env.slick ? 0.3 : 1)) / s; b.vx *= f; b.vz *= f; }
  }
  if (b.y > CEIL - r) { b.y = CEIL - r; b.vy = -Math.abs(b.vy) * 0.5; }
  const ax = Math.abs(b.x), sx = Math.sign(b.x) || 1;
  // Pfosten und Latte
  if (ax > F.L - 1 && ax < F.L + 1) {
    const pr = 0.09 + r;
    for (const sz of [-1, 1]) if (b.y < F.gh) {
      const dx = b.x - sx * F.L, dz = b.z - sz * F.gw, d = hyp(dx, dz);
      if (d < pr && d > 0) { b.x += dx / d * (pr - d); b.z += dz / d * (pr - d); if (reflect(b, -dx / d, 0, -dz / d, 0.7) > 4) h |= HIT.post; }
    }
    if (Math.abs(b.z) < F.gw) {
      const dx = b.x - sx * F.L, dy = b.y - F.gh, d = hyp(dx, dy);
      if (d < pr && d > 0) { b.x += dx / d * (pr - d); b.y += dy / d * (pr - d); if (reflect(b, -dx / d, -dy / d, 0, 0.7) > 4) h |= HIT.post; }
    }
  }
  const inMouth = Math.abs(b.z) < F.gw && b.y < F.gh;
  if (Math.abs(b.x) > F.L && inMouth) {
    if (Math.abs(b.x) > F.L + 1.6 - r) { b.x = sx * (F.L + 1.6 - r); b.vx *= -0.12; b.vz *= 0.5; h |= HIT.net; }
    if (Math.abs(b.z) > F.gw - r) { b.z = Math.sign(b.z) * (F.gw - r); b.vz *= -0.1; }
    if (b.y > F.gh - r) { b.y = Math.max(r, F.gh - r); b.vy = -Math.abs(b.vy) * 0.1; }
  } else if (Math.abs(b.x) > F.L - r && !inMouth) {
    b.x = sx * (F.L - r); if (reflect(b, sx, 0, 0, 0.72) > 3) h |= HIT.wall;
  }
  if (Math.abs(b.z) > F.W - r) { const s = Math.sign(b.z); b.z = s * (F.W - r); if (reflect(b, 0, 0, s, 0.72) > 3) h |= HIT.wall; }
  const c = corner(b, F, r); if (c && reflect(b, c[0], 0, c[1], 0.75) > 3) h |= HIT.wall;
  for (const o of env.objs) if (o.k === 1 && o.t > 0 && b.y < 2.4) {
    const w = wallPush(b, o, r); if (w && reflect(b, w[0], 0, w[1], 0.8) > 3) h |= HIT.wall;
  }
  return h;
}

// Ballführung mit echten Berührungen: Der Fuß stößt den Ball an, er rollt frei und wird langsamer, bis der nächste Schritt ihn wieder trifft.
// Ändert die Figur die Richtung, nimmt sie den Ball mit einer zusätzlichen Berührung zuerst mit und läuft hinterher.
export function homePos(p, r) { // Ruhepunkt des Balls am Fuß
  const sc = scaleOf(p); if (p.hold) return [p.x + Math.cos(p.yaw) * 0.5 * sc, p.y + 1.5 * sc, p.z + Math.sin(p.yaw) * 0.5 * sc];
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), st = p.btn & B.STANCE, f = (0.52 + r * 0.4) * (sc > 1 ? 1.4 : 1), l = st ? 0.24 : 0.09; return [p.x + c * f - s * l, r, p.z + s * f + c * l];
}
export function dribble(b, p, dt) {
  const r = b.r, sc = scaleOf(p), S = p.S, v = hyp(p.vx, p.vz); b.tk = (b.tk || 0) + dt;
  const pull = (x, y, z, k, vx, vz) => { const f = 1 - Math.exp(-k * dt); b.x += (x - b.x) * f; b.y += (y - b.y) * f; b.z += (z - b.z) * f; b.vx = vx; b.vz = vz; b.vy = 0; };
  if (p.hold) { const [x, y, z] = homePos(p, r); pull(x, y, z, 22, p.vx, p.vz); return; }
  if (p.st === ST.SKILL) { const T = trickOf(p); if (T && T.b) { const g = p.sk < 0 ? -1 : 1, t = Math.min(p.t, T.dur), f = curve(T.b, t, 1) * sc + r * 0.5, l = curve(T.b, t, 2) * g * sc; pull(p.x + p.dx * f - p.dz * l, r, p.z + p.dz * f + p.dx * l, 30, p.vx, p.vz); b.tk = 1; return; } }
  if (b.y > r + 0.01 || b.vy > 0) { b.vy = Math.max(-9, (b.vy || 0) - GRAV * dt); b.y = Math.max(r, b.y + b.vy * dt); if (b.y <= r) b.vy = 0; } else b.y = r;
  if (p.st === ST.KICK) { const a = p.yaw, rx = b.x - p.x, rz = b.z - p.z, f0 = Math.cos(a) * rx + Math.sin(a) * rz, f = Math.min(1.1, Math.max(0.74, f0)) * sc; const y = b.y; pull(p.x + Math.cos(a) * f - Math.sin(a) * 0.08, r, p.z + Math.sin(a) * f + Math.cos(a) * 0.08, 20, p.vx, p.vz); b.y = y; return; }
  const w = hyp(p.wx || 0, p.wz || 0), on = p.st === ST.RUN;
  if (v < 0.9 && (!on || w < 0.6)) { const [x, , z] = homePos(p, r), f = 1 - Math.exp(-11 * dt), ox = b.x, oz = b.z; b.x += (x - b.x) * f; b.z += (z - b.z) * f; b.vx = (b.x - ox) / dt; b.vz = (b.z - oz) / dt; b.tk = 1; return; }
  // Wohin will die Figur, und wann trifft der nächste Schritt den Ball?
  const st = p.btn & B.STANCE, gx = on && w > 0.6 ? p.vx * 0.45 + p.wx * 0.55 : p.vx, gz = on && w > 0.6 ? p.vz * 0.45 + p.wz * 0.55 : p.vz, gv = hyp(gx, gz) || 1, ux = gx / gv, uz = gz / gv;
  const [T, Ls] = stride(Math.max(v, 1.6), S.h), left = Math.max(0.05, (((TOUCH - p.dph) % 1 + 1) % 1 || 1) * T), run = Math.min(1, v / 5);
  const A = (0.04 + Math.max(0, v - 2) * 0.082) * (1.22 - 0.42 * S.technik) * (S.id === 'gecko' ? 0.72 : 1) * (st ? 0.25 : 1) * (p.chg > 0 || p.chp > 0 ? 0.4 : 1), dec = 8 * A / (T * T);
  const f = (lerp(0.52, 0.22 + Ls * FIG * S.h * 0.5, run) + r * 0.7) * (sc > 1 ? 1.4 : 1), l = 0.09 * (1 - run * 0.4) * sc, bv = hyp(b.vx, b.vz), turn = bv > 1 ? 1 - (b.vx * ux + b.vz * uz) / bv : 0, dist = hyp(b.x - p.x, b.z - p.z);
  const cut = b.tk > 0.13 && turn > 0.13 && dist < 1.25 * sc; let Tt = left; if (cut) Tt = Math.max(left, 0.17);
  const X = p.x + (cut ? gx : p.vx * 0.7 + gx * 0.3) * Tt + ux * f - uz * l, Z = p.z + (cut ? gz : p.vz * 0.7 + gz * 0.3) * Tt + uz * f + ux * l, dx = X - b.x, dz = Z - b.z, D = hyp(dx, dz) || 1e-3, V = D / Tt + dec * Tt / 2, nx = dx / D * V, nz = dz / D * V;
  if (p.tc || cut) { b.vx = nx; b.vz = nz; b.tk = 0; b.tap = 1; } else { const k = 1 - Math.exp(-(6 + Math.max(0, dist - 1) * 14 + (b.tk > 0.5 ? 10 : 0)) * dt); b.vx += (nx - b.vx) * k; b.vz += (nz - b.vz) * k; const q = hyp(b.vx, b.vz), g = Math.max(0, q - dec * dt) / (q || 1); b.vx *= g; b.vz *= g; }
  const m = 17 + v * 0.4, q = hyp(b.vx, b.vz); if (q > m) { b.vx *= m / q; b.vz *= m / q; } b.x += b.vx * dt; b.z += b.vz * dt;
  const ex = b.x - p.x, ez = b.z - p.z, e = hyp(ex, ez), lim = 1.75 * sc + v * 0.03; if (e > lim) { const k = 1 - Math.exp(-14 * dt); b.x -= ex * (1 - lim / e) * k; b.z -= ez * (1 - lim / e) * k; }
}

// Zielpunkt: Strahl vom Kopf des Spielers bis zur Bande, zum Boden oder zur Decke.
export function aimPoint(p, F) {
  const cx = Math.cos(p.ay) * Math.cos(p.ap), cz = Math.sin(p.ay) * Math.cos(p.ap), sy = Math.sin(p.ap), oy = 1.2;
  let t = 200;
  if (cx) t = Math.min(t, ((cx > 0 ? F.L : -F.L) - p.x) / cx);
  if (cz) t = Math.min(t, ((cz > 0 ? F.W : -F.W) - p.z) / cz);
  if (sy < 0) t = Math.min(t, -oy / sy); else if (sy > 0) t = Math.min(t, (CEIL - oy) / sy);
  t = Math.max(t, 0.5);
  return [p.x + cx * t, oy + sy * t, p.z + cz * t];
}

const blankInput = () => ({ mx: 0, mz: 0, ay: 0, ap: 0, b: 0, k: 0 });

export class Sim {
  constructor(cfg, roster) {
    this.cfg = cfg; this.F = SIZES[cfg.size]; this.mode = MODES[cfg.mode];
    this.players = roster.map(newPlayer);
    this.inputs = this.players.map(blankInput);
    this.brains = this.players.map(() => ({}));
    this.balls = Array.from({ length: this.mode.balls }, () => ({ x: 0, y: BALL_R, z: 0, vx: 0, vy: 0, vz: 0, sp: 0, own: -1, r: BALL_R, fire: 0, last: -1, prev: -1, lastT: 0, wait: 0, shot: 0, passBy: -1 }));
    this.press = [-99, -99]; this.rush = [-99, -99]; this.real = 0; this.objs = []; this.events = []; this.tick = 0;
    this.score = [0, 0]; this.time = cfg.minutes * 60; this.ot = 0; this.phase = PH.COUNT; this.pt = 0;
    this.ev = -1; this.evT = 0; this.nextEv = 14; this.nextBox = 5; this.fuse = 0; this.paused = false;
    this.env = { F: this.F, objs: this.objs, frozen: true, speed: 1, slick: false, grav: 1 };
    this.balance();
    this.first = 1; this.kickoff(Math.random() < 0.5 ? 0 : 1);
  }
  restat(i) { const p = this.players[i]; p.S = statsOf(p); }
  emit(k, o = {}) { o.k = k; o.tick = this.tick; this.events.push(o); }
  balance() { // Unterzahl-Bonus
    const n = [0, 0]; for (const p of this.players) n[p.team]++;
    for (const p of this.players) {
      const d = n[1 - p.team] - n[p.team];
      p.spd = this.cfg.balance && d > 0 ? 1 + Math.min(0.12, d * 0.045) : 1;
    }
  }
  freeBall(b, k = 0.35) {
    if (b.own >= 0) { const p = this.players[b.own]; p.ball = -1; p.hold = 0; p.nb = Math.max(p.nb, k); b.own = -1; }
  }
  give(i, b, soft = 0) {
    const p = this.players[i]; if (p.ball >= 0) return false;
    this.freeBall(b);
    b.own = i; p.ball = this.balls.indexOf(b); { // Erste Berührung: gute Technik tötet den Ball ab, schlechte lässt ihn wegspringen
      const rx = b.vx - p.vx, rz = b.vz - p.vz, r = hyp(rx, rz), k = soft ? 0.1 : clamp(0.10 + (1 - p.S.technik) * 0.42 + Math.max(0, r - 12) * 0.012 - (p.btn & B.STANCE ? 0.1 : 0), 0.06, 0.42), m = Math.min(1, 5.5 / (r * k || 1)); b.vx = p.vx + rx * k * m; b.vz = p.vz + rz * k * m; b.tk = r > 6 && !soft ? 0 : 1; } b.vy = Math.min(0, b.vy); b.sp = 0; b.fire = 0; b.shot = 0; p.vol = 0; p.holdT = 0; p.got = this.tick;
    this.touch(i, b); return true;
  }
  touch(i, b) {
    if (b.last !== i) {
      const l = b.last >= 0 ? this.players[b.last] : null, p = this.players[i];
      if (l && l.team === p.team && b.passBy === b.last && this.tick - b.lastT < 240) { l.s.passes++; this.style(b.last, 1); }
      b.prev = b.last; b.last = i;
    }
    b.passBy = -1; b.lastT = this.tick;
  }
  style(i, n, txt) {
    const p = this.players[i]; p.s.style += n; if (!this.mode.chaos) p.cd = Math.max(0, p.cd - n * 0.8);
    const c = this.brains[i]; if (this.tick - (c.comboT || -999) < 270) c.combo = (c.combo || 1) + 1; else c.combo = 1;
    c.comboT = this.tick;
    if (txt) this.emit('style', { i, txt, c: c.combo });
  }
  kickoff(team) {
    const F = this.F, cnt = [0, 0];
    this.phase = PH.COUNT; this.pt = 0; this.objs.length = 0;
    this.real = Math.floor(Math.random() * this.balls.length);
    this.fuse = 16 + Math.random() * 12;
    this.balls.forEach((b, k) => {
      this.freeBall(b, 0);
      Object.assign(b, { x: 0, y: b.r, z: this.balls.length > 1 ? (k - (this.balls.length - 1) / 2) * F.W * 0.55 : 0, vx: 0, vy: 0, vz: 0, sp: 0, fire: 0, last: -1, prev: -1, wait: 0, shot: 0, passBy: -1, trickT: 0 });
    });
    const tn = [0, 0]; for (const p of this.players) if (!p.kb) tn[p.team]++;
    for (const p of this.players) {
      const s = -sgn(p.team); p.ball = -1; p.hold = 0; p.y = p.vx = p.vy = p.vz = 0; setState(p, 0); p.chg = p.chp = 0; p.vol = 0; p.nb = 0;
      p.yaw = p.ay = p.team ? Math.PI : 0; p.abT = 0; p.sta = 1; p.eff = 1; p.gk = 0; p.slip = 0; p.effT = 0; p.tired = 0;
      if (p.pen > 0) continue;
      if (p.kb) { p.x = s * (F.L - 1.4); p.z = 0; continue; }
      const k = cnt[p.team]++, n = tn[p.team];
      if (k === 0) { p.x = s * (p.team === team ? 1.7 : 4.8); p.z = 0; } else {
        const row = k <= 2 ? 0.34 : 0.62, side = k % 2 ? 1 : -1;
        p.x = s * F.L * row; p.z = side * F.W * (k <= 2 ? 0.5 : 0.3) * (n === 2 ? 0.6 : 1);
      }
    }
    this.emit('kickoff', { team, first: this.first ? 1 : 0 });
  }
  setEnv() {
    const e = this.env, id = this.ev >= 0 ? CHAOS[this.ev].id : '';
    e.frozen = this.phase === PH.COUNT || this.phase === PH.END; e.grav = id === 'mond' ? 0.35 : 1; e.slick = id === 'glatt';
    e.speed = id === 'turbo' ? 1.3 : 1;
    const r = id === 'riesenball' ? 0.8 : BALL_R;
    for (const b of this.balls) b.r += (r - b.r) * 0.1;
  }
  step() {
    if (this.paused) return;
    this.tick++; const dt = TICK; this.pt += dt; this.setEnv();
    if (this.phase === PH.COUNT && this.pt >= (this.first ? 5.6 : 3)) { this.first = 0; this.phase = PH.PLAY; this.pt = 0; this.env.frozen = false; this.emit('go'); }
    if (this.phase === PH.GOAL && this.pt >= this.goalWait) { if (this.finished()) this.end(); else this.kickoff(this.conceded); }
    if (this.phase === PH.PLAY && !this.cfg.train) this.clock(dt);
    if (this.cfg.train && this.phase === PH.PLAY) this.school();
    this.setEnv(); this.keepers();
    const P = this.players;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], inp = p.bot ? botInput(this, i, this.brains[i]) : this.inputs[i], pr = inp.b & ~p.btn;
      stepPlayer(p, inp, dt, this.env);
      if (this.env.frozen || p.pen > 0) continue;
      if (pr & B.CALL) { this.emit('call', { i }); if (p.ball >= 0) this.sendRun(i); }
      if (!p.bot && p.ball < 0) { if (inp.b & B.FIN) this.press[p.team] = this.tick; if (inp.b & B.RUSH) this.rush[p.team] = this.tick; } // zweiter Mann, Torwart raus
      { const m = this.brains[i]; m.jk = p.btn & B.STANCE && p.ball < 0 && p.st === ST.RUN ? Math.min(1, (m.jk || 0) + dt) : Math.max(0, (m.jk || 0) - dt * 3); }
      if (p.st === ST.TACKLE && p.t <= dt * 0.5) this.shoulder(i);
      if (pr & B.ABIL && this.mode.abil) this.ability(i);
      if (p.strike && p.ball >= 0) this.kickBall(i);
      if (p.t <= dt * 0.5) {
        if (p.st === ST.SKILL) { this.emit('skill', { i, n: p.sk }); this.trickStyle(i, Math.abs(p.sk)); }
        else if (p.st === ST.SLIDE || p.st === ST.TACKLE || p.st === ST.DIVE || p.st === ST.SHOVE) this.emit('act', { i, st: p.st });
      }
    }
    this.collide();
    if (!this.env.frozen) { this.duels(); this.moveBalls(dt); this.objects(dt); }
  }
  school() { // Übungsgegner steht im Weg, nimmt aber nie den Ball; ein verlorener Ball kommt nach zwei Sekunden zurück
    const i = this.players.findIndex(p => !p.bot), b = this.balls[0]; for (const p of this.players) if (p.bot) p.nb = 1; if (i < 0) return; const p = this.players[i]; if (p.ball >= 0) this.lost = 0; else if ((this.lost = (this.lost || 0) + 1) > 120 && p.st === ST.RUN) { this.lost = 0; b.x = p.x + Math.cos(p.yaw); b.z = p.z + Math.sin(p.yaw); b.y = b.r; b.vx = b.vy = b.vz = 0; p.nb = 0; this.give(i, b); } p.sta = Math.max(p.sta, 0.6);
  }
  clock(dt) {
    const before = Math.ceil(this.time);
    if (!this.ot) {
      this.time = Math.max(0, this.time - dt);
      if (Math.ceil(this.time) !== before && this.time <= 10 && this.time > 0) this.emit('tick', { n: Math.ceil(this.time) });
      if (this.time <= 0) { if (this.score[0] !== this.score[1]) return this.end(); this.ot = 1; this.emit('ot'); }
    } else this.time += dt;
    if (this.cfg.mode === 'bombe') { this.fuse -= dt; if (this.fuse <= 0) return this.boom(); }
    if (this.mode.chaos) {
      this.nextEv -= dt; if (this.evT > 0) { this.evT -= dt; if (this.evT <= 0) this.ev = -1; }
      if (this.nextEv <= 0) { let e; do e = Math.floor(Math.random() * CHAOS.length); while (e === this.lastEv); this.lastEv = this.ev = e; this.evT = 13; this.nextEv = 24; this.emit('chaos', { e }); }
      this.nextBox -= dt;
      if (this.nextBox <= 0 && this.objs.filter(o => o.k === 3).length < 4) {
        this.nextBox = 6; this.objs.push({ k: 3, x: (Math.random() - 0.5) * this.F.L * 1.5, z: (Math.random() - 0.5) * this.F.W * 1.5, yaw: 0, team: 2, t: 30 });
      }
    }
  }
  finished() {
    const [a, b] = this.score; return !!((this.cfg.limit && Math.max(a, b) >= this.cfg.limit) || (a !== b && (this.ot || this.time <= 0)));
  }
  end() { if (this.phase === PH.END) return; this.phase = PH.END; this.pt = 0; this.emit('end', { score: this.score.slice() }); }
  keepers() { // Wer als Erster im eigenen Strafraum steht, ist Torwart.
    const F = this.F, now = [-1, -1], inBox = p => p.pen <= 0 && p.x * -sgn(p.team) > F.L - F.box && Math.abs(p.z) < F.gw + 2.2;
    this.players.forEach((p, i) => { if (p.gk) { if (inBox(p) && now[p.team] < 0) now[p.team] = i; else p.gk = 0; } });
    this.players.forEach((p, i) => { if (!p.gk && now[p.team] < 0 && inBox(p)) { p.gk = 1; now[p.team] = i; } });
    for (const p of this.players) if (p.hold && !p.gk) p.hold = 0;
  }
  collide() {
    const P = this.players;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j]; if (a.pen > 0 || b.pen > 0 || Math.abs(a.y - b.y) > 1 || a.st === ST.DOWN || b.st === ST.DOWN) continue;
      const sa = scaleOf(a), sb = scaleOf(b), m = 0.47 * (sa + sb), dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz) || 0.01;
      if (d >= m) continue;
      const slim = safe(a) || safe(b) ? 0.55 : 1; if (d >= m * slim) continue;
      // Schulter an Schulter: weich auseinanderschieben, das aufeinander zu laufende Tempo nach Kraft verteilen
      const Ma = sa * (0.7 + a.S.kraft * 0.6), Mb = sb * (0.7 + b.S.kraft * 0.6), wa = Mb / (Ma + Mb), wb = 1 - wa, nx = dx / d, nz = dz / d, push = (m * slim - d) * (sa === sb ? 0.3 : 0.9);
      a.x -= nx * push * wa; a.z -= nz * push * wa; b.x += nx * push * wb; b.z += nz * push * wb;
      const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (vn > 0) { const j = vn * (a.team !== b.team && ((a.btn & B.STANCE && b.ball >= 0) || (b.btn & B.STANCE && a.ball >= 0)) ? 1.0 : 0.55); a.vx -= nx * j * wa; a.vz -= nz * j * wa; b.vx += nx * j * wb; b.vz += nz * j * wb; }
      if (sa !== sb && a.team !== b.team && !this.env.frozen) this.knock(sa > sb ? j : i, sa > sb ? i : j, 6);
      boundPlayer(a, this.env); boundPlayer(b, this.env);
    }
  }
  knock(i, by, v, dur = 0.95) {
    const p = this.players[i], q = this.players[by]; if (p.abT > 0 && p.abK === 3) return;
    if (p.ball >= 0) { const b = this.balls[p.ball]; this.freeBall(b, 0.6); b.vx = (Math.random() - 0.5) * 6; b.vz = (Math.random() - 0.5) * 6; b.vy = 2.5; }
    let dx = p.x - q.x, dz = p.z - q.z; const l = hyp(dx, dz); if (l < 0.01) { dx = p.dx; dz = p.dz; } else { dx /= l; dz /= l; }
    p.vx = dx * v; p.vz = dz * v; p.dx = dx; p.dz = dz; p.vy = 3; p.y = 0.01; p.chg = p.chp = 0; setState(p, ST.DOWN, dur); this.emit('down', { i, by });
  }
  foul(by, i) {
    const p = this.players[by]; p.fouls++; p.s.fouls++;
    if (this.cfg.cards && p.fouls >= 3) {
      p.fouls = 0; p.pen = 12; if (p.ball >= 0) this.freeBall(this.balls[p.ball]); p.gk = 0;
      p.x = (p.team ? 1 : -1) * 2.2; p.z = -(this.F.W + 1.7); p.y = 0; p.yaw = Math.PI / 2; this.emit('red', { i: by });
    } else if (this.cfg.cards && p.fouls === 2) this.emit('yellow', { i: by });
    else this.emit('foul', { i: by, v: i });
  }
  sendRun(i) { // Mitspieler in die Tiefe schicken
    const p = this.players[i], s = sgn(p.team); let best = -1, bs = -99; this.players.forEach((q, j) => { if (j === i || !q.bot || q.kb || q.team !== p.team || q.pen > 0) return; const v = s * (q.x - p.x) - Math.abs(q.z - p.z) * 0.2; if (v > bs) { bs = v; best = j; } }); if (best >= 0) this.brains[best].go = 1.9;
  }
  shoulder(i) { // Zugriff beim Nebeneinanderlaufen wird zum Schultereinsatz
    const p = this.players[i], v = hyp(p.vx, p.vz); if (v < 3.8) return;
    for (const q of this.players) { if (q.team === p.team || q.ball < 0 || q.hold || q.pen > 0) continue; const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz), w = hyp(q.vx, q.vz); if (d > 1.45 || w < 3) continue;
      const same = (p.vx * q.vx + p.vz * q.vz) / (v * w), ahead = (dx * p.vx + dz * p.vz) / (d * v || 1); if (same > 0.7 && Math.abs(ahead) < 0.72) { p.dx = dx / (d || 1) * 0.55 + p.vx / v * 0.83; p.dz = dz / (d || 1) * 0.55 + p.vz / v * 0.83; const l = hyp(p.dx, p.dz); p.dx /= l; p.dz /= l; p.hard = 0; setState(p, ST.SHOVE); this.brains[i].soft = 1; return; } }
  }
  duels() {
    const P = this.players;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], mi = this.brains[i]; if (p.st !== ST.SHOVE) mi.soft = 0; if (p.hit || p.pen > 0) continue;
      const act = p.st === ST.TACKLE ? p.t < (p.hard ? 0.36 : 0.25) : p.st === ST.SLIDE ? p.t < 0.55 : p.st === ST.SHOVE ? p.t < 0.22 : false;
      if (!act) continue;
      const yk = p.S.id === 'yuki', long = p.hard && p.t > 0.13 ? 0.42 : 0, reach = (p.st === ST.TACKLE ? 1.24 + p.S.abwehr * 0.40 + long + (yk ? 0.2 : 0) : p.st === ST.SLIDE ? 1.05 + p.S.abwehr * 0.25 : 1.35) * scaleOf(p);
      for (let j = 0; j < P.length; j++) {
        const q = P[j]; if (q.team === p.team || q.pen > 0 || q.st === ST.DOWN || q.y > 0.7) continue;
        const open = q.ball >= 0 && this.tick - (this.brains[j].tend || -99) < 20 ? 0.24 : 0; // direkt nach einem Trick liegt der Ball offen
        const qb = q.ball >= 0 && !q.hold ? this.balls[q.ball] : null, dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz), db = qb && p.st !== ST.SHOVE ? hyp(qb.x - p.x, qb.z - p.z) + 0.25 - open : 9; if (Math.min(d, db) > reach + 0.5 * (scaleOf(q) - 1)) continue;
        if (d > 0.5 && db > reach && (dx * p.dx + dz * p.dz) / d < (yk ? -0.2 : 0.25)) continue;
        const has = q.ball >= 0;
        if (p.st === ST.TACKLE && (!has || q.hold || this.tick - q.got < 26)) continue;
        if (q.abT > 0 && q.abK === 7) continue; // Geist
        if (safe(q)) { // ausgetanzt. Wer sauber gestellt hat, kommt schneller wieder hoch
          const read = (mi.jk || 0) > 0.25; setState(p, ST.STUN, (read ? 0.26 : 0.52) + (p.hard ? 0.16 : 0)); p.hard = 0; this.style(j, 3, 'AUSGETANZT'); this.emit('juke', { i: j, v: i }); break;
        }
        if (scaleOf(q) > 1 && scaleOf(p) === 1) { setState(p, ST.STUN, 0.5); break; }
        p.hit = 1; const fx = Math.cos(q.yaw), fz = Math.sin(q.yaw);
        if (p.st === ST.TACKLE) {
          if (q.btn & B.STANCE && !(yk && Math.random() < 0.4) && d > 0 && (fx * -dx + fz * -dz) / d < -0.1) { setState(p, ST.STUN, 0.3); p.vx *= 0.3; p.vz *= 0.3; q.sta = Math.max(0, q.sta - 0.12); this.emit('shield', { i: j }); break; }
          const b = this.balls[q.ball], hard = p.hard && p.t > 0.13, back = fx * p.dx + fz * p.dz > 0.8; if (hard && back && Math.random() < 0.45) { this.knock(j, i, 3.4, 0.7); this.foul(i, j); break; } // von hinten durchgezogen
          const win = clamp(0.60 + (p.S.abwehr - q.S.technik) * 0.55 + (hard ? 0.16 : 0) + (open ? 0.15 : 0) + ((mi.jk || 0) > 0.25 ? 0.12 : 0), 0.3, 0.95); this.freeBall(b, 0.45); setState(q, ST.STUN, hard ? 0.36 : 0.24); q.chg = q.chp = 0; p.s.steals++;
          if (Math.random() < win) { this.give(i, b, 1); p.effT = 0.4; if (p.t < 0.36) setState(p, 0); this.style(i, 2, open ? 'GELESEN' : 'GEKLAUT'); this.emit('steal', { i, v: j }); }
          else { const a = Math.atan2(p.dz, p.dx) + (Math.random() - 0.5) * 1.9, w = 5 + Math.random() * 3.5; b.vx = Math.cos(a) * w; b.vz = Math.sin(a) * w; b.vy = Math.random() < 0.3 ? 2.4 : 0.4; p.nb = 0.1; this.touch(i, b); this.style(i, 1, 'WEGGESPITZELT'); this.emit('hit', { h: 1, v: 9, x: b.x, y: b.y, z: b.z }); } // Ball springt frei
        } else if (p.st === ST.SLIDE) {
          const behind = fx * p.dx + fz * p.dz > 0.72, bi = q.ball;
          this.knock(j, i, 4.5);
          if (bi >= 0) { const b = this.balls[bi]; b.vx = p.dx * 8.5; b.vz = p.dz * 8.5; b.vy = 1.5; this.touch(i, b); }
          if (!has || behind) this.foul(i, j); else { p.s.steals++; this.style(i, 2, 'GRÄTSCHE'); this.emit('steal', { i, v: j }); }
        } else if (mi.soft) { // Schulter an Schulter: Kraft entscheidet, der Schwächere kommt aus dem Tritt
          const k = p.S.kraft - q.S.kraft + (Math.random() - 0.5) * 0.5 + 0.14 - (q.S.id === 'bruno' ? 0.3 : 0), nx = dx / (d || 1), nz = dz / (d || 1); this.emit('shove', { i: k > 0 ? i : j, v: k > 0 ? j : i });
          if (k > 0) { if (has && (k > 0.3 || Math.random() < 0.45 + k)) { const b = this.balls[q.ball]; this.freeBall(b, 0.4); b.vx = q.vx * 0.6 + nx * 2.4; b.vz = q.vz * 0.6 + nz * 2.4; this.style(i, 2, 'ABGEDRÄNGT'); } setState(q, ST.STUN, 0.24 + 0.2 * k); q.vx = q.vx * 0.55 + nx * 4.2; q.vz = q.vz * 0.55 + nz * 4.2; q.chg = q.chp = 0; p.vx *= 0.8; p.vz *= 0.8; }
          else { setState(p, ST.STUN, 0.22); p.vx = p.vx * 0.5 - nx * 3; p.vz = p.vz * 0.5 - nz * 3; q.vx *= 0.88; q.vz *= 0.88; }
        } else {
          if (has && !(q.btn & B.STANCE) && !(q.S.id === 'bruno' && p.S.id !== 'bruno')) { const b = this.balls[q.ball]; this.freeBall(b, 0.4); b.vx = dx / (d || 1) * 4; b.vz = dz / (d || 1) * 4; b.vy = 2; }
          if (q.S.id === 'bruno' && p.S.id !== 'bruno') { setState(p, ST.STUN, 0.6); p.vx = -p.dx * 6; p.vz = -p.dz * 6; this.emit('shove', { i: j, v: i }); break; }
          const kf = clamp(1 + (p.S.kraft - q.S.kraft) * 0.6, 0.6, 1.5); setState(q, ST.STUN, (q.btn & B.STANCE ? 0.25 : 0.55) * kf); q.vx = p.dx * 9 * kf; q.vz = p.dz * 9 * kf; q.chg = q.chp = 0; this.emit('shove', { i, v: j });
        }
        break;
      }
    }
    for (let j = 0; j < P.length; j++) { const m = this.brains[j], on = P[j].st === ST.SKILL; if (m.trk && !on) m.tend = this.tick; m.trk = on; }
  }
  trickStyle(i, n) { // Wiederholungen zählen weniger, Abwechslung bringt mehr
    const c = this.brains[i], L = c.tricks || (c.tricks = []), again = L.includes(n); L.push(n); if (L.length > 3) L.shift(); const p = this.players[i], near = this.players.some(q => q.team !== p.team && q.pen <= 0 && hyp(q.x - p.x, q.z - p.z) < 3.4); p.s.style += again || !near ? 0 : 1; if (near && !again) this.style(i, 0);
    for (let j = 0; j < this.players.length; j++) { const q = this.players[j]; if (q.team !== p.team && q.bot && hyp(q.x - p.x, q.z - p.z) < 2.6) { const m = this.brains[j]; if (Math.random() < 0.62 - this.cfg.level * 0.17) { m.fool = 0.24 + Math.random() * 0.22; m.foolS = p.sk < 0 ? 1 : -1; } } }
  }
  inputOf(i) { return this.players[i].bot ? this.brains[i].inp : this.inputs[i]; }
  kickBall(i, volley = null) {
    const p = this.players[i], b = volley || this.balls[p.ball], F = this.F, inp = this.inputOf(i);
    const kind = volley ? (p.volk === 3 ? 2 : p.volk) : p.kk, lob = volley ? p.volk === 3 : p.lob, stick = inp.b & B.STICK, pw = volley ? 0.82 : p.pw, big = scaleOf(p) > 1;
    if (!volley) { b.y = Math.max(p.hold ? 1.2 : b.r, b.y); this.freeBall(b, 0.3); }
    p.nb = 0.3; this.touch(i, b); b.sp = 0; b.shot = 0; b.fire = 0;
    if (!volley && kind >= 3 && kind !== 6) this.emit('skill', { i, n: { 3: TK.vorlegen, 4: TK.regenbogen, 5: TK.lupfer, 7: TK.tunnel }[kind] });
    if (kind === 3) { // Vorlegen
      b.vx = p.dx * 11.5 + p.vx * 0.3; b.vz = p.dz * 11.5 + p.vz * 0.3; b.vy = 0.8; p.nb = 0.2; this.emit('kick', { i, pw: 0.2 }); return;
    }
    if (kind === 7) { // Tunnel: durch die Beine des nächsten Gegners, der kommt kurz nicht hin
      let best = -1, bd = 2.9; this.players.forEach((q, j) => { if (q.team === p.team || q.pen > 0) return; const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz); if (d < bd && (dx * p.dx + dz * p.dz) / (d || 1) > 0.55) { bd = d; best = j; } });
      let dx = p.dx, dz = p.dz; if (best >= 0) { const q = this.players[best], d = hyp(q.x - b.x, q.z - b.z) || 1; dx = (q.x - b.x) / d; dz = (q.z - b.z) / d; q.nb = Math.max(q.nb, 0.55); this.brains[best].fool = 0.4; this.brains[best].foolS = Math.random() < 0.5 ? 1 : -1; this.style(i, 3, 'TUNNEL'); this.emit('juke', { i, v: best }); }
      b.vx = dx * 10.5; b.vz = dz * 10.5; b.vy = 0; p.nb = 0.22; this.emit('kick', { i, pw: 0.2 }); return;
    }
    if (kind === 5) { // Lupfer: Ball über den Gegner heben und selbst weiterlaufen
      const v = Math.max(3.4, hyp(p.vx, p.vz) * 0.9); b.y = Math.max(b.y, 0.3); b.vx = p.dx * v; b.vz = p.dz * v; b.vy = 6.2; p.nb = 0.3; this.style(i, 1, 'LUPFER'); this.emit('kick', { i, pw: 0.15 }); return;
    }
    if (kind === 4) { // Regenbogen-Flick
      b.x = p.x - Math.cos(p.yaw) * 0.3; b.z = p.z - Math.sin(p.yaw) * 0.3; b.y = 0.5;
      const v = Math.max(5, hyp(p.vx, p.vz)) + 1.2; b.vx = p.dx * v; b.vz = p.dz * v; b.vy = 7.6; p.nb = 0.42;
      this.style(i, 2, 'REGENBOGEN'); this.emit('kick', { i, pw: 0.2 }); return;
    }
    let [tx, ty, tz] = aimPoint(p, F);
    const g = GRAV * this.env.grav;
    if (kind === 2 || kind === 6) {
      const thru = kind === 6, want = stick ? 5 + pw * 22 : 0; let best = null, bs = stick ? 0.85 : 0.5; // Mit Stick zählt auch die Stärke: kurz gedrückt der Nahe, lang gedrückt der Ferne
      if (inp.b & B.ASSIST || p.bot) for (const q of this.players) {
        if (q === p || q.team !== p.team || q.pen > 0) continue;
        const D = hyp(q.x - p.x, q.z - p.z), a = Math.abs(wrap(Math.atan2(q.z - p.z, q.x - p.x) - p.ay)) + (stick ? Math.abs(D - want) * 0.012 : D * 0.004);
        if (D > 1.5 && a < bs) { bs = a; best = q; }
      }
      let D, dir, v;
      if (best) {
        D = hyp(best.x - b.x, best.z - b.z); const tt = lob ? clamp(D / 13, 0.6, 1.6) : D / clamp(10 + D * 0.7, 11, 25);
        const ld = p.S.id === 'mika' ? 1 : 0.55 + p.S.pass * 0.4; let lx = best.x + best.vx * tt * ld, lz = best.z + best.vz * tt * ld;
        if (thru) { const s = sgn(p.team), rx = best.vx * 0.5 + s * 5, rz = best.vz * 0.7 - best.z * 0.12, l = hyp(rx, rz) || 1, k = 2.6 + pw * 3.4; lx += rx / l * k; lz += rz / l * k; const j = this.players.indexOf(best); this.brains[j].run = 1.5; }
        lx = clamp(lx, -F.L + 0.8, F.L - 0.8); lz = clamp(lz, -F.W + 0.8, F.W - 0.8); D = hyp(lx - b.x, lz - b.z); dir = Math.atan2(lz - b.z, lx - b.x);
      } else { dir = p.ay; D = 6 + pw * 20; }
      if (stick && !p.bot) dir += (Math.random() - 0.5) * 0.10 * (1.15 - p.S.pass);
      if (lob) { const t = clamp(D / 13, 0.6, 1.6); v = D / t; b.vy = g * t / 2 + 0.4 / t; } else { v = clamp(10 + D * 0.7, 11, 25) * (0.86 + p.S.pass * 0.22) * (p.S.id === 'mika' ? 1.1 : 1) * (thru ? 0.92 : 1); b.vy = b.y > 0.6 ? 0.5 : 0.3; }
      b.vx = Math.cos(dir) * v; b.vz = Math.sin(dir) * v; b.passBy = i; this.emit('kick', { i, pw: 0.35, vol: volley ? 1 : 0 }); return;
    }
    // Schuss
    const gx = sgn(p.team) * F.L, ml = hyp(inp.mx, inp.mz), fin = !volley && inp.b & B.FIN && !p.lob; let curl = 0;
    if (stick) { // Zielen wie auf dem Sofa: Stick wählt die Ecke, Stärke die Höhe, Druck und Lauf verziehen den Schuss
      const gd = Math.atan2(-b.z, gx - b.x), off = Math.abs(wrap(p.ay - gd));
      if (off < 1.25) {
        const D = hyp(gx - b.x, b.z), side = ml > 0.35 ? clamp(inp.mz / ml * 1.7, -1, 1) : clamp((p.z + Math.tan(clamp(wrap(p.yaw - (gx > 0 ? 0 : Math.PI)), -1.1, 1.1)) * Math.abs(gx - p.x) * Math.sign(gx) * Math.sign(gx)) / F.gw, -0.7, 0.7);
        let near = 9; for (const q of this.players) if (q.team !== p.team && q.pen <= 0) near = Math.min(near, hyp(q.x - p.x, q.z - p.z));
        const e = (0.16 + (1 - p.S.schuss) * 0.5 + D * 0.018 + (near < 1.7 && p.S.id !== 'eligella' ? 0.35 : 0) + Math.max(0, hyp(p.vx, p.vz) - 7) * 0.08 + off * 0.3) * (p.perf ? 0.25 : fin ? 0.55 : 1) * (p.S.id === 'tottimax' && p.lob ? 0.25 : p.S.id === 'golazol' && D > 9 ? 0.55 : 1), rn = () => (Math.random() + Math.random() - 1);
        tx = gx; tz = side * (F.gw - 0.36) + rn() * e * 1.5; ty = lerp(0.3, F.gh - 0.4, Math.pow(Math.min(1, pw / 0.88), 1.35)) + (pw > 0.94 ? (pw - 0.94) * 14 : 0) + rn() * e * 0.8; ty = Math.max(0.24, ty); if (fin) { curl = -Math.sign(tz || 1) * Math.sign(gx); }
      } else { tx = b.x + Math.cos(p.ay) * 14; tz = b.z + Math.sin(p.ay) * 14; ty = 0.3 + pw * 2.2; }
    }
    if (!stick && Math.abs(tx - gx) < 0.2 && ty < F.gh + 1) { // kleine Zielhilfe an den Pfosten
      const m = F.gw - 0.34; if (Math.abs(tz) > m && Math.abs(tz) < m + 0.9) tz = Math.sign(tz) * m;
      const h = F.gh - 0.34; if (ty > h && ty < h + 0.6) ty = h;
    }
    const fire = p.abT > 0 && p.abK === 6;
    const clean = !volley && kind === 1 && p.perf && !p.lob ? 1 : 0; let v = (14 + 17 * pw) * (0.84 + p.S.schuss * 0.24) * (big ? 1.2 : 1) * (fire ? 1.35 : 1) * (clean ? 1.09 : 1) * (fin ? 0.84 : 1); if (volley) v *= p.S.id === 'kofi' ? 1.24 : 1.08; if (p.S.id === 'golazol' && hyp(gx - b.x, b.z) > 9) v *= 1.12; p.perf = 0;
    const dx = tx - b.x, dz = tz - b.z, D = Math.max(5, hyp(dx, dz)), dir = Math.atan2(dz, dx);
    // Effet: beim Loslassen seitlich laufen, der Ball dreht in diese Richtung ein
    let side = 0;
    if (ml > 0.4 && !stick) side = clamp((-Math.sin(p.ay) * inp.mx + Math.cos(p.ay) * inp.mz) / ml, -1, 1);
    if (Math.abs(side) < 0.45) side = 0; if (fin) side = curl || (side > 0 ? 1 : -1);
    if (p.lob && !volley) {
      const t = clamp(D / 14, 0.7, 1.5) * (0.6 + 0.4 * pw); v = D / t; b.vy = (Math.max(ty, 0.5) - b.y) / t + g * t / 2; b.vx = Math.cos(dir) * v; b.vz = Math.sin(dir) * v;
    } else {
      const t = D / (v * 0.92), sp = side * 0.55 * (0.4 + 0.6 * pw) * (0.75 + p.S.technik * 0.4) * (p.S.id === 'heinz' ? 1.5 : p.S.id === 'eligella' && fin ? 1.35 : 1), a = dir - sp * t / 2;
      b.sp = sp; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = clamp((ty - b.y) / t + g * t / 2, -v * 0.6, v * 0.85); if (ty < 0.4 && b.y < 0.6) b.vy = Math.min(b.vy, 2);
    }
    if (clean) this.style(i, 1, 'SAUBER GETROFFEN'); b.shot = 1; b.fire = fire ? 1 : 0; if (fire) p.abT = 0; p.s.shots++;
    const fake = this.cfg.mode === 'luege' && this.balls.indexOf(b) !== this.real && pw > 0.55;
    this.emit('kick', { i, pw: 0.4 + pw * 0.6, vol: volley ? 1 : 0, cl: clean, fire: b.fire, fake: fake ? 1 : 0 });
  }
  moveBalls(dt) {
    const P = this.players, F = this.F;
    for (let k = 0; k < this.balls.length; k++) {
      const b = this.balls[k];
      if (b.wait > 0) {
        b.wait -= dt; if (b.wait > 0) { b.y = -5; b.x = b.z = b.vx = b.vy = b.vz = 0; continue; }
        Object.assign(b, { x: 0, z: 0, y: 7, vx: (Math.random() - 0.5) * 2, vz: (Math.random() - 0.5) * 6, vy: 0, last: -1, prev: -1, sp: 0, fire: 0, shot: 0 }); this.emit('drop');
      }
      if (b.own >= 0) {
        const p = P[b.own];
        dribble(b, p, dt);
        if (Math.abs(b.x) < F.L) { b.z = clamp(b.z, -F.W + b.r, F.W - b.r); if (Math.abs(b.z) > F.gw) b.x = clamp(b.x, -F.L + b.r, F.L - b.r); } else { b.x = clamp(b.x, -F.L - 1.3, F.L + 1.3); b.z = clamp(b.z, -F.gw + b.r, F.gw - b.r); }
        // Torhüter mit Ball in der Hand kann kein Eigentor tragen
        if (p.hold) {
          b.x = clamp(b.x, -F.L + b.r, F.L - b.r);
          p.holdT += dt; if (p.holdT > 6) { this.freeBall(b, 0.6); b.vx = Math.cos(p.yaw) * 5; b.vz = Math.sin(p.yaw) * 5; }
        }
      } else {
        for (const p of P) if (p.abT > 0 && p.abK === 1 && p.pen <= 0 && p.nb <= 0) {
          const dx = p.x - b.x, dz = p.z - b.z, d = hyp(dx, dz); if (d < 13 && d > 0.5) { const a = 42 * dt; b.vx = (b.vx + dx / d * a) * 0.97; b.vz = (b.vz + dz / d * a) * 0.97; b.vy += (0.6 - b.y) * dt * 6; }
        }
        const v0 = hyp(b.vx, b.vy, b.vz), h = stepBall(b, dt, this.env);
        if (h) this.emit('hit', { h, v: v0, x: b.x, y: b.y, z: b.z });
        this.contact(b, k);
      }
      if (this.phase === PH.PLAY && Math.abs(b.x) > F.L + b.r * 0.8 && Math.abs(b.z) < F.gw && b.y < F.gh) this.goal(k);
    }
  }
  contact(b, k) {
    const P = this.players; let best = -1, bd = 9;
    const v = hyp(b.vx, b.vy, b.vz);
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; if (p.pen > 0 || p.nb > 0 || p.ball >= 0 || p.st === ST.DOWN || p.st === ST.STUN) continue;
      const sc = scaleOf(p), dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz) - b.r + 0.2;
      if (p.vol > 0 && p.st === ST.RUN && d < 1.5 * sc && b.y < 2.9 * sc) { // Direktabnahme
        const facing = Math.abs(wrap(p.yaw - p.ay)), h = b.y;
        const kind = h > 1.8 && facing < 1.6 ? 1 : h > 0.9 && facing >= 1.6 ? 2 : h > 0.5 ? 3 : 0;
        p.lob = 0; this.kickBall(i, b); p.vol = 0; p.chg = p.chp = 0; p.kk = p.volk; setState(p, ST.KICK); p.hit = 1; p.t = 0.05; p.lob = kind + 10; b.trick = kind; b.trickT = this.tick;
        if (kind === 2) { p.vy = 4; p.y = 0.01; }
        if (kind) this.style(i, kind === 2 ? 5 : 3, ['', 'KOPFBALL', 'FALLRÜCKZIEHER', 'VOLLEY'][kind]);
        return;
      }
      if (p.st === ST.DIVE && p.t < 0.6) {
        const r = (p.gk ? 1.35 + p.S.halten * 0.34 : 1.15) * sc, dd = hyp(dx, dz, b.y - (p.y + 0.7));
        if (dd < r) {
          const sv = b.shot && b.last >= 0 && P[b.last].team !== p.team;
          if (sv) p.s.saves++;
          if (p.gk && v < 19 + p.S.halten * 9 && !b.fire && this.give(i, b)) { p.hold = 1; if (sv) this.style(i, 3, 'GEHALTEN'); this.emit('save', { i, c: 1 }); return; }
          const by = b.last; this.touch(i, b); p.nb = 0.4; const out = Math.sign(b.z - p.z) || 1;
          if (p.gk) {
            if (b.fire) { b.vx *= 0.75; b.vz *= 0.75; this.knock(i, by >= 0 ? by : i, 5); } else { b.vx *= -0.3; b.vz = b.vz * 0.4 + out * 5; b.vy = 4; if (sv) this.style(i, 3, 'PARADE'); }
            this.emit('save', { i, c: 0 });
          } else {
            const s = 15; b.vx = Math.cos(p.ay) * s; b.vz = Math.sin(p.ay) * s; b.vy = 1.5; b.trick = 1; b.trickT = this.tick;
            this.emit('kick', { i, pw: 0.5, vol: 1 }); this.style(i, 3, sv ? 'GEBLOCKT' : 'FLUGKOPFBALL');
          }
          b.shot = 0; return;
        }
        continue;
      }
      if (p.st === ST.SLIDE && p.t < 0.5 && d < 1.15 && b.y < 0.8) { this.touch(i, b); b.vx = p.dx * 12; b.vz = p.dz * 12; b.vy = 1; p.nb = 0.5; b.shot = 0; this.emit('kick', { i, pw: 0.4 }); return; }
      const lauer = !p.gk && p.btn & B.STANCE && p.st === ST.RUN && b.last >= 0 && P[b.last].team !== p.team && v > 6, reach = (p.gk ? 1.1 : p.st === ST.TACKLE ? 1.3 : lauer ? 1.22 + p.S.abwehr * 0.38 : 0.94) * sc, top = (p.gk ? 2.6 : 1.6) * sc;
      if (d < reach && b.y - b.r < top + p.y && d < bd) { bd = d; best = i; }
    }
    if (best < 0) return;
    const p = P[best], rv = hyp(b.vx - p.vx, b.vz - p.vz, b.vy * 0.5), mate = b.last >= 0 && P[b.last].team === p.team;
    const lim = p.gk ? 15 + p.S.halten * 6 : mate ? 25 : p.btn & B.STANCE ? 18 + p.S.abwehr * 5 : 14;
    if (b.fire && v > 20) { const by = b.last; this.touch(best, b); this.knock(best, by >= 0 ? by : best, 6); p.nb = 0.6; b.vx *= 0.8; b.vz *= 0.8; return; }
    if (rv < lim) {
      const sv = p.gk && b.shot && b.last >= 0 && !mate, ab = !p.gk && !mate && b.last >= 0 && p.btn & B.STANCE && v > 6 && hyp(b.x - p.x, b.z - p.z) > 0.5;
      if (this.give(best, b)) {
        if (p.gk && this.phase === PH.PLAY && !mate) { p.hold = 1; if (sv) { p.s.saves++; this.emit('save', { i: best, c: 1 }); } }
        if (ab) { p.s.steals++; this.style(best, 2, 'ABGEFANGEN'); this.emit('steal', { i: best, v: b.prev >= 0 ? b.prev : best }); } this.emit('trap', { i: best });
      }
    } else { // abgeprallt
      const block = b.shot && !mate; this.touch(best, b); p.nb = 0.28; b.shot = 0;
      const dx = b.x - p.x, dz = b.z - p.z, l = hyp(dx, dz) || 1, dn = (b.vx * dx + b.vz * dz) / l;
      if (dn < 0) { b.vx -= 1.5 * dn * dx / l; b.vz -= 1.5 * dn * dz / l; }
      b.vx *= 0.55; b.vz *= 0.55; b.vy = 2.6;
      if (block) { if (p.gk) p.s.saves++; this.style(best, 2, p.gk ? 'PARADE' : 'GEBLOCKT'); }
      this.emit('hit', { h: 1, v: 12, x: b.x, y: b.y, z: b.z });
    }
  }
  goal(k) {
    const b = this.balls[k], team = b.x > 0 ? 0 : 1, P = this.players; let who = -1, as = -1;
    const x = b.x, z = b.z, y = b.y;
    if (this.cfg.mode === 'luege' && k !== this.real) { this.freeBall(b); b.wait = 1.2; this.emit('lie', { i: b.last, x, y, z, team }); return; }
    const own = b.last >= 0 && P[b.last].team !== team;
    if (b.last >= 0 && !own) { who = b.last; if (b.prev >= 0 && P[b.prev].team === team && b.prev !== who) as = b.prev; }
    if (who >= 0) P[who].s.goals++; if (as >= 0) P[as].s.assists++;
    const n = this.ev >= 0 && CHAOS[this.ev].id === 'doppelt' ? 2 : 1; this.score[team] += n;
    const trick = b.trickT && this.tick - b.trickT < 150 ? b.trick : 0;
    const full = this.cfg.mode !== 'mehrball' || this.finished();
    this.emit('goal', { team, who, as, own: own ? b.last : -1, n, trick, x, y, z, full: full ? 1 : 0, score: this.score.slice(), sp: Math.round(hyp(b.vx, b.vy, b.vz) * 3.6) });
    if (!full) { this.freeBall(b); b.wait = 1.4; return; }
    this.goalPhase(1 - team);
  }
  goalPhase(conceded) { this.conceded = conceded; this.phase = PH.GOAL; this.pt = 0; this.goalWait = this.cfg.replay ? 6.4 : 2.8; }
  boom() {
    const b = this.balls[0], { x, z } = b, team = x > 0 ? 0 : 1; this.freeBall(b); this.score[team]++;
    this.players.forEach(p => {
      const d = hyp(p.x - x, p.z - z) || 1; if (d > 6 || p.pen > 0) return;
      p.dx = (p.x - x) / d; p.dz = (p.z - z) / d; p.vx = p.dx * 12; p.vz = p.dz * 12; p.vy = 6; p.y = 0.05; p.chg = p.chp = 0; setState(p, ST.DOWN, 1.5);
    });
    b.wait = 99; this.emit('boom', { x, z, team, score: this.score.slice() }); this.goalPhase(1 - team);
  }
  ability(i) {
    const p = this.players[i]; let id = p.abil; const chaos = this.mode.chaos;
    if (p.cd > 0 || p.st === ST.DOWN || p.st === ST.STUN) return;
    if (chaos) { if (!p.box) return; id = p.box - 1; }
    const a = ABILITIES[id].id, c = Math.cos(p.ay), s = Math.sin(p.ay), F = this.F, inp = this.inputOf(i);
    let best = -1;
    if (a === 'tausch') {
      let bs = 1.2; this.players.forEach((q, j) => { if (j === i || q.pen > 0) return; const d = hyp(q.x - p.x, q.z - p.z), w = Math.abs(wrap(Math.atan2(q.z - p.z, q.x - p.x) - p.ay)) + d * 0.01; if (w < bs) { bs = w; best = j; } });
      if (best < 0) return;
    }
    if (chaos) p.box = 0; else p.cd = ABILITIES[id].cd;
    this.emit('abil', { i, a });
    const act = t => { p.abT = t; p.abK = id; };
    if (a === 'blitz') {
      const x0 = p.x, z0 = p.z, l = hyp(inp.mx, inp.mz), dx = l > 0.3 ? inp.mx / l : c, dz = l > 0.3 ? inp.mz / l : s;
      for (let q = 0; q < 16; q++) { p.x = clamp(p.x + dx * 0.5, -F.L + 0.5, F.L - 0.5); p.z += dz * 0.5; boundPlayer(p, this.env); }
      p.vx = dx * 9; p.vz = dz * 9; p.yaw = Math.atan2(dz, dx); setState(p, 0);
      if (p.ball >= 0) { const b = this.balls[p.ball], d = homePos(p, b.r); b.x = clamp(d[0], -F.L + b.r, F.L - b.r); b.z = d[2]; }
      this.emit('zap', { x0, z0, x: p.x, z: p.z, team: p.team });
    } else if (a === 'magnet') act(3);
    else if (a === 'eis') this.objs.push({ k: 2, x: clamp(p.x + c * 4.5, -F.L + 2, F.L - 2), z: clamp(p.z + s * 4.5, -F.W + 2, F.W - 2), yaw: 0, team: p.team, t: 6 });
    else if (a === 'riese') act(5);
    else if (a === 'mauer') this.objs.push({ k: 1, x: p.x + c * 2.6, z: p.z + s * 2.6, yaw: p.ay, team: p.team, t: 5 });
    else if (a === 'tausch') {
      const q = this.players[best], x = p.x, z = p.z; p.x = q.x; p.z = q.z; q.x = x; q.z = z; if (q.team !== p.team) { setState(q, ST.STUN, 0.4); q.chg = q.chp = 0; }
      this.emit('zap', { x0: x, z0: z, x: p.x, z: p.z, team: p.team });
    } else if (a === 'feuer') act(7);
    else if (a === 'geist') act(4);
  }
  objects(dt) {
    for (let n = this.objs.length - 1; n >= 0; n--) {
      const o = this.objs[n]; o.t -= dt;
      if (o.k === 2) this.players.forEach((p, i) => {
        if (p.team !== o.team && p.pen <= 0 && hyp(p.x - o.x, p.z - o.z) < 2.7 && p.y < 0.3) { p.slip = 0.25; if (hyp(p.vx, p.vz) > 7 && p.st === ST.RUN && Math.random() < 0.05) { const l = hyp(p.vx, p.vz); p.dx = p.vx / l; p.dz = p.vz / l; this.knock(i, i, 5, 0.8); } }
      });
      if (o.k === 3) this.players.forEach((p, i) => {
        if (o.t > 0 && !p.box && p.pen <= 0 && hyp(p.x - o.x, p.z - o.z) < 1.1) { p.box = 1 + Math.floor(Math.random() * ABILITIES.length); p.cd = 0; o.t = 0; this.emit('box', { i, a: p.box - 1 }); }
      });
      if (o.t <= 0) this.objs.splice(n, 1);
    }
  }
}
