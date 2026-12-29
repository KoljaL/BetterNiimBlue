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

Vorlagen (`.json`), Datensätze (`.json`, `.csv`, `.tsv`) lassen sich auch per Drag-and-Drop ins Fenster laden. Vorlage, Datensätze, Kalibrierung sowie Einstellungen und das zuletzt gekoppelte Bluetooth-Gerät liegen im LocalStorage des Browsers. Wichtige Vorlagen zusätzlich exportieren.

Die Oberfläche folgt zunächst dem Hell- oder Dunkelmodus des Browsers. Das Symbol oben rechts wechselt den Modus und speichert die Auswahl lokal; Etikettenvorschau und Druckbild bleiben unverändert.

Das vollständige JSON-Format mit Beispielen und Pflichtfeldern steht in [JSON-Import.md](./JSON-Import.md).

## Drucken

1. Reiter **Drucker** öffnen und per Bluetooth oder USB verbinden.
2. Unter **Kalibrierung** einen **Testdruck** machen und Versatz, Drehung und Skalierung anpassen. Das Profil gilt je Druckermodell und Etikettengröße.
3. Aktuelles Etikett oder die Auswahl aus **Serie & Kontaktbogen** drucken. Pause, Abbruch, Wiederholen und Fortsetzen stehen im Job-Protokoll.

Ist das Etikett breiter als der Druckkopf (50 mm = 400 px, B1/B21 = 384 px), wird mittig beschnitten. Die Drucksimulation zeigt den nicht druckbaren Streifen grau.

## Automatische Bluetooth-Verbindung (optional)

Im Reiter **Drucker** lässt sich optional **Bluetooth automatisch verbinden & halten** aktivieren. Sowohl die Option (`bnb.settings`) als auch das zuletzt gekoppelte Gerät (`bnb.btDevice`: Geräte-ID und Name) werden im `localStorage` gespeichert.

### Einrichtung & Funktionsweise

1. **Einmalige Vorbereitung (macOS & Chrome):**
   - Bluetooth-Zugriff für Google Chrome in den macOS-Systemeinstellungen freigeben.
   - Für automatisches Wiederverbinden **nach einem Neuladen der Seite** in Chrome `chrome://flags/#enable-experimental-web-platform-features` aktivieren (schaltet `navigator.bluetooth.getDevices()` und `watchAdvertisements()` frei).
2. **Einmalig koppeln:** Drucker über **Bluetooth verbinden** (`requestDevice()`) auswählen und **Bluetooth automatisch verbinden & halten** aktivieren.
3. **Automatischer Verbindungsaufbau & Reconnect:**
   - Beim Laden der Seite sucht die App das gespeicherte Gerät über `navigator.bluetooth.getDevices()`.
   - Vor `gatt.connect()` lauscht sie kurz per `watchAdvertisements()`, damit macOS (CoreBluetooth) den Drucker im Umfeld erkennt.
   - Im verbundenen Zustand prüft ein regelmäßiger Heartbeat (alle 2 s) den Verbindungs- und Gerätestatus.
   - Bricht die Verbindung ab (`gattserverdisconnected` oder ausbleibende Heartbeats), startet eine Wiederverbindungsschleife mit **Exponential Backoff** (1 s bis max. 30 s). War der Drucker ausgeschaltet, löst das erste empfangene BLE-Advertisement beim Wiedereinschalten sofort einen Verbindungsversuch aus.
   - Zusätzlich greifen ein **Connect-on-Demand** direkt beim Starten eines Druckauftrags (falls das Gerät gerade getrennt ist) sowie ein erneuter Check beim Wechsel zurück in den Browser-Tab (`visibilitychange`).
   - Ein Klick auf **Trennen** pausiert die Automatik für die laufende Sitzung, ohne die gespeicherte Einstellung zu löschen; über **Vergessen** wird das gespeicherte Gerät entfernt.

### Zuverlässigkeit & technische Grenzen

- **Komfort-Funktion statt garantierter 24/7-Systemverbindung:** In einem sichtbaren Vordergrund- oder Kiosk-/App-Fenster funktioniert das automatische Wiederverbinden im Alltag gut, Browser-Sicherheitsgrenzen ersetzen jedoch keinen nativen Hintergrunddienst.
- **Standby / Auto-Shutdown der Drucker:** Mobile NIIMBOT-Drucker schalten sich nach einiger Inaktivität hardwareseitig ab. Solange der Drucker ausgeschaltet ist, wartet die App im Hintergrund und verbindet sich neu, sobald er wieder eingeschaltet wird.
- **Tab-Drosselung & macOS-Ruhezustand:** Chrome verzögert Timer in Hintergrund-Tabs; nach dem Ruhezustand des Macs benötigt CoreBluetooth teils einen kurzen Moment bzw. ein aktives Vordergrundfenster, bis Advertisements und GATT-Verbindung wieder greifen.
- **Abhängigkeit vom Chrome-Flag:** Ohne `#enable-experimental-web-platform-features` funktioniert der Auto-Reconnect zwar nach Verbindungsabbrüchen *innerhalb derselben offenen Sitzung*, nach einem Neuladen der Seite ist jedoch wieder ein manueller Klick auf **Bluetooth verbinden** erforderlich. Experimentelle Flags können sich mit Browser-Updates ändern.
- **Nur BLE:** Web Bluetooth unterstützt ausschließlich Bluetooth Low Energy (für die unterstützten NIIMBOT-BLE-Modelle geeignet, nicht für klassisches Bluetooth SPP/RFCOMM).

### Ausblick (Will maybe be implemented)

- **Lokaler Print-Proxy / Bridge** *(will maybe be implemented)*: Kleiner lokaler Hintergrunddienst (z. B. Node.js, Python oder Go), der die Bluetooth-Verbindung nativ auf Betriebssystemebene unabhängig von Browser-Flags und Tab-Drosselung dauerhaft hält und Druckaufträge lokal per HTTP/WebSocket entgegennimmt.
- **Persistente Anbindung per seriellem Kabel / Web Serial Auto-Reconnect** *(will maybe be implemented)*: Dauerhafte kabelgebundene Anbindung inklusive automatischer Wiederverbindung bekannter USB-Seriell-Ports (`navigator.serial.getPorts()`) für stationäre Setups.

## Tests

```bash
npm test
```

Benötigt nur Node.js ≥ 20, keine Abhängigkeiten.

## Commit-Stand

Die Sidebar zeigt unten rechts den Stand des letzten lokalen Commits an. Der lokale Git-Hook aktualisiert dazu vor jedem Commit die Datei `version.js` und nimmt ausschließlich diese Datei für den laufenden Commit hinzu. Bereits vorgemerkte Änderungen anderer Dateien bleiben unverändert.

Nach jedem neuen Klon einmalig aktivieren:

```bash
git config core.hooksPath .githooks
```

Git-Hooks funktionieren nur bei lokalen Git-Commits. Direkt auf GitHub ausgeführte Web-Commits laufen nicht durch den lokalen Hook.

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
