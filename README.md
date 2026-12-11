# Studienplaner-Vorlage

Excel-Vorlage zum Planen eines Studiums: Kalender, Terminliste, Arbeitsplan und Studienfortschritt mit ECTS-Countdown. Ohne Makros.

## Download

Die Dateien stehen unter [Releases](../../releases/latest).

| Datei | Für |
|---|---|
| `Studienplaner-Vorlage.xlsx` | Bachelor und Master in einer Datei, Startblatt mit Links, Blattkürzel BA, MA, DI |
| `Studienplaner-Dreiklang.xlsx` | Bachelor, Master und Diplomstudium in einer Datei, Startblatt mit Links, Blattkürzel BA, MA, DI |
| `Studienplaner-Vorlage-Bachelor.xlsx` | Bachelorstudium (6 Semester) |
| `Studienplaner-Vorlage-Master.xlsx` | Masterstudium (4 Semester) |
| `Studienplaner-Vorlage-Diplomstudium.xlsx` | Diplomstudium (8 Semester, zwei Studienabschnitte) |
| `Studienplaner-Vorlage-Offen-Doktorat-Projekte.xlsx` | Offene Version für Doktorat/PhD oder Projekte: Phasen statt Semester, Punkte statt ECTS, frei anpassbar |

Alle Beispieldaten (Fächer, Termine) sind erfundene Beispiele und zum Überschreiben gedacht.

## Ältere Versionen

Frühere Versionen bleiben unter [Releases](../../releases) verfügbar, zum Beispiel [Version 1.0](../../releases/tag/v1.0). Empfohlen ist immer die neueste Version: Neue Versionen haben mehr Funktionen und Fehlerbehebungen, ähnlich wie Updates bei Apps.

## Voraussetzungen

Version 2.0: Microsoft 365 oder Excel 2021/2024. Version 1.x: Microsoft Excel 2019, Excel 2021/2024 oder Microsoft 365. Ältere Versionen und andere Programme (Google Tabellen, LibreOffice, Numbers) zeigen einzelne Funktionen nicht oder anders an.

## Änderungen

### 2.0
Neue Struktur. Dateien aus 1.x lassen sich nicht direkt übernehmen, eigene Termine müssen in die neue Terminliste kopiert werden (Hinweis unten).
- Terminliste: Datum mit Tag in einer Zelle, getrennte Spalten für Von und Bis, Spalte Verschoben auf, Status berechnet mit Override
- Neue Arten: Präsentation, Mündliche Prüfung, Prüfungsvorbereitung (erweiterbar)
- Alle Auswahllisten zentral in den Einstellungen, erweiterbar
- Namen-Tabelle mit vollen Namen und Kurzformen für Kalender und Übersichten
- Neu: Zeitraum (Woche, Monat, Semester oder Jahr) mit Zählern nach Art und Status, nächstem Termin mit Uhrzeit und "Tage bis Ende der Woche, des Monats, des Semesters oder des Jahres"
- Neu: Ganzjahreskalender mit wählbarer Länge und Farbschema, Hintergrundfarbe aller Blätter wählbar
- Neu: Prüfblatt für Datenqualität (doppelte Termine, fehlende Namen oder Arten, Ende vor Beginn, Daten außerhalb der Semester)
- Fehlerwerte werden gelb markiert
- Formeln nutzen benannte Bereiche statt fester Zellbereiche
- Voraussetzung: Microsoft 365 oder Excel 2021/2024 (dynamische Arrays)

- Dateien in 2.0: Studienplaner-Vorlage (Platzhalternamen, universell), Studienplaner-Vorlage-Master (Beispiel mit Masterlehrplan), Studienplaner-Vorlage-Bachelor (6 Semester), Studienplaner-Vorlage-Diplomstudium (8 Semester) und Studienplaner-Vorlage-Offen-Doktorat-Projekte (6 Phasen). Die Varianten Bachelor, Diplomstudium und Offen haben einen einfacheren Studienfortschritt ohne Diagramme. Studienplaner-Dreiklang vereint Bachelor, Master und Diplomstudium mit Blattkürzeln BA, MA und DI; jeder Pfad hat eigene Einstellungen.

#### Umstieg von 1.x
Terminliste öffnen, Datum, Von, Bis, Termin und Art aus der alten Datei in die gleichnamigen Spalten kopieren. Tag, Status und Kurzname berechnet die Vorlage selbst.

### 1.2
- Neues Blatt Übersicht mit Links zu allen Blättern, dazu der Link ⌂ Übersicht auf jedem Blatt
- Neu: Heute (nächste 8 Tage mit freier Tagauswahl, Überfälliges, Rückblick auf die letzten 7 Tage)
- Neu: Woche, Tagesplan (mit Pausen, Aufbruch und Rückfahrt bei Terminen vor Ort), Fristen, Wochenaufwand und Jahreskalender
- Registerfarben nach Gruppen, feste Statusfarben (erledigt grün, in Arbeit gelb, offen rot, überfällig orange)
- Alle neuen Blätter nutzen nur klassische Formeln und laufen auch in Excel 2019
- Ideen für spätere Versionen: [TODO.md](TODO.md)

### 1.1
- Auswahlliste für den LV-Typ im Studienfortschritt, mit Bedeutungen im Blatt Einstellungen (erweiterbar)
- Neues Blatt FAQ mit häufigen Fragen und Problemen
- Einzeldateien für Bachelor und Master aktualisiert, mit Blatt KI-Add-ins
- Neu: Version für Diplomstudien
- Neu: offene Version für Doktorat/PhD und Projektmanagement

### 1.0
- Erste geteilte Version (Bachelor und Master)

## Kontakt

Fragen, Hilfe beim Einrichten oder Vorschläge für Verbesserungen: josef.iebed@proton.me, Betreff „Vorlage“
