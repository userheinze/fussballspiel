// Gemeinsame Konstanten: Spielfelder, Modi, Fähigkeiten, Köpfe, Tasten.
import { CAST, IDS } from './cast.js';
export const VERSION = '2.5.0';
export const TICK = 1 / 60;

// Halbe Länge L (x), halbe Breite W (z), halbe Torbreite gw, Torhöhe gh, Strafraumtiefe box, Eckradius R
export const SIZES = {
  kaefig: { name: 'Käfig', hint: '1 gegen 1 bis 2 gegen 2', L: 15, W: 9.5, gw: 2.5, gh: 2.6, box: 4.4, R: 3 },
  klein: { name: 'Klein', hint: '2 gegen 2 bis 3 gegen 3', L: 20, W: 12.5, gw: 2.9, gh: 2.8, box: 5.2, R: 4 },
  mittel: { name: 'Mittel', hint: '3 gegen 3 bis 4 gegen 4', L: 26, W: 16, gw: 3.4, gh: 3, box: 6.2, R: 5 },
  gross: { name: 'Groß', hint: '5 gegen 5', L: 33, W: 20, gw: 3.9, gh: 3.2, box: 7.5, R: 6 },
};
export function autoSize(n) { return n <= 4 ? 'kaefig' : n <= 6 ? 'klein' : n <= 8 ? 'mittel' : 'gross'; }

export const CEIL = 9;
export const FIG = 1.26; // Größe der Figuren

export const ARENAS = {
  dach: { name: 'Dachkante', when: '20:47', where: 'Plattenbau, elfter Stock', col: '#ff7a3a', text: 'Elf Etagen über der Haltestelle. Wer den Ball verliert, läuft Treppe. Der Aufzug ist seit 2009 „gleich fertig“.', tag: 'ABENDROT', tagt: 'Tiefe Sonne, lange Schatten, kurze Nerven.' },
  bar: { name: 'Hinterhof', when: '01:10', where: 'Hof zwischen Späti und Brandwand', col: '#ff3a68', text: 'Ballspielen verboten steht auf dem Schild. Das Schild ist der linke Pfosten vom letzten Jahr.', tag: 'NACHTSCHICHT', tagt: 'Die Nachbarn schlafen nicht. Sie feuern an.' },
  bad: { name: 'Freibad', when: '16:20', where: 'Becken Süd, ohne Wasser', col: '#2fc4c0', text: 'Das Wasser ist weg, die Pommes sind geblieben. Vom Beckenrand schießen ist verboten und sehr beliebt.', tag: 'TROCKENSCHWIMMEN', tagt: 'Fliesen sind schnell. Schürfwunden auch.' },
  markt: { name: 'Nachtmarkt', when: '23:40', where: 'Unter der Hochbahn', col: '#ff5a2e', text: 'Zwischen Nudeldampf und Neonlicht wird gespielt, bis der letzte Zug fährt. Wer verliert, bestellt scharf.', tag: 'EXTRA SCHARF', tagt: 'Hundert Laternen, null Ruhe, Suppe am Seitenrand.' },
  hafen: { name: 'Containerhafen', when: '06:15', where: 'Kai 7, vor der ersten Schicht', col: '#ff8f6a', text: 'Der Kran läuft schon, das Schiff wartet noch. Der Ball, der ins Wasser fliegt, gehört den Möwen.', tag: 'FRÜHSCHICHT', tagt: 'Morgendunst, Stahl und sehr wache Möwen.' },
  winter: { name: 'Winterplatz', when: '17:05', where: 'Marktplatz im Dezember', col: '#7fc4ff', text: 'Der Schnee ist geräumt, ungefähr. In den Buden wird gewettet, und die Pyramide dreht sich auch bei Fouls weiter.', tag: 'DICKE SOCKEN', tagt: 'Schneefall, Lichterglanz und kalte Zehen.' },
};

export const MODES = {
  klassik: { name: 'Klassik', text: 'Reiner Straßenfußball. Kein Abseits, kein Aus, Banden zählen mit.', balls: 1 },
  super: { name: 'Superkräfte', text: 'Jeder wählt eine Kraft. Tricks laden sie schneller auf.', balls: 1, abil: true },
  chaos: { name: 'Chaos', text: 'Kisten mit Zufallskräften und alle paar Sekunden neue Regeln.', balls: 1, abil: true, chaos: true },
  bombe: { name: 'Bombenball', text: 'Der Ball tickt. Wenn er hochgeht, kassiert die Hälfte, in der er liegt.', balls: 1 },
  luege: { name: 'Falscher Ball', text: 'Drei Bälle, nur einer zählt. Die falschen quietschen bei harten Schüssen.', balls: 3 },
  mehrball: { name: 'Doppelball', text: 'Zwei Bälle gleichzeitig, ohne Pause nach Toren.', balls: 2 },
};

export const ABILITIES = [
  { id: 'blitz', name: 'Blitz', cd: 12, text: 'Schießt dich acht Meter nach vorn, samt Ball.' },
  { id: 'magnet', name: 'Magnet', cd: 16, text: 'Zieht freie Bälle drei Sekunden lang zu dir.' },
  { id: 'eis', name: 'Glatteis', cd: 16, text: 'Legt eine Eisfläche. Gegner rutschen aus.' },
  { id: 'riese', name: 'Riese', cd: 22, text: 'Fünf Sekunden groß, stark und kaum zu stoppen.' },
  { id: 'mauer', name: 'Mauer', cd: 17, text: 'Zieht eine Wand hoch, die Bälle und Gegner blockt.' },
  { id: 'tausch', name: 'Tausch', cd: 15, text: 'Tauscht den Platz mit dem Spieler, den du anschaust.' },
  { id: 'feuer', name: 'Feuerschuss', cd: 18, text: 'Dein nächster Schuss brennt und wirft Torhüter um.' },
  { id: 'geist', name: 'Geist', cd: 18, text: 'Vier Sekunden fast unsichtbar und nicht zu tackeln.' },
];

export const CHAOS = [
  { id: 'mond', name: 'MONDGRAVITATION' },
  { id: 'riesenball', name: 'RIESENBALL' },
  { id: 'turbo', name: 'TURBO' },
  { id: 'glatt', name: 'ALLES GLATT' },
  { id: 'doppelt', name: 'HAPPY HOUR: TORE ZÄHLEN DOPPELT' },
];

export const HEADS = IDS.map(id => ({ id, name: CAST[id].name }));

export const TEAMS = [
  { name: 'Rote Grütze', short: 'ROT', color: '#ee5a2c', dark: '#a5321f' },
  { name: 'Blaumacher', short: 'BLAU', color: '#2c74d8', dark: '#1d3f8c' },
];

export const BOTNAMES = ['Dieter', 'Uschi', 'Knut', 'Gerda', 'Horst', 'Moni', 'Detlef', 'Renate', 'Bernd', 'Heidi'];

export const B = {
  SHOOT: 1, PASS: 2, MOD: 4, SPRINT: 8, STANCE: 16, PUSH: 32, TACKLE: 64, DIVE: 128,
  ABIL: 256, CALL: 512, EFFORT: 1024, ASSIST: 2048, EM1: 4096, EM2: 8192, EM3: 16384, EM4: 32768,
  LOB: 1 << 16, THRU: 1 << 17, FIN: 1 << 18, SLIDE: 1 << 19, STICK: 1 << 20, RUSH: 1 << 21, // STICK: Zielen mit dem linken Stick
};

export const EMOTES = ['Tanzen', 'Meckern', 'Muskeln', 'Heulen'];

export const ST = { RUN: 0, KICK: 1, TACKLE: 2, SLIDE: 3, DIVE: 4, SKILL: 5, STUN: 6, DOWN: 7, DASH: 8, SHOVE: 9 };
export const PH = { COUNT: 0, PLAY: 1, GOAL: 2, END: 3 };

export const DEFAULTS = {
  mode: 'klassik', size: 'auto', arena: 'dach', minutes: 4, limit: 0, keepers: true, cards: true,
  balance: true, ups: true, replay: true, level: 1, n0: 2, n1: 2,
};
