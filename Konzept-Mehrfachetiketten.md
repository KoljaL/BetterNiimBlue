# Konzept: Mehrere kleine Etiketten auf einer Druckfläche

## Ziel

Eine Vorlage für ein kleines Etikett soll mehrfach auf eine größere Druckfläche
passen. Die App rendert und druckt dann ein zusammengesetztes Druckbild pro
Trägerfläche, statt den Drucker für jedes kleine Etikett einzeln weiterzutransportieren.
Der vorhandene Ablauf „ein Etikett pro Druckseite“ bleibt unverändert und ist
weiterhin die Voreinstellung.

Beispiele für eine Druckfläche von 50 × 30 mm:

- **3 × 10 × 50 mm:** kleine Etiketten um 90° gedreht, angeordnet als drei
  50 × 10-mm-Flächen übereinander.
- **5 × 10 × 30 mm:** fünf ungedrehte Etiketten nebeneinander.

Das funktioniert nur, wenn die eingesetzte Rolle eine ausreichend große,
bedruckbare Fläche bietet. Vorgestanzte 50 × 30-mm-Einzeletiketten werden dadurch
nicht physisch in kleinere Etiketten geteilt.

## UX-Entscheidung

Die Vorlage beschreibt weiterhin **ein einzelnes kleines Etikett**. Die
Druckanordnung beschreibt separat, wie viele solcher Etiketten auf eine
Trägerfläche gedruckt werden. So bleibt der Entwurf unabhängig von der Anzahl
der Druckplätze.

### Einfacher Standardablauf

1. Im Entwurf die Größe des kleinen Etiketts festlegen und gestalten.
2. Unter der Druckanordnung **„Mehrere pro Trägerfläche“** wählen.
3. Trägerformat auswählen/eingeben, z. B. **50 × 30 mm**.
4. Eine passende vorgeschlagene Anordnung übernehmen:
   - **3 Etiketten · 10 × 50 mm · gedreht**
   - **5 Etiketten · 10 × 30 mm**
5. In der Serienansicht die zusammengesetzten Druckseiten prüfen und drucken.

Die App soll eine passende Anordnung automatisch vorschlagen. Reihen, Spalten
und Drehung bleiben bei Bedarf manuell änderbar. Für den normalen Anwendungsfall
soll es keine Pflicht geben, Reihen, Spalten und Positionen einzeln auszurichten.

### Darstellung in der UI

- Eine leicht auffindbare Auswahl **„Druckanordnung“** mit den Modi:
  - **Ein Etikett pro Druckseite** (Standard)
  - **Mehrere pro Trägerfläche**
- Im Mehrfachmodus:
  - Trägerbreite und -höhe in mm.
  - Anzahl Reihen/Spalten, kleine Etikettengröße und Drehung.
  - Abstand zwischen Etiketten und Außenrand; voreingestellt auf 0 mm, damit
    die Beispiele exakt in 50 × 30 mm passen.
  - Live-Vorschau der ganzen Trägerfläche mit Umrissen der einzelnen Druckplätze.
  - Deutliche Meldung, wenn Etiketten, Ränder und Abstände nicht in die
    Trägerfläche passen.
- Vor dem Druck immer beide Größen anzeigen: **kleine Etiketten** und
  **Trägerflächen/Druckseiten**.
- Trennlinien sind nur Vorschauhilfen. Falls sie mitgedruckt werden, muss das
  eine eigene explizite Option sein; standardmäßig nicht mitdrucken.

Die Entwurfsfläche bleibt auf das einzelne kleine Etikett fokussiert. Die
Trägerflächenvorschau gehört in die Druckanordnung und in die Serienansicht,
damit der Entwurf nicht mit einem zusätzlichen Raster überladen wird.

## Serien- und Kopienverhalten

- Eine importierte Datenzeile beschreibt ein kleines Etikett.
- Die bestehende Auswahl pro Datensatz bleibt bestehen.
- Eine Datensatz-Kopienzahl erzeugt direkt aufeinanderfolgende Wiederholungen
  dieses kleinen Etiketts. Diese Wiederholungen werden vor dem Packen in
  Druckplätze aufgelöst.
- Druckplätze werden in der ausgewählten Reihenfolge gefüllt.
- Nicht belegte Plätze auf der letzten Trägerfläche bleiben leer; Datensätze
  werden nicht automatisch wiederholt, um die Fläche zu füllen.
- Der Serienüberblick zeigt z. B. **7 kleine Etiketten · 3 Trägerflächen
  (3 + 3 + 1)**.
- Die Vorschau zeigt zusammengesetzte Trägerflächen, nicht nur einzelne
  Etiketten. Nutzer müssen erkennen können, welche Datensätze auf jeder
  Druckseite landen.
- PNG-Export folgt in diesem Modus derselben Gruppierung und exportiert die
  Trägerflächen. Im Einzeletikettenmodus bleibt das aktuelle Verhalten erhalten.
- Der Druckjob enthält eine Jobseite pro Trägerfläche. Wiederholen und
  Fortsetzen beziehen sich entsprechend auf diese Seite. Das Job-Protokoll
  sollte zusätzlich die enthaltenen Datensatz-/Etikettennummern anzeigen.

## Technischer Implementierungsplan

### 1. Datenmodell und Kompatibilität

- Eine Druckanordnung in der Vorlage speichern, nicht nur im flüchtigen UI-State,
  damit Export/Import die Einstellung erhält.
- Die vorhandenen Felder für die Größe des einzelnen Etiketts beibehalten.
- Eine optionale Layout-Konfiguration für Modus, Trägergröße, Reihen, Spalten,
  Drehung, Abstand und Außenrand ergänzen.
- Alte Vorlagen ohne Layout-Konfiguration beim Laden als Einzeletikettenmodus
  behandeln. Beim Export die aktuelle Schema-Version verwenden und bestehende
  Vorlageninhalte unverändert erhalten.
- Layoutwerte validieren: positive Maße, ganzzahlige Reihen/Spalten, endliche
  nichtnegative Abstände/Ränder sowie Gesamtanordnung innerhalb der Trägerfläche.
- Die Druckkalibrierung pro tatsächlich gedruckter Trägergröße berücksichtigen;
  nicht stillschweigend die Kalibrierung eines kleineren Einzeletiketts
  wiederverwenden.

### 2. Layoutberechnung und Rendering

- Eine testbare Hilfsfunktion erstellen, die aus Etikettengröße,
  Trägerdimensionen, Drehung, Rand und Zwischenraum die Platzkoordinaten berechnet.
- Eine Drehung um 90° vor der Platzierung berücksichtigen; nicht passende
  Anordnungen mit einem verständlichen Fehler ablehnen.
- Zuerst pro Datensatz ein normales kleines Etikettenbild rendern, anschließend
  die Einzelbilder auf einer weißen Trägerfläche zusammensetzen.
- Binarisierung und Druckkalibrierung auf das fertige Trägerbild anwenden,
  damit der Drucker genau ein Bild in Trägergröße erhält.
- Die bestehende Einzeletiketten-Renderpipeline unverändert weiterverwenden,
  wenn der Modus nicht aktiv ist.

### 3. Serienplanung und Druckjob

- Eine reine Packfunktion ergänzen: ausgewählte Datensätze samt Kopien in
  Reihenfolge auf Druckplätze verteilen und Trägerseiten erzeugen.
- Dieselbe Packfunktion als Quelle für Serienvorschau, PNG-Export und echten
  Druck verwenden, damit Vorschau und Druck nicht auseinanderlaufen.
- Die Vorschau und Zusammenfassung bei Auswahl-, Kopien- oder Layoutänderungen
  aktualisieren.
- Pro zusammengesetzter Trägerseite einen Druckjob-Eintrag erzeugen. Die
  Jobseiten müssen für Status, Fehler, Wiederholen und Fortsetzen eindeutig
  bleiben.
- Vor dem Start prüfen, dass Druckrichtung und Druckkopfbreite das Trägerbild
  unterstützen. Vorhandenes mittiges Beschneiden darf nicht unbemerkt wichtige
  Etikettenplätze abschneiden; stattdessen früh verständlich warnen/ablehnen.

### 4. Tests und Hardwareprüfung

- Layoutberechnung für die beiden 50 × 30-mm-Beispiele, Drehung, Ränder,
  Abstände, nicht passende Maße und unvollständige letzte Seite testen.
- Packfunktion für Auswahl, Reihenfolge und Kopien testen, insbesondere:
  - 7 Datensätze bei 3-up ergeben 3 Trägerseiten mit 3, 3 und 1 belegten Platz.
  - Eine Kopienzahl wird vor dem Packen berücksichtigt.
  - Abgewählte Datensätze werden nicht gedruckt.
- Rendering testen: richtige Bildgröße und Platzierung, leere Restplätze,
  Binarisierung sowie unverändertes Verhalten im Einzeletikettenmodus.
- Druckjobtests prüfen, dass pro Trägerseite genau ein Eintrag entsteht und
  Wiederholen/Fortsetzen nicht einzelne Plätze mit Seiten verwechseln.
- Vor Freigabe mit dem Zielgerät prüfen: Druckrichtung, tatsächliche Trägerlänge,
  Rollen-/Sensorverhalten, Ausrichtung, Vorschub und Scanbarkeit kleiner Codes.

## Dokumentation

- **On-Page-Hilfe:** `src/data/helpContent.js` aktualisieren. In den Abschnitten
  „Eigenschaften“ oder „Drucksimulation und Druckeinstellungen“ erklären, dass
  die Vorlage ein kleines Etikett beschreibt und die Druckanordnung es auf eine
  Trägerfläche packt. Im Abschnitt „Serien“ die Zuordnung von Datensatz,
  Kopienzahl, Druckplatz und Trägerseite sowie die Vorschauzahlen beschreiben.
  In den Druckhinweisen ausdrücklich vor vorgestanzten Einzel-Etiketten und
  unbemerkt abgeschnittenen Trägerbildern warnen.
- **README:** Die ausführliche Hilfe im README wird aus
  `src/data/helpContent.js` generiert. Den generierten Abschnitt nicht manuell
  bearbeiten. Nach der Änderung `npm run docs:sync` ausführen.
- README-Abschnitt „Drucken“ bei Bedarf um den Mehrfachmodus ergänzen und
  deutlich zwischen kleinen Etiketten und physischen Trägerseiten unterscheiden.
- Tests mit `npm test` ausführen; dieser Befehl prüft auch die synchronisierte
  README-Hilfe.

## Abnahmekriterien

- Ein bestehendes Projekt druckt ohne Layoutänderung weiterhin genau wie zuvor.
- Ein 50 × 30-mm-Träger kann als drei gedrehte 50 × 10-mm-Plätze oder fünf
  10 × 30-mm-Plätze eingerichtet und in der Vorschau korrekt dargestellt werden.
- Bei Serien stimmt die angezeigte Anzahl kleiner Etiketten und Trägerseiten
  mit Vorschau, PNG-Export und Druckjob überein.
- Kopien werden in vorhersehbarer Reihenfolge auf Plätze verteilt; freie Plätze
  am Ende bleiben leer.
- Unpassende oder vom Druckkopf nicht unterstützte Layouts werden vor dem Druck
  mit einer verständlichen Meldung erkannt.
- README und On-Page-Hilfe dokumentieren Einrichtung, Serienverhalten und
  physische Grenzen konsistent.
