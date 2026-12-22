// Sprüche: Figuren, Platzfunk, Aufkleber.
export const QUOTES = {
  mika: ['Ich warm mich nicht auf. Ich bin warm.', 'Lauf einfach los. Der Ball kommt.', 'Ich hab die Lücke gestern schon gesehen.'], zora: ['Tunnel kostet extra.', 'Guck auf den Ball. Nee, den anderen Fuß.', 'Du schuldest mir ein Paar Knöchel.'], bruno: ['Ich grätsche nur aus Liebe.', 'Foul? Das war eine Umarmung.', 'Kuchen gibt es nach dem Spiel.'], yuki: ['Du warst eben noch schneller.', 'Der gehörte dir? Seit wann?', 'Pssst.'],
  kofi: ['Die Brille bleibt auf.', 'Von hier oben ist das Tor riesig.', 'Flank einfach irgendwohin.'], fuchs: ['Schwalbe? Ich bin ein Fuchs.', 'Wer bremst, verliert. Wer gähnt auch.', 'Der Ball gehört dem, der ihn klaut.'], gecko: ['Ich klebe an dir. Wörtlich.', 'Schwanz ab, weiterspielen.', 'Hast du da eine Fliege?'], rosa: ['Müde? Ich kenne das Wort nicht.', 'Eine Runde noch. Oder zehn.', 'Ich lauf schon mal vor.'],
  tottimax: ['Klein? Ich bin nur weiter weg.', 'Ich löffel den rein. Du wirst sehen.', 'Der Ball mag mich lieber.'], kretschmar: ['Ich bin schon da. Wo bleibt ihr?', 'Das Visier ist fürs Tempo.', 'Drei Schritte. Vielleicht vier.'], golazol: ['Von hier? Ja, von hier.', 'Erst schießen, dann schauen.', 'Die Mähne bleibt offen.'], eligella: ['Ganz ruhig. Der geht rein.', 'Druck? Kenn ich nur vom Fahrradreifen.', 'Lang und eng. Wie immer.'],
  heinz: ['Früher hatten wir Tore aus Mülltonnen.', 'Junge, der Ball dreht sich nicht um dich.', 'Mein Knie sagt Regen voraus. Und ein Tor.'], dunja: ['Hier kommt nix rein.', 'Schieß doch. Trau dich.', 'Der war haltbar. Darum hab ich ihn.'],
};
export const RADIO = {
  start: ['Willkommen am Platz. Der Schiri ist krank, also wie immer.', 'Es geht um nichts. Deshalb nehmen es alle so ernst.', 'Die Stimmung ist gut, die Bratwurst ist kalt.'],
  goal: ['{w} trifft. Das Netz möchte eine Pause.', 'Tor für {t}! Ich hab es kommen sehen. Hinterher.', '{w} hat gezielt oder Glück. Beides zählt.', 'Der sitzt. {w} läuft jubelnd in die falsche Richtung.'],
  own: ['{o} trifft ins eigene Tor. Sauber platziert, muss man sagen.', 'Eigentor von {o}. Der Ball kann nichts dafür.'],
  post: ['Pfosten! Der Pfosten ist heute der beste Mann.', 'Aluminium. Das hört man bis zur Haltestelle.'],
  save: ['{p} hält. Einfach so. Mit Händen.', '{p} fliegt durchs Bild und nimmt den Ball mit.'],
  steal: ['{p} hat sich den Ball ausgeliehen. Dauerhaft.', 'Weg ist er. {p} sagt danke.'],
  juke: ['{p} macht einen Schritt, {v} macht Pause.', '{v} sucht noch. {p} ist längst weg.'],
  foul: ['Das war Ball. Und Bein. Und Gefühle.', '{p} tut es leid. Sieht man nicht, ist aber so.'],
  red: ['{p} muss auf die Bank. Dort ist es auch schön.'],
  late: ['Gleich ist Schluss. Jetzt wäre ein guter Moment.', 'Die letzten Sekunden. Oma ruft schon zum Essen.'],
  idle: ['Ich könnte jetzt auch zu Hause sein. Aber da ist kein Ball.', 'Der Wind steht günstig. Für wen, weiß keiner.', 'Jemand hat einen grünen Schlüsselbund gefunden. Bitte abholen.', 'Kurze Durchsage: Die Pommes sind durch.'],
};
export const STICK = {
  steal: [['ABGERÄUMT', '{p} sagt danke'], ['MEINER', 'steht jetzt {p} drauf']], juke: [['STEHEN GELASSEN', '{v} zählt noch seine Beine'], ['TSCHÜSS', '{p} war mal hier']], save: [['HEUTE NICHT', '{p} hat Hausrecht'], ['ZU IST ZU', 'Annahmestelle {p}']], post: [['ALU', 'recycelt nicht']], shove: [['RUMMS', '{p} hatte Vorfahrt']], foul: [['AUTSCH', 'das merkt sich {v}']], slide: [['WEGGEFEGT', '{p} putzt durch']], late: [['LETZTE MINUTE', 'jetzt oder nächste Woche']],
};
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k] || 'jemand');
