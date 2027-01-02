# Benutzerhilfe

[English](./doku.md) · **Deutsch**

[App öffnen](https://koljal.github.io/BetterNiimBlue/) · [Zurück zur README](./README.de.md)

Diese Anleitung ist auch direkt in der App über **Hilfe** verfügbar. Bedienelemente bieten zusätzliche Hinweise, wenn du mit der Maus darüberfährst oder sie per Tastatur auswählst.

## Tastaturkürzel

| Aktion | Eingabe |
| --- | --- |
| Mehrfachauswahl | Shift- oder Cmd/Strg-Klick; auf freier Fläche ziehen |
| Alles auswählen | Cmd/Strg+A |
| Ein Element einer Gruppe auswählen | Alt-Klick |
| Auswahl um 0,1 mm / 1 mm verschieben | Pfeiltasten / Shift + Pfeiltasten |
| Rückgängig / Wiederholen | Cmd/Strg+Z / Cmd/Strg+Y oder Cmd/Strg+Shift+Z |
| Kopieren / Einfügen | Cmd/Strg+C / Cmd/Strg+V |
| Duplizieren / Löschen | Cmd/Strg+D / Entf |
| Gruppieren / Gruppierung lösen | Cmd/Strg+G / Cmd/Strg+Shift+G |
| Vorlage als JSON speichern | Cmd/Strg+S |
| Text / Code bearbeiten | Doppelklick auf das Element |
| Ohne Einrasten skalieren | Alt beim Ziehen eines Griffs |
| QR-Code quadratisch skalieren | Shift beim Ziehen einer Ecke |

## Ausführliche Benutzerhilfe

Der folgende Abschnitt wird gemeinsam mit der In-App-Hilfe aus [`src/data/helpContent.js`](./src/data/helpContent.js) erzeugt. Bitte dort bearbeiten und anschließend `npm run docs:sync` ausführen.

<!-- BEGIN GENERATED HELP -->
### Schnellstart und Orientierung

BetterNiimBlue gestaltet Etiketten für NIIMBOT-Drucker direkt im Browser. Öffne https://koljal.github.io/BetterNiimBlue/ in Chrome oder Edge. Alternativ kannst du die App über einen lokalen Webserver starten.

Eine direkt geöffnete HTML-Datei (file://) funktioniert wegen der ES-Module nicht. Safari und Firefox unterstützen die benötigten Druckerschnittstellen nicht.

Klicke auf **Neu ▾**, um eine leere Vorlage im gewünschten Format anzulegen oder einen zuletzt bearbeiteten Entwurf fortzusetzen. Bei ungespeicherten Änderungen fragt die App vorher nach.

Passe die Beispiele an oder füge Text, Rechtecke, Ellipsen, Linien, QR-Codes, Code-128-Barcodes, Symbole oder SVG-Grafiken hinzu.

Über **Vorlagen** in der Kopfleiste öffnest du deine eigenen Vorlagen und die Systemvorlagen mit Live-Vorschauen und Formatfiltern (**Alle**, „50 × 30“, „2 × 25 × 30“, „Eigene“). Eigene Vorlagen stehen getrennt über den Systemvorlagen und werden lokal im Browser gespeichert.

Eigene Vorlagen lassen sich direkt umbenennen, nach Rückfrage überschreiben, samt zugehörigen Entwürfen löschen oder per JSON (einzeln oder mehrfach) importieren.

Die Doppelvorlagen verwenden den Mehrfachmodus: Für zwei gleiche Etiketten die Kopienzahl auf 2 setzen; alternativ zwei Datensätze drucken. Ein einzelnes Etikett lässt den zweiten Platz leer.

Die Arbeitsbereiche im Überblick:

- **Entwurf** zeigt den bearbeitbaren Arbeitsbereich mit ein- und ausblendbaren Millimeter-Linealen.
- **Drucksimulation** zeigt das schwarz-weiße Druckbild.
- **Serie** verwaltet Datensätze und ihre Vorschauen.
- Rechts findest du unter **Element** die Auswahl-Eigenschaften und unter **Etikett** die Etiketteneinstellungen und Ebenenliste.
- **Drucken** enthält Verbindung, Druckaufträge und Kalibrierung; **Einstellungen** enthält Sprache, Darstellung und Tooltip-Anzeige.

**Hilfe** links neben dem Hell-/Dunkel-Symbol öffnet diese Anleitung. Schließe sie mit **Schließen**, Escape oder einem Klick auf den abgedunkelten Hintergrund.

Tooltips erklären Bedienelemente beim Darüberfahren oder beim Tastaturfokus. Escape blendet einen Tooltip aus.

Das Hell-/Dunkel-Symbol speichert die Darstellung lokal, verändert aber weder Etikett noch Druckbild.

### Vorlagen, Datensätze und sichere Speicherung

**Öffnen** erlaubt die Auswahl einer oder mehrerer JSON-Vorlagen. Eine einzelne Datei wird als eigene Vorlage gespeichert und im Editor geöffnet; mehrere Dateien werden direkt unter „Eigene Vorlagen“ importiert, ohne den aktuellen Arbeitsentwurf zu ersetzen. Bereits vergebene Namen erhalten automatisch eine eindeutige Nummer statt stillschweigend zu überschreiben.

**Speichern ▾** bietet **Als eigene Vorlage speichern (Browser)** (lokal im Browser) sowie **Als JSON exportieren** (lädt eine JSON-Sicherung ohne Datensätze und Kalibrierung herunter; Strg/Cmd+S).

Du kannst Vorlagen-JSON-Dateien, eine Datensatzdatei (.json, .csv, .tsv, .txt) oder eine Vektor-SVG-Datei (.svg) ins Fenster ziehen. Ein JSON-Objekt wird als Vorlage behandelt, ein JSON-Array als Datensatzliste.

Rasterbilder wie PNG, JPG, GIF, WebP, BMP oder TIFF werden beim Import abgelehnt. Alte Vorlagenformate mit „version“ oder Text-„inverted“ werden bewusst mit einer Fehlermeldung abgelehnt.

Das vollständige Vorlagen- und Datensatzformat mit Beispielen steht in JSON-Import.de.md im Repository.

Arbeitsentwurf, zuletzt bearbeitete Entwürfe, eigene Vorlagen, Datensätze, Einstellungen, Kalibrierung und das zuletzt gekoppelte Bluetooth-Gerät werden im LocalStorage dieses Browsers gespeichert. Automatisches Speichern sichert den Entwurf lokal und zeigt den Status an, ersetzt aber kein ausdrückliches Speichern oder einen JSON-Export. Beim Verlassen eines geänderten Entwurfs kannst du speichern, verwerfen oder abbrechen.

Bei gesperrtem oder vollem Speicher erscheint eine Warnung. Eigene Vorlagen speichern nur das Vorlagen-JSON, keine Datensätze, Kalibrierung oder Druckverläufe.

### Einstellungen, Sprache und Tooltips

Der rechte Seitenreiter **Einstellungen** enthält Sprache, Darstellung und die Anzeigeoptionen für Tooltips.

Unter **Sprache** wählst du **System / Browser** (folgt der Browser-Sprache: Deutsch → Deutsch, alles andere → Englisch), **English** oder **Deutsch**. Ein Sprachwechsel aktualisiert die gesamte Oberfläche sofort, ohne Dokument, gespeicherte Vorlagen, Datensätze oder Kalibrierung zu verändern.

**Tooltips anzeigen** aktiviert oder deaktiviert sämtliche Tooltips der Anwendung.

Eine deaktivierte Anzeige entfernt einen gerade sichtbaren Tooltip.

**Tooltip-Verzögerung** läuft zwischen 0 und 2000 Millisekunden. Der Regler und das Zahlenfeld sind synchron. 0 ms bedeutet ohne Wartezeit; 500 ms ist der Standardwert.

Bei Tastaturfokus und Mauszeiger gilt dieselbe Verzögerung.

Ungültige Verzögerungswerte werden als Eingabefehler markiert und nicht übernommen. Der letzte gültige Wert bleibt erhalten.

Einstellungen werden lokal im Browser gespeichert; bei Speicherproblemen erscheint die vorhandene Speicherwarnung.

Unter Browserdaten lädt **JSON exportieren** alle BetterNiimBlue-Einträge (bnb.\*) mit ihren Rohwerten 1:1 als JSON-Sicherung herunter. **Alles löschen** löscht nach Rückfrage nur die BetterNiimBlue-Einträge (bnb.\*) im LocalStorage und lädt die App neu; Einträge anderer Apps bleiben unberührt.

### Als App installieren

Klicke oben auf **Installieren**. Unterstützte Chromium-Browser öffnen dann den nativen Installationsdialog.

Der Dialog ist freiwillig; die App startet ihn nicht automatisch. Wenn er nicht angeboten wird, zeigt die App Hinweise für Chrome, Edge, Safari oder einen anderen Browser.

Die Installation wird auf dem Startbildschirm oder im Desktop-Anwendungsmenü verfügbar. Nach der Installation wird der Installationsbutton im Standalone-Fenster ausgeblendet.

Der Browser entscheidet selbst, ob und wann eine Installation möglich ist.

Die PWA benötigt einen sicheren Kontext: localhost beim lokalen Test oder HTTPS im Netzwerk bzw. im Hosting. Ohne HTTPS, außerhalb unterstützter Browser oder auf nicht unterstützten Plattformen bleibt die manuelle Installation möglich oder kann nicht angeboten werden.

Die PWA ist keine vollständige Offline-Version. Der Service Worker erzeugt absichtlich keinen App-Cache und bietet keine Garantie, dass die Anwendung nach einem Offline-Neustart verfügbar ist.

Gespeicherte Vorlagen und Daten bleiben LocalStorage, Bluetooth- und USB-Druck funktionieren weiterhin nur innerhalb der bestehenden Browsergrenzen.

### Elemente auswählen, bewegen und anordnen

Ein Klick auf ein Element wählt es aus und zeigt rechts unter **Element** seine Eigenschaften. Ziehen verschiebt ungesperrte Elemente.

Ein Klick auf die freie Fläche hebt die Auswahl auf; dann erscheinen rechts die Etiketteneinstellungen. Eine Gummiband-Auswahl (auf freier Fläche ziehen) markiert alle berührten Elemente.

Shift- oder Strg/Cmd-Klick beziehungsweise Shift beim Gummiband erweitert oder verkleinert die Auswahl. Bei Gruppen wählt Alt-Klick ein einzelnes Mitglied.

Ziehe die Griffe der Auswahl, um ihre Größe zu ändern; bei Linien verschiebst du damit die Endpunkte. Shift beim Ziehen einer QR-Ecke erzwingt ein exaktes 1:1-Quadrat.

Alt beim Ziehen eines Griffs deaktiviert das Einrasten. Die Pfeiltasten verschieben die Auswahl um 0,1 mm, Shift+Pfeiltaste um 1 mm.

Gesperrte Elemente lassen sich weiterhin auswählen und über Eigenschaften bearbeiten, aber nicht verschieben oder skalieren.

**Duplizieren** erstellt Kopien der Auswahl. **Löschen** entfernt die Auswahl.

**Gruppieren** verbindet mindestens zwei ausgewählte Elemente für gemeinsame Auswahl und Bewegung; **Gruppierung lösen** entfernt deren Gruppierung, nicht die Elemente.

Unter **Anordnen** findest du Ausrichten-Funktionen (Links, X-Mitte, Rechts, Oben, Y-Mitte, Unten, auf dem Etikett zentrieren), Verteilen (bei drei oder mehr Elementen), Ebenen-Buttons (↑, ↓, **⤒ Vorn**, **⤓ Hinten**) sowie **Breite füllen** und **Höhe füllen** zum Einpassen an die Ränder.

Die klappbare Ebenenliste unter **Etikett** zeigt alle Elemente mit Name, Sperre, Auswahl und Z-Reihenfolge. Ein Klick auf eine Warnung in der Statusleiste oder auf einer Serienkarte springt direkt zu den betroffenen Elementen; Alt-Klick in der Statusleiste öffnet die Drucksimulation.

Das Raster legt die Schrittweite für das Einrasten fest; „aus“ deaktiviert es. Hilfslinien unterstützen das Ausrichten an Kanten, Mittelpunkten und Rändern.

**Lineale** blendet oben und links im Entwurf Millimeter-Lineale ein oder aus, die Format, Zoom und Scrollposition folgen und in Simulation, Serie und Export nicht erscheinen. Alle drei Optionen sind unabhängig voneinander.

Die Zoomtasten verändern nur die Bildschirmdarstellung. **Einpassen** passt das Etikett in den verfügbaren Arbeitsbereich ein.

- Rückgängig: Strg/Cmd+Z.
- Wiederholen: Strg/Cmd+Y oder Strg/Cmd+Shift+Z.
- Kopieren/Einfügen: Strg/Cmd+C und Strg/Cmd+V (außerhalb von Eingabefeldern und offenen Dialogen; Einfügen versetzt fortlaufend um 2 mm).
- Alles auswählen: Strg/Cmd+A.
- Duplizieren: Strg/Cmd+D.
- Löschen: Entf/Backspace außerhalb von Eingabefeldern.
- Gruppieren: Strg/Cmd+G.
- Gruppierung lösen: Strg/Cmd+Shift+G.

Ein Doppelklick auf Text oder einen Code öffnet dessen Inhaltsfeld.

### Eigenschaften, Text und Codes

Ohne Auswahl stellst du Breite, Höhe, Eckenradius, Auflösung und Ränder des Etiketts ein. Maße und Positionen sind in Millimetern angegeben.

Die Auflösung in dpi bestimmt die Umrechnung in Druckpixel und sollte zum Drucker passen. Ränder sind Orientierungshilfen, keine automatische Verschiebung des Inhalts.

Bei einer Auswahl kannst du optional einen lesbaren **Name** für die Ebenenliste vergeben und das Element über **Drehung** in 90°-Schritten (0°, 90°, 180°, 270°) um seine Mitte drehen. X und Y bestimmen die Position ab der linken oberen Etikettenecke; Breite und Höhe den Elementbereich.

Linien nutzen die Koordinaten ihrer beiden Endpunkte sowie **Linienfarbe** (Schwarz oder Weiß) und durchgezogene, gestrichelte oder gepunktete Linienarten. Rechtecke bieten Eckenradius, Linienbreite (0 blendet die Kontur aus), Linienlage, **Konturfarbe**, **Hintergrund** und durchgezogene, gestrichelte oder gepunktete Konturen.

Ellipsen verwenden Breite und Höhe als Oval oder Kreis und unterstützen Linienbreite (0 blendet die Kontur aus), Linienlage, **Konturfarbe**, **Hintergrund** sowie durchgezogene, gestrichelte oder gepunktete Konturen.

**Transparent** als Hintergrund lässt darunterliegende Ebenen durchscheinen; Weiß bedeutet im Druckbild unbedruckt und überdeckt darunterliegende Inhalte. Weiß auf Weiß und Schwarz auf Schwarz sind erlaubt.

Text bietet Inhalt, Schriftgröße in Punkt, Schriftart, normalen oder fetten Schnitt, Kursivschrift, Unterstreichung, **Textfarbe** (inklusive Unterstreichung), **Hintergrund** (Transparent, Weiß oder Schwarz mit einstellbarem Innenabstand) und Schreibweise.

Der Buchstabenabstand ist von 0 bis 5 mm einstellbar und wird bei Messung und Umbruch berücksichtigt. Horizontale und vertikale Ausrichtung sowie Zeilenhöhe steuern die Position.

**Überlauf** entscheidet, was mit zu langem Text passiert: Verkleinern passt die Schrift an, Umbrechen verteilt Text auf Zeilen, Abschneiden begrenzt den sichtbaren Inhalt, Warnen weist auf Überlauf hin. Prüfe lange Texte in der Simulation.

QR-Codes bieten Fehlerkorrektur L, M, Q oder H und die Aktion **Quadratisch machen** (1:1). Eine höhere Stufe verträgt mehr Beschädigung, braucht aber bei gleichem Inhalt mehr Module und damit ausreichend Platz.

Die Ruhezone ist der freie Rand in Modulbreiten. Code-128-Barcodes können ihren Inhalt zusätzlich als Klartext anzeigen.

Zu kleine Codes oder unzureichende Ruhezonen können unlesbar sein; Warnungen vor einem echten Testdruck beheben.

In Text- und Code-Inhalte kannst du Platzhalter wie \{\{name\}\} schreiben oder über die Platzhalter-Chips unterhalb des Inhaltsfelds direkt einfügen. Der jeweils aktive Datensatz ersetzt sie.

Für Serien gibt es zusätzlich \{\{\_nr\}\}, \{\{\_nr04\}\}, \{\{\_gesamt\}\}, \{\{\_datum\}\}, \{\{\_monat\}\} und \{\{\_jahr\}\}. Nummern laufen in tatsächlicher Druckreihenfolge ab 1; Kopien werden einzeln gezählt.

Datum, Monat und Jahr verwenden das Druckdatum. Diese Systemfelder benötigen keine Datensatzspalte.

Fehlende normale Felder werden als Warnung angezeigt. Die Datensatzpfeile unten wechseln die Vorschau, ändern aber nicht die Vorlage.

Mit **\+ Symbol** öffnest du die eingebaute, lizenzfreie Piktogramm-Bibliothek mit Suchfeld und Umschalter zwischen weißem und schwarzem Vorschau-Hintergrund. Ein Klick fügt das Symbol als SVG-Element passend zur Vorschau ein (weiße Vorschau = weißer Hintergrund ohne Farbtausch; schwarze Vorschau = schwarzer Hintergrund mit Farbtausch). Beide Einstellungen lassen sich anschließend unabhängig ändern.

Mit **\+ SVG** (oder per Drag-and-Drop einer .svg-Datei) importierst du lokale Vektor-Logos. Die App prüft jede SVG-Datei streng per Allowlist: Skripte, Ereignisattribute, Inline-Styles, eingebettete Rasterbilder (&lt;image&gt;), externe Referenzen, Filter, Animationen sowie &lt;text&gt;-Elemente werden abgelehnt.

Texte bitte vor dem Import in Pfade umwandeln. Zulässig sind Dateien bis 2 MB, maximal 100.000 Zeichen und eine viewBox bis 5.000 Einheiten pro Achse.

Vorschau, Drucksimulation, PNG-Export und Druck verwenden dasselbe deterministische 1-Bit-Rasterbild (längste Kante max. 600 px) mit einstellbarer Schwelle (1–254), **Hintergrund** (Transparent, Weiß oder Schwarz) und **Schwarz und Weiß tauschen**. Pixel mit Alpha &lt; 128 werden transparent, ab Alpha &gt;= 128 deckend schwarz oder weiß. Der Farbtausch wirkt nur auf deckende Grafikpixel, nicht auf Transparenz oder den Elementhintergrund. Schlägt das Rastern fehl, brechen PNG-Export und Druck mit einer Fehlermeldung ab.

Ungültige Zahleneingaben werden rot markiert und nicht übernommen. Beim Verlassen des Feldes wird wieder der gültige Wert angezeigt.

Änderungen an gültigen Eigenschaften wirken direkt; für eine Korrektur kannst du **Rückgängig** nutzen.

### Serien, Spalten-Zuordnung und PNG-Kontaktbogen

Öffne **Serie** und lade Daten über **Daten importieren (CSV/TSV/JSON) …** oder füge CSV, TSV beziehungsweise ein JSON-Array in das Textfeld ein. **Eingefügtes übernehmen** startet den Import.

Eine JSON-Liste wird direkt übernommen; Tabellen zeigen zunächst die Spalten-Zuordnung.

Prüfe bei Tabellen das Trennzeichen und ob die erste Zeile eine Kopfzeile ist. Ordne jedem Platzhalter eine Spalte zu; **— nicht zuordnen —** lässt dieses Feld leer.

Die Tabelle zeigt die ersten fünf Datenzeilen zur Kontrolle. Erst **N Datensätze übernehmen** ersetzt die bisherige Liste.

**Abbrechen** verwirft nur die noch offene Tabellen-Zuordnung. **Datensätze leeren** entfernt die gesamte importierte Liste, nicht die Vorlage.

**Alle** wählt sämtliche Etiketten für Export und Druck aus, **Keine** hebt die Auswahl auf. Die Checkbox jeder Karte wählt nur dieses Etikett; die Kopienzahl daneben gilt für den Druck.

Ein Klick auf die Kartenvorschau öffnet den betreffenden Datensatz im Entwurf. Ohne Datensätze gibt es eine Karte für das aktuelle Etikett.

Die Vorschau kann zwischen dem Layout und der 1-Bit-Simulation wechseln. **PNG-Spalten** bestimmt die Spaltenzahl des Kontaktbogens (1–12).

**PNG exportieren** lädt einen Kontaktbogen der ausgewählten Etiketten herunter, bei großen Serien mehrere PNG-Dateien. Jedes ausgewählte Etikett erscheint einmal (mit dem ersten zugehörigen Laufnummern-Kontext); die Druck-Kopienzahl vervielfacht es im PNG nicht.

Diese Vorschau ist kein kalibrierter Druckkopfbeschnitt.

Unter **Drucken** kannst du **Mehrere pro Trägerfläche** wählen. Die Vorlage beschreibt weiterhin nur das kleine Etikett; Breite und Höhe darunter bleiben unverändert.

Die Druckanordnung legt zusätzlich Trägergröße, Raster, Drehung, Zwischenabstand und Außenrand fest. Ein passender Vorschlag übernimmt eine gültige Anordnung; die Vorschau zeigt jede Trägerfläche mit belegten und leeren Druckplätzen.

Der Assistent **Anzahl** berechnet für 1–5 Plätze passende 0°- oder 90°-Varianten. **Entwurf umrechnen** skaliert und zentriert den Entwurf einmalig auf das endgültige kleine Etikett und ist ein Rückgängig-Schritt.

Starkes Verkleinern oder zu kleine Schrift wird gewarnt. Unter **Erweitert** bleiben Reihen, Spalten, Abstände und Ränder manuell einstellbar.

Beim Zurückstellen auf 1 Etikett wird der Entwurf nicht automatisch vergrößert. **Auf Trägergröße hochskalieren** passt ihn ausdrücklich auf die gewählte Trägerfläche an.

Änderungen von Anzahl, Drehung oder Trägermaß skalieren nicht stillschweigend weiter.

Eine Datenzeile beziehungsweise jede Kopie erzeugt ein kleines Etikett. Die Plätze werden in Reihenfolge gefüllt; nicht belegte Plätze am Ende bleiben leer und werden nicht durch zusätzliche Datensätze aufgefüllt. „7 kleine Etiketten · 3 Trägerflächen (3 + 3 + 1)“ bedeutet beispielsweise drei zusammengesetzte Druckseiten.

Im Mehrfachmodus exportiert **PNG exportieren** zusammengesetzte Trägerflächen statt einzelner Etiketten. Vorschau, PNG und Druck verwenden dieselbe Reihenfolge und dieselbe Seitenzuordnung.

**Ausgewählte drucken** wechselt zum Druckerbereich und startet einen Auftrag für die Auswahl einschließlich ihrer Kopienzahlen. Prüfe zuerst Warnungen, Verbindung und Kalibrierung.

Die aktive Datensatzvorschau ist unabhängig von der Serienauswahl.

### Drucksimulation und Druckeinstellungen

Die Drucksimulation zeigt das in Schwarz und Weiß umgerechnete Etikett. Die Schwelle (1–254) legt fest, ab welcher Helligkeit ein Pixel schwarz wird; ein höherer Wert macht mehr Pixel schwarz.

Die Dichte (1–5) steuert dagegen die Druckintensität am Gerät, nicht die Bildschirmfarbe.

**Kalibrierung anwenden** schaltet die gespeicherte Positions-, Drehungs- und Skalierungskorrektur in der Simulation ein oder aus. Es verändert nicht das gespeicherte Profil.

Ist das Etikett breiter als der Druckkopf, wird das echte Druckbild mittig beschnitten; die Simulation markiert den nicht druckbaren Bereich grau.

Eine Bildschirmvorschau garantiert weder den tatsächlichen Druck noch die Lesbarkeit von QR-Codes und Barcodes. Prüfe das Ergebnis am Gerät mit einem Testdruck und scanne gedruckte Codes, besonders bei kleinen Modulen.

Der Mehrfachmodus ist nur für eine ausreichend große, durchgehend bedruckbare Rolle oder Fläche geeignet. Vorgestanzte Einzel-Etiketten werden nicht physisch in mehrere kleine Etiketten geteilt.

Zu kleine Druckkopfflächen oder Layouts außerhalb des Trägers werden vor dem Druck abgewiesen statt unbemerkt beschnitten.

### Drucker verbinden und kalibrieren

Unter **Drucken** öffnet **Bluetooth verbinden** die Geräteauswahl des Browsers. Schalte den NIIMBOT ein und erteile den Zugriff.

Web Bluetooth unterstützt nur Bluetooth Low Energy, nicht klassisches Bluetooth SPP. **USB (Seriell) verbinden** öffnet stattdessen die Auswahl eines seriellen Anschlusses.

Verfügbarkeit hängt von Browser, Betriebssystem und Gerät ab.

Modell, Auflösung, Druckrichtung und Druckkopfbreite werden nach Möglichkeit vom Gerät ermittelt. **Auto** ist die empfohlene Einstellung für Druckaufgabe und Druckrichtung.

Manuelle Vorgaben überschreiben die Erkennung; eine falsche Druckaufgabe kann den Druck verhindern. Eine leere Druckkopfbreite verwendet die Erkennung beziehungsweise Modellvorgaben.

Bei einer Auflösungswarnung übernimmt **Auf … dpi umstellen** die Geräteauflösung in die Vorlage.

Die Kalibrierung korrigiert den Druck, nicht die Geometrie der Vorlage. Versatz X/Y verschiebt das Druckbild, Drehung dreht es und Skalierung X/Y streckt oder staucht es; 1 bedeutet unveränderte Größe.

Das Profil wird lokal pro Druckermodell und Etikettengröße gespeichert und nicht mit der Vorlage exportiert.

**Testbild anzeigen** blendet eine Kalibrierungsvorschau ein oder aus, ohne zu drucken. **Testdruck** druckt eine Kalibrierungsseite.

Messe das Ergebnis und passe das Profil an. **Zurücksetzen** setzt nur das aktuelle Kalibrierungsprofil auf Versatz 0, Drehung 0 und Skalierung 1 zurück.

### Automatische Bluetooth-Verbindung und Grenzen

**Bluetooth automatisch verbinden &amp; halten** ist optional. Kopple den Drucker zuerst einmal mit **Bluetooth verbinden**.

Die App speichert die Option und das zuletzt gekoppelte Gerät lokal. Auf macOS muss Google Chrome in den Systemeinstellungen Bluetooth-Zugriff erhalten.

Für automatische Verbindung nach einem Neuladen braucht Chrome derzeit das experimentelle Flag chrome://flags/#enable-experimental-web-platform-features. Es schaltet getDevices() und watchAdvertisements() frei.

Ohne diese Funktionen ist nach dem Neuladen erneut manuelles Verbinden nötig; Wiederverbinden innerhalb derselben Sitzung kann trotzdem funktionieren. Experimentelle Browserfunktionen können sich ändern.

Die App prüft den verbundenen Drucker regelmäßig (Heartbeat alle 2 Sekunden). Nach einem Abbruch wiederholt sie die Verbindung mit wachsenden Wartezeiten von 1 bis maximal 30 Sekunden.

Empfangene BLE-Advertisements können den Versuch beschleunigen. Auch beim Start eines Druckauftrags und bei der Rückkehr in den Tab wird eine mögliche Wiederverbindung geprüft.

**Jetzt wiederverbinden** versucht den gespeicherten Drucker sofort zu erreichen, ohne eine neue Geräteauswahl. **Trennen** beendet die Verbindung und pausiert die Automatik für diese Sitzung, lässt die gespeicherte Option aber erhalten.

**Vergessen** entfernt das gespeicherte Gerät; danach musst du es erneut koppeln.

Unter **Drucken** zeigt **Bluetooth-Diagnose** nach **Diagnose aktualisieren** die gespeicherte Geräte-ID, die vom Browser freigegebenen Geräte, deren ID-Abgleich und mögliche API-Fehler. Nach Änderungen oder Neuladen erneut aktualisieren.

Die Ausgabe enthält Geräte-IDs, Gerätenamen und Browserdaten; prüfe sie vor dem Weitergeben.

Die Automatik ist eine Komfortfunktion, keine garantierte Hintergrundverbindung. Drucker können sich bei Inaktivität abschalten, Browser drosseln Hintergrundtabs und macOS-Ruhezustand unterbricht Verbindungen.

Schalte das Gerät wieder ein und bringe den Browser in den Vordergrund. Ein nativer Print-Proxy und USB-Auto-Reconnect sind mögliche spätere Erweiterungen, derzeit nicht implementiert.

### Druckaufträge, Pause, Abbruch und Wiederholung

**Aktuelles Etikett drucken** druckt die Vorlage mit dem aktiven Datensatz und der Kopienzahl im Druckerbereich (1–999). **Ausgewählte drucken** verwendet stattdessen die Auswahl und Kopienzahlen der Serienkarten.

Ein Auftrag hält einen Schnappschuss der Vorlage fest; spätere Änderungen ändern diesen laufenden Auftrag nicht. Es kann nur ein Auftrag gleichzeitig laufen.

Im Mehrfachmodus ist jeder Job-Eintrag eine zusammengesetzte Trägerseite, nicht ein einzelnes kleines Etikett. Kopien werden vorab auf Druckplätze verteilt.

Das Protokoll nennt daher die Trägerfläche sowie die enthaltene Belegung. Wiederholen und Fortsetzen betreffen Seiten; sie drucken keine einzelnen Plätze aus Versehen doppelt.

**Pause** stoppt nach der laufenden Seite, nicht mitten im bereits übertragenen Druck. **Abbrechen** fordert das Beenden des Auftrags an; bereits gesendete oder gedruckte Etiketten lassen sich nicht zurückholen.

Druckaufträge werden nicht als dauerhaftes Protokoll über ein Neuladen hinweg gespeichert.

Das Job-Protokoll zeigt pro Seite Status und gesendete Kopienzahl. „Gesendet (unbestätigt)“ bedeutet nicht sicher „gedruckt“.

Prüfe das Papier, bevor du wiederholst, um doppelte Etiketten zu vermeiden. Fehler werden im Protokoll und als Meldung angezeigt.

**Fehlgeschlagenes Etikett wiederholen** versucht fehlgeschlagene Seiten erneut. **Fortsetzen** beziehungsweise **Ab nächstem Etikett fortsetzen** arbeitet die noch wartenden Seiten ab.

Der Kreis-Pfeil einer Protokollzeile druckt genau diese Seite erneut. Vor einem erneuten Druck Verbindung, Papier und Fehlermeldung prüfen.

Die Drucklogik wurde mit simulierter Übertragung gegen die mitgelieferte niimbluelib geprüft, nicht vollständig mit physischer Hardware. Gerätesuche, echte Statusantworten, Drucklage, Dichte, Code-Lesbarkeit und Pause/Abbruch müssen am eigenen Gerät geprüft werden.

Für die erste Inbetriebnahme: Testdruck, ein einzelnes Etikett, dann zwei Serienetiketten mit Pause.
<!-- END GENERATED HELP -->
