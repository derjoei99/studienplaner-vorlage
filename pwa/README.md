# Studienplaner PWA (Entwurf)

Web-App, die den Excel-Studienplaner ergänzt. Die Excel-Datei wird parallel weitergeführt.

## Start

```
cd pwa
npx serve .
```

Tests: `node test.mjs`

## Stand

- Ansichten: Heute, Zeitraum, Termine, Fortschritt, Prüfblatt
- Speicherung lokal im Browser (localStorage), Export und Import als JSON
- ICS-Import ohne Überschreiben
- Beispieldaten sind Platzhalter

## Offen

- Excel-Export und -Import
- Kalenderansichten, Wochenaufwand
- Bearbeiten und Löschen von Terminen
- Abgleich mit den echten Daten aus Excel
