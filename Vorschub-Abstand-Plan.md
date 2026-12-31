
# Prüfen auf Umsetzbarkeit 


Hier ist mit Etikettenabstand ausdrücklich der Abstand **zwischen vorgestanzten
Etiketten auf der Rolle** gemeint, nicht der Zwischenraum mehrerer Drucklayouts
auf einer gemeinsamen Trägerfläche.

### A. Druckervorschub vorwärts und rückwärts

Reales Szenario: Der Drucker fährt die Etiketten nach Schließen des Deckels manchmal so weit raus, dass ein komplettes etikett frei liegt und somit nicht bedruckt werden kann. Daher die Überlegung die Etiketten über die WebApp wieder zurückziehen zu können.

- Gewünschte spätere Funktion: Etiketten über die Webseite herausfahren und
  wieder einziehen können.
- Die aktuelle Druckeranbindung stellt dafür keine manuelle Steuerung bereit.
- Die Einstellung „Druckrichtung“ betrifft das Druckbild und ist keine
  Richtungssteuerung des Papiertransports.
- Die öffentliche NiimBlue-Dokumentation nennt den Befehl
  `SetReversePrinterFeedOrMarginTop`. Der Name allein bestätigt weder frei
  steuerbaren Rückwärtslauf noch eine bestimmte Wegstrecke.
- Vor einer Umsetzung am konkreten Druckermodell und dessen Firmware klären:
  - Unterstützt das Gerät manuell ausgelösten Vor- und Rücklauf?
  - Welche dokumentierten Befehle und Einheiten gelten?
  - Welche Grenzen und Rückmeldungen gibt es?
  - Wie wird eine verlässliche Etikettenposition danach sichergestellt?
- Nur bei nachgewiesener Unterstützung später eine Bedienung vorsehen; während
  eines laufenden Druckauftrags wäre sie zu sperren.
- In diesem Arbeitspaket keine Transportbefehle senden und keine
  Vor-/Rücklauf-Buttons implementieren.

### B. Abstand zwischen vorgestanzten Rollenetiketten

Reales Szenario: Etiketten fremder Hersteller haben evtl andere Abstände als die originalen. Da fremde Etiketten grundsätzlich nicht von der Niimbot app ünterstützt werden, bin ich mir nicht sicher, ob die Abstände korrekt verarbeitet werden können.

- Die physische Lücke zwischen vorgestanzten Etiketten ist durch das
  Rollenmaterial vorgegeben und lässt sich softwareseitig nicht verändern.
- Davon zu unterscheiden ist, wie der Drucker die Lücke erkennt und den
  Druckbeginn des nächsten Etiketts positioniert. Das erfolgt normalerweise
  über die Etikettenerkennung und hängt von Modell, Firmware und Material ab.
- Die Webseite bietet derzeit keine gesonderte Einstellung dieser Rollenlücke.
- Später gemeinsam mit der Vorschubsteuerung prüfen, ob der konkrete Drucker
  einen konfigurierbaren Lückenwert, Medientyp oder eine Positionierungskalibrierung
  benötigt beziehungsweise unterstützt.
- Keine Wirkung der vorhandenen Layout-Abstände X/Y auf den mechanischen
  Vorschub unterstellen: Sie regeln ausschließlich das Drucklayout innerhalb
  einer Trägerfläche.
- In diesem Arbeitspaket weder eine Rollenabstands-Einstellung noch Änderungen
  an der Etikettenerkennung implementieren. Auch die bestehenden
  Layout-Abstandsfelder werden nicht wegen dieses Themas umbenannt.

Referenzen für die spätere Prüfung:

- Aktuelle Anbindung:
  [src/printer/niimbotAdapter.js](./src/printer/niimbotAdapter.js).
- [NiimBlue: RequestCommandId](https://libdocs.niim.blue/enums/API.RequestCommandId.html#setreverseprinterfeedormargintop).
- [NiimBlue: PacketGenerator](https://libdocs.niim.blue/classes/API.PacketGenerator.html).


# Prüfbericht: Technische Machbarkeit für `@mmote/niimbluelib` (Analyse-Only)

**Hinweis zum Prüfumfang:** Ich habe keinen direkten Zugriff auf das lokale Repository oder die installierte Version von `@mmote/niimbluelib` in Ihrer Arbeitsumgebung. Die Quellpfade (`src/packets/commands.ts`, `src/packets/packet_generator.ts`, `src/packets/enumerations.ts`) sind durch die öffentliche Dokumentation (`libdocs.niim.blue` / `MultiMote/niimbluelib`) belegt; exakte Hex-Opcodes, Payload-Layouts und Methoden-Signaturen für `SetReversePrinterFeedOrMarginTop` konnten über die Websuche nicht vollständig verifiziert werden und sind unten als **nicht verifiziert** markiert.

---

## 1. Kurzfazit

* **Thema A – Manueller Papiervorschub vorwärts und rückwärts:** **Unklar / nicht gesichert.** Im NIIMBOT-Protokoll sind zwar Befehle für Vorschub-/Randparameter und allgemeine Paketgenerierung (`PacketGenerator.sendCmd` als Fallback) bekannt, ein verlässlicher, geräteübergreifend freigegebener manueller Rückwärtslauf über die Web-API ist aus den vorliegenden Quellen jedoch nicht belegt.
* **Thema B – Etikettenerkennung / Abstand zwischen vorgestanzten Rollenetiketten (Gap):** **Teilweise unterstützt (Medientyp/Task), feingranulare Gap-Kalibrierung unklar.** Layout-X/Y-Offsets verschieben nur das Rasterbild; mechanische Positionierung hängt an Medientyp (`labelType`), RFID-/Rollendaten und der jeweiligen `PrintTask`-Variante.

---

## 2. Gefundene Befehle & Payloads

| Befehl / Konzept                                           | Hex-ID                                            | `PacketGenerator`-Methode                                         | Payload-Format                                                      | Quellenfundstelle                                            |
| :--------------------------------------------------------- | :------------------------------------------------ | :---------------------------------------------------------------- | :------------------------------------------------------------------ | :----------------------------------------------------------- |
| `RequestCommandId` (Enum, u. a. `AntiFake`, `PrinterInfo`) | Nicht verifiziert (im Web-Snippet nicht gelistet) | Generisch über `sendCmd(sendCmd, data?)` (Default-Payload `0x01`) | `Uint8Array \| number[]` (Byte-Länge/Vorzeichen nicht verifiziert)  | `src/packets/commands.ts`, `src/packets/packet_generator.ts` |
| `SetReversePrinterFeedOrMarginTop`                         | Nicht verifiziert                                 | Nicht verifiziert (kein Treffer in Suchergebnissen)               | Nicht verifiziert (Einheit: Schritte/Pixel/mm offen)                | Nicht direkt belegt (lokalen Quellcode prüfen)               |
| `printEmptySpace(pos, repeats)`                            | Nicht verifiziert                                 | `printEmptySpace(pos: number, repeats: number)`                   | Numerische Positions-/Wiederholungswerte (Format nicht verifiziert) | `src/packets/packet_generator.ts`                            |
| `setPageSize6b(...)` / Seiten- & Schnittparameter          | Nicht verifiziert                                 | `setPageSize6b(rows, cols, copiesCount)`                          | Pixel-Dimensionen (`rows`, `cols`) und Kopienzahl                   | `src/packets/packet_generator.ts`                            |
| `PrinterConfig2` / `PrinterInfo`                           | Nicht verifiziert                                 | Über `PacketGenerator` / `NiimbotPacket`                          | Enum-gesteuert (`PrinterConfig2Action`, `PrinterInfoType`)          | `src/packets/enumerations.ts`                                |

### Bewertung der Einsatzgrenzen (Thema A & B)
* **Rückwärtslauf vs. Margin-Parameter:** Aus den abrufbaren Quellen lässt sich nicht sicher ableiten, ob ein Rückwärtsbefehl einen freien manuellen Transport auslöst oder nur einen Start-/Randversatz im Druckablauf steuert.
* **Modell- und Firmware-Abhängigkeit:** NIIMBOT-Drucker unterscheiden sich stark in Protokollversionen und `PrintTask`-Varianten (z. B. B1, B2, D110, B21).
* **Abgrenzung X/Y-Layout vs. Vorschub:** Layout-Offsets im Editor/Renderer wirken auf die Bitmap-Erzeugung; der physische Transport wird durch Firmware- und `PrintTask`-Kommandos gesteuert.
* **Sicherheits- und Sperrbedingungen:**
  1. Sperre aller manuellen Transportbefehle, solange ein `PrintTask` aktiv ist oder ein Paketpuffer übertragen wird.
  2. Nach jedem Rückwärtslauf einen definierten Referenz- oder Kalibriervorschub einplanen, damit der Sensor die Lücke/Markierung wiederfindet.
  3. Deckelstatus und Fehler-/Statusmeldungen vor und nach dem Befehl prüfen.

---

## 3. Offene Geräte-Tests

1. **Quellcode-Abgleich (lokale Version):** Welche exakten Members und Kommentare enthalten `commands.ts` und `packet_generator.ts` in Ihrer installierten `@mmote/niimbluelib`-Version (z. B. `0.50.0`)?
2. **Reaktion auf `SetReversePrinterFeedOrMarginTop`:** Quittiert Ihre Ziel-Firmware (z. B. B1/B2) den Befehl mit einem gültigen Antwortpaket oder mit einem Fehler-/NACK-Status?
3. **Mechanische Auswirkung:** Bewegt der Befehl die Rolle tatsächlich rückwärts, und wie groß ist das Umkehrspiel (Backlash) bei Drittanbieter- oder Stanzetiketten?
4. **Gap-Verhalten bei Fremdrollen:** Erkennen Sensor und `PrintTask` den Abstand zwischen vorgestanzten Etiketten ohne RFID-Tag zuverlässig, oder kommt es zu Versatz über mehrere Etiketten?
5. **Wiederholgenauigkeit nach Rücklauf:** Bleibt die Nullposition nach einem Vor-/Rückwärtszyklus stabil, oder ist ein erneuter Passermarken-Vorschub zwingend?

---

## 4. Empfehlung

* **Kurzfristig (kein Eingriff in den Produktivpfad):** Keine UI-Steuerung für Vor-/Rücklauf und keine Umbenennung bestehender X/Y-Felder einbauen.
* **Nächster Schritt (isoliertes Labortest-Skript):** Zuerst lokal in `node_modules/@mmote/niimbluelib` nach `Reverse`, `Feed`, `Margin`, `Gap` und `LabelType` suchen. Danach **nur** in einer getrennten Testseite/CLI-Session mit einem Zielgerät und Testrolle prüfen, ob die Firmware den Befehl annimmt und reproduzierbar ausführt.
* **Entscheidungskriterium für eine Umsetzung:** Erst wenn Protokoll-Antwort, Schrittweite und Wiederholgenauigkeit am konkreten Drucker-Firmwarestand belegt sind, eine gesperrte Wartungsfunktion vorsehen.