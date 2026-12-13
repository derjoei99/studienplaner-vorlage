# Studienplaner selbst anpassen und weiterentwickeln

Diese Anleitung zeigt dir, wie du die Vorlage verstehst, an dein Studium anpasst und eigene Ideen einbaust. Du brauchst dafür keine Vorkenntnisse, nur Lust zum Ausprobieren.

## 1. Bevor du etwas änderst
- Speichere eine Kopie der Datei, zum Beispiel `Studienplaner_Backup.xlsx`.
- Ändere immer nur einen Punkt auf einmal und prüfe danach das Ergebnis.
- Gehe zurück zur Kopie, wenn etwas kaputtgeht.

## 2. Aufbau der Vorlage
- [Blatt 1]: [Zweck, z. B. Eingaben wie Fächer und ECTS]
- [Blatt 2]: [Zweck, z. B. Terminliste]
- [Blatt 3]: [Zweck, z. B. Studienfortschritt mit Diagrammen]
- Eingabezellen sind [Farbe] markiert. Alle anderen Zellen enthalten Formeln und bleiben unverändert.

## 3. Typische Anpassungen
- Fächer, Semester und ECTS an deinen Studienplan anpassen.
- Farbschema ändern: [Menüweg].
- Druckeinstellungen: [Menüweg].
- Eine Spalte oder ein Blatt ergänzen: [kurzes Beispiel].

## 4. Formeln verstehen
Pro Blatt gibt es hier zwei zentrale Formeln mit Erklärung:
- `[Formel]`: [was sie tut und warum sie so aufgebaut ist]
- `[Formel]`: [was sie tut und warum sie so aufgebaut ist]

Tipp: Markiere eine Zelle und lies die Formel in der Bearbeitungsleiste. Mit „Formeln > Formelauswertung“ siehst du die Berechnung Schritt für Schritt.

## 5. Add-ins, die dir helfen können
Add-ins erweitern Excel um Funktionen. Du brauchst sie nicht, um die Vorlage zu nutzen, sie können dir aber beim Anpassen Arbeit sparen.
- Installieren: „Start > Add-ins“ oder „Einfügen > Add-ins abrufen“. Dort findest du Office-Add-ins zum Suchen und Hinzufügen.
- Eingebaute Add-ins aktivieren: „Datei > Optionen > Add-Ins > Verwalten: Excel-Add-Ins > Los“. Dort kannst du zum Beispiel das Analyse-Funktionen-Paket oder den Solver einschalten.
- Power Query („Daten > Daten abrufen“): Nützlich, wenn du Listen aus anderen Dateien oder CSV-Exporten einlesen willst, etwa Termine.
- Manche Add-ins laufen nur in bestimmten Excel-Versionen (Desktop, Microsoft 365, Web). Prüfe vorher, ob das Add-in bei dir funktioniert.
- Installiere nur Add-ins aus vertrauenswürdigen Quellen. Die Vorlage funktioniert auch ganz ohne Add-ins.

## 6. Fehler vermeiden
- Formelzellen mit Blattschutz absichern.
- Das Kontrollblatt zeigt dir, ob Summen und Datumswerte stimmen.
- Bei Fehlermeldungen wie `#BEZUG!` oder `#WERT!` prüfe zuerst, ob du eine referenzierte Zeile gelöscht hast.

## 7. Weitergeben
1. Forke das Repo auf GitHub.
2. Ändere deine Kopie und teste sie.
3. Öffne einen Pull Request mit einer kurzen Beschreibung, was du verbessert hast.

Ideen und Fehler kannst du auch als Issue melden.
