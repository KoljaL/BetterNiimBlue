# BetterNimBlue

Etiketten-Editor für NIIMBOT-Drucker nach [Konzept_v2.md](./Konzept_v2.md). Reines HTML, CSS und ES-Module: kein Build-Step, keine `node_modules`, kein Internetzugang nötig.

## Starten

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Dann <http://localhost:8080> in **Chrome oder Edge** öffnen. `file://` funktioniert nicht (ES-Module), und Web Bluetooth / Web Serial brauchen `localhost` oder HTTPS. Safari und Firefox können nicht drucken; getestet wurde nur mit Chromium.

## Bedienung

| Aktion | Eingabe |
| --- | --- |
| Mehrfachauswahl | Shift- oder Cmd/Strg-Klick |
| Ein Element einer Gruppe wählen | Alt-Klick |
| Nudging 0,1 mm / 1 mm | Pfeiltasten / Shift + Pfeiltasten |
| Rückgängig / Wiederholen | Cmd/Strg+Z / Cmd/Strg+Y oder Cmd+Shift+Z |
| Duplizieren / Löschen | Cmd/Strg+D / Entf |
| Gruppieren / Lösen | Cmd/Strg+G / Cmd/Strg+Shift+G |
| Vorlage exportieren | Cmd/Strg+S |
| Text bearbeiten | Doppelklick auf das Element |
| Ohne Snap skalieren | Alt beim Ziehen eines Griffs |

Vorlagen (`.json`), Datensätze (`.json`, `.csv`, `.tsv`) lassen sich auch per Drag-and-Drop ins Fenster laden. Vorlage, Datensätze und Kalibrierung liegen im LocalStorage des Browsers. Wichtige Vorlagen zusätzlich exportieren.

## Drucken

1. Reiter **Drucker** öffnen und per Bluetooth oder USB verbinden.
2. Unter **Kalibrierung** einen **Testdruck** machen und Versatz, Drehung und Skalierung anpassen. Das Profil gilt je Druckermodell und Etikettengröße.
3. Aktuelles Etikett oder die Auswahl aus **Serie & Kontaktbogen** drucken. Pause, Abbruch, Wiederholen und Fortsetzen stehen im Job-Protokoll.

Ist das Etikett breiter als der Druckkopf (50 mm = 400 px, B1/B21 = 384 px), wird mittig beschnitten. Die Drucksimulation zeigt den nicht druckbaren Streifen grau.

## Tests

```bash
npm test
```

Benötigt nur Node.js ≥ 20, keine Abhängigkeiten.

## Ohne physischen Drucker geprüft (Dry-Run)

Der Druckablauf lief gegen die echte `niimbluelib` (PrintTasks `B1` und `D110`, `ImageEncoder`), aber mit **simulierter Datenübertragung**. Noch nicht an Hardware geprüft:

- Gerätesuche, Kopplung und Verbindung über Web Bluetooth und Web Serial
- tatsächliche Antworten des Druckers: Modell-ID, Druckkopfbreite, Status, Akku, RFID, Fehlercodes
- Druckbild: Dichte, Lage auf dem Etikett, Druckrichtung, mittiger Beschnitt bei zu breiten Etiketten
- Lesbarkeit gedruckter QR-Codes und Barcodes, besonders bei 1 px Modulbreite
- Pause, Abbruch und Fortsetzen während eines echten Drucklaufs
- alle anderen Druckaufgaben (`B21_V1`, `D110M_V4` usw.)

Für die erste Inbetriebnahme: Testdruck, dann ein einzelnes Etikett, dann eine Serie mit zwei Etiketten inklusive Pause.

## Vendor-Dateien

| Datei | Paket | Version | Lizenz |
| --- | --- | --- | --- |
| `vendor/niimbluelib.min.js` | `@mmote/niimbluelib` (UMD) | 0.50.1 | MIT |
| `vendor/qrcode.js` | `qrcode-generator` | 2.0.4 | MIT |

## Abweichungen und Ergänzungen zum Konzept

- `getModelMetadata()` liefert in Version 0.50.1 kein `printheadPixels`. Die Breite kommt vom Drucker (`printheadWidth`), ersatzweise aus einer Tabelle für B1, B21, D11 und D110, oder wird manuell eingestellt.
- Zusätzliche Dateien: `src/render/scene.js` (gemeinsame Geometrie für SVG und Canvas), `src/ui/printerPanel.js`, `src/ui/dom.js`.
