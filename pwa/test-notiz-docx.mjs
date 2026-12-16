import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildNotizDocx,DOCX_MIME} from './v2/notiz-docx.js';

const blob=buildNotizDocx('Lernplan & <Notizen>',[
  {typ:'notiz',text:'Erste Zeile\n\nGrüße: äöü ß 🙂 & < >'},
  {typ:'notiz',text:'Zweiter Block'}
]);
assert.equal(blob.type,DOCX_MIME,'richtiger DOCX-MIME-Typ');
const bytes=new Uint8Array(await blob.arrayBuffer()),view=new DataView(bytes.buffer);
assert.equal(view.getUint32(0,true),0x04034b50,'ZIP local-header signature');
const dec=new TextDecoder(),parts=new Map();let pos=0;
while(pos+30<=bytes.length&&view.getUint32(pos,true)===0x04034b50){
  const size=view.getUint32(pos+18,true),nameLen=view.getUint16(pos+26,true),extraLen=view.getUint16(pos+28,true);
  const name=dec.decode(bytes.subarray(pos+30,pos+30+nameLen)),start=pos+30+nameLen+extraLen;
  parts.set(name,dec.decode(bytes.subarray(start,start+size)));pos=start+size;
}
assert.equal(parts.size,7,'DOCX enthält sieben erforderliche Package-Teile');
assert.ok(parts.has('[Content_Types].xml'));
assert.ok(parts.has('_rels/.rels'));
assert.ok(parts.has('word/document.xml'));
const document=parts.get('word/document.xml');
assert.ok(document.includes('Lernplan &amp; &lt;Notizen&gt;'),'Titel ist XML-sicher codiert');
assert.ok(document.includes('Grüße: äöü ß 🙂 &amp; &lt; &gt;'),'UTF-8 und Sonderzeichen bleiben erhalten');
assert.ok(document.includes('Notiz 1')&&document.includes('Notiz 2'),'mehrere Notizblöcke werden betitelt');
assert.ok((document.match(/<w:p>/g)||[]).length>=7,'Zeilen und Leerzeilen werden als Word-Absätze ausgegeben');
const out='/tmp/studienplaner-notiz-export-test.docx';fs.writeFileSync(out,bytes);console.log('OK DOCX-Struktur, Text und XML-Escaping; Testdatei:',out);
