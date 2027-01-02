import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {readResume,paletteAudit,contrastRatio,gameEntryAggregate,parseA21Analytics} from '../shared/hub-experience-core.mjs';
test('resume URLs read known stage only, reject fake malformed or locked selection',()=>{
 const records=new Map([['fw-grid-selected-stage-v1','2'],['fw-grid-signal-run-v2','{"0":{"turns":8,"hp":5},"1":{"turns":9,"hp":4}}'],['fw:hub:resume:parking:v1','{"mode":"shift","stage":34}']]);const storage={getItem:k=>records.get(k)||null};
 assert.equal(readResume(storage,'Grid').label,'GRID 3단계 이어하기');assert.equal(readResume(storage,'FORM PARKING').url,'./parking.html?mode=shift&stage=34');
 records.set('fw-grid-selected-stage-v1','12');assert.equal(readResume(storage,'Grid'),null);
 records.set('fw:hub:resume:parking:v1','{"mode":"custom","stage":2}');assert.equal(readResume(storage,'FORM PARKING'),null);
 assert.equal(readResume({getItem(){throw Error('blocked')}},'Grid'),null);
});
test('contrast uses WCAG relative luminance and marks low contrast',()=>{
 assert.equal(contrastRatio('#000000','#ffffff'),21);assert.equal(contrastRatio('#ffffff','#ffffff'),1);assert.equal(contrastRatio('red','#ffffff'),null);
 const audit=paletteAudit({ink:'#000000',panel:'#ffffff',bg:'#fff5fa',mint:'#b7b0ef',muted:'#555555',accent:'#000000','accent-on':'#ffffff'});
 assert.equal(audit.length,6);assert.ok(audit.every(x=>x.pass));assert.equal(paletteAudit({ink:'#ffffff',panel:'#ffffff'})[0].pass,false);
});
test('anonymous aggregate deduplicates visitor records, excludes tools and unrecognized generic rows, suppresses small segments',()=>{
 const rows=Array.from({length:8},(_,i)=>['uid'+i,{projectMs:i<5?{grid:60000,parking:0}:i===5?{Formwheel:100000}:i===6?{tool:100000}:{},projectVisits:i===7?{parking:1}:null}]);
 const x=gameEntryAggregate(rows,['grid','parking']);assert.deepEqual(x,{schema:1,recorded:6,engaged:5,denominator:8});assert.deepEqual(gameEntryAggregate(rows.slice(0,4),['grid']),{schema:1,recorded:null,engaged:null,denominator:null});
 assert.deepEqual(parseA21Analytics({schema:1,total:8,returning:5,gameEntry:x,updatedAt:100}),{total:8,returning:5,recorded:6,engaged:5,updatedAt:100});
 assert.equal(parseA21Analytics({schema:1,total:8,gameEntry:{...x,denominator:999}}).recorded,null);
});
test('all active catalog Korean descriptions have exact English dictionary translations',()=>{
 const source=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
 const rows=vm.runInNewContext(source.match(/const projects\s*=\s*(\[[\s\S]*?\n\]);/)[1]).filter(p=>!p.mergedInto&&!p.retired);
 const source2=fs.readFileSync(new URL('../shared/formwheel-i18n.js',import.meta.url),'utf8');
 const lex=vm.runInNewContext(source2.slice(source2.indexOf('const lex'),source2.indexOf('const extra'))+'\nlex');
 assert.equal(rows.length,79);assert.ok(rows.some(p=>p.name==="FORM GROUP"&&p.hubCommon===true));assert.equal(rows.filter(p=>typeof lex[p.description]!=='string'||!/[A-Za-z]/.test(lex[p.description])).length,0);
});
