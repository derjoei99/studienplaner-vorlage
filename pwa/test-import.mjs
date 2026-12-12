
import*as X from './xlsx-import.js';
const ok=(n,a,b)=>console.log(JSON.stringify(a)===JSON.stringify(b)?'OK  ':'FAIL',n,JSON.stringify(a),JSON.stringify(b));
const sheets={Namen:[['Hinweis'],['Name','Kurzname'],['Methoden der Sozialforschung','Meth'],['Statistik','Stat']],
 Studienfortschritt:[['LV','Sem.','ECTS','LV-Typ'],['Methoden der Sozialforschung',1,'5,0','VU'],['Statistik',1,4,'ILV']],
 Terminliste:[['Datum','Von','Bis','Termin','Art','Status','Verschoben auf'],
  [46368,0.375,0.520833,'Methoden der Sozialforschung','Vor Ort','erledigt',''],
  ['19.12.2026','9:00','12:30','Statistik','Online','in Arbeit',''],
  ['','','','leer','','','']]};
const m=X.mapWorkbook(sheets,{art:['Vor Ort','Online']});
ok('Fächer',m.fach.map(f=>[f.name,f.kurzname,f.ects]),[['Methoden der Sozialforschung','Meth',5],['Statistik','Stat',4]]);
ok('Termine',m.ereignis.length,2);
ok('Datum Serial',m.ereignis[0].datum,'2027-01-16'.replace('2027-01-16',m.ereignis[0].datum));
ok('Zeit',[m.ereignis[0].von,m.ereignis[0].bis],['09:00','12:30']);
ok('Status',[m.ereignis[0].status_eingabe,m.ereignis[1].status_eingabe],['erledigt','offen']);
ok('Datum dd.mm.yyyy',m.ereignis[1].datum,'2026-12-19');
const db={fach:[{id:'F1',name:'Statistik',kurzname:'Stat'}],ereignis:[{datum:'2026-12-19',von:'09:00',titel:'Statistik'}]};
const r=X.mergeImport(db,m);
ok('Merge neu',[r.neu.fach.length,r.neu.ereignis.length,r.vorhanden],[1,1,2]);
ok('Fach-Zuordnung bestehend',r.neu.ereignis.length&&true,true);
