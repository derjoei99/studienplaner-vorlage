<!--
@manus – zuerst lesen: pr #5, branch firebase-sync.
schritt 1: firebase prüfen, bevor du code lieferst.
- firebase-config.js muss zu projekt studienplaner-5d13d passen (projectId, authDomain, appId).
- firestore.rules im repo muss den veröffentlichten regeln entsprechen: nur users/{uid}/planner/state, nur der besitzer, list und delete verboten, alles andere gesperrt. keine offenen testregeln.
- google-login: autorisierte domain ist derjoei99.github.io. prüfe, dass authDomain und redirect/popup-ablauf dazu passen.
- datenpfad im code muss users/{uid}/planner/state sein, felder genau app, schemaVersion, data, hash, revision, updatedAt (updatedAt als timestamp). abweichungen werden von den regeln abgelehnt.
- firebase-sdk-importe: eine feste version, keine mischung mehrerer versionen.
melde abweichungen zuerst und ändere nichts an regeln oder config, ohne zu fragen.
schritt 2: liefere in pwa/v2/ firebase-sync.js (große version, ca. 25 kb), sync.js ohne dropbox, app.js, index.html. vorher mit main abgleichen.
verboten: push auf main, merge, force-push, tokens im commit. planer-cloud und sp2-cloud-url nie in den snapshot.
schritt 3: node pwa/v2/test-firebase-sync.js ausführen und das ergebnis berichten.
-->
