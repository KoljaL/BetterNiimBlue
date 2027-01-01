# Technischer Untersuchungsbericht: BetterNiimBlue, NiimBlueLib und niimbot-web-bluetooth

**Stichtag:** 1. Januar 2027  
**Untersuchungsziel:** gezielte Verbesserungen für BetterNiimBlue identifizieren, ohne Bibliothekswechsel oder unnötige Architekturänderungen.  
**Ergebnisart:** statischer Quellcode- und Dokumentationsaudit; keine Änderung am BetterNiimBlue-Code.

## Untersuchungsumfang und Belegstufen

Untersucht wurden die öffentlich zugänglichen `main`-Quellstände der drei Repositories, relevante Quellcodedateien, `package.json`, README-/Protokolldokumentation, Changelogs sowie ausgewählte Tests. Die wesentlichen Aussagen sind mit Repository-Pfad und Zeilenbereich verlinkt.

Die folgenden Belegstufen werden bewusst getrennt:

- **Implementiert:** Funktion ist im untersuchten Quellcode vorhanden.
- **Softwaretest:** Funktion wird durch automatisierte Tests mit Testdaten oder simuliertem Transport geprüft.
- **Hardwareangabe des Maintainers:** Die Projektunterlagen beschreiben einen Versuch an einem realen Drucker. Das ist ein wichtiger Hinweis, aber keine unabhängige Reproduktion durch diesen Audit.
- **Dokumentiert:** Funktion oder Verhalten wird beschrieben, ohne dass der untersuchte Code/Test den Nachweis erbringt.
- **Nicht nachgewiesen / offen:** Es liegt im untersuchten Material kein ausreichender Beleg vor.

**Einschränkungen:** Der Audit konnte die Repositories nicht als lokale Git-Checkouts mit vollständigem Commit-Graph untersuchen. Einzelne Quellcodedateien, Paketdefinitionen, Tests und Changelog-Einträge waren direkt zugänglich; Issues und Pull Requests wurden nicht vollständig ausgewertet. Es wurden keine physischen NIIMBOT-Drucker angeschlossen. Daher ist dies eine belastbare statische Untersuchung, aber keine eigene Hardwarezertifizierung. Die Hardware-Ergebnisse im Alternativprojekt werden ausdrücklich als Maintainer-Angaben behandelt.

---

# 1. Zusammenfassung und Gesamturteil

## Gesamturteil

**BetterNiimBlue sollte NiimBlueLib behalten. Ein Wechsel zu `niimbot-web-bluetooth` ist nicht gerechtfertigt.** BetterNiimBlue besitzt bereits eine eigenständige, gut abgegrenzte Drucker-Adapter-Schicht und nutzt die Bibliothek als Protokoll-/Transportbasis. Es bringt darüber hinaus Funktionen mit, die der alternative Treiber nicht abdeckt: Web Serial/USB, eine komplexere Druckauftragsverwaltung, Vorlagen-/Editorintegration, Kalibrierung, Druckvorschau, Verbindungsdiagnose und eine automatische Wiederverbindungslogik.

Der Mehrwert von `niimbot-web-bluetooth` liegt nicht in einer insgesamt besseren Bibliothek, sondern in **konkreten Reverse-Engineering-Erkenntnissen zu einzelnen Modellen und Druckabläufen**. Das wichtigste Beispiel ist die dokumentierte Einschränkung von D110 und N1 bei Mehrseitenaufträgen. Hinzu kommen Modellprofile mit gemessenen DPI-/Druckkopfwerten, Hinweise auf modellabhängiges Pacing/Bündeln von BLE-Schreibvorgängen und ein optionales Konzept zur Zuordnung einer RFID-Rollenkennung zu einer zuvor vom Nutzer ausgewählten Etikettengröße.

## Die wichtigsten Ergebnisse

1. **D110/N1-Mehrfachdruck ist die höchste Prüfpriorität.** BetterNiimBlue erstellt für mehrere Etiketten einen gemeinsamen Druckauftrag. Der alternative Treiber dokumentiert für D110 und N1, dass ein Auftrag mit mehreren Seiten bzw. mehreren Kopien auf realer Hardware nur das erste Etikett ausgab. Die dortige Lösung ist `pagesPerJob: 1`, also je Etikett ein eigener Druckjob. BetterNiimBlue-Tests simulieren D110 erfolgreich, aber der Fake-Drucker bildet genau diese Hardware-Eigenheit nicht ab. Das ist kein Beweis, dass BetterNiimBlue auf diesen Modellen fehlerhaft druckt; es ist aber ein konkretes, nicht durch die Tests ausgeräumtes Risiko.

2. **Modell-ID-Erkennung ist bereits durch NiimBlueLib vorhanden.** NiimBlueLib identifiziert Modelle anhand der Printer Model ID und bestimmt die Druckaufgabe in Abhängigkeit von Modell und Protokollversion. Die Alternative bestätigt den Nutzen dieser Vorgehensweise: B1 und B1 Pro teilen sich beispielsweise das BLE-Namenspräfix `B1`, benötigen aber unterschiedliche Druckprofile. Ein zweiter BLE-Treiber ist dafür nicht nötig.

3. **Druckkopfbreite wird bereits aus der Hardwareinformation von NiimBlueLib bezogen.** NiimBlueLib liest `printheadWidth` über die Heartbeat-Printer-Information. BetterNiimBlue verwendet diesen Wert bevorzugt und besitzt zusätzlich einen begrenzten lokalen Fallback. Die Alternative bietet nützliche zusätzliche Messungen über `0xDC[0x03]`, dokumentiert aber selbst widersprüchliche bzw. noch ungeklärte Werte. Diese Zahlen dürfen daher nicht ungeprüft als feste Profile übernommen werden.

4. **DPI und Druckkopfbreite sind unterschiedliche Werte.** Die Alternativbibliothek dokumentiert anschaulich, dass eine nominelle Etikettenbreite größer als die nutzbare Druckkopfbreite sein kann. BetterNiimBlue beschneidet ein zu breites Druckbild zentriert auf die Druckkopfbreite. Zusätzlich sollte geprüft werden, ob die DPI des ausgewählten Templates mit der erkannten Drucker-DPI übereinstimmt; die aktuelle Druckprofilfunktion übernimmt die Template-DPI nicht automatisch aus dem Druckerprofil.

5. **Die eigene Bildaufbereitung von BetterNiimBlue ist sinnvoll und bereits stärker in die Anwendung integriert.** BetterNiimBlue rendert Text, Formen, SVGs und Codes in ein kalibriertes Canvas und binarisiert mit einem einstellbaren Schwellwert. NiimBlueLib wandelt dieses Canvas anschließend in Protokollzeilen um. Die alternative Bibliothek verwendet für den einfachen Druckpfad ebenfalls eine feste Schwarz-Weiß-Schwelle und ist kein Ersatz für den Editor-/Renderpfad.

6. **NiimBlueLib besitzt zusätzliche Fähigkeiten, die BetterNiimBlue derzeit nicht nutzt.** Dazu gehören 16-stufiger Graustufendruck für `D110M_V4`, Double-Color-Unterstützung bei bestimmten Druckaufgaben und eine konfigurierbare Druckgeschwindigkeit für `D110M_V4`. BetterNiimBlue übergibt derzeit `SingleColor` und setzt keine Speed-Option explizit.

7. **Versionsprovenienz der eingebetteten NiimBlueLib ist nicht transparent genug.** BetterNiimBlue lädt `vendor/niimbluelib.min.js` direkt als Script, führt NiimBlueLib aber nicht als normale Paketabhängigkeit in `package.json`. Im untersuchten Bundle ließ sich keine eindeutige Paketversion feststellen. Das ist kein Nachweis einer veralteten Bibliothek, aber ein Wartungs- und Reproduzierbarkeitsproblem.

## Handlungsempfehlung in einem Satz

NiimBlueLib bleibt der einzige Druckertreiber; aus `niimbot-web-bluetooth` werden zunächst nur verifizierbare Modell-/Hardware-Erkenntnisse und Testfälle übernommen – mit der D110-/N1-Mehrseitenproblematik als erster Hardwareprüfung.

---

# 2. Architektur von BetterNiimBlue

## 2.1 Grundaufbau

BetterNiimBlue ist eine browserbasierte Anwendung aus HTML, CSS und ES-Modulen. Es gibt keinen üblichen Frontend-Build-Schritt und keine zur Laufzeit notwendige große Framework-Abhängigkeit. Die HTML-Seite lädt den NiimBlueLib-Bundle als Vendor-Script; die Anwendung greift danach auf `globalThis.niimbluelib` zu. Die Anwendungslogik ist in Module für State, Datenmodell, Rendering, Editor, Batchverarbeitung, Druckerpanel und PWA-Unterstützung aufgeteilt.

Wichtige Dateien:

| Datei | Aufgabe | Befund |
|---|---|---|
| `index.html` | Lädt Vendor-Bibliothek und App-Einstiegspunkt | NiimBlueLib wird als statisches Vendor-Script geladen. |
| `src/main.js` | Verdrahtet App, Store, Editor, Batch- und Druckerpanel | Erstellt genau einen `NiimbotAdapter` und übergibt ihn an die UI. |
| `src/state.js` | Persistenz und Einstellungen | Bluetooth-Freigabe/Verbindungsdaten sowie Vorlagen-/Kalibrierungszustand. |
| `src/printer/niimbotAdapter.js` | Adapter, Verbindung, Wiederverbindung, Druckjobs | Zentrale Integrationsstelle zu NiimBlueLib. |
| `src/ui/printerPanel.js` | Druckerstatus, Optionen, Vorschau, Kalibrierung, Auftrags-UI | Verwendet dieselbe Adapterinstanz; keine zweite Druckverwaltung. |
| `src/render/printCanvas.js` | Szenenrendering, Kalibrierung, Binarisierung, Druckkopfbegrenzung | Druckbild wird vor dem Bibliotheksencoder vorbereitet. |
| `src/model/*`, `src/data/*` | Vorlagenmodell, Layout, Einheiten, Standardvorlagen | Anwendungsdomäne bleibt von der Gerätekommunikation getrennt. |

Die wesentliche Architekturentscheidung ist richtig: **Die UI kennt den `NiimbotAdapter`, nicht die BLE-Paketdetails.** Die Bibliothek wird in einer isolierten Adapterdatei verwendet und die Druckjob-Verwaltung bleibt in BetterNiimBlue. Ein zweiter Treiber würde diese Trennung eher schwächen.

## 2.2 Abhängigkeiten und Runtime

`package.json` führt Express als Abhängigkeit für den lokalen Server. Die App selbst lädt die NiimBlueLib-Datei aus `vendor/` und nicht aus einem installierten npm-Paket. Die dokumentierte Nutzung setzt einen sicheren Browserkontext voraus (`https://` oder `localhost`) und ist für die Web-Bluetooth-/Web-Serial-APIs auf Chromium-basierte Browser ausgerichtet. Die PWA-Installation ist vorhanden; der Service Worker dient laut README jedoch nicht als vollständiger Offline-App-Cache. Vorlagen und Benutzerdaten werden lokal gespeichert.

**Wichtig:** `package.json` als Paketdefinition reicht nicht aus, um die eingebettete Version von `vendor/niimbluelib.min.js` zu identifizieren. Im untersuchten Bundle war keine eindeutige Versionsnummer erkennbar. Ein reproduzierbarer Bezug auf ein NiimBlueLib-Release oder einen Commit sollte ergänzt werden.

## 2.3 Verbindungen: BLE und USB/Serial

Der Adapter unterstützt:

- `NiimbotBluetoothClient` für Web Bluetooth.
- `NiimbotSerialClient` für Web Serial (USB/serielle Verbindung).
- Speichern der autorisierten Bluetooth-Geräte-ID.
- erneutes Verwenden einer Browserfreigabe über `navigator.bluetooth.getDevices()`, wenn die Browserfunktion verfügbar ist.
- Diagnose der Secure-Context-/API-Verfügbarkeit und der gespeicherten Browserfreigaben.
- Heartbeat- und Druckfortschrittsereignisse.

Die Wiederverbindungslogik ist deutlich mehr als ein einzelner Retry: exponentieller Backoff, Advertisement-Wakeup, Abbruchsteuerung, manuelle Wiederaufnahme und Erkennung fehlender Browserfreigaben sind implementiert. Die automatische Wiederverbindung ist auf Bluetooth ausgerichtet; für Serial wird keine vergleichbare automatische Wiederverbindungsstrategie sichtbar.

## 2.4 Druckprofil

`getPrintProfile()` bildet das effektive Profil aus manuellen Overrides, erkannten Druckerdaten und Standardwerten. Es berücksichtigt:

- Modellkennung für das Kalibrierungsprofil,
- Druckrichtung,
- Druckkopfbreite,
- Druckaufgabentyp.

Die DPI des Templates wird beim Rendern aus `template.label.dpi` verwendet. Die erkannte Drucker-DPI wird im Status angezeigt, aber in `getPrintProfile()` nicht als automatisch ersetzender DPI-Wert übernommen. Das kann bewusst sein – das Labelmodell ist eine physische Layoutvorgabe –, sollte aber durch eine **DPI-Konsistenzprüfung** abgesichert werden.

Ein weiteres Detail: Manuelle Overrides haben Vorrang. Das ist für Spezialhardware nützlich, kann aber auch eine erkannte, korrekte Modellkonfiguration übersteuern. Ein Warnhinweis bei einem Konflikt zwischen erkanntem Task/Modell und manuellem Override wäre sicherer als ein stilles Überschreiben.

## 2.5 Druckbild und Kalibrierung

Der Renderer berechnet die Pixelgeometrie aus mm und Template-DPI, rendert die Scene und binarisiert mit einstellbarem Schwellwert. Die Kalibrierung umfasst X-/Y-Versatz, Rotation und getrennte X-/Y-Skalierung. Der Testdruck enthält Rahmen, Kreuz, Millimetermarken und Maßstäbe.

`fitToPrinthead()` beschneidet ein überbreites Canvas mittig auf die gemeldete Druckkopfbreite und richtet die Breite auf ein Vielfaches von acht Pixeln aus. Dies entspricht dem Byte-/Zeilenformat des Druckprotokolls. Beim Carrier-/Mehrfachlayout wird eine Trägerachse, die breiter als der erkannte Druckkopf ist, bereits vor dem Drucken abgelehnt.

---

# 3. Funktionsumfang der drei Projekte

## 3.1 BetterNiimBlue

**Stärken:** Anwendungsintegration, Vorlageneditor, strukturierte Daten, Layout-/Batchverarbeitung, Kalibrierung, Vorschau, einheitliche Druckjob-Verwaltung, BLE- und Serial-Verbindung, Statusanzeige, manuelle Wiederholung fehlgeschlagener Einträge und Wiederverbindung.

Die Druckjob-Verwaltung trennt `pending`, `printing`, `sent`, `printed`, `failed` und `aborted`. Die UI bezeichnet `sent` ausdrücklich als „gesendet (unbestätigt)“. Erst nach dem Abschlussstatus des gesamten Druckauftrags werden die gesendeten Einträge als `printed` bestätigt. Das ist eine sinnvolle Unterscheidung.

**Offene Punkte:** tatsächliche Hardwareabdeckung je Druckermodell, Version des Vendor-Bundles, modellabhängiges Seiten-/Kopienverhalten, aktive Nutzung der Library-Grayscale-/Speed-Funktionen und Konsistenzprüfung der DPI.

## 3.2 NiimBlueLib

NiimBlueLib ist eine TypeScript-Bibliothek mit getrennten Bereichen für Clients/Transporte, Paketdefinitionen, Druckermodelle, Print-Tasks und Bildencoder. Im untersuchten `package.json` ist Version `0.50.1` angegeben. Es gibt Build-, Bundle- und Test-Skripte.

Die Bibliothek unterstützt mindestens die in ihrem Client-Modell vorgesehenen Verbindungen über Web Bluetooth und Web Serial. Der abstrakte Client verwaltet Parser/Buffer, Heartbeat, RFID, Paketwartezeiten, Request-Serialisierung und Modellinformationen. Die Library hat eine Modell-/Protokoll-Matrix zur Auswahl des Print-Tasks. Die konkrete Zuordnung ist nicht rein auf den Bluetooth-Namen gestützt.

Die Version `0.50.1` enthält laut Changelog wichtige Fehlerkorrekturen im Bereich stale/buffered responses und Paketwartezeiten. Die vorherige Version `0.50.0` änderte unter anderem die Fehlerbehandlung beim Disconnect und die Modellinformation zur Druckkopfbreite. Das ist für BetterNiimBlue relevant, weil die App den Bibliotheksclient direkt verwendet.

NiimBlueLib bringt mehr Druckaufgaben als BetterNiimBlue derzeit nutzt: `D11_V1`, `D110`, `B1`, `B21_V1`, `B21_L2B`, `D110M_V4` und `H1S`. Die Fähigkeiten unterscheiden sich je Task. `D110M_V4` ist beispielsweise als Double-Color-, Tube- und Grayscale-fähig markiert.

## 3.3 niimbot-web-bluetooth

Das Projekt ist ein schlanker, eigenständiger Web-Bluetooth-Treiber ohne externe Runtime-Abhängigkeiten. Der eigentliche Treiber steckt in `src/niimbot.js`; Modell-/Etikettenprofile liegen in `registry.json`. `label-size.js` und `label-memory.js` sind bewusst separate, optionale Helfer und gehören nicht zum BLE-Treiberkern.

Der Treiber bietet:

- Verbindung und Identifikation per Modell-ID,
- getrennte Modellprofile für Drucksequenz, DPI, Dichte, Labeltyp und Speed,
- modellabhängige Pacing-/Bundling-Optionen,
- Bildrasterung und Zeilenpakete,
- Druckstatusabfrage mit Seiten-/Fortschrittswerten,
- Timeout- und Fehlerrückgaben,
- `printImage` und `printBatch`,
- eine optionale lokale Zuordnung von RFID-Barcodes zu Etikettenmaßen.

Er stellt **keinen Web-Serial-/USB-Treiber** bereit und ersetzt weder den BetterNiimBlue-Editor noch dessen Daten- und Druckjobarchitektur.

---

# 4. Detaillierter Quellcodevergleich

## 4.1 Modell- und Protokollidentifikation

NiimBlueLib liest die Modell-ID in die Printer-Information ein. `getModelMetadata()` sucht diese ID in der Modellbibliothek. `getPrintTaskType()` wählt anschließend anhand Modell und Protokollversion die Druckaufgabe. Exakte Modell-/Protokoll-Paarungen haben Vorrang vor einem reinen Modell-Match.

Das Alternativprojekt führt den Modell-ID-Read explizit aus und verwendet die Advertise-Namen primär zum Finden/Filtern des Geräts. Das ist gerade bei B1/B1 Pro relevant: gleicher Namensanfang, aber unterschiedliche Druckauflösung und Drucksequenzen. Die Alternative prüft vor dem Druck, ob die gewählte Modell-/Task-/DPI-Konfiguration zur erkannten Geräte-ID passt.

**Bewertung:** Der Kernvorteil – Hardwaremodell statt nur Bluetooth-Name – ist bereits in NiimBlueLib vorhanden. Die alternative Implementierung liefert jedoch gute zusätzliche Negativ- und Hardwarebeispiele, mit denen BetterNiimBlue die Folgen einer falschen manuellen Konfiguration besser abfangen kann.

## 4.2 Druckaufgaben und Modellmapping

NiimBlueLib ordnet beispielsweise `B1` und `N1` dem `B1`-Print-Task zu, `D110` einem eigenen `D110`-Task und `D110_M` abhängig von der Protokollversion entweder einem anderen Task oder `D110M_V4`. `B1_PRO`, `D11_H`, `B21_PRO`, `C1` und `EP1C` werden dem `D110M_V4`-Task zugeordnet.

Die Alternativbibliothek verwendet die Namen `b1` und `v4` für zwei unterschiedliche Sequenzfamilien und ergänzt pro Modell weitere Flags. Dabei zeigen die dokumentierten D110-/N1-Fälle, dass ein passender Task allein noch keine Garantie für korrekte Mehrseiten-/Kopienabläufe ist.

**Konkrete Diskrepanz, die geprüft werden muss:** Der Alternativtreiber beschreibt D110 (ID 2304) als `b1`-Sequenz. NiimBlueLib ordnet das Modell in der aktuellen Modellmatrix dem eigenen `D110`-Task zu. Diese Bezeichnungen sind nicht einfach gleichzusetzen. Der alternative Hardwareversuch beweist deshalb nicht automatisch, dass der NiimBlueLib-Task falsch ist; er ist aber ein zwingender Anlass, die tatsächlichen Befehlsfolgen und den Druck mit einem D110 auf Hardware zu vergleichen.

## 4.3 BLE-Pakettransport

Beide Bibliotheken nutzen denselben dokumentierten NIIMBOT BLE-Service und dieselbe Characteristic. Die alternative Dokumentation beschreibt das Paketformat als:

`55 55 | command | length | data | crc | AA AA`

Sie dokumentiert außerdem die Befehle für Verbindungs-/Modellinformationen, Heartbeat, RFID, Dichte, Labeltyp, PrintStart, Seitengröße, Zeilendaten, PageEnd, PrintEnd und Statusabfragen.

NiimBlueLib kapselt diese Vorgänge in Packet-/Protocol-Klassen und den jeweiligen Print-Tasks. Es verwendet eine Mutex-basierte Serialisierung für Request/Response-Transaktionen. Antworten, die ohne aktiven Wait eintreffen, werden begrenzt gepuffert; vor einer neuen Anfrage werden alte, zur Anfrage passende Antworten verworfen. Aktive Packet-Waits werden bei Disconnect mit einem Verbindungsfehler unterbrochen.

Das sind konkrete Schutzmechanismen gegen konkurrierende und verspätete Responses. Das Changelog 0.50.1 führt zusätzlich eine Korrektur für alte gepufferte Pakete auf, die sonst neue Requests auflösen konnten.

## 4.4 Pacing, MTU und Bündelung

NiimBlueLib hat einen Standardwert von 10 ms Paketintervall und erlaubt, diesen über `setPacketInterval()` zu verändern. Der Standard betrifft den gemeinsamen Client und ist kein explizit dokumentiertes, vollständiges Per-Modell-Pacingprofil.

`niimbot-web-bluetooth` geht weiter in Richtung modellabhängiger Transportprofile: `paced`, `bundle` und `pagesPerJob` sind je Gerät konfiguriert. In den Notizen werden insbesondere macOS-/iOS-CoreBluetooth-Verhalten und unterschiedliche Druckerreaktionen auf schnelle Schreibbursts diskutiert. Einige Fälle sind direkt durch Zähler oder konkrete Druckläufe untermauert; andere Einstellungen sind ausdrücklich konservative Defaults oder wurden nicht im schnellen Modus gegengeprüft.

**Bewertung:** Das Alternative-Projekt ist hier die wertvollste Quelle für gezielte Hardwaretests. Die zusätzlichen Flags sollten aber nicht direkt in BetterNiimBlue kopiert werden. Zuerst muss ermittelt werden, ob NiimBlueLibs Paketintervall, Task-Implementierung oder bereits vorhandene Modelllogik denselben Fall abdeckt.

## 4.5 Druckstatus und Fehlerbehandlung

BetterNiimBlue wartet auf `waitForPageFinished()` je Seite und danach auf `waitForFinished()` für den Auftrag. Die Statusanzeige unterscheidet „gesendet, aber unbestätigt“ vom vollständig bestätigten Druck. Timeouts werden zusätzlich in der Adapter-/Joblogik behandelt; ein Abbruch kann auf einen laufenden Wait reagieren. Beim Pausieren werden bereits gesendete Seiten zunächst geleert, bevor der Job beendet wird.

NiimBlueLib stellt Heartbeat-/Progress-Events, Paket-Timeouts, PrintError-/NotSupported-Fehler und Statuspolling bereit. Die `B1PrintTask`-Implementierung wartet am Ende auf den Druckstatus des Gesamtauftrags. Der `D110PrintTask`-Pfad verwendet dagegen einen anderen Seitendruck-/Statusablauf.

Der Alternativtreiber liest den Druckstatus explizit über `0xA3` und wartet auf `0xB3`. Er interpretiert die Werte als Seite, Druckfortschritt und Feed-Fortschritt und lehnt einen Abschluss ab, wenn nicht alle erwarteten Seiten bestätigt wurden. Seine Kommentare weisen außerdem ausdrücklich darauf hin, dass ein fehlgeschlagener Mehrseitenjob bereits teilweise gedruckt worden sein kann.

**Verbesserungshinweis:** BetterNiimBlue sollte bei einem Timeout nach bereits gesendeten Seiten nicht den Eindruck erwecken, es sei sicher nichts gedruckt worden. Die bestehende Kennzeichnung „gesendet (unbestätigt)“ ist gut; im Fehlerfall sollte der Zustand der betroffenen Seite im Zweifel als **Ausgabe unklar** behandelt werden. Ein erneuter Druck darf nicht automatisch als risikofrei gelten.

## 4.6 RFID und Rolleninformationen

BetterNiimBlue ruft `fetchRfidInfo()` bei der Verbindung auf und zeigt die aus dem Client gelieferten Label-RFID-Informationen. NiimBlueLib verwaltet RFID-Informationen und aktualisiert sie bei bestimmten Heartbeat-Änderungen sowie nach PrintEnd.

Der Alternativtreiber weist ausdrücklich darauf hin, dass das RFID-Tag zwar Kennungen und Verbrauchsdaten enthält, aber nicht die Etikettenabmessungen oder die Etikettenfarbe. Diese Informationen werden in der offiziellen Anwendung serverseitig ergänzt. `label-memory.js` speichert deshalb optional die vom Nutzer tatsächlich ausgewählten Maße zu einem Barcode und verwendet diese beim nächsten Auftreten wieder. Das Modul ist separat, optional, localStorage-basiert und so gebaut, dass Speicherfehler den Druckpfad nicht blockieren.

**Bewertung:** Das ist ein sinnvolles, kleines Anwendungsfeature. Es ist aber keine automatische RFID-Etikettenerkennung: Das Tag liefert die Maße nicht. BetterNiimBlue könnte dem Nutzer bei bekanntem Barcode eine zuvor verwendete Etikettengröße vorschlagen, sollte diese Zuordnung aber als gelernte Nutzervorgabe markieren und bestätigbar halten.

---

# 5. Vergleich der BLE-Protokollimplementierungen

| Merkmal | NiimBlueLib | niimbot-web-bluetooth | Einordnung für BetterNiimBlue |
|---|---|---|---|
| BLE Service/Characteristic | Implementiert | Implementiert | Kein Grund für zweiten BLE-Client. |
| Modell-ID | Modellbibliothek und `getModelMetadata()` | explizite Abfrage `0x40/[0x08]` | NiimBlueLib erfüllt den Grundbedarf. |
| Protokollversion | wird beim Negotiation-Handshake erkannt | Abfrage und Mapping in Treiber | Modell-/Protokollkombination relevant. |
| Paketframing/CRC | gekapselt in Packet-/Protocol-Modulen | explizit dokumentiert und im Treiber umgesetzt | Alternative gut als Protokollreferenz. |
| Request-Serialisierung | Mutex | eigener Wait-/Send-Mechanismus | Beide schützen Request-/Response-Abläufe. |
| Späte Antworten | Puffer + Bereinigung + Fehlerunterbrechung | eigene Waiter-/Timeoutlogik | NiimBlueLib 0.50.1 enthält hier konkrete Bugfixes. |
| Heartbeat | automatische periodische Abfrage, Events | Status-/Heartbeat-Abfrage | Beide liefern Status. |
| Pacing | Standard 10 ms, konfigurierbar | modellabhängige `paced`-Flags und Plattformnotizen | Gezielt hardwaretesten, keine pauschale Übernahme. |
| Bundling | Bibliotheksinterne Paket-/Zeilenübertragung | explizite per-Modell-Bündelung | D11_H/M2-H-Fälle separat validieren. |
| Timeouts | Paket- und Task-Timeouts | `sendWait`-/Page-/Job-Timeouts | Die jeweilige Ebene muss korrekt zusammenpassen. |
| Wiederverbindung | Transport-/Client-Mechanik; App-Adapter ergänzt Retrys | kein vergleichbares App-weites Reconnect-System festgestellt | BetterNiimBlue ist hier stärker. |

Die alternative Dokumentation beschreibt die bekannten Kommandos sehr nützlich, ist aber keine Garantie, dass alle Statusfelder für alle Modelle gleich zu interpretieren sind. Besonders bei Heartbeat-/RFID-Daten enthält sie ausdrücklich zurückgenommene oder als unsicher markierte Interpretationen. So wird beispielsweise ein früher angenommener Statuscode nicht mehr als Fehlercode interpretiert; auch Batterie-/Thermalwerte und bestimmte Verbrauchsflags sind modellabhängig oder nicht abschließend validiert.

**Konsequenz:** Unbekannte Statusbytes sollten in BetterNiimBlue nicht ohne Beleg zu UI-Fehlerzuständen oder automatischen Aktionen führen. Rohwerte und Provenienz sind bei Diagnosen wertvoller als eine scheinbar vollständige, aber unsichere Interpretation.

---

# 6. Druckermodelle und Hardwareunterstützung

## 6.1 Durch die Alternative angegebene Hardwarefälle

Die folgende Übersicht unterscheidet zwischen „auf Hardware identifiziert“, „auf Hardware gedruckt“ und bloßen Annahmen/Defaults. Die Angaben stammen aus den Kommentaren und der Registry des Alternativprojekts und wurden hier nicht selbst reproduziert.

| Modell | Modell-ID | Alternative dokumentiert | DPI / Druckkopf | Wichtige Einschränkung |
|---|---:|---|---|---|
| B1 | 4096 | Identifiziert und gedruckt | 203 dpi; 384 px Head | Für einen 50-mm-Datenträger reicht der Head nicht über die volle nominelle Labelbreite. |
| B1 Pro | 4097 | Identifiziert und gedruckt | 300 dpi; Head-/Nutzbreitenwert nicht eindeutig | Dokumentation enthält unterschiedliche Werte/Interpretationen; nicht ungeprüft als feste Breite übernehmen. |
| B2 Pro | 6912 | Identifiziert und gedruckt | 300 dpi gemessen | `paced`/`bundle`-Werte teilweise konservative Defaults, nicht alle Varianten gemessen. |
| M2-H | 4608 | Identifiziert und gedruckt | 300 dpi; Gerät meldet 576 px | Registry verwendet absichtlich 567 px als Sicherheits-/Randmaß; 576 px als physische Grenze noch nicht durch Vergleichsdruck abschließend bestätigt. |
| D11_H | 528 | Identifiziert und gedruckt | 300 dpi; 144 px Head | 144 px wird durch Druckvergleich und Geräteantwort gestützt. Der Bundling-Fall ist besonders konkret dokumentiert. |
| D110 | 2304 | Identifiziert und gedruckt | 203 dpi; 96 px | Mehrseiten-/Kopienproblem: nur erste Seite des Mehrseitenjobs, laut Maintainer. |
| N1 | 3586 | Identifiziert und gedruckt | 203 dpi gemessen; 96 px | Verkauft als 300 dpi, der dokumentierte Drucktest deutet auf 203 dpi. `0xDC[03]`-Headabfrage wird nicht unterstützt. Mehrseitenproblem. |
| B1 SE | 4098 | In Profil/Registry erwähnt | Werte aus B1 abgeleitet | Im Projekt ausdrücklich nicht an einem Gerät gesehen/getestet. |
| D110_M | 2320 | Auf echter Hardware identifiziert, nicht gedruckt | DPI/Head aus NiimBlueLib übernommen | Der Druckablauf, Druckqualität und Mehrseitenverhalten sind nicht auf Hardware bestätigt. |

Diese Liste ist keine vollständige NIIMBOT-Modellliste. NiimBlueLib führt ein breiteres Modellregister und weitere Print-Task-Familien. Umgekehrt bedeutet ein Eintrag in NiimBlueLibs Modellbibliothek nicht, dass die alternative Bibliothek oder BetterNiimBlue dieses Modell physisch getestet hat.

## 6.2 Was lässt sich für BetterNiimBlue übernehmen?

- Die Modell-ID sollte weiterhin die maßgebliche Geräteidentität sein; Bluetooth-Namen dienen nur zur Auswahl/Anzeige.
- Die vom Drucker gemeldete Druckkopfbreite hat Vorrang vor pauschalen Tabellenwerten.
- Lokale Fallback-Werte sollten nur für Modelle verwendet werden, für die Messung oder verlässlicher Upstream-Metadatensatz existiert.
- Bei fehlender Head-Abfrage darf BetterNiimBlue eine Fallbackbreite anzeigen, aber sie sollte klar als Schätzwert/Fallback markiert sein.
- Ein Modellprofil sollte neben Modell-ID und Task auch die Belegstufe und das letzte Hardware-Testdatum führen.
- Geräte mit unbekannter ID sollten nicht stillschweigend mit einem fremden Modellprofil drucken.

## 6.3 DPI-Konsistenz

Die Alternative belegt, dass eine falsche DPI-Angabe zu deutlich falscher physischer Länge führt. BetterNiimBlue zeigt die erkannte Drucker-DPI an, die Pixelgeometrie wird aber aus der im Template hinterlegten DPI berechnet. Deshalb sollte vor dem Druck ein Vergleich erfolgen:

- erkannte Geräte-DPI,
- Template-DPI,
- DPI-Quelle (Modellmetadaten, Nutzervorgabe oder unbekannt),
- Ergebnis der Abweichungsprüfung.

Ein Konflikt sollte nicht zwingend das Drucken verhindern, weil es Sondermedien und manuelle Spezialfälle gibt. Er sollte aber deutlich sichtbar sein und eine bewusste Bestätigung verlangen.

---

# 7. Druckauftragssteuerung und Fehlerbehandlung

## 7.1 BetterNiimBlue: vorhandene Stärken

- Ein zentraler Job enthält Einträge mit `pending`, `printing`, `sent`, `printed`, `failed` und `aborted`.
- Kopien werden beim `printPage()`-Aufruf als Menge übergeben.
- Pro Seite wird auf `waitForPageFinished()` gewartet.
- Anschließend wird der Gesamtauftrag mit `waitForFinished()` bestätigt.
- Pause lässt bereits gesendete Seiten auslaufen; dafür wird die Gesamtseitenzahl angepasst und ein Drain-Timeout verwendet.
- Abort kann den wartenden Job unterbrechen.
- Nach einem Fehler können fehlgeschlagene oder noch ausstehende Einträge gezielt erneut gedruckt werden.
- Parallel laufende Druckjobs werden verhindert.

## 7.2 Konkreter Hardware-Prüfpunkt: D110 und N1

Der Alternativtreiber führt für D110 und N1 `pagesPerJob: 1`. Die Maintainer-Notizen beschreiben, dass die Drucker einen Auftrag mit mehreren Seiten zunächst akzeptieren, aber danach nur die erste Seite ausgeben; weitere Seiten laufen in einen Status-/Timeoutfall. Für D110 wird auch eine Mehrkopienübertragung als Fall genannt, bei dem nur ein Etikett gedruckt wird. Die dokumentierte Gegenmaßnahme ist, jede Seite als eigenen vollständigen Druckjob abzuwickeln.

BetterNiimBlue verwendet derzeit einen Print-Task je Anwendungsjob und schickt die einzelnen Einträge darin als Seiten. Die Tests bestätigen dieses Verhalten für einen simulierten D110. Der Fake-Drucker erhöht seinen Seitenzähler nach `PageEnd` und beantwortet die Statusabfrage erwartungsgemäß. Er modelliert aber nicht den in der Alternative beschriebenen D110-Hardwarefehler.

**Das ist die wichtigste offene Kompatibilitätsfrage im gesamten Audit.** Die richtige nächste Handlung ist kein sofortiger Codeumbau, sondern ein reproduzierbarer Test mit echtem D110 und N1 – jeweils 1 Seite, mehrere gleiche Kopien, mehrere unterschiedliche Seiten, Mehrseitenauftrag, danach mehrere Einzeljobs. Erst wenn die Einschränkung bestätigt ist, sollte BetterNiimBlue eine per-Modell-Jobstrategie erhalten.

## 7.3 Unklarer Druckausgang nach Fehler

Ein BLE-Abbruch oder Timeout kann eintreten, nachdem einzelne Druckdaten übertragen wurden oder ein Etikett bereits teilweise/vollständig ausgedruckt wurde. Ein fehlgeschlagener Seitenabschluss beweist deshalb nicht automatisch, dass kein Papier ausgegeben wurde.

BetterNiimBlue hat mit `sent (unconfirmed)` bereits einen passenden Zustand. In der Fehlerbehandlung wird allerdings der aktuelle Eintrag – oder, wenn keiner aktiv ist, der zuletzt gesendete – als `failed` markiert. Das kann im Fehlerfall eine physisch möglicherweise schon gedruckte Seite als fehlgeschlagen darstellen. Ein erneuter Druck könnte dann eine Dublette erzeugen.

**Empfehlung:** Für solche Fälle einen Zustand wie `unknown` / `Ausgabe unklar` einführen oder zumindest die UI-Fehlermeldung samt Wiederholungsbestätigung verschärfen. Ein Eintrag, dessen tatsächlicher Papierausgang unbekannt ist, sollte nicht mit einem nachweislich vor Druckbeginn fehlgeschlagenen Eintrag gleichgesetzt werden.

---

# 8. Bildaufbereitung und Druckqualität

## 8.1 BetterNiimBlue

BetterNiimBlue rendert die komplette Scene aus Text, Formen, Codes und SVGs in ein Canvas. Dabei wird `imageSmoothingEnabled = false` gesetzt. Die Kalibrierung wird vor dem Zeichnen angewendet. Die Binarisierung nutzt eine gewichtete Helligkeit nach den Koeffizienten 0,299 / 0,587 / 0,114 und einen pro Vorlage einstellbaren Schwellwert von 1 bis 254. Das ist ein klarer, anwendungsseitig kontrollierter Schwarz-Weiß-Pfad.

`fitToPrinthead()` begrenzt das Bild auf die Druckkopfbreite und schneidet symmetrisch. Das ist funktional, kann aber bei einem zu breiten Layout Inhalt an beiden Rändern abschneiden. Bei Carrier-Layouts wird ein zu breiter Träger dagegen bereits vor dem Druck abgelehnt. Die Einzel-Etikettenvorschau und Warnhinweise sollten deshalb dafür sorgen, dass der Nutzer die tatsächlich verfügbare Druckfläche sieht.

## 8.2 NiimBlueLib

NiimBlueLibs `ImageEncoder` erledigt die Protokollrasterung: Orientierung, Aufrundung der Spaltenzahl auf ein Byte-/Acht-Pixel-Raster, Pixelzählung, Zeilendaten, Wiederholungs-/Void-Zeilen und optionale Graustufen-/Farbkanäle. In der normalen Schwarz-Weiß-Variante ist ein Pixel, das nicht exakt weiß ist, ein Druckpixel. Die Bibliothek ist also nicht der richtige Ort für den Benutzerschwellwert; BetterNiimBlue bereitet die Pixel bereits vor dem Encoder auf.

Der Encoder bietet außerdem 16 Graustufenstufen. Diese sind aber nicht gleichbedeutend mit frei nutzbarem Graustufendruck auf jedem Druckermodell. Der zugehörige Print-Task muss die Funktion unterstützen; im Modellregister ist diese Fähigkeit insbesondere für `D110M_V4` ausgewiesen.

## 8.3 Alternative Bibliothek

Der dokumentierte einfache Pfad der Alternativbibliothek verwendet eine feste Helligkeitsschwelle und komprimiert auf Zeilenebene. Sie bietet keine gegenüber BetterNiimBlue nachgewiesene bessere Dithering-/Bildaufbereitung. Ihre eigentliche Stärke liegt in der Hardwaresteuerung, Modellprofile und Diagnose, nicht in der Rasterqualität.

## 8.4 Empfehlung

Die Bildaufbereitung von BetterNiimBlue nicht durch die alternative Rasterung ersetzen. Für spätere Experimente könnte ein optionaler Dither-Renderer interessant sein, aber dieser Audit liefert keinen Nachweis, dass die Alternativbibliothek dafür einen Vorteil bietet. Ein Dither-Verfahren sollte separat anhand gleicher Testmotive und realer Druckergebnisse verglichen werden.

---

# 9. Identifizierte Verbesserungsmöglichkeiten

## 9.1 Hardwareprofile mit Belegstufe

Nicht die gesamte Modellmatrix von NiimBlueLib duplizieren. Sinnvoll wäre eine schmale BetterNiimBlue-Ergänzung nur für **Anwendungs-/Hardwarequirks, die die Bibliothek nicht als Metadatum ausdrückt**, zum Beispiel:

- Mehrseiten-/Kopienpolicy (`pagesPerJob`), falls auf echter Hardware bestätigt,
- notwendige Pacing- oder Bundling-Abweichungen, falls durch Tests begründet,
- explizit gemessene Head-Breiten-Fallbacks, falls die Hardwareabfrage nicht unterstützt wird,
- bekannte Warnhinweise und nicht getestete Funktionen.

Jeder Eintrag sollte Modell-ID, Protokollversion, betroffene Firmware (falls bekannt), Quelle, Belegstufe, Testdatum und getestete Szenarien enthalten. Werte, die nur aus einem Upstream-Mapping stammen, müssen als solche markiert bleiben.

## 9.2 DPI-/Task-Konfliktwarnung

Vor Druckstart erkennen:

- unbekanntes Modell,
- Template-DPI stimmt nicht mit erkannter Modell-DPI überein,
- manueller Task-Override passt nicht zum erkannten Task,
- manueller Druckkopfwert widerspricht einem vom Gerät gemeldeten Wert.

Eine explizite Bestätigung für manuelle Sonderfälle reicht; eine stille automatische Korrektur wäre wegen verschiedener Label-/Druckkopfgeometrien riskant.

## 9.3 D110-/N1-Jobstrategie

Erst nach Hardware-Reproduktion kann der Adapter die Anzahl der Seiten pro physischen Print-Task begrenzen. Die vorhandene Jobverwaltung bleibt dabei bestehen: Ein logischer BetterNiimBlue-Auftrag kann aus mehreren untergeordneten physischen Druckjobs bestehen, ohne dass eine zweite Jobverwaltung eingeführt wird. Der Fortschritt muss auf die logische Gesamtmenge aggregiert werden.

## 9.4 RFID-Rollengedächtnis

Optionaler lokaler Speicher:

- Schlüssel: Produktbarcode aus RFID,
- Werte: vom Nutzer bestätigte Maße in Millimetern, optional Farbe/Medientyp und Anzeigename,
- Berechnung: Pixelbreite/-höhe immer mit aktueller Drucker-DPI und aktueller Druckkopfbreite ableiten,
- UI: als Vorschlag anzeigen, nicht ungefragt Template/Abmessungen ändern,
- Fehlerbehandlung: Speicherfehler dürfen den Druck nicht blockieren.

Die Alternative zeigt eine saubere Trennung zwischen Treiber und Anwendungsstate. BetterNiimBlue kann diese Idee direkt in seine bestehende State-/Storage-Architektur integrieren.

## 9.5 Speed und Graustufen

NiimBlueLibs `PrintOptions` kennt `speed`, unterstützt wird dies laut Typkommentar aber nur durch `D110MV4PrintTask`. BetterNiimBlue übergibt die Speed-Option nicht explizit und bietet keine UI dafür. Ebenso wird der Druckauftrag immer mit `PageColorType.SingleColor` erstellt.

Diese Funktionen sollten nicht allgemein für alle Drucker angeboten werden. Als Modellfeature können sie später für tatsächlich geeignete Hardware freigeschaltet und mit Testbildern validiert werden.

---

# 10. Priorisierte Änderungsliste

| Prio | Maßnahme | Nutzen | Aufwand | Risiko | Modelle / Kompatibilität | Entscheidung |
|---|---|---|---|---|---|---|
| **P1** | Echten D110- und N1-Test zu Mehrseiten-/Kopienaufträgen durchführen | Verhindert fehlende Etiketten und falsche Erfolgsanzeige | Mittel (Hardwaretests) | Niedrig; zunächst nur Tests | D110, N1 | Sofort untersuchen; noch keine Codeänderung. |
| **P1** | DPI-/Task-/Head-Konfliktwarnungen prüfen und spezifizieren | Verhindert falsche Druckgeometrie und versehentliche Overrides | Mittel | Niedrig bis mittel | Alle Modelle | Als nächste App-Verbesserung einplanen. |
| **P1** | NiimBlueLib-Vendor-Bundle exakt auf Release/Commit zurückführen | Reproduzierbarkeit und bekannte Bugfixes sicherstellen | Niedrig bis mittel | Niedrig | Alle | Herkunft/Version dokumentieren; danach gezielt gegen 0.50.1 abgleichen. |
| **P1** | Fehlerstatus „Ausgabe unklar“ für teilweise gesendete/unklare Seiten bewerten | Reduziert Dublettendruck nach Verbindungsabbrüchen | Mittel | Mittel (UI-/Jobstatus) | Alle | Vor automatischer Retry-Erweiterung spezifizieren. |
| **P2** | RFID-Barcode → zuletzt bestätigte Etikettenmaße speichern | Spart wiederholte Konfiguration von Rollen | Niedrig bis mittel | Niedrig | RFID-fähige Medien/Drucker | Optional implementieren; keine automatische Maßeinlesung behaupten. |
| **P2** | Modellabhängiges Pacing/Bündeln anhand Messungen validieren | Weniger Paketverluste bzw. Druckpausen | Mittel bis hoch | Mittel bis hoch | Modell-/Firmware-spezifisch | Erst Hardwaremessung, danach ggf. Upstream-Anpassung. |
| **P2** | D110M_V4 Speed-Option zugänglich machen | Zusätzliche Kontrolle von Drucktempo/-qualität | Niedrig bis mittel | Mittel | Nur unterstützte D110M_V4-Modelle | Optional, nur nach Hardwaretest. |
| **P2** | Graustufenmodus für D110M_V4 evaluieren | Mehr Abstufungen für geeignete Motive | Mittel | Mittel | Nur D110M_V4-fähige Geräte | Optional; Qualität und Laufzeit messen. |
| **P3** | Weitere RFID-/Heartbeat-Felder modellabhängig darstellen | Bessere Diagnose | Mittel | Mittel (Fehlinterpretation) | Nur je Feld validierte Modelle | Nur verifizierte Felder anzeigen, Rohdaten diagnostisch verfügbar halten. |
| **P3** | Zusätzliche Modellprofile für bislang nicht getestete Familien | Mehr Hardwareabdeckung | Hoch | Hoch | B21/C1/EP1C/H1S usw. | Nur bei konkretem Geräteeinsatz. |

## Nicht übernehmen

- **Kein Austausch von NiimBlueLib durch `niimbot-web-bluetooth`.** Der Alternativtreiber deckt USB/Serial und den bestehenden App-Kontext nicht ab.
- **Keine zweite Druckjobverwaltung.** Die bestehende BetterNiimBlue-Jobverwaltung ist umfangreich und sollte die einzige bleiben.
- **Keine parallele Kalibrierung.** Die vorhandene mm-basierte Kalibrierung bleibt führend.
- **Kein zweiter BLE-Protokollstack im Produktivpfad.** Alternative Paketlogik nur dann übernehmen, wenn ein konkreter, reproduzierbarer Upstream-Fehler nachgewiesen ist.
- **Keine pauschale Übernahme von `printhead_px`-Werten.** Die Alternative dokumentiert selbst offene Messfragen und Sicherheitsränder.
- **Keine automatische Etikettengröße aus RFID-Barcodes ableiten.** Maße werden dort nicht vom Tag übertragen; sie können höchstens aus einer Nutzervorgabe gelernt werden.
- **Kein Ersatz des BetterNiimBlue-Renderers durch die einfache Threshold-Rasterung des Alternativprojekts.**

---

# 11. Empfohlene Integrationsarchitektur

Die vorhandene Architektur sollte erhalten bleiben:

```text
BetterNiimBlue UI / Editor / Batch
              |
              v
       NiimbotAdapter
       - Connect / Reconnect
       - getInfo / Diagnostics
       - PrintJob / Status
              |
              v
          NiimBlueLib
       - BLE / Web Serial
       - Modell-ID / Protokoll
       - Print-Tasks
       - ImageEncoder
```

Ergänzt werden sollte höchstens ein kleiner **Hardware-Quirk-/Kompatibilitätskatalog**, den der Adapter konsumiert. Dieser Katalog ist keine zweite Modellbibliothek. Er enthält nur Dinge, die nicht bereits sauber von NiimBlueLib abgedeckt werden und für BetterNiimBlue relevant sind.

Beispielhafte konzeptionelle Felder:

| Feld | Zweck |
|---|---|
| `modelId` | Exakte Geräteidentität aus NiimBlueLib. |
| `protocolVersion` | Optionaler Schlüssel für abweichende Sequenzen. |
| `quirks.pagesPerJob` | Nur bei real bestätigtem Mehrseitenlimit. |
| `quirks.packetIntervalMs` | Nur bei gemessenem Pacingbedarf. |
| `quirks.bundleRows` | Nur bei reproduzierbarer Bundling-Anforderung. |
| `headWidthOverridePx` | Nur wenn Hardwareabfrage ausfällt und Messung belastbar ist. |
| `evidence` | `source`, `software-test`, `hardware-maintainer`, `verified-local`. |
| `testedAt` / `firmware` | Nachvollziehbarkeit der Messung. |

**Wichtig:** Task-Mapping, DPI und generische Druckerfähigkeiten bleiben in NiimBlueLib. BetterNiimBlue sollte diese Informationen abfragen und nicht parallel neu pflegen. Die lokale Quirk-Tabelle enthält nur belegte Ausnahmen.

Wenn D110/N1 tatsächlich `pagesPerJob: 1` benötigen, wird die Aufteilung in einzelne physische Jobs innerhalb des bestehenden Adapters umgesetzt. Der übergeordnete UI-Auftrag, seine Einträge und die Fortschrittsanzeige bleiben unverändert. Damit gibt es keine zweite Jobverwaltung.

---

# 12. Test- und Validierungsstrategie

## 12.1 Unit-Tests

- Modell-ID und Protokollversion → erwarteter NiimBlueLib-Task.
- Template-DPI gegen erkannte Drucker-DPI.
- Printhead-Abfrage, Fallback und manuelle Override-Konflikte.
- `fitToPrinthead()` für `top` und `left`, insbesondere nicht durch acht teilbare Breiten.
- Umrechnung mm → px mit DPI und Head-Limit.
- Jobstatus-Übergänge bei Erfolg, Timeout, Abbruch und Verbindungsabbruch.
- RFID-Rollenmemory: fehlerhafte/fehlende Storage-Daten, Barcode vorhanden/fehlend, Nutzerkorrektur.

## 12.2 Protokolltests

Mit gespeicherten Rohpaketen und reproduzierbaren Mock-Transporten:

- Modell-ID-Read und Protokollversionsaushandlung.
- erwartete Response-ID und ungültige Pakete.
- verspätete Responses nach Timeout.
- Disconnect während eines Request/Response-Waits.
- `PrintStart`, `SetPageSize`, Zeilenpakete, `PageEnd`, `PrintEnd`.
- Statuspolling mit vollständiger, unvollständiger und ausbleibender Seitenbestätigung.
- unterschiedliche Taskfamilien (B1, D110, D110M_V4).

## 12.3 Simulationstests

Der vorhandene BetterNiimBlue-Testaufbau ist ein guter Ausgangspunkt: Die echte eingebettete NiimBlueLib wird geladen, aber der Byte-/Druckertransport simuliert. Er sollte um Modelle und Fehlerfälle ergänzt werden.

Die Simulation muss bewusst auch negative Fälle enthalten:

- Drucker akzeptiert PrintStart, verarbeitet aber nur die erste Seite.
- Zeilenzähler erreicht das Ende, Seitenzähler bleibt stehen.
- Druckstatus meldet Seite/Prozent verzögert.
- Response kommt verspätet nach Timeout.
- Link bricht nach Übertragung einer Seite ab.
- PrintEnd schlägt fehl.
- Retry eines als `unknown` markierten Eintrags muss eine Bestätigung erfordern.

Ein Simulationstest kann Protokoll-/Joblogik absichern, aber nicht beweisen, dass ein bestimmtes Druckermodell tatsächlich so reagiert.

## 12.4 Hardwaretests

Mindestens folgende Testmatrix, jeweils mit notierter Modell-ID, Protokollversion, Firmware, Browser/OS, Etikettenrolle und Druckprofil:

| Modell | Einzel-Etikett | Kopien 3× | 3 verschiedene Seiten in einem Job | drei getrennte Jobs | Pause/Abbruch | RFID/Status |
|---|---:|---:|---:|---:|---:|---:|
| B1 | Pflicht | Pflicht | Pflicht | Vergleich | Pflicht | Pflicht |
| B1 Pro | Pflicht | Pflicht | Pflicht | Vergleich | Pflicht | Pflicht |
| B2 Pro | Pflicht | Pflicht | Pflicht | Vergleich | Pflicht | Pflicht |
| M2-H | Pflicht | Pflicht | Pflicht | Vergleich | Pflicht | Pflicht |
| D11_H | Pflicht | Pflicht | Pflicht | Vergleich | Pflicht | Pflicht |
| D110 | Pflicht | **kritisch** | **kritisch** | **kritisch** | Pflicht | Pflicht |
| N1 | Pflicht | **kritisch** | **kritisch** | **kritisch** | Pflicht | Pflicht |
| D110_M | zunächst nur Diagnose | erst nach Task-/Firmwareklärung | erst nach Einzeltest | erst nach Einzeltest | später | Pflicht |

Beim D11_H sollte das Bundlingverhalten gegen eine Folge einzelner Zeilenübertragungen geprüft werden. Beim M2-H sollte der Unterschied zwischen gemeldeter Druckkopfbreite und bewusst kleinerer nutzbarer Breite durch Rand-/Vollflächenmuster verifiziert werden. Beim N1 ist die tatsächliche DPI mit einer Maß-/Zeilenlehre zu prüfen, nicht allein anhand des Datenblatts.

## 12.5 Plattformtests

- Chrome und Edge auf macOS.
- Chrome auf Android.
- BLE-Verbindung und Wiederverbindung nach Drucker-Aus-/Einschalten.
- Verbindung nach Browserneustart und nach Entzug der Browserfreigabe.
- USB/Web Serial auf den dafür unterstützten Chromium-Plattformen.
- PWA installiert vs. normaler Browser-Tab.

Bei macOS/Android sind Schreibverhalten und Verbindungsstabilität separat zu dokumentieren. Browser- und Betriebssystemversion gehören in jeden Hardwaretest.

---

# 13. Risiken und offene Fragen

1. **D110-/N1-Hardwareverhalten:** wichtigste offene Kompatibilitätsfrage. Die alternative Messung ist konkret, wurde hier aber nicht repliziert.
2. **D110-Task-Diskrepanz:** die Alternative bezeichnet den D110-Druckablauf als `b1`, während die aktuelle NiimBlueLib-Modellmatrix einen eigenen `D110`-Task auswählt. Befehlsfolgen müssen am Gerät verglichen werden.
3. **NiimBlueLib-Bundle-Version:** BetterNiimBlue verwendet ein Vendor-Bundle ohne zuverlässig erkennbare Versionskennung in der untersuchten Paketdefinition. Ein Abgleich mit 0.50.1 ist noch offen.
4. **DPI-Konsistenz:** Template-DPI und erkannte Hardware-DPI werden nicht erkennbar automatisch abgeglichen.
5. **Head-Werte:** alternative Daten enthalten offene Messfragen; keine blinde Übernahme.
6. **Speed-/Grayscale-Unterstützung:** im Library-Quellcode vorhanden, aber BetterNiimBlue nutzt sie nicht und die echte Hardwarequalität je Modell wurde hier nicht überprüft.
7. **RFID-Deutung:** nicht jedes Tag oder Statusfeld liefert vollständige Rollen-/Medieninformationen; unbekannte Bytes nicht als gesicherte Zustände behandeln.
8. **Teilweise gedruckte Jobs:** Timeout und Verbindungsabbruch können zu physisch unklarem Ausgabezustand führen. Automatisches Retry birgt Dublettenrisiko.
9. **Hardwaretests der Maintainer:** nützlich, aber abhängig von jeweiliger Firmware, Rolle und Testaufbau. Keine Garantie für alle Geräteexemplare oder Plattformen.
10. **Issues/PRs/Commit-Historie:** nicht vollständig ausgewertet. Die Bewertung basiert auf den sichtbaren Quellständen, Releases/Changelogs und ausgewählten Tests.

---

# 14. Abschließende Handlungsempfehlung

## Reihenfolge

**Schritt 1 – Ohne Codeänderung:** den exakten NiimBlueLib-Stand des Vendor-Bundles ermitteln und mit dem aktuellen Release 0.50.1 vergleichen. Prüfen, ob die Bugfixes zu gepufferten Antworten, Disconnect und RFID-/Heartbeat-Handling enthalten sind.

**Schritt 2 – Hardwarevalidierung:** D110 und N1 gezielt testen. Ein Auftrag mit mehreren unterschiedlichen Etiketten und ein Auftrag mit mehreren Kopien müssen jeweils mit einem getrennten Einzeldruckvergleich abgeglichen werden. Dabei nicht nur auf den BLE-ACK achten, sondern auf tatsächlich ausgegebene Etiketten und den Druckerzähler.

**Schritt 3 – Profil-Sicherheit:** DPI-/Task-/Head-Konflikte im Druckerpanel sichtbar machen. Manuelle Overrides dürfen möglich bleiben, aber der Nutzer muss erkennen, wenn sie den erkannten Geräteparametern widersprechen.

**Schritt 4 – Statussicherheit:** unklaren physischen Druckausgang nach Timeout/Disconnect von einem sicher fehlgeschlagenen Druck unterscheiden. Keine automatische Wiederholung einer möglicherweise gedruckten Seite.

**Schritt 5 – Optionale Komfortfeatures:** RFID-Barcodememory als Nutzervorschlag; später Speed-/Graustufenoptionen ausschließlich für nachgewiesen geeignete Modelle.

## Schlussurteil

BetterNiimBlue besitzt bereits die richtige Grundarchitektur. NiimBlueLib deckt Modellidentifikation, Protokoll, BLE, Web Serial, Druckaufgaben, Status und Bildencoder ab. Die alternative Bibliothek ist als Reverse-Engineering- und Hardwaretestquelle wertvoll, aber kein überzeugender Ersatz. Der sinnvollste Transfer besteht darin, **ihre konkreten Modellquirks und dokumentierten Hardwarebeobachtungen in gezielte BetterNiimBlue-Kompatibilitätstests zu übersetzen**.

Der nächste echte Mehrwert entsteht nicht durch einen Bibliothekswechsel, sondern durch die Validierung der D110-/N1-Mehrseitenfälle, eine transparente Versionsbindung der eingebetteten NiimBlueLib und sichere Warnungen bei widersprüchlichen Druckprofilen.

---

# Quellen und geprüfte Codebereiche

## BetterNiimBlue

- [Repository](https://github.com/KoljaL/BetterNiimBlue)
- [README](https://github.com/KoljaL/BetterNiimBlue/blob/main/README.md) – Runtime, Browseranforderungen, PWA, Editor-/Druckverhalten.
- [`package.json`](https://github.com/KoljaL/BetterNiimBlue/blob/main/package.json) – Scripts und Abhängigkeiten.
- [`index.html`](https://github.com/KoljaL/BetterNiimBlue/blob/main/index.html) – Einbindung des Vendor-Bundles.
- [`src/main.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/src/main.js#L1-L22) – Modul-/App-Verdrahtung.
- [`src/printer/niimbotAdapter.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/src/printer/niimbotAdapter.js#L1-L129) – Jobrunner, Zustände, Wait-/Timeoutlogik.
- [`src/printer/niimbotAdapter.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/src/printer/niimbotAdapter.js#L360-L417) – Eventverarbeitung, Verbindung und RFID.
- [`src/printer/niimbotAdapter.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/src/printer/niimbotAdapter.js#L449-L579) – automatische Wiederverbindung.
- [`src/printer/niimbotAdapter.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/src/printer/niimbotAdapter.js#L649-L764) – BLE/Serial, Druckerinfo und Druckstart.
- [`src/ui/printerPanel.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/src/ui/printerPanel.js#L1-L74) – Profil und Renderer-Verknüpfung.
- [`src/ui/printerPanel.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/src/ui/printerPanel.js#L229-L321) – Dichte, Threshold und manuelle Hardware-Overrides.
- [`src/render/printCanvas.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/src/render/printCanvas.js#L13-L44) – Binarisierung und Kalibrierung.
- [`src/render/printCanvas.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/src/render/printCanvas.js#L212-L234) – Renderpipeline.
- [`src/render/printCanvas.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/src/render/printCanvas.js#L345-L359) – Druckkopfbegrenzung.
- [`tests/printer.test.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/tests/printer.test.js#L1-L132) – Tests mit echtem Library-Code und simuliertem Druckertransport.
- [`tests/printer.test.js`](https://github.com/KoljaL/BetterNiimBlue/blob/main/tests/printer.test.js#L235-L336) – Reconnect-/Browserfreigaben-Simulation.

## NiimBlueLib

- [Repository](https://github.com/MultiMote/niimbluelib)
- [`package.json`](https://github.com/MultiMote/niimbluelib/blob/main/package.json) – Version 0.50.1, Build- und Testskripte.
- [`src/client/abstract_client.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/client/abstract_client.ts#L36-L109) – Default packet interval, Heartbeat und Buffer.
- [`src/client/abstract_client.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/client/abstract_client.ts#L190-L252) – Request/Response, stale packet handling und Errors.
- [`src/client/abstract_client.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/client/abstract_client.ts#L375-L394) – Hardware-Printerinfo inkl. Headbreite.
- [`src/client/abstract_client.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/client/abstract_client.ts#L575-L605) – Modellmetadaten, Taskwahl und Packetintervall.
- [`src/client/bluetooth_impl.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/client/bluetooth_impl.ts#L28-L66) – BLE-Service-/Filter-/Verbindungslogik.
- [`src/client/serial_impl.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/client/serial_impl.ts#L12-L63) – Web Serial und 115200 Baud.
- [`src/print_tasks/index.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/print_tasks/index.ts#L21-L79) – Print-Task-/Modellmatrix.
- [`src/print_tasks/index.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/print_tasks/index.ts#L84-L99) – Auswahl nach Modell und Protokollversion.
- [`src/print_tasks/AbstractPrintTask.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/print_tasks/AbstractPrintTask.ts#L9-L56) – Druckoptionen und unterstützte Speed-/Color-Optionen.
- [`src/print_tasks/B1PrintTask.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/print_tasks/B1PrintTask.ts#L6-L38) – B1-Task und Statuspolling.
- [`src/utils/image_encoder.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/utils/image_encoder.ts#L61-L123) – Encoder und Orientierung.
- [`src/utils/image_encoder.ts`](https://github.com/MultiMote/niimbluelib/blob/main/src/utils/image_encoder.ts#L131-L223) – Graustufen, Pixelpacken und Zeilenkompression.
- [Changelog](https://github.com/MultiMote/niimbluelib/blob/main/CHANGELOG.md) – Versionsänderungen 0.50.0/0.50.1 und frühere Fixes.

## niimbot-web-bluetooth

- [Repository](https://github.com/iscarelli/niimbot-web-bluetooth)
- [`package.json`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/package.json) – Version 2.7.0 und Paket-Scripts.
- [`src/niimbot.js`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/src/niimbot.js#L2180-L2245) – Print API und Druckablauf.
- [`src/niimbot.js`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/src/niimbot.js#L2783-L2805) – Modell-ID/Protokollidentifikation.
- [`src/niimbot.js`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/src/niimbot.js#L2850-L2918) – Hardware-Notizen und D110/D110_M-Profile.
- [`src/niimbot.js`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/src/niimbot.js#L2934-L3018) – B2 Pro-/N1-Profile und Hardware-Notizen.
- [`src/niimbot.js`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/src/niimbot.js#L3024-L3064) – Modellidentifikation im Code.
- [`registry.json`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/registry.json) – Modell-/Etikettenregister.
- [`src/label-size.js`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/src/label-size.js#L10-L55) – mm→px, Head-Clamp und dokumentierte Messunsicherheit.
- [`src/label-memory.js`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/src/label-memory.js#L0-L24) – Zweck und RFID-Datenmodell.
- [`src/label-memory.js`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/src/label-memory.js#L58-L89) – isolierter localStorage-Zugriff.
- [`test/label-size.test.js`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/test/label-size.test.js#L0-L19) – reine Geometrietests ohne Drucker.
- [`docs/protocol-v4.md`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/docs/protocol-v4.md) – Protokollreferenz und Befehlsablauf.
- [`docs/NOTES.md`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/docs/NOTES.md) – Reverse-Engineering-Notizen und verworfene Interpretationen.
- [`CHANGELOG.md`](https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/CHANGELOG.md) – Releases und CI-/Hardwaretest-Abgrenzung.

