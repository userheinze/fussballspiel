// Looks. Jeder Look färbt Trikot, Hose und Schuhe in zwei Tönen um; fx gibt Glanz.
export const SKINS = {
  std: { name: 'Original', cost: 0 },
  neon: { name: 'Neonnacht', cost: 250, r: [['#12122e', '#39ffc8'], ['#1a0f34', '#ff3fb4'], ['#12122e', '#f8ff5a']] },
  mono: { name: 'Schwarzweiß', cost: 250, r: [['#0c0c12', '#f4f1ea'], ['#0c0c12', '#8f8f9c'], ['#0c0c12', '#ffffff']] },
  sunset: { name: 'Abendrot', cost: 400, r: [['#4a1244', '#ffb04a'], ['#2a0f3e', '#ff5f6a'], ['#4a1244', '#ffe0a0']] },
  jade: { name: 'Jade', cost: 400, r: [['#06302e', '#8ff0c4'], ['#0a1f2e', '#38b89a'], ['#06302e', '#fff2c8']] },
  chrom: { name: 'Chrom', cost: 900, r: [['#1c2230', '#e8f2ff'], ['#141824', '#9fb4cc'], ['#1c2230', '#ffffff']], fx: 0.7 },
  gold: { name: 'Vergoldet', cost: 1500, r: [['#4a2606', '#ffd75a'], ['#2e1604', '#f0a828'], ['#4a2606', '#fff0a8']], fx: 1 },
  // Besondere Skins der geheimen Vier. art: bewegter Stoff, teile: Aufsätze, spur: was beim Rennen hinterherfliegt, plus: kleiner Bonus auf einen Wert
  goldjunge: { fuer: 'tottimax', name: 'Goldjunge', cost: 700, art: 6, voll: 1, teile: ['krone', ['umhang', '#a8122c', '#ffd24a']], spur: 'gold', ball: '#ffd75a', ruf: 'GEKRÖNT!', plus: ['schuss', 3], text: 'Krone, Samtumhang und Haut aus Gold' },
  zirkus: { fuer: 'tottimax', name: 'Zirkusdirektor', cost: 600, art: 8, teile: ['zylinder', 'fliege'], spur: 'konfetti', ball: '#ff5fb0', ruf: 'MANEGE FREI!', plus: ['pass', 3], text: 'Wackelnder Zylinder, laufende Streifen, Konfetti' },
  holo: { fuer: 'tottimax', name: 'Hologramm', cost: 900, art: 1, teile: ['ringe', 'visier'], spur: 'pixel', ball: '#39ffe0', ruf: 'GEHACKT!', plus: ['tempo', 3], text: 'Schillert in allen Farben, zwei Datenringe' },
  rakete: { fuer: 'kretschmar', name: 'Raketenmann', cost: 800, art: 10, teile: ['duesen'], spur: 'feuer', ball: '#ff8a2e', ruf: 'ZÜNDUNG!', plus: ['tempo', 2], text: 'Düsenrucksack, zündet bei Vollgas durch' },
  gewitter: { fuer: 'kretschmar', name: 'Gewitter', cost: 700, art: 9, teile: ['antennen'], spur: 'blitz', ball: '#8ff0ff', ruf: 'EINGESCHLAGEN!', plus: ['schuss', 3], text: 'Blitze zucken über den ganzen Stoff' },
  neonraser: { fuer: 'kretschmar', name: 'Neonraser', cost: 900, art: 5, teile: ['neonfluegel'], spur: 'neon', ball: '#ff2fb0', ruf: 'LICHTGESCHWINDIGKEIT!', plus: ['technik', 3], text: 'Leuchtlinien und Lichtflügel, die sich anlegen' },
  feuermaehne: { fuer: 'golazol', name: 'Feuermähne', cost: 900, art: 2, teile: ['feuermaehne'], spur: 'feuer', ball: '#ff5a1a', ruf: 'VERBRANNT!', plus: ['schuss', 2], text: 'Die Mähne brennt, der Stoff ist Lava' },
  sonnengott: { fuer: 'golazol', name: 'Sonnengott', cost: 800, art: 6, teile: ['sonnenscheibe', 'schultern'], spur: 'gold', ball: '#ffe07a', ruf: 'SONNENAUFGANG!', plus: ['kraft', 3], text: 'Drehende Sonnenscheibe, goldene Schultern' },
  luchador: { fuer: 'golazol', name: 'Luchador', cost: 600, art: 8, farbe: 1, teile: [['umhang', '#1f6f5a', '#ffd24a'], 'guertel'], spur: 'konfetti', ball: '#37cfc0', ruf: 'EL GOLAZO!', plus: ['abwehr', 3], text: 'Umhang, Meistergürtel, großer Auftritt' },
  eiszeit: { fuer: 'eligella', name: 'Eiszeit', cost: 700, art: 4, teile: ['eiskrone', 'eisschultern'], spur: 'schnee', ball: '#bff0ff', ruf: 'EISKALT!', plus: ['technik', 3], text: 'Eiskristalle auf Kopf und Schultern, Schnee im Rücken' },
  galaxie: { fuer: 'eligella', name: 'Galaxie', cost: 900, art: 3, teile: ['planet'], spur: 'sterne', ball: '#c79bff', ruf: 'NICHT VON DIESER WELT!', plus: ['pass', 3], text: 'Sternenhimmel als Stoff, Planeten auf der Umlaufbahn' },
  nachtengel: { fuer: 'eligella', name: 'Nachtengel', cost: 1000, art: 7, teile: ['fluegel', 'heiligenschein'], spur: 'federn', ball: '#b06aff', ruf: 'ABGEHOBEN!', plus: ['tempo', 3], text: 'Schwarze Flügel, die beim Vollgas schlagen' },
};
export const passt = (id, s) => !!SKINS[s] && (!SKINS[s].fuer || SKINS[s].fuer === id);
export const skinOf = (id, s) => passt(id, s) && (SKINS[s].r || SKINS[s].art) ? SKINS[s] : null;
