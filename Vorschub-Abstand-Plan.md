
## Jetzt noch nicht implementieren

Die folgenden beiden Themen gehören nicht zur Umsetzung der obigen UI-Fixes.
Hier ist mit Etikettenabstand ausdrücklich der Abstand **zwischen vorgestanzten
Etiketten auf der Rolle** gemeint, nicht der Zwischenraum mehrerer Drucklayouts
auf einer gemeinsamen Trägerfläche.

### A. Druckervorschub vorwärts und rückwärts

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
