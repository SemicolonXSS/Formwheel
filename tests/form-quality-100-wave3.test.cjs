'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const between=(s,a,b)=>{const i=s.indexOf(a);assert(i>=0,a);const j=s.indexOf(b,i);assert(j>i,b);return s.slice(i,j)};
const code=read('code.html'),atom=read('atom.html');
function codeHarness(initial={}){
 const data=new Map(Object.entries(initial)),nodes=new Map(),faults={read:null,write:false};
 const node=()=>({value:'',textContent:'',hidden:false,events:{},addEventListener(k,fn){this.events[k]=fn},focus(){}});
 const $=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
 const language=node(),editor=node(),status=node();language.value='html';
 const ctx=vm.createContext({$,language,editor,status,current:-1,preview:node(),output:node(),fwGuide:node(),problems:[{langs:['html'],starter:'problem HTML'},{langs:['python'],starter:'problem Python'}],starters:{html:'starter HTML',python:'starter Python'},localStorage:{getItem:k=>{if(faults.read===k||faults.read==='*')throw Error('read blocked');return data.get(k)??null},setItem:(k,v)=>{if(faults.write)throw Error('quota');data.set(k,v)},removeItem:k=>data.delete(k)},highlightCode(){},renderProblem(){},renderList(){},checkHtmlExample(){return false},problemChoice:{value:'1'},problemLanguage:{value:'python'},problemDialog:{close(){}}});
 vm.runInContext(between(code,"const key=lang=>","editor.addEventListener('keydown'"),ctx);
 vm.runInContext(between(code,"$('startProblem').onclick=","function runHtml()"),ctx);
 return {ctx,language,editor,status,$,data,faults,run:s=>vm.runInContext(s,ctx)};
}
test('Code retains unsaved editor and stdin when language change cannot save',()=>{
 const h=codeHarness();h.run('load()');h.editor.value='unsaved HTML';h.$('stdin').value='input';h.faults.write=true;
 h.language.value='python';h.language.events.change();
 assert.equal(h.language.value,'html');assert.equal(h.editor.value,'unsaved HTML');assert.equal(h.$('stdin').value,'input');
});
test('Code keeps unsaved work when opening a problem or free mode after saving fails',()=>{
 const h=codeHarness();h.run('load()');h.editor.value='unsaved';h.faults.write=true;h.$('startProblem').onclick();
 assert.equal(h.editor.value,'unsaved');assert.equal(h.ctx.current,-1);
 h.ctx.current=0;h.language.value='html';h.editor.value='problem draft';h.$('freeMode').events.click();
 assert.equal(h.ctx.current,0);assert.equal(h.editor.value,'problem draft');
});
test('Code does not overwrite an existing target draft when reading it fails',()=>{
 const h=codeHarness({'fw-code-v1-python':'existing Python'});h.run('load()');h.editor.value='HTML draft';h.faults.read='fw-code-v1-python';
 h.language.value='python';h.language.events.change();
 assert.equal(h.language.value,'html');assert.equal(h.editor.value,'HTML draft');assert.equal(h.data.get('fw-code-v1-python'),'existing Python');
});
function atomHarness(raw){
 const key='formwheel.revival.atom.v1',data=new Map(raw===undefined?[]:[[key,raw]]),faults={write:false};
 const ctx=vm.createContext({document:{},localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(faults.write)throw Error('quota');data.set(k,v)}}});
 vm.runInContext(between(atom,"const KEY='formwheel.revival.atom.v1'","const shuffle=a=>"),ctx);
 return {data,key,faults,run:s=>vm.runInContext(s,ctx)};
}
test('Atom preserves unreadable collection records instead of replacing them with defaults',()=>{
 const h=atomHarness('{broken');h.run('record.correct++;saveRecord()');
 assert.equal(h.data.get(h.key),'{broken');assert.equal(h.run('saveFailed'),true);
});
test('Atom clears its failure indicator after a successful retry and preserves other fields',()=>{
 const h=atomHarness(JSON.stringify({found:[1],wrong:[],correct:1,sessions:2,future:{version:4}}));
 h.faults.write=true;h.run('record.correct++;saveRecord()');assert.equal(h.run('saveFailed'),true);
 h.faults.write=false;h.run('saveRecord()');assert.equal(h.run('saveFailed'),false);
 const saved=JSON.parse(h.data.get(h.key));assert.equal(saved.correct,2);assert.deepEqual(saved.found,[1]);assert.deepEqual(saved.future,{version:4});
});
const loop=read('loop.html');
function loopHarness(initial){
 const data=new Map(Object.entries(initial)),nodes=new Map();
 const $=id=>{if(!nodes.has(id))nodes.set(id,{value:0,textContent:''});return nodes.get(id)};
 const ctx=vm.createContext({document:{getElementById:id=>$(id.replace(/^ls-/,''))},localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},confirm:()=>true,stop(){},render(){}});
 vm.runInContext(between(loop,"const $=id=>document.getElementById('ls-'","function analysis()"),ctx);
 vm.runInContext(between(loop,"$('save').onclick=()=>{","$('copy').onclick="),ctx);
 return {data,$,run:s=>vm.runInContext(s,ctx)};
}
test('Loop protects unreadable Studio project and scene collection separately',()=>{
 const key='fw-loop-studio-v1',scenes='fw-loop-studio-scenes-v1';
 const h=loopHarness({[key]:'{broken',[scenes]:'{bad'});
 h.$('save').onclick();h.$('store-scene').onclick();
 assert.equal(h.data.get(key),'{broken');assert.equal(h.data.get(scenes),'{bad');
 h.$('export').onclick();assert.equal(JSON.parse(h.$('code').value).v,1);
});
test('Loop saving a valid scene preserves opaque unsupported slots and extra slots',()=>{
 const key='fw-loop-studio-scenes-v1',opaque={v:99,details:'future'};
 const original=[opaque,null,null,null,{extra:true}];const h=loopHarness({[key]:JSON.stringify(original)});
 h.$('scene').value=1;h.$('store-scene').onclick();const saved=JSON.parse(h.data.get(key));
 assert.deepEqual(saved[0],opaque);assert.deepEqual(saved[4],original[4]);assert.equal(saved[1].v,1);
});
test('Code normal language switching saves original draft and input under original keys and restores target',()=>{
 const h=codeHarness({'fw-code-v1-python':'saved Python','fw-code-stdin-v1-python--1':'old input'});h.run('load()');
 h.editor.value='HTML work';h.$('stdin').value='HTML input';h.language.value='python';h.language.events.change();
 assert.equal(h.editor.value,'saved Python');assert.equal(h.$('stdin').value,'old input');
 assert.equal(h.data.get('fw-code-v1-html'),'HTML work');assert.equal(h.data.get('fw-code-stdin-v1-html--1'),'HTML input');
 assert.equal(h.data.get('fw-code-v1-python'),'saved Python');assert.equal(JSON.parse(h.data.get('fw-code-workspace-v1')).language,'python');
 h.language.value='html';h.language.events.change();assert.equal(h.editor.value,'HTML work');
});
test('Code protects the initial workspace when read fails even after storage becomes writable',()=>{
 const h=codeHarness({'fw-code-v1-html':'old HTML'});h.faults.read='fw-code-v1-html';h.run('load(true)');
 h.faults.read=null;h.editor.value='new unsaved HTML';assert.equal(h.run('save()'),false);
 assert.equal(h.data.get('fw-code-v1-html'),'old HTML');assert.match(h.$('saveState').textContent,/자동 저장을 중지/);
});
test('Code target stdin read failure preserves both source and destination',()=>{
 const h=codeHarness({'fw-code-v1-python':'old code','fw-code-stdin-v1-python--1':'secret input'});h.run('load()');
 h.editor.value='HTML work';h.faults.read='fw-code-stdin-v1-python--1';h.language.value='python';h.language.events.change();
 assert.equal(h.language.value,'html');assert.equal(h.editor.value,'HTML work');assert.equal(h.data.get('fw-code-stdin-v1-python--1'),'secret input');
});
test('Loop damaged current composition does not block saving a separate intact scene collection',()=>{
 const state='fw-loop-studio-v1',scenes='fw-loop-studio-scenes-v1';
 const h=loopHarness({[state]:'{broken',[scenes]:'[null,null,null,null]'});
 h.$('scene').value=2;h.$('store-scene').onclick();assert.equal(JSON.parse(h.data.get(scenes))[2].v,1);assert.equal(h.data.get(state),'{broken');
});
