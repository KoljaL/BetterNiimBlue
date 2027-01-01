# BetterNiimBlue als installierbare PWA

## Problem und Ansatz

Die bestehende statische Webapp hat noch kein echtes Favicon, Web-App-Manifest,
keinen Service Worker und keinen Installationsbutton. Sie soll ohne neuen
App-Build-Schritt als PWA installierbar werden. Das bestehende SVG-Logo ist die
grafische Grundlage. Der korrekte App-Name lautet BetterNiimBlue.

## Bestaetigter Umfang

- Installierbare App, keine vollstaendige Offline-Nutzung und kein App-Cache.
- Startbildschirm- und Desktop-Icons mit deckendem violettem Hintergrund
  (#4A2270 aus dem vorhandenen Logo und Farbschema).
- SVG bevorzugen; PNG und ICO als Kompatibilitaetsformate ergaenzen.
- Installationsbutton in der oberen Werkzeugleiste.
- Nativen Installationsdialog verwenden, wenn vom Browser angeboten; andernfalls
  manuelle, browsergerechte Installationshinweise anzeigen.
- Button im installierten Standalone-Fenster ausblenden.
- Schreibfehler in aktueller Oberflaeche, Hilfe, README und Paketmetadaten
  korrigieren; historische Planungsdokumente unveraendert lassen.

## Todos

1. **Icons aus dem vorhandenen Logo ableiten**
   - `img/BNB-Logo.svg` unveraendert als Original erhalten.
   - Unter `img/icons/` ein SVG-Favicon, ein deckendes SVG-App-Icon und eine
     separate maskensichere SVG-Variante erzeugen.
   - Den Hintergrund bis an die quadratischen Raender ausfuellen; fuer Maskable
     die wesentlichen Motivteile innerhalb des zentralen Sicherheitskreises
     (Radius 40 Prozent der Bildbreite) halten.
   - PNG-App-Icons mit 192 und 512 px, ein maskensicheres PNG mit 512 px,
     ein Apple-Touch-Icon mit 180 px sowie `favicon.ico` mit 16/32/48 px erzeugen.
   - Aus den SVG-Quellen lokal rasterisieren, ohne externe Bilddienste oder
     dauerhafte Laufzeitabhaengigkeiten; vorhandene Renderer zuerst pruefen.

2. **Manifest und HTML-Metadaten integrieren**
   - `manifest.webmanifest` mit `id`, `name`, `short_name`, deutscher Sprache,
     Beschreibung, `start_url`, `scope`, `display: standalone`, Theme- und
     Hintergrundfarbe sowie korrekt typisierten Icon-Eintraegen erstellen.
   - `any` und `maskable` getrennten, geeigneten Dateien zuordnen.
   - Relative URLs fuer Betrieb sowohl im Domain-Wurzelpfad als auch in einem
     Unterverzeichnis verwenden.
   - In `index.html` das Platzhalter-Favicon ersetzen und Manifest,
     SVG-/ICO-Favicon, Apple-Touch-Icon und Theme-Farbe verknuepfen.

3. **Service Worker und Installation implementieren**
   - `sw.js` im App-Wurzelverzeichnis anlegen: minimaler Lifecycle, kein
     Precache, keine Fetch-/Cache-Umleitung, keine erzwungenen Seitenreloads.
   - Ein kleines Modul `src/ui/pwa.js` aus `src/main.js` frueh initialisieren,
     sodass Installationsereignisse rechtzeitig erfasst werden.
   - Service Worker nur bei unterstuetzter API und sicherem Kontext registrieren;
     Pfad und Scope relativ zum App-Verzeichnis bestimmen.
   - Registrierungs- und Installationsfehler explizit ueber bestehende
     Meldemechanismen melden; die Editorinitialisierung nicht blockieren.
   - `beforeinstallprompt` zwischenspeichern und nur nach Button-Klick
     verwenden. Mehrfachklicks waehrend eines Dialogs verhindern; Zustimmung,
     Abbruch, erneute Verfuegbarkeit und `appinstalled` korrekt behandeln.
   - Vor Verfuegbarkeit eines nativen Dialogs und auf nicht unterstuetzten
     Plattformen ehrliche Installationshinweise statt Scheinerfolg anzeigen.
   - Standalone-Erkennung einschliesslich iOS verwenden und auf Aenderungen
     reagieren; vorhandene Dialog-/Toast- und Tooltip-Muster nutzen.
   - Button in `index.html`, ggf. gezielte Styles in `styles.css` und einen
     passenden Tooltip in `src/ui/tooltips.js` ergaenzen.

4. **App-Namen und Dokumentation aktualisieren**
   - `BetterNimBlue` in `index.html`, `src/data/helpContent.js` und README zu
     `BetterNiimBlue` korrigieren; Paketname auf `betterniimblue` berichtigen.
   - Installation, Browsergrenzen, HTTPS/localhost, fehlende Offline-Garantie
     und unveraenderte Bluetooth-/USB-Beschraenkungen dokumentieren.
   - Neue Hilfetexte in `src/data/helpContent.js` pflegen und README ueber
     `npm run docs:sync` synchronisieren.
   - Icon-Quellen und verwendete lokale Erzeugungsschritte knapp dokumentieren.

5. **Gezielt testen und im Browser pruefen**
   - Fokussierte Node-Tests in `tests/pwa.test.js` nach bestehenden
     `node:test`-/VM-Mustern: Installation, Abbruch, Doppelklickschutz,
     Standalone, Fallback-Hinweise und Registrierungsfehler.
   - Manifest-Verweise, vorhandene Icon-Dateien, PNG-/ICO-Abmessungen,
     getrennte Maskable-Zuordnung und unterverzeichnisfaehige URLs pruefen.
   - Zuerst gezielte Tests, anschliessend `npm test` inkl. Dokumentationscheck.
   - Lokal ueber HTTP im Browser pruefen: Manifest und Icons laden,
     Service Worker wird aktiv, Button/Fallback funktioniert, Editor bleibt
     nutzbar, keine neuen App-Cache-Eintraege.
   - Darstellung von Favicon, deckenden App-Icons und Maskable-Zuschnitt
     visuell pruefen. Unterverzeichnisbetrieb ebenfalls pruefen.
   - Native Installation soweit vom verfuegbaren Testbrowser unterstuetzt
     pruefen; nicht pruefbare Betriebssystemdialoge klar benennen.

## Abhaengigkeiten

- Manifest-/HTML-Integration benoetigt die Icon-Dateien.
- Installationsmodul benoetigt die vereinbarten Manifest-/Scope-Pfade.
- Dokumentation folgt dem implementierten Installationsverhalten.
- Abschliessende Validierung benoetigt alle Implementierungsschritte.

## Hinweise und Grenzen

- Kein zusaetzlicher Installationszwang, kein automatisches Oeffnen von
  Installationsdialogen, kein Eingriff in gespeicherte Vorlagen oder Drucklogik.
- Browser entscheiden selbst, ob und wann ein Installationsdialog verfuegbar
  ist. Ein Service Worker allein garantiert keine Installierbarkeit auf jeder
  Plattform. Ohne App-Cache gibt es keine garantierte Offline-Verfuegbarkeit.
- SVG-Icons werden nicht ueberall verwendet; PNG-Fallbacks sind insbesondere
  fuer Apple und verschiedene Launcher notwendig.
- Die bestehende App hat keinen Build-Schritt und keine Paketabhaengigkeiten;
  diese Eigenschaft bleibt fuer Start und Betrieb erhalten.
- Arbeitsbaum war bei der Planung sauber. Repository-Dateien wurden waehrend
  der Planung nicht veraendert.
