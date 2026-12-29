# Spezifikation: Schlanker NIIMBOT-Etiketten-Editor (Vanilla JS + `@mmote/niimbluelib`)

## 1. Zielsetzung & Architektur
Entwicklung einer lokalen Browser-Anwendung ohne Fabric.js, ohne Cloud-Zwang und ohne Build-Step-Abhängigkeit. Die Anwendung dient der präzisen Gestaltung, Vorschau und Serienausgabe von Thermodruck-Etiketten (insbesondere NIIMBOT B1 / B2-Reihe, `203 dpi`).

* **Drucker-Anbindung:** `@mmote/niimbluelib` über Web Bluetooth (Standard für Chrome/Edge) sowie optional Web Serial (USB), sofern das gewählte Druckermodell und der Browser die Schnittstelle unterstützen.
* **Single Source of Truth:** Dokumentiertes, menschenlesbares JSON-Datenmodell mit allen Layout-Einheiten in **Millimetern (`mm`)**.
* **Rendering-Schicht:**
  * Live-Bearbeitung und interaktive Auswahl über **SVG**.
  * Druckausgabe über ein verstecktes **HTML5-Canvas** im exakten Zielraster (`label.dpi`, Standard `203 dpi`).
* **Exakte Raster-Umrechnung:**
  * Millimeter zu Pixel: `px = Math.round(mm * dpi / 25.4)`.
  * Bei `203 dpi` entspricht `1 mm` exakt `203 / 25.4 ≈ 7,992126 px` (`8 px/mm` dient nur als grober Richtwert).
  * Typografie-Umrechnung: `1 pt = 1/72 Zoll = 25,4 / 72 mm ≈ 0,352778 mm`. Für SVG und Canvas gilt dieselbe Formel: `fontSizePx = (fontSizePt * dpi) / 72`.

---

## 2. Funktionale Anforderungen

### 2.1 Vorlagen-Verwaltung & Validierung (JSON)
* Speichern, Laden, Exportieren und Importieren (Datei-Dialog & Drag-and-Drop) von `.json`-Vorlagen.
* **Externe Erstellbarkeit:** Strukturiertes, klar dokumentiertes JSON-Schema, das auch per Skript oder Texteditor erzeugt werden kann.
* **Strikte Import-Validierung:**
  * `version`: Ganzzahl `>= 1`.
  * `label.widthMm > 0`, `label.heightMm > 0` und `label.dpi` als positive Ganzzahl (Standard `203`).
  * `elements`: Array mit eindeutiger `id`, gültigem `type` und `type`-spezifischen Pflichtfeldern:
    * `text`: `x`, `y`, `w`, `h`, `value`, `fontSizePt`, `fontFamily`, `align`, `overflow`.
    * `rect`: `x`, `y`, `w`, `h`, `strokeWidthMm`, `strokeAlign` (`center` | `inside` | `outside`), `fill`.
    * `line`: `x1`, `y1`, `x2`, `y2`, `strokeWidthMm`.
    * `barcode` / `qr`: `x`, `y`, `w`, `h`, `value`, `symbology`, `quietZoneModules`.
* **Vorlagen-Bibliothek:** Voreinstellungen für gängige Rollenmaße (z. B. `50 × 30 mm`), inklusive optionaler Sperre für Seitenverhältnis und Druckränder (`marginsMm`).

### 2.2 Editor & Interaktion (UX)
* **Elementtypen:** Textfelder (inkl. Platzhalter `{{feld}}`), Rechtecke/Rahmen, Linien sowie Barcodes/QR-Codes.
* **Präzise Interaktion:**
  * Flüssiges Verschieben und Skalieren per Maus.
  * **Snapping:** Einrasten an einem konfigurierbaren Raster (z. B. `0,5 mm`) sowie an Mittelachsen und Kanten anderer Elemente mit sichtbaren Hilfslinien (*Smart Guides*).
  * **Pfeiltasten-Nudging:** Schrittweite `0,1 mm`, mit `Shift` `1,0 mm`.
  * **Gruppierung & Sperren:** Elemente lassen sich über `groupId` gruppieren und über `locked: true` gegen versehentliches Verschieben sperren.
  * **Seitenleiste:** Direkte Zahlenfelder für Geometrie (`mm`), Schriftgröße (`pt`), Schnitt, Ausrichtung, Linienbreite (`mm`), Eckenradius (`mm`) und Overflow-Verhalten.
* **Textbearbeitung:** Direkte Eingabe per Doppelklick oder über ein fokussiertes Eingabefeld in der Seitenleiste (kein direktes Canvas-Text-Editing).
* **Typografie- & Layout-Konsistenz:**
  * Einheitliche Schriftmessung: Zeilenumbrüche und automatische Schriftverkleinerung (`shrink`) werden über eine gemeinsame Canvas-Messfunktion (`measureText`) berechnet.
  * Definierte System-Fallback-Schriftketten, damit SVG-Vorschau und Canvas-Render identische Zeilenumbrüche erzeugen.
* **History:** Zuverlässiges `Undo` / `Redo` (`Strg/Cmd+Z`) über einen JSON-Snapshot-Stack.

### 2.3 Seriendruck, Datenimport & Gesamtübersicht
* **Datenquellen:** Kombination einer Vorlage mit einem **JSON-Datensatz-Array** (z. B. `[{ "titel": "M3x12", "nr": "A-01" }]`).
* **CSV/TSV-Import:** Direkter Import aus Tabellenkalkulationen inklusive Trennzeichen-Erkennung, Spalten-Mapping auf Platzhalter und Vorschau der ersten Zeilen.
* **Vollständige Raster-Vorschau (Kontaktbogen):** Gleichzeitige Anzeige aller erzeugten Etiketten im Grid statt reinem Durchblättern.
* **Export ohne Papierverbrauch:** Download des Kontaktbogens als **PNG-Datei** (Standard) zur Layout-Prüfung ohne Build-Step oder externe PDF-Bibliothek.
* **Prüfung & Auto-Fit:**
  * Auswahl einzelner Etiketten per Checkbox für den Drucklauf.
  * **Overflow-Strategien pro Textfeld:** Abschneiden (`clip`), Zeilenumbruch (`wrap`), automatische Schriftverkleinerung (`shrink`) oder Warn-Badge (`warn`).
  * Visuelle Markierung bei Textüberlauf, fehlenden Platzhalter-Werten oder verletzten Ruhezonen bei Codes.
* **Job-Steuerung:**
  * Fortschrittsanzeige über alle Etiketten.
  * Pause/Abbruch mit sauberer Protokollierung (`jobId`, `pageIndex`, `sentQuantity`, letzter Gerätestatus).
  * Konfigurierbare Retry-Logik: fehlgeschlagenen Eintrag erneut senden oder ab Folge-Eintrag fortsetzen.

### 2.4 Realistische Vorschau (Form & Druckqualität)
* **Etikettenform:** Darstellung mit konfigurierbarem Eckenradius (`cornerRadiusMm`) und optionalem Stanzrand.
* **Vorschau-Modi:** Umschaltbar zwischen scharfer **Layout-Ansicht (SVG)** und **Drucksimulation** (Ziel-DPI-Pixelraster mit angewendetem 1-Bit-Schwellenwert).
* **Warnhinweise:** Optische Hinweise bei Unterschreitung von `marginsMm`, kritisch dünnen Schrift- oder Linienstärken sowie verletzten Barcode-/QR-Ruhezonen (*Quiet Zones*).

### 2.5 Druckausrichtung & Kalibrierung
* **Kalibrierungs-Testdruck:** Generierung eines Testetiketts mit Fadenkreuz, Randmarken und Millimeter-Skala.
* **Korrekturprofil:** Eingabe und lokale Speicherung (`localStorage`) von `offsetXMm`, `offsetYMm` sowie optional `rotationDeg` und `scaleX` / `scaleY` pro Drucker/Etikettenrolle.
* **Entkoppelte Anwendung:**
  * Transformationen (`offset`, `rotationDeg`, `scaleX`, `scaleY`) werden erst beim Rendern auf das Druck-Canvas **vor** der 1-Bit-Binarisierung angewendet.
  * Die `.json`-Vorlage bleibt unverändert.

### 2.6 Scharfer 1-Bit-Thermodruck & Protokoll-Absicherung
* **Exakte Rasterung:** Konvertierung der Millimeter-Koordinaten auf `label.dpi` (`Math.round(mm * dpi / 25.4)`).
* **Differenzierte Binarisierung:**
  * Anpassbarer **Threshold** (`threshold`) ohne Dithering/Anti-Aliasing für scharfe Schriften und Linien.
  * Getrennter Schwellenwert (`barcodeThreshold`) für Barcodes und QR-Codes.
  * Für Barcodes und QR-Codes werden nur **ganzzahlige Modulbreiten** im Zielraster gerendert, um unscharfe Kanten zu vermeiden.
* **Vorab-Prüfung & Hardware-Abstraktion:**
  * Prüfung auf Browser-Unterstützung (Web Bluetooth / Web Serial).
  * Optionale Abfrage von Akku- und Rollenstatus, **nur sofern** das verbundene Gerät diese API unterstützt (Graceful Degradation).
* **Protokoll-Ablauf (`@mmote/niimbluelib`):**
  1. Transport verbinden und passenden `PrintTask` für das jeweilige Druckermodell wählen.
  2. `printInit()` aufrufen (Druckdichte, Etikettentyp, `totalPages`).
  3. Canvas mit `ImageEncoder.encodeCanvas()` kodieren.
  4. `printPage(encodedImage, quantity)` ausführen und mit `waitForFinished()` auf den physischen Abschluss warten. Bei Mehrfachexemplaren wird definiert, ob `quantity` geräteseitig oder als Einzeldruck-Schleife gesendet wird.
  5. Bei Abbruch nach `printPage()` den aktuellen Job-Zustand (`jobId`, `pageIndex`, `sentQuantity`) sauber protokollieren.
  6. Im `finally`-Block sauber mit `printEnd()` abschließen.

---

## 3. JSON-Datenformat (`template.json`)

```json
{
  "version": 1,
  "label": {
    "widthMm": 50,
    "heightMm": 30,
    "cornerRadiusMm": 2,
    "dpi": 203,
    "marginsMm": {
      "top": 1.5,
      "right": 1.5,
      "bottom": 1.5,
      "left": 1.5
    }
  },
  "print": {
    "density": 3,
    "threshold": 128,
    "barcodeThreshold": 160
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
      "fontFamily": "Inter, system-ui, -apple-system, sans-serif",
      "fontWeight": "bold",
      "align": "left",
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
      "symbology": "qr",
      "errorCorrection": "M",
      "quietZoneModules": 2,
      "locked": false
    }
  ]
}