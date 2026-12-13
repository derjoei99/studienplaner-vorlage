# Studienplaner selbst anpassen und weiterentwickeln

Diese Anleitung zeigt dir, wie du die Vorlage verstehst, an dein Studium anpasst und eigene Ideen einbaust. Du brauchst dafür keine Vorkenntnisse, nur Lust zum Ausprobieren.

## 1. Bevor du etwas änderst
- Speichere eine Kopie der Datei, zum Beispiel `Studienplaner_Backup.xlsx`.
- Ändere immer nur einen Punkt auf einmal und prüfe danach das Ergebnis.
- Gehe zurück zur Kopie, wenn etwas kaputtgeht.
- Die Vorlage braucht Microsoft 365 oder Excel 2021/2024, weil sie dynamische Arrays nutzt. Das steht auch in der README.

## 2. Aufbau der Vorlage
- Terminliste: Hier trägst du Termine ein (Datum, Von, Bis, Termin, Art). Tag, Status und Kurzname berechnet die Vorlage selbst.
- Einstellungen: Hier stehen alle Auswahllisten, zum Beispiel Arten und LV-Typen. Du kannst sie erweitern.
- Namen-Tabelle: Volle Namen und Kurzformen für Kalender und Übersichten.
- Studienfortschritt: ECTS-Countdown und Fortschritt je Semester.
- Prüfblatt: Meldet doppelte Termine, fehlende Namen oder Arten, Ende vor Beginn und Daten außerhalb der Semester.
- FAQ: Häufige Fragen und Probleme.
- Die Beispieldaten sind erfunden und zum Überschreiben gedacht. Alle Zellen, die du ändern sollst, sind Eingaben. Berechnete Spalten wie Tag und Status bleiben unverändert.

## 3. Typische Anpassungen
- Fächer, Semester und ECTS an deinen Studienplan anpassen.
- Neue Terminarten oder LV-Typen: In den Einstellungen am Ende der jeweiligen Liste ergänzen. Danach stehen sie in den Auswahllisten bereit.
- Farbschema des Ganzjahreskalenders und Hintergrundfarbe der Blätter: sind laut README wählbar.
- Zeitraum für die Übersichten (Woche, Monat, Semester oder Jahr) umstellen, um andere Zähler zu sehen.
- Drucken: „Seitenlayout > Druckbereich“ und „Seitenlayout > Seite einrichten“. Dort stellst du Ausrichtung und Skalierung ein.

## 4. Formeln verstehen
- Die Formeln nutzen benannte Bereiche statt fester Zellbereiche. Unter „Formeln > Namens-Manager“ siehst du, welcher Name auf welchen Bereich zeigt. So bleiben Formeln lesbar und wachsen mit, wenn Listen länger werden.
- Markiere eine Zelle und lies die Formel in der Bearbeitungsleiste. Mit „Formeln > Formelauswertung“ siehst du die Berechnung Schritt für Schritt.
- Der Status in der Terminliste wird berechnet. Mit einem Override kannst du ihn von Hand überschreiben, etwa wenn ein Termin verschoben wurde.
- Dynamische Arrays füllen mehrere Zellen aus einer einzigen Formel. Lösche oder überschreibe deshalb keine Zellen im Bereich unter oder neben so einer Formel, sonst erscheint der Fehler `#ÜBERLAUF!`.

## 5. Add-ins, die dir helfen können
Add-ins erweitern Excel um Funktionen. Du brauchst sie nicht, um die Vorlage zu nutzen, sie können dir aber beim Anpassen Arbeit sparen.
- In den Einzeldateien für Bachelor und Master gibt es ein Blatt KI-Add-ins. Schau dort zuerst nach.
- Installieren: „Start > Add-ins“ oder „Einfügen > Add-ins abrufen“. Dort findest du Office-Add-ins zum Suchen und Hinzufügen.
- Eingebaute Add-ins aktivieren: „Datei > Optionen > Add-Ins > Verwalten: Excel-Add-Ins > Los“. Dort kannst du zum Beispiel das Analyse-Funktionen-Paket oder den Solver einschalten.
- Power Query („Daten > Daten abrufen“): Nützlich, wenn du Listen aus anderen Dateien oder CSV-Exporten einlesen willst, etwa Termine.
- Manche Add-ins laufen nur in bestimmten Excel-Versionen (Desktop, Microsoft 365, Web). Prüfe vorher, ob das Add-in bei dir funktioniert.
- Installiere nur Add-ins aus vertrauenswürdigen Quellen. Die Vorlage funktioniert auch ganz ohne Add-ins.

## 6. Fehler vermeiden
- Das Prüfblatt regelmäßig ansehen. Fehlerwerte werden in der Vorlage gelb markiert.
- Keine Zeilen oder Spalten löschen, auf die Formeln verweisen. Sonst erscheint `#BEZUG!`. Leere sie stattdessen.
- Bei `#WERT!` prüfe zuerst, ob in einer Datumsspalte Text statt eines echten Datums steht.
- Wenn etwas unklar ist, hilft das Blatt FAQ.

## 7. Weitergeben
1. Forke das Repo auf GitHub.
2. Ändere deine Kopie und teste sie.
3. Öffne einen Pull Request mit einer kurzen Beschreibung, was du verbessert hast.

Ideen und Fehler kannst du auch als Issue melden. Ideen für spätere Versionen stehen in der [TODO.md](TODO.md).
