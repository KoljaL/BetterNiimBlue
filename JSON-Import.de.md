# JSON-Import: Vorlagen und Datensätze

[English](./JSON-Import.md) · **Deutsch**

JSON-Dateien lassen sich oben über **Öffnen** als Etikettenvorlage laden; eine
Datensatzliste importierst du dagegen im Reiter **Serie** über **Daten importieren (CSV/TSV/JSON) …**
oder das Einfügefeld. Eine `.json`-Datei kann auch ins Fenster gezogen werden:
Ein Objekt (`{...}`) wird als Vorlage, ein Array (`[...]`) als Datensatzliste
erkannt. Der Knopf **Öffnen** erwartet immer eine Vorlage.

Diese Referenz beschreibt das aktuell implementierte Format für Menschen und
LLMs. Es gibt **zwei getrennte Formate**:

| Datei | Wurzel | Zweck | Import |
| --- | --- | --- | --- |
| Vorlage | Objekt `{ ... }` | Etikettengröße, Druckeinstellungen und Elemente | Oben **Öffnen**, oder `.json` per Drag-and-Drop |
| Datensätze | Array `[ ... ]` | Werte für die Platzhalter einer Vorlage | **Serie** → **Daten importieren (CSV/TSV/JSON) …**, Einfügefeld oder Drag-and-Drop |

## Inhaltsverzeichnis

- [Schnellstart für Menschen und LLMs](#schnellstart-für-menschen-und-llms)
- [Vorlagenformat](#vorlagenformat)
  - [Vollständiges Beispiel](#vollständiges-beispiel)
  - [Grundregeln](#grundregeln)
  - [Wurzelobjekt](#wurzelobjekt)
  - [`layout`](#layout)
  - [`label`](#label)
  - [`print`](#print)
  - [Gemeinsame Elementfelder](#gemeinsame-elementfelder)
  - [`text`](#text)
  - [`rect`](#rect)
  - [`line`](#line)
  - [`ellipse`](#ellipse)
  - [`qr`](#qr)
  - [`barcode`](#barcode)
  - [`svg`](#svg)
- [Datensatzformat und Platzhalter](#datensatzformat-und-platzhalter)
  - [Beispiel](#beispiel)
  - [System-Platzhalter für Serien](#system-platzhalter-für-serien)
- [Checkliste vor dem Import](#checkliste-vor-dem-import)

## Schnellstart für Menschen und LLMs

Für eine einfache Vorlage genügt dieses gültige Minimalbeispiel. Als
`vorlage.json` speichern und oben über **Öffnen** importieren:

```json
{
  "label": {
    "widthMm": 50,
    "heightMm": 30,
    "marginsMm": { "top": 1, "right": 1, "bottom": 1, "left": 1 }
  },
  "elements": [
    {
      "id": "titel",
      "type": "text",
      "x": 2,
      "y": 2,
      "w": 46,
      "h": 8,
      "value": "{{titel}}",
      "fontSizePt": 11,
      "fontFamily": "Arial, Helvetica, sans-serif",
      "align": "left",
      "overflow": "shrink",
      "textColor": "black",
      "background": "none"
    }
  ]
}
```

Die Vorlage nutzt einen Platzhalter namens `titel`. Als `daten.json` speichern
und im Reiter **Serie** über **Daten importieren (CSV/TSV/JSON) …** laden:

```json
[
  { "titel": "Schraube M4" },
  { "titel": "Mutter M4" }
]
```

In einer Vorlage für eine Serie kannst du zusätzlich System-Platzhalter
verwenden. Steht zum Beispiel `{{_nr04}}/{{_gesamt}}` im Text, erhalten zwei
Seriendatensätze der Reihe nach `0001/2` und `0002/2`. Diese Nummerierung
bezieht sich auf die ausgegebenen Etiketten, einschließlich zusätzlicher
Kopien. Die System-Platzhalter und ihr Format sind im Abschnitt
[Datensatzformat und Platzhalter](#datensatzformat-und-platzhalter) aufgeführt.

Für LLM-generierte Vorlagen: Das Minimalbeispiel ist ein gültiger Ausgangspunkt;
alle Pflichtfelder und erlaubten Werte stehen in den folgenden Tabellen.
Eigenschaftsnamen und Groß-/Kleinschreibung exakt übernehmen. Zahlen wie
Etikettenmaße sind JSON-Zahlen, keine Strings.

Dateien als UTF-8 und gültiges JSON speichern: doppelte Anführungszeichen,
keine Kommentare, keine abschließenden Kommas, Zahlen ohne Anführungszeichen
und Dezimalpunkt statt Dezimalkomma. Ein UTF-8-BOM am Dateianfang ist erlaubt.

## Vorlagenformat

### Vollständiges Beispiel

Als `vorlage.json` speichern. Es zeigt alle unterstützten Elementtypen und
passt zu den Beispieldatensätzen weiter unten:

```json
{
  "label": {
    "widthMm": 50,
    "heightMm": 30,
    "cornerRadiusMm": 2,
    "dpi": 203,
    "marginsMm": { "top": 1, "right": 1, "bottom": 1, "left": 1 }
  },
  "print": { "density": 3, "threshold": 128 },
  "elements": [
    {
      "id": "rahmen",
      "type": "rect",
      "rotationDeg": 0,
      "name": "",
      "x": 1, "y": 1, "w": 48, "h": 28,
      "cornerRadiusMm": 1.5,
      "strokeWidthMm": 0.35,
      "strokeAlign": "inside",
      "strokeColor": "black",
      "fill": "none",
      "lineStyle": "solid",
      "locked": true
    },
    {
      "id": "titel",
      "type": "text",
      "rotationDeg": 0,
      "name": "",
      "groupId": "inhalt",
      "x": 3, "y": 3, "w": 44, "h": 8,
      "value": "{{titel}}",
      "fontSizePt": 11,
      "fontFamily": "Arial, Helvetica, sans-serif",
      "fontWeight": "bold",
      "fontStyle": "normal",
      "underline": false,
      "textTransform": "none",
      "letterSpacingMm": 0,
      "align": "left",
      "verticalAlign": "middle",
      "lineHeight": 1.2,
      "overflow": "shrink",
      "textColor": "black",
      "background": "none",
      "paddingMm": 0.5
    },
    {
      "id": "trennlinie",
      "type": "line",
      "rotationDeg": 0,
      "name": "",
      "x1": 3, "y1": 12, "x2": 47, "y2": 12,
      "strokeWidthMm": 0.25,
      "strokeColor": "black",
      "lineStyle": "solid"
    },
    {
      "id": "barcode",
      "type": "barcode",
      "rotationDeg": 0,
      "name": "",
      "groupId": "inhalt",
      "x": 3, "y": 15, "w": 28, "h": 11,
      "value": "{{nr}}",
      "symbology": "code128",
      "quietZoneModules": 10,
      "showText": true
    },
    {
      "id": "qr",
      "type": "qr",
      "rotationDeg": 0,
      "name": "",
      "groupId": "inhalt",
      "x": 34, "y": 15, "w": 12, "h": 12,
      "value": "{{nr}}",
      "errorCorrection": "M",
      "quietZoneModules": 2
    }
  ]
}
```

### Grundregeln

- Die Wurzel muss ein Objekt sein. Die Eigenschaften heißen exakt wie in den
  Tabellen; Groß- und Kleinschreibung ist wichtig.
- **Pflicht** bedeutet: Die Eigenschaft muss vorhanden sein. **Standard**
  bedeutet: Der Wert wird nur beim Weglassen eingesetzt; `null` ist kein
  Ersatz dafür, außer bei `groupId`.
- Zahlen müssen endliche JSON-Zahlen sein; Ganzzahlen dürfen keine Nachkommastellen
  haben. Längen und Koordinaten sind in Millimetern, Schriftgrößen in Punkt (pt).
- Nicht aufgeführte Eigenschaften werden beim Import verworfen. Es gibt keine
  weiteren Elementtypen wie Rasterbild, EAN oder ein eigenes Gruppenobjekt.
  Für Vektorgrafiken und Symbole steht ausschließlich `svg` zur Verfügung.
- Die Prüfung sammelt Fehler mit Feldpfaden und lehnt die gesamte Vorlage ab.
  Alte Vorlagen werden bewusst **nicht** migriert: Ein vorhandenes `version`-Feld
  oder `inverted` bei Textelementen führt zu einer Fehlermeldung, und die
  erforderlichen Farb- und Hintergrundfelder müssen explizit angegeben werden.
  Sie prüft nicht, ob Elemente im Etikett liegen oder Codes tatsächlich lesbar
  sind. Vorschau und Probedruck prüfen.

### Wurzelobjekt

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `label` | Pflicht | Objekt mit Etikettenmaßen und Rändern. |
| `print` | optional, siehe unten | Objekt mit Druckeinstellungen. |
| `elements` | Pflicht | Array von Elementobjekten; `[]` ist erlaubt. Die Reihenfolge ist die Zeichenreihenfolge: spätere Elemente liegen über früheren. |
| `layout` | optional | Mehrfachanordnung mit Trägermaßen und Raster; Standard ist `mode: "single"`. |

> **Bewusste Inkompatibilität:** Das Wurzelfeld `version` ist entfallen. Es
> gibt nur noch ein gemeinsames Vorlagenformat ohne automatische Migration oder
> Legacy-Rastermodus. Alte Dateien mit `version` oder Text-`inverted` werden
> beim Import mit einer Fehlermeldung abgelehnt.

### `layout`

Für die normale Einzettel-Druckseite bleibt `layout` auf
`{ "mode": "single" }`. Mehrere Etiketten pro Trägerfläche werden mit
`mode: "multiple"` angegeben:

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `carrierWidthMm` | `50` | Trägerbreite in Millimetern. |
| `carrierHeightMm` | `30` | Trägerhöhe in Millimetern. |
| `rows` | `1` | Ganzzahl 1–100 der Rasterreihen. |
| `columns` | `1` | Ganzzahl 1–100 der Rasterspalten. |
| `rotationDeg` | `0` | Entwurfsausrichtung: `0` oder `90`. |
| `gapXmm` | `0` | Horizontaler Abstand zwischen Platzkanten. |
| `gapYmm` | `0` | Vertikaler Abstand zwischen Platzkanten. |
| `margin` | Alle Seiten `0` | Objekt mit `top`, `right`, `bottom` und `left`. |
| `fillOrder` | `row-major` | `row-major` oder `column-major` für das Befüllen der Plätze. |
| `showGuides` | `false` | Trennlinien nur in der Vorschau anzeigen. |

Die Vorlage enthält nur das endgültige kleine Etikett. Der Import prüft die
Rastergeometrie und lehnt Überläufe ab; er führt keine automatische
Entwurfsverkleinerung aus. Vor dem Druck werden die aktiven Datenzeilen in die
Trägerplätze gefüllt und leere Plätze am Ende bleiben leer. Die
Kalibrierung wird im Mehrfachmodus nach Trägergröße statt nach
kleinem Etikett gespeichert.

### `label`

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `widthMm` | Pflicht | Zahl > 0 und ≤ 500; Etikettenbreite. |
| `heightMm` | Pflicht | Zahl > 0 und ≤ 500; Etikettenhöhe. |
| `cornerRadiusMm` | `0` | Zahl ≥ 0; Eckenradius der Etikettendarstellung. Er beschneidet den Druckinhalt nicht automatisch. |
| `dpi` | `203` | Ganzzahl 1–1200; Zielauflösung. |
| `marginsMm` | Pflicht | Objekt mit allen vier folgenden Randwerten. |
| `marginsMm.top` | Pflicht | Zahl ≥ 0; oberer Rand. |
| `marginsMm.right` | Pflicht | Zahl ≥ 0; rechter Rand. |
| `marginsMm.bottom` | Pflicht | Zahl ≥ 0; unterer Rand. |
| `marginsMm.left` | Pflicht | Zahl ≥ 0; linker Rand. |

Ränder dienen als Hilfslinien bzw. für die Drucksimulation; sie verschieben oder
beschneiden Elemente nicht automatisch. Sinnvolle Werte passend zum verwendeten
Etikett wählen. Die Eingabefelder im Editor können strengere Grenzen als der
Dateiimport haben.

### `print`

`print` darf fehlen; dann gelten beide Standardwerte. Ist es vorhanden, muss es
ein Objekt sein. Einzelne Eigenschaften dürfen ebenfalls fehlen.

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `density` | `3` | Ganzzahl 1–5; Druckdichte. Beim Drucken zusätzlich auf den vom Modell unterstützten Bereich begrenzt. |
| `threshold` | `128` | Ganzzahl 1–254; Helligkeitsschwelle für die Schwarz-Weiß-Umwandlung. Dunklere Pixel werden schwarz. |

### Gemeinsame Elementfelder

Jeder Eintrag in `elements` muss ein Objekt sein:

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `id` | Pflicht | Nichtleerer String, innerhalb der Vorlage eindeutig; nur Leerzeichen reichen nicht. |
| `type` | Pflicht | Exakt `text`, `rect`, `ellipse`, `line`, `qr`, `barcode` oder `svg`. |
| `groupId` | `null` | String oder `null`; Elemente mit derselben nichtleeren Gruppen-ID bilden im Editor eine Gruppe. Kein separates Gruppenobjekt nötig. |
| `locked` | `false` | Boolean; sperrt das Verschieben und Skalieren im Editor. |
| `rotationDeg` | `0` | Ganzzahl `0`, `90`, `180` oder `270`; dreht das Element im Uhrzeigersinn um die Mitte seiner ursprünglichen Box. |
| `name` | `""` | String für die Ebenenliste; bei leerem Namen wird die technische `id` angezeigt. |

Für `text`, `rect`, `ellipse`, `qr`, `barcode` und `svg` sind zusätzlich diese Boxfelder Pflicht:

| Feld | Typ und Bedeutung |
| --- | --- |
| `x`, `y` | Endliche Zahlen; linke obere Ecke relativ zur linken oberen Etikettenecke. X wächst nach rechts, Y nach unten. Negative Werte sind beim Import erlaubt. |
| `w`, `h` | Zahlen > 0; Breite und Höhe der Box. |

Koordinaten und Abmessungen werden bei der Darstellung auf Zielpixel umgerechnet
und gerundet. Außerhalb liegende Inhalte können abgeschnitten werden; die
Validierung erzwingt keine Einhaltung der Etiketten- oder Randgrenzen.

### `text`

Neben den gemeinsamen Feldern und Boxfeldern:

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `value` | Pflicht | String, auch leer; Text und optionale Platzhalter. Zeilenumbruch in JSON als `\n`. |
| `fontSizePt` | Pflicht | Zahl > 0; Schriftgröße in pt. |
| `fontFamily` | Pflicht | Nichtleerer String mit CSS-Schriftfamilie, z. B. `Arial, Helvetica, sans-serif`. Die Schrift muss im Browser verfügbar sein. |
| `fontWeight` | `"normal"` | `normal` oder `bold`. |
| `fontStyle` | `"normal"` | `normal` oder `italic`. |
| `underline` | `false` | Boolean; unterstreicht den Text. |
| `textTransform` | `"none"` | `none`, `uppercase` oder `lowercase`; wird auf den aufgelösten Text vor Umbruch und Messung angewendet. |
| `letterSpacingMm` | `0` | Zahl von 0 bis 5 mm; Zeichenabstand, der bei Umbruch und Verkleinern mitgemessen wird. |
| `align` | Pflicht | `left`, `center` oder `right`; horizontale Ausrichtung. |
| `verticalAlign` | `"top"` | `top`, `middle` oder `bottom`; vertikale Ausrichtung. |
| `lineHeight` | `1.2` | Zahl ≥ 0.8; Faktor relativ zur Schriftgröße. |
| `overflow` | Pflicht | `clip`, `wrap`, `shrink` oder `warn`; siehe unten. |
| `textColor` | Pflicht | `black` oder `white`; Textfarbe einschließlich Unterstreichung. Weiß bleibt im Thermodruck unbedruckt. |
| `background` | Pflicht | `none` (in der Oberfläche „Transparent“), `white` oder `black`; Hintergrund der Textbox. Weiß überdeckt darunterliegende Ebenen; `none` lässt sie durchscheinen. |
| `paddingMm` | `0.5` | Zahl ≥ 0; erweitert bei `background: "black"` oder `"white"` nur die Hintergrundfläche, nicht die Textbox. |

Das frühere Textfeld `inverted` wird nicht mehr unterstützt und beim Import
abgelehnt. Weiß auf Weiß und Schwarz auf Schwarz sind erlaubt.

- `clip`: kein automatischer Zeilenumbruch; Inhalt wird an der Box beschnitten.
- `wrap`: automatischer Umbruch, zu lange Wörter werden aufgeteilt; überzählige
  Zeilen werden abgeschnitten.
- `shrink`: Umbruch und bei Bedarf kleinere Schrift, in 0,5-pt-Schritten bis
  4 pt bzw. bis zur ursprünglichen Größe, falls diese unter 4 pt liegt. Wenn
  der Text trotzdem nicht passt, erscheint eine Warnung.
- `warn`: automatischer Umbruch; bei Überlauf erscheint eine Warnung. Auch
  hier bleibt die Darstellung auf die Box begrenzt.

### `rect`

Neben den gemeinsamen Feldern und Boxfeldern:

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `cornerRadiusMm` | `0` | Zahl ≥ 0; Radius der Rechteckecken. Bei der Darstellung auf die halbe kleinere Seitenlänge begrenzt. |
| `strokeWidthMm` | Pflicht | Zahl ≥ 0; Breite des Rahmens. `0` bedeutet kein Rahmen. |
| `strokeAlign` | Pflicht | `center`, `inside` oder `outside`; Lage des Rahmens zur Boxkante. |
| `strokeColor` | Pflicht | `black` oder `white`; Konturfarbe (unabhängig von `fill`). |
| `fill` | Pflicht | `none` („Transparent“), `white` oder `black`; Innenfläche/Hintergrund. |
| `lineStyle` | `"solid"` | `solid`, `dashed` oder `dotted`; Muster des Rechteckrahmens. |

### `line`

Linien verwenden **keine Boxfelder**, sondern zwei Endpunkte:

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `x1`, `y1` | Pflicht | Endliche Zahlen; Anfangspunkt in mm. |
| `x2`, `y2` | Pflicht | Endliche Zahlen; Endpunkt in mm. |
| `strokeWidthMm` | Pflicht | Zahl > 0; Linienbreite in mm. |
| `strokeColor` | Pflicht | `black` oder `white`; Linienfarbe. |
| `lineStyle` | `"solid"` | `solid`, `dashed` oder `dotted`; festes Pixelmuster der Linie. |

### `ellipse`

Ellipse verwendet Boxfelder und kann mit gleicher Breite und Höhe als Kreis
angelegt werden:

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `strokeWidthMm` | `0.35` | Zahl ≥ 0; Breite der Kontur. `0` blendet die Kontur aus. |
| `strokeAlign` | `"inside"` | `center`, `inside` oder `outside`; Lage der Kontur zur Boxkante. |
| `strokeColor` | Pflicht | `black` oder `white`; Konturfarbe (unabhängig von `fill`). |
| `fill` | Pflicht | `none` („Transparent“), `white` oder `black`; Innenfläche/Hintergrund. |
| `lineStyle` | `"solid"` | `solid`, `dashed` oder `dotted`; Muster der Ellipsenkontur. |

### `qr`

Neben den gemeinsamen Feldern und Boxfeldern:

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `value` | Pflicht | String, auch leer; Inhalt oder Platzhalter. Leerer Inhalt erzeugt keinen Code. |
| `errorCorrection` | `"M"` | `L`, `M`, `Q` oder `H`; QR-Fehlerkorrektur. |
| `quietZoneModules` | `2` | Ganzzahl ≥ 0; weiße Ruhezone rund um den Code, in Modulen. |

Der QR-Code wird quadratisch innerhalb der Box zentriert und als UTF-8-Bytes
kodiert. Längerer Inhalt oder mehr Fehlerkorrektur benötigt meist mehr Platz.

### `barcode`

Neben den gemeinsamen Feldern und Boxfeldern:

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `value` | Pflicht | String, auch leer; Inhalt oder Platzhalter. Leerer Inhalt erzeugt keinen Code. |
| `symbology` | Pflicht | Nur `code128`. |
| `quietZoneModules` | `10` | Ganzzahl ≥ 0; weiße Ruhezone links und rechts, in Modulen. |
| `showText` | `true` | Boolean; zeigt den Inhalt unter dem Strichcode an und benötigt dafür einen Teil der Boxhöhe. |

Code 128 unterstützt hier nur ASCII-Zeichen, keine Umlaute oder sonstigen
Unicode-Zeichen. Nummern mit führenden Nullen als JSON-Strings übergeben.

Bei QR und Barcode können gültige JSON-Werte dennoch nicht darstellbar oder für
die Box und DPI zu groß sein. Module müssen mindestens ein Zielpixel breit sein;
die App warnt bei zu kleinen oder nicht kodierbaren Codes. Lesbarkeit immer mit
dem tatsächlichen Drucker und Scanner prüfen.

### `svg`

Neben den gemeinsamen Feldern und Boxfeldern:

| Feld | Pflicht / Standard | Typ und Bedeutung |
| --- | --- | --- |
| `svgData` | Pflicht | Nichtleerer String mit sicherem Vektor-SVG (wird beim Import und Laden erneut bereinigt). |
| `mode` | `"threshold"` | Ausschließlich `"threshold"` (1-Bit-Schwellenwertverfahren). |
| `threshold` | `128` | Ganzzahl 1–254; Helligkeitsschwelle für die Schwarz-Weiß-Umwandlung. |
| `background` | Pflicht | `none` („Transparent“), `white` oder `black`; separat hinter der Grafik gezeichneter Box-Hintergrund. Neue Elemente nutzen `"white"`. |
| `invert` | `false` | Boolean; tauscht ausschließlich deckende schwarze und weiße Grafikpixel. Transparenz und `background` bleiben unverändert. |

Regeln für die Rasterung:

- Das SVG wird vor der Schwellenwertumrechnung auf einen **transparenten** Canvas gerendert.
- Deterministischer 1-Bit-Alpha-Grenzwert: Alpha `< 128` wird transparent, Alpha `>= 128` deckend schwarz oder weiß (halbtransparente Kanten werden dabei als bewusste Approximation gerastert).
- Ausdrücklich weiße Grafikbereiche im SVG bleiben deckend weiß und überdecken auch bei `background: "none"` darunterliegende Inhalte.
- Schlägt das Rastern fehl, brechen PNG-Export und Druck mit einer Fehlermeldung ab, statt ein unvollständiges Bild auszugeben.

Sicherheits- und Formatgrenzen für `svgData`:

- Erlaubt sind nur `svg`, `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `defs`, `clipPath` und `use` (nur lokale `#id`-Verweise ohne Zyklen).
- Abgelehnt werden u. a. `<script>`, `<foreignObject>`, `<iframe>`, `<object>`, `<embed>`, `<style>`, `<text>`/`<tspan>` (Texte vorab in Pfade umwandeln), `<image>`, `<filter>`/`<fe*>`, Animationen, `<a>`, `on*`-Attribute, Inline-`style`, `DOCTYPE`/`ENTITY`, `xml-stylesheet` und externe URLs (`http:`, `https:`, `data:`, `javascript:`, `vbscript:`).
- Erlaubte `transform`-Funktionen: nur `translate`, `scale` und `rotate`.
- Grenzwerte: max. 2 MB Dateigröße, max. 100.000 Zeichen, gültige `viewBox` (oder numerische `width`/`height`) bis max. 5.000 Einheiten pro Achse, max. 1.500 Elemente.
- Das gemeinsame 1-Bit-Rasterbild für Vorschau, Simulation, PNG-Export und Druck ist auf max. 600 px auf der längsten Kante begrenzt.

## Datensatzformat und Platzhalter

### Beispiel

Als `daten.json` speichern und in **Serie** importieren:

```json
[
  { "titel": "Schraube M4", "nr": "00123456" },
  { "titel": "Mutter M4", "nr": "00123457" }
]
```

Jeder Array-Eintrag muss ein Objekt sein; `[]` ist erlaubt. Andere Einträge
wie Strings, Zahlen, `null` oder Arrays werden abgelehnt. Jeder Eintrag ist ein
Datensatz; zusätzliche Felder sind erlaubt.

In `value` von `text`, `qr` und `barcode` wird `{{feldname}}` durch den
gleichnamigen eigenen Schlüssel des aktuellen Datensatzes ersetzt. Die Namen
sind exakt und unterscheiden Groß- und Kleinschreibung; Leerraum direkt
innerhalb der Klammern wird ignoriert: `{{ titel }}` verwendet `titel`.
Mehrere Platzhalter und fester Text sind kombinierbar, z. B.
`"Artikel: {{titel}} ({{nr}})"`. Schlüssel mit Punkten sind wörtliche Namen,
keine Pfade in verschachtelte Objekte.

- Fehlende Schlüssel und `null` werden zu leerem Text und als fehlend gemeldet.
- Strings bleiben unverändert; Zahlen und Booleans werden in Text umgewandelt
  (`0` → `0`, `false` → `false`). Ein leerer String ist nicht fehlend.
- Objekte und Arrays sind zulässig, werden aber als JSON-Text eingesetzt, nicht
  als verschachtelte Felder ausgewertet. Für vorhersehbare Ergebnisse flache
  Datensätze mit Strings verwenden.
- Platzhalter werden nur einmal ersetzt; Platzhaltertext innerhalb eines
  Datensatzwerts wird nicht erneut ausgewertet. Leere Platzhalter wie `{{}}`
  nicht verwenden.

### System-Platzhalter für Serien

Diese sechs Namen sind reserviert und werden in der Serie automatisch befüllt;
ein gleichnamiges Feld im Datensatz wird ignoriert. Die Nummerierung läuft über
alle ausgegebenen Etiketten in ihrer Druckreihenfolge. Zusätzliche Kopien
zählen als eigene Etiketten.

| Platzhalter | Bedeutung | Beispiel |
| --- | --- | --- |
| `{{_nr}}` | Laufende Nummer ab 1, ohne Auffüllung. | `1`, `2`, `3` |
| `{{_nr04}}` | Laufende Nummer, links mit Nullen auf mindestens vier Stellen aufgefüllt. | `0001`, `0002` |
| `{{_gesamt}}` | Gesamtzahl der ausgegebenen Etiketten einschließlich Kopien. | `2` |
| `{{_datum}}` | Datum des Serienlaufs im Format `TT.MM.JJJJ`. | `07.01.2027` |
| `{{_monat}}` | Monat und Jahr im Format `MM/JJJJ`. | `01/2027` |
| `{{_jahr}}` | Jahr im Format `JJJJ`. | `2027` |

Zum Beispiel wird `Etikett {{_nr04}} von {{_gesamt}}` für zwei
Seriendatensätze zu `Etikett 0001 von 2` und `Etikett 0002 von 2`.

## Checkliste vor dem Import

1. Das richtige Wurzelformat wählen: Vorlagenobjekt oder Datensatz-Array.
2. Alle Pflichtfelder und Typen aus den Tabellen einhalten; IDs eindeutig halten.
3. Für Platzhalter passende Datensatzschlüssel und bei Codes passende Inhalte
   angeben. Führende Nullen als String erhalten.
4. Elemente innerhalb der nutzbaren Fläche platzieren; Reihenfolge und
   Überlappungen beachten.
5. Importieren und alle Datensätze in Vorschau bzw. Simulation prüfen. Bei
   Codes zusätzlich einen Probedruck scannen.
