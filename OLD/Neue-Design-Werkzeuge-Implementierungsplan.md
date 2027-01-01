# Implementierungsplan für neue Design-Werkzeuge

## Ziel

Dieser Plan erweitert den Etiketteneditor um effizienteres Ausrichten, bessere Ebenenverwaltung, Varianten für Seriendaten, zusätzliche Text- und Elementfunktionen sowie sichere SVG-Grafiken.

Die Änderungen müssen:

- ein einheitliches Vorlagenformat verwenden,
- keine Migration oder Mehrversionenlogik für ältere Vorlagen vorsehen,
- Vorschau, Drucksimulation und echten Druck aus derselben Daten- und Renderinglogik erzeugen,
- alle Dokumentänderungen in der Rückgängig- und Speicherlogik erfassen,
- gesperrte Elemente schützen,
- auf Desktop und Touch-Geräten bedienbar sein,
- keine externen Dienste oder Netzwerkzugriffe zur Laufzeit benötigen,
- mit der bestehenden Teststruktur und ohne Build-Tooling funktionieren.

## Nicht enthalten

Die erste Implementierungsphase umfasst ausdrücklich nicht:

- weitere Barcode-Symbologien,
- DataMatrix,
- PNG-, JPG-, WebP- oder allgemeine Bildimporte,
- automatische Vorlagenerkennung aus Bildern,
- neue serverseitige Dienste,
- Änderungen am Druckprotokoll.

Unterstützt wird stattdessen ausschließlich SVG-Import für Logos und Vektorgrafiken.

## Empfohlene Reihenfolge

| Reihenfolge | Paket | Aufwand | Risiko |
|---|---|---:|---:|
| 1 | Kontextsensitive, konstante Werkzeugleiste | Mittel | Niedrig |
| 2 | Ausrichten, Verteilen und Platzhalter-Chips | Mittel | Niedrig |
| 3 | Ebenen-Liste | Mittel | Niedrig |
| 4 | Gummiband-Auswahl, QR-Quadratheit und Einpassen | Mittel | Niedrig |
| 5 | Kopieren und Einfügen sowie Warnungs-Sprung | Mittel | Niedrig |
| 6 | Dynamische Seriendatenfelder | Mittel | Niedrig |
| 7 | Schema-Erweiterung mit Namen, Rotation und Invertierung | Mittel | Mittel |
| 8 | Erweiterte Textformatierung | Mittel | Mittel |
| 9 | Linienarten und Ellipse | Mittel | Niedrig |
| 10 | Piktogramm-Bibliothek | Mittel | Niedrig |
| 11 | Vorlagen-Galerie und Benutzervorlagen | Mittel–hoch | Mittel |
| 12 | SVG-Logo-Import | Mittel–hoch | Mittel |

## Status

| Nr. | Paket | Status | Bearbeitungsnotiz |
|---:|---|---|---|
| 1 | Kontextsensitive, konstante Werkzeugleiste | Erledigt | Gemeinsame Toolbar in `index.html`/`src/main.js`; Simulations- und Serienaktionen integriert, mobile Mindestgrößen ergänzt; `npm test` erfolgreich. |
| 1a | A.0.1 Millimeter-Lineale in der Entwurfsansicht | Erledigt | Pure Teilstrichlogik in `src/render/ruler.js`, sticky SVG-Lineale außerhalb des Etiketten-SVGs in `src/ui/editorCanvas.js`, unabhängige Option `#rulers`/`showRulers`, kompakte Darstellung unter 900 px; ausgeblendet in Simulation, Serie und Export. |
| 2 | Ausrichten, Verteilen und Platzhalter-Chips | Erledigt | Geometrieoperationen, Inspector-Aktionen und Platzhalter-Chips für Datensatz-/Vorlagenfelder ergänzt; State-/Daten-Tests und `npm test` erfolgreich. System-Platzhalter folgen mit Paket 6, damit keine noch nicht auflösbaren Chips angeboten werden. |
| 3 | Ebenen-Liste | Erledigt | Klappbare, synchronisierte Ebenenliste in `src/ui/inspector.js`; Auswahl, Sperre und Z-Reihenfolge mit bestehender State-/Undo-Logik; responsive Styles und History-Test ergänzt; Browserprüfung und `npm test` erfolgreich. |
| 4 | Gummiband-Auswahl, QR-Quadratheit und Einpassen | Erledigt | Gummiband mit Additiv-Auswahl ohne Undo, QR-Seitenverhältnis per Shift (1:1)/Quadratisch-Aktion und randbezogene Einpassung für Boxen sowie gedrehte Linien; Tooltips für `Breite füllen`/`Höhe füllen` ergänzt. |
| 5 | Kopieren und Einfügen sowie Warnungs-Sprung | Erledigt | Interner Element-Zwischenspeicher mit frischen IDs/Gruppen und fortlaufendem 2-mm-Versatz; Undo, Tastaturfilter (in offenen Dialogen nicht blockiert) und Warnungs-Sprung aus Statusleiste/Serienbadges umgesetzt. |
| 6 | Dynamische Seriendatenfelder | Erledigt | System-Platzhalter, getrennte Feld-/CSV-Auflösung sowie identischer Laufkontext für Kopien in Serienvorschau und Druck (inkl. erstem Kontext pro Datensatz im PNG-Export) ergänzt. |
| 7 | Schema-Erweiterung mit Namen, Rotation und Invertierung | Erledigt | Strikte Version 3, Elementrotation und gemeinsame Bounding-Box-/Renderlogik, invertierter Text mit rotationsgerechtem Clamping und Innenabstand sowie Elementnamen; alle eingebauten und Beispielvorlagen (`beispiel-layouts/*.json`) vollständig auf Version 3 gebracht. |
| 8 | Erweiterte Textformatierung | Erledigt | Schema-Defaults/-Validierung, Inspector-Steuerung und Unicode-Textumwandlung ergänzt; Kursivmessung, Unterstreichung, Zeichenabstand und graphemgenauer Umbruch wirken identisch in SVG und Drucklayout. |
| 9 | Linienarten und Ellipse | Erledigt | Linienstile (`solid`, `dashed`, `dotted`) mit festen pixelbasierten Mustern für Linie, Rechteck und Ellipse inklusive Schema, SVG-/Druckrendering, Auswahl, Ebenenliste und Inspector ergänzt; JSON-Doku und Hilfe aktualisiert. Pfeilspitzen bewusst ausgelassen: optional laut Plan und für Linienstile/Ellipse nicht erforderlich. |
| 10 | Piktogramm-Bibliothek | Erledigt | 28 lizenzfreie monochrome Symbole in `src/data/symbols.js`, modaler Picker (`src/ui/symbolPicker.js`) mit Suche und weißem/schwarzem Vorschau-Hintergrund (invertiertes Einfügen), Toolbar-/Inspector-Anbindung, Tooltips, Styles und Sanitize-Tests für alle Symbole. |
| 11 | Vorlagen-Galerie und Benutzervorlagen | Erledigt | Vorlagen-Galerie (`src/ui/templateGallery.js`) mit Live-SVG-Vorschauen, Filtern (`Alle`, `50 × 30`, `2 × 25 × 30`, `Eigene`), Speichern/Überschreiben/Löschen eigener Vorlagen im LocalStorage (`src/state.js`, ohne Datensätze/Kalibrierung/Druckverlauf) mit Inline-Bestätigungen und Validierung beim Laden. |
| 12 | SVG-Logo-Import | Erledigt | Strikter `DOMParser`-Allowlist-Sanitizer (`src/render/svgImport.js`), gemeinsamer 1-Bit-Rasterizer mit Cache (`src/render/svgRaster.js`, max. 600 px), Schema-/Scene-/SVG-/PrintCanvas-Integration für Typ `svg`, Datei-/Drop-Import mit Ablehnung von Rasterbildern, Inspector-Steuerung (Schwelle 1–254 & Invertierung), Doku (`JSON-Import.md`, `helpContent.js`, `README.md`) und Unit-Tests. |

Der Agent aktualisiert nach Abschluss eines Pakets den Status auf `Erledigt` und ergänzt unter „Bearbeitungsnotiz“ kurz die relevanten Dateien oder Commit-Hinweise.

Zulässige Statuswerte sind:

- `Offen`
- `In Arbeit`
- `Erledigt`
- `Entfällt`
- `Blockiert`

Vor Beginn eines Pakets wird sein Status auf `In Arbeit` gesetzt. Nach erfolgreichem Testabschluss wird er auf `Erledigt` gesetzt.

Ein Paket mit Status `Erledigt` wird bei späteren Implementierungsdurchläufen nicht erneut bearbeitet, sofern keine Regression oder neue Anforderung besteht.

---

# Stufe A – Werkzeuge ohne Schemaänderung

Diese Stufe darf keine neuen Pflichtfelder oder inkompatiblen Vorlageneigenschaften einführen.

## Unterstufe A.0 – Kontextsensitive, konstante Werkzeugleiste

### Dateien

- `index.html`
- `src/main.js`
- `src/ui/editorCanvas.js`
- `src/ui/batchPanel.js`
- `styles.css`
- `tests/pwa.test.js`

### Ziel

Die bestehende horizontale Werkzeugleiste darf beim Wechsel zwischen Entwurf, Drucksimulation und Serie nicht mehr aus dem Layout verschwinden und darf keine Vorschaufläche durch eine andere Toolbar-Höhe springen lassen.

Die Leiste bleibt in allen Arbeitsansichten als derselbe `#canvas-toolbar`-Container sichtbar.

Die gesamte Leiste erhält eine feste, für die jeweilige Ansicht reservierte Mindesthöhe. Einzelne Gruppen werden gewechselt oder deaktiviert, nicht werden die gesamte Leiste ein- oder ausgeblendet.

### Gruppenstruktur

Die Werkzeugleiste wird in mehrere unabhängige Gruppen aufgeteilt:

```text
[Rückgängig] [Wiederholen]
[Ansichtsspezifische Werkzeuge]
[Globale Werkzeuge]
[Optionale Ansichtswerkzeuge]
```

Bestehende Steuerelemente bleiben erhalten und werden je nach Ansicht ergänzt oder verschoben:

```text
Entwurf:
[↶] [↷] | [Text] [Rechteck] [Linie] [QR] [Barcode] | [Raster] [Hilfslinien]

Drucksimulation:
[↶] [↷] | [Schwellwert] [Kalibrierung] [Simulationseinstellungen] | [Raster] [Hilfslinien]

Serie:
[↶] [↷] | [Alle] [Keine] [Vorschau] [PNG-Spalten] [PNG exportieren] [Ausgewählte drucken]
```

Die Serienleiste darf zusätzlich eine verkürzte Suche und die vorhandenen Filter-Chips enthalten.

Wenn eine Serieansicht eigene Werkzeuge außerhalb der Toolbar besitzt, werden diese dort belassen oder in die kontextsensitive Toolbar verschoben. Es dürfen nicht zwei gleichwertige Serien-Toolbars nebeneinander erscheinen.

### Rückgängig und Wiederholen

Rückgängig und Wiederholen bleiben in allen Arbeitsansichten sichtbar:

- in Entwurf, Drucksimulation und Serie,
- auf Desktop und Mobil,
- mit den bestehenden Tastaturkürzeln,
- mit dem aktuellen Aktivierungszustand aus `store.canUndo()` und `store.canRedo()`.

Beim Wechsel in die Serie dürfen Rückgängig/Wiederholen die Serienänderungen betreffen, wenn solche Änderungen dort erlaubt sind. Auswahl- und reine Filteränderungen dürfen keine Undo-Schritte erzeugen.

### Entwurfsansicht

In der Entwurfsansicht werden angezeigt:

- Rückgängig,
- Wiederholen,
- `Text`,
- `Rechteck`,
- `Linie`,
- `QR`,
- `Barcode`,
- Raster-Auswahl,
- Hilfslinien.

Die bestehenden `data-add`-Handler bleiben erhalten.

Das Hinzufügen eines Elements verändert die Vorlage, erzeugt einen Undo-Schritt und wählt das neue Element aus.

Raster und Hilfslinien sind globale Canvas-Einstellungen und dürfen nicht nur als Entwurfsoptionen existieren.

### Drucksimulation

In der Drucksimulation werden angezeigt:

- Rückgängig,
- Wiederholen,
- Schwellwert und optionaler Reset,
- bestehende Kalibrierungseinstellungen,
- Raster,
- Hilfslinien,
- weitere bereits vorhandene Simulationseinstellungen.

Der Schwellwert bleibt auch in der Serie-Simulation verfügbar, wenn die bestehende Simulation dort denselben Modus verwendet.

Die Drucksimulation darf keine Element-Hinzufügeaktionen zeigen. Falls ein Element bearbeitet werden soll, führt der bestehende Warnungs- oder Element-Sprung in die Entwurfsansicht.

### Serienansicht

In der Serienansicht werden die Serienwerkzeuge in die gemeinsame Toolbar verschoben oder ersetzt:

- Alle,
- Keine,
- Vorschau Layout/1-Bit,
- PNG-Spalten,
- PNG exportieren,
- Ausgewählte drucken,
- Suche und Filter nach Bedarf.

Die vorhandene Serienbearbeitung muss weiterhin funktionieren, wenn die Toolbar sichtbar ist.

Die Werkzeugleiste darf Daten importieren nicht verstecken oder aus der Serienansicht entfernen, wenn Datenimport noch nicht an anderer Stelle verfügbar ist.

### Stabile Höhe

Die Höhe der Toolbar darf sich beim Ansichtswechsel nicht ändern.

Zulässige Umsetzung:

1. eine gemeinsame feste Höhe,
2. oder eine Gruppe mit reservierter Mindesthöhe,
3. oder zwei Zeilen mit reservierter Gesamtfläche.

Die Implementierung darf bei einem Ansichtswechsel nicht ausschließlich `hidden` auf den gesamten `#canvas-toolbar` anwenden.

Beim Umschalten werden stattdessen:

- inaktive Gruppen mit `hidden` oder DOM-Umschichtung ausgeblendet,
- aktive Gruppen eingeblendet,
- die gesamte Toolbar sichtbar gelassen,
- feste Abstände und Trennlinien erhalten.

### Desktop

Auf mindestens 900 px:

- bleibt die Werkzeugleiste horizontal,
- werden mehrere Gruppen nebeneinander gezeigt,
- kann die Leiste bei Platzmangel intern umbrechen,
- darf ein Umbruch die Gesamtfläche nicht als Sprung ändern,
- wird für bekannte Ansichten eine feste Mindesthöhe reserviert.

Die bestehende Umbruchlogik darf durch die Stabilitätsregel nicht verändert werden.

### Mobile Ansicht

Unter 900 px:

- bleibt dieselbe kontextsensitive Toolbar-Struktur erhalten,
- wird die Leiste horizontal wischbar,
- werden keine Werkzeuge in eine neue vertikale Leiste verschoben,
- bleiben Touch-Ziele mindestens 40 px hoch,
- bleiben primäre Aktionen mindestens 44 px hoch,
- werden Überschneidungen oder abgeschnittene rechte Elemente vermieden,
- bleibt der Wischbereich innerhalb des Viewports,
- wird `-webkit-overflow-scrolling: touch` verwendet.

Die vorhandene mobile Werkzeugleistenlogik aus [styles.css](/Users/lasarkolja/Code/BetterNiimBlue/styles.css) darf wiederverwendet werden.

Die Elementhinzufügegruppen müssen auf Mobilgeräten nach dem letzten sichtbaren Werkzeug wischbar bleiben.

### Keine Vorschau-Sprünge

Beim Wechsel zwischen Ansichten gilt:

- die Ansicht muss unmittelbar wechseln,
- der Arbeitsbereich darf keine neue Toolbar-Höhe erhalten,
- die Etikettenvorschau darf ihre Zentrierposition nicht wegen einer Größenänderung der Toolbar verschieben,
- insbesondere darf die Toolbar nicht erst beim Wechsel auf „Entwurf“ erscheinen und dann Höhe gewinnen,
- Browser-Scrollbaränderungen sind über die bestehende Layoutlogik zu vermeiden.

Die Vorschaugröße darf sich bei einer echten Änderung der Fenstergröße oder Sidebar-Breite ändern, aber nicht allein durch das Umschalten der Ansichten.

### Implementierung

In `index.html` werden ansichtsspezifische Gruppen mit eindeutigen IDs oder `data-toolbar-view`-Attributen ergänzt.

In `src/main.js` darf `showView(next)`:

- alle Toolbar-Gruppen registrieren,
- die aktiven Gruppen für `edit`, `sim` oder `batch` setzen,
- Rückgängig/Wiederholen immer aktiv halten,
- globale Raster-/Hilfslinieneinstellungen synchron halten,
- keine vollständige Toolbar per `hidden` verstecken.

Raster und Hilfslinien müssen in `src/main.js` oder der bestehenden gemeinsamen Toolbar-Initialisierung weiterhin dieselben State- und DOM-Listener verwenden.

Serienwerkzeuge müssen aus `src/ui/batchPanel.js` entweder direkt eingebunden oder über dieselbe Callback-Schnittstelle ersetzt werden.

### Tests

Mindestens abzudecken sind:

- die Toolbar bleibt beim Wechsel auf Drucksimulation sichtbar,
- die Toolbar bleibt beim Wechsel auf Serie sichtbar,
- die Toolbar-Höhe bleibt in allen Ansichten gleich,
- `Text` bis `Barcode` existieren nur in der Entwurfsansicht,
- Rückgängig und Wiederholen bleiben in allen Ansichten sichtbar,
- Raster und Hilfslinien bleiben global synchron,
- Serienaktionen werden in der gemeinsamen Toolbar erreichbar,
- der mobile Wischbereich bleibt innerhalb des Viewports,
- kein horizontales Seiten-Scrolling entsteht,
- Quick-Print und bestehende Serien-Druckaktionen funktionieren weiterhin,
- Auswahländerungen erzeugen keine neuen Undo-Schritte.

## Unterstufe A.0.1 – Lineale in der Entwurfsansicht

### Dateien

- `src/ui/editorCanvas.js`
- `styles.css`
- `tests/render.test.js`

### Ziel

Die Entwurfsansicht erhält an der oberen und linken Seite des Etiketts horizontale und vertikale Lineale.

Die Lineale sind keine Elemente der Vorlage und dürfen weder in Vorschauexports, Drucksimulationen noch Druckdaten erscheinen.

### Darstellung

- Das obere Lineal zeigt Millimeterwerte entlang der Etikettenbreite.
- Das linke Lineal zeigt Millimeterwerte entlang der Etikettenhöhe.
- Die Beschriftung verwendet dieselbe DPI- und Millimeterlogik wie die Canvas-Geometrie.
- Hauptmarkierungen und Beschriftungen erscheinen in einem skalierungsabhängigen Abstand, zum Beispiel alle 5 mm oder 10 mm.
- Kleinere Teilstriche zeigen den Zwischenabstand und werden beim Zoomen mit skaliert.
- Raster, Hilfslinien und Lineale sind voneinander unabhängige Optionen.

Die Lineale können als SVG-Strukturen oder als begleitende HTML-CSS-Flächen außerhalb des Etiketten-SVG dargestellt werden.

### Synchronisierung

- Die Lineale werden beim Wechsel des Etikettenformats neu berechnet.
- Sie folgen dem Zoomzustand `Fit`, festen Zoomstufen und manuellem Zoom.
- Beim horizontalen oder vertikalen Scrollen des Arbeitsbereichs bleiben die Lineale an zwei Seiten sichtbar.
- Beim Wechsel in Drucksimulation oder Serie werden die Lineale ausgeblendet.
- Beim Wechsel zurück in den Entwurf werden die Lineale wieder angezeigt.
- Die Lineale beeinflussen weder Etikettengröße noch Druckauflösung.

### Begrenzungen

- Keine horizontale oder vertikale Scrollleiste darf den Etikettenbereich verschieben.
- Kleine Etiketten erhalten bei hohem Zoom gleichmäßige Teilstriche.
- Sehr große Etiketten erhalten eine begrenzte Beschriftungsdichte.
- Auf Touch-Geräten dürfen Lineale keine Pointer-Interaktion blockieren.
- Unter 900 px werden Beschriftung und Teilstriche kompakter dargestellt oder optional ausgeblendet.

### Tests

- Millimeterwerte stimmen mit der Etikettendpi überein,
- Lineale reagieren auf `Fit` und manuelle Zoomstufen,
- Linkes und oberes Lineal passen zur Etikettengröße,
- Lineale werden beim Ansichtswechsel korrekt ein- beziehungsweise ausgeblendet,
- Lineale werden nicht in SVG-, PNG- oder Druckexport geschrieben,
- Teilstrichbeschriftung bleibt bei kleinen Etiketten lesbar.

## Unterstufe A.1 – Ausrichten und Verteilen

### Dateien

- `src/state.js`
- `src/ui/inspector.js`
- `src/ui/tooltips.js`
- `styles.css`
- `tests/state.test.js`

### Geometriefunktionen

In `src/state.js` sind reine Funktionen für folgende Operationen hinzuzufügen:

```js
alignElements(template, ids, mode)
centerOnLabel(template, ids, axis)
distributeElements(template, ids, axis)
```

Zulässige Werte für `mode` sind:

- `left`
- `centerX`
- `right`
- `top`
- `centerY`
- `bottom`

Zulässige Werte für `axis` sind:

- `x`
- `y`
- `both`

### Ausrichtungsregel

Bei genau einem betroffenen Element:

- horizontale Ausrichtung erfolgt relativ zur Etikettenfläche,
- vertikale Ausrichtung erfolgt relativ zur Etikettenfläche,
- `centerOnLabel` verwendet die Etikettenmitte,
- die Wirkung berücksichtigt `label.marginsMm` für Ausrichtung an den Etikettenrändern,
- die genaue Entscheidung für `left/center/right` und `top/center/bottom` wird einheitlich in `state.js` getestet.

Bei mindestens zwei Elementen:

- die gemeinsame Bounding-Box aller beweglichen Elemente wird berechnet,
- `left` richtet alle an der kleinsten linken Kante aus,
- `right` richtet alle an der größten rechten Kante aus,
- `top` richtet alle an der kleinsten oberen Kante aus,
- `bottom` richtet alle an der größten unteren Kante aus,
- `centerX` verwendet die gemeinsame horizontale Mittellinie,
- `centerY` verwendet die gemeinsame vertikale Mittellinie.

Linienelemente werden mit ihrer geometrischen Bounding-Box behandelt, nicht anhand eines imaginären Rechtecks `x/y/w/h`.

Die Funktionen müssen gesperrte Elemente ignorieren. Bei einer gemischten Auswahl werden daher nur unlocked Elemente verschoben.

### Verteilung

`distributeElements` ist erst ab mindestens drei beweglichen Elementen aktiv.

- Auf der X-Achse werden die linken beziehungsweise rechten Außenkanten als gleichmäßige Positionierungsabstände verwendet,
- auf der Y-Achse gilt dasselbe für obere beziehungsweise untere Kanten,
- die äußersten Elemente bleiben unverändert,
- die Abstände zwischen den Mittelpunkten werden angeglichen,
- Linien werden anhand ihrer Ausgangs- und Endpunkte verschoben,
- gesperrte Elemente bleiben Teil der Auswahl, beeinflussen aber weder die äußeren Anker noch die Bewegung.

Wenn weniger als drei bewegliche Elemente vorhanden sind, darf die Funktion keine Änderung erzeugen.

### UI

Im Element-Tab wird direkt unter der Überschrift `Anordnen` eine kompakte, zweireihige Werkzeugleiste ergänzt:

```text
| <-- Links | X-Mitte | Rechts --> |
| Oben | Y-Mitte | Unten |
| Auf Etikett: X | Y | Beides |
| Horizontal verteilen | Vertikal verteilen |
```

Die Aktionsschaltflächen benötigen:

- eindeutige `aria-label`-Texte,
- vorhandene Tooltips,
- sichtbare Tastaturbedienbarkeit,
- deaktivierte Darstellung ohne geeignete Auswahl,
- horizontale und vertikale Verteilung deaktiviert bei weniger als drei beweglichen Elementen.

### Undo und State

- Jede Ausrichtungsaktion wird als ein einzelner Zustandsschritt gespeichert.
- Mehrere Berechnungen dürfen keine Zwischenschritte in der History erzeugen.
- Die bestehende Update-Transaktionslogik wird verwendet.
- Die Auswahl darf durch die Operation nicht verändert werden.

### Tests

In `tests/state.test.js` sind mindestens folgende Fälle abzudecken:

- Einzelnes Element links, rechts, oben, unten und zentriert,
- Mehrfachauswahl relativ zur gemeinsamen Bounding-Box,
- Ausrichtung gemischter Rechteck-, Text- und Linienelemente,
- gesperrte Elemente bleiben unverändert,
- horizontale und vertikale Verteilung mit drei Elementen,
- äußere Elemente bleiben bei der Verteilung unverändert,
- Linien werden vollständig verschoben,
- ein Element erzeugt keine Verteilung,
- Wiederholung einer Operation verändert ein bereits ausgerichtetes Element nicht.

---

## Unterstufe A.2 – Klappbare Ebenen-Liste

### Dateien

- `index.html`
- `src/ui/inspector.js`
- `src/state.js`
- `styles.css`
- `tests/state.test.js`

### Platzierung

Im Element-Tab wird unterhalb der leeren Hinweis-Box oder der Eigenschaften ein klappbarer Bereich ergänzt:

```html
<details class="panel-section">
  <summary>Ebenen</summary>
  ...
</details>
```

Die Ebenenliste kann standardmäßig eingeklappt sein. Das Akzeptanzkriterium muss dennoch ohne Öffnen des übrigen Inspektors erreichbar sein.

### Reihenfolge

Die Liste zeigt Elemente in Vordergrund-Reihenfolge:

1. letzter Eintrag im vorhandenen Elemente-Array oben,
2. erster Eintrag unten,
3. verdeckte Elemente müssen trotz Canvas-Überlagerung auswählbar sein.

### Zeileninhalt

Jede Zeile enthält:

- Typ-Icon: `T`, `□`, `╱`, `⊞`, `║`, `◯` oder SVG-Symbol,
- Elementname oder technische ID,
- Kurzvorschau:
  - Text: Anfang des statischen Inhalts oder des Platzhalters,
  - QR: Inhalt,
  - Barcode: Inhalt,
  - Rechteck: `Rechteck`,
  - Linie: `Linie`,
  - SVG: Dateiname beziehungsweise `SVG-Grafik`,
- optionalen Gruppen-Badge,
- Sperr-Toggle mit `🔓` beziehungsweise `🔒`,
- Kompakt-Buttons `↑` und `↓` zur Z-Reihenfolge,
- aktive Hervorhebung für ausgewählte Elemente.

Der Elementname wird nicht technisch erforderlich. Ohne `name` wird weiterhin die vorhandene ID angezeigt.

### Auswahl

- einfacher Klick: Element allein auswählen,
- `Shift` oder `Strg/Cmd`: Auswahl erweitern oder verkleinern,
- Klick auf Sperr-Toggle darf nicht zugleich das Element verschieben oder auswählen,
- Synchronisierung mit `store.state.selectedIds`,
- Auswahländerung darf keinen Undo-Eintrag erzeugen.

### Z-Reihenfolge

Eine der folgenden Varianten kann verwendet werden:

- Drag-and-Drop,
- oder kompakte `↑`/`↓`-Buttons.

Drag-and-Drop ist optional, die Buttons sind verpflichtend.

`↑` verschiebt das Element eine Ebene nach vorne.

`↓` verschiebt das Element eine Ebene nach hinten.

Die bestehenden `reorderElements`-Operationen werden wiederverwendet.

Bei Mehrfachauswahl wird die relative Reihenfolge erhalten.

### Sperren

Der Sperr-Toggle muss direkt auf `locked` schreiben und in der bestehenden Undo-History landen.

Das Lösch-, Verschieb-, Skalierungs- und Ausrichtungsverhalten muss gesperrte Elemente konsequent ausschließen.

### Akzeptanzkriterium

Ein Element, das vollständig hinter einem schwarzen Rechteck verdeckt ist, muss:

- in der Ebenenliste sichtbar sein,
- in einem Klick ausgewählt werden können,
- direkt entsperrt werden können,
- mit einem Klick nach vorne gebracht werden können.

---

## Unterstufe A.3 – Platzhalter-Chips

### Dateien

- `src/ui/inspector.js`
- `src/data/merge.js`
- `styles.css`
- `tests/data.test.js`

### Datenquelle

Unterhalb des Textarea für `text`, `qr` und `barcode` werden kombinierte Platzhalter angezeigt:

1. Feldnamen aus den aktiven Datensätzen `store.state.records`,
2. Feldnamen, die bereits in der Vorlage verwendet werden und von `extractFields(template)` gefunden wurden,
3. ausschließlich unterstützte System-Platzhalter.

Duplikate werden entfernt.

Die Reihenfolge bleibt stabil:

1. Felder aus aktiven Seriendaten,
2. bereits verwendete Platzhalter aus der Vorlage,
3. System-Platzhalter.

### Eingabe

Ein Chip enthält den anzeigbaren Namen, zum Beispiel:

```text
{{artikel}}
{{nr}}
{{ort}}
```

Beim Klick:

- wird `{{feldname}}` an der aktuellen Cursorposition eingefügt,
- werden vorhandene Selektionsbereiche ersetzt,
- werden `selectionStart` und `selectionEnd` nach dem Einfügen gesetzt,
- wird ein reguläres `input`-Ereignis ausgelöst,
- wird der bestehende State-Update- und Coalescing-Mechanismus verwendet.

Nach dem Einfügen erhält das Textarea wieder den Tastaturfokus.

Der Chip darf keine Änderungen in `extractFields()` oder `resolveValue()` erzwingen.

### Akzeptanzkriterium

Ein Tippfehler wie `{{Artiekl}}` entsteht aus der Benutzerschnittstelle nicht. Alle Chip-Werte stammen aus:

- realen Datensatzfeldern,
- vorhandenen Vorlagenfeldern,
- oder der fest definierten Liste der Systemplätze.

---

## Unterstufe A.4 – Gummiband-Auswahl

### Dateien

- `src/ui/editorCanvas.js`
- `styles.css`
- `tests/state.test.js`

### Pointerdown

Bei einem Klick auf leere Fläche gilt:

- kein `hitId`,
- kein Griff,
- kein bestehender Pan-/Pinch-Modus.

Bei Bewegung unter 4 px gilt kurzer Klick als Auswahl aufheben.

Bei Bewegung ab 4 px:

- wird eine gestrichelte Auswahlbox `.marquee` gezeichnet,
- bleibt die Box bei Pointerbewegung innerhalb des SVG-Koordinatensystems,
- darf kein Undo oder Dokument-Update erzeugen,
- kann Desktop-Maus und Touch verwenden.

### Pointerup

Alle Elemente werden ausgewählt, deren `getBounds(el)` die Auswahlbox schneidet.

Die Auswahlregel ist:

- Standard: bestehende Auswahl wird ersetzt,
- `Shift`, `Strg/Cmd`: Treffer werden zur bestehenden Auswahl hinzugefügt,
- gesperrte Elemente können ausgewählt werden,
- gesperrte Elemente dürfen danach nicht verschoben werden,
- Linien werden anhand ihrer Bounding-Box ausgewertet.

Beim Pointercancel wird die Auswahlbox entfernt, ohne Auswahl oder Dokument zu verändern.

### Undo

Eine Auswahländerung darf keinen Zustand der Elemente verändern und daher keinen Undo-Eintrag erzeugen.

---

## Unterstufe A.5 – QR-Quadratheit und Einpassen

### Dateien

- `src/ui/inspector.js`
- `src/ui/editorCanvas.js`
- `src/model/schema.js`
- `tests/model.test.js`
- `tests/state.test.js`

### QR-Verhalten

Bestehende QR-Vorlagen bleiben unverändert.

Für neue QR-Codes kann optional eine Checkbox `Quadratisch halten` aktiv sein.

Eine alternative, bevorzugte einfache Lösung ist ein Button `Quadratisch machen`, ohne neues Pflichtfeld. Dadurch werden bestehende Templates nicht verändert.

Beim Skalieren eines QR-Elements:

- Eckgriffe behalten bei aktiver Checkbox das Seitenverhältnis bei,
- `Shift` während des Eckziehens hält das Seitenverhältnis,
- die Skalierung darf die innere Etikettenfläche nicht negativ verändern.

Das Verhältnis muss beim Objektzustand gespeichert werden, sofern die Checkbox Teil des Schemas wird. Falls sie nur als UI-Aktion implementiert wird, benötigt sie kein neues Schemafeld.

### Einpass-Buttons

Im Element-Tab werden hinzugefügt:

- `Breite füllen`
- `Höhe füllen`

Für ein ausgewähltes Element passen die Aktionen:

- `Breite füllen`: `x = marginsMm.left`, `w = label.widthMm - left - right`,
- `Höhe füllen`: `y = marginsMm.top`, `h = label.heightMm - top - bottom`.

Für Linien ist `Breite füllen` als Verlängerung der Linie auf die linken und rechten Ränder zu implementieren.

Für Linien ist `Höhe füllen` als Verlängerung auf die oberen und unteren Ränder zu implementieren.

Gesperrte Elemente dürfen nicht geändert werden.

### Tests

- QR-Skalierung bei Eckgriff,
- QR-Skalierung mit `Shift`,
- Einpassen in Etikettenränder,
- Einpassen bei gesperrtem Element,
- Einpassen einer Linie.

---

## Unterstufe A.6 – Kopieren und Einfügen

### Dateien

- `src/ui/editorCanvas.js`
- `src/state.js`
- `tests/state.test.js`

### Zwischenspeicher

Pro Editorinstanz wird ein interner Speicher geführt:

```js
let clipboardElements = null;
```

Das Kopieren verwendet keine Browser-Clipboard-API.

Die Daten werden mit `structuredClone` kopiert.

Beim Kopieren werden ausgewählte Elemente vollständig gespeichert.

Eingabefelder, Textareas und Selects dürfen durch den Shortcut nicht verändert werden.

### Tastatur

- `Strg/Cmd+C`: Kopieren,
- `Strg/Cmd+V`: Einfügen,
- keine Aktion, wenn ein Eingabefeld oder eine Auswahl aktiv ist,
- der Kopier-Shortcut darf keine Browserauswahl kopieren, wenn er außerhalb eines Textfeldes ausgelöst wird.

### Einfügen

Beim Einfügen:

- werden neue eindeutige IDs mit `createId(element.type, taken)` erzeugt,
- werden Gruppen mit einer gemeinsamen neuen `groupId` kopiert,
- wird mindestens `+2 mm` auf X und Y versetzt,
- wird ein wiederholtes Einfügen jeweils weiter versetzt,
- wird das eingefügte Element oder die eingefügte Elementgruppe ausgewählt,
- wird die Aktion als ein Undo-Schritt gespeichert,
- werden gesperrte Kopien auf `locked: false` gesetzt,
- wird keine bestehende Gruppenzugehörigkeit fälschlich wiederverwendet.

Die bestehende Logik von `duplicateElements(template, ids, offsetMm)` darf wiederverwendet werden.

### Undo

Jedes Einfügen ist ein Dokument-Schritt.

Mehrere kurz hintereinander ausgeführte Einfügeoperationen können als mehrere unabhängige Schritte gespeichert werden.

### Tests

- Kopieren mehrerer Elemente,
- neue IDs,
- neue gemeinsame Gruppen-ID,
- Versatz,
- keine Aktion im Textfeld,
- kein Einfügen ohne Zwischenspeicher,
- gelöschte Quelle wirkt nicht auf den Zwischenspeicher.

---

## Unterstufe A.7 – Warnungs-Sprung zu Elementen

### Dateien

- `src/ui/editorCanvas.js`
- `src/main.js`
- `src/ui/batchPanel.js`
- `src/render/scene.js`
- `styles.css`

### Statusbar

Der bestehende Warnungsklick darf weiterhin zur Drucksimulation führen.

Zusätzlich muss er:

- die betroffenen Elemente kurz auswählen,
- die Entwurfsansicht öffnen,
- die Betroffenen sichtbar hervorheben,
- keine Dokumentänderung auslösen.

### Seriendatenkarten

Warn-Badges in der Serienansicht erhalten eine optionale Aktion:

- Klick auf einen Warn-Badge:
  - Entwurf öffnen,
  - betroffene Datensatzzeile aktivieren,
  - betroffene Element-ID auswählen.

Für fehlende Platzhalter werden alle Elemente mit diesem Platzhalter ausgewählt.

Für Überlauf werden alle Elemente mit `overflow` ausgewählt.

Für QR-/Barcodewarnungen werden die betroffenen Codeelemente ausgewählt.

### Visualisierung

Die Auswahl darf kurz hervorgehoben werden, zum Beispiel durch:

- bestehenden Auswahlrahmen,
- zusätzliches blinkendes `.warning-focus`,
- automatische Rückkehr zur normalen Ansicht nach kurzer Zeit.

Es darf kein permanenter Warnzustand in der Vorlage gespeichert werden.

---

# Stufe B – Schema-Erweiterung

Die App verwendet ab dieser Stufe genau eine Vorlagenversion.

Die Vorlagendatei wird als `version: 3` gespeichert. Vorlagen mit einer anderen oder fehlenden Version werden abgewiesen.

Da die App noch nicht veröffentlicht ist, werden vorhandene Vorlagendaten nicht mit mehrstufigen Migrationen gepflegt.

Vorhandene eingebaute Vorlagen und Beispielvorlagen werden vor der Implementierung direkt auf das vollständige Datenformat aktualisiert.

Neue Felder werden in den Vorlagendateien als konkrete Felder mit Defaults erzeugt, nicht als nachträgliche Importkompatibilität.

Alte JSON-Dateien werden mit einer verständlichen Fehlermeldung abgewiesen.

## Unterstufe B.1 – Element-Rotation

### Schema

Jedes Element erhält optional:

```js
rotationDeg: 0
```

Zulässige Werte:

- `0`
- `90`
- `180`
- `270`

Das Feld ist standardmäßig `0`.

### Validierung

In `validateElement()` wird ein `oneOf('rotationDeg', [0, 90, 180, 270], 0)` ergänzt.

### Geometrie

Die Rotation erfolgt um den Mittelpunkt der originalen Elementbox:

```text
(x + w / 2, y + h / 2)
```

Sie muss angewendet werden auf:

- SVG-Vorschau,
- Drucksimulation,
- echten Ausdruck,
- späteren Inhalt von Text, QR und Barcode.

Die 90-Grad-Rotation darf keine Interpolationsunschärfe erzeugen.

### Bounding-Box

`getBounds()` muss rotierte Elemente erkennen.

Bei `90` und `270` werden die Achsen entsprechend getauscht.

Bei `180` bleibt die Größe gleich.

Der Auswahlrahmen, die Hit-Areas, die Smart Guides und die Elementgriffe müssen dieselbe Bounding-Box verwenden.

### Renderer

Der gemeinsame SVG-Renderer und der Druckcanvas-Renderer erhalten dieselbe Rotationslogik.

SVG kann eine `<g transform="rotate(...)">` verwenden.

Der Druckcanvas verwendet eine übersetzte, gedrehte Canvas-Matrix.

SVG und Drucksimulation müssen denselben Mittelpunkt und dieselben Winkel verwenden.

### UI

Der Element-Tab erhält:

- Auswahl `0°`, `90°`, `180°`, `270°`,
- alternativ einen Button `↻ 90°`.

Die 90-Grad-Aktion rotiert im Uhrzeigersinn.

### Tests

- Einzige gültige Vorlagenversion,
- Rotationstypvalidierung,
- 90/270-Bounding-Box,
- SVG-Transform,
- Druckcanvas-Transform,
- rotierter Linienhit,
- 90-Grad-Drehung mehrerer Textformen.

---

## Unterstufe B.2 – Invertierter Text

### Schema

Für Textelemente werden optional ergänzt:

```js
inverted: false
paddingMm: 0.5
```

Empfohlener Default für `paddingMm`: `0.5`.

`paddingMm` darf nur für Textelemente verarbeitet werden.

### Rendering

Wenn `inverted === true`:

- wird zuerst ein schwarzes Rechteck über die Textbox gezeichnet,
- wird optionaler Abstand um den Text hinzugefügt,
- wird der Text in Weiß gerendert,
- werden alle bestehenden Textlayoutoptionen auf denselben Textbereich angewandt,
- wird die Textausgabe in der Drucksimulation korrekt schwarzweiß gerastert.

Die Box darf den Etikettenrand nicht überschreiten.

Die Textclip-Box muss in der Vorschau mit der eigentlichen Textbox übereinstimmen.

### UI

Im Element-Tab wird für Texte eine Checkbox:

```text
Invertiert (weiß auf schwarz)
```

Zusätzlich kann ein Zahlenfeld `Innenabstand` für `paddingMm` erscheinen.

### Tests

- Default bleibt nicht invertiert,
- schwarzes Rechteck wird vor dem Text gezeichnet,
- Weißtext wird in SVG und Drucksimulation gleich dargestellt,
- Padding beeinflusst nur die schwarze Fläche,
- Platzhalterauflösung funktioniert unverändert.

---

## Unterstufe B.3 – Elementnamen

### Schema

Jedes Element erhält optional:

```js
name: ""
```

Der Name darf leer sein.

Wenn kein Name gesetzt ist, wird die technische ID verwendet.

### UI

Im Element-Tab wird bei mindestens einem ausgewählten Element ein Namensfeld ergänzt.

Bei mehreren Auswahlobjekten wird kein gemeinsamer Name editierbar gemacht.

Das Feld ist auch in der Ebenenliste sichtbar.

### Validierung

- `name` muss ein String sein,
- technische ID und Name dürfen unterschiedlich sein,
- der Name muss keine eindeutige Bedeutung haben,
- ein Trim wird beim Speichern erlaubt, aber keine Eindeutigkeitsprüfung erforderlich.

---

## Unterstufe B.4 – Erweiterte Textformatierung

### Schema

Für Textelemente werden optional ergänzt:

```js
fontStyle: 'normal' | 'italic'
underline: boolean
textTransform: 'none' | 'uppercase' | 'lowercase'
letterSpacingMm: number
```

Defaults:

```js
fontStyle: 'normal'
underline: false
textTransform: 'none'
letterSpacingMm: 0
```

### UI

Zusätzlich zu den vorhandenen Schriftoptionen:

- Auswahl `Normal` / `Kursiv`,
- Checkbox `Unterstrichen`,
- Auswahl `Keine Umwandlung` / `Großbuchstaben` / `Kleinbuchstaben`,
- Zahlenfeld für Buchstabenabstand in Millimetern.

Der Buchstabenabstand darf negativ sein oder nur nicht-negative Werte zulassen?

Die empfohlene produktive Regel ist:

- Bereich `0` bis `5 mm`,
- Standard `0`,
- negative Werte werden nicht unterstützt.

### Texttransform

Die Transformation erfolgt:

- auf den aufgelösten Platzhaltertext,
- vor dem Umbruch,
- vor der Breitenmessung,
- vor der Ausgabe.

Die ursprüngliche Vorlage darf den untransformierten Platzhalter behalten.

Für internationale Unicode-Texte muss `toLocaleUpperCase` beziehungsweise `toLocaleLowerCase` verwendet werden, nicht eine rohe ASCII-Ersetzung.

### Textlayout

In `src/render/textLayout.js` müssen:

- der echte `italic`-Fontstring verwendet werden,
- Kursivmessungen denselben Canvas-Messmechanismus verwenden,
- Buchstabenabstand bei Messung und Zeichenposition berücksichtigt werden,
- Unterstreichungsbereiche korrekt enden,
- Umbrüche mit und ohne Buchstabenabstand gleich behandelt werden,
- `shrink` den transformierten und letter-spacing-bearbeiteten Text messen,
- Umbruchpunkte anhand des tatsächlichen gemessenen Texts gewählt werden.

SVG-Renderer und Druckrenderer erhalten dieselben Formatierungswerte.

SVG `text-decoration="underline"` darf verwendet werden.

Der Druckcanvas muss Unterstreichung und Buchstabenabstand selbst zeichnen.

### Tests

- Kursivmessung,
- Unterstreichung,
- Großbuchstaben,
- Kleinbuchstaben,
- Platzhaltertransform,
- Buchstabenabstand in Zeilenmessung,
- kein Buchstabenabstand bei `0`,
- `shrink` berücksichtigt die Buchstabenbreite,
- SVG und Drucksimulation stimmen überein.

---

## Unterstufe B.5 – Dynamische Seriendatenfelder

### Dateien

- `src/data/merge.js`
- `src/ui/inspector.js`
- `src/ui/batchPanel.js`
- `src/ui/printerPanel.js`
- `tests/data.test.js`
- `tests/render.test.js`

### System-Platzhalter

Unterstützt werden:

```text
{{_nr}}
{{_nr04}}
{{_gesamt}}
{{_datum}}
{{_monat}}
{{_jahr}}
```

### Bedeutung

- `_nr`: 1-basierte laufende Nummer des Druckjobs beziehungsweise der Serie,
- `_nr04`: laufende Nummer mindestens vierstellig, zum Beispiel `0001`,
- `_gesamt`: Gesamtanzahl der Druckeinheiten,
- `_datum`: Datum im Format `TT.MM.JJJJ`,
- `_monat`: Datum im Format `MM/JJJJ`,
- `_jahr`: Jahr als `JJJJ`.

### Auflösung

Die Auflösung erhält Kontextdaten:

```js
resolveValue(text, record, context)
```

Der Kontext enthält mindestens:

- `nr`,
- `total`,
- `date`.

Bestehende Aufrufe ohne Kontext müssen unverändert funktionieren.

Für `_nr04` wird die Zählerbreite auf mindestens vier Zeichen begrenzt.

Die laufende Nummer beginnt bei `1`.

Beim Mehrfachträger bleibt die Reihenfolge die tatsächliche Druckreihenfolge des Jobs.

Bei Kopien wird festgelegt:

- Kopie 1 erhält Nummer 1,
- Kopie 2 erhält Nummer 2,
- Gesamtzahl enthält alle Druckeinheiten.

Diese Definition muss in Druckjob und Serienvorschau gleich verwendet werden.

### Wichtige Abgrenzung

Die System-Platzhalter dürfen nicht in `extractFields(template)` als fehlende CSV-Felder gemeldet werden.

`resolveValue()` darf nur normale Platzhalter in `record` suchen.

System-Platzhalter müssen von CSV-/JSON-Feldnamen getrennt behandelt werden.

### UI

In den Platzhalter-Chips werden alle System-Platzhalter zusätzlich angeboten.

### Tests

- `_nr` von 1 bis N,
- `_nr04`,
- `_gesamt`,
- deutsches Datum,
- Monat,
- Jahr,
- kein Eintrag in fehlenden CSV-Feldern,
- Serienjob und Vorschau verwenden denselben Kontext,
- Aufruf ohne Kontext bleibt kompatibel.

---

## Unterstufe B.6 – Linienarten und Ellipse

### Schema

Linien erhalten optional:

```js
lineStyle: 'solid' | 'dashed' | 'dotted'
```

Default: `solid`.

Rectangle erhalten optional:

```js
lineStyle: 'solid' | 'dashed' | 'dotted'
```

Default: `solid`.

Optional können Linien Pfeilspitzen erhalten:

```js
arrowStart: false
arrowEnd: false
```

Pfeilspitzen können aus Implementierungsrisiken zunächst ausgelassen werden, wenn eine klare explizite Entscheidung dagegen getroffen wird.

### Ellipse

Ein neuer Elementtyp `ellipse` wird ergänzt.

Eigenschaften:

- `id`
- `type: 'ellipse'`
- `x`
- `y`
- `w`
- `h`
- `strokeWidthMm`
- `strokeAlign`
- `fill: 'none' | 'black' | 'white'`
- `locked`
- `groupId`

Der Elementtyp wird in:

- `ELEMENT_TYPES`
- `createElement()`
- `validateElement()`
- `buildScene()`
- SVG-Renderer
- Druckcanvas
- Hit-Area
- Ebenenliste
- Inspektor

ergänzt.

Ellipse unterstützt sowohl Kreis als auch Oval.

Ein Kreis wird über `w === h` dargestellt.

### Rendering

Linien müssen in SVG und Druckcanvas dieselben Muster erhalten.

Für `dashed` und `dotted` sind feste pixelbasierte Muster zu verwenden, damit die Vorschau mit dem Ausdruck vergleichbar bleibt.

### Tests

- Linienstile in SVG,
- Linienstile in Drucksimulation,
- Ellipse in Vorschau,
- Ellipse in Drucksimulation,
- Validierung,
- Gruppierung und Sperren,
- Auswahl und Bounding-Box.

---

# Stufe C – Größere Funktionspakete

## Unterstufe C.1 – Piktogramm- und Symbolbibliothek

### Dateien

- `src/data/symbols.js`
- `src/ui/symbolPicker.js`
- `src/model/schema.js`
- `src/render/scene.js`
- `src/render/svgRenderer.js`
- `src/render/printCanvas.js`
- `src/ui/inspector.js`
- `styles.css`

### Symbolformat

Alle Symbole werden als lizenzfreie, monochrome SVG-Pfade gespeichert.

Es wird kein Fremdcode oder JavaScript in Symbolen zugelassen.

Empfohlene Auswahl:

- Warndreieck,
- Blitz,
- Recycling,
- Werkzeug,
- Telefon,
- E-Mail,
- Globus/Web,
- Pfeile,
- Haken,
- Kreuz,
- Vor Nässe schützen,
- Prüfzeichen,
- Zerbrechlich.

Die Bibliothek kann 20 bis 40 Symbole enthalten.

### Elementtyp

Der bestehende SVG-Elementtyp kann für Symbole wiederverwendet werden.

Ein Symbol ist ein kleineres, validiertes SVG mit:

```js
svgData
x
y
w
h
locked
groupId
```

Der Picker fügt einen neuen SVG-Eintrag mit eingebettetem Pfad oder einem sicheren Inline-SVG-Dokument hinzu.

Symbole dürfen direkt in 1-Bit gerastert werden.

### UI

Der Picker wird:

- als kompakte Kachelansicht,
- per Textsuche,
- mit Vorschau auf weißem und schwarzem Hintergrund,
- als Popover oder Dialog.

### Sicherheit

Symboldaten sind statische, geprüfte Programmeigenschaften und dürfen keine externen Ressourcen enthalten.

---

## Unterstufe C.2 – SVG-Logo-Import

### Dateien

- `src/model/schema.js`
- `src/render/svgImport.js`
- `src/render/svgRaster.js`
- `src/render/scene.js`
- `src/render/svgRenderer.js`
- `src/render/printCanvas.js`
- `src/ui/inspector.js`
- `styles.css`
- `tests/model.test.js`
- `tests/render.test.js`

### Unterstützte Eingabe

Nur `.svg`-Dateien werden unterstützt.

Es werden keine PNG-, JPG-, GIF-, WebP-, BMP- oder TIFF-Dateien akzeptiert.

Die Dateiauswahl verwendet:

```html
accept=".svg,image/svg+xml"
```

### Begrenzungen

Empfohlen:

- maximale Dateigröße 2 MB,
- maximale Viewbox 5000 Einheiten je Achse,
- maximale Länge von 100.000 Zeichen,
- maximale Druckauflösung 600 Pixel an der längsten Kante,
- Ausgabe wird auf die vorhandene Etikettengröße skaliert,
- kein Vergrößern über eine konservative Druckauflösung hinaus.

Diese Werte können später getestet und angepasst werden.

### Erforderliches SVG-Subset

Zulässig sind:

- `svg`
- `g`
- `path`
- `rect`
- `circle`
- `ellipse`
- `line`
- `polyline`
- `polygon`
- `defs` nur für feste lokale Verweise,
- `clipPath` nur für lokale `url(#id)`-Verweise,
- `use` nur für lokale `#id`-Verweise,
- einfache `fill`, `stroke`, `stroke-width`, `opacity`
- `transform` für Translation, Skalierung und Rotation

Nicht zulässig sind:

- `<script>`
- Ereignisattribute wie `onclick`
- `foreignObject`
- `iframe`
- `object`
- `embed`
- `<style>` mit beliebigem CSS,
- externe `href` oder `xlink:href`,
- `http://`, `https://`, `data:` und `javascript:` als Referenz,
- CSS `@import`,
- Filter,
- Animationselemente,
- eingebettete Rasterbilder,
- exotische oder unbekannte Elemente.

Die Sanitierung muss während des Imports in `DOMParser` erfolgen.

Ein unsicheres oder ungültiges SVG muss mit einer verständlichen Fehlermeldung abgelehnt werden.

Teilweise unterstützte Elemente dürfen nicht stillschweigend akzeptiert werden.

### Text in SVG

`<text>` wird vor dem Import nicht als editierbarer Text behandelt.

Empfohlenes Verhalten:

- Texte in Pfade umwandeln, bevor das SVG gespeichert wird,
- oder als nicht unterstützten Teil ablehnen,
- eingebettete Schriften nicht zulassen.

Dadurch werden abhängige Schriftarten vermieden.

### Ansicht-Rasterung

Das SVG wird zuerst in eine monofarbige interne Darstellung gebracht.

Für die Vorschau:

- Zeichenkette oder Daten-URL wird in ein Canvas gerastert,
- die interne Lösung wird in Pixeln zum Etiketten-DPI verarbeitet,
- `threshold` bestimmt Schwarz-Weiß,
- Transparenz wird weiß,
- SVG-Inhalt wird in `w`/`h` skaliert,
- Vorschau und Drucksimulation verwenden dieselbe Rasterfunktion.

Empfohlene Modusauswahl:

```js
mode: 'threshold'
threshold: 128
invert: false
```

Weitere Dithering-Modi können später ergänzt werden, sind aber für die erste Phase nicht erforderlich.

### Elementtyp

Ein neuer Elementtyp `svg` erhält mindestens:

```js
{
  id,
  type: 'svg',
  name,
  x,
  y,
  w,
  h,
  svgData,
  mode: 'threshold',
  threshold: 128,
  invert: false,
  locked,
  groupId
}
```

Alternativ kann `src` als Feldname verwendet werden. `svgData` ist klarer und sollte keine Base64- oder Dateiabhängigkeit außer dem bereinigten SVG-Text enthalten.

### Validierung

In `validateElement()` wird:

- `svgData` als nicht-leerer String geprüft,
- `threshold` als Ganzzahl 1 bis 254 geprüft,
- `mode` auf `threshold` begrenzt,
- `invert` als Boolean geprüft,
- Boxgröße positiv geprüft,
- `name` als optionaler String geprüft.

Beim Laden einer Vorlage wird kein SVG-Code ausgeführt.

Beim Laden oder Import wird das SVG erneut durch die Sanitierung geprüft.

### Speicher

Das SVG wird als bereinigter Text innerhalb der Vorlage gespeichert.

Bei Verwendung von `localStorage`:

- wird bestehendes `storageWarning` verwendet,
- wird eine klare Warnung angezeigt, wenn LocalStorage voll oder gesperrt ist,
- wird empfohlen, regelmäßig als JSON zu exportieren,
- darf kein stilles Abschneiden oder Speicherverlust erfolgen.

Die Dateigröße muss vor dem Einfügen begrenzt werden.

### UI

Im Element-Tab wird ein neuer Button `SVG importieren` angezeigt.

Nach dem Import wird ein `svg`-Element eingefügt und ausgewählt.

Eigenschaften:

- Breite,
- Höhe,
- Schwellwert,
- Invertierung,
- Sperre.

Der Schwellwert kann als Slider und Zahlenfeld verwendet werden.

### Tests

Mindestens:

- gültiges einfaches SVG wird akzeptiert,
- `<script>` wird abgelehnt,
- `<foreignObject>` wird abgelehnt,
- externes `href` wird abgelehnt,
- eingebettetes Rasterbild wird abgelehnt,
- CSS-Filter werden abgelehnt,
- lokale `<use>`-Referenz funktioniert,
- Viewbox wird geprüft,
- Dateigröße wird geprüft,
- Threshold 1 und 254,
- `invert`,
- Vorschau und Drucksimulation identisch,
- LocalStorage-Warnung,
- zerstörte SVG-Vorlage wird von der Validierung abgewiesen.

---

## Unterstufe C.3 – Vorlagen-Galerie

### Dateien

- `src/ui/templateGallery.js`
- `src/data/templates.js`
- `src/state.js`
- `index.html`
- `styles.css`
- `tests/state.test.js`

### Galerie

Die Galerie wird als Modal mit:

- echter Mini-Vorschau,
- Filter,
- Built-in-Vorlagen,
- Benutzervorlagen,
- optional den vorhandenen Beispiel-Layouts.

Filter:

- Alle,
- 50 × 30,
- 2 × 25 × 30,
- Eigene.

### Benutzervorlagen

Aktionen:

- Aktuelle Vorlage speichern,
- Name vergeben,
- Überschreiben bestätigen,
- Vorlage löschen,
- Benutzer-Vorlage laden.

Benutzervorlagen werden lokal in `localStorage` gespeichert.

Beim Laden wird `validateTemplate()` verwendet.

Ungültige gespeicherte Vorlagen dürfen die Galerie nicht vollständig blockieren.

Beim Speichern einer Vorlage werden kein Kalibrierungsprofil, keine Serienrecords und keine persönliche Druckhistorie übernommen.

### Vorschau

Die Vorschau soll echte Miniaturen mit der bestehenden SVG-/Druckrenderinglogik erzeugen.

Es darf kein separate ungetestete Vorschauformatierung verwendet werden.

### Undo

Das Laden einer Vorlage verwendet `replaceTemplate()` und erzeugt einen Rückgängig-Schritt.

Das Löschen einer Benutzervorlage benötigt eine klare Bestätigung oder einen lokalen Rückgängig-Mechanismus.

---

# Datenformat

## Einheitliche Vorlagenversion

`CURRENT_VERSION` wird auf `3` gesetzt.

`validateTemplate()` akzeptiert ausschließlich `version: 3`.

Vorlagen mit einer anderen oder fehlenden Version werden abgewiesen.

Alle eingebauten Vorlagen, Beispielvorlagen, gespeicherten Vorlagen und neu erzeugten Vorlagen verwenden dieselbe vollständige Struktur.

### Text

```js
{
  rotationDeg: 0,
  name: '',
  fontStyle: 'normal',
  underline: false,
  textTransform: 'none',
  letterSpacingMm: 0,
  inverted: false,
  paddingMm: 0.5
}
```

### Rechteck

```js
{
  rotationDeg: 0,
  name: '',
  lineStyle: 'solid'
}
```

### Linie

```js
{
  rotationDeg: 0,
  name: '',
  lineStyle: 'solid',
  arrowStart: false,
  arrowEnd: false
}
```

### QR

```js
{
  rotationDeg: 0,
  name: ''
}
```

### Barcode

```js
{
  rotationDeg: 0,
  name: ''
}
```

### Ellipse

```js
{
  rotationDeg: 0,
  name: '',
  lineStyle: 'solid',
  locked: false,
  groupId: null
}
```

### SVG

```js
{
  rotationDeg: 0,
  name: '',
  mode: 'threshold',
  threshold: 128,
  invert: false,
  locked: false,
  groupId: null
}
```

Bestehende JSON-Elemente dürfen keine neuen Felder enthalten, wenn sie validiert werden. Die Defaults müssen optional sein.

Ein Export darf neue Defaults schreiben oder unveränderte Felder behalten. Die Konsistenz ist wichtiger als eine minimale JSON-Dateigröße.

---

# Implementierungsarchitektur

## Gemeinsame Szenenlogik

`buildScene(template, record, services)` bleibt die gemeinsame Quelle für:

- Textlayout,
- Barcode-/QR-Code,
- Ellipsen,
- SVG-Rasterung,
- Warnungen,
- Platzhalter,
- Zeichnungsprimitiven.

SVG-Vorschau und Druckcanvas dürfen keine unabhängigen Geometrieformeln verwenden.

## Gemeinsame Geometrie

Alle Bounding-Box-, Rotations-, Verschiebungs- und Ausrichtungsoperationen müssen auf derselben geometrischen Definition basieren.

Für Linien ist eine vorhandene `getBounds()`-Implementierung verbindlich.

Für rotierte Rechtecke, Texte und SVG-Elemente muss eine gemeinsame Rotations-Bounding-Box verwendet werden.

## State und Undo

Keine Ausrichtungs-, Auswahl-, Ebenen-, Kopier- oder Warnungsaktion darf ungewollt Undo-Einträge erzeugen.

Dokumentänderungen müssen `store.update()` oder eine Transaktion verwenden.

Einfache UI-Aktualisierungen verwenden `store.select()`.

## Rendering

SVG- und Drucksimulationen dürfen:

- dieselben Werte,
- dieselbe DPI,
- dieselbe Textbreite,
- denselben Threshold,
- dieselbe Rotation,
- dieselbe SVG-Rasterungsfunktion

verwenden.

## Sanitierung

SVG-Dateien dürfen erst nach einer sicheren DOM-Sanitierung im Dokument oder State gespeichert werden.

Ein SVG darf niemals durch `innerHTML`, `<script>` oder `eval` ausgeführt werden.

---

# Tests

## Unit-Tests

Erforderliche Ergänzungen:

- `tests/state.test.js`
  - Ausrichtung,
  - Verteilung,
  - Sperren,
  - Ebenenreihenfolge,
  - Gummiband,
  - Kopieren,
  - Einfügen,
  - Elementrotation,
  - Ellipse,
  - SVG-Zwischenspeicherung.

- `tests/model.test.js`
  - ausschließlich einheitliche Version `3`,
  - Ablehnung älterer oder fehlender Versionen,
  - neue Defaults,
  - Rotation,
  - Linienarten,
  - Ellipse,
  - SVG-Validierung,
  - Benutzervorlagen.

- `tests/data.test.js`
  - Platzhalterchips,
  - Systemplatzhalter,
  - laufende Nummer,
  - Datum,
  - fehlende Felder,
  - Unicode-Transformation.

- `tests/render.test.js`
  - Rotation,
  - invertierter Text,
  - Textformatierung,
  - Linienmuster,
  - Ellipse,
  - SVG-Raster,
  - SVG/Sanitizing,
  - SVG und Drucksimulation,
  - Warnungszuordnung.

- `tests/pwa.test.js`
  - keine Offline-Caching-Verschlechterung,
  - keine neuen externen Abhängigkeiten.

## Tests nach jedem Paket

Für jedes abgeschlossene Unterpaket müssen mindestens ausgeführt werden:

```bash
npm test
npm run build
```

Zusätzlich ist ein manueller Browser-Test für:

- Desktop Maus,
- Touch-Gerät,
- Tastatur,
- Undo/Redo,
- Hell-/Dunkelmodus,
- Import und Export

erforderlich.

---

# Manuelle Prüfliste

## Layout

- die Werkzeugleiste bleibt beim Wechsel zwischen Entwurf, Drucksimulation und Serie sichtbar,
- die Werkzeugleistenhöhe bleibt in allen Ansichten konstant,
- Entwurfswerkzeuge erscheinen nur im Entwurf,
- Drucksimulationswerkzeuge bleiben in der Drucksimulation erreichbar,
- Serienwerkzeuge werden in die gemeinsame Toolbar übernommen,
- mobile Werkzeugleisten werden horizontal gewischt und bleiben innerhalb des Viewports,
- kein Vorschau-Sprung entsteht durch das Umschalten der Ansichten,
- kein horizontales Scrollen in der Sidebar,
- Ebenenliste auf kleinen Bildschirmen bedienbar,
- Platzhalter-Chips umbrechen oder scrollen ohne Überlappung,
- Gummiband bei Touch und Maus,
- SVG-Dateiauswahl funktional,
- Schwellwertslider bedienbar.

## Editor

- gesperrtes Element nicht verschiebbar,
- Ebenenliste kann verdeckte Elemente erreichen,
- Ausrichten, Verteilen und Einpassen arbeiten mit Linien,
- Copy/Paste kollidiert nicht mit Texteingabe,
- Warnungs-Sprung wählt das richtige Element,
- Auswahländerung erzeugt keinen Undo-Schritt.

## Druck

- Rotation in Vorschau und Druck gleich,
- invertierter Text wird schwarzweiß korrekt dargestellt,
- SVG-Vorschau entspricht Drucksimulation,
- SVG-Linien und Kanten bleiben nach der Schwellwertumwandlung stabil,
- Drucksimulation und Export haben keine Rasterabweichungen.

## Kompatibilität

- alle eingebauten Vorlagen verwenden Version `3`,
- alle `beispiel-layouts/*.json` werden auf Version `3` aktualisiert,
- gespeicherte und exportierte Vorlagen verwenden dieselbe vollständige Struktur,
- ältere oder fehlende Versionen werden verständlich abgewiesen,
- Export und Import verwenden dieselbe Validierung,
- beschädigte Vorlagen erzeugen verständliche Fehlermeldungen.

---

# Dokumentation und Hilfe

Nach Abschluss der Funktionspakete müssen aktualisiert werden:

- `src/data/helpContent.js`
- README-Dateien,
- JSON-Formatdokumentation,
- Tooltips,
- Export-/Import-Hilfe,
- Shortcut-Beschreibungen.

Danach müssen ausgeführt werden:

```bash
npm run docs:sync
npm run docs:check
npm test
npm run build
```

Neue Tastaturbefehle werden in:

- Hilfedialog,
- Tooltips,
- Shortcut-Texten

dokumentiert.

---

# Abnahmekriterien

Die Implementierung gilt erst als abgeschlossen, wenn:

1. sämtliche in den Stufen A und B beschriebenen Funktionen getestet sind,
2. mindestens die ausgewählten Stufen C implementiert und abgesichert sind,
3. alle Vorlagen ausschließlich das einheitliche Format Version `3` verwenden,
4. SVG-Dateien nur nach erfolgreicher Sanitierung gespeichert werden,
5. keine externen SVG-Ressourcen geladen werden,
6. Vorschau, Drucksimulation und Druck dieselben Geometrie- und Rasterregeln verwenden,
7. gesperrte Elemente in allen Ausrichtungs-, Einpass- und Verschiebeoperationen geschützt sind,
8. Auswahländerungen keine Undo-Einträge erzeugen,
9. Dokumentänderungen vollständig rückgängig gemacht werden können,
10. `npm test` und `npm run build` erfolgreich sind,
11. die manuelle Prüfliste für Desktop und Touch vollständig geprüft wurde,
12. kein zusätzliches Barcode-Symbologiemodell implementiert wurde.
