# Plan: Vorlagenauswahl, Tooltips und Sidebar

Dieser Plan beschreibt die geplanten Änderungen. Die Anwendung wird im Rahmen
dieses Dokuments noch nicht geändert. Druckervorschub und der Abstand zwischen
vorgestanzten Rollenetiketten sind ausdrücklich zurückgestellt.

## 1. Vorlagen direkt bei Auswahl laden

- Den Button **„Vorlage laden“** aus der Toolbar entfernen.
- Eine eingebaute Vorlage direkt nach Auswahl im Dropdown laden.
- Die bestehende Validierung und Ladefunktion weiterverwenden:
  - Der aktuelle Entwurf wird ersetzt.
  - Die vorherige Vorlage bleibt über Rückgängig wiederherstellbar.
  - Nach erfolgreichem Laden zum Entwurf und zum Sidebar-Reiter „Etiketten“
    wechseln.
  - Erfolgsmeldung mit Hinweis auf Rückgängig anzeigen.
  - Ungültige Vorlagen mit der bestehenden Fehlermeldung ablehnen; den bisherigen
    Entwurf beibehalten.
- Das Dropdown nach dem Ladeversuch auf „Vorlage auswählen …“ zurücksetzen, damit
  dieselbe Vorlage erneut gewählt werden kann.
- Die leere Platzhalterauswahl löst keinen Ladevorgang aus.
- Nicht mehr benötigte Button-Anbindung und zugehörigen Tooltip entfernen.

Betroffene Dateien:
[index.html](./index.html),
[src/main.js](./src/main.js),
[src/ui/tooltips.js](./src/ui/tooltips.js).

## 2. Sidebar umbenennen und erweitern

Die Sidebar erhält die Reiter:

1. **Etiketten**
2. **Drucker**
3. **Einstellungen**

### Etiketten

- Den bisherigen Reitertitel „Eigenschaften“ in „Etiketten“ umbenennen.
- Die Funktion bleibt unverändert: Bei Auswahl erscheinen die
  Elementeigenschaften, ohne Auswahl die Etiketteneinstellungen.
- Bestehende interne Bezeichner wie `inspector` müssen dafür nicht umbenannt
  werden.

### Einstellungen

- Einen zusätzlichen Reiter mit eigenem Inhaltsbereich ergänzen.
- Die bestehende Sidebar-Umschaltung so erweitern, dass alle drei Bereiche korrekt
  ein- und ausgeblendet und die aktiven Reiter über ARIA gekennzeichnet werden.
- Folgende Tooltip-Einstellungen anbieten:

| Einstellung         | Bedienung                              | Bereich / vorgeschlagener Standard |
| ------------------- | -------------------------------------- | ---------------------------------- |
| Tooltips anzeigen   | Checkbox                               | Aktiviert                          |
| Tooltip-Verzögerung | Synchronisierter Regler und Zahlenfeld | 0–2000 ms; Standard 500 ms         |

- Die Verzögerung ausdrücklich in Millisekunden anzeigen.
- **0 ms bedeutet ohne Wartezeit**, nicht deaktiviert.
- Bei deaktivierten Tooltips die Verzögerungseingaben deaktivieren; den zuletzt
  gewählten Wert erhalten.
- Änderungen wirken sofort und werden über die vorhandenen
  Anwendungseinstellungen im LocalStorage gespeichert.
- Beim Laden älterer Einstellungen fehlende Werte ergänzen. Gespeicherte Werte
  auf gültigen Typ und Wertebereich prüfen.
- Ungültige Eingaben nicht stillschweigend übernehmen, sondern nach dem
  vorhandenen Eingabe- und Fehlermeldungsmuster behandeln.
- Bei Speicherfehlern die vorhandene Speicherwarnung verwenden; keine neue
  separate Persistenz einführen.

Betroffene Dateien:
[index.html](./index.html),
[src/main.js](./src/main.js),
[src/state.js](./src/state.js),
[src/ui/tooltips.js](./src/ui/tooltips.js);
bei Bedarf ein kleines UI-Modul nach dem Muster der vorhandenen Panels.

## 3. Tooltip-Verzögerung und Animation umsetzen

### Anzeigeverhalten

- Die zentrale Tooltip-Steuerung beibehalten; keine separaten Tooltip-Systeme
  für einzelne Bedienelemente einführen.
- Die konfigurierte Wartezeit bei Mauszeiger und Tastaturfokus anwenden.
- Ein Tooltip erscheint nur, wenn das zugehörige Element nach Ablauf der
  Wartezeit noch gültiges Ziel ist.
- Ausstehende Timer bei folgenden Ereignissen abbrechen:
  - Verlassen des Elements oder Fokuswechsel,
  - Klick beziehungsweise Pointerdown,
  - Escape,
  - Scrollen oder Größenänderung des Fensters,
  - Entfernen des Zielelements oder Schließen seines Dialogs,
  - Deaktivieren der Tooltips.
- Bei Zielwechseln darf kein zuvor angeforderter Tooltip nachträglich erscheinen.
- Beim Ändern der Verzögerung einen laufenden Anzeigetimer abbrechen und für ein
  weiterhin gültiges Ziel mit dem neuen Wert starten.
- Beim Deaktivieren einen sichtbaren Tooltip schließen und weitere Anzeigen
  unterbinden.

### Fade-in und Fade-out

- Tooltips sanft ein- und ausblenden; vorgeschlagene Dauer: jeweils **150 ms**.
- Auch den Inhaltswechsel zwischen den Sidebar-Reitern dezent überblenden.
- Die Anzeigeverzögerung und die Animationsdauer bleiben getrennte Größen.
- Beim Ausblenden das Element erst nach Abschluss des Fade-outs aus dem Layout
  nehmen; `hidden` verhindert sonst die Animation.
- Schnelle Wechsel und erneutes Öffnen während des Ausblendens korrekt behandeln.
- Versteckte oder ausblendende Sidebar-Inhalte dürfen keinen Fokus erhalten und
  keine Eingaben abfangen.
- Bei `prefers-reduced-motion: reduce` ohne Animation umschalten.

### Bestehendes Verhalten erhalten

- Tooltip-Positionierung innerhalb des sichtbaren Fensters erhalten.
- Tooltips auch über geöffneten modalen Dialogen korrekt darstellen.
- Bestehende `aria-describedby`-Verweise erhalten und nur die eigene
  Tooltip-Verknüpfung hinzufügen beziehungsweise entfernen.
- Dynamisch erzeugte Bedienelemente weiterhin berücksichtigen.
- Native `title`-Tooltips dürfen beim Abschalten nicht als zweite Anzeige
  übrigbleiben.
- Die bisherige Behandlung von Touch-Eingaben beibehalten.

Betroffene Dateien:
[src/ui/tooltips.js](./src/ui/tooltips.js),
[src/main.js](./src/main.js),
[styles.css](./styles.css).

## 4. Benutzerhilfe und Texte aktualisieren

- Die Vorlagenauswahl als sofortiges Laden beschreiben; Hinweise auf den
  entfernten Button ersetzen.
- In Beschreibungen der Sidebar „Etiketten“ statt des bisherigen Reitertitels
  verwenden. Allgemeine Begriffe wie „Elementeigenschaften“ bleiben bestehen.
- Den Reiter „Einstellungen“, die Tooltip-Abschaltung und den Bereich
  0–2000 ms erläutern.
- Tooltips für den neuen Reiter und seine Eingabefelder ergänzen.
- Hilfetexte in der gemeinsamen Quelle
  [src/data/helpContent.js](./src/data/helpContent.js) ändern.
- Den generierten Hilfeabschnitt der [README.md](./README.md) anschließend mit
  `npm run docs:sync` aktualisieren, nicht von Hand bearbeiten.

## 5. Prüfungen und Abnahmekriterien

### Vorlagenauswahl

- Der Button „Vorlage laden“ ist nicht mehr vorhanden.
- Jede gültige Dropdown-Auswahl lädt die gewählte Vorlage ohne weiteren Klick.
- Rückgängig stellt den vorherigen Entwurf wieder her.
- Dieselbe Vorlage lässt sich erneut auswählen und laden.
- Eine ungültige Vorlage zeigt eine Fehlermeldung und verändert den Entwurf
  nicht.

### Sidebar und Einstellungen

- Die drei Reiter heißen „Etiketten“, „Drucker“ und „Einstellungen“.
- Die vorhandene Elementbearbeitung und Druckerbedienung bleiben erhalten.
- Reiterwechsel, aktive Kennzeichnung und Tastaturfokus funktionieren auch bei
  schnellen Wechseln.
- Regler und Zahlenfeld bleiben synchron.
- Einstellungen bleiben nach einem Neuladen erhalten.
- Bisher gespeicherte Einstellungen ohne Tooltip-Werte funktionieren weiterhin.
- Ungültige Eingaben und Speicherfehler werden nachvollziehbar behandelt.

### Tooltips und Animation

- **0, 500 und 2000 ms** gezielt prüfen: Vor Ablauf einer positiven Wartezeit
  erscheint kein Tooltip; anschließend startet die Einblendung.
- Mauszeiger und Tastaturfokus prüfen.
- Schnelle Zielwechsel, Verlassen vor Ablauf des Timers und entfernte
  Zielelemente prüfen.
- Escape, Klick, Scrollen und Fenstergrößenänderung brechen die Anzeige ab.
- Bei deaktivierten Tooltips erscheinen keine Tooltips; ein bereits sichtbarer
  Tooltip wird geschlossen.
- Fade-in und Fade-out funktionieren ohne Flackern oder veraltete Anzeigen.
- Darstellung in modalen Dialogen und ARIA-Verknüpfungen bleiben korrekt.
- Reduzierte Bewegung deaktiviert die Animationen.

### Validierung

- Wenige gezielte Tests für das neue Verhalten ergänzen, möglichst in vorhandenen
  Testdateien.
- Zuerst die betroffenen Tests ausführen, anschließend `npm test` einschließlich
  Dokumentationsprüfung.
- Abschließend die Oberfläche im Browser prüfen, einschließlich des neuen
  Einstellungsreiters bei schmaler Fensterbreite.
- Kein Build-Schritt oder zusätzliches Framework erforderlich.
