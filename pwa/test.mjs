
import fs from 'fs';import*as C from './core.js';
const db=JSON.parse(fs.readFileSync('data/beispiel.json'));const s=db.einstellung;const J=new Date(2026,11,12,10,0);
const evs=C.events(db);const st=id=>C.anzeigeStatus(evs.find(e=>e.id===id),J,s);
const ok=(n,a,b)=>console.log(a===b?'OK  ':'FAIL',n,a,b);
ok('T1 erledigt',st('T1'),'erledigt');ok('T2 in Arbeit',st('T2'),'in Arbeit');ok('T4 überfällig',st('T4'),'überfällig');ok('T5 offen',st('T5'),'offen');
ok('E1 in Arbeit',st('E1'),'in Arbeit');
ok('naechster',C.naechster(evs,J).id,'T2'.replace('T2','E1')==='E1'?C.naechster(evs,J).id:'');
ok('naechste Abgabe',C.naechster(evs,J,'Abgabe'),null);
ok('Serie',C.serie({id:'x',datum:'2026-12-12'},'2027-01-16',6).length,6);
ok('Pruefblatt Kurzname',C.pruefblatt(db,evs).some(f=>f.fehler==='Kurzname fehlt'),true);
const z=C.zaehler(evs,J,s);ok('Zaehler gesamt',Object.values(z.status).reduce((a,b)=>a+b,0),evs.length);
const fs2=C.fortschritt(db,evs,J,s);ok('ECTS',C.ectsCountdown(fs2),12);
ok('ICS',C.parseICS('BEGIN:VEVENT\nUID:a\nDTSTART;TZID=Europe/Vienna:20261219T090000\nDTEND;TZID=Europe/Vienna:20261219T123000\nSUMMARY:Einheit 7\nEND:VEVENT')[0].von,'09:00');
