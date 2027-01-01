# BetterNiimBlue – Überlegungen zur UI-Umstrukturierung (Header, Sidebar, Tabs & Design-Werkzeuge)

Dieses Dokument ergänzt den technischen Audit in `UX-Audit.md` und beleuchtet die **Informationsarchitektur** der Webapp aus Nutzersicht: Welche Bedienelemente gehören wohin, wie sollte die Tab-Struktur aussehen, was wird in welchem Arbeitsschritt wirklich gebraucht und welche Design-Werkzeuge fehlen für effizientes Gestalten von Thermodruck-Etiketten?

---

## 1. Ist die aktuelle Aufteilung der Tabs sinnvoll?

Die App hat aktuell **zwei getrennte Tab-Leisten**:

- **Arbeitsbereich (links):** `Entwurf` | `Drucksimulation` | `Serie & Kontaktbogen`
- **Sidebar (rechts):** `Etiketten` | `Drucker` | `Einstellungen`

### Bewertung der Arbeitsbereich-Tabs

| Tab | Urteil | Begründung |
| --- | --- | --- |
| `Entwurf` | ✅ sinnvoll | Kernansicht zum Gestalten auf dem Vektor-Canvas. |
| `Drucksimulation` | ⚠️ teilweise sinnvoll | Wichtig zur Kontrolle (1-Bit-Schwelle, Randbereich, Druckkopfbeschnitt). Aber als eigener Tab zwingt er zum ständigen Hin- und Herschalten beim Feintuning von `Schwelle`, Schriftgröße oder Barcodes. Auf breiten Monitoren wäre eine optionale **Split-Ansicht** oder ein schneller Umschalter direkt am Canvas deutlich angenehmer. |
| `Serie & Kontaktbogen` | ✅ sinnvoll (als eigener Modus) | Datenimport, Spalten-Zuordnung, Kartenübersicht und PNG-Export brauchen viel Breite und sind eine eigene Arbeitsphase. Allerdings hat diese Phase **völlig andere Werkzeuge** als der Entwurf – die Header-Werkzeugleiste passt sich bisher nicht daran an. |

### Bewertung der Sidebar-Tabs

| Tab | Urteil | Begründung |
| --- | --- | --- |
| `Etiketten` | ⚠️ irreführend benannt & überladen mit zwei Bedeutungen | Zeigt *ohne Auswahl* Etikett- & Druckparameter (`Breite`, `Höhe`, `Ränder`, `dpi`, `Dichte`, `Schwelle`), *mit Auswahl* aber Eigenschaften eines Elements (`Text`, `QR`, `Rechteck`, …). Der Begriff „Etiketten“ passt also nur im Leerzustand – ein Name wie **`Eigenschaften`** oder **`Inspektor`** wäre ehrlicher. |
| `Drucker` | ❌ stark überladen | Enthält **7 völlig unterschiedliche Themenbereiche** in einer langen Scroll-Spalte: (1) Verbindung & Auto-Connect, (2) Bluetooth-Diagnose, (3) Hardware-Overrides (sogar unter einer *zweiten* Überschrift `Einstellungen`!), (4) Mehrfachetiketten-/Träger-Anordnung inkl. Vorschau, (5) Druck-Aktionen & Kopien, (6) Job-Protokoll-Tabelle, (7) Kalibrierung inkl. Testbild. Der wichtigste Button (**`Aktuelles Etikett drucken`**) ist dadurch mitten in der Liste vergraben. |
| `Einstellungen` | ❌ unterbelegt & inkonsistent | Enthält aktuell nur **2 Optionen** (Tooltips ein/aus + Verzögerung). Gleichzeitig liegen andere App-/Geräteeinstellungen verstreut im `Drucker`-Tab (`Druckaufgabe`, `Druckrichtung`, `Druckkopfbreite`), im `Etiketten`-Tab (`Dichte`, `Schwelle`, `dpi`) und im Header (Dark/Light-Theme). |

### Empfohlene neue Tab-Aufteilung

**Arbeitsbereich (links) – beibehalten, aber kontextabhängiger machen:**
- `Entwurf` | `Drucksimulation` (mit optionalem *Nebeneinander*-Toggle ab ≥ 1440 px) | `Serie` (statt langem `Serie & Kontaktbogen` für mobile Tab-Leisten)

**Sidebar (rechts) – klar nach Aufgabe trennen:**
1. **`Inspektor`** *(Standard beim Entwurf)*:
   - Oben kontextabhängig: **Element-Eigenschaften** (bei Auswahl) *oder* **Etikett & Format** (ohne Auswahl, inkl. Größe, Preset-Schnellwahl, Eckenradius, Ränder, `dpi`, Mehrfach-Träger-Layout).
   - Unten klappbar: **Ebenen-Liste** (alle Elemente mit Typ-Icon, Namen, Sperr-/Gruppenstatus).
2. **`Drucken`** *(statt reinem „Drucker“)*:
   - **Oben angepinnt (sticky):** Verbindungsstatus (kompakt + Verbinden/Trennen), Kopienzahl, **`Aktuelles Etikett drucken`**, `Serie drucken`.
   - Darunter `Dichte` & `Schwelle` (mit Slidern, weil man sie beim Drucken feinjustiert) sowie klappbare Bereiche (`<details>`) für **Job-Protokoll**, **Kalibrierung** und **Verbindungs-Diagnose**.
3. **`Einstellungen`** *(gebündelt)*:
   - Darstellung (System / Hell / Dunkel – optional zusätzlich als Icon im Header),
   - Tooltips (an/aus, Verzögerung),
   - Drucker-Overrides (`Druckaufgabe`, `Druckrichtung`, `Druckkopfbreite`),
   - Standard-Etikettenformat & Standard-Auflösung für neue Vorlagen.

> **Alternative für Power-User (bei 4 Sidebar-Tabs):** `Element` | `Etikett` | `Drucken` | `Einstellungen`. Das trennt *Element-Bearbeitung* sauber von *Seitenformat & Trägerlayout*, ohne dass man erst alles abwählen muss, um an die Etikettengröße oder Ränder zu kommen! (Bisher muss man aktiv auf eine freie Fläche klicken, um überhaupt an `Breite`/`Höhe`/`dpi`/`Dichte`/`Schwelle` zu gelangen.)

---

## 2. Elemente zwischen Header und Sidebar verschieben

### Bestandsaufnahme: Aktuelle Konflikte
- Der Header (`.toolbar`) bündelt **~22 Steuerelemente** gleichzeitig (Marke, Größen-Preset, Dateiaktionen, Vorlagenwahl, Undo/Redo, 5 Element-Buttons, 4 Bearbeiten-Buttons, Raster, Hilfslinien, PWA-Install, Hilfe, Theme).
- **Doppelungen:** `Duplizieren`, `Löschen`, `Gruppieren`, `Lösen` stehen sowohl im Header *als auch* in der Sidebar.
- **Falsche Richtung:** `Aktuelles Etikett drucken` und der Verbindungsstatus stecken tief in der Sidebar, obwohl Drucken die Hauptaktion der App ist.
- **Missverständliche Kopplung:** `#preset` (Größenwahl) im Header ändert *nicht* das aktuelle Etikett, sondern nur das nächste `Neu` – während die tatsächliche Etikettengröße tief im Tab `Etiketten` (nur bei leerer Auswahl!) liegt.
- **Trägeranordnung (`Druckanordnung` / Mehrfachetiketten)** steckt aktuell in `Drucker`, obwohl sie die **Designfläche** definiert (z. B. 2 × 25 × 30 mm auf einem 50 × 30 mm-Träger).

### Konkrete Verschiebungs-Matrix

| Element | Aktueller Ort | Besserer Ort | Begründung |
| --- | --- | --- | --- |
| `#preset` (Etikettengröße) | Header | In **`Neu ▾`-Menü** *und* als Schnellwahl im **`Etikett`-Bereich** der Sidebar | Vermeidet die Verwirrung „Warum ändert sich mein Etikett nicht?“. |
| `#built-in-template` (12 Vorlagen) | Header | In **`Neu ▾` / Vorlagen-Dialog** (mit kleiner Vorschau-Kachel!) | Ein `<select>` mit 12 reinen Textzeilen bleibt nach Auswahl „hängen“ und zeigt keine Vorschau. |
| `Neu`, `Import` (JSON), `Export` (JSON) | Header | Header (Tier 1: **Datei-Leiste**), umbenannt zu `Neu ▾`, `Vorlage öffnen`, `Speichern (JSON)` | Klare Abgrenzung zum CSV/TSV-Datenimport in `Serie`. |
| `↶ Undo`, `↷ Redo` | Header | Header (Tier 2: **Canvas-Leiste**) | Globale Canvas-Aktionen, immer griffbereit, mit `aria-label`. |
| `+ Text`, `+ Rechteck`, `+ Linie`, `+ QR`, `+ Barcode` | Header | **Kontextuelle Canvas-Leiste** (nur im Tab `Entwurf` sichtbar; auf Desktop optional als schmale linke Werkzeugspalte!) | Werden in `Serie` und `Drucksimulation` nicht gebraucht. |
| `Duplizieren`, `Löschen`, `Gruppieren`, `Lösen` | Header **und** Sidebar | **Nur bei aktiver Auswahl** – z. B. im Inspektor (oder als schwebende Mini-Leiste über/unter der Auswahl), **raus aus dem permanenten Header** | Entfernt Doppelungen und 4 meist ausgegraute Buttons aus der oberen Leiste. |
| `Raster`, `Hilfslinien` | Header | **Canvas-Leiste** (oder unten in die **Statusbar** neben den Zoom!) | Gehören zu den *Ansichtshilfen* des Canvas, nicht zu Dateiaktionen. |
| **Drucker-Status (Punkt + Name) & `Drucken`-Button** | Versteckt in Sidebar `Drucker` | **Rechts in Header Tier 1** (kompaktes Status-Pill + primärer `Drucken`-Button, Klick öffnet Tab `Drucken`) | Hauptziel der App ist jederzeit sichtbar; ein Blick genügt, ob der Drucker bereit ist. |
| `Druckanordnung` (Einzel / Mehrfach auf Träger) | Sidebar `Drucker` | **Sidebar `Etikett` / `Inspektor`** (bei Seitenformat) | Definiert das Layout der Vorlage selbst (wird auch in der Vorlage JSON gespeichert!). |
| `Dichte` & `Schwelle` | Sidebar `Etiketten` (nur bei leerer Auswahl) | **Sidebar `Drucken`** *(und* sichtbar in `Drucksimulation`, da `Schwelle` direkt das 1-Bit-Bild steuert) | Dort, wo man das Druckbild sieht und feinjustiert. |
| `Druckaufgabe`, `Druckrichtung`, `Druckkopfbreite` | Sidebar `Drucker` → `Einstellungen` | **Sidebar `Einstellungen`** | Einmalig einzustellende Hardware-Vorgaben; beseitigt die doppelte Überschrift `Einstellungen`. |
| `Bluetooth-Diagnose` | Sidebar `Drucker` | **`Einstellungen` → Fehlerbehebung** *(oder klappbar ganz unten in `Drucken`)* | Experten-/Support-Werkzeug, nicht für den Alltag. |
| `PWA Installieren`, `Hilfe`, `Theme` | Header (`position: absolute`, überlappt aktuell!) | Rechts in **Header Tier 1** via Flexbox; `Theme` optional zusätzlich in `Einstellungen` | Beseitigt das Überlappungsproblem dauerhaft. |

---

## 3. Workflow-Analyse: Was braucht der User in welchem Schritt?

Der typische Ablauf in BetterNiimBlue besteht aus **6 Schritten**:

### Schritt 1: Starten & Format / Vorlage wählen
- **User braucht:** Leeres Format (Preset *oder* freie mm-Maße), Einzel- vs. Mehrfachetikett-Träger, oder eine der 12 eingebauten Vorlagen *mit Vorschau*, oder JSON-Import einer eigenen Vorlage.
- **Aktuell sichtbar?** Presets (`50×30`, `40×30`, `30×20`), `Neu`, `Import`, Vorlagen-Dropdown – ja.
- **Fehlt / unklar:**
  - Freie Maße (`widthMm`/`heightMm`) und Träger-Layout liegen *nicht* bei `Neu`, sondern getrennt in zwei verschiedenen Sidebar-Tabs.
  - Vorlagen haben keine visuelle Vorschau vor dem Ersetzen des aktuellen Entwurfs.
  - `Beispiel-Layouts` aus dem Repo sind nicht direkt wählbar (nur über `Import`).
- **Stört in diesem Schritt:** Alle Bearbeiten-, Druck- und Serien-Werkzeuge sind bereits voll sichtbar.

### Schritt 2: Etikett gestalten (Layout & Elemente)
- **User braucht:** Werkzeuge zum Hinzufügen (`Text`, `Rechteck`, `Linie`, `QR`, `Barcode`), Undo/Redo, Raster, Hilfslinien, Zoom, Eigenschaften des ausgewählten Elements, Ebenen-Übersicht, Ausrichten/Zentrieren, Platzhalter-Hinweis (`{{feld}}`).
- **Aktuell sichtbar?** Hinzufügen, Undo/Redo, Raster, Hilfslinien, Zoom, Eigenschaften (wenn Element ausgewählt) – ja.
- **Fehlt / schwer erreichbar:**
  - **Ebenen-Liste** (um überlappende/gesperrte/kleine Elemente gezielt auszuwählen).
  - **Ausrichten & Verteilen** (`Links`, `Horizontal zentriert`, `Rechts`, `Oben`, `Vertikal zentriert`, `Unten`, `Auf Etikett zentrieren`).
  - **Platzhalter-Schnelleinfügung** (z. B. Klickbare Chips für bereits in den Datensätzen vorhandene Spaltennamen wie `{{artikel}}`, `{{nr}}`, statt sie aus dem Gedächtnis zu tippen!).
  - **Objekt drehen** (aktuell gibt es im Schema keine Element-Rotation – nur die Trägeranordnung kennt `0°`/`90°`).
- **Stört in diesem Schritt:** `#preset`, `#built-in-template`, `Export`, `Installieren` und `Einstellungen` konkurrieren im Header um Aufmerksamkeit.

### Schritt 3: Seriendaten laden & zuordnen *(optional)*
- **User braucht:** CSV/TSV/JSON hochladen oder einfügen, Trennzeichen/Kopfzeile prüfen, Spalten ↔ `{{platzhalter}}` zuordnen, Datensätze prüfen/filtern/bearbeiten, Anzahl Kopien pro Etikett, Warnungen erkennen.
- **Aktuell sichtbar?** Alles im Tab `Serie & Kontaktbogen` – gut gebündelt.
- **Fehlt:**
  - Undo/Bestätigung beim Klick auf `Datensätze leeren` (löscht aktuell sofort ohne Rückfrage und ohne Undo!).
  - Möglichkeit, einen einzelnen Datensatz im Kontaktbogen schnell **suchen/filtern** (z. B. „nur mit Warnungen“ oder Textsuche bei großen Listen).
  - Direktes Bearbeiten einzelner Zellen oder Hinzufügen einer manuellen Zeile ohne Re-Import.
  - Rückkehr-Hinweis zum Entwurf beim Hinzufügen neuer Platzhalter.
- **Stört in diesem Schritt:** Im Header bleiben `+ Text`, `+ Rechteck`, `+ Linie`, `+ QR`, `+ Barcode`, `Duplizieren`, `Löschen`, `Gruppieren`, `Lösen`, `Raster`, `Hilfslinien`, `↶`, `↷` **komplett sichtbar**, obwohl man gar kein Canvas sieht!

### Schritt 4: Prüfen (1-Bit-Vorschau & Warnungen)
- **User braucht:** Realistisches Schwarz-Weiß-Druckbild, Randbereichs-Prüfung, Druckkopfbeschnitt-Anzeige, **live verstellbaren `Schwelle`-Slider**, Lesbarkeitswarnungen für QR/Barcode, Blättern durch Datensätze (`◀ Datensatz 1/20 ▶`).
- **Aktuell sichtbar?** Im Tab `Drucksimulation` + `Datensatz`-Navigation unten links in der Statusbar.
- **Fehlt / ungünstige Platzierung:**
  - **`Schwelle` ist im falschen Tab versteckt!** Man muss von `Drucksimulation` zurück auf `Entwurf`/leere Auswahl (Tab `Etiketten`), um den Schwellwert zu ändern, und dann wieder zurück auf `Drucksimulation` schalten.
  - Keine kurze **Farblegende** für Orange (Randzone), Rot (Pixel im Rand) und Grau (Druckkopfbeschnitt).
  - Keine Option, **`Entwurf` und `Drucksimulation` nebeneinander** zu sehen (auf großen Monitoren verschenkter Platz).
- **Stört in diesem Schritt:** Alle Einfüge-/Bearbeiten-/Raster-Buttons im Header (in der Simulation kann man ohnehin nichts ziehen oder anklicken).

### Schritt 5: Drucker verbinden & kalibrieren *(einmalig / pro Rolle)*
- **User braucht:** Bluetooth / USB verbinden, Auto-Connect, Akku/Deckel/RFID/DPI-Hinweis (mit 1-Klick-Anpassung bei DPI-Konflikt), Kalibrierung (Versatz X/Y, Drehung, Skalierung) inkl. Testdruck und Testbild.
- **Aktuell sichtbar?** Alles im Tab `Drucker` – allerdings unübersichtlich gemischt mit Layout, Overrides, Diagnose und Job-Protokoll.
- **Fehlt:**
  - Klare visuelle Trennung zwischen **„Tägliches Drucken“** und **„Einrichtung / Kalibrierung“**.
  - Im Kalibrierungs-Testbild fehlen direkte `+`/`−` Fein-Schritte (`0.1 mm` / `0.001`), da aktuell `step: 'any'` genutzt wird.

### Schritt 6: Drucken & Job-Kontrolle
- **User braucht:** Kopienzahl, `Aktuelles Etikett drucken` / `Ausgewählte drucken`, Fortschrittsbalken, `Pause` / `Abbrechen` / `Fehlgeschlagene wiederholen`, kompakte Protokollliste ohne horizontales Scrollen.
- **Aktuell sichtbar?** Im Tab `Drucker`, aber weit unten nach scrollen.
- **Fehlt:**
  - Ein **immer erreichbarer Primärbutton `Drucken`** (Header rechts) oder ein fester oberer Block im `Drucken`-Tab.
  - Hinweis/Warnung, wenn **ausgewählte Elemente/Datensätze Warnungen** (z. B. `Code zu klein` oder `Textüberlauf`) haben, direkt beim Druck-Start.

---

## 4. Übersicht: Sichtbare Elemente, die im jeweiligen Schritt stören

| Element(e) | Aktuell immer sichtbar in… | Sollte stattdessen sichtbar sein in… |
| --- | --- | --- |
| `+ Text`, `+ Rechteck`, `+ Linie`, `+ QR`, `+ Barcode` | Allen 3 Arbeitsbereich-Tabs | **Nur `Entwurf`** |
| `Duplizieren`, `Löschen`, `Gruppieren`, `Lösen` | Header + Sidebar, selbst ohne Auswahl | **Nur bei aktiver Auswahl** (Inspektor / Auswahl-Leiste) |
| `Raster`, `Hilfslinien` | Allen 3 Arbeitsbereich-Tabs | **Nur `Entwurf`** |
| `↶`, `↷` | Allen 3 Arbeitsbereich-Tabs | **Primär `Entwurf` / `Drucksimulation`** (bzw. nur aktiv, wenn Vorlagen-/Daten-Undo verfügbar ist) |
| `Bluetooth-Diagnose` | Prominent mitten in `Drucker` | **Klappbar unter `Einstellungen` / Fehlerbehebung** |
| `Druckkopfbreite`, `Druckaufgabe`, `Druckrichtung` | Mitten in `Drucker` | **`Einstellungen`** (da selten geändert) |
| `Trägeranordnung` / `Mehrfachmodus` | `Drucker` (auch bei Einzel-Etiketten sichtbar als Text + Dropdown) | **`Etikett`-Bereich / Format-Dialog** |

---

## 5. Design-Werkzeuge: Bestand & mögliche Erweiterungen

### 5.1 Vorhandene Design-Werkzeuge (Ist-Stand)

| Kategorie | Verfügbare Werkzeuge |
| --- | --- |
| **Elementtypen (5)** | `Text`, `Rechteck` (Rahmen, gefüllt schwarz/weiß, Eckenradius, Linienlage innen/mittig/außen), `Linie`, `QR-Code` (Fehlerkorrektur L/M/Q/H, Ruhezone), `Barcode` (**nur Code 128**, Ruhezone, optionaler Klartext) |
| **Typografie** | 3 Schriftfamilien (`Arial`, `Courier New`, `Times New Roman`), Größe (pt), Normal/Fett, Ausrichtung (L/M/R, O/M/U), Zeilenhöhe, Überlauf-Verhalten (`Verkleinern`, `Umbrechen`, `Abschneiden`, `Warnen`) |
| **Canvas-Interaktion** | Auswählen, Mehrfachauswahl (`Shift`/`Strg`/`Cmd`), Verschieben, Skalieren (8 Griffe bzw. 2 Endpunkte bei Linien), Linien per `Shift` orthogonal einrasten, Doppelklick zum Bearbeiten, Pfeiltasten-Nudging (`0,1 mm` / `Shift: 1 mm`), `Alt` zum temporären Deaktivieren des Rasters/Einrastens |
| **Anordnung & Organisation** | Ebenen-Reihenfolge (`Vorn`, `+1`, `-1`, `Hinten`), Gruppieren / Lösen (`Alt+Klick` für Einzelwahl in Gruppe), Sperren, Duplizieren, Löschen, Undo/Redo |
| **Präzision & Hilfen** | Raster (`aus`, `0,25`, `0,5`, `1`, `2 mm`), Smart Guides (Einrasten an Kanten, Mittelpunkten, Rändern), Zoom (`−`, `Einpassen`, `+`) |
| **Vorlagen & Daten** | 12 eingebaute Vorlagen (`6× Single 50×30`, `6× Double 2×25×30`), 3 Größen-Presets, JSON-Import/Export, Platzhalter `{{feld}}` für CSV/TSV/JSON-Seriendruck, Mehrfach-Träger-Rechner (`1–5` Etiketten, Auto-Skalierung) |
| **Druckkontrolle** | 1-Bit-Simulation, Randwarnung, Druckkopfbeschnitt-Vorschau, Kalibrierung (X/Y, Drehung, Skalierung X/Y), PNG-Kontaktbogen-Export |

### 5.2 Sinnvolle neue Design-Werkzeuge (für einen schlanken Thermodruck-Editor)

**Hoher Nutzen / geringer bis mittlerer Aufwand (Quick Wins):**
1. **Ausrichten & Verteilen:** Links, horizontal mittig, rechts, oben, vertikal mittig, unten, **Auf Etikett zentrieren** (H/V) sowie gleichmäßig verteilen (bei ≥ 3 Elementen). *Gerade für kleine 30×20–50×30 mm Etiketten das meistvermisste Werkzeug.*
2. **Ebenen-Liste (mit Namen & Sichtbarkeit):** Umbenennen (`title` → „Artikelname“), schnelles Sperren/Entsperren, Drag-and-Drop für Z-Reihenfolge, Mehrfachauswahl per Checkbox/Klick.
3. **Element-Rotation (0° / 90° / 180° / 270°):** Sehr hilfreich für hochkante Beschriftungen, seitliche Barcodes oder schmale D11/D110-Bänder!
4. **Seitenverhältnis sperren / „Einpassen“:** Bei QR-Codes quadratische Proportionen automatisch sperren; Button „Auf volle Breite/Höhe (innerhalb der Ränder) einpassen“.
5. **Platzhalter-Chips im Text-/Code-Feld:** Klickbare Vorschläge aller vorhandenen Datensatz-Felder (z. B. `+ {{bezeichnung}}`, `+ {{nr}}`).
6. **Gummiband-Auswahl (Marquee-Select) & Lineale:** Auf freier Fläche ziehen, um mehrere Elemente gleichzeitig auszuwählen; optionale mm-Lineale am oberen/linken Canvas-Rand.
7. **Live-`Schwelle`-Slider** direkt in der `Drucksimulation` (mit sofortiger Vorschau auf Schwarz-Weiß-Rasterung).
8. **Weitere Text-Formatierungen:** *Kursiv*, *Unterstrichen*, *Großbuchstaben-Option*, Zeichenabstand (Tracking) und **Auto-Datering / Laufende Nummer** (z. B. `{{_nr}}`, `{{_datum}}` für Prüfplaketten und Seriennummern!).
9. **Invertierter Text / Etikett-Balken:** Ein-Klick-Preset für „weißer Text auf schwarzem Balken“ (sehr beliebt auf Lager- und Werkstatt-Etiketten; aktuell muss man erst ein schwarzes Rechteck anlegen – und weißer Text existiert als Option bisher gar nicht!).

**Mittlerer Aufwand (starke Funktionserweiterungen):**
10. **Bild- / Logo-Import (SVG / PNG / JPG):** Mit integrierter Schwellwert- oder Dithering-Umwandlung (Atkinson/Floyd-Steinberg) für Firmenlogos und Piktogramme – wichtig für Thermodruck!
11. **Bibliothek einfacher Symbole / Piktogramme (SVG-Icons):** z. B. Warndreieck, Recycling, Pfeile, Telefon, Web, Werkzeug, Prüfzeichen, Achtung/Strom – direkt skalierbar und immer gestochen scharf in 1-Bit.
12. **Weitere Formen & Rahmen:** Kreis/Ellipse, Pfeil, gestrichelte/gepunktete Linien und Rahmen (aktuell nur durchgezogene Linien).
13. **Tabellen- / Raster-Hilfswerkzeug:** Ein echtes „2×2“- oder „Typenschild“-Raster anlegen, ohne jede Linie manuell per Koordinaten ausrichten zu müssen.
14. **Weitere Barcode-Typen:** `EAN-13`, `EAN-8`, `Code 39`, `DataMatrix` (DataMatrix ist auf sehr kleinen Werkstatt-/Elektronik-Etiketten kompakter als QR!).
15. **Vorlagen-Galerie mit echten Mini-Vorschauen:** Visueller Modal-Dialog beim Klick auf `Vorlagen` inkl. eigener lokal gespeicherter Favoriten/Benutzervorlagen (`localStorage`).
16. **Prüf- & Verknüpfungshilfen:** Kopieren & Einfügen (`Strg/Cmd+C`, `Strg/Cmd+V`), Format übertragen (Style-Pipette), „Inhalt für alle selektierten Texte angleichen“.

**Großer Aufwand / bewusst abwägen (Scope-Risiko):**
- Freihand-Zeichnen / Pfad-Editor (für einen schlanken Etiketten-Editor meist überdimensioniert).
- Cloud-Sync / Konten (widerspricht ggf. dem bewussten Local-First-/Zero-Backend-Ansatz).
- Mehrseiten-Dokumente außerhalb des Serien-/Trägermodus.

---

## 6. Konkreter Zielvorschlag für das Layout (Wireframe)

### Desktop (≥ 900 px)

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ [Logo] BetterNiimBlue  50×30·203dpi │ Neu ▾  Öffnen  Speichern │ ● B1  [Drucken] │ ? ◐│  ← Tier 1: App Bar
├────────────────────────────────────────────────────────────────────────────────────────┤
│ ↶ ↷ │ +Text +Rechteck +Linie +QR +Barcode │ Raster [0,5] [✓] Hilfslinien │ [Split]    │  ← Tier 2: nur in Entwurf!
├────────────────────────────────────────────────────────────────┬───────────────────────┤
│ [Entwurf] [Drucksimulation] [Serie]                            │ [Inspektor][Drucken][⚙]│
├────────────────────────────────────────────────────────────────┼───────────────────────┤
│                                                                │ Kontext-Inhalt        │
│                     ┌────────────────────┐                     │ (Auswahl ODER Etikett)│
│                     │   WEISSES ETIKETT  │                     │                       │
│                     │   (feste On-Label- │                     │ Ausrichten-Buttons    │
│                     │    Farbtokens!)    │                     │ (nur bei Auswahl)     │
│                     └────────────────────┘                     │ ───────────────────── │
│                                                                │ ▸ Ebenen (5)          │
│                                                                │ ▸ Trägerlayout        │
├────────────────────────────────────────────────────────────────┼───────────────────────┤
│ ◀ 1/12 ▶  │ 399×240 px @ 203 dpi  ⚠ 1 Warnung │ − [240%] [Fit] +│ Stand · GitHub       │
└────────────────────────────────────────────────────────────────┴───────────────────────┘
```

*(Im Tab `Serie` verschwindet Tier 2 automatisch → deutlich mehr Platz für Import, Mapping-Tabelle und Karten-Kontaktbogen. Im Tab `Drucken` bleiben Status + Kopien + `Drucken` oben fest angepinnt.)*

### Schmale Bildschirme (< 900 px)

- **Tier 1 kompakt:** `[Logo] [Neu ▾] [Drucken] [⋯] [◐]` (`Öffnen`, `Speichern`, `Hilfe`, `Installieren` im `⋯`-Menü).
- **Ein klares Bottom-Segment oder obere Tab-Wahl:** `Canvas` | `Inspektor` | `Drucken` | `Serie` (kein langes Herunterscrollen über ein 420 px Canvas bis zur Sidebar mehr nötig).
- **Tier 2** als horizontal scrollbare Chip-Leiste direkt über dem Canvas (`+Text`, `+Rechteck`, `+QR`, …) mit größeren Touch-Zielen (`≥ 40 px`).

### Breite Bildschirme (≥ 1440 px)

- **Optionale Split-Ansicht:** `Entwurf` links + `Drucksimulation` rechts live nebeneinander (inkl. `Schwelle`-Slider).
- **Verbreiterbare Sidebar** (`clamp(320px, 24vw, 480px)`) oder optional eine schmale **linke Werkzeug-Dock-Leiste** für die 5 Elementtypen + Auswählen.

---

## 7. Empfohlene Reihenfolge zur Umsetzung

1. **Struktur ohne Feature-Wachstum bereinigen (Phase 1):**
   - Header in Tier 1 (App Bar, Flexbox) + Tier 2 (Canvas-Leiste, in `Serie` ausgeblendet) aufteilen.
   - `#preset` + `#built-in-template` zu `Neu ▾` zusammenführen; Status-Pill + `Drucken`-Button rechts in Tier 1 ergänzen.
   - Doppelte Bearbeiten-Buttons aus dem Header entfernen (oder nur kontextuell zeigen).
2. **Sidebar neu sortieren (Phase 2):**
   - `Druckanordnung` (Trägerlayout) nach `Inspektor`/`Etikett` verschieben.
   - `Druckaufgabe`, `Druckrichtung`, `Druckkopfbreite` und `Bluetooth-Diagnose` nach `Einstellungen` verschieben.
   - `Drucken`-Tab mit fixiertem Kopf (`Status`, `Kopien`, `Drucken`) und klappbaren `<details>` für `Kalibrierung` & `Job-Protokoll` umbauen.
   - `Schwelle`-Slider auch in `Drucksimulation` verfügbar machen.
3. **Kleine High-Impact-Design-Werkzeuge (Phase 3):**
   - Ausrichten & Auf Etikett zentrieren.
   - Klappbare Ebenen-Liste.
   - Platzhalter-Chips aus aktiven Seriendaten.
   - Element-Rotation (0°/90°/180°/270°) & invertierter Text (weiß auf schwarz).
4. **Größere Erweiterungen (Phase 4):**
   - Vorlagen-Galerie mit echten Mini-Vorschauen.
   - Logo-/Bild-Import (1-Bit/Dithering) & einfache Piktogramm-Bibliothek.
   - Weitere Barcode-Formate (`EAN-13`, `DataMatrix`) & Auto-Zähler (`{{_nr}}`).
