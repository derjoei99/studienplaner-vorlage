
import*as X from './xlsx-import.js';
let failed=0;
const ok=(n,a,b)=>{const pass=JSON.stringify(a)===JSON.stringify(b);console.log(pass?'OK  ':'FAIL',n,JSON.stringify(a),JSON.stringify(b));if(!pass)failed++};
const sheets={Namen:[['Hinweis'],['Name','Kurzname'],['Methoden der Sozialforschung','Meth'],['Statistik','Stat']],
 Studienfortschritt:[['LV','Sem.','ECTS','LV-Typ'],['Methoden der Sozialforschung',1,'5,0','VU'],['Statistik',1,4,'ILV']],
 Terminliste:[['Datum','Von','Bis','Termin','Art','Status','Verschoben auf'],
  [46368,0.375,0.520833,'Methoden der Sozialforschung','Vor Ort','erledigt',''],
  ['19.12.2026','9:00','12:30','Statistik','Online','in Arbeit',''],
  ['19.12.2026','9:00','12:30','Statistik','Online','in Arbeit',''],
  ['','','','leer','','','']]};
const m=X.mapWorkbook(sheets,{art:['Vor Ort','Online']});
ok('Fächer',m.fach.map(f=>[f.name,f.kurzname,f.ects]),[['Methoden der Sozialforschung','Meth',5],['Statistik','Stat',4]]);
ok('Termine',m.ereignis.length,2);ok('Datum Serial',m.ereignis[0].datum,'2026-12-12');
ok('Zeit',[m.ereignis[0].von,m.ereignis[0].bis],['09:00','12:30']);
ok('Status',[m.ereignis[0].status_eingabe,m.ereignis[1].status_eingabe],['erledigt','offen']);
ok('Quelle Excel',[...new Set(m.ereignis.map(e=>e.quelle))],['Excel-Import']);
const legacy={id:'legacy',datum:'2026-12-12',von:'09:00',bis:'12:30',titel:'Methoden der Sozialforschung',art:'Vor Ort',quelle:'manuell',status_eingabe:'erledigt'};
const manual={id:'manual',datum:'2026-12-24',von:'10:00',titel:'Eigener Termin',quelle:'App',status_eingabe:'offen',notiz:'bleibt erhalten'};
const calendar={id:'ics',datum:'2026-12-25',von:'11:00',titel:'Kalendertermin',quelle:'Kalender-Abo',ext_uid:'u-calendar',status_eingabe:'erledigt'};
const db={semester:[],fach:[{id:'F1',name:'Statistik',kurzname:'Stat'}],ereignis:[legacy,manual,calendar],erledigung:[],note:[],einstellung:{eigene:'nicht überschreiben'}};
const r=X.mergeImport(db,m);ok('Merge neue/verfügbar',[r.neu.fach.length,r.neu.ereignis.length,r.vorhanden],[1,1,2]);
X.applyMerge(db,r);ok('Vorhandene Einträge bleiben erhalten',db.ereignis.slice(0,3),[legacy,manual,calendar]);
ok('Neuer Exceltermin korrekt gekennzeichnet',db.ereignis[3].quelle,'Excel-Import');
const again=X.mergeImport(db,m);ok('Wiederholter Import erzeugt keine Duplikate',[again.neu.fach.length,again.neu.ereignis.length,again.vorhanden],[0,0,4]);
if(failed)process.exitCode=1;
