# BOLZWERK

Straßenfußball im Browser, allein gegen Bots oder mit Freunden über einen Link.

**Spielen:** https://userheinze.github.io/fussballspiel/

## Was drin ist

- Zehn Figuren mit eigenen Werten (Tempo, Schuss, Technik, Passen, Abwehr, Kraft, Halten) und je einer Eigenheit
- Vier geheime Figuren, die nur auf ihren Namen hören, mit eigenen besonderen Skins
- Sechs Plätze mit eigener Musik: Dachkante, Hinterhof, Freibad, Nachtmarkt, Containerhafen, Winterplatz
- Tackling, Grätschen, Rempler, Tricks, Volleys, Fallrückzieher, Effet, Bandenspiel, Torwart
- Sechs Modi, darunter Superkräfte, Chaos und Bombenball
- 1 gegen 1 bis 5 gegen 5, auch ungleiche Teams, Bots füllen auf
- Steuerung nach dem Vorbild klassischer Fußballspiele: Schuss, Kurzpass, Flanke, Steilpass, gezirkelt, Heber, Stellen, Zugriff, Grätsche
- 15 Tricks auf festen Tastenkombinationen (Trick-Taste + Aktionstaste + Laufrichtung), dazu eine Trickschule zum Üben
- Verteidigen mit Stellen, Abfangen, schnellem und hartem Zugriff, Schulter, Grätsche, zweitem Mann und Torwart raus
- Verfolger-, Fernseh- und Egokamera
- Maus und Tastatur oder Controller (PlayStation, Xbox)
- Münzen für Siege, Tore, Vorlagen und Paraden, damit Looks und Training kaufen (gespeichert im Browser)

## Mit Freunden

Einer klickt auf „Mit Freunden“ und verschickt den Link. Sein Browser-Tab ist der Spielserver und muss offen bleiben. Manche Firmen- und Uni-Netze blocken die Direktverbindung, dann hilft ein Handy-Hotspot.

## Technik

Statische Seite ohne Build-Schritt: three.js für das Bild, PeerJS/WebRTC für die Verbindung. Lokal starten mit `python3 -m http.server`, dann http://localhost:8000 öffnen.
