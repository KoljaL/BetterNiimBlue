# Implementierungsplan: Farben, Vorlagen und Entwürfe

## Ziel

Die Farbeinstellungen werden elementübergreifend verständlich und konsistent
benannt. Weiß bedeutet im Druckbild „unbedruckt“; transparente Bereiche lassen
darunterliegende Elemente durchscheinen. Weiße Bereiche überdecken sie dagegen.
QR-Codes und Barcodes bleiben unverändert.
Vorlagenverwaltung, Speichern und zuletzt bearbeitete Entwürfe werden
verständlicher und vor versehentlichem Verlust geschützt.

## Einstellungen

| Element | Einstellung | Auswahl |
| --- | --- | --- |
| Linie | Linienfarbe | Schwarz, Weiß |
| Rechteck | Konturfarbe | Schwarz, Weiß |
| Rechteck | Hintergrund | Transparent, Weiß, Schwarz |
| Kreis / Ellipse | Konturfarbe | Schwarz, Weiß |
| Kreis / Ellipse | Hintergrund | Transparent, Weiß, Schwarz |
| Text | Textfarbe | Schwarz, Weiß |
| Text | Hintergrund | Transparent, Weiß, Schwarz |
| SVG / Symbol | Hintergrund | Transparent, Weiß, Schwarz |
| SVG / Symbol | Schwarz und Weiß tauschen | An, Aus |
| QR-Code / Barcode | – | Keine Änderung |

- Die Kontur von Rechtecken und Ellipsen bleibt mit Linienbreite `0`
  ausblendbar. Eine Linie selbst behält ihre positive Mindestbreite.
- „Hintergrund“ bezeichnet bei Formen die Innenfläche, bei Text die
  Hintergrundfläche der Textbox und bei SVGs und Symbolen die gesamte
  Elementbox. Die vorhandene Ebenenreihenfolge bleibt maßgeblich.
- SVG-Transparenz ist nicht mit Weiß gleichzusetzen: Ein ausdrücklich weißer
  Grafikbereich überdeckt auch bei transparentem Elementhintergrund darunter
  liegende Inhalte. Farbtausch verändert Schwarz und Weiß der Grafik, nicht
  deren transparente Bereiche und nicht die gewählte Hintergrundfarbe.
- Weiß auf Weiß und Schwarz auf Schwarz sind erlaubt, auch wenn dadurch
  Inhalte unsichtbar werden können.
- Symbole sind SVG-Elemente und erhalten dieselben Einstellungen; es wird kein
  neuer Elementtyp eingeführt.

## Einheitliches Datenmodell und Vorlagen

Die folgenden Feldnamen sind der konkrete Vorschlag für die Implementierung.
Die sichtbare Bezeichnung „Hintergrund“ muss nicht dem internen Feldnamen
entsprechen.

| Element | Feld | Werte / Standard für neue Elemente |
| --- | --- | --- |
| Linie, Rechteck, Ellipse | `strokeColor` | `black`, `white`; Standard `black` |
| Rechteck, Ellipse | bestehendes `fill` | `none`, `white`, `black`; Standard `none` |
| Text | `textColor` | `black`, `white`; Standard `black` |
| Text | `background` | `none`, `white`, `black`; Standard `none` |
| SVG / Symbol | `background` | `none`, `white`, `black`; Standard `white` |
| SVG / Symbol | bestehendes `invert` | Boolean; Standard `false` |

`none` wird in der Oberfläche einheitlich als „Transparent“ angezeigt. Der
bestehende Wert `fill: "none"` bleibt im Dateiformat erhalten. Der
SVG-Schwellwert bleibt unabhängig davon verfügbar.

### Ein gemeinsamer Stand statt Formatversionen

Es gibt künftig nur das neue Vorlagenformat, ohne `version`-Feld,
Versionsumschaltung oder automatische Migration. Insbesondere gibt es keinen
Legacy-Rastermodus. `src/model/schema.js` und `builtInTemplate` erzeugen und
validieren ausschließlich die gemeinsame Struktur. Der frühere Textwert
`inverted` entfällt; Textfarbe und Hintergrund sind die einzigen maßgeblichen
Felder. Das SVG-Feld `invert` bleibt für den Farbtausch bestehen.

Alle zum Projekt gehörenden Vorlagen werden **im Zuge der Implementierung**
einmalig umgestellt:

- Standardvorlagen und neue Elemente in `src/model/schema.js`.
- Sämtliche eingebauten Systemvorlagen und deren Erzeugung in
  `src/data/templates.js`.
- Vorlagen-JSON-Dateien in `beispiel-layouts/` und `Typenschilder/` sowie
  weitere im Repository enthaltene Vorlagen und Vorlagenbeispiele. Reine
  Serien-Datensatzdateien, etwa `*-daten.json`, sind keine Vorlagen und bleiben
  unverändert.
- Vorlagen in Tests, Importbeispielen und Dokumentation; auch
  `Typenschilder/JSON-Import.md` auf den gemeinsamen Stand bringen.

Dabei Inhalte, Geometrie, Ebenen und beabsichtigtes Erscheinungsbild erhalten:
Schwarze Linien und Konturen bleiben schwarz; vorhandene Formfüllungen bleiben
erhalten. Bisher nicht invertierter Text wird schwarz mit transparentem
Hintergrund, bisher invertierter Text weiß mit schwarzem Hintergrund. Der
vorhandene `paddingMm`-Wert und seine Geometrie bleiben erhalten. Bisher nicht
invertierte SVGs und Symbole erhalten `background: "white"`, bisher
invertierte `background: "black"`; der vorhandene `invert`-Wert bleibt
erhalten. Aufgrund der neuen Alpha-Rasterung sind bei teiltransparenten Kanten
gegebenenfalls Abweichungen zu prüfen und die betroffenen Vorlagen
entsprechend anzupassen.

Die Farb- und Hintergrundfelder sind für die jeweiligen Elementtypen im
Vorlagenformat ausdrücklich anzugeben; die genannten Standardwerte gelten für
die Erzeugung neuer Elemente. Import und Validierung lehnen alte Vorlagen mit
`version` oder Text-`inverted`, fehlenden erforderlichen neuen Feldern und
ungültigen Werten mit einer verständlichen Fehlermeldung ab, statt sie
stillschweigend anders darzustellen. Andere bestehende optionale Felder bleiben
unverändert optional. Gespeicherte und exportierte Vorlagen enthalten nur das
neue Format; Speichern, Export / Import, Duplizieren und Undo / Redo erhalten
alle neuen Einstellungen.

Außerhalb des Repositorys und im Browser gibt es keine Vorlagen im alten
Format; eine Migration entfällt. Alte Formate werden beim Import mit einer
verständlichen Fehlermeldung abgelehnt und nicht als erfolgreicher Import
gemeldet. Diese bewusste Inkompatibilität wird dokumentiert. QR- und
Barcode-Daten und deren Darstellung bleiben unverändert.

## Rendering

### Gemeinsame Szene und Formen

- `src/render/scene.js`: Farben und Hintergrundgeometrie in der gemeinsamen
  Szene bereitstellen. Für Text dieselbe bestehende Berechnung für
  Hintergrundfläche, Innenabstand und Rotation für Schwarz und Weiß verwenden;
  bei Transparent keine Fläche zeichnen. Textfarbe einschließlich
  Unterstreichung unabhängig davon festlegen.
- `src/render/svgRenderer.js` und `src/render/printCanvas.js`: Linienfarbe
  sowohl für pixelgenau als Rechteck dargestellte horizontale / vertikale
  Linien als auch für schräge, gestrichelte und gepunktete Linien verwenden.
- Rechtecke und Ellipsen: Konturfarbe für alle Linienarten und Linienlagen
  verwenden. Hintergrund und Kontur unabhängig voneinander zeichnen. Dabei
  auch ausgefüllte Rechtecke mit weißer Kontur korrekt darstellen; die bisherige
  Optimierung „schwarze Füllung inklusive schwarzer Kontur“ darf keine weiße
  Kontur verschlucken.
- Vorschau, Simulation, PNG-Export, Einzel- und Mehrfachetikettendruck müssen
  dieselbe Szene, Zeichenreihenfolge und Farbwirkung verwenden.

### SVG und Symbol

Für die einheitliche Rasterung in `src/render/svgRaster.js`:

1. SVG auf einen transparenten Canvas rendern, ohne ihn vorab weiß zu füllen.
2. Den Farbwert der Grafikpixel anhand des vorhandenen Schwellwerts auf Schwarz
   oder Weiß reduzieren. Für einen deterministischen 1-Bit-Deckungsgrad gilt:
   Alpha unter `128` wird transparent, Alpha ab `128` deckend. Halbtransparente
   Kanten sind damit eine bewusste Rasterungsapproximation.
3. Bei aktiviertem Farbtausch nur deckende schwarze und weiße Grafikpixel
   tauschen. Transparente Pixel bleiben transparent.
4. In Vorschau und Druck zunächst den gewählten Hintergrund über die gesamte
   Elementbox zeichnen, sofern er nicht transparent ist; darauf die
   Grafikpixel. Bei transparentem Hintergrund bleiben darunterliegende
   Elemente sichtbar. Die Hintergrundfarbe wird nicht invertiert.
5. Raster-Cache und Vorladen müssen Schwellwert, Farbtausch, Größe und
   SVG-Inhalt berücksichtigen. Falls der Hintergrund in den Raster
   eingerechnet wird, muss auch er Bestandteil des Cache-Schlüssels und der
   Vorladespezifikation sein; andernfalls wird er ausschließlich beim Zeichnen
   separat angewendet.

Ladezustand und Fehler beim SVG-Rastern dürfen kein erfolgreiches, aber
unvollständiges Druckbild erzeugen:
Vorschau, PNG-Export und Druck müssen den tatsächlichen Rasterzustand
berücksichtigen und Fehler sichtbar melden. PNG-Export und Druck laden die
SVG-Raster für denselben festgehaltenen Vorlagenstand vor, den sie
anschließend ausgeben. Schlägt ein Raster fehl, wird vor der Ausgabe mit einer
sichtbaren Fehlermeldung abgebrochen. Ein temporäres Vorschau-Fallback
darf Transparenz oder Farbtausch nicht dauerhaft falsch darstellen.

Beim Einfügen aus der Symbolauswahl muss die gewählte weiße oder schwarze
Vorschau weiterhin dem eingefügten Ergebnis entsprechen: weiße Vorschau
erzeugt schwarzen Inhalt auf weißem Hintergrund, schwarze Vorschau weißen
Inhalt auf schwarzem Hintergrund. Anschließend sind beide Einstellungen
unabhängig bearbeitbar.

## Vorlagen und JSON-Import

### Vorlagenübersicht

- Eigene Vorlagen stehen vor den Systemvorlagen. Beide Bereiche erhalten
  eindeutig erkennbare Überschriften „Eigene Vorlagen“ und „Systemvorlagen“
  und eine optische Trennung. Die vorhandenen Formatfilter funktionieren
  weiterhin für beide Bereiche; der Filter „Eigene“ zeigt nur eigene Vorlagen.
- Namen eigener Vorlagen lassen sich direkt in der Vorlagenübersicht
  bearbeiten und dauerhaft speichern. Leere Namen werden abgelehnt; bei einem bereits
  vergebenen Namen wird nicht stillschweigend überschrieben. Systemvorlagen
  bleiben unverändert.
- Eigene Vorlagen sind separat gespeicherte Stände. Spätere Änderungen einer
  Arbeitskopie im Editor ändern sie nicht automatisch; das ausdrückliche
  Speichern beziehungsweise Überschreiben bleibt erhalten.
- Eigene Vorlagen liegen weiterhin lokal im Browserspeicher, nicht als
  eigenständige Sicherungsdateien. Beim Löschen von Browserdaten können sie
  verloren gehen; andere Browser und Geräte teilen sie nicht automatisch.
- Die Oberfläche bezeichnet diesen Bereich überall als „Vorlagen“ statt
  „Galerie“; die englische Oberfläche verwendet entsprechend „Templates“.

### Einzel- und Mehrfachimport

- Die Dateiauswahl für Vorlagen-JSON erlaubt die Auswahl mehrerer Dateien.
  Jede gültige importierte Vorlage erscheint automatisch unter „Eigene
  Vorlagen“. Auch eine per Drag-and-drop geladene Vorlagen-JSON wird dort
  aufgenommen; der bestehende Import von SVGs und Serien-Datensätzen bleibt
  davon getrennt.
- Der anfängliche Vorlagenname ist der Dateiname ohne `.json` und kann
  anschließend bearbeitet werden. Bei gleichen Namen wird nicht still
  überschrieben; stattdessen wird ein eindeutiger Name vergeben oder eine
  Entscheidung eingeholt. Das gilt auch für Namenskonflikte innerhalb
  desselben Mehrfachimports.
- Beim Einzelimport wird die gültige Vorlage wie bisher zusätzlich im Editor
  geöffnet. Beim Mehrfachimport werden die gültigen Vorlagen in „Eigene Vorlagen“
  aufgenommen; der aktuelle Editorinhalt bleibt unverändert.
- Jede Datei wird einzeln gelesen und gegen das gemeinsame Vorlagenformat
  geprüft. Ungültige Dateien und Lese- oder Speicherfehler werden mit
  Dateinamen sichtbar gemeldet; gültige Dateien werden unabhängig davon
  übernommen, soweit ihre Speicherung erfolgreich ist. Eine fehlgeschlagene
  Speicherung darf nicht als erfolgreiche Aufnahme gemeldet werden.
  Beim Einzelimport wird die Vorlage nur geöffnet, wenn ihre Speicherung
  erfolgreich war; andernfalls erscheint eine Fehlermeldung und der Editor
  bleibt unverändert. „Abbrechen“ in der Warnung vor dem Ersetzen bricht den
  gesamten Einzelimport ab.
- Bestehende eigene Vorlagen dürfen weder bei Namenskonflikten noch durch
  Schreibfehler oder das Überspringen ungültiger gespeicherter Einträge
  unbeabsichtigt verloren gehen. Der JSON-Import von Serien-Datensätzen bleibt
  ein eigener Vorgang.

## Arbeitsentwurf, Speichern und letzte Entwürfe

### Arbeitsentwurf und Menüs

- Der aktuelle Arbeitsentwurf wird automatisch im Browser gespeichert. Ein
  sichtbarer Status unterscheidet erfolgreiche Speicherung von einem Fehler;
  eine fehlgeschlagene Speicherung darf nicht als erfolgreich angezeigt werden.
- Vor dem Ersetzen eines seit der letzten bewussten Sicherung geänderten
  Entwurfs stehen **„Als eigene Vorlage speichern (Browser)“**,
  **„Verwerfen“** und **„Abbrechen“** zur Auswahl. Dies gilt für Neu, das
  Laden einer Vorlage oder eines anderen Entwurfs und den Einzelimport.
  Mehrfachimporte, die nur eigene Vorlagen ergänzen, ersetzen den Editorinhalt
  nicht und lösen diese Warnung daher nicht aus. Bei Abbruch oder fehlgeschlagener
  Speicherung bleibt der aktuelle Entwurf geöffnet und erhalten.
- Als bewusste Sicherung gilt das Speichern als eigene Vorlage oder der
  JSON-Export; die automatische Entwurfsspeicherung zählt nicht dazu.
  „Verwerfen“ bedeutet: Der aktuelle Stand wird nicht gesichert und der
  Wechsel findet statt.
- Beim Laden einer Vorlage entsteht eine Arbeitskopie. Ihre Änderungen
  überschreiben die gespeicherte eigene Vorlage nur durch ausdrückliches
  Speichern und gegebenenfalls nach Bestätigung.
- Das Menü **„Neu“** enthält die leeren Etikettenformate und den Abschnitt
  **„Letzte Entwürfe“**. Der Link zur Vorlagenübersicht und die Auflistung der
  Systemvorlagen entfallen aus diesem Menü; **„Vorlagen“** bleibt separat
  erreichbar.
- Das Menü **„Speichern“** bietet **„Als eigene Vorlage speichern (Browser)“**
  und **„Als JSON exportieren“**. Die entsprechenden Funktionen bleiben auch
  auf mobilen Geräten erreichbar.

### Letzte Entwürfe

- Die Liste zeigt zuletzt bearbeitete Entwürfe mit Namen und letztem Stand und
  bleibt über einen Reload hinaus erhalten. Beim Öffnen muss erkennbar sein,
  ob ein vorhandener Entwurf fortgesetzt oder eine neue Arbeitskopie erstellt
  wird.
- Für eine unverändert geöffnete System- oder eigene Vorlage wird nur ein
  Verweis auf ihre stabile Vorlagen-ID benötigt, kein zusätzlicher
  Vorlageninhalt; ein solcher Verweis öffnet immer den aktuellen Stand der
  Vorlage. Bearbeitete Stände werden zusätzlich separat im Browser
  gespeichert; ein freier Entwurf ohne Ausgangsvorlage benötigt ebenfalls
  einen gespeicherten Stand.
- Eine ausdrücklich gespeicherte eigene Vorlage ist ein separater Stand.
  Änderungen danach können erneut einen davon abweichenden Entwurf erzeugen.
  Die Speicherung von Entwurf und eigener Vorlage muss unabhängig bleiben.
- Wird eine eigene Vorlage gelöscht, werden auch ihre zugehörigen Einträge
  aus **„Letzte Entwürfe“** entfernt. Die Löschbestätigung weist ausdrücklich
  auf bearbeitete, nicht anderweitig gesicherte Stände hin. Bei Speicherfehlern
  darf die Löschung nicht als vollständig ausgegeben werden.
- Die Liste ist begrenzt; bei Überschreitung wird der älteste Eintrag
  automatisch entfernt und ein kurzer Hinweis angezeigt, ohne Rückfrage.
  Auch diese Liste ist nur im Browserspeicher und ersetzt keine
  externe JSON-Sicherung. Die bestehende Rückgängig-Historie bleibt davon
  getrennt und ist weiterhin keine dauerhafte Sicherung.

## Oberfläche und Dokumentation

- `src/ui/inspector.js`: die Tabelle oben für die jeweiligen Elementtypen
  umsetzen. Die bisherige Textoption „Invertiert (weiß auf schwarz)“ durch
  Textfarbe und Hintergrund ersetzen. SVG-Farbtausch eindeutig als „Schwarz
  und Weiß tauschen“ beschriften.
- Die deutschen und englischen Übersetzungen sowie Tooltips aktualisieren.
  Gleiche Einstellungen und Auswahlwerte erhalten dieselben Bezeichnungen;
  Tooltips erklären Transparenz, Überdeckung, SVG-Hintergrund und Farbtausch.
  „Innenabstand“ beschreibt den Texthintergrund unabhängig von dessen Farbe.
- Symbolauswahl, Hilfetexte und Hilfeaktionen auf die neuen Einstellungen
  abstimmen. `src/data/helpContent.js` ist die Quelle für die generierten
  Hilfeseiten; anschließend `npm run docs:sync` ausführen.
- Vorlagen, Import, Umbenennen, Arbeitsentwürfe, Speicherstatus und
  Datensicherung in beiden Sprachen sowie in Hilfe und Tooltips beschreiben.
  Die bestehenden Speicher- und Importaktionen in `src/state.js`, `src/main.js`
  und `src/ui/templateGallery.js` entsprechend anpassen.
- `JSON-Import.de.md` und `JSON-Import.md` um Felder, erlaubte Werte,
  SVG-Transparenz und die bewusste Inkompatibilität alter Vorlagen ergänzen.
  Versionsfelder und Beispiele des alten Formats entfernen.

## Prüfung und Abnahme

1. **Modell und Vorlagen:** Alle umgestellten Standard-, System- und
   JSON-Vorlagen validieren und laden, einschließlich `Typenschilder/`.
   Inhalte und beabsichtigtes Erscheinungsbild mit dem bisherigen Stand
   vergleichen. Standardwerte, neue Werte, ungültige und fehlende Pflichtfelder,
   Export / Import und Undo / Redo prüfen. Alte Vorlagen mit `version` oder
   Text-`inverted` müssen verständlich abgelehnt werden. Umgestellte SVGs
   erhalten je nach bisherigem `invert` weißen oder schwarzen Hintergrund.
2. **Linien und Formen:** Schwarz und Weiß über dunklem Hintergrund für
   horizontale, vertikale und schräge Linien sowie alle Linienarten prüfen;
   bei Formen auch alle Linienlagen, runde Ecken, Konturbreite `0`, alle
   Füllungen und insbesondere weiße Kontur mit schwarzer Füllung.
3. **Text:** Beide Textfarben mit allen drei Hintergründen prüfen, einschließlich
   Innenabstand, Unterstreichung, Rotation und Etikettenrand. Transparent
   lässt darunterliegende Inhalte sichtbar; Weiß überdeckt sie.
4. **SVG / Symbol:** Schwarze, weiße, transparente und teiltransparente
   Pixel; beide Farbtauschzustände und alle drei Hintergründe prüfen.
   Alpha `127` bleibt transparent, Alpha `128` wird deckend.
   Transparente Löcher, explizit weiße Grafikflächen, Skalierung, Rotation,
   Schwellwert und Cache-Wechsel abdecken. Beide Symbolauswahl-Hintergründe,
   deren eingefügtes Ergebnis und Export / Import prüfen.
5. **Ausgabepfade:** Überlappende Elemente in SVG-Vorschau, Drucksimulation,
   PNG und Druckcanvas vergleichen; auch Mehrfachetiketten und Rastervorladen
   prüfen. Weiße Objekte müssen schwarze darunterliegende Inhalte aussparen.
   Ein defektes SVG bricht PNG-Export und Druck vor der Ausgabe mit Fehler ab;
   Änderungen während des Vorladens verändern die laufende Ausgabe nicht.
6. **Unverändert:** QR-Code, Barcode, Ruhezone, Klartext und Serien-Datensätze
   dürfen sich nicht ändern.
7. **Sprache / Hilfe:** Deutsche und englische Beschriftungen, Tooltips und
   generierte Dokumentation prüfen.
8. **Vorlagen und Import:** Eigene vor Systemvorlagen mit Überschriften und
   funktionierenden Filtern prüfen. Einzel- und Mehrfachimport, Dateinamen,
   Umbenennen und Namenskonflikte, gemischte gültige und ungültige Dateien,
   Lese- und Speicherfehler sowie Reload abdecken. Der Einzelimport öffnet den
   Editor nur nach erfolgreicher Speicherung, der Mehrfachimport verändert ihn
   nicht. Gespeicherte Einträge bleiben
   bei Fehlern erhalten; Serien-Datensatz- und SVG-Import funktionieren weiter.
9. **Arbeitsentwürfe:** Speicherstatus und Fehler, Warnung beim Ersetzen,
   alle drei Entscheidungen sowie Neu und Speichern auf Desktop und Mobilgeräten
   prüfen. Unveränderte Vorlagen nur als ID speichern; bearbeitete und freie
   Entwürfe nach Reload wiederherstellen. Gespeicherte Vorlagen und Arbeitskopien
   müssen unabhängig bleiben. Löschen einschließlich verknüpfter Entwürfe,
   Warnung vor Verlust, automatisches Entfernen des ältesten Eintrags mit
   Hinweis und Speicherfehler abdecken. Verweise öffnen den aktuellen
   Vorlagenstand; Autosave setzt die Warnung beim Ersetzen nicht zurück.
   Mehrfachimport darf den aktuellen Entwurf nicht ersetzen.

Gezielt `node --test tests/model.test.js tests/render.test.js tests/state.test.js
tests/i18n.test.js tests/help.test.js` ausführen, anschließend `npm run
docs:check` und bei Bedarf `npm test`. Vorlagenübersicht, Menüs und
Dateiauswahl zusätzlich im Browser prüfen. Für tatsächliches Überdecken und
SVG-Alpha ebenfalls im Browser oder mit pixelbasierten Canvas-Tests prüfen; reine Szenen- oder
Mock-Aufrufprüfungen reichen dafür nicht aus.
