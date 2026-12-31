# Implementierungsplan: neues Farbschema

## Ziel

Das in [Farbschema-Vorschlag.md](./Farbschema-Vorschlag.md) beschriebene Violett-/Braun-Farbschema wird als durchgängiges UI-Theme für Hell- und Dunkelmodus eingeführt. Die vorhandenen Farbtokens dürfen ersetzt werden. Etiketten, Drucksimulationen und Kontaktbogen-Vorschauen bleiben unabhängig vom UI-Theme weiß, damit das Druckbild unverändert erkennbar ist.

Das Logo [img/BNB-Logo.svg](./img/BNB-Logo.svg) soll als Markenanker ganz links im Header erscheinen. Seine Violett- und Brauntöne dienen als visueller Abgleich für die UI-Palette; das SVG selbst bleibt ein unverändertes Bild und wird nicht per Theme eingefärbt.

## 1. Farbpalette

### Markenfarben

| Token | Farbe | Verwendung |
| --- | --- | --- |
| `--lp-violet` | `#6a359c` | Primärer Akzent im hellen Theme |
| `--lp-violet-strong` | `#4a2270` | Hover- und aktive Akzentfarbe im hellen Theme |
| `--lp-violet-soft` | `#9a60d4` | Heller Markenakzent; ergänzende Verwendung, falls ein zweiter Violettton gebraucht wird |
| `--lp-brown` | `#4b3126` | Warmer Marken-/Textton, falls zusätzlich zum semantischen Texttoken benötigt |
| `--lp-brown-dark` | `#261610` | Primärer Textton im hellen Theme |
| Logo-Hintergrund (tief) | `#2e1348` | Tiefer Violettton im Logo-Verlauf; Referenz für dunkle Markenflächen |
| Logo-Highlight | `#9a5fd1` | Violetter Lichtakzent im Logo; identisch mit dem vorgeschlagenen hellen Fokusfarbwert |
| Logo-Drucker (mittel) | `#6b4d3e` | Mittlerer Braunton im Drucker-Verlauf des Logos |

### Helles Theme

| Token | Farbe | Verwendung |
| --- | --- | --- |
| `--lp-bg` | `#f6f4f9` | Seitenhintergrund |
| `--lp-surface` | `#ffffff` | Panels, Dialoge und Eingabefelder |
| `--lp-surface-muted` | `#ece6f3` | Zurückhaltende Flächen, ausgewählte Tabs und sekundäre Hintergründe |
| `--lp-border` | `#d4c8e3` | Rahmen und Trennlinien |
| `--lp-text` | `#261610` | Primärer Text |
| `--lp-text-muted` | `#5c4b59` | Sekundärer Text |
| `--lp-text-on-accent` | `#ffffff` | Text auf primären Akzentflächen |
| `--lp-accent` | `#6a359c` | Primäre Aktionen und Auswahl |
| `--lp-accent-hover` | `#4a2270` | Hover-/aktive Akzentzustände |
| `--lp-focus-ring` | `#9a5fd1` | Tastatur-Fokusindikator |
| `--lp-success` | `#1f7a4c` | Erfolgstext und Erfolgsindikatoren |
| `--lp-warning` | `#9a5b00` | Warntext und Warnindikatoren |
| `--lp-danger` | `#b42318` | Fehlertext und Fehlerindikatoren |

### Dunkles Theme

| Token | Farbe | Verwendung |
| --- | --- | --- |
| `--lp-bg` | `#170e21` | Seitenhintergrund |
| `--lp-surface` | `#231531` | Panels, Dialoge und Eingabefelder |
| `--lp-surface-muted` | `#321f45` | Zurückhaltende Flächen und sekundäre Hintergründe |
| `--lp-border` | `#4d3563` | Rahmen und Trennlinien |
| `--lp-text` | `#f3eef8` | Primärer Text |
| `--lp-text-muted` | `#c2b3d1` | Sekundärer Text |
| `--lp-text-on-accent` | `#ffffff` | Text auf primären Akzentflächen |
| `--lp-accent` | `#9a60d4` | Primäre Aktionen und Auswahl |
| `--lp-accent-hover` | `#b07ce8` | Hover-/aktive Akzentzustände |
| `--lp-focus-ring` | `#c7a6f0` | Tastatur-Fokusindikator |
| `--lp-success` | `#4ade80` | Erfolgstext und Erfolgsindikatoren |
| `--lp-warning` | `#fbbf24` | Warntext und Warnindikatoren |
| `--lp-danger` | `#f87171` | Fehlertext und Fehlerindikatoren |

### Ergänzende UI-Farben

Diese Farben ergänzen den Vorschlag für Komponenten, die separate Vorder- und Hintergrundfarben brauchen.

| Token | Hell | Dunkel | Verwendung |
| --- | --- | --- | --- |
| `--lp-warning-bg` | `#fff4e5` | `#4a351c` | Warnhinweis-Hintergrund |
| `--lp-danger-bg` | `#fdebea` | `#482322` | Fehlerhintergrund, z. B. ungültige Eingaben |
| `--lp-success-bg` | `#e8f5ed` | `#203c2e` | Erfolgshintergrund, z. B. erfolgreich gedruckte Zeilen |
| `--lp-guide` | `#e0007a` | `#ff66b3` | Hilfslinien im Editor, klar von Auswahl und Status unterscheidbar |
| `--lp-editor-outline` | `#8a8f98` | `#aeb6c2` | Nicht-interaktive Editor-Konturen und gesperrte Auswahl |
| `--lp-editor-hint` | `#98a2b3` | `#c2b3d1` | Neutrale Hinweisrahmen und -texte im Editor |
| `--lp-toast-bg` | `#261610` | `#321f45` | Hintergrund normaler Toasts |
| `--lp-toast-text` | `#ffffff` | `#ffffff` | Text normaler Toasts |
| `--lp-danger-toast` | `#b42318` | `#7f1d1d` | Hintergrund von Fehler-Toasts |

Warn-, Fehler- und Erfolgsflächen sollen zusammen mit den jeweiligen Statusfarben geprüft werden. Wenn die Kontraste im tatsächlichen UI nicht ausreichen, sind die ergänzenden Hintergrundwerte gezielt anzupassen.

### Im Logo enthaltene Darstellungsfarben

Das SVG verwendet zusätzlich zu den oben genannten Markenfarben folgende Werte für Verläufe, Kanten, Etikett und Schatten. Sie beschreiben die Illustration und müssen nicht als globale UI-Tokens eingeführt werden.

| Farbe(n) | Rolle im SVG |
| --- | --- |
| `#8a6552`, `#5c3d2e`, `#8c624a` | Drucker-Kanten und Verlauf |
| `#0e0705`, `#2a1912`, `#1a0e0a` | Druckerschlitz und dessen Kontur |
| `#eae6f2`, `#ffffff`, `#f2eff7`, `#ddd6e8` | Weißes Etikett und dessen Verlauf |
| `#69349e`, `#7d41b8`, `#653096` | Violettes Etikett und dessen Verlauf |
| `#c7a6f0` | Lichtkante am Drucker |
| `#190829`, `#1c0c2e` | Schatten und dunkle Etikettkante |

## 2. Umsetzungsschritte

1. **Logo im Header platzieren**
   - Das vorhandene SVG ganz links im Header vor dem Schriftzug `BetterNimBlue` anzeigen.
   - Eine kompakte quadratische Darstellung verwenden; der benachbarte Schriftzug stellt den zugänglichen Namen bereit, daher ist das Bild dekorativ (`alt=""`).
   - Das Logo nicht abhängig vom Hell-/Dunkelmodus austauschen oder einfärben.

2. **Theme-Tokens in `styles.css` zentralisieren**
   - Die Palette unter `:root` für Hell und unter `:root[data-theme='dark']` für Dunkel definieren.
   - `color-scheme: light` bzw. `color-scheme: dark` passend setzen.
   - `--lp-accent` und `--lp-accent-hover` pro Theme auf die oben angegebenen Markenfarben abbilden.
   - Keine zweite, konkurrierende Farbdefinition per `prefers-color-scheme` einführen: [src/ui/theme.js](./src/ui/theme.js) setzt bereits explizit `data-theme` anhand der Systemeinstellung oder gespeicherten Nutzerwahl.

3. **UI-Komponenten auf semantische Tokens umstellen**
   - Seiten-, Panel- und Eingabeflächen, Text, Rahmen und Akzentzustände auf die neuen Tokens abbilden.
   - Buttons, Tabs, Fokuszustände, Tooltips, Dialoge, Tabellen, Badges und Statusanzeigen auf die passenden semantischen Farben umstellen.
   - Warn-/Fehler-/Erfolgsflächen über eigene Hintergrundtokens einfärben; Statusfarben nicht für neutrale UI-Flächen zweckentfremden.

4. **Direkte Farbwerte im Editor überprüfen**
   - Auswahl, Fokus/Handles, Hilfslinien, Hinweise und Statussymbole über die ergänzenden Editor-Tokens steuern.
   - Bedeutung der vorhandenen Farben erhalten: Auswahl violett, Warnung gelb/orange, Fehler rot und Hilfslinien pink.
   - Rein dekorative Schatten und transparente Dialog-Backdrops dürfen als neutrale RGBA-Werte bestehen bleiben, sofern sie in beiden Themes funktionieren.

5. **Druckvorschau und Etikettenflächen abgrenzen**
   - Weiße Etikettenflächen, Vorschau-Buttons und Druck-/Kontaktbogen-Canvas nicht an Theme-Tokens für App-Flächen koppeln.
   - Prüfen, dass ein Theme-Wechsel weder exportierte Daten noch gerenderte Druckinhalte beeinflusst.

6. **Theme-Umschaltung und Regression prüfen**
   - Vorhandene Umschaltung, lokale Speicherung und Systempräferenz beibehalten; `src/ui/theme.js` nur ändern, falls die neue Darstellung es zwingend erfordert.
   - `npm test` ausführen.
   - Hell und Dunkel manuell prüfen: Logo und Schriftzug im Header, Toolbar, beide Seitenbereiche, Tabs, Formulare, Druckerstatus, Batch-Tabelle, Dialoge, Tooltips und Toasts.
   - Tastaturfokus und Lesbarkeit von primären Aktionen sowie Warn-/Fehler-/Erfolgsmeldungen in beiden Themes prüfen.

## Abnahmekriterien

- Das UI verwendet in Hell und Dunkel konsistent die neue Violett-/Braun-Palette.
- Alle in diesem Plan aufgeführten Palette- und Ergänzungstokens sind definiert; ungenutzte Tokens dürfen bestehen bleiben, wenn keine passende UI-Komponente vorhanden ist.
- Auswahl, Fokus und Statusfarben bleiben visuell unterscheidbar und lesbar.
- Das vorhandene Logo erscheint ganz links im Header und harmoniert mit der Violett-/Braun-Palette in beiden Themes.
- Druckvorschau und Etikettenrendering bleiben unabhängig vom UI-Theme.
- Theme-Umschaltung, gespeicherte Präferenz und Systempräferenz funktionieren weiterhin.
- Die vorhandenen Tests bestehen.
