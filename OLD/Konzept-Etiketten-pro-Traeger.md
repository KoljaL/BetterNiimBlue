# Konzept: Bestehenden Entwurf auf mehrere Etiketten pro Träger umrechnen

## Ziel

Ein bestehender Entwurf, z. B. ein Einzeletikett 50 × 30 mm, soll mit wenigen
Klicks auf **1–5 Etiketten pro Trägerfläche** umgestellt werden können. Das
funktioniert für **jedes Trägerformat**, nicht nur für 50 × 30 mm.

- Der Entwurf wird **einmalig** auf die neue Etikettengröße umgerechnet.
  Danach wird nur noch **ein** kleines Etikett nachbearbeitet; alle Plätze
  verwenden denselben Entwurf.
- Der **Entwurf** zeigt nur das endgültige kleine Etikett.
- Die **Drucksimulation** zeigt die ganze Trägerfolie mit allen Etiketten.
- Passt etwas nicht, warnt die App mit einer konkreten Handlungsanweisung.

Baut auf dem bestehenden Mehrfachmodus auf (siehe
[Konzept-Mehrfachetiketten.md](./Konzept-Mehrfachetiketten.md)): Packen,
Trägerrendering, PNG-Export und Druckjob bleiben unverändert.

## Bedienung

1. In **Drucker → Druckanordnung** gibt es einen Assistenten
   **„Etiketten pro Träger“** mit diesen Feldern:
   - **Trägerformat:** Startwert ist die aktuelle Etikettengröße, frei änderbar.
   - **Anzahl:** 1–5.
   - **Drehung:** Auto, 0° oder 90°.
   - **Abstand und Rand:** in mm, Standard 0.
2. Der Assistent zeigt vorab das Ergebnis, z. B.
   „4 Etiketten · 2 × 2 · je 25 × 15 mm · Entwurf wird auf 50 % verkleinert“,
   samt Warnungen.
3. **„Entwurf umrechnen“** bestätigt. Die Umrechnung ist **ein**
   Rückgängig-Schritt.
4. Reihen, Spalten, Abstände und Ränder bleiben unter **„Erweitert“** manuell
   einstellbar, z. B. für vorgestanzte Rollen.
5. Wird die Anzahl auf **1** zurückgestellt, wird der Entwurf **nicht**
   automatisch vergrößert. Der Assistent bietet stattdessen den Button
   **„Auf Trägergröße hochskalieren“** an.

## Technische Schritte

### 1. Anordnung berechnen – `src/model/layout.js`

Neue reine Funktion `planCarrierLayouts(carrier, count, rotation, design)`:

- Probiert jede Aufteilung Reihen × Spalten mit genau `count` Plätzen,
  jeweils mit 0° und 90° (bei Auto beide, sonst nur die gewählte). Bei 4
  sind das z. B. 1 × 4, 4 × 1 und 2 × 2.
- Platzgröße pro Variante:
  - Breite = (Trägerbreite − Rand links − Rand rechts − (Spalten − 1) × Abstand X) / Spalten
  - Höhe = (Trägerhöhe − Rand oben − Rand unten − (Reihen − 1) × Abstand Y) / Reihen
  - Bei 90° Breite und Höhe für den Entwurf vertauschen.
- Platzgröße auf ganze Druckpunkte der Ziel-DPI abrunden, damit keine
  1-px-Lücken oder Überlappungen entstehen.
- Skalierfaktor = min(neue Breite / alte Breite, neue Höhe / alte Höhe).
- Auswahl bei Auto: größter Faktor; bei Gleichstand gewinnt 0°.
- Rückgabe: alle Varianten mit Faktor, Warnungen und Ausschlussgründen.
- [suggestLayouts](./src/model/layout.js) mit den fest eingebauten Formaten
  50 × 30, 40 × 30 und 30 × 20 mm entfällt oder setzt auf
  `planCarrierLayouts` auf.

### 2. Entwurf skalieren

Neue reine Funktion `scaleTemplate(template, factor, offset, newLabelSize)`
in einem Modellmodul:

- Skaliert alle Positionen und Größen (`x`, `y`, `w`, `h`), Linienendpunkte
  (`x1`, `y1`, `x2`, `y2`), Schriftgrößen (`fontSizePt`), Strichstärken
  (`strokeWidthMm`), Eckenradien (Etikett und Rechtecke) und Etikettenränder
  (`marginsMm`).
- Unverändert bleiben Inhalte, Platzhalter, IDs, Gruppen und Ruhezonen
  (`quietZoneModules`, in Modulen angegeben).
- Inhalt auf dem neuen Etikett zentrieren; Werte sinnvoll runden.
- Dieselbe Funktion dient auch für **„Auf Trägergröße hochskalieren“**
  (Faktor > 1).
- Anwendung als ein Rückgängig-Schritt über den Store; Etikettengröße und
  `layout` werden in derselben Änderung gesetzt.

### 3. Bedienoberfläche – `src/ui/printerPanel.js`

- Assistent mit Trägerformat, Anzahl 1–5, Drehung Auto/0°/90°, Abstand, Rand,
  Ergebniszeile, Warnliste und Button „Entwurf umrechnen“.
- Bisherige Felder (Reihen, Spalten usw.) unter „Erweitert“.
- Die Vorschau der Trägerfläche füllt **alle** Plätze mit dem aktiven
  Datensatz statt nur Platz 1.

### 4. Drucksimulation – `renderSimulation` in `src/ui/editorCanvas.js`

- Im Mehrfachmodus mit `renderCarrierCanvas` statt `renderPrintCanvas`
  rendern, mit Platzgrenzen; alle Plätze zeigen den aktiven Datensatz.
- „Schwarze Pixel im Randbereich“ und Kontur von Stanzung und Ecken pro Platz
  berechnen.
- Hinweis: „Gedruckt wird die Auswahl mit der eingestellten Kopienzahl; leere
  Plätze bleiben leer.“
- Im Einzelmodus bleibt die Simulation unverändert.

### 5. Kalibrierung

- `getPrintProfile()` lädt die Kalibrierung derzeit nach Etikettengröße. Im
  Mehrfachmodus muss sie für Simulation, Testdruck und Kalibrierungsanzeige
  nach **Trägergröße** geladen werden. Der eigentliche Druck macht das bereits
  richtig.

### 6. Hilfe und Dokumentation

- README, Hilfetexte (`scripts/sync-help.js` → `src/data/helpContent.js`),
  Tooltips und [JSON-Import.md](./JSON-Import.md) ergänzen.

### 7. Tests – `tests/model.test.js`, `tests/render.test.js`

- Variantenwahl für 50 × 30, 40 × 12 und 75 × 50 mm.
- Auto-Drehung bei Gleichstand (0° gewinnt).
- Ausschluss zu kleiner Plätze.
- Skalierung aller Elementtypen inkl. Hochskalieren.
- Rundung der Platzgröße auf ganze Pixel.
- Simulation zeigt N Plätze.

## Warnungen und Handlungsanweisungen

| Fall | Verhalten | Hinweis an den Nutzer |
| --- | --- | --- |
| Etikett kleiner als 5 mm (Mindestwert im Inspektor) | Variante gesperrt | „Je Etikett nur 4 × 10 mm. Weniger Etiketten wählen, Drehung ändern oder einen größeren Träger einstellen.“ |
| Ränder und Abstände größer als der Träger | Gesperrt | „Ränder/Abstände verkleinern oder Trägermaß prüfen.“ |
| Trägerbreite größer als der Druckkopf | Gesperrt vor dem Druck, Warnung im Assistenten | „Druckrichtung ändern oder schmaleren Träger verwenden.“ |
| Starke Verkleinerung (Faktor unter 70 %) | Erlaubt, gelbe Warnung | „Schrift und Codes nach dem Umrechnen prüfen und vergrößern.“ |
| Schrift nach Skalierung unter 5 pt | Erlaubt, Warnung mit betroffenen Elementen | „Text kürzen oder Schrift vergrößern; Probedruck machen.“ |
| QR- oder Barcode wird unlesbar | Erlaubt; bestehende Warnung „Code zu klein für Ziel-DPI“ pro Element | „Code vergrößern, weniger Etiketten pro Träger wählen oder Inhalt kürzen.“ |
| Elemente ragen nach der Umrechnung über den Rand | Warnung mit Liste | „Elemente in den Rand verschieben.“ |
| Seitenverhältnis von Entwurf und Platz weicht stark ab | Info | „Freier Platz oben/unten – Elemente bei Bedarf neu verteilen.“ |
| Später Anzahl, Drehung oder Träger geändert, Entwurf passt nicht mehr | Kein stilles Nachskalieren | „Entwurf passt nicht in 25 × 15 mm. Erneut umrechnen oder Einstellungen zurücksetzen.“ |
| Ausgewählte Menge füllt den Träger nicht (z. B. 1 Kopie bei 4 Plätzen) | Info vor dem Druck | „3 Plätze bleiben leer. Kopien erhöhen oder mehr Datensätze auswählen.“ |
| Vorgestanzte Rolle | Ständige Info | „Raster, Abstände und Rand unter ‚Erweitert‘ an die Stanzung anpassen und einen Testdruck machen.“ |
| Keine Kalibrierung für diese Trägergröße | Info | „Einen Testdruck machen und die Kalibrierung für diese Trägergröße einstellen.“ |

## Entscheidungen

- Grenzwerte: Warnung ab Verkleinerung unter **70 %** und Schrift unter
  **5 pt**; nach Probedrucken ggf. anpassen.
- Rückstellung auf 1 Etikett vergrößert nicht automatisch; dafür gibt es den
  Button **„Auf Trägergröße hochskalieren“**.
- Umrechnung erfolgt einmalig im Entwurf, nicht beim Drucken.
