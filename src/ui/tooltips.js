const actions = {
  new: 'Ersetzt die aktuelle Vorlage durch die Startvorlage in der oben gewählten Größe. Mit Strg/Cmd+Z kannst du die vorherige Vorlage zurückholen.',
  import: 'Öffnet die Dateiauswahl für eine JSON-Etikettenvorlage und ersetzt nach erfolgreicher Prüfung die aktuelle Vorlage.',
  export: 'Lädt die aktuelle Etikettenvorlage als JSON-Datei herunter. Datensätze und Kalibrierung sind nicht enthalten. Tastenkürzel: Strg/Cmd+S.',
  undo: 'Macht die letzte Vorlagenänderung rückgängig. Tastenkürzel: Strg/Cmd+Z.',
  redo: 'Stellt eine rückgängig gemachte Vorlagenänderung wieder her. Tastenkürzel: Strg/Cmd+Y oder Strg/Cmd+Shift+Z.',
  duplicate: 'Erstellt Kopien der ausgewählten Elemente und wählt die Kopien aus. Tastenkürzel: Strg/Cmd+D.',
  delete: 'Entfernt die ausgewählten Elemente aus der Vorlage. Mit Rückgängig kannst du sie zurückholen. Tastenkürzel: Entf.',
  group: 'Fasst mindestens zwei ausgewählte Elemente für gemeinsame Auswahl und Bewegung zusammen. Tastenkürzel: Strg/Cmd+G.',
  ungroup: 'Löst die Gruppen der Auswahl auf, ohne Elemente zu löschen. Tastenkürzel: Strg/Cmd+Shift+G.',
  'zoom-in': 'Vergrößert die Bildschirmansicht des Etiketts. Die echte Etikettengröße und der Druck bleiben unverändert.',
  'zoom-out': 'Verkleinert die Bildschirmansicht des Etiketts. Die echte Etikettengröße und der Druck bleiben unverändert.',
  'zoom-fit': 'Passt die Ansicht des gesamten Etiketts an den verfügbaren Arbeitsbereich an, ohne die Vorlage zu verändern.',
  'zoom-cycle': 'Wechselt die Zoomstufe zyklisch zwischen Einpassen (Fit), 100 %, 200 % und 400 %.',
  'record-prev': 'Zeigt den vorherigen Datensatz in der Etikettenvorschau. Die Vorlage und die Serienauswahl bleiben unverändert.',
  'record-next': 'Zeigt den nächsten Datensatz in der Etikettenvorschau. Die Vorlage und die Serienauswahl bleiben unverändert.',
  'open-printer': 'Öffnet den Tab „Drucken“ mit Druckerverbindung, Druckbild-Reglern, Protokoll und Kalibrierung.',
  'quick-print': 'Öffnet den Tab „Drucken“ und druckt das aktuelle Etikett mit dem aktiven Datensatz.',
  'more-import': 'Öffnet die Dateiauswahl für eine JSON-Etikettenvorlage.',
  'more-export': 'Lädt die aktuelle Etikettenvorlage als JSON-Datei herunter.',
  'more-printer': 'Öffnet die Druckeransicht zum Verbinden und Status prüfen.',
  'more-install': 'Öffnet den Installationsdialog für BetterNiimBlue.',
  'more-help': 'Öffnet die ausführliche Anleitung als Overlay.',
  'open-gallery': 'Öffnet die Vorlagen-Galerie mit Live-Vorschauen, Filtern und deinen lokal gespeicherten Vorlagen.',
  'more-gallery': 'Öffnet die Vorlagen-Galerie mit Live-Vorschauen und eigenen Vorlagen.',
  'open-symbols': 'Öffnet die eingebaute Piktogramm- und Symbolbibliothek.',
  'import-svg': 'Wählt eine lokale Vektor-SVG-Datei aus, prüft sie sicherheitsgerichtet und fügt sie als 1-Bit-Grafik ein.',
};
const buttons = {
  Duplizieren: actions.duplicate, Löschen: actions.delete, Gruppieren: actions.group,
  'Gruppierung lösen': actions.ungroup,
  '⤒ Vorn': 'Legt die Auswahl vor alle anderen Elemente. Sie kann diese dadurch verdecken.',
  '↑': 'Verschiebt die Auswahl um eine Ebene nach vorn, sodass sie näher am Vordergrund liegt.',
  '↓': 'Verschiebt die Auswahl um eine Ebene nach hinten, sodass andere Elemente sie verdecken können.',
  '⤓ Hinten': 'Legt die Auswahl hinter alle anderen Elemente. Diese können sie dadurch verdecken.',
  'Alle': 'Wählt alle Etiketten der Serie für PNG-Export und Druck aus. Kopienzahlen bleiben erhalten.',
  'Keine': 'Hebt die Auswahl aller Serienetiketten auf. Datensätze werden nicht gelöscht.',
  'PNG exportieren': 'Lädt einen PNG-Kontaktbogen der ausgewählten Etiketten herunter, bei großen Serien mehrere Dateien. Druck-Kopienzahlen vervielfachen die PNG-Vorschau nicht.',
  'Ausgewählte drucken': 'Startet einen Druckauftrag für die in der Serie ausgewählten Etiketten mit ihren Kopienzahlen. Ein Drucker muss verbunden oder automatisch erreichbar sein.',
  'Aktuelles Etikett drucken': 'Druckt das aktuelle Etikett mit dem aktiven Datensatz und der hier eingestellten Kopienzahl. Ein Drucker muss verbunden oder automatisch erreichbar sein.',
  'Daten importieren (CSV/TSV/JSON) …': 'Öffnet eine Datensatzdatei. JSON-Listen werden direkt übernommen; bei CSV/TSV prüfst du zuerst die Spalten-Zuordnung.',
  'Eingefügtes übernehmen': 'Importiert den Inhalt des Datenfeldes als Tabelle oder JSON-Liste. Tabellen werden erst nach Bestätigung der Spalten-Zuordnung übernommen.',
  'Datensätze leeren': 'Entfernt alle importierten Datensätze und die offene Spalten-Zuordnung. Die Etikettenvorlage bleibt erhalten.',
  'Bluetooth verbinden': 'Öffnet die Bluetooth-Geräteauswahl des Browsers. Wähle den eingeschalteten NIIMBOT und erlaube den Zugriff.',
  'Diagnose aktualisieren': 'Liest die Bluetooth-Verfügbarkeit und Browser-Freigaben erneut aus und vergleicht sie mit dem gespeicherten Gerät.',
  'USB (Seriell) verbinden': 'Öffnet die Auswahl eines seriellen Anschlusses für einen per Kabel angeschlossenen Drucker. Browser und Gerät müssen Web Serial unterstützen.',
  'Jetzt wiederverbinden': 'Versucht sofort, den gespeicherten Bluetooth-Drucker wieder zu erreichen, ohne eine neue Geräteauswahl zu öffnen.',
  'Trennen': 'Beendet die Druckerverbindung und pausiert die automatische Bluetooth-Verbindung für diese Sitzung. Das gespeicherte Gerät bleibt erhalten.',
  'Vergessen': 'Entfernt das lokal gespeicherte Bluetooth-Gerät. Für eine spätere automatische Verbindung musst du es erneut koppeln.',
  'Testdruck': 'Startet den Druck einer Kalibrierungsseite mit dem aktuellen Profil. Prüfe daran Position, Drehung und Größe.',
  'Testbild anzeigen': 'Blendet die Kalibrierungsvorschau ein oder aus. Es wird kein Papier bedruckt.',
  'Zurücksetzen': 'Setzt nur das aktuelle Kalibrierungsprofil auf Versatz und Drehung 0 sowie Skalierung 1 zurück. Die Vorlage bleibt unverändert.',
  'Pause': 'Pausiert den Druckauftrag nach der laufenden Seite. Bereits gesendete Etiketten werden nicht zurückgenommen.',
  'Fortsetzen': 'Druckt die noch wartenden Seiten des aktuellen Auftrags weiter. Bereits erledigte Seiten werden nicht erneut gedruckt.',
  'Ab nächstem Etikett fortsetzen': 'Setzt den Auftrag mit den noch wartenden Seiten fort. Fehlgeschlagene Seiten werden dabei übersprungen.',
  'Fehlgeschlagenes Etikett wiederholen': 'Versucht die fehlgeschlagenen Seiten dieses Auftrags erneut zu drucken. Prüfe zuvor Fehler, Verbindung und Papier, um doppelte Drucke zu vermeiden.',
  '↻': 'Druckt genau diese Protokollseite erneut. Prüfe, ob sie bereits auf Papier ausgegeben wurde, um doppelte Etiketten zu vermeiden.',
  'Entwurf umrechnen': 'Skaliert den Entwurf auf die Etikettengröße der berechneten Anordnung und übernimmt diese. Mit Rückgängig kommst du zum vorherigen Entwurf zurück.',
  'Auf Trägergröße hochskalieren': 'Vergrößert den Entwurf proportional auf die Trägerfläche und wechselt zu einem Etikett pro Druckseite. Mit Rückgängig kannst du das zurücknehmen.',
  'Schließen': 'Schließt dieses Fenster und kehrt zur bisherigen Ansicht zurück. Deine Vorlage bleibt unverändert.',
  Vorlagen: 'Öffnet die Vorlagen-Galerie mit Live-Vorschauen, Formatfiltern und eigenen Vorlagen.',
  'Symbol einfügen': 'Öffnet die Piktogramm- und Symbolbibliothek, um ein monochromes Symbol einzufügen.',
  'SVG importieren': 'Öffnet die Dateiauswahl für eine lokale Vektor-SVG-Datei (.svg). Rasterbilder werden nicht unterstützt.',
  'Aktuelle Vorlage speichern': 'Speichert die aktuelle Vorlage unter dem eingegebenen Namen lokal im Browser (ohne Datensätze oder Kalibrierung).',
  'Weißer Hintergrund': 'Zeigt die Symbole schwarz auf weißem Hintergrund und fügt sie normal ein.',
  'Schwarzer Hintergrund': 'Zeigt die Symbole weiß auf schwarzem Hintergrund und fügt sie invertiert ein.',
  Laden: 'Lädt diese Vorlage in den Editor und ersetzt den aktuellen Entwurf. Mit Rückgängig kannst du ihn zurückholen.',
  Überschreiben: 'Ersetzt die bereits gespeicherte eigene Vorlage gleichen Namens durch die aktuelle Vorlage.',
  'Wirklich löschen?': 'Entfernt diese eigene Vorlage dauerhaft aus dem lokalen Browserspeicher.',
  'Breite füllen': 'Passt die Breite (bzw. bei Linien die Endpunkte) der Auswahl an den linken und rechten Etikettenrand an. Gesperrte Elemente bleiben unverändert.',
  'Höhe füllen': 'Passt die Höhe (bzw. bei Linien die Endpunkte) der Auswahl an den oberen und unteren Etikettenrand an. Gesperrte Elemente bleiben unverändert.',
};
const fields = {
  x: 'Legt die horizontale Position ab dem linken Etikettenrand in Millimetern fest.',
  y: 'Legt die vertikale Position ab dem oberen Etikettenrand in Millimetern fest.',
  w: 'Ändert die Breite des ausgewählten Elements in Millimetern, nicht die Etikettengröße.',
  h: 'Ändert die Höhe des ausgewählten Elements in Millimetern, nicht die Etikettengröße.',
  widthMm: 'Ändert die Breite des gesamten Etiketts in Millimetern. Prüfe danach, ob alle Elemente noch auf das Etikett passen.',
  heightMm: 'Ändert die Höhe des gesamten Etiketts in Millimetern. Prüfe danach, ob alle Elemente noch auf das Etikett passen.',
  x1: 'Ändert die horizontale Position des ersten Linienendpunkts in Millimetern.',
  y1: 'Ändert die vertikale Position des ersten Linienendpunkts in Millimetern.',
  x2: 'Ändert die horizontale Position des zweiten Linienendpunkts in Millimetern.',
  y2: 'Ändert die vertikale Position des zweiten Linienendpunkts in Millimetern.',
  value: 'Bearbeitet den Text beziehungsweise den zu codierenden Inhalt. Platzhalter wie {{name}} werden durch Felder des aktiven Datensatzes ersetzt.',
  fontSizePt: 'Ändert die Schriftgröße in Punkt. Bei Überlauf „Verkleinern“ kann die tatsächliche Schrift kleiner ausfallen.',
  fontWeight: 'Wählt normale oder fette Schrift für das ausgewählte Textelement.',
  fontFamily: 'Wählt die Schriftart des Textelements. Die Schrift muss im Browser verfügbar sein; prüfe das Druckbild nach einem Wechsel.',
  align: 'Richtet den Text innerhalb seines Bereichs links, mittig oder rechts aus.',
  verticalAlign: 'Richtet den Text innerhalb seines Bereichs oben, mittig oder unten aus.',
  lineHeight: 'Ändert den Zeilenabstand als Faktor der Schriftgröße. Größere Werte lassen mehr Platz zwischen den Zeilen.',
  overflow: 'Bestimmt das Verhalten bei zu langem Text: Schrift verkleinern, auf Zeilen umbrechen, abschneiden oder vor Überlauf warnen.',
  cornerRadiusMm: 'Ändert die Rundung der Ecken des Etiketts beziehungsweise des ausgewählten Rechtecks in Millimetern.',
  strokeWidthMm: 'Ändert die Dicke der Linie beziehungsweise des Rechteckrahmens in Millimetern.',
  strokeAlign: 'Legt die Kontur innerhalb, mittig auf oder außerhalb der Begrenzung des Elements an.',
  fill: 'Wählt keine, schwarze oder weiße Füllung. Weiß kann darunterliegende Elemente verdecken; keine Füllung lässt sie sichtbar.',
  lineStyle: 'Wählt durchgezogene, gestrichelte oder gepunktete Konturen für Linien, Rechtecke und Ellipsen. Vorschau und Druck verwenden dieselben Muster.',
  errorCorrection: 'Wählt die QR-Fehlerkorrektur. Höhere Stufen vertragen mehr Beschädigung, brauchen aber bei gleichem Inhalt mehr Platz.',
  quietZoneModules: 'Legt den freien Rand des Codes in Modulbreiten fest. Eine zu kleine Ruhezone kann das Scannen verhindern.',
  showText: 'Blendet den Barcode-Inhalt zusätzlich als lesbaren Text ein oder aus.',
  locked: 'Sperrt oder entsperrt die Auswahl für Verschieben und Skalieren. Eigenschaften lassen sich weiterhin bearbeiten.',
  dpi: 'Legt die Druckauflösung für die Umrechnung von Millimetern in Pixel fest. Verwende die Auflösung deines Druckers.',
  density: 'Stellt die Druckintensität am Gerät zwischen 1 und 5 ein. Ein höherer Wert druckt kräftiger, ändert aber nicht die Vorschaufarbe.',
  'density-range': 'Regler für die Druckintensität am Gerät (1–5). Ein höherer Wert druckt kräftiger.',
  threshold: 'Legt die Helligkeitsschwelle für die Schwarz-Weiß-Umrechnung fest (1–254). Höhere Werte machen mehr Pixel schwarz.',
  'threshold-range': 'Regler für die Helligkeitsschwelle (1–254). Höhere Werte machen mehr Pixel schwarz.',
  'sim-threshold': 'Passt die Schwarz-Weiß-Schwelle (1–254) live direkt in der Drucksimulation an.',
  invert: 'Invertiert die Schwarz-Weiß-Ausgabe dieser SVG-Grafik (Schwarz und Weiß werden getauscht).',
  btAutoConnect: 'Aktiviert oder deaktiviert automatische Verbindung und Wiederverbindung des gespeicherten Bluetooth-Druckers. Zuerst einmal manuell koppeln; nach Neuladen können experimentelle Browserfunktionen nötig sein.',
  btDiagnostics: 'Zeigt die zuletzt erstellte Bluetooth-Diagnose zum Kopieren. Geräte-IDs, Gerätenamen und Browserdaten vor dem Weitergeben prüfen.',
  taskType: 'Überschreibt die Druckaufgabe des Geräts. „Automatisch“ nutzt die Erkennung; eine falsche manuelle Aufgabe kann den Druck verhindern.',
  printDirection: 'Überschreibt die Druckrichtung. „Automatisch“ verwendet die Geräteerkennung. Nur bei bekanntem Bedarf manuell ändern.',
  printheadPx: 'Überschreibt die Druckkopfbreite in Pixeln. Leer verwendet die Erkennung oder Modellvorgaben. Zu breite Etiketten werden beim Druck mittig beschnitten.',
  offsetXMm: 'Verschiebt das Druckbild horizontal in Millimetern. Ändert nur das lokale Kalibrierungsprofil, nicht die Vorlage.',
  offsetYMm: 'Verschiebt das Druckbild vertikal in Millimetern. Ändert nur das lokale Kalibrierungsprofil, nicht die Vorlage.',
  rotationDeg: 'Dreht das Druckbild um den angegebenen Winkel in Grad. Prüfe die Korrektur mit einem Testdruck.',
  scaleX: 'Streckt oder staucht das Druckbild horizontal. 1 bedeutet unverändert, zum Beispiel 1,01 entspricht 1 % größer.',
  scaleY: 'Streckt oder staucht das Druckbild vertikal. 1 bedeutet unverändert, zum Beispiel 0,99 entspricht 1 % kleiner.',
  copies: 'Legt fest, wie oft das aktuelle Etikett gedruckt wird (1–999). Die Kopienzahlen der Serienkarten sind davon unabhängig.',
  'layout-mode': 'Wählt, ob jede Druckseite ein Etikett trägt oder mehrere Etiketten auf einer Trägerfläche angeordnet werden.',
  'layout-carrierWidthMm': 'Legt die Breite der gesamten Trägerfläche in Millimetern fest, auf der die Etiketten angeordnet werden.',
  'layout-carrierHeightMm': 'Legt die Höhe der gesamten Trägerfläche in Millimetern fest, auf der die Etiketten angeordnet werden.',
  'layout-count': 'Legt fest, wie viele Etiketten (1–5) auf die Trägerfläche kommen. Reihen, Spalten und Etikettengröße werden dazu passend berechnet.',
  'layout-rotation': 'Dreht die Etiketten auf der Trägerfläche um 0° oder 90°. Bei „Auto“ bestimmt die Anordnungsberechnung die Drehung.',
  'layout-rows': 'Legt die Anzahl der Etikettenreihen auf der Trägerfläche fest.',
  'layout-columns': 'Legt die Anzahl der Etikettenspalten auf der Trägerfläche fest.',
  'layout-gapXmm': 'Legt den horizontalen Abstand zwischen den Etiketten auf der Trägerfläche in Millimetern fest.',
  'layout-gapYmm': 'Legt den vertikalen Abstand zwischen den Etiketten auf der Trägerfläche in Millimetern fest.',
  'layout-margin-top': 'Legt den freien Rand am oberen Rand der Trägerfläche in Millimetern fest.',
  'layout-margin-right': 'Legt den freien Rand am rechten Rand der Trägerfläche in Millimetern fest.',
  'layout-margin-bottom': 'Legt den freien Rand am unteren Rand der Trägerfläche in Millimetern fest.',
  'layout-margin-left': 'Legt den freien Rand am linken Rand der Trägerfläche in Millimetern fest.',
  'layout-showGuides': 'Blendet Trennlinien zwischen den Etiketten in der Vorschau der Trägerfläche ein oder aus. Sie werden nicht mitgedruckt.',
  'tooltip-delay': 'Legt fest, wie lange in Millisekunden nach Mauszeiger oder Tastaturfokus gewartet wird. 0 ms zeigt sofort ohne Wartezeit; gültig sind 0 bis 2000 ms.',
};
const labels = {
  'Vorschau': 'Wechselt die Serienvorschau zwischen farbunabhängigem Layout und schwarz-weißer 1-Bit-Simulation. Der PNG-Export verwendet diesen Modus.',
  'PNG-Spalten': 'Legt die Anzahl der Spalten des PNG-Kontaktbogens fest (1–12). Die Etiketten selbst werden nicht verändert.',
  'Trennzeichen': 'Wählt das Trennzeichen der Tabelle oder lässt es automatisch erkennen. Die Spalten-Zuordnung wird dabei neu ermittelt; prüfe sie erneut.',
  'Erste Zeile ist Kopfzeile': 'Legt fest, ob die erste Tabellenzeile Spaltennamen enthält oder als Datensatz importiert wird. Die Zuordnung wird neu ermittelt.',
  'Kalibrierung anwenden': 'Schaltet das gespeicherte Kalibrierungsprofil in der Drucksimulation ein oder aus. Das Profil selbst wird nicht geändert.',
};
export const tooltipSelector = 'button, a[href], input:not([type="hidden"]):not([type="file"]), select, textarea, [data-hit], [data-handle], .editor-svg, .toast';

export function tooltipText(node) {
  const { dataset = {} } = node;
  if (dataset.action) return actions[dataset.action];
  if (dataset.tooltip) return dataset.tooltip;
  if (dataset.add) {
    const type = {
      text: 'ein Textelement', rect: 'ein Rechteck', ellipse: 'eine Ellipse', line: 'eine Linie',
      qr: 'einen QR-Code', barcode: 'einen Code-128-Barcode',
    }[dataset.add];
    return `Fügt ${type} zur Vorlage hinzu und wählt das Element aus. Rechts kannst du seine Eigenschaften bearbeiten.`;
  }
  if (dataset.view) return {
    edit: 'Öffnet den Entwurf zum Auswählen, Verschieben und Bearbeiten der Etikettenelemente.',
    sim: 'Zeigt das schwarz-weiße Druckbild mit Kalibrierung und gegebenenfalls grau markiertem Druckkopfbeschnitt. Es wird noch nicht gedruckt.',
    batch: 'Öffnet Datenimport, Spalten-Zuordnung und Serienvorschauen für Auswahl, PNG-Kontaktbogen und Seriendruck.',
  }[dataset.view];
  if (dataset.panel) return {
    element: 'Zeigt die Eigenschaften des ausgewählten Elements sowie Ebenen-Aktionen.',
    label: 'Öffnet Etikettengröße, Ränder, Auflösung, Presets und die Trägeranordnung für Mehrfachetiketten.',
    printer: 'Öffnet Druckerverbindung, Druckaktionen, Dichte/Schwelle, Job-Protokoll und Kalibrierung.',
    settings: 'Öffnet Darstellung, Tooltips sowie Hardware-Vorgaben und Bluetooth-Diagnose.',
    inspector: 'Zeigt Eigenschaften der Auswahl. Ohne Auswahl kannst du Etikettengröße, Ränder, Auflösung und Druckwerte bearbeiten.',
  }[dataset.panel];
  if (dataset.handle) return 'Ziehe diesen Griff, um die Größe des Elements oder einen Linienendpunkt zu ändern. Alt deaktiviert dabei das Einrasten.';
  if (dataset.hit) return node.classList.contains('locked')
    ? 'Wählt dieses gesperrte Element aus. Verschieben und Skalieren sind gesperrt; Eigenschaften lassen sich weiterhin bearbeiten.'
    : 'Klicken wählt dieses Element, Ziehen verschiebt es. Shift/Strg/Cmd-Klick ändert die Mehrfachauswahl, Alt-Klick wählt ein Gruppenmitglied einzeln. Doppelklick öffnet bei Text und Codes den Inhalt.';
  if (node.classList.contains('editor-svg')) return 'Ein Klick auf die freie Fläche hebt die Auswahl auf. Rechts erscheinen dann die Etiketteneinstellungen.';
  if (node.classList.contains('toast')) return 'Schließt diese Meldung sofort. Sie verschwindet sonst nach einigen Sekunden automatisch.';
  if (node.id === 'theme-toggle') return `${document.documentElement.dataset.theme === 'dark' ? 'Aktiviert den Hellmodus' : 'Aktiviert den Dunkelmodus'}. Speichert die Darstellung in diesem Browser; Etikett und Druckbild bleiben unverändert.`;
  if (node.id === 'help-toggle') return 'Öffnet die ausführliche Anleitung als Overlay. Die Vorlage bleibt unverändert; Schließen oder Escape führt zurück.';
  if (node.id === 'pwa-install') return 'Versucht, BetterNiimBlue als installierbare App zu öffnen. Wenn der Browser keinen nativen Dialog anbietet, zeigt die App browsergerechte Installationshinweise.';
  if (node.id === 'preset') return 'Wählt die Größe für die nächste neue Vorlage. Erst „Neu“ wendet sie an; die aktuelle Vorlage bleibt bis dahin unverändert.';
  if (node.id === 'built-in-template') return 'Wählt eine eingebaute Vorlage für einen einzelnen oder einen doppelten Etikettenträger. Die Auswahl lädt sie sofort und ersetzt den Entwurf; Rückgängig stellt ihn wieder her.';
  if (node.id === 'theme-setting') return 'Wählt das Farbschema: Systemstandard, Hellmodus oder Dunkelmodus.';
  if (node.id === 'tooltips-enabled') return 'Aktiviert oder deaktiviert sämtliche Tooltips. Die gewählte Verzögerung bleibt erhalten.';
  if (node.id === 'tooltip-delay-range') return 'Stellt die Tooltip-Verzögerung auf 0 bis 2000 Millisekunden ein. 0 ms bedeutet ohne Wartezeit.';
  if (node.id === 'grid') return 'Wählt die Rasterweite für das Einrasten beim Verschieben und Skalieren. „aus“ deaktiviert das Raster.';
  if (node.id === 'guides') return 'Aktiviert oder deaktiviert Hilfslinien und das Einrasten an Kanten, Mittelpunkten und Etikettenrändern.';
  if (node.id === 'rulers') return 'Blendet Millimeter-Lineale am oberen und linken Rand der Entwurfsansicht ein oder aus. Sie werden weder exportiert noch gedruckt.';
  if (node.id === 'split-toggle') return 'Zeigt Entwurf und 1-Bit-Drucksimulation gleichzeitig nebeneinander an.';
  if (node.id === 'sidebar-collapse') return 'Klappt die rechte Seitenleiste ein, um mehr Platz für das Etikett zu gewinnen.';
  if (node.id === 'sidebar-expand') return 'Blendet die rechte Seitenleiste wieder ein.';
  if (node.matches('#mobile-nav button[data-mobile]')) return {
    canvas: 'Zeigt die Etiketten-Arbeitsfläche.',
    element: 'Öffnet die Eigenschaften des ausgewählten Elements.',
    label: 'Öffnet Etikettengröße, Ränder, Auflösung und Trägeranordnung.',
    printer: 'Öffnet Druckerverbindung, Druckaktionen und Kalibrierung.',
    batch: 'Öffnet Datenimport, Serienvorschau und Kontaktbogen.',
    settings: 'Öffnet Darstellung, Tooltips und Diagnose.',
  }[dataset.mobile];
  if (node.matches('.batch-search')) return 'Filtert die angezeigten Serienkarten nach Text oder Datensatznummer. Die Auswahl für den Druck bleibt unverändert.';
  if (node.matches('[data-gallery-filter]')) return {
    all: 'Zeigt alle Standard- und eigenen Vorlagen an.',
    single: 'Zeigt nur Einzel-Vorlagen im Format 50 × 30 mm.',
    double: 'Zeigt nur Doppel-Vorlagen im Format 2 × 25 × 30 mm.',
    user: 'Zeigt nur deine lokal im Browser gespeicherten eigenen Vorlagen.',
  }[dataset.galleryFilter];
  if (node.matches('.filter-chip')) return {
    all: 'Zeigt alle Datensätze in der Serienvorschau an.',
    selected: 'Zeigt nur für den Druck ausgewählte Datensätze in der Vorschau an.',
    warnings: 'Zeigt nur Datensätze mit Warnungen (z. B. Überlauf oder fehlende Felder) an.',
  }[dataset.filter];
  if (node.matches('.toast-action')) return 'Macht die letzte Änderung sofort rückgängig.';
  if (node.matches('.preset-row button')) return `Setzt die Etikettengröße sofort auf ${node.textContent.trim()}.`;
  if (node.matches('.picker-search')) return 'Filtert die Symbole nach Name oder Suchbegriff.';
  if (node.matches('.symbol-tile')) return node.getAttribute('aria-label') || 'Fügt dieses Symbol in die Vorlage ein.';
  if (node.matches('.gallery-save-name')) return 'Vergib einen Namen für die aktuelle Vorlage. Ein bestehender Name kann nach Rückfrage überschrieben werden.';
  if (node.matches('.gallery-preview-btn')) return node.getAttribute('aria-label') || 'Lädt diese Vorlage in den Editor.';
  if (node.matches('.menu-item')) {
    const labelText = node.textContent.trim();
    if (labelText === 'Vorlagen-Galerie …') return actions['open-gallery'];
    return labelText.startsWith('Neu:')
      ? `Erstellt eine neue Vorlage im Format ${labelText.slice(4).trim()}. Mit Rückgängig holst du die vorherige zurück.`
      : `Lädt die eingebaute Vorlage „${labelText}“ und ersetzt den aktuellen Entwurf.`;
  }
  if (node.matches('a.repo-link')) return 'Öffnet das GitHub-Repository in einem neuen Tab. Dort findest du README, JSON-Format, Quellcode und die Möglichkeit, Probleme zu melden.';
  if (node.name?.startsWith('margin-')) return 'Ändert diesen Etikettenrand in Millimetern. Er dient als Orientierung und Ausrichtungsziel, verschiebt aber keine Elemente automatisch.';
  if (fields[node.name]) return fields[node.name];
  if (dataset.field) return `Ordnet dem Platzhalter {{${dataset.field}}} eine Tabellenspalte zu. „Nicht zuordnen“ lässt ihn leer; erst „Datensätze übernehmen“ bestätigt den Import.`;
  if (node.classList.contains('preview')) return 'Öffnet dieses Etikett mit seinem Datensatz im Entwurf. Seine Auswahl für den Seriendruck bleibt unverändert.';
  if (node.closest('.card') && node.tagName === 'INPUT') return node.type === 'checkbox'
    ? 'Wählt dieses Etikett für PNG-Export und Seriendruck aus oder ab. Der Datensatz wird nicht gelöscht.'
    : 'Legt die Druck-Kopienzahl dieses Serienetiketts fest (1–999). Der PNG-Kontaktbogen zeigt es weiterhin nur einmal.';
  const text = node.textContent.trim().replace(/\s+/g, ' ');
  if (buttons[text]) return buttons[text];
  if (/^\d+ Datensätze übernehmen$/.test(text)) return 'Bestätigt die Spalten-Zuordnung und ersetzt die bisherigen Datensätze durch die importierten Tabellenzeilen.';
  if (/^Auf \d+ dpi umstellen$/.test(text)) return 'Übernimmt die vom Drucker gemeldete Auflösung in die Vorlage. Prüfe danach Simulation und Codegrößen.';
  if (text === 'Abbrechen') return node.closest('.job')
    ? 'Beendet den laufenden Druckauftrag so bald wie möglich. Bereits übertragene oder gedruckte Etiketten lassen sich nicht zurückholen.'
    : 'Verwirft die offene Tabellen-Zuordnung, ohne die bisher übernommenen Datensätze zu ändern.';
  const label = node.closest('label')?.textContent.trim().replace(/\s+/g, ' ');
  for (const [key, explanation] of Object.entries(labels)) {
    if (label?.startsWith(key)) return explanation;
  }
  if (node.tagName === 'TEXTAREA' && node.closest('.import')) return 'Füge eine CSV-/TSV-Tabelle, zum Beispiel aus Excel, oder ein JSON-Array ein. „Eingefügtes übernehmen“ startet anschließend den Import.';
  return node.getAttribute('data-tooltip') || node.getAttribute('title');
}

export function initTooltips(store) {
  const tip = document.createElement('div');
  tip.id = 'control-tooltip';
  tip.className = 'control-tooltip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.append(tip);
  let active = null;
  let pending = null;
  let timer = null;
  let fadeTimer = null;
  let tipGeneration = 0;
  const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const enabled = () => store?.state.settings.tooltipsEnabled !== false;
  const delay = () => Math.max(0, Math.min(2000, store?.state.settings.tooltipDelayMs ?? 500));

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  function detachDescription() {
    if (!active) return;
    const ids = (active.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== tip.id);
    if (ids.length) active.setAttribute('aria-describedby', ids.join(' '));
    else active.removeAttribute('aria-describedby');
  }

  function hide() {
    clearTimer();
    pending = null;
    if (fadeTimer) clearTimeout(fadeTimer);
    fadeTimer = null;
    tipGeneration++;
    detachDescription();
    active = null;
    if (reducedMotion()) {
      tip.hidden = true;
      tip.classList.remove('is-visible');
      return;
    }
    tip.classList.remove('is-visible');
    fadeTimer = setTimeout(() => {
      tip.hidden = true;
      fadeTimer = null;
    }, 150);
  }
  function annotate(root) {
    const nodes = [...root.querySelectorAll(tooltipSelector)];
    if (root.matches?.(tooltipSelector)) nodes.unshift(root);
    for (const node of nodes) {
      const text = tooltipText(node);
      if (!text) {
        console.warn('Hilfetext fehlt für Bedienelement:', node);
        continue;
      }
      const existingTitle = node.getAttribute('title');
      if (
        existingTitle
        && !node.getAttribute('aria-label')
        && !node.getAttribute('aria-labelledby')
        && !/[A-Za-zÄÖÜäöüß0-9]/.test(node.textContent || '')
      ) {
        node.setAttribute('aria-label', existingTitle);
      }
      node.setAttribute('data-tooltip', text);
      node.removeAttribute('title');
      if (node === active) tip.textContent = text;
    }
  }
  function show(node) {
    clearTimer();
    if (fadeTimer) clearTimeout(fadeTimer);
    fadeTimer = null;
    if (active || !tip.hidden) {
      detachDescription();
      active = null;
      tip.classList.remove('is-visible');
      tip.hidden = true;
    }
    pending = node;
    if (!enabled() || !node || !node.isConnected) {
      hide();
      return;
    }
    const text = tooltipText(node);
    if (!text) {
      hide();
      return;
    }
    detachDescription();
    active = null;
    const generation = ++tipGeneration;
    const request = () => {
      if (generation !== tipGeneration || pending !== node || !enabled() || !node.isConnected) return;
      tipGeneration++;
      active = node;
      pending = null;
      tip.textContent = text;
      const descriptions = node.getAttribute('aria-describedby');
      node.setAttribute('aria-describedby', [descriptions, tip.id].filter(Boolean).join(' '));
      (node.closest('dialog[open]') || document.body).append(tip);
      tip.hidden = false;
      tip.classList.remove('is-visible');
      const rect = node.getBoundingClientRect();
      const left = Math.max(8, Math.min(rect.left, innerWidth - tip.offsetWidth - 8));
      const top = rect.bottom + 8 + tip.offsetHeight <= innerHeight - 8
        ? rect.bottom + 8 : Math.max(8, rect.top - tip.offsetHeight - 8);
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
      if (!reducedMotion()) requestAnimationFrame(() => {
        if (active === node && !tip.hidden) tip.classList.add('is-visible');
      });
      else tip.classList.add('is-visible');
    };
    const start = () => {
      if (delay() === 0) request();
      else timer = setTimeout(request, delay());
    };
    start();
  }
  const target = (event) => event.target.closest?.(tooltipSelector);
  document.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch' || event.buttons) return;
    const node = target(event);
    if (node !== active) show(node);
  });
  document.addEventListener('pointerout', (event) => {
    const node = target(event);
    if (node && (!event.relatedTarget || !node.contains(event.relatedTarget))) hide();
  });
  document.addEventListener('focusin', (event) => show(target(event)));
  document.addEventListener('focusout', hide);
  document.addEventListener('pointerdown', hide);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') hide(); }, true);
  document.addEventListener('scroll', hide, true);
  window.addEventListener('resize', hide);
  if (store) store.subscribe((reason) => {
    if (reason !== 'settings') return;
    const targetNode = active || pending || document.activeElement?.closest?.(tooltipSelector);
    if (!enabled()) hide();
    else if (targetNode) show(targetNode);
  });
  annotate(document.body);
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') annotate(mutation.target);
      else for (const node of mutation.addedNodes) {
        if (node.nodeType === 1 && node !== tip) annotate(node);
      }
    }
    if (active && (!active.isConnected || active.closest('dialog:not([open])'))) hide();
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['title'] });
}
