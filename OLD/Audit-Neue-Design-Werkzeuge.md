# Prüfbericht: Vollständigkeit von `Neue-Design-Werkzeuge-Implementierungsplan.md`

- **Prüfgegenstand:** `Neue-Design-Werkzeuge-Implementierungsplan.md` (einziger aktiver Gesamtplan im Projektroot mit 12 als `Erledigt` markierten Paketen)
- **Prüfmethode:** Statische Code- und Dokumentenprüfung sowie gezielte interaktive Laufzeitprüfung im Headless-Chromium unter `http://localhost:3000`.
- **Einschränkungen eingehalten:** Bestehende Tests (`tests/*`, `npm test`) wurden **nicht** ausgeführt oder als Nachweis genutzt. Es wurde **kein bestehender Code und keine bestehende Dokumentation geändert**.

## Gesamturteil

**Weitgehend, aber nicht vollständig implementiert.**

Die 12 in der Statustabelle des Plans aufgeführten Pakete sind im Code und in der laufenden App funktional weitgehend umgesetzt. Dennoch ist der Plan als Ganzes **nicht vollständig erfüllt**:

1. **Ein kompletter Planabschnitt (Unterstufe A.0.1 – Lineale) fehlt vollständig** und taucht nicht einmal in der Statustabelle auf.
2. **Dokumentation und Benutzerhilfe sind unvollständig und enthalten veraltete Bezeichnungen.**
3. **Alle 8 Beispielvorlagen in `beispiel-layouts/` lassen konkrete neue Default-Felder weg**, und es gibt eine Schema-Unstimmigkeit bei `ellipse.lineStyle`.
4. **In der Laufzeit- und Codeprüfung zeigen sich mehrere konkrete kleinere Fehler und Edge-Cases**, darunter Live-Konsolenwarnungen wegen fehlender Tooltips und ein `Strg/Cmd+C`-Bug in offenen Dialogen.

---

## Übersichtstabelle

| Abschnitt | Thema | Status | Kurzbewertung |
| --- | --- | --- | --- |
| A.0 | Kontextsensitive, konstante Werkzeugleiste | Überwiegend | Sichtbar in `edit`/`sim`/`batch`; optionale Reset-Aktion in `sim` nicht vorhanden; Toolbar-Höhe stabil |
| **A.0.1** | **Lineale in der Entwurfsansicht** | **FEHLT** | Keine Implementierung, keine UI-Elemente, fehlt in der Statustabelle |
| A.1 | Ausrichten und Verteilen | Vollständig | Funktionen und `ANORDNEN`-Buttons vorhanden |
| A.2 | Klappbare Ebenen-Liste | Überwiegend | Vorhanden, standardmäßig eingeklappt; redundanter Codezweig in `layerPreview` |
| A.3 | Platzhalter-Chips | Vollständig | Datensatz-, Vorlagen- und System-Platzhalter-Chips im Inspector vorhanden |
| A.4 | Gummiband-Auswahl | Vollständig | Implementiert (ohne Undo-Eintrag) |
| A.5 | QR-Quadratheit und Einpassen | Überwiegend | Umgesetzt; kleinere Edge-Cases bei `Shift`-Resize und rotierten Linien; fehlende Tooltips |
| A.6 | Kopieren und Einfügen | Überwiegend | Funktioniert im Editor (`5 → 10` Elemente); `Strg/Cmd+C` wird aber in offenen Dialogen blockiert |
| A.7 | Warnungs-Sprung zu Elementen | Vollständig | Statusbar (Alt-Klick für Simulation) und Serienkarten springen zu betroffenen Elementen |
| B.1 | Element-Rotation | Vollständig | Schema, Geometrie, Renderer und UI (`Drehung`) vorhanden |
| B.2 | Invertierter Text | Überwiegend | Vorhanden; Hintergrund-Clamping erfolgt vor der Rotation (Edge-Case bei 90°/270°) |
| B.3 | Elementnamen | Vollständig | Schema und UI (`Name`) vorhanden |
| B.4 | Erweiterte Textformatierung | Überwiegend | Kursiv, Unterstreichung, Groß-/Kleinschreibung, Buchstabenabstand; Umbruch nutzt UTF-16 statt Grapheme |
| B.5 | Dynamische Seriendatenfelder | Überwiegend | `_nr`, `_nr04`, `_gesamt`, `_datum`, `_monat`, `_jahr` umgesetzt; kleiner Edge-Case beim PNG-Export mit Kopien |
| B.6 | Linienarten und Ellipse | Überwiegend | `lineStyle` bei `rect`/`line` und `ellipse` vorhanden; `ellipse.lineStyle` fehlt (Widerspruch zum Abschnitt Datenformat); `arrowStart`/`arrowEnd` bewusst ausgelassen |
| C.1 | Piktogramm- und Symbolbibliothek | Vollständig | 28 Symbole, modaler Picker, Suche, Hintergrund-Umschalter (live verifiziert) |
| C.2 | SVG-Logo-Import | Vollständig | Strikter `DOMParser`-Allowlist-Sanitizer (11/11 Live-Fälle bestanden), 1-Bit-Rasterizer (max. 600 px), Ablehnung von Rasterbildern |
| C.3 | Vorlagen-Galerie | Vollständig | 12 eingebaute Vorlagen mit Live-SVG-Vorschauen, 4 Filtern und LocalStorage-Verwaltung (live verifiziert) |
| Datenformat | Einheitliche Vorlagenversion 3 | Teilweise | `src/data/templates.js` vollständig; alle 8 Vorlagen in `beispiel-layouts/*.json` lassen neue Default-Felder weg |
| Doku & Hilfe | `README.md`, `helpContent.js`, `JSON-Import.md` | Unvollständig | Neue Shortcuts/Features fehlen; veraltete Reiter-Namen; toter Link zu `Konzept_v2.md` |
| Abgrenzung | „Nicht enthalten“ | Vollständig | Keine unerwünschten Extra-Barcodes, kein Rasterimport, keine externen Laufzeit-Assets |

---

## Detaillierte Befunde

### 1. Komplett fehlend

#### 1.1 Unterstufe A.0.1 – Lineale in der Entwurfsansicht
- **Plan:** Zeilen 287–336 (horizontale und vertikale Millimeter-Lineale außerhalb des Etiketten-SVGs, Zoom-/Format-Synchronisierung, beim Scrollen sichtbar, in Drucksimulation/Serie ausgeblendet).
- **Befund:** Vollständig nicht implementiert.
  - Die Unterstufe erscheint nicht in der Statustabelle (`Neue-Design-Werkzeuge-Implementierungsplan.md`, Zeilen 50–63).
  - Die Suche nach `ruler|lineal` in `src/`, `index.html`, `styles.css`, `README.md` und `JSON-Import.md` liefert **0 Treffer**.
  - Im Live-DOM (`http://localhost:3000`) gibt es `0` Lineal-Knoten.

---

### 2. Wesentliche Abweichungen und Lücken

#### 2.1 Dokumentation und Benutzerhilfe unvollständig / veraltet
- **Plan:** Abschnitt „Dokumentation und Hilfe“ (Zeilen 1855–1881).
- **Befunde:**
  - **Fehlende Shortcuts & Funktionen:** In der Bedientabelle von `README.md` (Zeilen 31–41) und in `src/data/helpContent.js` (Zeile 45) fehlen `Strg/Cmd+C` und `Strg/Cmd+V` (Kopieren/Einfügen). Auch weitere neue Bedienfunktionen sind in der Hilfe nicht bzw. nicht als solche dokumentiert (u. a. Gummiband-Auswahl, Ausrichten und Verteilen, Ebenenliste, `Strg/Cmd+A`, Platzhalter-Chips, Warnungs-Sprung, Element-Rotation, Elementnamen, invertierter Text, `Breite füllen`/`Höhe füllen`, `Quadratisch machen`, `Shift` beim QR-Ziehen).
  - **Veraltete UI-Bezeichnungen in `src/data/helpContent.js`:** Zeile 9 spricht von „Etiketten“, „Drucker“ und „Serie & Kontaktbogen“, die tatsächliche UI (`index.html`, Zeilen 108, 136–139; live bestätigt) verwendet **`Element`**, **`Etikett`**, **`Drucken`**, **`Einstellungen`** und **`Serie`**.
  - **Weitere Unstimmigkeiten in `README.md`:** Zeile 3 verweist auf `./Konzept_v2.md` (im Root nicht mehr vorhanden). Zeile 43 nennt beim Drag-and-Drop nur `.json`, `.csv`, `.tsv`, aber nicht `.svg` (in `src/data/helpContent.js`, Zeile 17 dagegen schon).

#### 2.2 Beispielvorlagen in `beispiel-layouts/*.json` unvollständig
- **Plan:** Zeilen 821–823 und 1594 („Alle eingebauten Vorlagen, Beispielvorlagen, gespeicherten Vorlagen und neu erzeugten Vorlagen verwenden dieselbe vollständige Struktur“).
- **Befund:** Alle 8 Vorlagen-JSON-Dateien in `beispiel-layouts/` tragen zwar `"version": 3`, lassen aber jeweils konkrete Default-Felder aus:
  - `rect`: fehlend `lineStyle`
  - `line`: fehlend `lineStyle`
  - `text`: fehlend `fontStyle`, `underline`, `textTransform`, `letterSpacingMm`
  - Betroffene Dateien: `dampfkessel-pruefschild-50x30.json`, `maschinenfabrik-typenschild-50x30.json`, `mehrfach-3-gedreht-werkstattmarken-50x30.json`, `mehrfach-4-lagerplaettchen-50x30.json`, `mehrfach-5-hochkant-werkstattmarken-50x30.json`, `seriendruck-lagerbestand-barcode-50x30.json`, `seriendruck-lagerbestand-qr-50x30.json`, `seriendruck-maschinen-typenschilder-50x30.json`. (Die 2 Datensatz-Dateien `seriendruck-lagerbestand-daten.json` und `seriendruck-maschinen-daten.json` sind reine Arrays mit 7 Einträgen.)
- Die Dateien funktionieren nur deshalb, weil `validateElement` diese Felder mit Defaults auffüllt.
- Die 12 eingebauten Vorlagen in `src/data/templates.js` enthalten dagegen Version 3 und die vollständigen Felder.

#### 2.3 Schema-Widerspruch bei `ellipse.lineStyle` (und optionale Pfeilspitzen)
- **Plan:** Im Abschnitt „Datenformat“ (Zeile 1657) wird für `ellipse` das Feld `lineStyle: 'solid'` aufgeführt; im Abschnitt B.6 „Ellipse“ (Zeilen 1190–1207) wird es jedoch nicht explizit genannt.
- **Befund:** `ellipse` besitzt **kein** `lineStyle`-Feld in `src/model/schema.js` (Zeilen 65–69, 264–269), `src/render/scene.js` (Zeilen 121–133), `src/render/svgRenderer.js` (Zeilen 86–98) und `src/ui/inspector.js` (Zeilen 76–82). Nur `rect` und `line` unterstützen `lineStyle`.
- **Pfeilspitzen (`arrowStart`/`arrowEnd`):** Weder im Code noch in der Doku vorhanden. Dies ist in B.6 (Zeile 1188) als optional markiert und in der Statustabelle bewusst als ausgelassen begründet.

---

### 3. Konkrete Fehler und Edge-Cases

1. **Fehlende Tooltips erzeugen Konsolenwarnungen (`src/ui/tooltips.js:292`)**
   - Live im Browser reproduziert: Beim Öffnen des Reiters `Element` und Auswählen eines Elements erscheinen wiederholt Konsolenwarnungen `Hilfetext fehlt für Bedienelement` (6 Warnungen in der kurzen Prüfsequenz).
   - Verursacher sind die beiden Einpass-Buttons **`Breite füllen`** und **`Höhe füllen`**.

2. **`Strg/Cmd+C` und `Strg/Cmd+V` blockieren in offenen Dialogen (`src/ui/editorCanvas.js:831–838`)**
   - `event.preventDefault()` wird in Zeile 832 ausgeführt, **bevor** geprüft wird, ob ein Dialog geöffnet ist (`!document.querySelector('dialog[open]')` in Zeile 833).
   - Live im geöffneten Hilfe-Dialog (`#help-dialog`) bestätigt: `ctrlCBlockedInOpenDialog: true`. Dadurch kann z. B. markierter Text in offenen Modals nicht per Tastenkürzel kopiert werden.

3. **Invertierter Text + Rotation clippt im unrotierten Koordinatensystem (`src/render/scene.js:98–105`)**
   - `invertedBackground` wird gegen die unrotierten Etikettengrenzen (`0..widthPx`, `0..heightPx`) begrenzt, noch bevor die Drehung (`rotationDeg`) angewandt wird.
   - Live per `buildScene` nachgestellt (`x: 2, y: 12, w: 30, h: 6, rotationDeg: 90, paddingMm: 2`, Etikett `400 × 240 px`): `box` ist `{ x: 16, y: 96, w: 240, h: 48 }`, `invertedBg` wird auf `{ x: 0, y: 80, w: 272, h: 80 }` links abgeschnitten, obwohl das gedrehte Ergebnis andere Ränder berührt.

4. **PNG-Export bei `copies > 1` und System-Platzhaltern (`src/ui/batchPanel.js:299–302`)**
   - `new Map(numberedItems.map((item) => [item.index ?? null, item.context]))` ordnet jedem Datensatz-Index genau einen Kontext zu. Bei mehreren Kopien desselben Datensatzes überschreibt die **letzte** Kopie den Eintrag, sodass die einzelne PNG-Kachel dieses Datensatzes die letzte statt der ersten laufenden Nummer zeigt.

5. **Einpassen (`fitElementsToMargins`) bei gedrehten Linien (`src/state.js:92–99`)**
   - Bei `el.type === 'line'` werden `x1/x2` bzw. `y1/y2` direkt auf die Ränder gesetzt, ohne `rotationDeg` zu kompensieren.

6. **QR-Eckenziehen mit `Shift` (`src/ui/editorCanvas.js:640`)**
   - `aspectRatio = el.type === 'qr' && event.shiftKey ? bounds.w / bounds.h : null;` erhält das **aktuelle** Seitenverhältnis, erzwingt aber kein `1:1`, falls der QR-Code vorher schon verzerrt war. (Der Button `Quadratisch machen` setzt dagegen explizit 1:1.)

7. **Umbruch langer Wörter nutzt UTF-16-Code-Points statt Grapheme (`src/render/textLayout.js:74`)**
   - Die Breitenmessung (`textLayout.js:107,153`) und das manuelle Fallback-Zeichnen (`src/render/printCanvas.js:79–81`) arbeiten mit `Intl.Segmenter`-Graphemen. In `wrapParagraph` (Zeile 74) wird jedoch mit `for (const ch of token)` iteriert, was kombinierte Zeichen oder Emojis auseinanderreißen kann.

8. **Kleinere Code-Unschärfen**
   - `src/ui/inspector.js:368`: `if (el.type === 'svg') return el.name ? 'SVG-Grafik' : 'SVG-Grafik';` (redundanter Ausdruck; ein Dateiname wird nicht separat gespeichert).
   - `src/render/svgRenderer.js:123–130`: Während ein SVG noch gerastert wird, nutzt der Fallback CSS `filter: invert(1)` (bei `invert: true`). Im Export/Druck wird die Rasterung vorab über `ensureTemplateSvgRasters` geladen.

---

### 4. Positiv verifizierte Punkte (Auswahl)

- **Symbol-Picker (C.1):** Live geöffnet — **28** Symbole, Suchfeld (Suche nach „Warn“ liefert 1 Treffer), Umschalter für weißen/schwarzen Hintergrund vorhanden.
- **Vorlagen-Galerie (C.3):** Live geöffnet — **12** eingebaute Vorlagen mit **12** Live-SVG-Vorschauen, Filter `Alle`, `50 × 30`, `2 × 25 × 30`, `Eigene`.
- **SVG-Sanitizer (C.2):** Live mit dem echten Browser-`DOMParser` geprüft (`sanitizeSvg`):
  - **Akzeptiert (2/2):** einfaches `<svg>`, lokales `<use href="#p">`.
  - **Abgelehnt (9/9):** `<script>`, `<foreignObject>`, `<image>`, `<filter>`, `<text>`, externes `href="https://evil.test/x.svg#a"`, zyklisches `<use>`, `viewBox` > 5000, `onclick`.
- **Editor-Grundfunktionen & Toolbars:**
  - Seitenreiter: `Element`, `Etikett`, `Drucken`, `Einstellungen`.
  - Ebenenliste (`.layer-panel`) vorhanden und standardmäßig eingeklappt (`open: false`).
  - Platzhalter-Chips im Inspector vorhanden (live: 8 Chips inkl. `{{_nr}}`, `{{_nr04}}`, `{{_gesamt}}`, `{{_datum}}`, `{{_monat}}`, `{{_jahr}}`).
  - `ANORDNEN`-Bereich (Links, X-Mitte, Rechts, Oben, Y-Mitte, Unten, Etikett X/Y/Beides, Horizontal/Vertikal verteilen) sowie `Name`, `Drehung`, `Breite füllen`, `Höhe füllen` vorhanden.
  - Kopieren/Einfügen im Editor live getestet: `5 → 10` Elemente mit `Strg+C`/`Strg+V` (und per `Strg+Z` rückgängig gemacht).
  - Simulations-Toolbar zeigt `Kalibrierung anwenden` und `Schwelle`; Serien-Toolbar zeigt `Alle`, `Keine`, `Vorschau`, `PNG-Spalten`, `PNG exportieren`, `Ausgewählte drucken`.
- **Abgrenzung („Nicht enthalten“):** Keine zusätzlichen Barcode-Symbologien (nur `code128`), kein DataMatrix, kein Rasterbild-Import, keine unerwünschten externen Laufzeit-Assets.

---

## Nicht geprüft

- Bestehende automatisierte Tests (`tests/*`, `npm test`) wurden aufgabengemäß **nicht** ausgeführt und **nicht** ausgewertet.
- Physischer Druck auf NIIMBOT-Hardware, echte BLE-/USB-Verbindungen und reale Touch-Gesten auf Mobilgeräten.
- Persistentes Speichern, Überschreiben und Löschen eigener Vorlagen im `localStorage` wurde nur im Code geprüft, um keinen Testzustand im Browser zu hinterlassen.
- Pixelgenaue Abweichungen von `letter-spacing` zwischen SVG-Rendering und Canvas-Rendering am Zeilenende.
