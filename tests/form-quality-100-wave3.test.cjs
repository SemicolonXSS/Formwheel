'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const between=(s,a,b)=>{const i=s.indexOf(a);assert(i>=0,a);const j=s.indexOf(b,i);assert(j>i,b);return s.slice(i,j)};
const code=read('code.html'),atom=read('atom.html');
function codeHarness(initial={},sharedData=null,locks=null){
 const data=sharedData??new Map(Object.entries(initial)),nodes=new Map(),faults={read:null,write:false,writeKey:null};
 const node=()=>({value:'',textContent:'',hidden:false,events:{},addEventListener(k,fn){this.events[k]=fn},focus(){}});
 const $=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
 const language=node(),editor=node(),status=node();language.value='html';
 const ctx=vm.createContext({$,language,editor,status,navigator:{locks},confirm:()=>true,current:-1,preview:node(),output:node(),fwGuide:node(),problems:[{langs:['html'],starter:'problem HTML'},{langs:['python'],starter:'problem Python'}],starters:{html:'starter HTML',python:'starter Python'},localStorage:{getItem:k=>{if(faults.read===k||faults.read==='*')throw Error('read blocked');return data.get(k)??null},setItem:(k,v)=>{if(faults.write||faults.writeKey===k)throw Error('quota');data.set(k,v)},removeItem:k=>data.delete(k)},highlightCode(){},renderProblem(){},renderList(){},checkHtmlExample(){return false},problemChoice:{value:'1'},problemLanguage:{value:'python'},problemDialog:{close(){}}});
 vm.runInContext(between(code,"const key=lang=>","editor.addEventListener('keydown'"),ctx);
 vm.runInContext(between(code,"$('startProblem').onclick=","function runHtml()"),ctx);
 vm.runInContext(between(code,"editor.addEventListener('keydown'","function renderProblem()"),ctx);
 vm.runInContext(between(code,"$('reset').onclick=","$('download').onclick="),ctx);
 return {ctx,language,editor,status,$,data,faults,run:s=>vm.runInContext(s,ctx)};
}
test('Code retains unsaved editor and stdin when language change cannot save',async()=>{
 const h=codeHarness();h.run('load()');h.editor.value='unsaved HTML';h.$('stdin').value='input';h.faults.write=true;
 h.language.value='python';await h.language.events.change();
 assert.equal(h.language.value,'html');assert.equal(h.editor.value,'unsaved HTML');assert.equal(h.$('stdin').value,'input');
});
test('Code keeps unsaved work when opening a problem or free mode after saving fails',async()=>{
 const h=codeHarness();h.run('load()');h.editor.value='unsaved';h.faults.write=true;await h.$('startProblem').onclick();
 assert.equal(h.editor.value,'unsaved');assert.equal(h.ctx.current,-1);
 h.ctx.current=0;h.language.value='html';h.editor.value='problem draft';await h.$('freeMode').events.click();
 assert.equal(h.ctx.current,0);assert.equal(h.editor.value,'problem draft');
});
test('Code does not overwrite an existing target draft when reading it fails',async()=>{
 const h=codeHarness({'fw-code-v1-python':'existing Python'});h.run('load()');h.editor.value='HTML draft';h.faults.read='fw-code-v1-python';
 h.language.value='python';await h.language.events.change();
 assert.equal(h.language.value,'html');assert.equal(h.editor.value,'HTML draft');assert.equal(h.data.get('fw-code-v1-python'),'existing Python');
});
function atomHarness(raw){
 const key='formwheel.revival.atom.v1',data=new Map(raw===undefined?[]:[[key,raw]]),faults={write:false};
 const ctx=vm.createContext({document:{},localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(faults.write||faults.writeKey===k)throw Error('quota');data.set(k,v)}}});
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
test('Code normal language switching saves original draft and input under original keys and restores target',async()=>{
 const h=codeHarness({'fw-code-v1-python':'saved Python','fw-code-stdin-v1-python--1':'old input'});h.run('load()');
 h.editor.value='HTML work';h.$('stdin').value='HTML input';h.language.value='python';await h.language.events.change();
 assert.equal(h.editor.value,'saved Python');assert.equal(h.$('stdin').value,'old input');
 assert.deepEqual(JSON.parse(h.data.get('fw-code-snapshot-v1-html--1')),{v:1,code:'HTML work',stdin:'HTML input'});
 assert.equal(h.data.get('fw-code-v1-python'),'saved Python');assert.equal(JSON.parse(h.data.get('fw-code-workspace-v1')).language,'python');
 h.language.value='html';await h.language.events.change();assert.equal(h.editor.value,'HTML work');
});
test('Code protects the initial workspace when read fails even after storage becomes writable',async()=>{
 const h=codeHarness({'fw-code-v1-html':'old HTML'});h.faults.read='fw-code-v1-html';h.run('load(true)');
 h.faults.read=null;h.editor.value='new unsaved HTML';assert.equal(await h.run('save()'),false);
 assert.equal(h.data.get('fw-code-v1-html'),'old HTML');assert.match(h.$('saveState').textContent,/자동 저장을 중지/);
});
test('Code target stdin read failure preserves both source and destination',async()=>{
 const h=codeHarness({'fw-code-v1-python':'old code','fw-code-stdin-v1-python--1':'secret input'});h.run('load()');
 h.editor.value='HTML work';h.faults.read='fw-code-stdin-v1-python--1';h.language.value='python';await h.language.events.change();
 assert.equal(h.language.value,'html');assert.equal(h.editor.value,'HTML work');assert.equal(h.data.get('fw-code-stdin-v1-python--1'),'secret input');
});
test('Loop damaged current composition does not block saving a separate intact scene collection',()=>{
 const state='fw-loop-studio-v1',scenes='fw-loop-studio-scenes-v1';
 const h=loopHarness({[state]:'{broken',[scenes]:'[null,null,null,null]'});
 h.$('scene').value=2;h.$('store-scene').onclick();assert.equal(JSON.parse(h.data.get(scenes))[2].v,1);assert.equal(h.data.get(state),'{broken');
});

test('Code snapshot write failure preserves the entire previously saved draft and input',async()=>{
 const h=codeHarness({'fw-code-v1-html':'legacy code','fw-code-stdin-v1-html--1':'legacy stdin'});h.run('load()');
 h.editor.value='first code';h.$('stdin').value='first input';assert.equal(await h.run('save()'),true);
 const k='fw-code-snapshot-v1-html--1',before=h.data.get(k);assert.ok(before);
 h.editor.value='second code';h.$('stdin').value='second input';h.faults.writeKey=k;
 assert.equal(await h.run('save()'),false);assert.equal(h.data.get(k),before);assert.equal(h.data.get('fw-code-v1-html'),'legacy code');
 const restored=codeHarness({},h.data);restored.run('load()');assert.equal(restored.editor.value,'first code');assert.equal(restored.$('stdin').value,'first input');
});
test('Code stale tab preserves its own editor and refuses to overwrite a more recent snapshot',async()=>{
 const first=codeHarness(),second=codeHarness({},first.data);first.run('load()');second.run('load()');
 first.editor.value='first tab';first.$('stdin').value='first input';assert.equal(await first.run('save()'),true);
 second.editor.value='second tab';second.$('stdin').value='second input';assert.equal(await second.run('save()'),false);
 assert.equal(second.editor.value,'second tab');assert.equal(second.$('stdin').value,'second input');assert.match(second.$('saveState').textContent,/다른 탭/);
 assert.equal(JSON.parse(first.data.get('fw-code-snapshot-v1-html--1')).code,'first tab');
});
test('Code corrupt snapshot is not replaced by legacy or new editor content',async()=>{
 const k='fw-code-snapshot-v1-html--1',h=codeHarness({[k]:'{broken','fw-code-v1-html':'legacy'});
 h.run('load(true)');h.editor.value='new';assert.equal(await h.run('save()'),false);assert.equal(h.data.get(k),'{broken');
});
test('Code workspace preference failure does not split or discard a saved snapshot',async()=>{
 const h=codeHarness();h.run('load()');h.editor.value='code';h.$('stdin').value='input';h.faults.writeKey='fw-code-workspace-v1';
 assert.equal(await h.run('save()'),true);assert.match(h.$('saveState').textContent,/위치 저장 실패/);
 assert.deepEqual(JSON.parse(h.data.get('fw-code-snapshot-v1-html--1')),{v:1,code:'code',stdin:'input'});
});

test('Code reset is atomic and does not revive legacy state after reloading',async()=>{
 const k='fw-code-snapshot-v1-html--1',h=codeHarness({'fw-code-v1-html':'legacy','fw-code-stdin-v1-html--1':'legacy stdin'});
 h.run('load()');h.faults.writeKey=k;await h.$('reset').onclick();assert.equal(h.editor.value,'legacy');assert.equal(h.$('stdin').value,'legacy stdin');
 h.faults.writeKey=null;await h.$('reset').onclick();assert.deepEqual(JSON.parse(h.data.get(k)),{v:1,code:null,stdin:null});
 const restored=codeHarness({},h.data);restored.run('load()');assert.equal(restored.editor.value,'starter HTML');assert.equal(restored.$('stdin').value,'');
 assert.equal(h.data.get('fw-code-v1-html'),'legacy');
});
test('Code keyboard escape and shift-tab do not consume focus navigation',async()=>{
 const h=codeHarness();h.run('load()');h.editor.selectionStart=h.editor.selectionEnd=0;
 h.editor.setRangeText=t=>{h.editor.value=t+h.editor.value};h.editor.setSelectionRange=()=>{};
 function key(key,shiftKey=false){let prevented=false;h.editor.events.keydown({key,shiftKey,preventDefault(){prevented=true}});return prevented}
 assert.equal(key('Tab'),true);assert.match(h.editor.value,/^  /);assert.equal(key('Escape'),false);assert.equal(key('Tab'),false);assert.equal(key('Shift'),false);assert.equal(key('Tab',true),false);assert.equal(key('Tab'),true);
 await h.run("draftQueue");
 assert.match(code,/aria-describedby="code-keyboard-help"/);assert.match(code,/id="code-keyboard-help"/);
});

function mockLocks(){
 const tails=new Map(),requests=[],active=new Set();
 return {requests,active,request(name,options,callback){
  assert.equal(options.mode,'exclusive');requests.push(name);
  const next=(tails.get(name)||Promise.resolve()).then(async()=>{
   assert.equal(active.has(name),false);active.add(name);
   try{return await callback({name})}finally{active.delete(name)}
  });
  tails.set(name,next.catch(()=>{}));return next;
 }};
}
test('Code competing tabs serialize the read and write in one exclusive workspace lock',async()=>{
 const locks=mockLocks(),a=codeHarness({},null,locks),b=codeHarness({},a.data,locks);
 a.run('load()');b.run('load()');
 a.editor.value='A';a.$('stdin').value='input A';b.editor.value='B';b.$('stdin').value='input B';
 const results=await Promise.all([a.run('save()'),b.run('save()')]);
 assert.deepEqual(results,[true,false]);assert.equal(locks.requests.length,2);assert.equal(locks.requests[0],locks.requests[1]);
 assert.deepEqual(JSON.parse(a.data.get('fw-code-snapshot-v1-html--1')),{v:1,code:'A',stdin:'input A'});
 assert.equal(b.editor.value,'B');assert.equal(b.$('stdin').value,'input B');
 assert.match(b.$('saveState').textContent,/다른 탭/);
});
test('Code lock rejection cannot silently fall back to overwriting a draft',async()=>{
 const locks={request(){return Promise.reject(Error('denied'))}};
 const h=codeHarness({'fw-code-v1-html':'old'},null,locks);h.run('load()');h.editor.value='new';
 assert.equal(await h.run('save()'),false);
 assert.equal(h.data.has('fw-code-snapshot-v1-html--1'),false);assert.equal(h.data.get('fw-code-v1-html'),'old');
 assert.match(h.$('saveState').textContent,/저장 실패/);
});
test('Code queued keystrokes finish before switching workspace and preserve the last pair',async()=>{
 const locks=mockLocks(),h=codeHarness({'fw-code-v1-python':'python draft'},null,locks);
 h.run('load()');h.editor.value='first';const first=h.run('save()');
 h.editor.value='latest';h.$('stdin').value='latest input';const latest=h.run('save()');
 h.language.value='python';const switching=h.language.events.change();
 assert.equal(h.editor.readOnly,true);assert.equal(h.language.disabled,true);
 assert.equal(await h.run("switchWorkspace('html',0)"),false);
 assert.equal(await switching,true);await first;await latest;
 assert.equal(h.editor.value,'python draft');assert.equal(h.editor.readOnly,false);
 assert.deepEqual(JSON.parse(h.data.get('fw-code-snapshot-v1-html--1')),{v:1,code:'latest',stdin:'latest input'});
});
test('Code reset cannot overwrite another tab which saves first',async()=>{
 const locks=mockLocks(),a=codeHarness({},null,locks),b=codeHarness({},a.data,locks);
 a.run('load()');b.run('load()');a.editor.value='keep';a.$('stdin').value='keep input';
 const saving=a.run('save()'),resetting=b.$('reset').onclick();await Promise.all([saving,resetting]);
 assert.equal(JSON.parse(a.data.get('fw-code-snapshot-v1-html--1')).code,'keep');
 assert.match(b.$('saveState').textContent,/다른 탭/);assert.equal(b.editor.readOnly,false);
});

test('Code Python script timeout releases pending loading state and permits a retry',async()=>{
 const scripts=[],timers=new Map();let seq=0;
 const window={},ctx=vm.createContext({window,document:{createElement:()=>({remove(){this.removed=true}}),head:{append:s=>scripts.push(s)}},
  scriptLoading:null,setTimeout:fn=>{timers.set(++seq,fn);return seq},clearTimeout:id=>timers.delete(id)});
 vm.runInContext(between(code,'function ensurePythonScript()','async function runPython()'),ctx);
 const first=vm.runInContext('ensurePythonScript()',ctx);
 assert.equal(vm.runInContext('ensurePythonScript()',ctx),first);assert.equal(scripts.length,1);
 const failed=assert.rejects(first,/시간이 초과/);[...timers.values()][0]();await failed;
 assert.equal(scripts[0].removed,true);assert.equal(timers.size,0);
 const retry=vm.runInContext('ensurePythonScript()',ctx);assert.equal(scripts.length,2);
 window.loadPyodide=()=>{};scripts[1].onload();await retry;assert.equal(timers.size,0);
 assert.equal(vm.runInContext('scriptLoading',ctx),null);
});
