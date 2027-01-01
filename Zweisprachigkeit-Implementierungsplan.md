# Implementierungsplan: Deutsch/Englisch

## Ziel

Die App erhält eine vollständige deutsche und englische Oberfläche. Englisch ist die Standardsprache; beim ersten Start wird nur dann Deutsch gewählt, wenn der Browser Deutsch meldet. Hilfe, zugängliche Texte, Tooltips und Meldungen sollen ebenso lokalisiert sein wie sichtbare UI-Texte. Die README und das JSON-Import-Dokument werden nach Abschluss ihrer laufenden Überarbeitung ebenfalls auf Englisch bereitgestellt.

## Sprachwahl

- Unterstützte Sprachcodes: `en` und `de`.
- Auf einem Browser ohne gespeicherte Nutzerwahl gilt:
  - Browser-Sprachpräferenz beginnt mit `de` (z. B. `de`, `de-DE`): Deutsch.
  - Jede andere oder fehlende Präferenz: Englisch.
- Ein manueller Sprachschalter in den Einstellungen überschreibt die Browsererkennung. Die Auswahl wird lokal gespeichert und bei späteren Starts bevorzugt.
- Bei der Auswahl werden `<html lang>`, UI-Texte und dynamisch erzeugte Inhalte aktualisiert.
- Browser-Sprachwerte werden normalisiert; es gibt keine automatische Auswahl weiterer Sprachen.

## Vorgeschlagene Struktur

- Ein kleines gemeinsames I18n-Modul für aktive Sprache, Übersetzungslookup, Interpolation und Fallback.
- Sprachkataloge für Englisch und Deutsch, gruppiert nach UI, Hilfe, Tooltips und Meldungen. Schlüssel sind stabil und unabhängig vom sichtbaren Text.
- Die Spracheinstellung wird in den bestehenden Einstellungs-/Persistenzpfad integriert, ohne gespeicherte Vorlagen oder Datensätze zu verändern.
- Keine neue Build- oder Laufzeitabhängigkeit; die Lösung bleibt mit den vorhandenen ES-Modulen und dem statischen Server kompatibel.

## Umsetzungsschritte

1. **Bestandsaufnahme und Schlüsselmodell**
   - Sichtbare und dynamische Texte, `aria-label`/`title`, Fehlermeldungen, Status- und Toast-Texte sowie generierte UI inventarisieren.
   - Schlüsselkonvention, Browsererkennung, manuelle Überschreibung und Aktualisierung bereits gerenderter UI festlegen.
   - Bestehende Änderungen an README, Hilfe und UI als Arbeitsgrundlage erhalten und integrieren; nichts davon zurücksetzen.

2. **I18n-Grundlage und Spracheinstellung**
   - I18n-Modul und vollständige `en`-/`de`-Kataloge anlegen.
   - Initialsprache aus gespeicherter Wahl oder Browserpräferenz auflösen (Deutsch nur bei Browser-Deutsch, sonst Englisch).
   - Spracheinstellung in `state.js` persistieren und in den Einstellungen einen zugänglichen Sprachschalter ergänzen.
   - Sprachwechsel muss laufende UI einschließlich Dialogen, Menüeinträgen, Tooltips und Statusmeldungen aktualisieren; er verändert keine Dokumentdaten.

3. **Oberfläche lokalisieren**
   - Statische Texte in `index.html` sowie dynamische Texte in `src/main.js` und den UI-Modulen auf Übersetzungsschlüssel umstellen.
   - Priorität auf `src/ui/inspector.js`, `printerPanel.js`, `batchPanel.js`, `templateGallery.js`, `editorCanvas.js`, `symbolPicker.js`, `pwa.js`, `toolbar.js` und `tooltips.js`.
   - Nummern, Maße, Tastenkürzel, Pluralformen und variablen Fehlermeldungen sprachgerecht formatieren.
   - Interne IDs, Aktionsnamen, Vorlagen-IDs, JSON-Feldnamen und CSV-Platzhalter bleiben sprachneutral und unverändert.

4. **Hilfe und farbige Funktionsverweise**
   - `src/data/helpContent.js` als zweisprachige Quelle für die App-Hilfe pflegen; `src/ui/help.js` rendert die Abschnitte in der aktiven Sprache.
   - Farbige Schlüsselwörter bleiben semantische Aktionsverweise statt frei eingetippter Text. Jeder Verweis erhält eine stabile Aktions-ID und wird aus demselben Übersetzungsschlüssel wie die zugehörige Schaltfläche/Funktion beschriftet.
   - Die Aktions-IDs werden an stabile UI-Aktionen/Controls gebunden (`data-action`, `data-view`, `data-panel` bzw. definierte IDs für dynamische Controls), nicht an deutsche oder englische Buttontexte.
   - `helpMarkdown()` und `scripts/sync-help.js` so erweitern, dass beide Sprachfassungen deterministisch erzeugt und geprüft werden können.
   - CSS-Klasse und visuelle Hervorhebung `.help-action` für beide Sprachen beibehalten.

5. **Dokumentation übersetzen**
   - README und `JSON-Import.md` erst nach Abschluss ihrer laufenden Überarbeitung übersetzen, damit Änderungen nicht doppelt vorgenommen werden.
   - Empfohlene Ablage: bestehende deutsche Dateien behalten und englische Gegenstücke `README.en.md` und `JSON-Import.en.md` hinzufügen; zwischen den Fassungen verlinken.
   - Generierte Hilfe in README muss aus derselben zweisprachigen Hilfsquelle stammen und darf nicht manuell vom Generator abweichen.
   - Fachbegriffe, Schemafelder, Beispielwerte und importierbare JSON-/CSV-Inhalte nicht unabsichtlich übersetzen oder ändern.

6. **Tests und Abnahme**
   - Tests für Browser-Sprachauflösung (Deutsch-Varianten, Englisch/andere/fehlende Sprache), gespeicherte Überschreibung, Fallbacks und Sprachwechsel ergänzen.
   - Tests sicherstellen lassen, dass jede in Hilfe verwendete Aktions-ID in beiden Sprachen ein Label hat und auf eine registrierte Funktion bzw. UI-Aktion verweist.
   - Testen, dass alle markierten Schlüsselwörter in der Hilfe weiterhin `.help-action` verwenden und ihre Beschriftung mit der passenden Funktion/Schaltfläche übereinstimmt.
   - Vorhandene Help-Markdown-Synchronisierung für beide Sprachen prüfen; bestehende Tests, `npm test` und `npm run build` ausführen.
   - Manuelle Browserprüfung: Erststart mit `de-DE`, mit `en-US` und mit unbekannter Sprache; manuelles Umschalten, Neuladen, Galerie, Serie, Drucker, mobile Ansicht, Screenreader-Labels und Hilfe prüfen.

## Betroffene Bereiche

- `index.html`, `src/main.js`, `src/state.js`
- Neue I18n-Laufzeit und Sprachkataloge unter `src/`
- UI-Texte in `src/ui/` (insbesondere Inspector, Drucker, Serie, Galerie, Tooltips und dynamische Toolbar)
- `src/data/helpContent.js`, `src/ui/help.js`, `scripts/sync-help.js`
- `README.md`, `JSON-Import.md` sowie vorgeschlagene englische Gegenstücke
- `manifest.webmanifest` für sprachneutrale Metadaten bzw. passende Sprachdeklaration; die dynamische UI-Sprache bleibt maßgeblich
- Zugehörige Tests unter `tests/`

`src/data/templates.js` betrifft nur die angezeigten Namen der eingebauten Vorlagen, falls diese übersetzt werden sollen. Ihre IDs bleiben stabil. Die tatsächlichen Texte auf Beispiel-Etiketten sind Vorlageninhalt und werden nicht automatisch lokalisiert. Dateinamen unter `beispiel-layouts/` müssen nicht geändert werden; sie sind keine Sprachschalter und werden nicht als Galerieübersetzungen verwendet.

## Abgrenzung und Risiken

- Keine Änderung an JSON-Schema, Druckdaten, gespeicherten Vorlagen oder Datensatz-Platzhaltern.
- Vollständigkeit umfasst auch Fehler- und Diagnosemeldungen, ARIA-Attribute und Tooltips; nur sichtbare HTML-Texte zu übersetzen wäre unvollständig.
- Die größte Fehlerquelle bei der Hilfe ist eine Abweichung zwischen farbigem Begriff und tatsächlicher Funktion. Stabile Aktions-IDs und gemeinsame Übersetzungsschlüssel verhindern Abhängigkeit von Buttontexten und werden durch Tests abgesichert.
- README und JSON-Import-Anleitung können erst nach ihren laufenden redaktionellen Änderungen final übersetzt werden.
