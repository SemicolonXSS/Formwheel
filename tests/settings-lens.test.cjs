'use strict';
const {settingsCount,expectedSettingsNames}=require('./fixtures/catalog-expectations.cjs');
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const lens=require('../assets/settings-lens.js');
const src=fs.readFileSync(require('node:path').join(__dirname,'../assets/app.js'),'utf8');
const source=vm.runInNewContext(src.slice(src.indexOf('const projects = ['),src.indexOf('window.FormwheelHubProjects = projects.filter'))+';hubDisplayProjects');
test('catalog unique, live cards plus common systems, no merged aliases or invalid URLs',()=>{
 const rows=lens.catalog(source);assert.equal(rows.length,settingsCount);assert.equal(new Set(rows.map(x=>x.name)).size,rows.length);assert.deepEqual(Array.from(rows,x=>x.name).sort(),expectedSettingsNames);
 for(const n of ['HUB','FORM GROUP','PLAY PASSPORT','TIME CAPSULE','FORM LAW','FORM SLIDE'])assert(rows.some(x=>x.name===n));
 for(const n of ['Game Festival','DAILY CHALLENGE','Atom','Vote','Animation'])assert(!rows.some(x=>x.name===n));
 assert.equal(lens.catalog([{name:'bad',url:'javascript:alert(1)'},{name:'foreign',url:'https://other.example/Formwheel/'}]).length,1);
});
test('each setting assigns exactly one honest scope per project',()=>{
 for(const key of Object.keys(lens.fields)){const all=lens.rows(source,key);assert.equal(all.length,settingsCount);assert.equal(['direct','local','unsupported','unknown'].reduce((n,s)=>n+lens.rows(source,key,s).length,0),all.length)}
 assert.equal(lens.rows(source,'hubLayout','direct').length,1);
 assert.equal(lens.rows(source,'hubLayout','unsupported').length,settingsCount-1);
 assert.equal(lens.rows(source,'sound','local','Pulse')[0].url,'https://semicolonxss.github.io/Formwheel/pulse.html#mute');
 assert.equal(lens.rows(source,'reducedMotion','local','Polyrhythm')[0].url,'https://semicolonxss.github.io/Formwheel/polyrhythm.html#deathEffect');
 assert.equal(lens.rows(source,'reducedMotion','unknown','FORM PARKING')[0].status,'unknown');
 assert.equal(lens.rows(source,'sound','unknown','HUB')[0].status,'unknown');
 assert.equal(lens.rows(source,'hubTheme','supported').length,2);
});
test('filter and search compose; unknown does not become unsupported',()=>{
 assert.equal(lens.rows(source,'reducedMotion','unsupported').length,0);
 assert.equal(lens.rows(source,'reducedMotion','supported','parking').length,0);
 assert.equal(lens.rows(source,'sound','all','소리',p=>p.name==='Pulse'?'소리':p.name)[0].name,'Pulse');
 assert.equal(lens.rows(source,'sound','all','does not exist').length,0);
 const fresh=[{name:'Future',url:'https://semicolonxss.github.io/Formwheel/future.html'}];
 assert.equal(lens.rows(fresh,'sound','unknown','Future').length,1);
});
