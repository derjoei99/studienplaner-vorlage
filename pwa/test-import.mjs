
import*as X from './xlsx-import.js';
let failed=0;
const ok=(n,a,b)=>{const pass=JSON.stringify(a)===JSON.stringify(b);console.log(pass?'OK  ':'FAIL',n,JSON.stringify(a),JSON.stringify(b));if(!pass)failed++};
const sheets={Namen:[['Hinweis'],['Name','Kurzname'],['Methoden der Sozialforschung','Meth'],['Statistik','Stat']],
 Studienfortschritt:[['LV','Sem.','ECTS','LV-Typ'],['Methoden der Sozialforschung',1,'5,0','VU'],['Statistik',1,4,'ILV']],
 Terminliste:[['Datum','Von','Bis','Termin','Art','Status','Verschoben auf'],
  [46368,0.375,0.520833,'Methoden der Sozialforschung','Vor Ort','erledigt',''],
  ['19.12.2026','9:00','12:30','Statistik','Online','in Arbeit',''],
  ['19.12.2026','9:00','12:30','Statistik','Online','in Arbeit',''],
  ['','','','leer','','','']],
 Erledigungen:[['Hinweis'],['','Datum','Erledigen bis','Uhrzeit von','Uhrzeit bis','Bereich','Kategorie','Aufgabe für','Aus Terminliste','Genaue Aufgabe','Status (Override)','Status aktuell'],
  ['','08.12.2026','11.12.2026','15:00','17:00','Schreiben','HWN','Methoden der Sozialforschung','Abgaben Methoden','Fact Sheet','','erledigt'],
  ['','12.12.2026','16.12.2026','','','Recherche','HWN','Statistik','','Datenauswertung','','in Arbeit'],
  ['','08.12.2026','11.12.2026','','','Prüfung','HWN','Statistik','','Wiederholung','abgegeben','offen'],
  ['','08.12.2026','11.12.2026','15:00','17:00','Schreiben','HWN','Methoden der Sozialforschung','Abgaben Methoden','Fact Sheet','','erledigt']]};
const m=X.mapWorkbook(sheets,{art:['Vor Ort','Online']});
const nichtUni=X.mapWorkbook({Erledigungen:[['Hinweis'],['','Datum','Erledigen bis','Uhrzeit von','Uhrzeit bis','Bereich','Kategorie','Aufgabe für','Aus Terminliste','Genaue Aufgabe','Status (Override)','Status aktuell'],['','15.12.2026','18.12.2026','','','Arzttermin','Gesundheit & Arzt','','','Vorsorgeuntersuchung','','offen']]},{art:['Vor Ort']}).erledigung[0];
ok('Nicht-Uni-Erledigung mit Excel-Kategorie und Art',[nichtUni.kategorie,nichtUni.bereich,nichtUni.titel,nichtUni.fach_id],['Gesundheit & Arzt','Arzttermin','Vorsorgeuntersuchung',null]);
ok('Fächer',m.fach.map(f=>[f.name,f.kurzname,f.ects]),[['Methoden der Sozialforschung','Meth',5],['Statistik','Stat',4]]);
ok('Termine',m.ereignis.length,2);ok('Datum Serial',m.ereignis[0].datum,'2026-12-12');
ok('Zeit',[m.ereignis[0].von,m.ereignis[0].bis],['09:00','12:30']);
ok('Status',[m.ereignis[0].status_eingabe,m.ereignis[1].status_eingabe],['erledigt','in Arbeit']);
ok('Quelle Excel',[...new Set(m.ereignis.map(e=>e.quelle))],['Excel-Import']);
ok('Excel-Erledigungen Zeitraum und Status',[...new Set(m.erledigung.map(e=>JSON.stringify([e.datum,e.erledigen_bis,e.status_eingabe])))].map(JSON.parse),[['2026-12-08','2026-12-11','erledigt'],['2026-12-12','2026-12-16','in Arbeit'],['2026-12-08','2026-12-11','abgegeben']]);
const legacy={id:'legacy',datum:'2026-12-12',von:'09:00',bis:'12:30',titel:'Methoden der Sozialforschung',art:'Vor Ort',quelle:'manuell',status_eingabe:'erledigt'};
const manual={id:'manual',datum:'2026-12-24',von:'10:00',titel:'Eigener Termin',quelle:'App',status_eingabe:'offen',notiz:'bleibt erhalten'};
const calendar={id:'ics',datum:'2026-12-25',von:'11:00',titel:'Kalendertermin',quelle:'Kalender-Abo',ext_uid:'u-calendar',status_eingabe:'erledigt'};
const db={semester:[],fach:[{id:'F1',name:'Statistik',kurzname:'Stat'}],ereignis:[legacy,manual,calendar],erledigung:[],note:[],einstellung:{eigene:'nicht überschreiben'}};
const r=X.mergeImport(db,m);ok('Merge neue/verfügbar',[r.neu.fach.length,r.neu.ereignis.length,r.neu.erledigung.length,r.vorhanden],[1,1,3,3]);
X.applyMerge(db,r);ok('Vorhandene Einträge bleiben erhalten',db.ereignis.slice(0,3),[legacy,manual,calendar]);
ok('Neuer Exceltermin korrekt gekennzeichnet',db.ereignis[3].quelle,'Excel-Import');
ok('Excel-Erledigungen führen Start und Ende mit',db.erledigung.map(e=>[e.datum,e.erledigen_bis]),[['2026-12-08','2026-12-11'],['2026-12-12','2026-12-16'],['2026-12-08','2026-12-11']]);
const again=X.mergeImport(db,m);ok('Wiederholter Import erzeugt keine Duplikate',[again.neu.fach.length,again.neu.ereignis.length,again.neu.erledigung.length,again.vorhanden],[0,0,0,8]);
if(failed)process.exitCode=1;
