# Spezifikation v2: Schlanker NIIMBOT-Etiketten-Editor (Vanilla JS + `@mmote/niimbluelib`)

> Überarbeitete, technisch verifizierte Fassung auf Basis von `Konzept.md`.  
> Ziel: Eine **ohne Build-Step** im Browser lauffähige, präzise Etiketten-App, deren erste Umsetzung sofort produktiv nutzbar ist.

---

## 1. Architektur & Laufzeitumgebung

### 1.1 Zero-Build-Setup & Secure Context (zwingend)
* **Kein Build-Step, kein Bundler:** Die Anwendung besteht aus statischen Dateien (`index.html`, `styles.css`, ES-Module unter `src/`, lokale Vendor-Dateien unter `vendor/`).
* **Lokaler HTTP-Server erforderlich:** ES-Module (`<script type="module">`) funktionieren wegen CORS nicht über `file://`, und **Web Bluetooth / Web Serial** setzen im Browser zwingend einen **Secure Context** (`http://localhost`, `http://127.0.0.1` oder `https://`) voraus.
  * Start im Projektordner z. B. via `python3 -m http.server 8080` oder `npx serve .` und Aufruf über `http://localhost:8080`.
* **Offline-fähige Abhängigkeiten (`vendor/`):**
  * `@mmote/niimbluelib` als lokale UMD-Datei (`vendor/niimbluelib.min.js`, stellt global `window.niimbluelib` bereit) – alternativ gepinnte CDN-URL mit lokalem Fallback.
  * `qrcode-generator` als lokale UMD/ESM-Datei (`vendor/qrcode.js`) für QR-Codes (liefert direkt eine 2D-Bitmatrix ohne Canvas-Abhängigkeit).
  * **Code 128** als kompaktes, eigenes Pure-JS-Modul (`src/render/code128.js`, ca. 120 Zeilen), das direkt ein Bit-Array `[1, 0, 1, ...]` erzeugt.
  * Dadurch entstehen **keine** CommonJS-/Bundler-Probleme und **100 % Kontrolle** über ganzzahlige Modulbreiten und Quiet Zones.

### 1.2 Projektstruktur
```text
/
├── index.html
├── styles.css
├── vendor/
│   ├── niimbluelib.min.js      # UMD-Build von @mmote/niimbluelib
│   └── qrcode.js               # qrcode-generator (Bitmatrix)
└── src/
    ├── main.js                 # App-Initialisierung & State-Verdrahtung
    ├── state.js                # Zentraler State, Undo/Redo-Stack, LocalStorage
    ├── model/
    │   ├── schema.js           # Default-Vorlagen, Presets, strikte Validierung
    │   └── units.js            # mm <-> px, pt <-> px, 8-px-Alignment
    ├── render/
    │   ├── textLayout.js       # Gemeinsamer Zeilenumbruch & Shrink-Messung
    │   ├── code128.js          # Code-128-Encoder (Bit-Array)
    │   ├── barcodeLayout.js    # Modulberechnung, Quiet Zone, Box-Ausrichtung
    │   ├── svgRenderer.js      # Interaktive Editor-Vorschau (SVG)
    │   └── printCanvas.js      # Druck-Canvas, Kalibrierung & 1-Bit-Binarisierung
    ├── data/
    │   ├── merge.js            # Platzhalter {{feld}} & Validierungs-Warnings
    │   └── csvImport.js        # CSV/TSV-Parser + Spalten-Mapping
    ├── printer/
    │   └── niimbotAdapter.js   # Kapselung von @mmote/niimbluelib & Job-Runner
    └── ui/
        ├── editorCanvas.js     # Drag, Resize, Smart Guides, Nudging
        ├── inspector.js        # Eigenschaften-Seitenleiste
        └── batchPanel.js       # Seriendruck, Kontaktbogen, PNG-Export
```

---

## 2. Einheiten, Rasterung & Hardware-Regeln

### 2.1 Exakte Umrechnungen
* **Millimeter zu Pixel:** `mmToPx(mm, dpi) = Math.round((mm * dpi) / 25.4)`
  * Bei `203 dpi`: `1 mm ≈ 7.992126 px` (`50 mm = 400 px`, `30 mm = 240 px`).
* **Typografie:** `ptToPx(pt, dpi) = (pt * dpi) / 72`
  * Für SVG-Vorschau und Druck-Canvas wird **exakt dieselbe** `ptToPx`-Formel verwendet (SVG arbeitet intern im Koordinatensystem `viewBox="0 0 {widthPx} {heightPx}"` bzw. konsistent skalierten Einheiten).

### 2.2 Druckkopf-Alignment (8-Pixel-Regel)
* NIIMBOT-Protokollpakete erwarten Bilddaten, deren Breite entlang der Druckkopf-Achse ein **Vielfaches von 8 Pixeln** ist (und die maximale Druckkopfbreite `printheadPixels` des Druckers nicht überschreitet).
* **Regel:**
  * Bei `printDirection === "top"` (Standard bei B1/B21/B1 Pro): `canvas.width` auf nächstes Vielfaches von 8 aufrunden (`Math.ceil(wPx / 8) * 8`), falls durch ungerade `mm`-Maße (z. B. `50.5 mm`) kein Vielfaches entsteht. Überzählige Randpixel werden weiß (`#ffffff`) gepaddet.
  * Bei `printDirection === "left"` (z. B. D11/D110): `canvas.height` analog auf ein Vielfaches von 8 ausrichten.

---

## 3. JSON-Datenformat (`template.json`, Version 1)

### 3.1 Beispiel
```json
{
  "version": 1,
  "label": {
    "widthMm": 50,
    "heightMm": 30,
    "cornerRadiusMm": 2,
    "dpi": 203,
    "marginsMm": { "top": 1.5, "right": 1.5, "bottom": 1.5, "left": 1.5 }
  },
  "print": {
    "density": 3,
    "threshold": 128
  },
  "elements": [
    {
      "id": "title",
      "type": "text",
      "groupId": null,
      "x": 2.5,
      "y": 3,
      "w": 45,
      "h": 10,
      "value": "{{titel}}",
      "fontSizePt": 11,
      "fontFamily": "Arial, Helvetica, sans-serif",
      "fontWeight": "bold",
      "align": "left",
      "verticalAlign": "top",
      "lineHeight": 1.2,
      "overflow": "shrink",
      "locked": false
    },
    {
      "id": "border",
      "type": "rect",
      "groupId": null,
      "x": 1,
      "y": 1,
      "w": 48,
      "h": 28,
      "cornerRadiusMm": 1.5,
      "strokeWidthMm": 0.35,
      "strokeAlign": "inside",
      "fill": "none",
      "locked": true
    },
    {
      "id": "divider",
      "type": "line",
      "groupId": null,
      "x1": 2.5,
      "y1": 14,
      "x2": 47.5,
      "y2": 14,
      "strokeWidthMm": 0.25,
      "locked": false
    },
    {
      "id": "code",
      "type": "qr",
      "groupId": null,
      "x": 34,
      "y": 16,
      "w": 12,
      "h": 12,
      "value": "{{nr}}",
      "errorCorrection": "M",
      "quietZoneModules": 2,
      "locked": false
    },
    {
      "id": "ean",
      "type": "barcode",
      "groupId": null,
      "x": 2.5,
      "y": 16,
      "w": 30,
      "h": 11,
      "value": "{{nr}}",
      "symbology": "code128",
      "quietZoneModules": 10,
      "showText": true,
      "locked": false
    }
  ]
}
```

### 3.2 Strikte Import-Validierung (`schema.js`)
Beim Import einer `.json`-Vorlage wird jedes Feld geprüft; bei Fehlern wird der Import mit präziser Fehlermeldung abgelehnt:
* `version`: Ganzzahl `>= 1` (aktuell unterstützt: `1`).
* `label`: `widthMm > 0`, `heightMm > 0`, `cornerRadiusMm >= 0` (Default `0`), `dpi` positive Ganzzahl (Default `203`), `marginsMm` mit nicht-negativen Zahlen `{ top, right, bottom, left }`.
* `print`: `density` Ganzzahl `1..5` (Default `3`), `threshold` Ganzzahl `1..254` (Default `128`).
* `elements`: Array von Objekten mit eindeutiger `id` (String, nicht leer), optionalem `groupId` (`string | null`), optionalem `locked` (`boolean`, Default `false`) und gültigem `type`:
  * `text`: `x, y, w > 0, h > 0`, `value` (String), `fontSizePt > 0`, `fontFamily` (String), `fontWeight` (`"normal" | "bold"`, Default `"normal"`), `align` (`"left" | "center" | "right"`), `verticalAlign` (`"top" | "middle" | "bottom"`, Default `"top"`), `lineHeight` (`>= 0.8`, Default `1.2`), `overflow` (`"clip" | "wrap" | "shrink" | "warn"`).
  * `rect`: `x, y, w > 0, h > 0`, `cornerRadiusMm >= 0` (Default `0`), `strokeWidthMm >= 0`, `strokeAlign` (`"center" | "inside" | "outside"`), `fill` (`"none" | "black" | "white"`).
  * `line`: `x1, y1, x2, y2`, `strokeWidthMm > 0`.
  * `qr`: `x, y, w > 0, h > 0`, `value` (String), `errorCorrection` (`"L" | "M" | "Q" | "H"`, Default `"M"`), `quietZoneModules` (Ganzzahl `>= 0`, Default `2`).
  * `barcode`: `x, y, w > 0, h > 0`, `value` (String), `symbology` (`"code128"`), `quietZoneModules` (Ganzzahl `>= 0`, Default `10`), `showText` (`boolean`, Default `true`).

---

## 4. Konsistentes Rendering (SVG-Vorschau & 1-Bit-Druck-Canvas)

### 4.1 Text-Layout (`textLayout.js`)
SVG `<text>` bricht nicht selbstständig um. Deshalb berechnet **ein gemeinsames Modul** für SVG **und** Canvas die exakten Zeilen und die effektive Schriftgröße:
* Messung über ein gemeinsames Offscreen-Canvas (`ctx.font = "${fontWeight} ${fontSizePx}px ${fontFamily}"`, `ctx.measureText()`).
* **Schriftketten:** Verwendet primär plattformübergreifend verfügbare Sans/Mono-Fallbacks (`"Arial, Helvetica, sans-serif"` bzw. `"Courier New, monospace"`), um Abweichungen bei fehlenden Webfonts zu vermeiden.
* **Overflow-Verhalten:**
  * `clip`: Einzeilig/mehrzeilig innerhalb `w × h`, Überstand wird per `clipPath` (SVG) bzw. `ctx.clip()` (Canvas) abgeschnitten.
  * `wrap`: Wortumbruch an Leerzeichen (Fallback: Zeichenumbruch bei überlangen Wörtern) bis `h`.
  * `shrink`: Startet bei `fontSizePt` und reduziert schrittweise (z. B. `0.5 pt` bis Minimum `4 pt`), bis der umbrochene Text vollständig in `w × h` passt.
  * `warn`: Rendert wie `clip`/`wrap`, setzt aber `hasOverflow = true` für das UI-Warn-Badge.
* Beide Renderer zeichnen jede berechnete Zeile explizit an `(lineX, lineY)` (in SVG über `<tspan x=... y=...>`, im Canvas über `ctx.fillText`).

### 4.2 Rechteck-Geometrie (`strokeAlign`)
Da weder SVG noch HTML5-Canvas `strokeAlign: "inside" | "outside"` nativ unterstützen, wird die Zeichengeometrie explizit umgerechnet (`sw = strokeWidthPx`):
* `center`: Rechteck `(x, y, w, h)`, Radius `r`.
* `inside`: Rechteck `(x + sw/2, y + sw/2, max(0, w - sw), max(0, h - sw))`, Radius `max(0, r - sw/2)`.
* `outside`: Rechteck `(x - sw/2, y - sw/2, w + sw, h + sw)`, Radius `r + sw/2`.
* `cornerRadiusMm` wird stets auf `<= min(w, h) / 2` geklemmt.

### 4.3 Barcodes & QR-Codes mit ganzzahliger Modulbreite
* **Kein separater `barcodeThreshold` nötig:** Barcodes und QR-Codes werden im Druck-Canvas **pixel-exakt** ohne Anti-Aliasing gezeichnet (`#000000` auf `#ffffff` mit ganzzahligen Pixel-Koordinaten). Damit sind alle Module bereits rein 1-Bit (0 oder 255) und werden von jedem Schwellenwert `1..254` unverändert übernommen.
* **Berechnung (`barcodeLayout.js`):**
  * **QR-Code:** Matrixgröße `N × N` Module + `2 * quietZoneModules`. Gesamteinheiten `total = N + 2 * quietZoneModules`.  
    `modulePx = Math.floor(Math.min(wPx, hPx) / total)`.
  * **Code 128:** Bit-Array der Länge `M` + `2 * quietZoneModules`.  
    `modulePx = Math.floor(wPx / (M + 2 * quietZoneModules))`.
  * Ist `modulePx < 1`, wird `isUnreadable = true` markiert (UI zeigt Warnung „Code zu klein für Ziel-DPI“).
  * Der Code wird innerhalb der Box `(xPx, yPx, wPx, hPx)` zentriert gezeichnet.
  * Bei `barcode` mit `showText: true` wird im unteren Bereich der Box (z. B. `20 %` Höhe bzw. mind. `8 pt` bis `10 pt`) der Klartext über `textLayout.js` zentriert gerendert.

### 4.4 Kalibrierung & 1-Bit-Binarisierung (`printCanvas.js`)
1. **Reihenfolge auf dem Druck-Canvas:**
   * Weißer Hintergrund (`#ffffff`).
   * **Kalibrierungs-Transformation:**
     * `offsetXMm`, `offsetYMm` werden in Ganzzahl-Pixel umgerechnet (`dx = mmToPx(offsetXMm, dpi)`).
     * **Fast-Path:** Wenn `rotationDeg === 0` und `scaleX === 1` und `scaleY === 1`, wird nur per Ganzzahl-Translation verschoben (keine Subpixel-Verzerrung bei Barcodes/QR-Codes).
     * Bei abweichender Rotation/Skalierung wird die Canvas-Transformationsmatrix vor dem Zeichnen angewendet.
   * Zeichnen aller Vektor-/Text-Elemente.
   * **Binarisierung:** `getImageData()` iteriert über alle Pixel; Luminanz `L = 0.299*R + 0.587*G + 0.114*B`. Ist `L < print.threshold` → `#000000`, sonst `#ffffff` (hartes 1-Bit ohne Dithering).
   * Pixel-exakte Barcodes/QR-Codes bleiben durch ihre reinen 0/255-Werte gestochen scharf.
2. **Drucksimulation im UI:**
   * Schaltet die Vorschau zwischen der scharfen SVG-Arbeitsfläche und dem gerenderten, binarisierten Druck-Canvas (inkl. Stanzkontur / `cornerRadiusMm` und `marginsMm`-Warnoverlay) um.

---

## 5. Editor, Seriendruck & Datenimport

### 5.1 Editor-Interaktion
* **Werkzeuge:** Text, Rechteck, Linie, QR-Code, Code-128-Barcode hinzufügen, duplizieren, löschen.
* **Maus-Interaktion:** Verschieben und Skalieren über 8/4-Punkt-Handles mit konfigurierbarem Grid-Snap (z. B. `0.5 mm`) und Smart Guides (Mittelachsen & Kanten anderer Elemente).
* **Tastatur:** Pfeiltasten nudgen um `0.1 mm` (`Shift` + Pfeil = `1.0 mm`); `Strg/Cmd+Z` und `Strg/Cmd+Y` / `Cmd+Shift+Z` steuern den JSON-Snapshot-History-Stack (z. B. max. 50 Schritte).
* **Gruppierung & Sperren:** `locked: true` blockiert Drag/Resize/Nudging; `groupId` erlaubt gemeinsames Verschieben/Auswählen.
* **Textbearbeitung:** Doppelklick auf Textelement fokussiert das Textfeld im Inspector (kein fehleranfälliges Inline-SVG-Editing).

### 5.2 Platzhalter, Datensätze & CSV/TSV-Import
* **Platzhalter-Auflösung (`merge.js`):**
  * Syntax `{{feldname}}`.
  * Fehlt `feldname` im Datensatz oder ist `null`/`undefined`, wird **ein leerer String `""`** gerendert (niemals wörtlich `"{{feldname}}"`) und ein Warn-Flag `missingFields` für diesen Datensatz gesetzt.
* **Datenquellen:**
  * Direkter JSON-Array-Import (`[{ "titel": "M3x12", "nr": "A-01" }]`).
  * CSV/TSV-Import (`csvImport.js`) mit automatischer Trennzeichen-Erkennung (`,`, `;`, `\t`), Quote-Handling (`"..."`), Kopfzeilen-Erkennung und Mapping auf die erkannten `{{platzhalter}}` der Vorlage.
* **Kontaktbogen & Export:**
  * Grid-Vorschau aller Datensätze (gerendert im gewählten Modus: Layout oder 1-Bit-Simulation), mit Checkbox pro Etikett und Warn-Badges (`overflow`, `missingFields`, `quietZone`/`modulePx < 1`).
  * **PNG-Export:** Rendert alle ausgewählten Etiketten in ein mehrspaltiges Übersichts-Canvas und lädt es als `.png` herunter.

---

## 6. Drucker-Anbindung (`@mmote/niimbluelib`) & Job-Steuerung

### 6.1 Verbindungsaufbau & Hardware-Erkennung (`niimbotAdapter.js`)
* **Browser-Check:** Prüfung via `NiimbotBluetoothClient.isAvailable()` und `NiimbotSerialClient.isAvailable()` inkl. Hinweis, falls kein Secure Context (`localhost`/`https`) vorliegt.
* **Transport-Wahl:** Web Bluetooth (Standard) oder Web Serial (USB).
* **Nach `await client.connect()`:**
  * Automatische Task-Erkennung über `client.getPrintTaskType()` (mit manuellem Dropdown-Override über `niimbluelib.printTaskNames`, z. B. `"B1"`, `"B21_V1"`, `"D110"`).
  * Modell-Metadaten über `client.getModelMetadata()` auslesen (liefert i. d. R. `printDirection` `"top" | "left"`, `printheadPixels`, `dpi`).
  * Optionale Status-Abfrage (`fetchPrinterInfo`, `fetchRfidInfo`, `heartbeat`-Events) strikt in `try/catch` (Graceful Degradation bei Fremdrollen ohne RFID).

### 6.2 Korrekter Druck-Ablauf pro Job
Für einen Drucklauf über `N` ausgewählte Etiketten (mit je `copies >= 1`):
```js
const printTaskType = selectedTaskType || client.getPrintTaskType() || "B1";
const printDirection = modelMeta?.printDirection || "top";
const totalPages = itemsToPrint.reduce((sum, item) => sum + item.copies, 0);

const printTask = client.protocol.newPrintTask(printTaskType, {
  totalPages,
  density: template.print.density,       // 1..5
  pageColor: niimbluelib.PageColorType.SingleColor,
  statusPollIntervalMs: 100,
  statusTimeoutMs: 8000
});

try {
  await printTask.printInit();

  for (let i = 0; i < itemsToPrint.length; i++) {
    if (jobAborted) break;

    const canvas = renderPrintCanvas(template, itemsToPrint[i].data, calibration, printDirection);
    const encoded = niimbluelib.ImageEncoder.encodeCanvas(
      canvas,
      niimbluelib.PageColorType.SingleColor,
      printDirection
    );

    await printTask.printPage(encoded, itemsToPrint[i].copies);
    await printTask.waitForPageFinished();
    // Job-Log aktualisieren: jobId, pageIndex, sentQuantity
  }

  if (!jobAborted) {
    await printTask.waitForFinished();
  }
} finally {
  await printTask.printEnd();
}
```
* **Wichtige Korrekturen gegenüber v1:**
  * `printInit()` erhält **keine** Parameter; `totalPages`, `density` und `pageColor` gehören in `newPrintTask(type, options)`.
  * `ImageEncoder.encodeCanvas(canvas, pageColor, printDirection)` erhält `PageColorType` und `printDirection`.
  * `waitForPageFinished()` wird nach jedem `printPage()` aufgerufen; `waitForFinished()` am Job-Ende; `printEnd()` immer im `finally`.
* **Job-Protokoll & Retry:**
  * Jede gedruckte Seite aktualisiert ein strukturiertes Job-Log (`jobId`, `pageIndex`, `sentQuantity`, `status`).
  * Bei Fehler oder Pause kann der Nutzer gezielt „Fehlgeschlagenes Etikett wiederholen“ oder „Ab nächstem Etikett fortsetzen“ wählen.

---

## 7. Kalibrierung & Testdruck
* **Kalibrierungs-Generator:** Erzeugt programmatisch ein Test-Canvas in aktueller Etikettengröße mit Fadenkreuz, `1 mm`-Randmarkierungen und `0 / 5 / 10 mm`-Skala.
* **Korrekturprofil:** Gespeichert in `localStorage` unter Profil-Key (z. B. `printerModel + widthMm x heightMm`): `offsetXMm`, `offsetYMm`, `rotationDeg`, `scaleX`, `scaleY`.
* Die `.json`-Vorlage bleibt stets frei von druckerspezifischen Korrekturwerten.

---

## 8. Umsetzungs-Reihenfolge (damit Version 1 sofort funktioniert)

1. **Meilenstein 1 – Lauffähiger Kern (MVP, sofort druckfähig):**
   * Statisches ES-Module-Setup + `vendor/niimbluelib.min.js` + `vendor/qrcode.js` + `code128.js`.
   * JSON-Schema-Validator, Presets (`50×30 mm`, `40×30 mm`, `30×20 mm`), Undo/Redo.
   * SVG-Editor (Hinzufügen, Drag/Resize, Grid-Snap, Nudging, Inspector-Seitenleiste).
   * Gemeinsames `textLayout.js`, `barcodeLayout.js` und `printCanvas.js` inkl. 1-Bit-Vorschau.
   * Echter Druck via `niimbotAdapter.js` (Web Bluetooth & Web Serial) + Kalibrierungs-Testdruck.
2. **Meilenstein 2 – Seriendruck & Komfort:**
   * JSON-Array- und CSV/TSV-Import mit Spalten-Mapping.
   * Kontaktbogen-Grid mit Checkboxen, Warn-Badges und PNG-Export.
   * Job-Protokoll mit Pause/Abbruch/Retry-Fortsetzung.
   * Smart Guides und Element-Gruppierung (`groupId`).
