// Einstieg: Menüs, Kabine, Lobby, Kamera, Anzeige und Ereignisse.
import { VERSION, SIZES, ARENAS, MODES, ABILITIES, CHAOS, HEADS, TEAMS, BOTNAMES, DEFAULTS, PH, ST, autoSize, CEIL } from './config.js';
import { Stage } from './stage.js';
import { Figure, loadAll } from './body.js';
import { CAST, IDS, STATS, TEAMC, statOf } from './cast.js';
import { SKINS } from './shop.js';
import { P as prog, owns, worn, level, upOf, price, buyLook, wear, buyUp, earn, cleanUp, cleanSkin, MAXUP, STEP } from './prog.js';
import { QUOTES, RADIO, STICK, pick, fill } from './talk.js';
import { Match } from './match.js';
import { Host, Client, decodeInputs } from './net.js';
import { Input, ACTIONS, PADNAMES, keyName } from './input.js';
import { S as Snd, initAudio, setVol, vol, cheer, ambience, music, duck, clapAlong } from './audio.js';
import { HIT, PERF, clamp, wrap } from './sim.js';

const $ = s => document.querySelector(s), hyp = Math.hypot;
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const k in a) { if (k.startsWith('on')) e[k] = a[k]; else if (k === 'cls') e.className = a[k]; else if (a[k] === true) e.setAttribute(k, ''); else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]); } for (const k of kids.flat(Infinity)) if (k != null && k !== false) e.append(k); return e; };
const load = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return { ...d }; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privater Modus */ } };

const set = load('bw.set', { sens: 1, padSens: 1, inv: false, dead: 0.14, fov: 64, sfx: 0.8, music: 0.5, rumble: true, assist: true, q: 'auto', fps: false, cap: 60, fp: false, ballcam: null, tips: true, radio: true, autofull: false, binds: {}, big: false, v: 0 });
if (set.v !== 2) { set.fov = 64; set.music = 0.5; set.v = 2; save('bw.set', set); }
const prof = load('bw.prof', { name: '', head: pick(IDS), abil: 0 }); if (!CAST[prof.head]) prof.head = 'mika';
let myId; try { myId = sessionStorage.getItem('bw.id'); if (!myId) sessionStorage.setItem('bw.id', myId = Math.random().toString(36).slice(2, 10)); } catch { myId = Math.random().toString(36).slice(2, 10); }
vol.sfx = set.sfx; vol.music = set.music;
let lastCfg = load('bw.cfg', DEFAULTS); for (const k in lastCfg) if (!(k in DEFAULTS)) delete lastCfg[k]; if (!MODES[lastCfg.mode] || !ARENAS[lastCfg.arena]) lastCfg = { ...DEFAULTS };

const stage = new Stage($('#c')), input = new Input(set);
let screen = '', net = null, role = 'local', lobby = null, game = null, menu = null, lineup = null, joinCode = (new URLSearchParams(location.search).get('raum') || '').toUpperCase().slice(0, 4);
const cam = { yaw: 0, pitch: -0.14, dist: 6.6, fp: false, i: -1, cine: false, look: 0 }, TEST = new URLSearchParams(location.search).has('test');

// ---------- Kleinkram ----------
let toastT; function toast(t, ms = 3200) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement) || matchMedia('(display-mode: fullscreen)').matches;
let armFull = false; // Der Browser erlaubt Vollbild nur nach Klick oder Tastendruck, ein Controller zählt nicht.
async function toggleFull(on = !isFull()) {
  const d = document.documentElement;
  try { if (on) { await (d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen()); if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {}); } else await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); armFull = false; }
  catch { if (on && !armFull) { armFull = true; toast('Einmal klicken oder eine Taste drücken, dann geht das Vollbild auf.', 5000); } }
}
const fireFull = () => { if (armFull) { armFull = false; toggleFull(true); } }; addEventListener('pointerdown', fireFull, true); addEventListener('keydown', fireFull, true);
let installEv = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (screen === 'title' && stack.length === 1) showTitle(); }); addEventListener('appinstalled', () => { installEv = null; toast('Installiert. Das Spiel liegt jetzt bei deinen Apps.'); if (screen === 'title') showTitle(); });
const installed = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
async function install() {
  if (installEv) { const e = installEv; installEv = null; e.prompt(); await e.userChoice; return; } const mac = /Mac/.test(navigator.platform), saf = /^((?!chrome|android|edg).)*safari/i.test(navigator.userAgent);
  open('info', h('div', { cls: 'box panel' }, h('div', { cls: 'hd' }, h('h2', {}, 'Auf den Desktop')), h('p', {}, saf ? 'In Safari oben im Menü „Ablage“ auf „Zum Dock hinzufügen“ klicken.' : /Firefox/.test(navigator.userAgent) ? 'Firefox kann keine Web-Apps installieren. Öffne den Link in Chrome oder Edge, dort geht es mit einem Klick.' : 'Rechts in der Adresszeile auf das Installieren-Symbol klicken. In Chrome geht es auch über Menü → „Streamen, speichern und teilen“ → „Seite als App installieren“, in Edge über Menü → „Apps“.' + (mac ? '' : ' Beim Installieren „Desktopverknüpfung“ anhaken.')), h('p', {}, 'Danach startet BOLZWERK wie ein normales Programm in einem eigenen Fenster.'), h('div', { cls: 'row' }, btn('Verstanden', closeTop, 'main', { 'data-back': true }))));
}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// ---------- Oberfläche ----------
const ui = $('#ui'), stack = [];
function btn(t, fn, cls = '', a = {}) { return h('button', { cls: 'btn ' + cls, onclick: e => { initAudio(); Snd.ok(); fn(e); }, onmouseenter: () => Snd.ui(), ...a }, t); }
function open(id, ...kids) { const e = h('section', { cls: 'scr ' + (/^(title|lobby|locker|courts)$/.test(id) ? '' : 'center dim'), id }, ...kids); ui.append(e); stack.push(e); focusFirst(); syncLock(); return e; }
function closeTop() { const e = stack.pop(); if (e) e.remove(); if (menu === e) menu = null; focusFirst(); syncLock(); }
function clearUi() { while (stack.length) stack.pop().remove(); menu = null; }
function focusFirst() { const t = stack[stack.length - 1]; if (!t || input.src !== 'pad') return; const f = t.querySelector('[data-first]') || focusables()[0]; if (f) f.focus({ preventScroll: true }); }
function focusables() { const t = stack[stack.length - 1]; return t ? [...t.querySelectorAll('.btn:not(:disabled),.step:not(.ro),input[type=text]')].filter(e => e.offsetParent) : []; }
function nav(dir) {
  const L = focusables(), a = document.activeElement; if (!L.length) return; if (!L.includes(a)) { L[0].focus(); return; } if ((dir === 'nleft' || dir === 'nright') && a.classList.contains('step')) { a.querySelectorAll('button')[dir === 'nleft' ? 0 : 1].click(); return; }
  const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best = null, bs = 1e9;
  for (const e of L) { if (e === a) continue; const q = e.getBoundingClientRect(), dx = Math.max(q.left - cx, 0, cx - q.right), dy = Math.max(q.top - cy, 0, cy - q.bottom), sx = q.left + q.width / 2 - cx, sy = q.top + q.height / 2 - cy; const v = dir === 'nup' ? (sy < -4 ? dy + dx * 2.5 : 1e9) : dir === 'ndown' ? (sy > 4 ? dy + dx * 2.5 : 1e9) : dir === 'nleft' ? (sx < -4 ? dx + dy * 3 : 1e9) : (sx > 4 ? dx + dy * 3 : 1e9); if (v < bs) { bs = v; best = e; } }
  if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); Snd.ui(); }
}
function step(label, opts, get, setv, ro) { // Auswahl mit Pfeilen, für Maus, Tastatur und Controller
  const b = h('b'); const show = () => { const o = opts.find(o => o[0] === get()) || opts[0]; b.textContent = o[1]; }, go = d => { let i = opts.findIndex(o => o[0] === get()); i = (i + d + opts.length) % opts.length; setv(opts[i][0]); show(); Snd.ui(); };
  const e = h('div', { cls: 'step' + (ro ? ' ro' : ''), tabindex: ro ? null : 0, onkeydown: v => { if (v.code === 'ArrowLeft') { v.stopPropagation(); go(-1); } else if (v.code === 'ArrowRight' || v.code === 'Enter') { v.stopPropagation(); go(1); } } }, h('span', {}, label), h('div', {}, h('button', { tabindex: -1, 'aria-label': 'zurück', onclick: () => go(-1) }, '‹'), b, h('button', { tabindex: -1, 'aria-label': 'weiter', onclick: () => go(1) }, '›'))); show(); return e;
}
const YN = [[true, 'An'], [false, 'Aus']], pct = [0, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 1].map(v => [v, Math.round(v * 100) + ' %']), near = (o, v) => o.reduce((a, b) => Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a)[0];
const coins = () => h('div', { cls: 'coins' }, h('i'), h('b', {}, prog.coins.toLocaleString('de')));
const keyHint = (k, t) => h('span', { cls: 'kh' }, h('kbd', {}, k), t);
const okKey = () => input.src === 'pad' ? PADNAMES[input.type][0] : 'Enter', backKey = () => input.src === 'pad' ? PADNAMES[input.type][1] : 'Esc';

// ---------- Titel ----------
let bubT = 0, bubI = 0, titleArena = pick(['dach', 'bar', 'bad']);
function showTitle() {
  screen = 'title'; clearUi(); role = 'local'; lobby = null; $('#hud').hidden = true; music('menu'); document.body.dataset.scr = 'title';
  stage.setArena(titleArena, 'klein'); setLineup([{ head: prof.head, skin: worn(prof.head), team: 0, x: 0, z: 0, yaw: Math.PI + 0.28, pose: 'boss' }], 'title');
  const p = input.pad, item = (t, sub, fn, a = {}) => btn([h('b', {}, t), h('small', {}, sub)], fn, 'item', a);
  open('title', h('div', { cls: 'logo', 'aria-label': 'BOLZWERK' }, h('span', {}, 'BOLZ'), h('span', {}, 'WERK')), h('nav', {},
    joinCode ? item('Raum ' + joinCode, 'Du wurdest eingeladen. Rein da.', () => askName(() => join(joinCode)), { 'data-first': true }) : null,
    item('Mit Freunden', 'Raum aufmachen, Link verschicken. Verlierer holt Getränke.', () => askName(() => makeLobby(true)), { 'data-first': !joinCode }),
    joinCode ? null : item('Beitreten', 'Vier Buchstaben vom Host, mehr braucht es nicht.', showJoin),
    item('Gegen Bots', 'Allein üben. Zuschauer sind trotzdem da.', () => askName(() => makeLobby(false))),
    item('Kabine', 'Figur, Looks und Training.', () => showLocker(() => showTitle())),
    item('Steuerung', 'Tasten, Controller, Kombis.', showControls), item('Einstellungen', 'Bild, Ton, Kamera.', showSettings)),
  h('div', { cls: 'foot' }, h('span', { cls: 'hint' + (p ? ' ok' : '') }, p ? (input.type === 'ps' ? 'PlayStation' : 'Xbox') + '-Controller erkannt' : 'Controller verbinden und eine Taste drücken'), h('span', { cls: 'sp' }), coins(), h('span', { cls: 'hint' }, VERSION), btn('Vollbild', () => toggleFull(), 'ghost'), installed ? null : btn('Auf den Desktop', install, 'ghost')));
}
function setLineup(L, kind) { stage.setPlayers(L, kind !== 'title'); lineup = L.map(o => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI, st: 0, t: 0, dx: 1, dz: 0, btn: 0, ball: -1, abT: 0, em: 0, pen: 0, chg: 0, chp: 0, pose: 'stand', ...o })); lineup.kind = kind; lineup.t = 0; bubT = performance.now() + 1600; $('#bubble').hidden = true; }
function bubble() { // Sprüche der Figuren
  const e = $('#bubble'); if (!lineup || stack.length !== 1 || !/^(title|lobby)$/.test(screen)) { e.hidden = true; return; } const n = performance.now(); if (n > bubT) { if (e.hidden) { bubI = Math.floor(Math.random() * lineup.length); const q = lineup[bubI]; e.replaceChildren(h('b', {}, q.label || CAST[q.head].name), pick(QUOTES[q.head])); e.className = 't' + q.team; e.hidden = false; bubT = n + 3800; } else { e.hidden = true; bubT = n + 3200; } }
  const q = lineup[bubI]; if (q && !e.hidden) { const c = stage.project(q.x, 2.62 * CAST[q.head].h, q.z); e.style.transform = `translate(${clamp(c.x, 120, innerWidth - 200).toFixed(0)}px,${Math.max(110, c.y).toFixed(0)}px) translate(-24%,-100%) rotate(-2deg)`; }
}
function askName(next) {
  if (prof.name) return next(); const i = h('input', { type: 'text', maxlength: 14, placeholder: 'Dein Name', autocomplete: 'off' }), ok = () => { prof.name = i.value.trim().slice(0, 14) || pick(['Libero', 'Bolzer', 'Kapitän', 'Joker']) + Math.floor(Math.random() * 90 + 10); save('bw.prof', prof); closeTop(); next(); };
  i.onkeydown = e => { if (e.key === 'Enter') ok(); }; open('name', h('div', { cls: 'box panel' }, h('h2', {}, 'Wie heißt du auf dem Platz?'), i, h('div', { cls: 'row' }, btn('Weiter', ok, 'main', { 'data-first': true }), btn('Zurück', closeTop, '', { 'data-back': true })))); if (input.src !== 'pad') i.focus();
}
function showJoin() {
  const i = h('input', { type: 'text', cls: 'code', maxlength: 4, placeholder: 'ABCD', autocomplete: 'off', spellcheck: 'false' }); const go = () => { const c = i.value.trim().toUpperCase(); if (c.length !== 4) { toast('Der Code hat vier Buchstaben.'); return; } closeTop(); askName(() => join(c)); };
  i.onkeydown = e => { if (e.key === 'Enter') go(); }; open('join', h('div', { cls: 'box panel' }, h('h2', {}, 'Code vom Host'), i, h('div', { cls: 'row' }, btn('Beitreten', go, 'main'), btn('Zurück', closeTop, '', { 'data-back': true })))); i.focus();
}
function showControls() {
  const T = PADNAMES[input.type], pads = { up: 'Linker Stick', shoot: T[7], pass: T[2], mod: T[5], sprint: T[4], stance: T[6], push: T[0], flick: T[5] + ' + ' + T[0], tackle: T[1], dive: T[3], abil: T[10] + ' (Stick drücken)', call: T[11] + ' (Stick drücken)', em1: T[14], em2: T[15], em3: '–', em4: '–', ballcam: T[12], viewm: T[13], score: T[8], full: '–', menu: T[9] };
  const rows = ACTIONS.map(([id, n]) => { const k = h('button', { cls: 'btn', style: 'padding:.1em .6em .16em;min-width:6.5em;text-align:center', onclick: () => { k.textContent = 'Taste …'; input.capture = c => { if (c !== 'Escape') { set.binds[id] = c; save('bw.set', set); } k.textContent = keyName(input.bind(id)); }; } }, keyName(input.bind(id))); return h('tr', {}, h('td', {}, n), h('td', {}, k), h('td', {}, pads[id] ? h('kbd', {}, pads[id]) : id === 'down' || id === 'left' || id === 'right' ? '' : '–')); }), tr = (a, b) => h('tr', {}, h('td', {}, h('b', {}, a)), h('td', {}, b));
  open('controls', h('div', { cls: 'panel wide' }, h('div', { cls: 'hd' }, h('h2', {}, 'Steuerung'), h('div', { cls: 'row' }, btn('Controller testen', showPadTest), btn('Tasten zurücksetzen', () => { set.binds = {}; save('bw.set', set); closeTop(); showControls(); }), btn('Schließen', closeTop, 'main', { 'data-back': true, 'data-first': true }))),
    h('div', { cls: 'scroll cols' }, h('table', {}, h('tr', {}, h('th', {}, 'Aktion'), h('th', {}, 'Tastatur (klicken zum Ändern)'), h('th', {}, 'Controller')), rows), h('div', {}, h('h3', { style: 'margin:.6em 0 .3em' }, 'Tricks und Kombis'), h('table', {},
      tr('Sauberer Schuss', 'Loslassen, wenn der Ring unter dir grün wird. Härter und genauer.'), tr('Volley, Kopfball', 'Schuss drücken, bevor der hohe Ball ankommt.'), tr('Fallrückzieher', 'Dasselbe, aber mit dem Rücken zum Ziel laufen.'), tr('Effet', 'Beim Loslassen des Schusses seitlich laufen.'), tr('Chip', 'Lupfen halten und schießen oder passen.'), tr('Übersteiger', 'Trick mit Ball zur Seite. Wer dich dabei tackelt, stolpert.'), tr('Roulette', 'Trick mit Ball nach hinten.'), tr('Regenbogen', 'Ball über den Gegner heben, danach direkt Volley.'), tr('Abschirmen', 'Körper zwischen Ball und Gegner. Tacklings von hinten prallen ab.'), tr('Grätsche', 'Tackling im Sprint. Ohne Ballkontakt oder von hinten: Foul.'), tr('Rempler', 'Tackling mit Ball am Fuß, oder Lupfen + Tackling ohne Ball.'), tr('Bande', 'Pässe über die Bande kommen zurück und zählen.'), tr('Torwart', 'Wer zuerst im eigenen Strafraum steht, darf fangen.'), tr('Kombi', 'Mehrere Aktionen in Folge laden die Superkraft schneller.'))))));
}
function showPadTest() { // zeigt live, was der Browser vom Controller sieht
  const box = h('div', { style: 'min-height:15em' }); let key = ''; const onKey = v => { key = keyName(v.code || v.key); }; addEventListener('keydown', onKey, true); const ff = /Firefox/.test(navigator.userAgent), e = open('padtest', h('div', { cls: 'box panel', style: 'width:min(46em,94vw)' }, h('div', { cls: 'hd' }, h('h2', {}, 'Controller testen'), btn('Schließen', closeTop, 'main', { 'data-back': true, 'data-first': true })), box));
  const tick = () => {
    if (!e.isConnected) { removeEventListener('keydown', onKey, true); return; } const L = input.list || [], raw = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [], T = PADNAMES[input.type]; box.replaceChildren();
    if (!L.length) box.append(h('div', {}, h('p', {}, h('b', {}, 'Der Browser sieht keinen Controller.')), h('p', { style: 'margin-top:.6em' }, 'Klick in dieses Fenster und drück ein paar Tasten nur am Controller.'), ff ? h('p', { style: 'margin-top:.6em;color:var(--yel)' }, 'Firefox erkennt viele PlayStation-Controller nicht zuverlässig. In Chrome oder Edge klappt es in der Regel sofort.') : null, key ? h('p', { style: 'margin-top:.6em;color:var(--yel)' }, 'Angekommen ist ein Tastendruck: „' + key + '“. Kam der vom Controller, übersetzt ihn ein Programm wie Steam in Tastatureingaben. Beende es ganz, auch neben der Uhr, und lade die Seite neu.') : null, raw.length ? h('p', { cls: 'hint', style: 'margin-top:.6em' }, 'Unbekanntes Gerät: ' + raw.map(p => p.id + ' (' + p.buttons.length + ' Tasten)').join(', ')) : null));
    for (const p of L) { const on = p.down.map((d, i) => d ? T[i] || 'Taste ' + i : null).filter(Boolean), me = input.pad && p.index === input.pad.index; box.append(h('div', { style: 'margin-bottom:1em;padding-left:.8em;box-shadow:inset .25em 0 0 ' + (me ? 'var(--mint)' : 'var(--line)') }, h('b', {}, p.id.replace(/\s*\(.*$/, '') || 'Unbekannt'), h('span', { cls: 'hint' }, me ? '  steuert das Spiel' : '  wird ignoriert'), h('div', {}, 'Sticks: ' + p.axes.slice(0, 4).map(a => a.toFixed(1).replace('.', ',')).join('  ')), h('div', {}, 'Gedrückt: ' + (on.join(', ') || '–')), h('small', { cls: 'hint' }, p.id + (p.std ? '' : ' · ohne Standardbelegung')))); }
    setTimeout(tick, 80);
  }; tick();
}
function showSettings() {
  const st = (l, o, k, cb) => step(l, o, () => typeof set[k] === 'number' ? near(o, set[k]) : set[k], v => { set[k] = v; save('bw.set', set); if (cb) cb(v); }); const sens = [0.3, 0.5, 0.7, 0.85, 1, 1.2, 1.5, 1.9, 2.4, 3].map(v => [v, v.toLocaleString('de')]), nm = h('input', { type: 'text', maxlength: 14, value: prof.name, placeholder: 'Dein Name', oninput: () => { prof.name = nm.value.trim().slice(0, 14); save('bw.prof', prof); sendProfile(); } });
  open('settings', h('div', { cls: 'panel wide' }, h('div', { cls: 'hd' }, h('h2', {}, 'Einstellungen'), btn('Schließen', closeTop, 'main', { 'data-back': true, 'data-first': true })), h('div', { cls: 'scroll steps two' }, h('label', { cls: 'step', style: 'grid-template-columns:auto 1fr' }, h('span', {}, 'Name'), nm),
    st('Grafik', [['auto', 'Automatisch'], ['niedrig', 'Niedrig'], ['mittel', 'Mittel'], ['hoch', 'Hoch']], 'q', q => { stage.setQuality(q); }), st('Bildrate', [[30, '30 (Akku sparen)'], [60, '60'], [0, 'Unbegrenzt']], 'cap'), st('Kamera', [[false, 'Verfolger'], [true, 'Ego']], 'fp'), st('Ballkamera', [[null, 'Nur Controller'], [true, 'Immer'], [false, 'Aus']], 'ballcam'), st('Sichtfeld', [54, 59, 64, 70, 76, 84].map(v => [v, v + '°']), 'fov'), st('Passhilfe', YN, 'assist'), st('Maus-Tempo', sens, 'sens'), st('Stick-Tempo', sens, 'padSens'), st('Kamera hoch/runter umkehren', YN, 'inv'), st('Stick-Totzone', [0.06, 0.1, 0.14, 0.2, 0.28].map(v => [v, Math.round(v * 100) + ' %']), 'dead'), st('Vibration', YN, 'rumble'),
    st('Geräusche', pct, 'sfx', v => { vol.sfx = v; setVol(); }), st('Musik', pct, 'music', v => { vol.music = v; setVol(); }), st('Platzfunk', YN, 'radio'), st('Tipps im Spiel', YN, 'tips'), st('Bildrate und Ping anzeigen', YN, 'fps'), st('Vollbild beim Anpfiff', YN, 'autofull'))));
}

// ---------- Kabine: Figur wählen, Looks, Training ----------
function showLocker(back) {
  const old = screen; screen = 'locker'; clearUi(); $('#hud').hidden = true; document.body.dataset.scr = 'locker'; let cur = prof.head, look = worn(cur); stage.setArena('studio', 'x');
  const grid = h('div', { cls: 'grid' }), mid = h('div', { cls: 'who' }), right = h('div', { cls: 'info' }), purse = h('div'); let poseT = 0;
  const show = (id, sk, pose) => { cur = id; look = sk; const C = CAST[id]; stage.arena.color(C.col, 1); setLineup([{ head: id, skin: sk, team: 0, x: 0, z: 0, yaw: Math.PI / 2 - 0.16, pose: pose || 'hips' }], 'locker'); clearTimeout(poseT); render(); };
  const render = () => {
    const C = CAST[cur], sk = SKINS[look], has = owns(cur, look); purse.replaceChildren(coins());
    mid.replaceChildren(h('q', {}, QUOTES[cur][0]), h('h1', {}, C.name)); mid.style.setProperty('--c', C.col);
    right.style.setProperty('--c', C.col); right.replaceChildren(h('div', { cls: 'meta' }, h('b', {}, C.role), h('b', {}, (1.72 * C.h).toFixed(2).replace('.', ',') + ' m'), h('b', {}, C.foot + ' Fuß')), h('div', { cls: 'stats' }, STATS.map(([k, n]) => { const l = level(cur, k), v = statOf(cur, k, upOf(cur)), c = price(l), full = l >= MAXUP; return h('div', { cls: 'stat' + (v < 50 ? ' weak' : v >= 88 ? ' top' : '') }, h('span', {}, n), h('div', { cls: 'bar' }, h('i', { style: 'width:' + v + '%' }), l ? h('em', { style: `left:${v - l * STEP}%;width:${l * STEP}%` }) : null), h('b', {}, String(v)), btn(full ? 'max' : '+' + STEP, () => { if (buyUp(cur, k)) { Snd.coin(); render(); sendProfile(); } else toast(full ? 'Mehr geht nicht.' : 'Dafür fehlen dir Münzen.'); }, 'up' + (full || prog.coins < c ? ' no' : ''), { title: full ? 'voll ausgebaut' : c + ' Münzen', 'aria-label': n + ' verbessern für ' + c + ' Münzen' }), h('small', {}, full ? '' : c)); })),
      h('div', { cls: 'perk' }, h('h3', {}, C.perk[0]), h('p', {}, C.perk[1])), h('p', { cls: 'bio' }, C.bio), h('div', { cls: 'looks' }, Object.entries(SKINS).map(([k, s]) => btn([h('i', { style: 'background:' + (s.r ? `linear-gradient(135deg,${s.r[0][0]},${s.r[0][1]} 45%,${s.r[1][1]} 55%,${s.r[2][1]})` : `linear-gradient(135deg,${C.col},#f6ead2)`) }), h('span', {}, s.name), h('small', {}, owns(cur, k) ? (worn(cur) === k ? 'an' : '') : s.cost)], () => { if (look === k && !owns(cur, k)) { if (buyLook(cur, k)) { Snd.coin(); show(cur, k, 'win'); toast(s.name + ' gehört jetzt dir.'); sendProfile(); } else toast('Dir fehlen ' + (s.cost - prog.coins) + ' Münzen.'); return; } wear(cur, k); show(cur, k, 'point'); sendProfile(); }, 'look' + (look === k ? ' on' : '') + (owns(cur, k) ? '' : ' lock')))),
      btn(has ? (prof.head === cur ? 'Bleibt meine Figur' : C.name + ' nehmen') : sk.name + ' kaufen: ' + sk.cost, () => { if (!has) { if (buyLook(cur, look)) { Snd.coin(); show(cur, look, 'win'); sendProfile(); } else toast('Dir fehlen ' + (sk.cost - prog.coins) + ' Münzen.'); return; } prof.head = cur; save('bw.prof', prof); wear(cur, look); sendProfile(); leaveIt(); }, 'main take'));
    grid.querySelectorAll('.face').forEach(e => e.classList.toggle('on', e.dataset.id === cur));
  };
  const leaveIt = () => { clearTimeout(poseT); screen = old; back(); };
  for (const id of IDS) grid.append(btn([h('img', { src: stage.portrait(id, 'std', 220, 220, 0), alt: '' }), h('b', {}, CAST[id].name)], () => { if (cur === id) { prof.head = id; save('bw.prof', prof); sendProfile(); toast(CAST[id].name + ' ist dabei.'); } show(id, worn(id), 'point'); }, 'face', { 'data-id': id, style: '--c:' + CAST[id].col, 'data-first': id === prof.head, onfocus: () => { if (input.src === 'pad' && cur !== id) show(id, worn(id)); } }));
  open('locker', h('div', { cls: 'left' }, h('div', { cls: 'hd2' }, h('h2', {}, 'Kabine'), purse), grid, h('div', { cls: 'row' }, btn('‹ Zurück', leaveIt, 'ghost', { 'data-back': true }))), mid, right); show(cur, look, 'win');
}

// ---------- Lobby ----------
const meHuman = () => ({ id: myId, name: prof.name, head: prof.head, abil: prof.abil, skin: worn(prof.head), up: upOf(prof.head), team: 0 });
function makeLobby(online) { role = online ? 'host' : 'local'; lobby = { code: '', cfg: { ...lastCfg }, humans: [meHuman()], playing: false }; if (online) openRoom(); showLobby(); }
function openRoom() {
  role = 'host'; net = new Host({
    open: c => { lobby.code = c; if (screen === 'lobby') showLobby(); }, error: t => { toast(t + ' Gegen Bots geht trotzdem.', 6000); if (!lobby.code) { const n = net; net = null; n.close(); role = 'local'; if (screen === 'lobby') showLobby(); } },
    msg: hostMsg, left: hostLeft, input: (q, v) => { if (game && q.slot >= 0) game.feed(q.slot, decodeInputs(v)); },
  });
}
const clean = m => { const head = CAST[m.head] ? m.head : 'mika'; return { name: String(m.name || 'Gast').replace(/[<>]/g, '').slice(0, 14) || 'Gast', head, abil: clamp(m.abil | 0, 0, ABILITIES.length - 1), skin: cleanSkin(m.skin), up: cleanUp(head, m.up) }; };
function hostMsg(q, m) {
  if (m.t === 'hello') {
    if (m.v !== VERSION) { net.send(q, { t: 'no', txt: 'Ihr habt verschiedene Versionen. Beide die Seite neu laden.' }); return; } if (lobby.humans.length >= 10) { net.send(q, { t: 'no', txt: 'Der Raum ist voll.' }); return; }
    for (const o of net.c.values()) if (o !== q && o.id === m.id) { o.id = null; net.drop(o); } q.id = String(m.id).slice(0, 12); q.slot = -1; const n = [0, 1].map(t => lobby.humans.filter(o => o.team === t).length); let hu = lobby.humans.find(o => o.id === q.id); if (!hu) lobby.humans.push(hu = { id: q.id, team: n[1] < n[0] ? 1 : 0 }); Object.assign(hu, clean(m)); net.send(q, { t: 'welcome', lobby }); if (game) seat(q, hu); toast(hu.name + ' ist da.'); syncLobby();
  } else if (m.t === 'set' && q.id) { const hu = lobby.humans.find(o => o.id === q.id); if (!hu) return; Object.assign(hu, clean(m)); if (m.team === 0 || m.team === 1) if (lobby.humans.filter(o => o.team === m.team && o !== hu).length < 5) hu.team = m.team; syncLobby(); } else if (m.t === 'bye') net.drop(q);
}
const upFor = o => lobby.cfg.ups ? o.up : null;
function seat(q, hu) { // In eine laufende Partie einsteigen: alter Platz oder ein Bot
  const P = game.sim.players; let i = P.findIndex(p => p.id === hu.id); if (i < 0) { const n = [0, 1].map(t => P.filter(p => !p.bot && p.team === t).length), free = P.map((p, k) => [p, k]).filter(([p]) => p.bot && !p.kb).sort((a, b) => n[a[0].team] - n[b[0].team]); if (free.length) i = free[0][1]; }
  q.slot = i; if (i >= 0) { const p = P[i]; hu.team = p.team; Object.assign(p, { id: hu.id, name: hu.name, head: hu.head, skin: hu.skin, up: upFor(hu), abil: hu.abil, bot: false }); game.resetRemote(i); updRoster(i); } net.send(q, { t: 'start', cfg: game.cfg, roster: game.roster, you: i });
}
function updRoster(i) { const p = game.sim.players[i], r = game.roster[i]; Object.assign(r, { id: p.id, name: p.name, head: p.head, skin: p.skin, up: p.up, abil: p.abil, bot: p.bot }); game.sim.restat(i); stage.setPlayers(game.roster); if (net) net.all({ t: 'roster', i, r }); hudReset(); }
function hostLeft(q) {
  if (!q.id) return; const k = lobby.humans.findIndex(o => o.id === q.id); if (k < 0) return; const [hu] = lobby.humans.splice(k, 1); toast(hu.name + ' ist weg.' + (game ? ' Ein Bot übernimmt.' : '')); if (game && q.slot >= 0) { const p = game.sim.players[q.slot]; p.bot = true; game.resetRemote(q.slot); updRoster(q.slot); } syncLobby();
}
function syncLobby() { if (net && role === 'host') net.all({ t: 'lobby', lobby }); if (screen === 'lobby') showLobby(); }
function sendProfile() { const m = { name: prof.name || 'Gast', head: prof.head, abil: prof.abil, skin: worn(prof.head), up: upOf(prof.head) }; if (!lobby) return; if (role === 'client') net.send({ t: 'set', ...m }); else { Object.assign(lobby.humans[0], m); syncLobby(); } }
function setTeam(t) { if (role === 'client') net.send({ t: 'set', ...clean({ ...prof, skin: worn(prof.head), up: upOf(prof.head) }), team: t }); else { if (lobby.humans.filter(o => o.team === t).length < 5) lobby.humans.find(o => o.id === myId).team = t; syncLobby(); } }
function kick(o) { for (const q of net.c.values()) if (q.id === o.id) { net.send(q, { t: 'no', txt: 'Der Host hat dich aus dem Raum genommen.' }); setTimeout(() => net && net.drop(q), 300); } }
const inviteLink = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; const p = new URLSearchParams(location.search).get('peer'); if (p) u.searchParams.set('peer', p); u.searchParams.set('raum', lobby.code); return u.href; };
async function copyLink() { try { await navigator.clipboard.writeText(inviteLink()); toast('Link kopiert. Ab in die Gruppe damit.'); } catch { prompt('Link zum Kopieren:', inviteLink()); } }
const setCfg = (k, v) => { lobby.cfg[k] = v; lastCfg = { ...lobby.cfg }; save('bw.cfg', lobby.cfg); syncLobby(); }, cfgStep = (l, o, k) => step(l, o, () => lobby.cfg[k], v => setCfg(k, v), role === 'client');
function showRules() {
  const c = lobby.cfg; open('rules', h('div', { cls: 'panel wide' }, h('div', { cls: 'hd' }, h('h2', {}, 'Regeln'), btn('Fertig', () => { closeTop(); if (screen === 'lobby') showLobby(); }, 'main', { 'data-back': true, 'data-first': true })), h('div', { cls: 'steps two' },
    cfgStep('Spielzeit', [2, 3, 4, 5, 6, 8, 10].map(v => [v, v + ' Minuten']), 'minutes'), cfgStep('Sieg bei', [[0, 'Zeit um'], ...[3, 5, 7, 10].map(v => [v, v + ' Toren'])], 'limit'), cfgStep('Können der Bots', [[0, 'Kreisliga'], [1, 'Oberliga'], [2, 'Profis']], 'level'), cfgStep('Bots im Tor', YN, 'keepers'), cfgStep('Karten für Fouls', YN, 'cards'), cfgStep('Bonus bei Unterzahl', YN, 'balance'), cfgStep('Training zählt', YN, 'ups'), cfgStep('Wiederholungen', YN, 'replay')), h('p', { style: 'margin-top:1em' }, c.keepers ? 'Jedes Team bekommt zusätzlich einen Bot ins Tor. Wer selbst im Strafraum steht, wenn das Tor leer ist, darf fangen.' : 'Ohne Bots im Tor wird der Erste im eigenen Strafraum zum Torwart.')));
}
const matchSize = () => { const c = lobby.cfg, n = [0, 1].reduce((a, t) => a + Math.max(c['n' + t], lobby.humans.filter(o => o.team === t).length), 0); return c.size === 'auto' ? autoSize(n) : c.size; };
function showCourts() { // Platzwahl als aufklappende Streifen
  const ro = role === 'client', bar = h('div', { cls: 'strips' }), upd = id => bar.querySelectorAll('.strip').forEach(e => e.classList.toggle('on', e.dataset.id === id)); let cur = lobby.cfg.arena; screen = 'courts'; clearUi(); document.body.dataset.scr = 'courts';
  for (const [id, a] of Object.entries(ARENAS)) bar.append(btn([h('img', { src: 'assets/courts/' + id + '.webp', alt: '' }), h('span', { cls: 'vt' }, a.name), h('div', { cls: 'txt' }, h('p', { cls: 'when' }, h('b', {}, a.when), ' ' + a.where), h('h1', {}, a.name), h('p', {}, a.text), h('p', { cls: 'tape' }, h('b', {}, a.tag), a.tagt))], () => { if (ro) return; if (cur !== id && input.src !== 'pad' && matchMedia('(hover:none)').matches) { cur = id; upd(id); return; } cur = id; lobby.cfg.arena = id; lastCfg = { ...lobby.cfg }; save('bw.cfg', lobby.cfg); if (net && role === 'host') net.all({ t: 'lobby', lobby }); screen = ''; showLobby(); }, 'strip', { 'data-id': id, style: '--c:' + a.col, 'data-first': id === cur, onmouseenter: () => { if (cur !== id) { cur = id; upd(id); Snd.ui(); } }, onfocus: () => { cur = id; upd(id); } }));
  open('courts', bar, h('div', { cls: 'cfoot' }, btn('‹ Zurück', () => { screen = ''; showLobby(); }, 'ghost', { 'data-back': true }), h('span', { cls: 'sp' }), cfgStep('Feldgröße', [['auto', 'Passend'], ...Object.entries(SIZES).map(([k, v]) => [k, v.name + ' · ' + v.hint])], 'size'))); upd(cur);
}
function showLobby() {
  const keep = screen === 'lobby' && document.activeElement && focusables().indexOf(document.activeElement), over = screen === 'lobby' ? stack.splice(1) : []; if (screen !== 'lobby') clearUi(); else stack.pop().remove(); screen = 'lobby'; $('#hud').hidden = true; cam.cine = false; document.body.dataset.scr = 'lobby'; music('menu');
  const c = lobby.cfg, ro = role === 'client', M = MODES[c.mode], AB = ABILITIES[prof.abil], me = lobby.humans.find(o => o.id === myId) || meHuman();
  const team = t => { const hs = lobby.humans.filter(o => o.team === t), nb = Math.max(0, c['n' + t] - hs.length), mine = hs.some(o => o.id === myId); return h('div', { cls: 'side t' + t }, h('h3', {}, TEAMS[t].name), h('ul', {}, hs.map(o => h('li', { cls: o.id === myId ? 'me' : '' }, o.name, h('small', {}, CAST[o.head].name), role === 'host' && o.id !== myId ? h('button', { title: 'Entfernen', 'aria-label': o.name + ' entfernen', onclick: () => kick(o) }, '×') : null)), nb ? h('li', { cls: 'bot' }, nb === 1 ? 'Bot' : nb + ' Bots') : null, c.keepers ? h('li', { cls: 'bot' }, '+ Bot im Tor') : null), step('Feldspieler', [1, 2, 3, 4, 5].map(v => [v, String(v)]), () => Math.max(c['n' + t], hs.length), v => setCfg('n' + t, v), ro), mine ? null : btn('Hierher wechseln', () => setTeam(t), 'ghost')); };
  open('lobby', h('header', {}, btn('‹ Raus', leave, 'ghost', { 'data-back': true }), h('span', { cls: 'sp' }), role === 'local' ? btn('Freunde einladen', () => { openRoom(); showLobby(); }, 'ghost') : lobby.code ? h('div', { cls: 'codebox' }, h('span', {}, 'Raum'), h('b', {}, lobby.code), btn('Link kopieren', copyLink)) : h('span', { cls: 'hint' }, 'Raum wird aufgemacht …'), h('span', { cls: 'sp' }), btn('Steuerung', showControls, 'ghost'), btn('Einstellungen', showSettings, 'ghost'), btn('Vollbild', () => toggleFull(), 'ghost')),
    team(0), h('div', { cls: 'mode' }, (() => { const e = cfgStep('Modus', Object.entries(MODES).map(([k, v]) => [k, v.name]), 'mode'); e.classList.add('hero'); return e; })(), h('p', {}, M.text), btn('Regeln: ' + c.minutes + ' min' + (c.limit ? ', bis ' + c.limit : '') + ', Bots ' + ['Kreisliga', 'Oberliga', 'Profis'][c.level], showRules, 'ghost')), team(1),
    h('footer', {}, h('div', { cls: 'mine' }, btn([h('img', { src: stage.portrait(prof.head, worn(prof.head), 220, 220, me.team || 0), alt: '' }), h('span', {}, h('small', {}, 'Deine Figur'), h('b', {}, CAST[prof.head].name))], () => showLocker(() => showLobby()), 'card'), M.abil && !M.chaos ? h('div', { cls: 'kraft' }, step('Kraft', ABILITIES.map((a, i) => [i, a.name]), () => prof.abil, v => { prof.abil = v; save('bw.prof', prof); sendProfile(); }), h('p', {}, AB.text)) : null),
      ro ? h('div', { cls: 'wait' }, lobby.playing ? 'Partie läuft' : 'Der Host pfeift an') : btn('Anpfiff', startMatch, 'kick', { 'data-first': true }), btn([h('span', {}, h('small', {}, 'Platz · ' + SIZES[matchSize()].name), h('b', {}, ARENAS[c.arena].name)), h('img', { src: 'assets/courts/' + c.arena + '.webp', alt: '' })], showCourts, 'card court')));
  if (over.length) { stack.push(...over); ui.append(...over); } else if (keep > -1 && keep !== false && keep !== null) { const f = focusables()[keep]; if (f) f.focus(); } buildLineup();
}
function buildLineup() {
  if (game) return; stage.setArena('studio', 'x'); stage.arena.color('#7a5cff'); const c = lobby.cfg, L = [], bh = IDS.filter(q => !lobby.humans.some(o => o.head === q)); let b = 0; const PO = ['arms', 'hips', 'boss', 'point', 'stand'];
  for (const t of [0, 1]) { const hs = lobby.humans.filter(o => o.team === t), tot = Math.min(4, Math.max(c['n' + t], hs.length)); for (let k = 0; k < tot; k++) { const o = hs[k], s = t ? 1 : -1, id = o ? o.head : bh[b++ % bh.length]; L.push({ team: t, head: id, skin: o ? o.skin : 'std', label: o ? o.name : CAST[id].name, x: s * (3.0 + k * 1.12), z: (k % 2 ? -1.1 : 0.2), yaw: Math.PI / 2 + s * 0.34, pose: PO[(k + t * 2 + (o ? 0 : 1)) % 4] }); } } setLineup(L, 'lobby');
}
function leave() { if (net) { const n = net; net = null; n.close(); } endGame(); if (joinCode && role === 'client') { joinCode = ''; const p = new URLSearchParams(location.search).get('peer'); history.replaceState(null, '', location.pathname + (p ? '?peer=' + p : '')); } showTitle(); }

// ---------- Mitspieler ----------
function join(code) {
  role = 'client'; lobby = null; clearUi(); screen = 'wait'; open('waiting', h('div', { cls: 'box panel' }, h('h2', {}, 'Verbinde mit Raum ' + code + ' …'), h('p', {}, 'Das dauert meist nur ein paar Sekunden.'), h('div', { cls: 'row' }, btn('Abbrechen', leave, '', { 'data-back': true }))));
  net = new Client(code, { v: VERSION, id: myId, name: prof.name, head: prof.head, abil: prof.abil, skin: worn(prof.head), up: upOf(prof.head) }, { msg: clientMsg, snap: v => { if (game) game.onSnap(v); }, wait: n => toast('Verbindung wackelt, Versuch ' + n + ' von 6 …', 2500),
    error: t => { net = null; endGame(); showTitle(); open('info', h('div', { cls: 'box panel' }, h('h2', {}, 'Das hat nicht geklappt'), h('p', {}, t), h('div', { cls: 'row' }, btn('Nochmal versuchen', () => { closeTop(); join(code); }, 'main', { 'data-first': true }), btn('Zurück', closeTop, '', { 'data-back': true })))); } });
}
function clientMsg(m) {
  if (m.t === 'welcome' || m.t === 'lobby') { lobby = m.lobby; if (!game || !lobby.playing) { if (game && !lobby.playing) endGame(); if (screen !== 'locker' && screen !== 'courts') showLobby(); } }
  else if (m.t === 'start') { lobby.playing = true; begin('client', m.cfg, m.roster, m.you); if (m.fresh) { G.first = 1; showIntro(); radio('start', {}, true); } } else if (m.t === 'ev') { if (game) game.events.push(...m.e); }
  else if (m.t === 'roster' && game) { Object.assign(game.roster[m.i], m.r); stage.setPlayers(game.roster); hudReset(); } else if (m.t === 'no') { const n = net; n.cb.error(m.txt); n.close(); }
  else if (m.t === 'bye') { const n = net; net = null; if (n) n.close(); endGame(); showTitle(); toast('Der Host hat den Raum geschlossen.', 5000); }
}

// ---------- Partie ----------
function buildRoster(lb) {
  const c = lb.cfg, R = [], names = [...BOTNAMES].sort(() => Math.random() - 0.5), used = lb.humans.map(o => o.head), heads = [...IDS.filter(q => !used.includes(q)).sort(() => Math.random() - 0.5), ...IDS]; let nb = 0; void names;
  const bot = (t, kb) => { let k = kb ? heads.findIndex(q => q === (t ? 'gecko' : 'dunja')) : heads.findIndex(q => q !== 'dunja' || nb > 6); if (k < 0) k = 0; const [id] = heads.splice(k, 1); return { id: 'bot' + nb++, name: CAST[id].name, team: t, head: id, skin: 'std', abil: Math.floor(Math.random() * 8), bot: true, kb: !!kb }; };
  const keep = c.keepers ? [bot(0, 1), bot(1, 1)] : []; for (const t of [0, 1]) { const hs = lb.humans.filter(o => o.team === t); for (const o of hs) R.push({ id: o.id, name: o.name, team: t, head: o.head, skin: o.skin, up: c.ups ? o.up : null, abil: o.abil, bot: false, kb: false }); for (let k = hs.length; k < c['n' + t]; k++) R.push(bot(t)); } R.push(...keep); return R;
}
function startMatch() {
  if (role === 'client' || !lobby) return; const c = { ...lobby.cfg }, R = buildRoster(lobby); if (c.size === 'auto') c.size = autoSize(R.filter(r => !r.kb).length); lobby.playing = true; if (set.autofull && !isFull()) toggleFull(true);
  begin(role, c, R, R.findIndex(r => r.id === myId)); if (net) for (const q of net.c.values()) if (q.id) { q.slot = R.findIndex(r => r.id === q.id); net.send(q, { t: 'start', cfg: c, roster: R, you: q.slot, fresh: 1 }); }
}
let G = {};
function begin(ro, cfg, roster, me) {
  clearUi(); screen = 'game'; lineup = null; $('#bubble').hidden = true; document.body.dataset.scr = 'game'; music(cfg.arena); stage.setArena(cfg.arena, cfg.size); stage.setPlayers(roster); game = new Match({ role: ro, cfg, roster, me }); if (TEST) window.bw = { game, stage, cam, input, G: () => G };
  if (ro === 'host') { game.out = (b, ack) => { for (const q of net.c.values()) if (q.id) { const v = new DataView(b.slice(0)); v.setUint32(5, q.slot >= 0 ? ack(q.slot) : 0); net.rt(q, v.buffer); } }; game.outEv = e => net.all({ t: 'ev', e }); } if (ro === 'client') game.out = b => net.rt(b);
  cam.yaw = me >= 0 && roster[me].team ? Math.PI : 0; cam.pitch = -0.14; cam.i = me; cam.cine = false; G = { box: 0, replay: null, rec: [], tip: 0, tipT: 0, endShown: false, bub: {}, spec: me < 0, start: performance.now(), stats: null, radioT: performance.now() + 2500, idleT: performance.now() + 26000, stickT: 0, intro: 0 };
  $('#hud').hidden = false; $('#hud').classList.toggle('spec', me < 0); hudReset(); for (const q of ['#feed', '#combo', '#stick']) $(q).replaceChildren(); $('#banner').classList.remove('on'); $('#event').style.display = 'none'; $('#radio').classList.remove('on'); stage.P.length = 0; input.clear(); ambience(true); syncLock();
}
function endGame() { game = null; ambience(false); $('#hud').hidden = true; $('#intro').hidden = true; if (document.pointerLockElement) { unlockMeant = performance.now(); document.exitPointerLock(); } input.on = false; }
function toLobby() { if (role === 'client') return; lobby.playing = false; endGame(); screen = ''; showLobby(); syncLobby(); }
function shuffleTeams() { const H = [...lobby.humans].sort(() => Math.random() - 0.5), n = lobby.humans.length, a = lobby.cfg.n0, b = lobby.cfg.n1, k = Math.round(n * a / (a + b)); H.forEach((o, i) => { o.team = i < k ? 0 : 1; }); }
function openMenu() {
  if (menu || !game || G.endShown) return; const sim = game.sim; if (role === 'local' && sim) sim.paused = true; let sure = 0; const it = (t, fn, a = {}) => btn(h('b', {}, t), fn, 'item', a), again = (t, fn) => { const b = it(t, () => { if (performance.now() - sure < 3000) fn(); else { sure = performance.now(); b.firstChild.textContent = 'Sicher? Nochmal'; } }); return b; };
  menu = open('pause', h('div', { cls: 'pz' }, h('p', { cls: 'tag' }, 'Moment mal'), h('p', { cls: 'sc' }, TEAMS[0].name + ' ' + game.view.score[0] + ' : ' + game.view.score[1] + ' ' + TEAMS[1].name), h('nav', {}, it('Weiterspielen', closeMenu, { 'data-first': true, 'data-back': true }), role === 'host' ? it(sim.paused ? 'Pause aufheben' : 'Pause für alle', () => { sim.paused = !sim.paused; closeMenu(); }) : null, role !== 'client' ? again('Neu starten', () => { closeMenu(); startMatch(); }) : null, role !== 'client' ? again('Zur Lobby', () => { closeMenu(); toLobby(); }) : null, it('Steuerung', showControls), it('Einstellungen', showSettings), it(isFull() ? 'Vollbild aus' : 'Vollbild', () => toggleFull()), again('Raus hier', leave))));
}
function closeMenu() { if (!menu) return; while (stack.length) { const e = stack.pop(); e.remove(); if (e === menu) break; } menu = null; if (role === 'local' && game && game.sim) game.sim.paused = false; syncLock(); lock(); }

// ---------- Mauszeiger ----------
let unlockMeant = 0;
function lock() { if (input.src === 'pad' || !game || menu || stack.length) return; const c = $('#c'); try { const p = c.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(() => { try { const q = c.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } catch { /* nächster Klick */ } }); } catch { /* nächster Klick */ } }
function syncLock() { input.on = !!game && !stack.length; if (!input.on && document.pointerLockElement) { unlockMeant = performance.now(); document.exitPointerLock(); } if (!input.on) input.clear(); }
$('#c').addEventListener('click', () => { initAudio(); if (game && !stack.length) lock(); });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement && (!game || stack.length)) { unlockMeant = performance.now(); document.exitPointerLock(); return; } if (!document.pointerLockElement && game && !stack.length && performance.now() - unlockMeant > 400) openMenu(); });
addEventListener('pointerdown', () => { document.body.classList.remove('pad'); if (stack.length) input.src = 'kb'; initAudio(); }); addEventListener('keydown', () => initAudio());
addEventListener('beforeunload', e => { if (game && net && role === 'host' && net.c.size) { e.preventDefault(); e.returnValue = ''; } }); addEventListener('pagehide', () => { if (net) net.close(); });
input.onpad = p => { if (p) toast('Controller erkannt: ' + (input.type === 'ps' ? 'PlayStation' : 'Xbox')); else if (game) { toast('Controller getrennt.'); openMenu(); } if (screen === 'title' && stack.length === 1) { const t = $('#title .foot .hint'); if (t) { t.textContent = p ? (input.type === 'ps' ? 'PlayStation' : 'Xbox') + '-Controller erkannt' : 'Controller verbinden und eine Taste drücken'; t.classList.toggle('ok', !!p); } focusFirst(); } };
const KON = ['nup', 'nup', 'ndown', 'ndown', 'nleft', 'nright', 'nleft', 'nright']; let kon = 0; // ↑↑↓↓←→←→
addEventListener('keydown', e => { const m = { ArrowUp: 'nup', ArrowDown: 'ndown', ArrowLeft: 'nleft', ArrowRight: 'nright' }[e.code]; if (e.code === 'Escape' && stack.length) { menuBack(); return; } if (!m || !stack.length || input.typing(e)) return; e.preventDefault(); secret(m); nav(m); });
function secret(m) { kon = m === KON[kon] ? kon + 1 : m === KON[0] ? 1 : 0; if (kon === KON.length) { kon = 0; set.big = !set.big; save('bw.set', set); toast(set.big ? 'Dickschädel-Modus an.' : 'Dickschädel-Modus aus.'); Snd.box(); } }
let escT = 0; function menuBack() { const n = performance.now(); if (n - escT < 150) return; escT = n; const t = stack[stack.length - 1]; if (!t) return; if (t === menu) return closeMenu(); const b = t.querySelector('[data-back]'); if (b && t.id !== 'lobby') b.click(); }
function handleInputEvents() {
  const open_ = stack.length > 0; document.body.classList.toggle('pad', input.src === 'pad');
  for (const e of input.ev.splice(0)) {
    if (e === 'full') { toggleFull(); continue; }
    if (open_ && stack.length) { if (e.startsWith('n') && input.src === 'pad') { if (screen === 'title') secret(e); nav(e); } else if (e === 'ok' && input.src === 'pad') { const a = document.activeElement; if (a && a !== document.body && stack[stack.length - 1].contains(a)) { if (a.classList.contains('step')) a.querySelectorAll('button')[1].click(); else a.click(); } else focusFirst(); } else if (e === 'back') menuBack(); else if (e === 'menu' && input.src === 'pad') { if (menu) closeMenu(); else if (screen === 'lobby' && stack.length === 1 && role !== 'client') { startMatch(); break; } } continue; }
    if (!game) continue; if (e === 'menu') { if (performance.now() - escT > 150) { escT = performance.now(); openMenu(); } } else if (e === 'ballcam') { const on = ballcam(); set.ballcam = !on; save('bw.set', set); toast('Ballkamera ' + (on ? 'aus' : 'an'), 1200); } else if (e === 'viewm') { set.fp = !set.fp; save('bw.set', set); toast(set.fp ? 'Egoperspektive' : 'Verfolgerkamera', 1200); }
  }
}
const ballcam = () => set.ballcam === null ? input.src === 'pad' : set.ballcam;

// ---------- Kamera ----------
function camInput(dt, V) {
  const me = V.players[game.me]; if (!input.on) { input.dx = input.dy = 0; return; } const inv = set.inv ? -1 : 1, k = 0.0021 * set.sens * (cam.fp ? 0.85 : 1); let man = Math.abs(input.dx) + Math.abs(input.dy);
  cam.yaw += input.dx * k; cam.pitch -= input.dy * k * inv; input.dx = input.dy = 0; const [lx, ly] = input.look || [0, 0], cu = v => Math.sign(v) * Math.pow(Math.abs(v), 1.7); if (lx || ly) { man += 10; const slow = me && me.chg > 0 ? 0.62 : 1; cam.yaw += cu(lx) * 3.6 * set.padSens * slow * dt; cam.pitch -= cu(ly) * 2.1 * set.padSens * slow * dt * inv; }
  if (man > 1.5) cam.look = 0.55; else cam.look -= dt;
  if (me && ballcam() && cam.look <= 0 && V.phase !== PH.COUNT) {
    if (me.ball < 0) { let b = V.balls[0], bd = 1e9; for (const q of V.balls) { const d = hyp(q.x - me.x, q.z - me.z); if (q.y > -1 && d < bd) { bd = d; b = q; } } if (bd > 1.6) { const w = wrap(Math.atan2(b.z - me.z, b.x - me.x) - cam.yaw); cam.yaw += w * Math.min(1, dt * 4.2); cam.pitch += (clamp(-0.14 + (b.y - 1) * 0.03, -0.25, 0.25) - cam.pitch) * Math.min(1, dt * 3); } }
    else { const sp = hyp(me.vx, me.vz); if (sp > 3 && !(me.chg > 0 || me.chp > 0)) { const w = wrap(Math.atan2(me.vz, me.vx) - cam.yaw); if (Math.abs(w) < 2.2) cam.yaw += w * Math.min(1, dt * 1.1); } }
  }
  cam.yaw = wrap(cam.yaw); cam.pitch = clamp(cam.pitch, -1.1, 0.9);
}
const eye = { x: 0, y: 0, z: 0, vx: 0, vz: 0 };
function placeCam(V, dt) {
  const c = stage.cam, me = V.players[game ? game.me : -1]; cam.fp = !!me && set.fp && !(me.pen > 0); if (!me) return orbit(V, dt);
  const sc = me.abT > 0 && me.abK === 3 ? 1.45 : 1; cam.sc = (cam.sc || 1) + (sc - (cam.sc || 1)) * Math.min(1, dt * 6); const cp = Math.cos(cam.pitch), dx = cp * Math.cos(cam.yaw), dy = Math.sin(cam.pitch), dz = cp * Math.sin(cam.yaw), far = hyp(me.x - eye.x, me.z - eye.z) > 5, f = far ? 1 : 1 - Math.exp(-dt * 13), sp = hyp(me.vx, me.vz);
  // Weich folgen und in Laufrichtung vorausschauen
  eye.vx += (me.vx - eye.vx) * Math.min(1, dt * 5); eye.vz += (me.vz - eye.vz) * Math.min(1, dt * 5); eye.x += (me.x + eye.vx * 0.10 - eye.x) * f; eye.z += (me.z + eye.vz * 0.10 - eye.z) * f; eye.y += (me.y - eye.y) * Math.min(1, dt * 9);
  if (cam.fp) { const low = me.st === ST.SLIDE ? 0.75 : me.st === ST.DOWN ? 0.6 : 2.05 * cam.sc; cam.D = 0; cam.h = (cam.h || 2) + (low - (cam.h || 2)) * Math.min(1, dt * 12); c.position.set(me.x + Math.cos(cam.yaw) * 0.2, me.y + cam.h, me.z + Math.sin(cam.yaw) * 0.2); }
  else {
    const Fd = stage.F, m = 1.25, sh = 0.62 * cam.sc; let D = (cam.dist + clamp((sp - 6) * 0.22, 0, 1.1) - (me.ball >= 0 ? Math.max(me.chg, me.chp) * 0.9 : 0)) * cam.sc; const sX = eye.x - Math.sin(cam.yaw) * sh, sZ = eye.z + Math.cos(cam.yaw) * sh, lim = (o, d, e) => { const v = -d; return v > 1e-4 ? (e - o) / v : v < -1e-4 ? (-e - o) / v : 99; };
    const room = Math.max(1.4, Math.min(D, lim(sX, dx, Fd.L + m), lim(sZ, dz, Fd.W + m))); cam.D = !(cam.D > 0) || far ? room : cam.D + (room - cam.D) * Math.min(1, dt * (room < cam.D ? 9 : 3.5)); const py = 2.42 * cam.sc + eye.y * 0.45, lack = Math.max(0, D - cam.D); D = cam.D; let y = py - dy * D + lack * 0.34; if (y < 0.4) y = 0.4; c.position.set(clamp(eye.x - dx * D - Math.sin(cam.yaw) * sh, -Fd.L - m, Fd.L + m), y, clamp(eye.z - dz * D + Math.cos(cam.yaw) * sh, -Fd.W - m, Fd.W + m)); cam.tilt = lack * 0.055;
  }
  c.up.set(0, 1, 0); const t1 = cam.fp ? 0 : cam.tilt || 0; c.lookAt(c.position.x + dx, c.position.y + dy - t1, c.position.z + dz); cam.roll = (cam.roll || 0) + (clamp((-Math.sin(cam.yaw) * me.vx + Math.cos(cam.yaw) * me.vz) * -0.0016, -0.014, 0.014) - (cam.roll || 0)) * Math.min(1, dt * 4); c.rotateZ(cam.roll);
  cam.rush = me.effT > 0 ? 1 : sp > 9.3 ? 0.45 : 0; stage.setFov(set.fov + (sp > 9.6 ? 9 : sp > 7.6 ? 4 : 0) - (me.chg > 0.1 && me.ball >= 0 ? me.chg * 5 : 0), dt);
  // Zielpunkt: Strahl durch die Bildmitte bis Bande oder Boden, von dort zurück zum Spieler
  const F = stage.F, o = c.position, t0 = cam.fp ? 0.3 : (cam.D || cam.dist) + 0.8, ey = dy - t1; let t = 300; if (dx) t = Math.min(t, ((dx > 0 ? F.L : -F.L) - o.x) / dx); if (dz) t = Math.min(t, ((dz > 0 ? F.W : -F.W) - o.z) / dz); if (ey < 0) t = Math.min(t, -o.y / ey); if (ey > 0) t = Math.min(t, (CEIL - o.y) / ey);
  if (t > t0) { const X = o.x + dx * t - me.x, Y = o.y + ey * t - 1.2, Z = o.z + dz * t - me.z, l = hyp(X, Z); cam.ay = l > 1 ? Math.atan2(Z, X) : cam.yaw; cam.ap = Math.atan2(Y, Math.max(1, l)); } else { cam.ay = cam.yaw; cam.ap = clamp(cam.pitch, -0.6, 0.6); }
}
let orb = 0; function orbit(V, dt) { orb += dt * 0.07; const F = stage.F, b = V.balls[0] || { x: 0, z: 0 }, c = stage.cam; eye.x += (b.x * 0.55 - eye.x) * Math.min(1, dt * 1.5); eye.z += (b.z * 0.4 - eye.z) * Math.min(1, dt * 1.5); c.position.set(eye.x * 0.5 + Math.cos(orb) * (F.L * 0.62), 6.4, Math.sin(orb) * (F.W + 0.9)); c.lookAt(eye.x, 0.6, eye.z); stage.setFov(56, dt); }
function introCam(V, k, dt) { // Kamerafahrt zum Anpfiff, landet hinter der eigenen Figur
  const F = stage.F, c = stage.cam, me = V.players[game.me], s = me && me.team ? 1 : -1, e = 1 - Math.pow(1 - clamp(k, 0, 1), 3); placeCam(V, dt); const tx = c.position.x, ty = c.position.y, tz = c.position.z, q = Math.max(0, (e - 0.55) / 0.45), w = q * q * (3 - 2 * q), a = 0.5 + e * 0.5; const X = Math.cos(a) * F.L * 0.9 * s, Z = Math.sin(a) * (F.W + 0.6), Y = 7.6 - e * 3.2; const dir = stage.fwd.set(0, 0, -1).applyQuaternion(c.quaternion), lx = tx + dir.x * 12, ly = ty + dir.y * 12, lz = tz + dir.z * 12; c.position.set(X + (tx - X) * w, Y + (ty - Y) * w, Z + (tz - Z) * w); c.up.set(0, 1, 0); c.lookAt(-s * F.L * 0.5 * (1 - w) + lx * w, 3.2 * (1 - w) + ly * w, lz * w);
}
function getInput() {
  if (!input.on || !game || game.me < 0) return { mx: 0, mz: 0, ay: cam.ay ?? cam.yaw, ap: 0, b: 0 }; const [x, y] = input.move(), c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); return { mx: -y * c - x * s, mz: -y * s + x * c, ay: cam.ay ?? cam.yaw, ap: cam.ap || 0, b: input.bits() };
}

// ---------- Wiederholung ----------
const RF = ['x', 'y', 'z', 'yaw', 'vx', 'vz', 'st', 't', 'dx', 'dz', 'dur', 'kk', 'lob', 'chg', 'chp', 'hold', 'gk', 'abT', 'abK', 'pen', 'ball', 'btn', 'effT', 'em', 'dph', 'vy'], BR = ['x', 'y', 'z', 'r', 'own', 'fire', 'last'];
function record(V) { const R = G.rec, n = performance.now(); if (R.length && n - R[R.length - 1].t < 14) return; const f = R.length > 330 ? R.shift() : { p: [], b: [] }; f.t = n; V.players.forEach((p, i) => { const a = f.p[i] || (f.p[i] = new Float32Array(RF.length)); RF.forEach((k, q) => { a[q] = p[k]; }); }); V.balls.forEach((b, i) => { const a = f.b[i] || (f.b[i] = new Float32Array(BR.length)); BR.forEach((k, q) => { a[q] = b[k]; }); }); R.push(f); }
function replayView(V, dt) {
  const r = G.replay; r.pos += dt * 1000 * r.speed; const R = r.f; while (r.k < R.length - 2 && R[r.k + 1].t < r.pos) r.k++; const a = R[r.k], b = R[Math.min(r.k + 1, R.length - 1)], q = b.t > a.t ? clamp((r.pos - a.t) / (b.t - a.t), 0, 1) : 0, mk = (A, B2, K, base) => { const o = Object.create(base); K.forEach((k, i) => { o[k] = A[i]; }); if (hyp(A[0] - B2[0], A[2] - B2[2]) < 3) for (let i = 0; i < 3; i++) o[K[i]] = A[i] + (B2[i] - A[i]) * q; return o; };
  const v = { ...V, players: V.players.map((p, i) => mk(a.p[i], b.p[i], RF, p)), balls: V.balls.map((p, i) => mk(a.b[i], b.b[i], BR, p)), me: -1, fuse: -1, objs: [] }; const g = v.balls[r.ball] || v.balls[0], F = stage.F, c = stage.cam, sx = Math.sign(r.x) || 1; r.ex += (g.x - r.ex) * Math.min(1, dt * 6); r.ez += (g.z - r.ez) * Math.min(1, dt * 6); r.ey += (g.y - r.ey) * Math.min(1, dt * 6);
  if (r.kind === 0) c.position.set(sx * (F.L + 1.1), F.gh + 0.7, -(Math.sign(r.z0) || 1) * (F.gw + 0.7)); else if (r.kind === 1) c.position.set(r.ex - sx * 3.6, 1.0, r.ez + r.side * 4.0); else c.position.set(r.ex * 0.8, 4.6, r.side * (F.W + 0.9)); c.up.set(0, 1, 0); c.lookAt(r.ex, Math.max(0.8, r.ey * 0.8), r.ez); stage.setFov(r.kind === 0 ? 62 : 44, dt * 4); return v;
}

// ---------- Ereignisse ----------
const ICON = { blitz: 'M34 4 12 36h14l-6 24 28-36H32z', magnet: 'M12 8v26a20 20 0 0 0 40 0V8H40v26a8 8 0 0 1-16 0V8zM12 18h12M40 18h12', eis: 'M32 4v56M8 18l48 28M8 46l48-28M24 8l8 8 8-8M24 56l8-8 8 8', riese: 'M20 60V34l-10 6V26l14-8h16l14 8v14l-10-6v26h-8V44h-8v16zM32 4a7 7 0 1 1-.1 0z', mauer: 'M6 12h52v12H6zM6 28h24v12H6zM34 28h24v12H34zM6 44h52v12H6z', tausch: 'M8 22h34V10l16 17-16 17V32H8zM56 48H30v10L16 48l14-10v8h26z', feuer: 'M32 4c4 14 18 18 18 36a18 18 0 0 1-36 0c0-9 6-12 8-20 4 4 5 8 5 12 6-8 6-18 5-28z', geist: 'M12 58V28a20 20 0 0 1 40 0v30l-7-6-6 6-7-6-7 6-6-6zM24 24v8M40 24v8' };
const icon = id => `<svg viewBox="0 0 64 64"><path d="${ICON[id]}" fill="${id === 'eis' ? 'none' : '#1f1a3d'}" stroke="#1f1a3d" stroke-width="${id === 'eis' ? 6 : 2}" stroke-linejoin="round" ${id === 'geist' || id === 'magnet' ? 'style="stroke:#fbf0d9;stroke-width:3"' : ''}/></svg>`;
function feed(...parts) { const e = h('div', {}, parts.map(p => typeof p === 'string' ? h('span', {}, p) : h('span', { cls: 'c' + p.team }, p.name))), F = $('#feed'); F.append(e); while (F.children.length > 4) F.firstChild.remove(); setTimeout(() => e.remove(), 4600); }
let banT; function banner(t, sub, ms = 1500, c = 'var(--red)') { const b = $('#banner'); b.replaceChildren(h('div', {}, t, sub ? h('small', {}, sub) : null)); b.style.setProperty('--c', c); b.style.fontSize = `clamp(48px,${Math.min(11.5, 70 / Math.max(5, t.length)).toFixed(1)}vw,210px)`; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(banT); banT = setTimeout(() => b.classList.remove('on'), ms); }
function combo(txt, c) { const e = h('div', {}, txt, c > 1 ? h('i', {}, '  ×' + c) : null), C = $('#combo'); C.append(e); while (C.children.length > 3) C.firstChild.remove(); setTimeout(() => e.remove(), 1500); }
function radio(k, o = {}, force) { const n = performance.now(); if (!set.radio || !game || (!force && n < G.radioT)) return; G.radioT = n + 9000; G.idleT = n + 24000; const e = $('#radio'); e.lastElementChild.textContent = fill(pick(RADIO[k]), o); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(G.rT); G.rT = setTimeout(() => e.classList.remove('on'), 5200); }
function sticker(k, team, o = {}) { const n = performance.now(); if (n < G.stickT) return; G.stickT = n + 1700; const [a, b] = pick(STICK[k]), e = h('div', { cls: 'st t' + team }, h('b', {}, a), h('i', {}, fill(b, o))); $('#stick').replaceChildren(e); setTimeout(() => e.remove(), 2100); }
const PRAISE = { 1: 'Per Kopf', 2: 'Fallrückzieher!', 3: 'Volley!' };
function onEvent(e, V) {
  const P = V.players, me = game.me, p = P[e.i], mine = e.i === me, cp = stage.cam.position, dist = q => clamp(1.2 - hyp(q.x - cp.x, q.z - cp.z) / 42, 0.12, 1), pan = q => { const s = stage.project(q.x, 1, q.z); return s.back ? 0 : clamp(s.nx, -1, 1) * 0.6; }, nm = q => q ? q.name : 'jemand', puff = stage.arena.col;
  switch (e.k) {
    case 'kickoff': G.rec.length = 0; G.replay = null; if (V.players[me]) { cam.yaw = P[me].team ? Math.PI : 0; cam.pitch = -0.14; } G.cd = 4; G.first = e.first ? 1 : 0; if (e.first) { showIntro(); radio('start', {}, true); } break;
    case 'go': banner('BOLZEN!', '', 650, 'var(--ora)'); Snd.whistle(1); break;
    case 'kick': { if (!p) break; Snd.kick(e.pw, dist(p), pan(p)); const b = V.balls.reduce((a, q) => hyp(q.x - p.x, q.z - p.z) < hyp(a.x - p.x, a.z - p.z) ? q : a), y = Math.max(0.12, b.y), C = TEAMC[p.team].edge; stage.burst(p.x, 0.06, p.z, 2 + e.pw * 7, { c: puff, v: 1.5 + e.pw * 2.5, up: 1.4, size: 0.2, life: 0.45, g: 2 }); if (e.pw > 0.5) { stage.star(b.x, y, b.z, 1.3 + e.pw * 1.5, e.cl ? '#5affa0' : C, 0.16 + e.pw * 0.08); stage.spark(b.x, y, b.z, 6 + e.pw * 12, { c: [C, '#ffe8b0'], v: 6 + e.pw * 7, up: 5, life: 0.35 }); } if (e.pw > 0.72) stage.wave(p.x, p.z, C, 1.2 + e.pw * 1.6); if (e.cl) { if (mine) { Snd.perfect(); stage.bam('SAUBER!', b.x, y + 1.3, b.z, 1.5, '#1fae5c'); } stage.wave(p.x, p.z, '#5affa0', 3.2); } if (e.fire) { stage.bam('FEUER!', b.x, y + 1.2, b.z, 1.7, '#ff5a1a'); Snd.abil('feuer'); stage.shake += 0.6; } if (e.fake) Snd.squeak(dist(p)); if (mine) { input.rumble(e.pw * 0.8, e.pw, 90); stage.shake += e.pw * 0.45; if (e.pw > 0.55) { stage.punch(e.pw * 0.5 + (e.cl ? 0.35 : 0)); stage.fov -= 4 + e.pw * 5; } if (e.pw > 0.8 && role === 'local') game.hold(e.cl ? 70 : 45); } break; }
    case 'hit': { const v = Math.min(1, e.v / 24), d = dist(e), q = pan(e); if (e.h & HIT.post) { Snd.post(d, q); stage.bam('KLONG!', e.x - Math.sign(e.x) * 0.6, e.y + 0.8, e.z, 1.7, '#ffb52e'); stage.star(e.x, e.y, e.z, 2.6, '#ffe0a0', 0.25); stage.spark(e.x, e.y, e.z, 18, { v: 9 }); stage.shake += 0.5; cheer(0.35); radio('post'); if (e.v > 12) sticker('post', V.balls[0].last >= 0 ? P[V.balls[0].last].team : 0); } else if (e.h & HIT.net) { Snd.net(d, q); stage.netHit(e.x, e.y, e.z, v * 1.5); } else if (e.h & HIT.wall) { Snd.wall(v, d, q); stage.evt.hit = 1; if (v > 0.3) { stage.star(e.x, e.y, e.z, 0.7 + v * 1.3, '#ffe8c0', 0.14); stage.spark(e.x, e.y, e.z, 4 + v * 8, { v: 5, up: 3 }); } } else Snd.bounce(v, d, q); break; }
    case 'trap': if (p) Snd.tap(dist(p), pan(p)); if (mine) input.rumble(0, 0.35, 45); break;
    case 'act': if (!p) break; if (e.st === ST.SLIDE) Snd.slide(dist(p)); else Snd.whoosh(dist(p)); break;
    case 'skill': if (p) { Snd.whoosh(dist(p)); Snd.squeak(dist(p)); stage.burst(p.x, 0.06, p.z, 5, { c: puff, v: 2, up: 1, size: 0.18, life: 0.4, g: 2 }); } break;
    case 'steal': if (!p) break; Snd.steal(dist(p)); stage.star(p.x + p.dx * 0.6, 0.5, p.z + p.dz * 0.6, 1.8, TEAMC[p.team].edge); stage.spark(p.x, 0.4, p.z, 10, { c: [TEAMC[p.team].edge, '#ffe8b0'], v: 7 }); if (mine || e.v === me) { input.rumble(0.5, 0.5, 120); stage.shake += 0.3; sticker(p.st === ST.SLIDE ? 'slide' : 'steal', p.team, { p: nm(p) }); } if (Math.random() < 0.3) radio('steal', { p: nm(p) }); break;
    case 'juke': stage.bam('OLÉ!', P[e.v].x, 2.5, P[e.v].z, 1.5, '#e0407a', 1); Snd.squeak(dist(p)); cheer(0.4); if (mine) { stage.shake += 0.3; stage.punch(0.35); } if (e.v === me) input.rumble(0.4, 0.2, 200); stage.wave(p.x, p.z, TEAMC[p.team].edge, 2.4); sticker('juke', p.team, { p: nm(p), v: nm(P[e.v]) }); radio('juke', { p: nm(p), v: nm(P[e.v]) }); break;
    case 'shield': Snd.hit(0.5 * dist(p)); stage.star(p.x, 1, p.z, 1.6, TEAMC[p.team].edge); if (mine) combo('ABGESCHIRMT', 1); break;
    case 'shove': Snd.hit(dist(p)); stage.star(P[e.v].x, 1.3, P[e.v].z, 2.4, '#ffd0a0', 0.2); stage.spark(P[e.v].x, 1.2, P[e.v].z, 12, { v: 8, dx: p.dx * 4, dz: p.dz * 4 }); if (stage.figs[e.v]) stage.figs[e.v].mat.uniforms.uFlash.value = 0.8; if (mine || e.v === me) { stage.shake += 0.6; stage.punch(0.5); input.rumble(0.7, 0.4, 140); sticker('shove', p.team, { p: nm(p) }); if (role === 'local') game.hold(45); } break;
    case 'down': if (!p) break; Snd.hit(dist(p)); stage.star(p.x, 0.7, p.z, 2.2, '#ffd0a0'); stage.burst(p.x, 0.15, p.z, 12, { c: puff, v: 3.4, up: 2, size: 0.26, life: 0.6, g: 3 }); if (mine) { stage.shake += 1; stage.punch(0.7); input.rumble(1, 0.6, 260); } break;
    case 'foul': feed(p, 'foult', P[e.v] || ''); if (mine || e.v === me) sticker('foul', p.team, { p: nm(p), v: nm(P[e.v]) }); Snd.whistle(1); cheer(0.3); radio('foul', { p: nm(p) }); break;
    case 'yellow': feed(p, 'sieht Gelb'); if (mine) banner('GELB', 'Beim nächsten Foul gehst du auf die Sünderbank', 1900, '#e0a010'); Snd.whistle(1); break;
    case 'red': feed(p, 'muss auf die Sünderbank'); radio('red', { p: nm(p) }, true); if (mine) banner('ROT', '12 Sekunden Sünderbank', 2200); Snd.whistle(2); cheer(0.5); break;
    case 'style': if (mine) { if (e.txt !== 'SAUBER GETROFFEN') combo(e.txt, e.c); Snd.style(e.c); } if (e.txt === 'FALLRÜCKZIEHER') { cheer(0.5); stage.bam('BÄM!', p.x, 3, p.z, 1.9, '#e0407a'); } break;
    case 'save': if (!p) break; Snd.bounce(1, dist(p), pan(p)); cheer(0.45); stage.star(p.x, 1.2 + p.y, p.z, 2.4, '#ffe08a', 0.24); stage.wave(p.x, p.z, '#ffd23a', 2.2); sticker('save', p.team, { p: nm(p) }); radio('save', { p: nm(p) }); if (mine) { input.rumble(0.7, 0.7, 150); stage.punch(0.4); } break;
    case 'call': Snd.call(); G.bub[e.i] = ['HIER!', performance.now() + 1200]; break;
    case 'abil': Snd.abil(e.a); feed(p, ABILITIES.find(a => a.id === e.a).name); stage.wave(p.x, p.z, TEAMC[p.team].edge, 3.6); stage.star(p.x, 1.2, p.z, 4, TEAMC[p.team].edge, 0.3); stage.spark(p.x, 0.8, p.z, 24, { c: [TEAMC[p.team].edge, '#ffd34d'], v: 9, up: 8 }); if (mine) { G.box = 0; stage.shake += 0.5; stage.punch(0.6); input.rumble(0.6, 0.8, 200); } break;
    case 'zap': for (let i = 0; i <= 14; i++) { const k = i / 14; stage.streak(e.x0 + (e.x - e.x0) * k, 0.3 + Math.random() * 1.6, e.z0 + (e.z - e.z0) * k, (e.x - e.x0) * 0.22, 0, (e.z - e.z0) * 0.22, { x: 2, y: 1.5, z: 0.5 }, 0.4, 0.05, 1.4); } stage.star(e.x, 1.2, e.z, 3, TEAMC[e.team].edge); break;
    case 'box': Snd.box(); if (mine) { G.box = e.a + 1; combo(ABILITIES[e.a].name.toUpperCase(), 1); } break;
    case 'chaos': banner(CHAOS[e.e].name, '', 1500, 'var(--sky)'); Snd.box(); break;
    case 'lie': { banner('FALSCHER BALL!', p ? 'Pech, ' + p.name : '', 1300, '#d85fa0'); stage.burst(e.x, e.y, e.z, 50, { c: ['#d85fa0', '#fffaf0', '#7a3b9c'], v: 6, up: 5, size: 0.2, life: 1, flat: 1 }); Snd.squeak(1); Snd.sad(); break; }
    case 'drop': Snd.whoosh(0.7); break; case 'tick': Snd.tick(); break;
    case 'ot': banner('NACHSPIELZEIT', 'Das nächste Tor entscheidet', 2200, 'var(--sky)'); Snd.whistle(2); cheer(0.6); clapAlong(); break;
    case 'boom': { Snd.boom(); stage.shake += 2.6; stage.punch(1.4); stage.star(e.x, 1, e.z, 9, '#ffb050', 0.4); stage.wave(e.x, e.z, '#ff7a2e', 8); stage.spark(e.x, 0.6, e.z, 90, { c: ['#ff5340', '#ff9a3e', '#ffe08a'], v: 17, up: 13, life: 0.9, w: 0.05 }); stage.burst(e.x, 0.5, e.z, 40, { c: ['#3a3048', '#6a5a70'], v: 6, up: 5, size: 0.5, life: 1.2, g: 2 }); banner('BUMM!', 'Punkt für ' + TEAMS[e.team].name, 2000); input.rumble(1, 1, 500); goalFx(e, V, true); break; }
    case 'goal': {
      const T = TEAMC[e.team], w = P[e.who], a = P[e.as], o = P[e.own], good = me < 0 || P[me].team === e.team; let t = pick(['TOR!', 'DRIN!', 'KISTE!']), s = w ? w.name + (e.trick ? ' · ' + PRAISE[e.trick] : '') + (a ? ' · Vorlage ' + a.name : '') + ' · ' + e.sp + ' km/h' : TEAMS[e.team].name; if (o) { t = 'EIGENTOR!'; s = o.name + ' möchte darüber nicht sprechen'; } const [x, y] = e.score; if (Math.max(x, y) === 7 && Math.min(x, y) === 1) { t = '7:1'; s = 'Wir haben das schon mal gesehen.'; } banner(t, s, 2000, T.edge); if (w) feed(w, 'trifft', a ? 'nach Pass von' : '', a || ''); else if (o) feed(o, 'trifft ins eigene Tor'); radio(o ? 'own' : 'goal', { w: nm(w), o: nm(o), t: TEAMS[e.team].name }, true);
      if (good && !o) Snd.goal(); else { Snd.sad(); cheer(0.7); } duck(0.3, 1.6); stage.confetti(e.x * 0.98, e.z, e.team); stage.star(e.x, e.y, e.z, 6, T.edge, 0.4); stage.spark(e.x - Math.sign(e.x) * 0.5, e.y, e.z, 40, { c: [T.edge, '#ffe8b0'], v: 12, up: 8, dx: -Math.sign(e.x) * 5, life: 0.7 }); stage.shake += 1.4; stage.punch(1); stage.evt.goal = 1; stage.evt.team = e.team; splash(T.edge); for (let k = 0; k < 5; k++) setTimeout(() => { if (game) { stage.firework(Math.sign(e.x) * (stage.F.L + 2 + Math.random() * 6), 8 + Math.random() * 5, (Math.random() - 0.5) * stage.F.W * 1.6, pick([T.edge, '#ffc93c', '#37cfc0', '#ff8fc0'])); Snd.pop(); } }, 150 + k * 260); input.rumble(0.9, 0.9, good ? 420 : 160); if (e.full) goalFx(e, V); if (role === 'local' && e.full) game.hold(90); break;
    }
    case 'end': Snd.whistle(3); cheer(1); clapAlong(); break;
  }
}
function splash(c) { const e = $('#splash'); e.style.setProperty('--c', c); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function goalFx(e, V, boom) { G.goal = { t: performance.now(), x: e.x, ball: boom ? 0 : V.balls.reduce((a, b, i) => hyp(b.x - e.x, b.z - e.z) < hyp(V.balls[a].x - e.x, V.balls[a].z - e.z) ? i : a, 0) }; }
function showIntro() { const a = ARENAS[game.cfg.arena], T = t => h('div', { cls: 'crew t' + t }, game.roster.filter(r => r.team === t).map(r => h('div', {}, h('img', { src: stage.portrait(r.head, r.skin, 220, 220, t), alt: '' }), h('b', {}, r.name)))), e = $('#intro'); e.style.setProperty('--c', a.col); e.replaceChildren(h('div', { cls: 'pl' }, h('p', { cls: 'when' }, h('b', {}, a.when), ' ' + a.where), h('h1', {}, a.name), h('p', { cls: 'tape' }, h('b', {}, a.tag), a.tagt)), T(0), T(1)); e.hidden = false; e.classList.remove('out'); G.intro = 1; }

// ---------- Anzeige ----------
let tagEls = []; function hudReset() { const T = $('#tags'); T.replaceChildren(); if (!game) return; tagEls = game.roster.map((r, i) => { const u = h('u'), n = h('span', {}, r.name), e = h('div', { cls: 'c' + r.team }, n, u); e.u = u; if (i === game.me) { n.hidden = true; e.style.background = 'none'; e.style.borderColor = 'transparent'; } T.append(e); return e; }); }
const last = {}; function txt(sel, v) { if (last[sel] !== v) { last[sel] = v; $(sel).textContent = v; } } function css(sel, k, v) { const q = sel + k; if (last[q] !== v) { last[q] = v; const e = $(sel).style; if (k.startsWith('--')) e.setProperty(k, v); else e[k] = v; } } function cls(sel, c, on) { const q = sel + '.' + c; if (last[q] !== on) { last[q] = on; $(sel).classList.toggle(c, on); } }
let mapT = 0, fpsN = 0, fpsT = 0, fpsV = 0; const INTRO = 2.6;
function hud(V, dt, cine) {
  const me = V.players[game.me], now = performance.now(), cpt = V.pt - (G.first ? INTRO : 0); cls('#hud', 'cine', cine || (G.first && V.phase === PH.COUNT && cpt < -0.2)); css('#rep', 'display', G.replay ? 'block' : 'none');
  if (G.intro && (cpt > -0.35 || V.phase !== PH.COUNT)) { G.intro = 0; const e = $('#intro'); e.classList.add('out'); setTimeout(() => { e.hidden = true; }, 450); }
  for (const t of [0, 1]) { const v = String(V.score[t]); if (last['s' + t] !== v) { const f = last['s' + t] !== undefined; last['s' + t] = v; const e = $('#board .t' + t); e.textContent = v; if (f) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } } }
  const s = Math.ceil(V.time), t = V.ot ? '+' + Math.floor(V.time / 60) + ':' + String(Math.floor(V.time) % 60).padStart(2, '0') : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); txt('#clock', t); cls('#clock', 'hot', !V.ot && V.time <= 10.5); txt('#sub', V.paused ? 'PAUSE' : V.ot ? 'Nächstes Tor gewinnt' : MODES[game.cfg.mode].name);
  const ev = V.ev >= 0 && V.phase === PH.PLAY; css('#event', 'display', ev ? 'block' : 'none'); if (ev) txt('#event', CHAOS[V.ev].name + '  ' + V.evT.toFixed(0));
  if (V.phase === PH.COUNT && !V.paused) { const c = 3 - Math.floor(cpt); if (c !== G.cd && c > 0 && c < 4) { G.cd = c; banner(String(c), '', 800, 'var(--ora)'); Snd.beep(false); } }
  if (V.phase === PH.PLAY) { if (!V.ot && V.time < 60 && V.time > 58 && !G.late && game.cfg.minutes > 1) { G.late = 1; radio('late', {}, true); sticker('late', V.score[0] >= V.score[1] ? 0 : 1); clapAlong(); } if (now > G.idleT) radio('idle'); }
  if (me) {
    const has = me.ball >= 0, ch = has ? Math.max(me.chg, me.chp) : 0, z = has && me.chg >= PERF[0] && me.chg <= PERF[1]; css('#cross .fg', 'strokeDashoffset', String(Math.round(138.2 * (1 - ch)))); cls('#cross', 'ch', ch > 0.02); cls('#cross', 'sh', has && me.chg > 0.02); cls('#cross', 'full', ch >= 0.94); cls('#cross', 'zone', z); css('#stam i', 'transform', 'scaleX(' + me.sta.toFixed(2) + ')'); cls('#stam', 'low', !!me.tired || me.sta < 0.2); cls('#stam em', 'on', me.eff >= 1);
    const mo = MODES[game.cfg.mode], ab = mo.chaos ? G.box - 1 : me.abil; css('#abil', 'display', mo.abil && ab >= 0 ? 'flex' : 'none'); if (mo.abil && ab >= 0) { const A = ABILITIES[ab], k = mo.chaos ? 1 : 1 - me.cd / A.cd; if (last.ab !== ab) { last.ab = ab; $('#abil .ic').innerHTML = icon(A.id); txt('#abil span', A.name); } css('#abil', '--k', k.toFixed(2)); cls('#abil', 'rdy', k >= 1); txt('#abil kbd', input.src === 'pad' ? PADNAMES[input.type][10] : keyName(input.bind('abil'))); }
  }
  css('#click', 'display', !cine && !G.intro && input.on && input.src !== 'pad' && !document.pointerLockElement && game.me >= 0 ? 'block' : 'none'); if (cine) return;
  V.players.forEach((p, i) => { const e = tagEls[i]; if (!e) return; const bub = G.bub[i] && G.bub[i][1] > now ? G.bub[i][0] : p.em === 2 ? 'EY!' : ''; const q = stage.project(p.x, p.y + (p.abT > 0 && p.abK === 3 ? 4.3 : 2.75 * CAST[p.head].h), p.z), far = me ? hyp(p.x - me.x, p.z - me.z) : 0, ghost = p.abT > 0 && p.abK === 7 && me && p.team !== me.team; const on = q.on && !ghost && (i !== game.me || bub) && !(cam.fp && i === game.me); if (e.on !== on) { e.on = on; e.style.display = on ? 'block' : 'none'; } if (!on) return; const k = clamp(1.05 - far * 0.014, 0.62, 1); e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`; const own = p.ball >= 0; if (e.w !== own) { e.w = own; e.classList.toggle('own', own); } if (e.b !== bub) { e.b = bub; e.u.textContent = bub; e.u.style.display = bub ? 'block' : 'none'; } });
  const b = V.balls[0]; let sh = false; if (me && b && b.y > -1 && me.ball < 0 && V.balls.length === 1) { const q = stage.project(b.x, b.y, b.z); if (!q.on) { sh = true; let x = q.nx, y = q.ny; if (q.back) { x = -x; y = -y; } const m = Math.max(Math.abs(x), Math.abs(y)) || 1; x = x / m * 0.86; y = y / m * 0.8; css('#ballarrow', 'transform', `translate(${((x * 0.5 + 0.5) * innerWidth).toFixed(0)}px,${((0.5 - y * 0.5) * innerHeight).toFixed(0)}px) rotate(${Math.atan2(-y * innerHeight, x * innerWidth).toFixed(2)}rad)`); } } css('#ballarrow', 'display', sh ? 'block' : 'none');
  if (now > mapT) { mapT = now + 50; minimap(V); }
  if (set.tips && me && now - G.start > 7000 && now - G.start < 110000 && V.phase === PH.PLAY) { if (now > G.tipT) { G.tipT = now + 8500; const p = input.src === 'pad', T = PADNAMES[input.type], K = (a, n) => p ? T[n] : keyName(input.bind(a)), L = [[K('shoot', 7), 'halten, im grünen Bereich loslassen'], [K('pass', 2), 'passen, zusammen mit ' + K('mod', 5) + ' hoch'], [K('dive', 3), 'mit Ball: Trick. Ohne Ball: Hechtsprung'], [K('tackle', 1), 'Ball klauen, im Sprint grätschen'], [K('sprint', 4), 'zweimal schnell drücken: Vollgas'], [K('push', 0), 'Ball vorlegen und hinterherrennen'], [K('shoot', 7), 'früh drücken, wenn der Ball hoch kommt: Volley'], [K('stance', 6), 'halten: Ball abschirmen'], [K('viewm', 13), 'Egoperspektive an und aus']]; const q = L[G.tip++ % L.length]; $('#tip').replaceChildren(h('kbd', {}, q[0]), ' ' + q[1]); } css('#tip', 'display', 'block'); } else css('#tip', 'display', 'none');
}
const mctx = $('#map').getContext('2d');
function minimap(V) { const c = mctx, F = stage.F, k = Math.min(214 / (2 * F.L), 144 / (2 * F.W)), X = x => 110 + x * k, Y = z => 75 + z * k; c.clearRect(0, 0, 220, 150); c.fillStyle = 'rgba(10,8,20,.72)'; c.beginPath(); c.roundRect(X(-F.L), Y(-F.W), 2 * F.L * k, 2 * F.W * k, F.R * k); c.fill(); c.strokeStyle = 'rgba(255,240,214,.35)'; c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.moveTo(X(0), Y(-F.W)); c.lineTo(X(0), Y(F.W)); c.stroke(); for (const s of [-1, 1]) { c.fillStyle = TEAMC[s < 0 ? 0 : 1].edge; c.fillRect(X(s * F.L) - 2, Y(-F.gw), 4, 2 * F.gw * k); }
  const me = V.players[game.me]; V.players.forEach((p, i) => { if (p.pen > 0 || (p.abT > 0 && p.abK === 7 && me && me.team !== p.team)) return; c.fillStyle = TEAMC[p.team].edge; const x = X(p.x), y = Y(p.z), r = i === game.me ? 6 : 4.6; c.beginPath(); if (p.team) { c.moveTo(x, y - r * 1.2); c.lineTo(x + r * 1.2, y); c.lineTo(x, y + r * 1.2); c.lineTo(x - r * 1.2, y); c.closePath(); } else c.arc(x, y, r, 0, 7); c.fill(); if (i === game.me) { c.strokeStyle = '#fff6e2'; c.lineWidth = 2.5; c.stroke(); } }); c.fillStyle = '#fff6e2'; for (const b of V.balls) if (b.y > -1) { c.beginPath(); c.arc(X(b.x), Y(b.z), 3.6, 0, 7); c.fill(); } }

function statRows(sorted) { return [h('tr', {}, ['Spieler', 'Tore', 'Vorl.', 'Pässe', 'Geklaut', 'Paraden', 'Fouls', 'Stil'].map((t, i) => h('th', { cls: i ? 'n' : '' }, t))), sorted.map(p => h('tr', { cls: 't' + p.team }, h('td', {}, p.name + (p.kb ? ' (Tor)' : p.bot ? ' (Bot)' : '')), ['goals', 'assists', 'passes', 'steals', 'saves', 'fouls', 'style'].map(k => h('td', { cls: 'n' }, String(p.s[k])))))]; }
const rank = p => p.s.goals * 10 + p.s.assists * 6 + p.s.saves * 3 + p.s.steals * 1.5 + p.s.passes * 0.7 + p.s.style * 0.6 - p.s.fouls * 2;
let statT = 0; function pushStats() { if (game && game.sim && net && performance.now() > statT) { statT = performance.now() + 1500; net.all({ t: 'ev', e: [{ k: 'stats', s: game.sim.players.map(p => p.s) }] }); } } // Der Host zählt für alle
const statPlayers = V => V.players.map((p, i) => ({ name: p.name, team: p.team, bot: p.bot, kb: p.kb, head: p.head, skin: p.skin, me: i === game.me, s: game.sim ? p.s : (G.stats && G.stats[i]) || p.s })).sort((a, b) => rank(b) - rank(a));
let boardEl = null; function scoreboard(V, on) { on = !!on; if (on === !!boardEl) return; if (!on) { boardEl.remove(); boardEl = null; return; } boardEl = h('div', { style: 'position:fixed;inset:0;display:grid;place-items:center;pointer-events:none' }, h('div', { cls: 'panel wide' }, h('table', {}, statRows(statPlayers(V))))); document.body.append(boardEl); }
function showEnd(V) {
  G.endShown = true; if (menu) closeMenu(); clearUi(); music('menu'); const L = statPlayers(V), [a, b] = V.score, me = V.players[game.me], win = a > b ? 0 : 1, m = L[0], mine = L.find(p => p.me), res = !me ? 0 : a === b ? 0 : me.team === win ? 1 : -1; const pay = mine && !mine.bot ? earn(mine.s, res, (performance.now() - G.start) / 60000) : null; if (pay) setTimeout(() => Snd.coin(), 900);
  open('end', h('div', { cls: 'fin t' + (a === b ? 'x' : win) }, h('div', { cls: 'top' }, h('h1', {}, a === b ? 'Unentschieden' : me ? (res > 0 ? 'Gewonnen' : 'Verloren') : TEAMS[win].name), h('div', { cls: 'res' }, h('span', { cls: 'a' }, String(a)), h('i', {}, ':'), h('span', { cls: 'b' }, String(b)))), h('div', { cls: 'cols3' }, h('div', { cls: 'best' }, h('img', { src: stage.portrait(m.head, m.skin, 300, 380, m.team, { full: 1, pose: 'win', yaw: -0.25 }), alt: '' }), h('small', {}, 'Bester am Platz'), h('b', {}, m.name)), h('div', { cls: 'scroll', style: 'max-height:50vh' }, h('table', {}, statRows(L))), pay ? h('div', { cls: 'pay' }, h('h3', {}, 'Verdient'), pay.L.map(([t, v]) => h('p', {}, t, h('b', {}, '+' + v))), h('p', { cls: 'sum' }, 'Münzen', h('b', {}, String(prog.coins)))) : null),
    h('div', { cls: 'row' }, role === 'client' ? [h('span', { cls: 'hint' }, 'Der Host entscheidet, wie es weitergeht'), btn('Raum verlassen', leave)] : [btn('Revanche', startMatch, 'main', { 'data-first': true }), lobby.humans.length > 1 ? btn('Teams mischen und weiter', () => { shuffleTeams(); startMatch(); }) : null, btn('Zur Lobby', toLobby, '', { 'data-back': true }), btn('Raus', leave)])));
}

// ---------- Hauptschleife ----------
let lastF = performance.now(), lastPump = 0, stepQ = 0;
function drain(V) { for (const e of game.events.splice(0)) { if (e.k === 'stats') { G.stats = e.s; continue; } onEvent(e, V); } }
function frame() {
  requestAnimationFrame(frame); const now = performance.now(), ms = now - lastF, lim = game && !stack.length ? set.cap : 30; if (lim && ms < 1000 / lim - 3) return; const dt = Math.min(0.1, ms / 1000); lastF = now; lastPump = now; if (lim !== 30) stage.adapt(ms); input.poll(); handleInputEvents(); fpsN++; if (now - fpsT > 500) { fpsV = Math.round(fpsN * 1000 / (now - fpsT)); fpsN = 0; fpsT = now; if (game) txt('#net', (set.fps ? fpsV + ' FPS' : '') + (role === 'client' && net && (set.fps || net.rtt > 140) ? '  Ping ' + net.rtt + ' ms' : '')); }
  Figure.head = 1; for (const f of stage.figs) f.C.head = set.big ? 1.6 : 1;
  if (game) {
    if (game.me >= 0 && game.view.players.length) camInput(dt, game.view); game.advance(getInput); const V = game.buildView(dt); if (!V || !V.players.length) return; drain(V); if (!game) return; if (V.phase === PH.PLAY || (V.phase === PH.GOAL && !G.replay)) record(V);
    if (V.phase === PH.GOAL && G.goal && game.cfg.replay && !G.replay && V.pt > 2.1) { const g = G.goal, f = G.rec.filter(q => q.t > g.t - 2900 && q.t < g.t + 650); G.goal = null; if (f.length > 8 && f.every(q => q.p.length === V.players.length)) G.replay = { f: f.map(q => ({ t: q.t, p: q.p.map(a => a.slice()), b: q.b.map(a => a.slice()) })), k: 0, pos: f[0].t, speed: (f[f.length - 1].t - f[0].t) / 4100, x: g.x, ball: g.ball, kind: Math.floor(Math.random() * 3), side: Math.random() < 0.5 ? 1 : -1, ex: f[0].b[g.ball][0], ey: 1, ez: f[0].b[g.ball][2], z0: f[0].b[g.ball][2] }; }
    if (V.phase !== PH.GOAL && G.replay) G.replay = null; cam.rush = 0; cam.menu = false;
    let W = V; cam.cine = false; const intro = G.first && V.phase === PH.COUNT && V.pt < INTRO + 0.4; if (G.replay) { cam.cine = true; W = replayView(V, dt); cam.fp = false; } else if (V.phase === PH.END) { cam.cine = true; cam.fp = false; orbit(V, dt); if (!G.endShown && V.pt > 1.6) showEnd(V); } else if (intro) { introCam(V, V.pt / (INTRO + 0.4), dt); cam.cine = V.pt < INTRO - 0.4; } else placeCam(V, dt);
    // Schritte der Spieler in der Nähe
    stepQ += dt; if (stepQ > 0.05) { stepQ = 0; const c = stage.cam.position; V.players.forEach((p, i) => { const f = stage.figs[i]; if (!f || p.st !== 0) return; const sp = hyp(p.vx, p.vz), q = Math.floor(f.ph * 2); if (f.lastQ !== q) { f.lastQ = q; const d = hyp(p.x - c.x, p.z - c.z); if (sp > 3 && d < 16) { Snd.step((1.1 - d / 16) * Math.min(1, sp / 8), 1 + (CAST[p.head].h < 1 ? 0.15 : 0)); if (p.ball >= 0 && q === 0) Snd.tap(0.8 * (1 - d / 18)); if (hyp(f.acc[0], f.acc[1]) > 26 && Math.random() < 0.3) Snd.squeak(1 - d / 18); } } }); }
    W.me = G.replay ? -1 : game.me; stage.draw(W, cam, dt); hud(V, dt, cam.cine); scoreboard(V, (input.held('score') || input.padScore) && !stack.length && !cam.cine); pushStats(); V.me = game.me;
  } else if (lineup) {
    const c = stage.cam, K = lineup.kind, asp = c.aspect, w = Math.sin(now * 0.00025), F = stage.F; lineup.t += dt; for (const p of lineup) { p.t += dt; } cam.cine = true; cam.fp = false; cam.rush = 0; cam.menu = true; const wide = Math.max(1, 1.7 / asp); c.up.set(0, 1, 0);
    if (K === 'locker' && lineup.t > 1.7 && /point|win/.test(lineup[0].pose)) lineup[0].pose = 'hips'; let balls = [];
    if (K === 'title') { const p = lineup[0]; p.x = -F.L * 0.24; p.z = -1.2; const bx = p.x + Math.cos(p.yaw) * 0.52, bz = p.z + Math.sin(p.yaw) * 0.52; balls = [{ x: bx + 0.02, y: 0.24, z: bz, r: 0.24, own: -1, last: -1, fire: 0 }]; c.position.set(p.x - 5.6 * wide, 1.62, p.z + 1.2 + w * 0.25); c.lookAt(p.x + 3, 1.75 - w * 0.03, p.z - 2.15 / wide + w * 0.1); stage.setFov(43, 1); }
    else if (K === 'locker') { c.position.set(w * 0.25, 1.5, 7.6 * wide); c.lookAt(0, 1.32, 0); stage.setFov(30, 1); } else { c.position.set(w * 0.4, 1.7, 11.4 * wide); c.lookAt(0, 1.92, 0); stage.setFov(38, 1); }
    stage.draw({ players: lineup, balls, objs: [], me: -1, ev: -1, fuse: -1, score: [0, 0] }, cam, dt); bubble();
  }
}
// Läuft auch weiter, wenn der Host den Tab wechselt: ein Worker-Takt wird nicht gedrosselt.
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),25)'], { type: 'text/javascript' }))); w.onmessage = () => { if (game && performance.now() - lastPump > (document.hidden ? 40 : 220)) { game.advance(document.hidden ? () => ({ mx: 0, mz: 0, ay: cam.ay || 0, ap: 0, b: 0 }) : getInput); if (game.events.length > 400) game.events.splice(0, 200); pushStats(); } }; } catch { /* dann eben ohne */ }

(async () => { // Laden: Schriften, Figuren, Publikum
  const bar = $('#boot i'), say = $('#boot p'); if (!window.RTCPeerConnection) toast('Dieser Browser kann nur gegen Bots spielen.');
  try { stage.setQuality(set.q); const fonts = Promise.all([document.fonts.load('900 40px Druck'), document.fonts.load('40px Tag')]).catch(() => {}); await loadAll([prof.head, ...IDS.filter(q => q !== prof.head)], (k, id) => { bar.style.transform = 'scaleX(' + k * 0.85 + ')'; say.textContent = CAST[id].name + ' ist da'; }); await fonts; stage.bakeCrowd(); bar.style.transform = 'scaleX(1)'; showTitle(); requestAnimationFrame(frame); setTimeout(() => { const b = $('#boot'); b.classList.add('out'); setTimeout(() => b.remove(), 500); }, 60); }
  catch (e) { console.error(e); say.textContent = 'Das Laden hat nicht geklappt. Seite neu laden, am besten in Chrome oder Edge.'; }
})();
