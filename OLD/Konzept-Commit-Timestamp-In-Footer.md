# Aufgabe: Commit-Stand in der Sidebar anzeigen

Zeige in dieser Webapp unten in der bestehenden Sidebar Datum und Uhrzeit des letzten lokalen Commits an.

## 1. Anforderungen
- Kein Build-Schritt, keine neuen Abhängigkeiten, keine APIs oder externen Dienste.
- Keine GitHub-spezifische Abhängigkeit.
- Muss auf GitHub Pages, auf anderen Webservern, offline und beim direkten Öffnen der `index.html` (`file://`) funktionieren. Deshalb kein `fetch`, keine JSON-Datei und keine ES-Module/Imports für die Versionsdatei.
- Keine unnötigen Änderungen an der bestehenden Anwendungsarchitektur oder an anderen Funktionen.
- Die Anzeige darf niemals die Initialisierung oder Bedienbarkeit der Webapp beeinträchtigen.

## 2. Vorbereitung & Projektregeln
- Analysiere zuerst die bestehende Projektstruktur, die Sidebar-Implementierung in `index.html` / `styles.css` sowie vorhandene Git-Hooks und `core.hooksPath`.
- Falls bereits ein Skript, ein Platzhalter für das Datum oder eine Deployment-/Service-Worker-Dateiliste existiert, ersetze bzw. ergänze diese sauber, statt eine zweite Lösung danebenzustellen.
- Halte die Implementierung möglichst klein und nachvollziehbar.
- Ändere sonst nichts und committe oder pushe nicht selbst.

## 3. Technische Umsetzung

### Versionsdatei `version.js`
- Lege neben der `index.html` eine `version.js` an, die nur eine eindeutig benannte globale Variable setzt:
  `window.STAND = 'TT.MM.JJJJ HH:MM';`
- Fülle `version.js` direkt bei der Erstellung mit der aktuellen Zeit.
- Die Datei muss als klassisches Skript ohne Module, Imports oder `fetch` funktionieren.

### Pre-commit-Hook (`.githooks/pre-commit`)
- Erstelle `.githooks/pre-commit` als POSIX-`sh`-Skript, das zuverlässig unter macOS (und Linux) läuft.
- Der Hook soll:
  1. Das aktuelle Datum und die Uhrzeit im Format `TT.MM.JJJJ HH:MM` ermitteln.
  2. `version.js` automatisch aktualisieren.
  3. Ausschließlich `version.js` per `git add` für den aktuellen Commit vormerken.
  4. Bereits gestagte Änderungen anderer Dateien unverändert lassen.
  5. Bei Fehlern (z. B. Schreiben oder `git add` schlägt fehl) mit einer verständlichen Fehlermeldung abbrechen, statt einen Commit ohne Aktualisierung durchlaufen zu lassen.
- Berücksichtige Git-Sonderfälle (z. B. Commit-Abbruch, bereits gestagte Änderungen an `version.js`).
- Sorge mit einer `.gitattributes` dafür, dass der Hook LF-Zeilenenden behält, und setze das Ausführungsrecht sowohl lokal als auch im Git-Index.

### Hook-Konfiguration & Dokumentation
- Prüfe vorab, ob bereits Hooks oder ein anderer `core.hooksPath` existieren, damit nichts verloren geht.
- Richte anschließend `git config core.hooksPath .githooks` ein.
- Ergänze in der `README.md`:
  - Dass `git config core.hooksPath .githooks` nach jedem neuen Klon einmalig nötig ist.
  - Dass Git-Hooks nur lokal greifen und bei direkten GitHub-Web-Commits nicht ausgeführt werden.

## 4. Einbindung in die Webapp
- Binde `version.js` über ein klassisches `<script>`-Element in `index.html` ein.
- Platziere die Anzeige unten in der bestehenden Sidebar (neben dem Link zom github repo) im Stil der vorhandenen Oberfläche und setze den Text sicher per `textContent`.
- Zeige `"Stand: <TT.MM.JJJJ HH:MM>"` an.
- Falls `version.js` fehlt, `window.STAND` nicht gesetzt ist oder keinen gültigen nicht-leeren String enthält, zeige `"Stand: unbekannt"`.

## 5. Qualitätssicherung
Prüfe insbesondere:
- Wird `version.js` bei einem normalen Commit automatisch aktualisiert und mit committed?
- Bleiben bereits gestagte Änderungen anderer Dateien unverändert?
- Funktioniert die Anzeige bei direktem Öffnen über `file://`?
- Funktioniert sie auf GitHub Pages / einem lokalen oder anderen Webserver?
- Wird bei fehlender oder ungültiger `version.js` der Fallback `"Stand: unbekannt"` angezeigt?
- Bleibt die Anwendung bei deaktiviertem oder fehlgeschlagenem Hook sowie bei Commit-Abbruch funktionsfähig?

## 6. Abschlussbericht
Dokumentiere nach der Umsetzung kurz:
- Welche Dateien erstellt oder geändert wurden.
- Wie der Hook funktioniert und wie er einmalig aktiviert wird.
- Wie getestet wurde (alle sinnvollen verfügbaren Tests ausführen; nicht ausführbare Tests – z. B. GitHub Pages – ausdrücklich als nicht durchgeführt kennzeichnen).
- Welche Einschränkungen bestehen.