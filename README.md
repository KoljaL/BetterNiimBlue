<div align="center">
  <img src="./img/BNB-Logo.svg" alt="BetterNiimBlue-Logo" width="120">

  # BetterNiimBlue

  **Etiketten für NIIMBOT-Drucker gestalten und direkt im Browser drucken.**

  [App öffnen](https://koljal.github.io/BetterNiimBlue/) · [Benutzerhilfe](./doku.md)

  <a href="https://github.com/MultiMote"><img src="https://github.com/MultiMote.png?size=40" alt="MultiMote" width="24" height="24"></a>
  Mit Dank an [MultiMote](https://github.com/MultiMote) für [NiimBlueLib](https://github.com/MultiMote/niimbluelib), die die Verbindung zum Drucker ermöglicht, und für [NiimBlue](https://niim.blue).
</div>

## Inhalt

- [Schnellstart](#schnellstart)
- [Drucker und Browser](#drucker-und-browser)
- [Als App installieren](#als-app-installieren)
- [Funktionen](#funktionen)
- [BetterNiimBlue und NiimBlue](#betterniimblue-und-niimblue)
- [Daten und Offline-Nutzung](#daten-und-offline-nutzung)
- [Rückmeldung und Hilfe](#rückmeldung-und-hilfe)
- [Für Entwickler](#für-entwickler)

![Der BetterNiimBlue-Editor mit einem Beispiel-Etikett](./img/screenshot-editor.png)

## Schnellstart

1. Öffne [BetterNiimBlue](https://koljal.github.io/BetterNiimBlue/) in Chrome oder Edge.
2. Schalte deinen Drucker ein und verbinde ihn unter **Drucken** per Bluetooth oder USB.
3. Wähle eine Vorlage oder gestalte dein Etikett selbst.
4. Prüfe das Ergebnis in der **Drucksimulation** und mache unter **Drucken** einen Testdruck. Passe bei Bedarf die Kalibrierung an.

Die ausführliche [Benutzerhilfe](./doku.md) erklärt alle Schritte und Funktionen. In der App öffnet **Hilfe** dieselbe Anleitung.

## Drucker und Browser

BetterNiimBlue verwendet NiimBlueLib zur Kommunikation mit NIIMBOT-Druckern. Die App erkennt unterstützte Modelle nach Möglichkeit automatisch; für **B1, B21, D11 und D110** sind außerdem einige Modellvorgaben hinterlegt. Das ist keine Liste nachweislich funktionierender Geräte: Der Druckablauf wurde bisher mit simulierter Übertragung getestet, nicht vollständig mit echten Druckern.

Welche Modelle tatsächlich funktionieren, hängt unter anderem von Modell, Firmware, Verbindung und Browser ab. Die [Testliste von NiimBlueLib](https://github.com/MultiMote/niimbluelib/issues/1) bietet eine Orientierung für die Bibliothek, ist aber keine Garantie für BetterNiimBlue. Bitte beginne mit einem Testdruck und prüfe gedruckte QR- und Barcodes mit einem Scanner.

**Chrome oder Edge** sind die empfohlenen Browser; getestet wurde bisher nur mit Chromium. Bluetooth- und USB-Verbindungen hängen auch vom Betriebssystem und Gerät ab. Bluetooth funktioniert nur mit Bluetooth Low Energy (BLE), nicht mit klassischem Bluetooth. USB nutzt eine serielle Verbindung. Safari und Firefox stellen die benötigten Druckerschnittstellen nicht ohne Weiteres bereit.

## Als App installieren

In unterstützten Browsern kannst du oben auf **Installieren** klicken und BetterNiimBlue zum Desktop oder Startbildschirm hinzufügen. Ob der Installationsdialog angeboten wird, entscheidet der Browser.

Auf iPhone und iPad lässt sich die Seite in Safari über **Teilen → Zum Home-Bildschirm** hinzufügen. Die Installation ergänzt keine fehlenden Druckerschnittstellen und garantiert keine Offline-Nutzung.

## Funktionen

- **Etiketten gestalten:** Texte, Rechtecke, Ellipsen, Linien, Symbole, eigene SVG-Grafiken, QR-Codes und Code-128-Barcodes kombinieren.
- **Vorlagen nutzen:** Eingebaute Entwürfe auswählen, eigene Vorlagen im Browser speichern und als Datei exportieren.
- **Serien drucken:** Daten aus JSON, CSV oder TSV importieren und über Platzhalter für jedes Etikett einsetzen. Laufnummern und Datumsfelder sind ebenfalls möglich.
- **Mehrere Etiketten anordnen:** Kleine Etiketten auf einer passenden, durchgehend bedruckbaren Trägerfläche verteilen; ein Assistent schlägt Anordnungen für bis zu fünf Etiketten vor.
- **Druck vorbereiten:** Das Druckbild simulieren, die Druckposition kalibrieren und Druckaufträge pausieren, fortsetzen oder wiederholen.
- **Präzise arbeiten:** Raster, Hilfslinien, Lineale, Ausrichten, Gruppieren, Ebenen und Tastaturkürzel helfen beim Gestalten.
- **Ergebnisse exportieren:** Vorlagen als JSON und ausgewählte Etiketten als PNG-Kontaktbogen speichern.
- **Oberfläche anpassen:** Zwischen hellem und dunklem Erscheinungsbild wechseln; Tooltips erklären Bedienelemente.

Weitere Einzelheiten, Dateiformate und Tastaturkürzel stehen in der [Benutzerhilfe](./doku.md).

## BetterNiimBlue und NiimBlue

[NiimBlue](https://niim.blue) von MultiMote ist eine eigenständige Anwendung und verwendet ebenfalls NiimBlueLib. Beide Projekte bieten einen Etiketteneditor sowie Bluetooth- und USB-Verbindungen.

- BetterNiimBlue bietet eine eigene Oberfläche mit Vorlagen-Galerie, Serienverwaltung, Kalibrierung und Anordnung mehrerer kleiner Etiketten auf einer Trägerfläche.
- NiimBlue beschreibt sich als offline nutzbar und bietet zusätzlich eigenständige Apps für Android und Windows. BetterNiimBlue lässt sich als Web-App installieren, garantiert aber keine Offline-Verfügbarkeit.

Die Aufzählung beschreibt Schwerpunkte, keinen vollständigen Funktionsvergleich.

## Daten und Offline-Nutzung

Vorlagen, Datensätze, Einstellungen und Kalibrierungsprofile werden lokal im Speicher deines Browsers abgelegt. Andere Browser oder Geräte teilen diese Daten nicht; beim Löschen der Browserdaten können sie verloren gehen. **Exportiere wichtige Vorlagen zusätzlich als Sicherung.** Der Vorlagenexport enthält keine Datensätze oder Kalibrierungsprofile.

Die installierbare Web-App ist keine vollständige Offline-Version: Nach einem Offline-Neustart ist ihre Verfügbarkeit nicht garantiert.

## Rückmeldung und Hilfe

Fragen, Probleme oder einen erfolgreichen Druckertest kannst du über die [GitHub-Issues](https://github.com/KoljaL/BetterNiimBlue/issues) melden. Bei Druckerproblemen helfen Modell, Firmware, Browser, Betriebssystem und Verbindungsart. Bitte prüfe Diagnosedaten vor dem Teilen auf persönliche Angaben und Gerätekennungen.

## Für Entwickler

### Lokal starten

Die App besteht aus HTML, CSS und JavaScript-Modulen und benötigt für die Nutzung keinen Frontend-Build. Ein einfacher lokaler Webserver reicht:

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Anschließend <http://localhost:8080> in Chrome oder Edge öffnen. Direktes Öffnen über `file://` funktioniert nicht; die Druckerschnittstellen benötigen `localhost` oder HTTPS. Alternativ steht mit `npm install` und `npm run dev` der Express-Server zur Verfügung.

### Hilfe und Tests

Die In-App-Hilfe und der generierte Abschnitt in [doku.md](./doku.md) verwenden gemeinsam [`src/data/helpContent.js`](./src/data/helpContent.js). Änderungen dort vornehmen und anschließend synchronisieren:

```bash
npm run docs:sync
npm test
```

Für diese Befehle genügt Node.js ab Version 20; `npm test` prüft auch, ob die Hilfe aktuell ist. [`JSON-Import.md`](./JSON-Import.md) beschreibt das Vorlagen- und Datensatzformat. Eingebaute Vorlagen stehen in [`src/data/templates.js`](./src/data/templates.js).

### Weitere technische Hinweise

- Die App-Icons unter [`img/icons/`](./img/icons/) basieren auf [`img/BNB-Logo.svg`](./img/BNB-Logo.svg). Die PNG-Dateien lassen sich mit `rsvg-convert` aus den zugehörigen SVGs erzeugen.
- Die eingebundenen Bibliotheken sind [NiimBlueLib](https://github.com/MultiMote/niimbluelib) und [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), jeweils unter MIT-Lizenz.
- Der optionale Git-Hook aktualisiert den Commit-Stand in `version.js`. Nach dem Klonen mit `git config core.hooksPath .githooks` aktivieren; auf GitHub ausgeführte Commits verwenden den lokalen Hook nicht.
