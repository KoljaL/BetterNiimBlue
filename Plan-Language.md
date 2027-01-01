Implementiere die vollständige Deutsch-/Englisch-Zweisprachigkeit für BetterNiimBlue gemäß den folgenden verbindlichen Anforderungen. Halte die Lösung ohne neue Laufzeit- oder Build-Abhängigkeiten (reine ES-Module, kompatibel mit dem statischen Server und Node >= 20 / `node --test`).

### 1. Sprachregeln & Persistenz
- Unterstützte Sprachen: `en` (Standard & Fallback) und `de`.
- Auflösungsreihenfolge:
  1. Gespeicherte Nutzerwahl in den Einstellungen (`language: 'en' | 'de'`).
  2. Ist `language` gleich `null` (oder nicht gesetzt): Browser-Sprache (`navigator.languages` / `navigator.language`) normalisieren. Deutsch (`de` oder `de-*`, case-insensitive) -> `de`; alles andere oder fehlend -> `en`.
- `normalizeSettings()` in `src/state.js` muss `language` (`null | 'en' | 'de'`) bewahren. Eine automatisch erkannte Sprache darf NICHT als feste Nutzerwahl überschrieben werden, damit spätere Browser-Sprachänderungen wirksam bleiben.
- In den Einstellungen einen zugänglichen Sprachschalter ergänzen (Optionen: System/Browser, English, Deutsch).
- Live-Sprachwechsel aktualisiert `<html lang>`, `<title>`, `<meta name="description">`, alle statischen und dynamischen UI-Texte, offene/geschlossene Panels, Dialoge, Statuszeile, Build-Stand, Theme-Toggle-Labels, Tooltips und Hilfe, ohne das Dokument, gespeicherte Vorlagen, Datensätze, Kalibrierung oder eigene Galerie-Vorlagen zu verändern.
- Optional: `storage`-Event für Cross-Tab-Sync der Sprache analog zum Theme.

### 2. Statische Defaults & frühes Rendering
- `index.html`: Statisch auf `lang="en"` sowie englischen `<title>` und `<meta name="description">` umstellen.
- `manifest.webmanifest`: `"lang": "en"` und englische `"description"`.
- `src/ui/theme.js` läuft synchron als klassisches Script in `<head>` (kein ES-Modul): Unterstütze dort die `en`/`de`-Labels für `#theme-toggle` und Warnmeldungen ohne ES-Modul-Import (mit sicherem `en`-Fallback) und stelle eine einfache Aktualisierungsfunktion bereit, die beim Live-Sprachwechsel mitgezogen wird.
- Das Inline-Script für `#commit-stand` in `index.html` darf nicht hart auf Deutsch feststehen; es soll bei der Initialisierung und bei Sprachwechsel lokalisiert werden (`Updated:` / `Stand:`, `Unknown revision` / `Stand unbekannt`).

### 3. I18n-Architektur (Node-kompatibel)
- Lege ein kleines, reines I18n-Modul + getrennte `en`-/`de`-Kataloge unter `src/` an (z. B. `src/i18n/index.js`, `src/i18n/en.js`, `src/i18n/de.js`).
- Kein Zugriff auf `window`, `document`, `navigator` oder `localStorage` zur Importzeit, damit `scripts/sync-help.js` und `node --test` sauber in Node.js laufen.
- Unterstütze `t(key, params, locale?)`, Interpolation, Pluralhelfer, Zahlformatierung (`Intl.NumberFormat` statt hartcodiertem `'de-DE'`), Fallback auf `en`, sowie Listener-Registrierung für Live-Sprachwechsel.

### 4. Vollständiger Lokalisierungsumfang
- Statisches HTML (`index.html`), dynamisches App-Wiring (`src/main.js`) und alle UI-Module:
  `inspector.js`, `printerPanel.js`, `batchPanel.js`, `templateGallery.js`, `editorCanvas.js`, `symbolPicker.js`, `pwa.js`, `toolbar.js`, `tooltips.js`, `help.js`, `theme.js`.
- Zentrale Warnungslabels (`WARNING_LABELS` in `src/render/scene.js`).
- Namen der eingebauten Vorlagen in `src/data/templates.js` (IDs bleiben stabil; Beispiel-Etikettentexte auf den Etiketten sowie `SAMPLE_RECORDS` bleiben unveränderte Beispieldaten).
- Symbolbibliothek in `src/data/symbols.js`: Namen UND Suchbegriffe (`keywords`) zweisprachig, sodass `searchSymbols(query, locale)` in der aktiven Sprache sauber findet (IDs bleiben stabil).
- Auch technische und benutzerrelevante Fehlermeldungen in Modell-/Render-/Import-/Adaptermodulen lokalisieren:
  `src/state.js`, `src/model/schema.js`, `src/model/layout.js`, `src/model/geometry.js`, `src/data/merge.js`, `src/data/csvImport.js`, `src/render/svgImport.js` (inkl. Entfernen von hartcodiertem `toLocaleString('de-DE')`), `src/render/code128.js`, `src/render/barcodeLayout.js`, `src/printer/niimbotAdapter.js` (Fehlermeldungen & lesbare Diagnosetexte; rohe Geräte-IDs und Browser-Fehlercodes unverändert belassen).
- Interne IDs, `data-action`/`data-view`/`data-panel`, JSON-Schemafelder und CSV-/Systemplatzhalter (`{{_nr}}`, `{{_datum}}` usw.) bleiben sprachneutral und unverändert.

### 5. Tooltips entkoppeln
- Baue `src/ui/tooltips.js` so um, dass Tooltips über stabile Schlüssel (`data-tooltip-key`, `data-action`, `data-add`, `data-view`, `data-panel`, `name` etc.) aufgelöst werden — NICHT über deutsche Buttontexte, Label-Präfixe oder deutsche Regex-Prüfungen (`Datensätze übernehmen`, `Auf ... dpi umstellen`, `Abbrechen`, `Vorlagen-Galerie …`, `Neu:`).
- Ergänze eine `refresh()`-Methode bzw. Subscription auf Sprachwechsel, damit bereits annotierte Elemente (bei denen `title` bereits entfernt wurde) beim Umschalten sofort aktualisiert werden (inkl. eines ggf. offenen Tooltips).

### 6. Hilfe & semantische Aktionsverweise
- Pflege `src/data/helpContent.js` als zweisprachige Quelle (EN & DE).
- Farbige Begriffe (`.help-action`) verwenden stabile Aktions-IDs, die auf denselben Übersetzungsschlüssel verweisen wie das zugehörige UI-Control (mit stabilen Bindungen an `data-action`, `data-view`, `data-panel` oder explizite Control-IDs).
- Prüfe und bereinige veraltete/nicht existierende Hilfe-Aktionen (insbesondere „Vorlage auswählen“ in `helpContent.js`).
- `helpMarkdown(locale)` und `scripts/sync-help.js` so erweitern, dass `npm run docs:sync` und `npm run docs:check` deterministisch sowohl `README.md` (Englisch) als auch `README.de.md` (Deutsch) synchronisieren und prüfen.

### 7. Dokumentation
- Englisch als Hauptdateien: `README.md` und `JSON-Import.md` vollständig auf Englisch übersetzen bzw. bereitstellen (inkl. englischer generierter Hilfe).
- Deutsche Gegenstücke: `README.de.md` und `JSON-Import.de.md` behalten/anlegen (inkl. deutscher generierter Hilfe).
- Zwischen den jeweiligen Sprachfassungen oben gut sichtbar verlinken.
- Technische Bezeichner, Schemafelder, Beispiel-JSON/CSV-Werte und Befehle unverändert korrekt halten.

### 8. Tests & Abnahme
- Neue Tests ergänzen für:
  - Sprachauflösung (`de`, `de-DE`, `de-AT`, `en`, `fr`, fehlend, gespeicherte Überschreibung, `null` = Browser folgen, Fallback auf `en`).
  - Vollständige Schlüsselparität zwischen `en`- und `de`-Katalogen.
  - Hilfe: Jede Aktions-ID hat in `en` und `de` ein Label und referenziert eine existierende UI-Aktion/Funktion; `.help-action` bleibt erhalten; `helpMarkdown()` funktioniert für beide Sprachen in Node.
  - Tooltips: Auflösung über stabile Schlüssel in `en` und `de` sowie Live-Aktualisierung ohne Textabhängigkeit.
  - Vorlagennamen, Symbolsuche und Fehlermeldungen in beiden Sprachen.
- Bestehende Tests (`tests/help.test.js`, `tests/pwa.test.js`, `tests/theme.test.js`, `tests/render.test.js`, `tests/state.test.js` etc.) auf deterministische Locale-Vorgaben bzw. beide Sprachen anpassen.
- Verifikation: `npm run docs:sync`, `npm run docs:check`, `npm test` und `npm run build` müssen grün durchlaufen.
- Danach manuelle Browserprüfung (Erststart mit `de-DE`, `en-US` und unbekannter Sprache, Live-Sprachwechsel inkl. Dialogen/Tooltips/Hilfe/Galerie/Serie/Drucker, Reload, mobile Ansicht, Screenreader-Labels).

### 9. Doku für zukünftige LLM Agenten
 - Schreibe eine Datei welche zukünftigen Agenten zeigt wie die zweisprachigkeit umgesetzt werden muss, speichere dies als md file im root.





