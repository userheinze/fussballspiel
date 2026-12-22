# BOLZWERK

Straßenfußball im Browser: 1 gegen 1 bis 5 gegen 5, mit Freunden per Link oder gegen Bots.

**Spielen:** https://userheinze.github.io/fussballspiel/

## Mit Freunden
1. „Mit Freunden“ wählen und auf „Link kopieren“ klicken.
2. Link verschicken. Wer ihn öffnet, landet direkt im Raum.
3. Der Host stellt Modus, Ort und Teams ein und pfeift an.

Die Browser verbinden sich direkt (WebRTC). Der Rechner des Hosts berechnet das Spiel, sein Tab muss also offen bleiben.
Steigt jemand aus, übernimmt ein Bot. Über denselben Link kommt man zurück auf seinen Platz.

## Steuerung
| Aktion | Maus und Tastatur | PlayStation | Xbox |
|---|---|---|---|
| Laufen / Zielen | WASD / Maus | Sticks | Sticks |
| Schuss (halten) | Linksklick | R2 | RT |
| Pass | Rechtsklick | □ | X |
| Lupfen (dazu halten) | R | R1 | RB |
| Sprint, doppelt: Vollgas | Shift | L1 | LB |
| Abschirmen | C | L2 | LT |
| Vorlegen / Ausweichen | F | ✕ | A |
| Tackling, im Sprint Grätsche | E | ○ | B |
| Trick mit Ball / Hechtsprung ohne | Leertaste | △ | Y |
| Superkraft | Q | L3 | LS |
| Ballkamera / Ego-Ansicht | B / V | Steuerkreuz ↑ / ↓ | Steuerkreuz ↑ / ↓ |
| Vollbild | G | | |

Tasten lassen sich im Spiel unter „Steuerung“ ändern.

## Aufbau
Reine Webseite ohne Build-Schritt. `js/sim.js` enthält Regeln und Physik, `js/bots.js` die Computergegner, `js/net.js` die Verbindung,
`js/figures.js` und `js/arenas.js` die Figuren und Plätze, `js/main.js` Menüs, Kamera und HUD.

Verwendet [three.js](https://threejs.org) und [PeerJS](https://peerjs.com) (beide MIT) sowie die Schriften Big Shoulders Display,
Sedgwick Ave Display und Barlow Semi Condensed (SIL Open Font License).
