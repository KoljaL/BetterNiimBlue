/** Shared user documentation for the in-app help and the generated README section. */
// Blocks are paragraphs or lists of inline text and explicitly marked UI action names.
export const helpSections = [
  {
    "id": "start",
    "title": "Schnellstart und Orientierung",
    "blocks": [
      {
        "type": "paragraph",
        "content": [
          "BetterNiimBlue gestaltet Etiketten für NIIMBOT-Drucker direkt im Browser. Starte die App über einen lokalen Webserver und öffne sie in Chrome oder Edge unter localhost oder über HTTPS."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Eine direkt geöffnete HTML-Datei (file://) funktioniert wegen der ES-Module nicht. Safari und Firefox unterstützen die benötigten Druckerschnittstellen nicht."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Wähle oben eine Etikettengröße und klicke auf ",
          {
            "type": "action",
            "text": "Neu"
          },
          ". Die Größe wird erst beim Anlegen der Startvorlage mit Beispielelementen angewendet; die aktuelle Vorlage wird ersetzt, lässt sich aber mit ",
          {
            "type": "action",
            "text": "Rückgängig"
          },
          " zurückholen."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Passe die Beispiele an oder füge Text, Rechtecke, Ellipsen, Linien, QR-Codes, Code-128-Barcodes, Symbole oder SVG-Grafiken hinzu."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Über ",
          {
            "type": "action",
            "text": "Vorlagen"
          },
          " in der Kopfleiste (oder ",
          {
            "type": "action",
            "text": "Vorlagen-Galerie …"
          },
          " im Menü) öffnest du die Vorlagen-Galerie mit Live-Vorschauen, Formatfiltern (",
          {
            "type": "action",
            "text": "Alle"
          },
          ", „50 × 30“, „2 × 25 × 30“, „Eigene“) und der Möglichkeit, die aktuelle Vorlage lokal im Browser zu speichern."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Vorhandene Namen lassen sich nach Rückfrage überschreiben; einzelne eigene Vorlagen können direkt in der Galerie gelöscht werden. ",
          {
            "type": "action",
            "text": "Vorlage auswählen"
          },
          " im Menü lädt eingebaute Entwürfe weiterhin sofort."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Doppelvorlagen verwenden den Mehrfachmodus: Für zwei gleiche Etiketten die Kopienzahl auf 2 setzen; alternativ zwei Datensätze drucken. Ein einzelnes Etikett lässt den zweiten Platz leer."
        ]
      },
      {
        "type": "paragraph",
        "content": ["Die Arbeitsbereiche im Überblick:"]
      },
      {
        "type": "list",
        "items": [
          [{ "type": "action", "text": "Entwurf" }, " zeigt den bearbeitbaren Arbeitsbereich mit ein- und ausblendbaren Millimeter-Linealen."],
          [{ "type": "action", "text": "Drucksimulation" }, " zeigt das schwarz-weiße Druckbild."],
          [{ "type": "action", "text": "Serie" }, " verwaltet Datensätze und ihre Vorschauen."],
          ["Rechts findest du unter ", { "type": "action", "text": "Element" }, " die Auswahl-Eigenschaften und unter ", { "type": "action", "text": "Etikett" }, " die Etiketteneinstellungen und Ebenenliste."],
          [{ "type": "action", "text": "Drucken" }, " enthält Verbindung, Druckaufträge und Kalibrierung; ", { "type": "action", "text": "Einstellungen" }, " enthält Darstellung und Tooltip-Anzeige."]
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Hilfe"
          },
          " links neben dem Hell-/Dunkel-Symbol öffnet diese Anleitung. Schließe sie mit ",
          {
            "type": "action",
            "text": "Schließen"
          },
          ", Escape oder einem Klick auf den abgedunkelten Hintergrund."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Tooltips erklären Bedienelemente beim Darüberfahren oder beim Tastaturfokus. Escape blendet einen Tooltip aus."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Das Hell-/Dunkel-Symbol speichert die Darstellung lokal, verändert aber weder Etikett noch Druckbild."
        ]
      }
    ]
  },
  {
    "id": "files",
    "title": "Vorlagen, Datensätze und sichere Speicherung",
    "blocks": [
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Öffnen"
          },
          " öffnet eine Dateiauswahl für eine Etikettenvorlage im JSON-Format. ",
          {
            "type": "action",
            "text": "Speichern"
          },
          " lädt die aktuelle Vorlage als JSON-Datei herunter, nicht die Datensätze oder Kalibrierung."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Exportiere wichtige Vorlagen regelmäßig als Sicherung; Strg/Cmd+S löst denselben Export aus."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Du kannst eine Vorlagen-JSON, eine Datensatzdatei (.json, .csv, .tsv, .txt) oder eine Vektor-SVG-Datei (.svg) ins Fenster ziehen. Ein JSON-Objekt wird als Vorlage behandelt, ein JSON-Array als Datensatzliste."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Rasterbilder wie PNG, JPG, GIF, WebP, BMP oder TIFF werden beim Import abgelehnt. Ungültige Inhalte werden mit einer Fehlermeldung abgelehnt."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Das vollständige Vorlagen- und Datensatzformat mit Beispielen steht in JSON-Import.md im Repository."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Vorlage, eigene Vorlagen aus der Galerie, Datensätze, Einstellungen, Kalibrierung und das zuletzt gekoppelte Bluetooth-Gerät werden im LocalStorage dieses Browsers gespeichert. Das ist keine externe Sicherung: Beim Löschen der Browserdaten gehen diese Daten verloren, andere Browser und Geräte teilen sie nicht."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Bei gesperrtem oder vollem Speicher erscheint eine Warnung. Eigene Galerie-Vorlagen speichern nur das Vorlagen-JSON, keine Datensätze, Kalibrierung oder Druckverläufe."
        ]
      }
    ]
  },
  {
    "id": "settings",
    "title": "Einstellungen und Tooltips",
    "blocks": [
      {
        "type": "paragraph",
        "content": [
          "Der rechte Seitenreiter ",
          {
            "type": "action",
            "text": "Einstellungen"
          },
          " enthält die Anzeigeoptionen für Tooltips. ",
          {
            "type": "action",
            "text": "Tooltips anzeigen"
          },
          " aktiviert oder deaktiviert sämtliche Tooltips der Anwendung."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Eine deaktivierte Anzeige entfernt einen gerade sichtbaren Tooltip."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Tooltip-Verzögerung"
          },
          " läuft zwischen 0 und 2000 Millisekunden. Der Regler und das Zahlenfeld sind synchron. 0 ms bedeutet ohne Wartezeit; 500 ms ist der Standardwert."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Bei Tastaturfokus und Mauszeiger gilt dieselbe Verzögerung."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Ungültige Verzögerungswerte werden als Eingabefehler markiert und nicht übernommen. Der letzte gültige Wert bleibt erhalten."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Einstellungen werden lokal im Browser gespeichert; bei Speicherproblemen erscheint die vorhandene Speicherwarnung."
        ]
      }
    ]
  },
  {
    "id": "pwa",
    "title": "Als App installieren",
    "blocks": [
      {
        "type": "paragraph",
        "content": [
          "Klicke oben auf ",
          {
            "type": "action",
            "text": "Installieren"
          },
          ". Unterstützte Chromium-Browser öffnen dann den nativen Installationsdialog."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Der Dialog ist freiwillig; die App startet ihn nicht automatisch. Wenn er nicht angeboten wird, zeigt die App Hinweise für Chrome, Edge, Safari oder einen anderen Browser."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Installation wird auf dem Startbildschirm oder im Desktop-Anwendungsmenü verfügbar. Nach der Installation wird der Installationsbutton im Standalone-Fenster ausgeblendet."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Der Browser entscheidet selbst, ob und wann eine Installation möglich ist."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die PWA benötigt einen sicheren Kontext: localhost beim lokalen Test oder HTTPS im Netzwerk bzw. im Hosting. Ohne HTTPS, außerhalb unterstützter Browser oder auf nicht unterstützten Plattformen bleibt die manuelle Installation möglich oder kann nicht angeboten werden."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die PWA ist keine vollständige Offline-Version. Der Service Worker erzeugt absichtlich keinen App-Cache und bietet keine Garantie, dass die Anwendung nach einem Offline-Neustart verfügbar ist."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Gespeicherte Vorlagen und Daten bleiben LocalStorage, Bluetooth- und USB-Druck funktionieren weiterhin nur innerhalb der bestehenden Browsergrenzen."
        ]
      }
    ]
  },
  {
    "id": "edit",
    "title": "Elemente auswählen, bewegen und anordnen",
    "blocks": [
      {
        "type": "paragraph",
        "content": [
          "Ein Klick auf ein Element wählt es aus und zeigt rechts unter ",
          {
            "type": "action",
            "text": "Element"
          },
          " seine Eigenschaften. Ziehen verschiebt ungesperrte Elemente."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Ein Klick auf die freie Fläche hebt die Auswahl auf; dann erscheinen rechts die Etiketteneinstellungen. Eine Gummiband-Auswahl (auf freier Fläche ziehen) markiert alle berührten Elemente."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Shift- oder Strg/Cmd-Klick beziehungsweise Shift beim Gummiband erweitert oder verkleinert die Auswahl. Bei Gruppen wählt Alt-Klick ein einzelnes Mitglied."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Ziehe die Griffe der Auswahl, um ihre Größe zu ändern; bei Linien verschiebst du damit die Endpunkte. Shift beim Ziehen einer QR-Ecke erzwingt ein exaktes 1:1-Quadrat."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Alt beim Ziehen eines Griffs deaktiviert das Einrasten. Die Pfeiltasten verschieben die Auswahl um 0,1 mm, Shift+Pfeiltaste um 1 mm."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Gesperrte Elemente lassen sich weiterhin auswählen und über Eigenschaften bearbeiten, aber nicht verschieben oder skalieren."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Duplizieren"
          },
          " erstellt Kopien der Auswahl. ",
          {
            "type": "action",
            "text": "Löschen"
          },
          " entfernt die Auswahl."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Gruppieren"
          },
          " verbindet mindestens zwei ausgewählte Elemente für gemeinsame Auswahl und Bewegung; ",
          {
            "type": "action",
            "text": "Lösen"
          },
          " entfernt deren Gruppierung, nicht die Elemente."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Unter ",
          {
            "type": "action",
            "text": "Anordnen"
          },
          " findest du Ausrichten-Funktionen (Links, X-Mitte, Rechts, Oben, Y-Mitte, Unten, auf dem Etikett zentrieren), Verteilen (bei drei oder mehr Elementen), Ebenen-Buttons (↑, ↓, ",
          {
            "type": "action",
            "text": "Vorn"
          },
          ", ",
          {
            "type": "action",
            "text": "Hinten"
          },
          ") sowie ",
          {
            "type": "action",
            "text": "Breite füllen"
          },
          " und ",
          {
            "type": "action",
            "text": "Höhe füllen"
          },
          " zum Einpassen an die Ränder."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die klappbare Ebenenliste unter ",
          {
            "type": "action",
            "text": "Etikett"
          },
          " zeigt alle Elemente mit Name, Sperre, Auswahl und Z-Reihenfolge. Ein Klick auf eine Warnung in der Statusleiste oder auf einer Serienkarte springt direkt zu den betroffenen Elementen; Alt-Klick in der Statusleiste öffnet die Drucksimulation."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Das Raster legt die Schrittweite für das Einrasten fest; „aus“ deaktiviert es. Hilfslinien unterstützen das Ausrichten an Kanten, Mittelpunkten und Rändern."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Lineale"
          },
          " blendet oben und links im Entwurf Millimeter-Lineale ein oder aus, die Format, Zoom und Scrollposition folgen und in Simulation, Serie und Export nicht erscheinen. Alle drei Optionen sind unabhängig voneinander."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Zoomtasten verändern nur die Bildschirmdarstellung. ",
          {
            "type": "action",
            "text": "Einpassen"
          },
          " passt das Etikett in den verfügbaren Arbeitsbereich ein."
        ]
      },
      {
        "type": "list",
        "items": [
          [
            "Rückgängig: Strg/Cmd+Z."
          ],
          [
            "Wiederholen: Strg/Cmd+Y oder Strg/Cmd+Shift+Z."
          ],
          [
            "Kopieren/Einfügen: Strg/Cmd+C und Strg/Cmd+V (außerhalb von Eingabefeldern und offenen Dialogen; Einfügen versetzt fortlaufend um 2 mm)."
          ],
          [
            "Alles auswählen: Strg/Cmd+A."
          ],
          [
            "Duplizieren: Strg/Cmd+D."
          ],
          [
            "Löschen: Entf/Backspace außerhalb von Eingabefeldern."
          ],
          [
            "Gruppieren: Strg/Cmd+G."
          ],
          [
            "Gruppierung lösen: Strg/Cmd+Shift+G."
          ]
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Ein Doppelklick auf Text oder einen Code öffnet dessen Inhaltsfeld."
        ]
      }
    ]
  },
  {
    "id": "properties",
    "title": "Eigenschaften, Text und Codes",
    "blocks": [
      {
        "type": "paragraph",
        "content": [
          "Ohne Auswahl stellst du Breite, Höhe, Eckenradius, Auflösung und Ränder des Etiketts ein. Maße und Positionen sind in Millimetern angegeben."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Auflösung in dpi bestimmt die Umrechnung in Druckpixel und sollte zum Drucker passen. Ränder sind Orientierungshilfen, keine automatische Verschiebung des Inhalts."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Bei einer Auswahl kannst du optional einen lesbaren ",
          {
            "type": "action",
            "text": "Name"
          },
          " für die Ebenenliste vergeben und das Element über ",
          {
            "type": "action",
            "text": "Drehung"
          },
          " in 90°-Schritten (0°, 90°, 180°, 270°) um seine Mitte drehen. X und Y bestimmen die Position ab der linken oberen Etikettenecke; Breite und Höhe den Elementbereich."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Linien nutzen stattdessen die Koordinaten ihrer beiden Endpunkte. Rechtecke bieten Eckenradius, Linienbreite, Linienlage, Füllung und durchgezogene, gestrichelte oder gepunktete Konturen."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Ellipsen verwenden Breite und Höhe als Oval oder Kreis und unterstützen Linienlage, Füllung sowie ebenfalls durchgezogene, gestrichelte oder gepunktete Konturen. Linien können genauso durchgezogen, gestrichelt oder gepunktet sein."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Keine"
          },
          " Füllung lässt den Hintergrund durchscheinen; Weiß kann dahinterliegende Inhalte verdecken."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Text bietet Inhalt, Schriftgröße in Punkt, Schriftart, normalen oder fetten Schnitt sowie optional Kursivschrift, Unterstreichung und ",
          {
            "type": "action",
            "text": "Invertiert"
          },
          " (weiße Schrift auf schwarzer Fläche mit einstellbarem Innenabstand). Die Schreibweise kann nach Auflösung der Platzhalter in Groß- oder Kleinbuchstaben umgewandelt werden."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Der Buchstabenabstand ist von 0 bis 5 mm einstellbar und wird bei Messung und Umbruch berücksichtigt. Horizontale und vertikale Ausrichtung sowie Zeilenhöhe steuern die Position."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Überlauf"
          },
          " entscheidet, was mit zu langem Text passiert: Verkleinern passt die Schrift an, Umbrechen verteilt Text auf Zeilen, Abschneiden begrenzt den sichtbaren Inhalt, Warnen weist auf Überlauf hin. Prüfe lange Texte in der Simulation."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "QR-Codes bieten Fehlerkorrektur L, M, Q oder H und die Aktion ",
          {
            "type": "action",
            "text": "Quadratisch machen"
          },
          " (1:1). Eine höhere Stufe verträgt mehr Beschädigung, braucht aber bei gleichem Inhalt mehr Module und damit ausreichend Platz."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Ruhezone ist der freie Rand in Modulbreiten. Code-128-Barcodes können ihren Inhalt zusätzlich als Klartext anzeigen."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Zu kleine Codes oder unzureichende Ruhezonen können unlesbar sein; Warnungen vor einem echten Testdruck beheben."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "In Text- und Code-Inhalte kannst du Platzhalter wie {{name}} schreiben oder über die Platzhalter-Chips unterhalb des Inhaltsfelds direkt einfügen. Der jeweils aktive Datensatz ersetzt sie."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Für Serien gibt es zusätzlich {{_nr}}, {{_nr04}}, {{_gesamt}}, {{_datum}}, {{_monat}} und {{_jahr}}. Nummern laufen in tatsächlicher Druckreihenfolge ab 1; Kopien werden einzeln gezählt."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Datum, Monat und Jahr verwenden das Druckdatum. Diese Systemfelder benötigen keine Datensatzspalte."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Fehlende normale Felder werden als Warnung angezeigt. Die Datensatzpfeile unten wechseln die Vorschau, ändern aber nicht die Vorlage."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Mit ",
          {
            "type": "action",
            "text": "+ Symbol"
          },
          " öffnest du die eingebaute, lizenzfreie Piktogramm-Bibliothek mit Suchfeld und Umschalter zwischen weißem und schwarzem Vorschau-Hintergrund. Ein Klick fügt das Symbol mittig als SVG-Element ein; bei schwarzem Hintergrund wird es automatisch invertiert."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Mit ",
          {
            "type": "action",
            "text": "+ SVG"
          },
          " (oder per Drag-and-Drop einer .svg-Datei) importierst du lokale Vektor-Logos. Die App prüft jede SVG-Datei streng per Allowlist: Skripte, Ereignisattribute, Inline-Styles, eingebettete Rasterbilder (<image>), externe Referenzen, Filter, Animationen sowie <text>-Elemente werden abgelehnt."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Texte bitte vor dem Import in Pfade umwandeln. Zulässig sind Dateien bis 2 MB, maximal 100.000 Zeichen und eine viewBox bis 5.000 Einheiten pro Achse."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Vorschau, Drucksimulation, PNG-Export und Druck verwenden dasselbe 1-Bit-Rasterbild (längste Kante max. 600 px) mit einstellbarer Schwelle (1–254) und Invertierung."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Ungültige Zahleneingaben werden rot markiert und nicht übernommen. Beim Verlassen des Feldes wird wieder der gültige Wert angezeigt."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Änderungen an gültigen Eigenschaften wirken direkt; für eine Korrektur kannst du ",
          {
            "type": "action",
            "text": "Rückgängig"
          },
          " nutzen."
        ]
      }
    ]
  },
  {
    "id": "batch",
    "title": "Serien, Spalten-Zuordnung und PNG-Kontaktbogen",
    "blocks": [
      {
        "type": "paragraph",
        "content": [
          "Öffne ",
          {
            "type": "action",
            "text": "Serie"
          },
          " und lade Daten über ",
          {
            "type": "action",
            "text": "Daten importieren"
          },
          " oder füge CSV, TSV beziehungsweise ein JSON-Array in das Textfeld ein. ",
          {
            "type": "action",
            "text": "Eingefügtes übernehmen"
          },
          " startet den Import."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Eine JSON-Liste wird direkt übernommen; Tabellen zeigen zunächst die Spalten-Zuordnung."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Prüfe bei Tabellen das Trennzeichen und ob die erste Zeile eine Kopfzeile ist. Ordne jedem Platzhalter eine Spalte zu; ",
          {
            "type": "action",
            "text": "nicht zuordnen"
          },
          " lässt dieses Feld leer."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Tabelle zeigt die ersten fünf Datenzeilen zur Kontrolle. Erst ",
          {
            "type": "action",
            "text": "Datensätze übernehmen"
          },
          " ersetzt die bisherige Liste."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Abbrechen"
          },
          " verwirft nur die noch offene Tabellen-Zuordnung. ",
          {
            "type": "action",
            "text": "Datensätze leeren"
          },
          " entfernt die gesamte importierte Liste, nicht die Vorlage."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Alle"
          },
          " wählt sämtliche Etiketten für Export und Druck aus, ",
          {
            "type": "action",
            "text": "Keine"
          },
          " hebt die Auswahl auf. Die Checkbox jeder Karte wählt nur dieses Etikett; die Kopienzahl daneben gilt für den Druck."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Ein Klick auf die Kartenvorschau öffnet den betreffenden Datensatz im Entwurf. Ohne Datensätze gibt es eine Karte für das aktuelle Etikett."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Vorschau kann zwischen dem Layout und der 1-Bit-Simulation wechseln. ",
          {
            "type": "action",
            "text": "PNG-Spalten"
          },
          " bestimmt die Spaltenzahl des Kontaktbogens (1–12)."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "PNG exportieren"
          },
          " lädt einen Kontaktbogen der ausgewählten Etiketten herunter, bei großen Serien mehrere PNG-Dateien. Jedes ausgewählte Etikett erscheint einmal (mit dem ersten zugehörigen Laufnummern-Kontext); die Druck-Kopienzahl vervielfacht es im PNG nicht."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Diese Vorschau ist kein kalibrierter Druckkopfbeschnitt."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Unter ",
          {
            "type": "action",
            "text": "Drucken"
          },
          " kannst du ",
          {
            "type": "action",
            "text": "Mehrere pro Trägerfläche"
          },
          " wählen. Die Vorlage beschreibt weiterhin nur das kleine Etikett; Breite und Höhe darunter bleiben unverändert."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Druckanordnung legt zusätzlich Trägergröße, Raster, Drehung, Zwischenabstand und Außenrand fest. Ein passender Vorschlag übernimmt eine gültige Anordnung; die Vorschau zeigt jede Trägerfläche mit belegten und leeren Druckplätzen."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Der Assistent ",
          {
            "type": "action",
            "text": "Etiketten pro Träger"
          },
          " berechnet für 1–5 Plätze passende 0°- oder 90°-Varianten. ",
          {
            "type": "action",
            "text": "Entwurf umrechnen"
          },
          " skaliert und zentriert den Entwurf einmalig auf das endgültige kleine Etikett und ist ein Rückgängig-Schritt."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Starkes Verkleinern oder zu kleine Schrift wird gewarnt. Unter ",
          {
            "type": "action",
            "text": "Erweitert"
          },
          " bleiben Reihen, Spalten, Abstände und Ränder manuell einstellbar."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Beim Zurückstellen auf 1 Etikett wird der Entwurf nicht automatisch vergrößert. ",
          {
            "type": "action",
            "text": "Auf Trägergröße hochskalieren"
          },
          " passt ihn ausdrücklich auf die gewählte Trägerfläche an."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Änderungen von Anzahl, Drehung oder Trägermaß skalieren nicht stillschweigend weiter."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Eine Datenzeile beziehungsweise jede Kopie erzeugt ein kleines Etikett. Die Plätze werden in Reihenfolge gefüllt; nicht belegte Plätze am Ende bleiben leer und werden nicht durch zusätzliche Datensätze aufgefüllt. „7 kleine Etiketten · 3 Trägerflächen (3 + 3 + 1)“ bedeutet beispielsweise drei zusammengesetzte Druckseiten."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Im Mehrfachmodus exportiert ",
          {
            "type": "action",
            "text": "PNG exportieren"
          },
          " zusammengesetzte Trägerflächen statt einzelner Etiketten. Vorschau, PNG und Druck verwenden dieselbe Reihenfolge und dieselbe Seitenzuordnung."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Ausgewählte drucken"
          },
          " wechselt zum Druckerbereich und startet einen Auftrag für die Auswahl einschließlich ihrer Kopienzahlen. Prüfe zuerst Warnungen, Verbindung und Kalibrierung."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die aktive Datensatzvorschau ist unabhängig von der Serienauswahl."
        ]
      }
    ]
  },
  {
    "id": "simulation",
    "title": "Drucksimulation und Druckeinstellungen",
    "blocks": [
      {
        "type": "paragraph",
        "content": [
          "Die Drucksimulation zeigt das in Schwarz und Weiß umgerechnete Etikett. Die Schwelle (1–254) legt fest, ab welcher Helligkeit ein Pixel schwarz wird; ein höherer Wert macht mehr Pixel schwarz."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Dichte (1–5) steuert dagegen die Druckintensität am Gerät, nicht die Bildschirmfarbe."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Kalibrierung anwenden"
          },
          " schaltet die gespeicherte Positions-, Drehungs- und Skalierungskorrektur in der Simulation ein oder aus. Es verändert nicht das gespeicherte Profil."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Ist das Etikett breiter als der Druckkopf, wird das echte Druckbild mittig beschnitten; die Simulation markiert den nicht druckbaren Bereich grau."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Eine Bildschirmvorschau garantiert weder den tatsächlichen Druck noch die Lesbarkeit von QR-Codes und Barcodes. Prüfe das Ergebnis am Gerät mit einem Testdruck und scanne gedruckte Codes, besonders bei kleinen Modulen."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Der Mehrfachmodus ist nur für eine ausreichend große, durchgehend bedruckbare Rolle oder Fläche geeignet. Vorgestanzte Einzel-Etiketten werden nicht physisch in mehrere kleine Etiketten geteilt."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Zu kleine Druckkopfflächen oder Layouts außerhalb des Trägers werden vor dem Druck abgewiesen statt unbemerkt beschnitten."
        ]
      }
    ]
  },
  {
    "id": "printer",
    "title": "Drucker verbinden und kalibrieren",
    "blocks": [
      {
        "type": "paragraph",
        "content": [
          "Unter ",
          {
            "type": "action",
            "text": "Drucken"
          },
          " öffnet ",
          {
            "type": "action",
            "text": "Bluetooth verbinden"
          },
          " die Geräteauswahl des Browsers. Schalte den NIIMBOT ein und erteile den Zugriff."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Web Bluetooth unterstützt nur Bluetooth Low Energy, nicht klassisches Bluetooth SPP. ",
          {
            "type": "action",
            "text": "USB (Seriell) verbinden"
          },
          " öffnet stattdessen die Auswahl eines seriellen Anschlusses."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Verfügbarkeit hängt von Browser, Betriebssystem und Gerät ab."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Modell, Auflösung, Druckrichtung und Druckkopfbreite werden nach Möglichkeit vom Gerät ermittelt. ",
          {
            "type": "action",
            "text": "Automatisch"
          },
          " ist die empfohlene Einstellung für Druckaufgabe und Druckrichtung."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Manuelle Vorgaben überschreiben die Erkennung; eine falsche Druckaufgabe kann den Druck verhindern. Eine leere Druckkopfbreite verwendet die Erkennung beziehungsweise Modellvorgaben."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Bei einer Auflösungswarnung übernimmt ",
          {
            "type": "action",
            "text": "Auf … dpi umstellen"
          },
          " die Geräteauflösung in die Vorlage."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Kalibrierung korrigiert den Druck, nicht die Geometrie der Vorlage. Versatz X/Y verschiebt das Druckbild, Drehung dreht es und Skalierung X/Y streckt oder staucht es; 1 bedeutet unveränderte Größe."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Das Profil wird lokal pro Druckermodell und Etikettengröße gespeichert und nicht mit der Vorlage exportiert."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Testbild anzeigen"
          },
          " blendet eine Kalibrierungsvorschau ein oder aus, ohne zu drucken. ",
          {
            "type": "action",
            "text": "Testdruck"
          },
          " druckt eine Kalibrierungsseite."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Messe das Ergebnis und passe das Profil an. ",
          {
            "type": "action",
            "text": "Zurücksetzen"
          },
          " setzt nur das aktuelle Kalibrierungsprofil auf Versatz 0, Drehung 0 und Skalierung 1 zurück."
        ]
      }
    ]
  },
  {
    "id": "bluetooth",
    "title": "Automatische Bluetooth-Verbindung und Grenzen",
    "blocks": [
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Bluetooth automatisch verbinden & halten"
          },
          " ist optional. Kopple den Drucker zuerst einmal mit ",
          {
            "type": "action",
            "text": "Bluetooth verbinden"
          },
          "."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die App speichert die Option und das zuletzt gekoppelte Gerät lokal. Auf macOS muss Google Chrome in den Systemeinstellungen Bluetooth-Zugriff erhalten."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Für automatische Verbindung nach einem Neuladen braucht Chrome derzeit das experimentelle Flag chrome://flags/#enable-experimental-web-platform-features. Es schaltet getDevices() und watchAdvertisements() frei."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Ohne diese Funktionen ist nach dem Neuladen erneut manuelles Verbinden nötig; Wiederverbinden innerhalb derselben Sitzung kann trotzdem funktionieren. Experimentelle Browserfunktionen können sich ändern."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die App prüft den verbundenen Drucker regelmäßig (Heartbeat alle 2 Sekunden). Nach einem Abbruch wiederholt sie die Verbindung mit wachsenden Wartezeiten von 1 bis maximal 30 Sekunden."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Empfangene BLE-Advertisements können den Versuch beschleunigen. Auch beim Start eines Druckauftrags und bei der Rückkehr in den Tab wird eine mögliche Wiederverbindung geprüft."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Jetzt wiederverbinden"
          },
          " versucht den gespeicherten Drucker sofort zu erreichen, ohne eine neue Geräteauswahl. ",
          {
            "type": "action",
            "text": "Trennen"
          },
          " beendet die Verbindung und pausiert die Automatik für diese Sitzung, lässt die gespeicherte Option aber erhalten."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Vergessen"
          },
          " entfernt das gespeicherte Gerät; danach musst du es erneut koppeln."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Unter ",
          {
            "type": "action",
            "text": "Drucken"
          },
          " zeigt ",
          {
            "type": "action",
            "text": "Bluetooth-Diagnose"
          },
          " nach ",
          {
            "type": "action",
            "text": "Diagnose aktualisieren"
          },
          " die gespeicherte Geräte-ID, die vom Browser freigegebenen Geräte, deren ID-Abgleich und mögliche API-Fehler. Nach Änderungen oder Neuladen erneut aktualisieren."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Ausgabe enthält Geräte-IDs, Gerätenamen und Browserdaten; prüfe sie vor dem Weitergeben."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Automatik ist eine Komfortfunktion, keine garantierte Hintergrundverbindung. Drucker können sich bei Inaktivität abschalten, Browser drosseln Hintergrundtabs und macOS-Ruhezustand unterbricht Verbindungen."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Schalte das Gerät wieder ein und bringe den Browser in den Vordergrund. Ein nativer Print-Proxy und USB-Auto-Reconnect sind mögliche spätere Erweiterungen, derzeit nicht implementiert."
        ]
      }
    ]
  },
  {
    "id": "jobs",
    "title": "Druckaufträge, Pause, Abbruch und Wiederholung",
    "blocks": [
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Aktuelles Etikett drucken"
          },
          " druckt die Vorlage mit dem aktiven Datensatz und der Kopienzahl im Druckerbereich (1–999). ",
          {
            "type": "action",
            "text": "Ausgewählte drucken"
          },
          " verwendet stattdessen die Auswahl und Kopienzahlen der Serienkarten."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Ein Auftrag hält einen Schnappschuss der Vorlage fest; spätere Änderungen ändern diesen laufenden Auftrag nicht. Es kann nur ein Auftrag gleichzeitig laufen."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Im Mehrfachmodus ist jeder Job-Eintrag eine zusammengesetzte Trägerseite, nicht ein einzelnes kleines Etikett. Kopien werden vorab auf Druckplätze verteilt."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Das Protokoll nennt daher die Trägerfläche sowie die enthaltene Belegung. Wiederholen und Fortsetzen betreffen Seiten; sie drucken keine einzelnen Plätze aus Versehen doppelt."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Pause"
          },
          " stoppt nach der laufenden Seite, nicht mitten im bereits übertragenen Druck. ",
          {
            "type": "action",
            "text": "Abbrechen"
          },
          " fordert das Beenden des Auftrags an; bereits gesendete oder gedruckte Etiketten lassen sich nicht zurückholen."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Druckaufträge werden nicht als dauerhaftes Protokoll über ein Neuladen hinweg gespeichert."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Das Job-Protokoll zeigt pro Seite Status und gesendete Kopienzahl. „Gesendet (unbestätigt)“ bedeutet nicht sicher „gedruckt“."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Prüfe das Papier, bevor du wiederholst, um doppelte Etiketten zu vermeiden. Fehler werden im Protokoll und als Meldung angezeigt."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          {
            "type": "action",
            "text": "Fehlgeschlagenes Etikett wiederholen"
          },
          " versucht fehlgeschlagene Seiten erneut. ",
          {
            "type": "action",
            "text": "Fortsetzen"
          },
          " beziehungsweise ",
          {
            "type": "action",
            "text": "Ab nächstem Etikett fortsetzen"
          },
          " arbeitet die noch wartenden Seiten ab."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Der Kreis-Pfeil einer Protokollzeile druckt genau diese Seite erneut. Vor einem erneuten Druck Verbindung, Papier und Fehlermeldung prüfen."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Die Drucklogik wurde mit simulierter Übertragung gegen die mitgelieferte niimbluelib geprüft, nicht vollständig mit physischer Hardware. Gerätesuche, echte Statusantworten, Drucklage, Dichte, Code-Lesbarkeit und Pause/Abbruch müssen am eigenen Gerät geprüft werden."
        ]
      },
      {
        "type": "paragraph",
        "content": [
          "Für die erste Inbetriebnahme: Testdruck, ein einzelnes Etikett, dann zwei Serienetiketten mit Pause."
        ]
      }
    ]
  }
];

function markdownInline(content) {
  const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/([\\`*_[\]{}])/g, '\\$1')
    .replace(/^(\s*)([#>+-]|\d+\.)(?=\s)/, '$1\\$2');
  return content.map((part) => {
    if (typeof part === 'string') return escape(part);
    if (part.type === 'action') return `**${escape(part.text)}**`;
    throw new Error(`Unbekannter Hilfe-Inlinetyp: ${part.type}`);
  }).join('');
}

export function helpMarkdown(sections = helpSections) {
  return sections.map(({ title, blocks }) => {
    const body = blocks.map((block) => {
      if (block.type === 'paragraph') return markdownInline(block.content);
      if (block.type === 'list') return block.items.map((item) => `- ${markdownInline(item)}`).join('\n');
      throw new Error(`Unbekannter Hilfeblock: ${block.type}`);
    }).join('\n\n');
    return `### ${title}\n\n${body}`;
  }).join('\n\n');
}
