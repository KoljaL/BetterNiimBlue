# BetterNiimBlue – Ausführlicher Umsetzungsplan (Verbleibende Schritte)

Dieses Dokument beschreibt detailliert alle **noch offenen Arbeitsschritte** nach der Umsetzung der Schritte 1 bis 3 (siehe auch `UX-Audit.md` und `UI-Umstrukturierung-Ueberlegungen.md`).

---

## Ausgangsstand (bereits umgesetzt)

Folgende Punkte sind bereits im Code aktiv und bilden die Basis für alle weiteren Schritte:

- **Farben, Kontrast & Barrierefreiheit:** Dark-Mode-Primärbutton (`#7c3fbd` / Hover `#8b4fd0` mit weißer Schrift), abgestufte dunkle Oberflächen (`#100c16` / `#17121f` / `#221b2e`), feste On-Label-Tokens (`--lp-label-*`) für das weiße Etikett, stärkere Control-Borders (`--lp-border-control`), synchronisierter `meta[name="theme-color"]`, `aria-label`-Erhalt in `src/ui/tooltips.js`, korrekte `step`-Attribute in Inspektor & Kalibrierung, `100dvh` und mobile Toast-Insets.
- **Zweistufiger Header (`index.html`, `styles.css`, `src/main.js`):** Tier 1 (`Neu ▾`-Menü mit Presets & 12 Vorlagen inkl. `Rückgängig`-Toast, `Öffnen`, `Speichern`, Drucker-Status-Pill, `Drucken`-Button, `Installieren`, `Hilfe`, Theme-Toggle) und Tier 2 (`#canvas-toolbar`, nur im Tab `Entwurf` sichtbar).
- **4-Tab-Sidebar:** `Element` | `Etikett` (inkl. Presets & Trägerlayout) | `Drucken` (sticky Verbindung & Druckaktionen, `Dichte`/`Schwelle`-Slider, Karten-Job-Protokoll, klappbare Kalibrierung) | `Einstellungen` (Darstellung, Tooltips, Hardware-Overrides, Bluetooth-Diagnose).
- **Qualität & Sicherheitsnetze:** Kein 150-ms-Flex-Sprung beim Tab-Wechsel, Pfeiltasten-Navigation in beiden Tab-Leisten, Live-`Schwelle`-Slider + Farblegende in `Drucksimulation`, klickbare Statusbar-Warnungen und `Rückgängig`-Toast beim Leeren von Seriendatensätzen. Alle 69 bestehenden Tests sind grün.

---

## Schritt 4 – Responsives Verhalten (Mobile & Große Bildschirme)

**Ziel:** Die App soll auf Smartphones (360–430 px), Tablets (768–1024 px), normalen Laptops (1280–1440 px) und Ultrawide-/4K-Monitoren (1920–2560+ px) ohne Scroll-Frust, Clipping oder winzige Touch-Ziele bedienbar sein.

### 4.1 Kompakte mobile App-Leiste mit `⋯`-Menü (`< 900 px`)
- **Dateien:** `index.html`, `styles.css`, `src/main.js`, `src/ui/tooltips.js`
- **Problem:** Aktuell bricht `.app-bar` auf schmalen Bildschirmen in 2–3 Zeilen um.
- **Umsetzung:**
  - Auf `< 900 px` in Tier 1 nur die wichtigsten Aktionen direkt anzeigen: `[Logo]`, `[Neu ▾]`, `[Drucken]`, `[⋯]`, `[◐]`.
  - `Öffnen`, `Speichern`, `Drucker-Status`, `Installieren` und `Hilfe` in ein kleines `<details class="menu-dropdown">`-Überlaufmenü (`⋯`) klappen oder per Media Query umschalten (ohne DOM-Elemente zu duplizieren).
  - Sicherstellen, dass `#new-menu .menu-popover` auf `< 600 px` nicht rechts aus dem Viewport ragt (`position: fixed; left: 8px; right: 8px; top: ...` oder `max-width: calc(100vw - 16px)`).
- **Akzeptanzkriterium:** Bei 360 px Breite bleibt Tier 1 einzeilig (~48 px hoch), kein Button wird abgeschnitten oder überlappt.

### 4.2 Direkte Mobil-Navigation statt langem Scroll-Stack (`< 900 px`)
- **Dateien:** `index.html`, `styles.css`, `src/main.js`
- **Problem:** Bei `max-width: 900px` stapelt `main` Arbeitsbereich und Sidebar untereinander (`grid-template-rows: minmax(360px, 1fr) auto`). Auf dem Handy muss man jedes Mal am gesamten Canvas vorbeiscrollen, um `Element`, `Etikett` oder `Drucken` zu bedienen.
- **Umsetzung:**
  - Unter `900 px` eine kompakte **Ansichtsumschaltung (Bottom-Bar oder obere Tab-Leiste)** einführen: `Canvas` | `Element` | `Etikett` | `Drucken` | `Serie` | `⚙`.
  - In diesem Modus ist jeweils **nur der aktive Bereich** auf `100 %` der verbleibenden Viewport-Höhe sichtbar (kein doppeltes Scrollen).
  - Beim Hinzufügen eines Elements auf Mobilgeräten optional ein kurzer Toast („Element hinzugefügt – tippe auf ‚Element‘ zum Bearbeiten“) statt unerwartetem Ansichtswechsel, damit man das Element sofort auf dem Canvas verschieben kann.
  - Ab `901 px` bleibt das Desktop-Grid (`Workspace | Sidebar`) unverändert aktiv.
- **Akzeptanzkriterium:** Alle Funktionen (inkl. `Drucken`-Button und `Einstellungen`) sind auf 390×844 px mit **einem Tipp** erreichbar, ohne vertikal über das Canvas zu scrollen.

### 4.3 Horizontal scrollbare Einfüge-Leiste & größere Touch-Ziele
- **Dateien:** `styles.css`, `src/ui/editorCanvas.js`
- **Umsetzung:**
  - `.canvas-toolbar` auf `< 900 px` auf `flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch;` umstellen, damit `+ Text`, `+ Rechteck`, `+ Linie`, `+ QR`, `+ Barcode`, `Raster`, `Hilfslinien` in einer schlanken, wischbaren Zeile bleiben.
  - Unter `@media (pointer: coarse)`:
    - `button`, `input`, `select`, `summary.menu-trigger` mit `min-height: 40px` (bzw. `44px` für primäre Aktionsbuttons).
    - Checkboxen mit größerem Klickbereich (`label.check { min-height: 36px; padding: 2px 4px; }`).
  - In `src/ui/editorCanvas.js`:
    - Bei `(pointer: coarse)` größere SVG-Griffe zeichnen (`14 / scale` statt `9 / scale`) und **unsichtbare Touch-Hit-Areas** (`28 / scale`) um Griffe und Linien legen (`minStroke = 22 / scale`), damit man Elemente mit dem Finger sicher trifft, ohne sie beim Anfassen zu verdecken.
- **Akzeptanzkriterium:** Auf Touch-Geräten lassen sich Textboxen, Linienendpunkte und Resize-Griffe zuverlässig beim ersten Versuch greifen.

### 4.4 Touch-Gesten & Viewport-Navigation
- **Dateien:** `src/ui/editorCanvas.js`
- **Umsetzung:**
  - Aktive Pointer in einer `Map<pointerId, { x, y }>` tracken.
  - **1 Pointer:** Element auswählen / verschieben / skalieren (wie bisher).
  - **2 Pointer:** Pinch-to-Zoom (Distanz-Verhältnis skaliert `zoom`, Mittelpunkt bleibt stabil) + gleichzeitiges Zwei-Finger-Panning über `host.scrollLeft` / `host.scrollTop`.
  - **Desktop:**
    - `Strg/Cmd + Mausrad` zum Zoomen um den Mauszeiger.
    - `Leertaste + Ziehen` (oder mittlere Maustaste) zum Verschieben des Ausschnitts (Cursor `grab` / `grabbing`).
- **Risiko/Edge Case:** Beim Wechsel von 1 auf 2 Pointer während eines Element-Drags laufende Transaktion sauber abbrechen (`finishDrag(true)`), damit das Element nicht versehentlich verschoben wird.

### 4.5 Verbreiterbare & einklappbare Sidebar (Desktop)
- **Dateien:** `index.html`, `styles.css`, `src/main.js`, `src/state.js`
- **Umsetzung:**
  - Zwischen `.workspace` und `.sidebar` einen schmalen Resize-Griff (`<div class="sidebar-resizer" role="separator" aria-orientation="vertical">`, ~6 px breit, `cursor: col-resize`) einfügen.
  - Breite per CSS-Variable `--sidebar-width` steuern (Standard `clamp(320px, 24vw, 440px)`, Bereich per Drag `280px` bis `560px`).
  - Doppelklick auf den Griff setzt auf Standardbreite zurück; kleiner Collapse-Toggle (`»`) in der Sidebar-Tab-Leiste klappt die Sidebar komplett ein (und zeigt rechts oben eine kleine Schaltfläche zum Wiedereinblenden).
  - `sidebarWidth` und `sidebarCollapsed` in `localStorage` (über `state.js` Settings) speichern.
- **Akzeptanzkriterium:** Das Etikett passt sich per `ResizeObserver` automatisch an die neue Arbeitsbereichsbreite an; die eingestellte Breite bleibt nach dem Neuladen erhalten.

### 4.6 Optionale Split-View (`Entwurf` + `Drucksimulation` ab `≥ 1440 px`)
- **Dateien:** `index.html`, `styles.css`, `src/main.js`, `src/ui/editorCanvas.js`
- **Umsetzung:**
  - In Tier 2 (rechts) oder neben den Arbeitsbereich-Tabs einen Button `Nebeneinander` einblenden (nur sichtbar bei `min-width: 1440px` und außerhalb von `Serie`).
  - Im Split-Modus zeigt `#stage` per CSS-Grid (`grid-template-columns: 1fr 1fr`) links das interaktive SVG-Canvas (`Entwurf`) und rechts live die 1-Bit-`Drucksimulation` (inkl. `Schwelle`-Slider und Farblegende).
  - Jede Änderung am Etikett (Ziehen, Tippen, `Schwelle`) aktualisiert die rechte Seite gedrosselt (`requestAnimationFrame` oder ~80 ms Debounce), damit Dragging flüssig bleibt.
- **Akzeptanzkriterium:** Auf einem 1920×1080- oder 2560×1440-Monitor sieht man Entwurf und druckbares 1-Bit-Ergebnis gleichzeitig ohne Tab-Wechsel.

### 4.7 Zoom-Prozentanzeige & höheres Auto-Fit-Limit
- **Dateien:** `index.html`, `src/main.js`, `src/ui/editorCanvas.js`
- **Umsetzung:**
  - In `editorCanvas.js` das obere Auto-Fit-Limit von `6` auf `10` (oder `12`, passend zum manuellen Maximum) anheben, damit sehr kleine Etiketten (z. B. `30 × 20 mm`) auf großen Displays den Platz sinnvoll nutzen.
  - Neben `−`, `Einpassen`, `+` in der Statusbar den aktuellen Zoom als Prozentwert anzeigen (z. B. `320 %` oder `Fit · 320 %`).
  - Klick auf den Prozentwert schaltet zwischen `100 %`, `200 %`, `400 %` und `Fit` um (oder öffnet eine kleine `<select>`-Auswahl).
  - `statusbar` auf `< 600 px` sauber in zwei kompakte Zeilen oder per `justify-content: space-between` umbrechen lassen.

### 4.8 Feinschliff für `Serie` (große & kleine Bildschirme)
- **Dateien:** `src/ui/batchPanel.js`, `styles.css`
- **Umsetzung:**
  - Auf `≥ 1280 px`: `.import` (Dateiupload + Textarea) und `.mapping` (Zuordnung + Vorschautabelle) nebeneinander im 2-Spalten-Grid statt als überbreite 2000-px-Boxen.
  - **Suchfeld & Filter-Chips** in `.batch-toolbar`:
    - Textsuche über alle Felder der Datensätze.
    - Filter: `Alle` | `Ausgewählt` | `Mit Warnungen`.
  - Auf `< 600 px`: `.sheet-grid` auf `minmax(150px, 1fr)` reduzieren, damit auf Smartphones 2 Etiketten-Karten nebeneinander passen (besserer Überblick).

---

## Schritt 5 – Neue Design-Werkzeuge

Um das Datenformat (`src/model/schema.js`) stabil zu halten, ist Schritt 5 in **drei saubere Stufen** geteilt.

### Stufe 5A – Ohne Schema-Änderung *(sofort umsetzbar, niedrigstes Risiko)*

#### 5A.1 Ausrichten, Auf Etikett zentrieren & Verteilen
- **Dateien:** `src/state.js` (reine Geometrie-Funktionen + Unit-Tests), `src/ui/inspector.js`, `src/ui/tooltips.js`, `styles.css`
- **Funktionen (in `state.js`):**
  - `alignElements(template, ids, mode)` mit `mode ∈ ['left', 'centerX', 'right', 'top', 'centerY', 'bottom']`.
    - Bei **1 Element**: Ausrichtung relativ zu den **Etikettenrändern** (`marginsMm`) bzw. Etikettenmitte!
    - Bei **≥ 2 Elementen**: Ausrichtung relativ zur gemeinsamen Bounding-Box (`unionBounds`).
  - `centerOnLabel(template, ids, axis)` (`'x' | 'y' | 'both'`).
  - `distributeElements(template, ids, axis)` (`'x' | 'y'`, aktiv ab ≥ 3 Elementen; verteilt gleichmäßige Abstände zwischen äußeren Elementen).
  - Gesperrte Elemente (`locked: true`) nicht verschieben (wie beim bisherigen `nudge`).
- **UI:** Im Tab `Element` eine kompakte 2-Reihen-Icon-Leiste direkt unter `Anordnen` (mit sauberen `aria-label`s und Tooltips).
- **Tests:** Neue Tests in `tests/state.test.js` für Einzel- vs. Mehrfachausrichtung, gesperrte Elemente und Linien (`x1/x2/y1/y2`).

#### 5A.2 Klappbare Ebenen-Liste
- **Dateien:** `index.html`, `src/ui/inspector.js`, `styles.css`, `src/state.js`
- **UI-Platzierung:** Klappbarer Bereich (`<details class="panel-section">`) unten im Tab `Element` (oder permanent im `Element`-Tab unterhalb der leeren Hinweis-Box **und** unterhalb der Eigenschaften!).
- **Funktionen:**
  - Elemente von **oben nach unten** (Vordergrund oben, Hintergrund unten — umgekehrte Array-Reihenfolge!) auflisten.
  - Pro Zeile: Typ-Icon (`T`, `□`, `╱`, `⊞`, `║`), Kurz-Vorschau (Textanfang / QR-Inhalt / `id`), Gruppen-Badge, Sperr-Toggle-Button (`🔓` / `🔒`).
  - Klick wählt aus; `Shift`/`Strg`-Klick erweitert die Mehrfachauswahl.
  - Drag-and-Drop (oder kompakte `↑`/`↓`-Mini-Buttons) zum Ändern der Z-Reihenfolge.
  - Synchronisiert live mit Canvas-Auswahl.
- **Akzeptanzkriterium:** Auch ein komplett hinter einem schwarzen Rechteck verdecktes Element lässt sich in 1 Klick auswählen, entsperren und nach vorn holen.

#### 5A.3 Platzhalter-Chips aus aktiven Seriendaten
- **Dateien:** `src/ui/inspector.js`, `styles.css`
- **Umsetzung:**
  - Unter dem `Inhalt`-Textarea für `text`, `qr` und `barcode` die verfügbaren Feldnamen aus `store.state.records` (und aus bereits verwendeten Platzhaltern der Vorlage via `extractFields`) als klickbare Chips anzeigen: `+ {{artikel}}`, `+ {{nr}}`, `+ {{ort}}`.
  - Klick fügt den Platzhalter direkt an der **aktuellen Cursor-Position** (`selectionStart`/`selectionEnd`) in das Textarea ein und löst `input`/State-Update aus.
- **Mehrwert:** Verhindert Tippfehler bei Platzhaltern (`{{Artiekl}}` vs. `{{artikel}}`) komplett.

#### 5A.4 Gummiband-Auswahl (Marquee-Select)
- **Dateien:** `src/ui/editorCanvas.js`, `styles.css`
- **Umsetzung:**
  - Beim `pointerdown` auf leerer Fläche (kein `hitId`, kein `handle`): erst ab > 4 px Bewegung eine gestrichelte Auswahl-Box (`.marquee`) aufziehen; bei kurzem Klick wie bisher Auswahl aufheben.
  - Beim `pointerup` alle Elemente auswählen, deren `getBounds(el)` die Box schneidet (mit `Shift`: zur bestehenden Auswahl hinzufügen).
  - Tastatur/Undo: Auswahl ändert kein Dokument, also keine Undo-Einträge.

#### 5A.5 QR-Seitenverhältnis sperren & „Auf Etikett einpassen“
- **Dateien:** `src/ui/inspector.js`, `src/ui/editorCanvas.js`
- **Umsetzung:**
  - Für `qr`-Elemente im `Element`-Tab eine Checkbox `Quadratisch halten` (Standard: aktiv bei neuen QR-Codes? Oder ein Button `Quadratisch machen`, damit bestehende Vorlagen unverändert bleiben).
  - Beim Skalieren über Eck-Griffe mit `Shift` (oder aktiver Sperre) das Seitenverhältnis beibehalten.
  - Im `Element`-Tab zwei kleine Hilfsbuttons: `Breite füllen` / `Höhe füllen` (passt Element exakt an die inneren `marginsMm` an).

#### 5A.6 Kopieren & Einfügen (`Strg/Cmd+C`, `Strg/Cmd+V`)
- **Dateien:** `src/ui/editorCanvas.js`, `src/state.js`
- **Umsetzung:**
  - Interner In-Memory-Zwischenspeicher (`clipboardElements`) für ausgewählte Elemente (mit `structuredClone`), sodass `Strg/Cmd+C` / `V` unabhängig von Browser-Clipboard-Berechtigungen funktioniert — und nicht mit normalem Text-Kopieren in Eingabefeldern kollidiert (`!isTextInput(event.target)`!).
  - Beim Einfügen neue eindeutige IDs + gemeinsame neue `groupId` vergeben (Wiederverwendung von `duplicateElements`-Logik!) und um `+2 mm / +2 mm` versetzen.

#### 5A.7 Warnung-zu-Element-Sprung
- **Dateien:** `src/ui/editorCanvas.js`, `src/main.js`
- **Umsetzung:**
  - Wenn `scene.items` Warnungen enthalten, beim Klick auf die Statusbar-Warnung (derzeit Sprung zu `Drucksimulation`) zusätzlich im `Entwurf` die betroffenen Elemente kurz auswählen oder per Klick auf einzelne Warn-Badges im `Serie`-Kontaktbogen das Element im `Entwurf` fokussieren.

---

### Stufe 5B – Mit kleiner, abwärtskompatibler Schema-Erweiterung (`version: 3`)

> **Wichtig:** Alle neuen Felder müssen **optionale Defaults** erhalten, damit bestehende `v1`- und `v2`-Vorlagen (inkl. aller 12 eingebauten Vorlagen und `beispiel-layouts/*.json`) ohne Fehler geladen werden! `validateTemplate` akzeptiert weiterhin `version: 1 | 2 | 3`.

#### 5B.1 Element-Rotation (`rotationDeg`: `0 | 90 | 180 | 270`)
- **Dateien:** `src/model/schema.js`, `src/render/scene.js`, `src/render/svgRenderer.js`, `src/render/printCanvas.js`, `src/ui/inspector.js`, `src/ui/editorCanvas.js`, `tests/render.test.js`, `tests/model.test.js`
- **Umsetzung:**
  - Neues optionales Feld `rotationDeg` (Default `0`, erlaubt `0 | 90 | 180 | 270` — schrittweise 90° hält 1-Bit-Barcodes und Text pixel-scharf ohne matschiges Anti-Aliasing!).
  - Rotation um den Box-Mittelpunkt `(x + w/2, y + h/2)` sowohl in `svgRenderer.js` als auch in `printCanvas.js` anwenden.
  - `getBounds()` / Hit-Areas / Auswahlrahmen / Handles entsprechend anpassen (für 90°/270° Breite/Höhe der Achsen-Bounding-Box tauschen).
  - UI: 4-Wege-Auswahl (`0°`, `90°`, `180°`, `270°`) oder Button `↻ 90°` im `Element`-Tab.
- **Akzeptanzkriterium:** SVG-Vorschau, 1-Bit-Drucksimulation und echter Ausdruck stimmen pixelgenau überein.

#### 5B.2 Invertierter Text (weiß auf schwarz)
- **Dateien:** `src/model/schema.js`, `src/render/svgRenderer.js`, `src/render/printCanvas.js`, `src/ui/inspector.js`, `tests/render.test.js`
- **Umsetzung:**
  - Optionales Bool-Feld `inverted: false` für `text`-Elemente (zeichnet erst ein schwarzes Rechteck über die Textbox, dann den Text in `#ffffff`).
  - Optionales Feld `paddingMm` (z. B. Default `0.5`–`1 mm` bei `inverted: true`) für sauberen schwarzen Rand um den Text.
  - UI: Checkbox `Invertiert (weiß auf schwarz)` im `Element`-Tab.
  - **Mehrwert:** Sofortiger Profi-Look für Überschriften, Fachnummern und Prüf-Kopfzeilen.

#### 5B.3 Optionale Element-Namen (`name`)
- **Dateien:** `src/model/schema.js`, `src/ui/inspector.js`
- **Umsetzung:**
  - Optionales String-Feld `name` für Elemente; wird in der Ebenen-Liste (5A.2) und im `Element`-Header statt technischer IDs wie `text-k8a1b2` angezeigt und ist dort editierbar.

#### 5B.4 Erweiterte Text-Formatierung
- **Dateien:** `src/model/schema.js`, `src/render/textLayout.js`, `src/render/svgRenderer.js`, `src/render/printCanvas.js`, `src/ui/inspector.js`
- **Optionen:**
  - `fontStyle: 'normal' | 'italic'`
  - `underline: boolean`
  - `textTransform: 'none' | 'uppercase' | 'lowercase'`
  - `letterSpacingMm` (bzw. `em`) — besonders hilfreich für kleine Sperrschrift-Typenschilder im Vintage-Look!
- **Achtung:** `textLayout.js` muss `measureText` mit dem echten `italic`-Fontstring und `letterSpacing` berechnen, damit Zeilenumbrüche und `shrink` exakt bleiben.

#### 5B.5 Dynamische Auto-Felder (Datum & laufende Nummer)
- **Dateien:** `src/data/merge.js`, `src/ui/inspector.js`, `src/ui/batchPanel.js`, `src/ui/printerPanel.js`, `tests/data.test.js`
- **Unterstützte System-Platzhalter:**
  - `{{_nr}}` (1-basierter Zähler im Druckjob/Seriendruck, z. B. `1, 2, 3 …`)
  - `{{_nr04}}` (optional 4-stellig mit führenden Nullen: `0001`, `0002` …)
  - `{{_gesamt}}` (Gesamtanzahl im Job)
  - `{{_datum}}` (`TT.MM.JJJJ`), `{{_monat}}` (`MM/JJJJ`), `{{_jahr}}` (`JJJJ`)
- **Wichtig:** Nicht in `extractFields()` als fehlende CSV-Spalte melden, damit keine falschen `Fehlende Felder`-Warnungen erscheinen!

#### 5B.6 Weitere Formen & Linienarten
- **Dateien:** `src/model/schema.js`, `src/render/scene.js`, `src/render/svgRenderer.js`, `src/render/printCanvas.js`, `src/ui/inspector.js`, `index.html`
- **Ideen:**
  - `lineStyle: 'solid' | 'dashed' | 'dotted'` für `line` und `rect`-Rahmen.
  - Neuer Elementtyp `ellipse` (Kreis/Oval — z. B. für runde Prüfmarken oder Hervorhebungen).
  - Optionale Pfeilspitzen (`arrowStart`, `arrowEnd`) bei Linien.

---

### Stufe 5C – Größere Funktionserweiterungen *(eigene Meilensteine)*

#### 5C.1 Visuelle Vorlagen-Galerie & Benutzervorlagen
- **Dateien:** neues Modul `src/ui/templateGallery.js`, `src/data/templates.js`, `src/state.js`, `index.html`, `styles.css`
- **Umsetzung:**
  - Modal-Dialog mit Kacheln inkl. **echt gerenderter Mini-Vorschau** für alle 12 eingebauten Vorlagen, optionalen Beispiel-Layouts (`beispiel-layouts/*.json`) und lokal gespeicherten eigenen Vorlagen (`localStorage`).
  - Filter nach Format (`Alle` | `50 × 30` | `2 × 25 × 30` | `Eigene`).
  - Aktion `Als eigene Vorlage speichern` (mit Name & Löschen/Überschreiben).
  - `Neu ▾`-Menü kann einen direkten Link `Alle Vorlagen (Galerie) …` anbieten.

#### 5C.2 Bild- & Logo-Import (1-Bit & Dithering)
- **Dateien:** `src/model/schema.js`, `src/render/imageDither.js` (neu), `src/render/scene.js`, `src/render/svgRenderer.js`, `src/render/printCanvas.js`, `src/ui/inspector.js`
- **Umsetzung:**
  - Neuer Elementtyp `image` (`src` als Data-URL, `w`, `h`, `mode: 'threshold' | 'floyd-steinberg' | 'atkinson'`, `threshold: 1–254`, `invert: boolean`).
  - Beim Import (PNG/JPG/SVG/WebP) Bild clientseitig auf sinnvolle maximale Druckauflösung (z. B. `max 600 px` längste Kante) herunterskalieren, damit JSON-Dateien und `localStorage` nicht explodieren!
  - SVG-Vorschau zeigt direkt die gerasterte 1-Bit-Vorschau (identisch zum Druckbild).
  - Bei vollem `localStorage` klare Warnung (bestehendes `storageWarning`-System nutzen).

#### 5C.3 Piktogramm- & Symbol-Bibliothek
- **Dateien:** `src/data/symbols.js` (neu), `src/ui/symbolPicker.js` (neu), `src/render/*`
- **Umsetzung:**
  - Kompakte Auswahl lizenzfreier, monochromer Inline-SVG-Pfade (20–40 Stück): z. B. Warndreieck, Blitz/Strom, Recyclingsymbol, Werkzeug, Telefon, E-Mail, Web/Globe, Pfeile, Haken, Kreuz, Zerbrechlich, Vor Nässe schützen, Prüfzeichen.
  - Immer scharf in 1-Bit bei jeder Größe; kann intern als einfacher `svg`-Pfad-Elementtyp (`icon`) gespeichert werden (winzige JSON-Dateien!).

#### 5C.4 Weitere Barcode-Symbologien
- **Dateien:** `src/render/code128.js`, neue Renderer (`ean.js`, `code39.js`, `datamatrix.js` oder schlanke Vendor-Bibliothek prüfen), `src/render/barcodeLayout.js`, `src/model/schema.js`, `src/ui/inspector.js`, `tests/render.test.js`
- **Priorität:**
  1. **EAN-13 / EAN-8** (Standard im Lager/Handel, mit Prüfziffern-Validierung).
  2. **Code 39** (klassische Werkstatt-/Industrie-Kennung).
  3. **DataMatrix** (ideal für sehr kleine Etiketten / `2 × 25 × 30 mm` oder Bauteile, da deutlich kompakter als QR!).

---

## Schritt 6 – Aufräumen, Dokumentation & Qualitätssicherung

Dieser Schritt sollte **nach Abschluss von Schritt 4** (und erneut nach größeren Teilen von Schritt 5) ausgeführt werden:

1. **Hilfe-Dialog & `README.md` aktualisieren:**
   - `src/data/helpContent.js` auf den neuen zweistufigen Header, die 4 Sidebar-Tabs (`Element`, `Etikett`, `Drucken`, `Einstellungen`), das `Neu ▾`-Menü, den Live-`Schwelle`-Slider und alle neuen Werkzeuge abstimmen.
   - Anschließend `npm run docs:sync` ausführen und mit `npm run docs:check` prüfen.
2. **Footer-Logo (`img/LK-Logo.svg`) harmonisieren:**
   - Aktuelles `#3366CC`-Blau mit schwarzer Kontur durch eine einfarbige Variante (passend zu Hell-/Dunkelmodus, z. B. über CSS-Filter oder `currentColor`-Inline-SVG) ersetzen.
3. **`lint`-Script ergänzen (`package.json`):**
   - Zumindest `"lint": "node --check server.js && node --input-type=module -e \"...\""` oder ein schlankes ESLint-Setup hinzufügen, damit `lint_applet` / CI echte Syntax- und Import-Fehler findet.
4. **Tests erweitern:**
   - Unit-Tests für Alignment/Verteilen, Rotation, Schema-v3-Migration (v1/v2 → v3), Auto-Felder (`{{_nr}}`, `{{_datum}}`), Copy/Paste und neue Tooltip-Texte.
   - Bestehende Test-Suite (`npm test`) und `npm run build` nach jedem Teilpaket ausführen.
5. **Visuelle Prüfliste (Hell- & Dunkelmodus):**
   - Viewports prüfen: **390×844** (Smartphone), **768×1024** (Tablet), **1280×720** (Laptop), **1920×1080** (Full HD), **2560×1440** (Ultrawide).
   - Prüfpunkte: Keine Überlappungen im Header (auch mit sichtbarem `Installieren`-Button!), lesbare On-Label-Overlays im Dunkelmodus, flüssiges Ziehen des `Schwelle`-Sliders, funktionierender `Rückgängig`-Button in Toasts, kein horizontales Scrollen in der `Drucken`-Sidebar, Tastatur-Bedienung (`Tab`, `←/→` in Tab-Leisten, `Esc` schließt Menüs/Dialoge).

---

## Empfohlene Reihenfolge (Kurzüberblick)

| Reihenfolge | Paket | Aufwand | Risiko |
| --- | --- | --- | --- |
| 1 | **4.1–4.3** (Mobile App-Leiste, Mobil-Navigation, Touch-Ziele) | Mittel | Niedrig |
| 2 | **4.5–4.8** (Resizable Sidebar, Split-View, Zoom-%, Batch-Feinschliff) | Mittel | Niedrig |
| 3 | **5A.1–5A.3** (Ausrichten, Ebenen-Liste, Platzhalter-Chips) | Mittel | Niedrig |
| 4 | **5A.4–5A.7** (Marquee, QR-Sperre, Copy/Paste, Warnungs-Sprung) | Gering–Mittel | Niedrig |
| 5 | **4.4** (Pinch-to-Zoom, Mausrad-Zoom, Space-Pan) | Mittel | Mittel |
| 6 | **5B.1–5B.5** (Schema v3: Rotation, Invertiert, Namen, Text-Styles, Auto-Felder) | Mittel–Hoch | Mittel |
| 7 | **6** (Hilfe sync, `LK-Logo`, `lint`-Script, Tests, Viewport-Check) | Gering | Niedrig |
| 8 | **5C** (Vorlagen-Galerie, Bild-/Logo-Import, Symbole, weitere Barcodes) | Hoch | Mittel |
