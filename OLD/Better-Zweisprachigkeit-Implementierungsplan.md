# Zweisprachigkeit Deutsch / Englisch (Überarbeiteter Plan & Start-Prompt)

Vollständige Lokalisierung von BetterNiimBlue auf Englisch (Standard) und Deutsch inklusive Oberfläche, Tooltips, Hilfe, eingebauter Vorlagen-/Symbolnamen, Suchbegriffe, technischer Fehlermeldungen, Tests sowie zweisprachiger Dokumentation (`README.md`/`JSON-Import.md` auf Englisch, `*.de.md` auf Deutsch). Der ursprüngliche Entwurf wies mehrere konkrete Architektur- und Testlücken auf, die hier behoben und in einen sofort startbaren Umsetzungs-Prompt überführt werden.

## User Review & Critical Decisions

> [!IMPORTANT] Alle vier offenen Grundsatzentscheidungen sind bestätigt. Der Plan ist auf **reine Planung und Übergabe eines Start-Prompts** ausgelegt — im Repository wurden noch keine Quellcodedateien verändert.

- **Bestätigtes Ergebnis**: Nur überarbeiteter Plan und kopierbarer Start-Prompt; keine direkte Code-Umsetzung in diesem Durchlauf.
- **Bestätigte Dokumentationsstruktur**: Englisch ist die Hauptdatei (`README.md`, `JSON-Import.md`); Deutsch wird als Gegenstück (`README.de.md`, `JSON-Import.de.md`) geführt und gegenseitig verlinkt.
- **Bestätigter Lokalisierungsumfang**: Zusätzlich zur UI werden Namen der eingebauten Vorlagen, Symbolnamen inkl. Suchbegriffe sowie technische Fehlermeldungen aus Modell-, Render-, Import- und Druckerlogik zweisprachig. Beispiel-Etikettentexte auf den Vorlagen und `SAMPLE_RECORDS` bleiben unveränderte Beispieldaten.
- **Bestätigte statische Defaults**: Das HTML-Einstiegsdokument und das Web-App-Manifest wechseln statisch auf Englisch (`en`), damit Standardnutzer ohne gespeicherte Präferenz keinen kurzen deutschen Erstrender sehen.

### Gefundene Schwachstellen im bisherigen Entwurf

> [!WARNING] Die Umsetzung des ursprünglichen Plans ohne diese Korrekturen würde laufende Tooltips zerstören, `npm test` sofort brechen und einen initialen Sprach-Mischzustand verursachen.

1. **Textgekoppelte Tooltips**: Die aktuelle Tooltip-Logik indiziert Erklärungen über sichtbare deutsche Button-Texte, Label-Präfixe, Menütexte und deutsche Regex-Muster. Außerdem entfernt sie das `title`-Attribut nach der ersten Annotation und beobachtet nur noch `title`-Änderungen — beim Live-Sprachwechsel blieben bestehende Tooltips daher veraltet oder fielen auf Warnungen zurück.
2. **Nicht-modulares Head-Skript & Inline-Skript**: Der Theme-Umschalter läuft synchron im Dokumentkopf als klassisches Skript (kein ES-Modul) und kann kein ES-Modul-I18n direkt importieren. Dasselbe gilt für die Inline-Anzeige des Build-/Commit-Stands. Ohne klare Brücke erscheinen gemischte Sprachen beim Laden und Umschalten.
3. **Unvollständige Bereichsabdeckung**: Der bisherige Plan ließ zentrale deutschsprachige Bereiche außen vor — insbesondere den Theme-Umschalter, die zentralen Warnungslabels der Szenenerzeugung, die Symbolbibliothek samt Suchbegriffen, Modell-/Schema-/Layout-/Geometrie-Fehlermeldungen, SVG-Import-Fehler inkl. hartcodiertem `de-DE`-Zahlenformat, Barcode-/QR-Fehler, CSV-/JSON-Importfehler sowie Fehler und Diagnosestrings des Druckeradapters.
4. **Verwaiste Hilfe-Aktion & `docs:check`-Lücke**: Die Hilfedaten enthalten mindestens einen veralteten Aktionsverweis („Vorlage auswählen“), der im UI nicht existiert. Gleichzeitig prüft die Build- und Testpipeline die generierte Hilfe bislang nur für eine einzelne Datei (`README.md`).
5. **Unklare Sprach-Persistenz (`null` vs. aufgelöste Sprache)**: Wird die automatisch erkannte Browser-Sprache sofort fest gespeichert, überschreibt sie spätere Änderungen der Browsersprache. Ein sauberer Wert `null` (Browser folgen) gegenüber explizitem `'en'` / `'de'` verhindert das — analog zur bestehenden Theme-Speicherung.
6. **Bestehende Tests mit festen deutschen Erwartungen**: Vorhandene Tests prüfen deutsche Texte für Theme-Labels, PWA-Hinweise, Hilfe-Fehler, Tooltips und Code-128-Fehler. Ohne deterministische Locale-Übergabe in den Tests schlägt `npm test` sofort fehl.
7. **Node-Kompatibilität**: Der Hilfe-Synchronisationslauf und die Test-Suite laufen unter Node.js ohne Browser-Globals. Die I18n-Schicht muss beim Import frei von `window`/`document`/`navigator`-Zugriffen sein.

## 1. Overview & Core Concept

- **What It Does**: Nutzer können BetterNiimBlue vollständig auf Englisch oder Deutsch bedienen, jederzeit ohne Neuladen umschalten und erhalten konsistente Texte in Menüs, Seitenleisten, Dialogen, Statusmeldungen, Tooltips, Hilfetexten, Fehlermeldungen, Symbol-Suche und Dokumentation.
- **Target Audience / Persona**: Internationale und deutschsprachige Anwender von NIIMBOT-Etikettendruckern im Browser (Chrome/Edge, Desktop und Mobilansicht) sowie Mitwirkende am Repository.
- **Key Value**: Echte Mehrsprachigkeit ohne neue Build-Tools oder Laufzeitabhängigkeiten — vollständig kompatibel mit reinen ES-Modulen, statischem Hosting und `node --test`.

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. *Erststart ohne gespeicherte Sprachwahl*: Beginnt die Browserpräferenz mit `de`, startet die App auf Deutsch; in allen anderen Fällen (inkl. fehlender Angabe) startet sie auf Englisch. `<html lang>`, Dokumenttitel, Beschreibung, Navigation, Tooltips und Hilfe stimmen ab dem ersten gerenderten Zustand überein.
  2. *Manuelles Umschalten in den Einstellungen*: Ein zugänglicher Sprachschalter in den Einstellungen bietet „System / Browser“, „English“ und „Deutsch“ (oder äquivalente klare Auswahl). Die Wahl wirkt sofort auf alle sichtbaren Bereiche einschließlich offener Panels, dynamisch gerenderter Seitenleisten, Dialoge, Tooltips, Statuszeile, Druckerstatus, Build-Stand-Hinweis und Hilfe.
  3. *Neuladen & Tab-Wechsel*: Die gewählte Sprache bleibt lokal gespeichert; gespeicherte Etikettenvorlagen, Datensätze, Kalibrierung und eigene Galerie-Vorlagen bleiben unangetastet.
  4. *Symbolsuche & Vorlagen-Galerie*: Auf Englisch findet die Suche englische Begriffe (z. B. „warning“, „arrow“) und eingebaute Vorlagen zeigen englische Anzeigenamen; auf Deutsch entsprechend deutsche Namen und Begriffe.
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Keine Änderung am bestehenden Designsystem — das vorhandene Farb- und Layoutkonzept in Hell- und Dunkelmodus bleibt unverändert.
  - *Color Palette & Mood*: Bestehende Design-Tokens bleiben vollständig erhalten; die Hervorhebung farbiger Funktionsbegriffe (`.help-action`) bleibt identisch für beide Sprachen.
  - *Typography & Hierarchy*: Längere deutsche und kürzere englische Begriffe müssen in Kopfleiste, Toolbar, Reitern, mobiler Schnellnavigation und Seitenleisten ohne abgeschnittene Buttons oder horizontales Überlaufen umbrechen oder sauber passen.
  - *Component Styling & Layout*: Der Sprachschalter fügt sich als normales Auswahlfeld im Einstellungsbereich neben der Darstellungseinstellung ein.
- **Interactive Feedback & Motion**: Kein zusätzlicher Modal- oder Banner-Lärm beim Sprachwechsel. Sichtbare Tooltips werden bei Sprachwechsel sofort neu aufgelöst oder aktualisiert; Fehler- und Bestätigungs-Toasts erscheinen immer in der aktuell aktiven Sprache.

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Persistenz als `null | 'en' | 'de'`**
  - *Chosen Approach*: Im Einstellungs-Store wird `language` als `null` (automatisch nach Browser), `'en'` oder `'de'` gespeichert und über die bestehende Einstellungsnormalisierung abgesichert.
  - *Why*: Verhindert, dass eine automatische Ersterkennung spätere Browser-Sprachwechsel dauerhaft blockiert, und spiegelt das bereits bewährte Muster der Theme-Einstellung wider.
  - *Alternatives Considered*: Aufgelösten Sprachcode direkt speichern — abgelehnt, da danach nicht mehr zwischen Nutzerwahl und Browser-Default unterscheidbar wäre.
- **Decision 2: Stabile Schlüssel für Tooltips statt Textabgleich**
  - *Chosen Approach*: Tooltips werden über stabile Kennungen (z. B. `data-tooltip-key`, bestehende `data-action`/`data-add`/`data-view`/`data-panel`/`name`-Attribute) aufgelöst; die Tooltip-Instanz bietet eine explizite Neu-Annotation bei Sprachwechsel.
  - *Why*: Entfernt die bisherige Sollbruchstelle durch deutsche Button-Texte und Regex-Vergleiche endgültig.
  - *Alternatives Considered*: Parallele Texttabellen für Deutsch und Englisch — abgelehnt, da jede Formulierungsänderung sofort Tooltips brechen würde.
- **Decision 3: Brücke für das synchrone Head-Skript und Build-Stand**
  - *Chosen Approach*: Das klassische Theme-Skript erhält minimale lokale Label-Zuordnung oder liest die aufgelöste Sprache ohne ES-Modul-Import (mit sicherem englischem Default) und wird nach Initialisierung des ES-Modul-I18n bei jedem Sprachwechsel synchron aktualisiert. Der Commit-Stand nutzt stabile Formate und lokalisierte Beschriftung („Updated:“ / „Stand:“ bzw. „Unknown revision“ / „Stand unbekannt“).
  - *Why*: Verhindert gemischte Sprachen beim frühen Rendern und erhält die sofortige Theme-Anwendung ohne Flackern.
  - *Alternatives Considered*: Theme-Skript zu einem ES-Modul umbauen — abgelehnt, da ES-Module verzögert laufen und einen kurzen Farbwechsel (FOUC) verursachen würden.
- **Decision 4: Zweistufige Fehlerlokalisierung ohne Domänenkopplung**
  - *Chosen Approach*: Domänen-, Import- und Adaptermodule liefern lokalisierbare Meldungen über reine, Node-fähige Übersetzungsfunktion (mit expliziter oder aktuell aktiver Sprache) bzw. stabile Fehlercodes/Parameter, sodass Zahlen und Formatierungen sprachabhängig (`en` / `de`) statt fest mit `de-DE` ausgegeben werden.
  - *Why*: Erfüllt die Vorgabe, auch technische Fehlermeldungen zu übersetzen, ohne `node --test` oder die Wiederverwendbarkeit der Kernlogik zu beeinträchtigen.
  - *Alternatives Considered*: Nur UI-Wrapper übersetzen und innere Fehler auf Deutsch lassen — widerspricht der bestätigten Anforderung.
- **Decision 5: Englische Hauptdokumentation mit deutschen `.de.md`-Gegenstücken**
  - *Chosen Approach*: `README.md` und `JSON-Import.md` werden auf Englisch geführt, `README.de.md` und `JSON-Import.de.md` auf Deutsch mit gegenseitigen Links am Dateianfang. Der Hilfe-Generator aktualisiert und prüft beide README-Dateien deterministisch aus derselben zweisprachigen Hilfsquelle.
  - *Why*: Passt konsistent zum Standard `en` der App und verhindert auseinanderlaufende Hilfetexte.
  - *Alternatives Considered*: Nur ein globales `README.md` auf Deutsch behalten — vom Nutzer explizit zugunsten englischer Hauptdateien überstimmt.
- **Decision 6: Stabile Fachbegriffe & Vorlageninhalte**
  - *Chosen Approach*: Interne Vorlagen-IDs, JSON-Feldnamen, Aktions-IDs, CSV-Systemplatzhalter (`{{_nr}}`, `{{_datum}}` usw.), Beispiel-Etikettentexte und `SAMPLE_RECORDS` bleiben unverändert.
  - *Why*: Schützt bestehende gespeicherte Vorlagen, Import-Kompatibilität und gedruckte Etiketten.

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    Statische Defaults & Head-Schicht                    │
│  Dokumentkopf (lang="en", EN-Titel/Meta) · Manifest (lang="en")       │
│  Synchrones Theme-Skript (EN/DE Minimal-Labels, kein Modul-Import)      │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ synchronisiert bei Sprachwechsel
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│              Zentrale I18n-Schicht (rein, Node-kompatibel)              │
│  Sprachauflösung (saved: null|'en'|'de' + navigator.languages fallback) │
│  Kataloge: EN (Quelle/Fallback) & DE (UI, Tooltips, Hilfe, Warnungen,   │
│  Vorlagennamen, Symbole + Suchbegriffe, Fehlertexte, Diagnose-Labels)   │
│  Formatierung (Zahlen/Plural) · Listener für Live-Aktualisierung        │
└───────────┬──────────────────────────┬─────────────────────────┬────────┘
            │                          │                         │
            ▼                          ▼                         ▼
┌───────────────────────┐  ┌───────────────────────┐  ┌────────────────────┐
│  App-State & Domäne   │  │   UI- & Hilfe-Schicht │  │   CLI & Test-Suite │
│  Settings: language   │  │  Statisches DOM-Sync  │  │  Hilfe-Generator   │
│  (null | 'en' | 'de') │  │  Panels, Dialoge,     │  │  (EN + DE README)  │
│  Modell/Import/Print- │  │  Canvas, Statusleiste │  │  Unit- & Paritäts- │
│  Fehler & Warnungen   │  │  Tooltips (Key-basiert│  │  tests (EN + DE)   │
│  Vorlagen/Symbole     │  │  + refresh())         │  │                    │
└───────────────────────┘  └───────────────────────┘  └────────────────────┘
```

- **Data Model & State**:
  - Einstellungserweiterung im zentralen Store: `language` (`null` für Browser-Automatik, `'en'` oder `'de'` für manuelle Überschreibung). Keine Migration oder Veränderung an Vorlagen-, Galerie-, Datensatz- oder Kalibrierungsdaten nötig.
  - Zweisprachige Datenstrukturen für:
    - UI-Schlüssel (inkl. ARIA-Labels, Platzhalter, Titel, Statusmeldungen, Dialoge, Pluralformen).
    - Tooltip-Schlüssel (entkoppelt von sichtbaren Texten).
    - Hilfe-Abschnitte mit stabilen Aktions-IDs, die auf dieselben UI-Übersetzungsschlüssel verweisen wie die zugehörigen Bedienelemente.
    - Anzeigenamen der eingebauten Vorlagen (stabile IDs unverändert; Label-Inhalte unverändert).
    - Symbol-Anzeigenamen und Suchbegriffe pro Sprache (Suche wertet die aktive Sprache und optional IDs aus).
    - Fehler- und Warnungsmeldungen aus Validierung, Layout, Geometrie, CSV/JSON-Merge, SVG-Import, Barcode/QR-Encoding und Druckeradapter.
- **Interactive Component & State Mapping**:
  - *Einstellungen / Sprachschalter*: Änderung ruft `setSettings({ language })` auf → löst zentrale Locale-Aktualisierung aus → aktualisiert `<html lang>`, `<title>`, `<meta name="description">`, Theme-Button-Labels, Build-Stand-Hinweis, statische DOM-Texte, alle dynamischen Panels (Inspector, Drucker, Serie, Galerie, Symbolauswahl, Toolbar, Editor-Warnungen, Statuszeile), Hilfe-Dialog und führt `tooltips.refresh()` aus.
  - *Hilfe-Dialog*: Rendert Überschriften, Navigation, Absätze, Listen und `.help-action`-Verweise über stabile Aktions-IDs; verwaiste Aktionsverweise (wie das nicht mehr existierende „Vorlage auswählen“) werden bereinigt und gegen registrierte UI-Aktionen getestet.
  - *Bluetooth-Diagnose*: Menschlich lesbare Labels/Statuswerte werden lokalisiert; technische Protokollwerte, Geräte-IDs und rohe Browser-Fehlernamen bleiben unverändert lesbar.
  - *Speicher-/Dateifehler & Toasts*: Aktive Fehlertexte werden über die I18n-Funktion erzeugt; laufende Fehlermeldungen zeigen auch bei Validation-/Importfehlern die gewählte Sprache.
  - *Tab-Synchronisierung (optional/leichtgewichtig)*: Über `storage`-Events kann eine Sprachänderung aus einem anderen Tab übernommen werden, konsistent zum Theme-Verhalten.
- **Key Sequences & Integrations**:
  - `docs:sync` erzeugt die generierten Hilfe-Abschnitte deterministisch in beiden Dokumenten (`README.md` auf Englisch, `README.de.md` auf Deutsch); `docs:check` (und damit `npm run build` sowie `npm test`) schlägt fehl, sobald eine der beiden Dateien veraltet ist.
  - Tests prüfen: Browser-Sprachauflösung (`de`, `de-DE`, `de-AT`, `en`, `fr`, fehlend/leer), Vorrang gespeicherter Wahl, `null` = Browser folgen, Fallback auf Englisch, Schlüsselparität zwischen `en` und `de`, Übereinstimmung jeder Hilfe-Aktions-ID mit einem echten UI-Control/Übersetzungsschlüssel, `.help-action`-Rendering, Tooltip-Zuordnung in beiden Sprachen ohne Textabhängigkeit, Symbolsuche in beiden Sprachen, Fehlermeldungen in beiden Sprachen, sowie Anpassung bestehender Theme-, PWA-, Render- und Hilfe-Tests auf deterministische Locales.

## 5. Kopierbarer Start-Prompt für die Umsetzung

Verwende diesen Prompt direkt, um die Implementierung in einem neuen Umsetzungsschritt zu starten:

```text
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
```
