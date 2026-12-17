
import fs from 'fs';import*as C from './core.js';
let failed=0;
const db=JSON.parse(fs.readFileSync('data/beispiel.json'));const s=db.einstellung;const J=new Date(2026,11,12,10,0);
const evs=C.events(db);const st=id=>C.anzeigeStatus(evs.find(e=>e.id===id),J,s);
const ok=(n,a,b)=>{const pass=JSON.stringify(a)===JSON.stringify(b);console.log(pass?'OK  ':'FAIL',n,JSON.stringify(a),JSON.stringify(b));if(!pass)failed++};
const ranged=C.events({ereignis:[],erledigung:[{id:'range',titel:'Zeitraum',datum:'2026-12-08',erledigen_bis:'2026-12-11',status_eingabe:'offen'}]})[0];
ok('Erledigung Von-bis bleibt erhalten',[ranged.datum,ranged.frist,C.iso(C.ende(ranged))],['2026-12-08','2026-12-11','2026-12-11']);
const legacy=C.events({ereignis:[],erledigung:[{id:'legacy',titel:'Alt',erledigen_bis:'2026-12-14'}]})[0];
ok('Alte Erledigung mit nur einem Datum kompatibel',[legacy.datum,legacy.frist],['2026-12-14','2026-12-14']);
ok('T1 erledigt',st('T1'),'erledigt');ok('T2 in Arbeit',st('T2'),'in Arbeit');ok('T4 überfällig',st('T4'),'überfällig');ok('T5 offen',st('T5'),'offen');
ok('E1 in Arbeit',st('E1'),'in Arbeit');

const ringEvents=[
  {datum:'2026-12-01',status_eingabe:'erledigt'},
  {datum:'2026-12-01',status_eingabe:'abgegeben'},
  {datum:'2026-12-15',status_eingabe:'offen'},
  {datum:'2027-01-20',status_eingabe:'offen'},
  {datum:'2026-12-20',status_eingabe:'verschoben'},
  {datum:'2026-12-20',status_eingabe:'abgesagt'},
  {datum:'2026-12-11',status_eingabe:'offen'},
  {datum:'2026-12-01',status_eingabe:'besucht'},
  {datum:'2026-12-20',status_eingabe:'anstehend'},
  {datum:'2026-12-20',status_eingabe:'legacy-status'}
];
const ring=C.fachStatusVerteilung(ringEvents,J,s);
ok('Fachstatus-Ring berücksichtigt alle Status samt Sonderfällen',[ring.gesamt,ring.status.erledigt,ring.status.abgegeben,ring.status['in Arbeit'],ring.status.offen,ring.status.verschoben,ring.status.abgesagt,ring.status['überfällig'],ring.status.Sonstige],[10,2,1,2,1,1,1,1,1]);

const ll=C.lernlast([
  {datum:'2026-12-07',von:'09:00',bis:'11:00',fach_id:'F1',art:'Vor Ort',status_eingabe:'offen'},
  {datum:'2026-12-07',von:'13:00',bis:'14:30',fach_id:'F1',art:'Online',status_eingabe:'erledigt'},
  {datum:'2026-12-08',von:'10:00',bis:'12:00',fach_id:'F2',art:'Vor Ort',status_eingabe:'abgegeben'},
  {datum:'2026-12-07',von:'08:00',bis:'10:00',fach_id:'F1',art:'Planung',status_eingabe:'offen'},
  {datum:'2026-12-07',von:'08:00',bis:'10:00',fach_id:'F1',art:'Vor Ort',status_eingabe:'abgesagt'},
  {datum:'2026-12-07',von:'08:00',bis:'10:00',fach_id:'F1',art:'Vor Ort',status_eingabe:'verschoben'},
  {datum:'2026-12-07',von:'08:00',bis:'10:00',fach_id:null,art:'Vor Ort',status_eingabe:'offen'},
  {datum:'2026-12-07',von:'08:00',fach_id:'F1',art:'Vor Ort',status_eingabe:'offen'},
  {datum:'2026-12-14',von:'09:00',bis:'12:00',fach_id:'F1',art:'Vor Ort',status_eingabe:'offen'}
],'2026-12-07','2026-12-13');
ok('Lernlast geplante und erledigte Stunden',[ll.geplant,ll.erledigt],[5.5,3.5]);
ok('Lernlast Tages- und Fachsumme',[ll.tage.find(x=>x.datum==='2026-12-07').geplant,ll.tage.find(x=>x.datum==='2026-12-07').erledigt,ll.faecher.find(x=>x.fach_id==='F1').geplant,ll.faecher.find(x=>x.fach_id==='F1').erledigt],[3.5,1.5,3.5,1.5]);
ok('Lernlast markiert abgegebene Zeit als erledigt',[ll.tage.find(x=>x.datum==='2026-12-08').geplant,ll.tage.find(x=>x.datum==='2026-12-08').erledigt],[2,2]);
const kategorie=C.events({ereignis:[],erledigung:[{id:'nonuni',datum:'2026-12-08',erledigen_bis:'2026-12-11',titel:'Arzttermin',kategorie:'Gesundheit & Arzt',bereich:'Arzttermin'}]})[0];
ok('Erledigungs-Kategorie und Bereich bleiben erhalten',[kategorie.kategorie,kategorie.bereich],['Gesundheit & Arzt','Arzttermin']);
const zugeordnet=C.events({ereignis:[],erledigung:[{id:'zugeordnet',datum:'2026-12-08',erledigen_bis:'2026-12-11',titel:'Abgabe',fach_id:'F-MODUL'}]})[0];
ok('Erledigungs-Fachzuordnung bleibt beim Rendern erhalten',zugeordnet.fach_id,'F-MODUL');
const ohneFach=C.events({ereignis:[],erledigung:[{id:'ohne-fach',datum:'2026-12-08',erledigen_bis:'2026-12-11',titel:'Ohne Zuordnung',fach_id:null}]})[0];
ok('Erledigung ohne Fach bleibt unzugeordnet',ohneFach.fach_id,null);
ok('naechster',C.naechster(evs,J).id,'E1');ok('naechste Abgabe',C.naechster(evs,J,'Abgabe'),null);
ok('Serie',C.serie({id:'x',datum:'2026-12-12'},'2027-01-16',6).length,6);
ok('Pruefblatt Kurzname',C.pruefblatt(db,evs).some(f=>f.fehler==='Kurzname fehlt'),true);
const z=C.zaehler(evs,J,s);ok('Zaehler gesamt',Object.values(z.status).reduce((a,b)=>a+b,0),evs.length);
const fs2=C.fortschritt(db,evs,J,s);ok('ECTS',C.ectsCountdown(fs2),12);
ok('ICS TZID string',C.parseICS('BEGIN:VEVENT\nUID:a\nDTSTART;TZID=Europe/Vienna:20261219T090000\nDTEND;TZID=Europe/Vienna:20261219T123000\nSUMMARY:Einheit 7\nEND:VEVENT')[0].datum.length,10);
const oldTZ=process.env.TZ;
try{
  process.env.TZ='America/New_York';
  const read=x=>C.parseICS('BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:a\n'+x+'\nEND:VEVENT\nEND:VCALENDAR')[0];
  ok('ICS Europe/Vienna winter -> local',read('DTSTART;TZID=Europe/Vienna:20260115T090000').von,'03:00');
  ok('ICS Europe/Vienna summer -> local',read('DTSTART;TZID=Europe/Vienna:20260715T090000').von,'03:00');
  const rollover=read('DTSTART:20260101T013000Z');ok('ICS UTC date rollover',[rollover.datum,rollover.von],['2025-12-31','20:30']);
  ok('ICS floating time unchanged',read('DTSTART:20260101T013000').von,'01:30');
  ok('ICS DST spring gap shifts forward',read('DTSTART;TZID=Europe/Vienna:20260329T023000').von,'21:30');
  ok('ICS DST autumn fold chooses earlier instant',read('DTSTART;TZID=Europe/Vienna:20261025T023000').von,'20:30');
  const all=C.parseICS('BEGIN:VEVENT\nUID:date\nDTSTART;VALUE=DATE:20261224\nDTEND;VALUE=DATE:20261225\nSUMMARY:Feiertag\nEND:VEVENT')[0];ok('ICS all day local start',[all.datum,all.von,all.bis],[ '2026-12-24','','']);
}finally{if(oldTZ===undefined)delete process.env.TZ;else process.env.TZ=oldTZ}
const isolated=C.parseICS('BEGIN:VEVENT\nUID:first\nDTSTART:20261219T090000\nSUMMARY:Eins\nEND:VEVENT\nBEGIN:VEVENT\nUID:second\nDTSTART:20261220T090000\nEND:VEVENT')[1];ok('ICS missing property stays isolated',[isolated.ext_uid,isolated.titel],['second','']);
const x='BEGIN:VEVENT\nUID:u1\nDTSTART:20261219T090000\nDTEND:20261219T100000\nSUMMARY:Einheit\nEND:VEVENT';
const parsed=C.parseICS(x),duplicate=C.icsAbgleich({ereignis:[]},parsed.concat(parsed),'Kalender-Abo');ok('ICS duplicate within same feed',[duplicate.neu.length,duplicate.doppelt],[1,1]);
const oldEvent={id:'old',datum:parsed[0].datum,von:'09:00',bis:'10:00',titel:'Einheit',ext_uid:'u1',quelle:'CIS-Import',status_eingabe:'erledigt'};
const existing=C.icsAbgleich({ereignis:[oldEvent]},[{...parsed[0],datum:parsed[0].datum,von:'10:00'}]);ok('ICS same UID changed is report-only',[existing.neu.length,existing.aenderung.length,oldEvent.von,oldEvent.status_eingabe],[0,1,'09:00','erledigt']);
if(failed)process.exitCode=1;
