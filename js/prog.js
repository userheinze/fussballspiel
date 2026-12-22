// Fortschritt: Münzen, gekaufte Looks und Verbesserungen. Liegt im Speicher dieses Browsers.
import { CAST, IDS, STATS } from './cast.js';
import { SKINS, passt } from './shop.js';
const KEY = 'bw.prog', fresh = () => ({ coins: 100, looks: {}, on: {}, up: {}, games: 0, wins: 0, goals: 0, v: 1 });
export let P = fresh(); try { P = { ...P, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* neu anfangen */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { /* privater Modus: zählt nur bis zum Neuladen */ } };
export const MAXUP = 5, STEP = 2;
export const owns = (id, s) => s === 'std' || !!(P.looks[id] && P.looks[id].includes(s));
export const worn = id => (P.on[id] && owns(id, P.on[id]) ? P.on[id] : 'std');
export const level = (id, k) => (P.up[id] && P.up[id][k]) || 0;
export const upOf = id => { const o = {}; for (const [k] of STATS) { const l = level(id, k); if (l) o[k] = l * STEP; } return o; };
export const price = l => [80, 140, 220, 320, 450][l] || 0;
export function buyLook(id, s) { const c = SKINS[s].cost; if (!passt(id, s) || owns(id, s) || P.coins < c) return false; P.coins -= c; (P.looks[id] = P.looks[id] || []).push(s); P.on[id] = s; save(); return true; }
export function wear(id, s) { if (owns(id, s)) { P.on[id] = s; save(); } }
export function buyUp(id, k) { const l = level(id, k), c = price(l); if (l >= MAXUP || P.coins < c) return false; P.coins -= c; (P.up[id] = P.up[id] || {})[k] = l + 1; save(); return true; }
export function learn(id) { const L = P.school = P.school || []; if (L.includes(id)) return false; L.push(id); P.coins += 5; save(); return true; } // Trickschule
export const hatEi = id => !!(P.eggs && P.eggs.includes(id));
export function findEgg(id) { if (hatEi(id)) return false; (P.eggs = P.eggs || []).push(id); P.coins += 100; save(); return true; } // geheime Figur gefunden
// Verdienst nach dem Abpfiff. Kurze Partien geben anteilig weniger.
export function earn(s, res, minutes) {
  const k = Math.min(1, minutes / 3), L = [['Mitgespielt', 20], [res > 0 ? 'Sieg' : res === 0 ? 'Unentschieden' : 'Niederlage', res > 0 ? 60 : res === 0 ? 30 : 10], [s.goals + ' ' + (s.goals === 1 ? 'Tor' : 'Tore'), Math.min(12, s.goals) * 12], [s.assists + ' ' + (s.assists === 1 ? 'Vorlage' : 'Vorlagen'), Math.min(12, s.assists) * 9], [s.saves + ' ' + (s.saves === 1 ? 'Parade' : 'Paraden'), Math.min(15, s.saves) * 6], [s.steals + ' Ballgewinne', Math.min(15, s.steals) * 3], ['Stil', Math.min(40, s.style)]].map(([t, v]) => [t, Math.round(v * k)]).filter(e => e[1] > 0);
  const sum = L.reduce((a, e) => a + e[1], 0); P.coins += sum; P.games++; if (res > 0) P.wins++; P.goals += s.goals; save(); return { L, sum };
}
// Angaben von Mitspielern prüfen, bevor sie zählen
export const cleanUp = (id, u) => { const o = {}; if (u && typeof u === 'object') for (const [k] of STATS) { const v = Math.max(0, Math.min(MAXUP * STEP, u[k] | 0)); if (v) o[k] = v; } return o; };
export const cleanSkin = (s, id) => (typeof s === 'string' && SKINS[s] && (!id || passt(id, s)) ? s : 'std');
void CAST; void IDS;
