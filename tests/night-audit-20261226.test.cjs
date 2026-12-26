'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),baseline=process.env.FORMWHEEL_AUDIT_BASELINE;
function source(file){const old=baseline&&path.join(baseline,file);return fs.readFileSync(old&&fs.existsSync(old)?old:path.join(root,file),'utf8')}
const game={index:0,level:1,score:200,counts:{PERFECT:5,GOOD:0},notes:Array(5).fill({})};
function afterbeat(raw,writeFails=false){
 const html=source('afterbeat.html'),start=html.indexOf('const recordKey='),end=html.indexOf('const effects=[];',start);
 assert.ok(start>=0&&end>start);
 const record={textContent:''},nodes={track:{value:'0'},level:{selectedIndex:1},record};
 const map=new Map([['formwheel.afterbeat.records.v2',raw]]);
 const localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>{if(writeFails)throw Error('quota');map.set(k,v)}};
 const context=vm.createContext({localStorage,$:id=>nodes[id],game});
 vm.runInContext(html.slice(start,end),context);
 return {save:()=>vm.runInContext('saveRecord(game)',context),show:()=>vm.runInContext('showRecord()',context),map,record};
}
test('Afterbeat refuses to overwrite malformed record data',()=>{
 const h=afterbeat('{broken');h.save();assert.equal(h.map.get('formwheel.afterbeat.records.v2'),'{broken');assert.match(h.record.textContent,/저장|보존/);
});
test('Afterbeat updates valid chart records without dropping future fields or other charts',()=>{
 const h=afterbeat(JSON.stringify({'0:1':{score:80,accuracy:50,extra:42},'1:1':{score:999,accuracy:99}}));h.save();
 const value=JSON.parse(h.map.get('formwheel.afterbeat.records.v2'));assert.deepEqual(value['0:1'],{score:200,accuracy:100,extra:42});assert.deepEqual(value['1:1'],{score:999,accuracy:99});
});
test('Afterbeat storage quota failure shows warning and keeps existing record',()=>{
 const raw=JSON.stringify({'0:1':{score:100,accuracy:80}}),h=afterbeat(raw,true);h.save();assert.equal(h.map.get('formwheel.afterbeat.records.v2'),raw);assert.match(h.record.textContent,/저장 실패/);
});
test('Afterbeat rejects an invalid individual chart record without overwriting other fields',()=>{
 const raw=JSON.stringify({'0:1':{score:'bad',accuracy:80,other:true},'2:1':{score:15,accuracy:10}}),h=afterbeat(raw);h.save();assert.equal(h.map.get('formwheel.afterbeat.records.v2'),raw);assert.match(h.record.textContent,/저장 실패/);
});
test('Quest mission candidates exist and are selectable individually in current Hub catalog',()=>{
 const html=source('quest.html'),raw=html.match(/const choices=(\[\[.*?\]\]);/);assert.ok(raw);
 const choices=JSON.parse(raw[1]),app=fs.readFileSync(path.join(root,'assets/app.js'),'utf8'),begin=app.indexOf('const projects = [')+'const projects = '.length,end=app.indexOf('\n];',begin)+2;
 const projects=vm.runInNewContext(app.slice(begin,end));assert.ok(Array.isArray(projects));
 for(const [id,,name,url] of choices){const project=projects.find(p=>p.name.toLowerCase()===id);assert.ok(project,'missing '+name);assert.ok(!project.mergedInto,name+' is not independently selectable');assert.equal(new URL(project.url).origin+new URL(project.url).pathname,new URL(url).origin+new URL(url).pathname)}
});
