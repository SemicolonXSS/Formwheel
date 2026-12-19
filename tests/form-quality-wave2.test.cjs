'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=name=>fs.readFileSync(path.join(__dirname,'..',name+'.html'),'utf8');
function section(s,from,to){const start=s.indexOf(from);assert.ok(start>=0,from);const end=s.indexOf(to,start+from.length);assert.ok(end>start,to);return s.slice(start,end)}
function env(code,values={}){const c=vm.createContext(values);vm.runInContext(code,c);return c}
const poly=source('polyrhythm'),loop=source('loop'),after=source('afterbeat');
test('Rhythm and creation pages have syntactically valid inline scripts',()=>{
 for(const html of [poly,loop,after]){
  for(const [,attrs,code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
   if(/\bsrc\s*=|ld\+json|\btype=["']module/i.test(attrs))continue;
   assert.doesNotThrow(()=>new vm.Script(code));
  }
 }
});
function holdHarness(){
 const feedback={},audio={suspended:0,resumed:0,suspend(){this.suspended++;return Promise.resolve()},resume(){this.resumed++;return Promise.resolve()}};
 const c=env([
  section(poly,'function setPaused(value)','pauseButton.addEventListener'),
  section(poly,'function finishHold(completed)','let lastAcceptedHit'),
  section(poly,'function frame(now)','let lastDraw='),
  section(poly,'function press(input)','const hitButton=')
 ].join('\n'),{
  running:true,paused:false,holdTarget:{at:0},activeInput:'keyboard',awaitingHoldInput:false,progress:1.4,angle:0,direction:1,period:4,HOLD_LENGTH:1.5,HEART_LENGTH:1.5,TAU:Math.PI*2,
  targets:[],countdownMs:0,raf:0,last:0,lastDraw:0,fwAprilRun:false,dnaRun:false,feedback,audioContext:audio,document:{hidden:false},performance:{now:()=>1000},
  cancelAnimationFrame(){},requestAnimationFrame(){return 1},syncPause(){},draw(){},mapMusic(){},retireTarget(){},afterTarget(){},burst(){},judgedProgress(){return c.progress},goodWindow(){return .3},award(){c.awards++},lose(){c.losses++},awards:0,losses:0,hit(){throw Error('unexpected hit')}
 });
 return c;
}
test('Polyrhythm pause during HOLD freezes time until input is restored',()=>{
 const c=holdHarness();
 c.setPaused(true);assert.equal(c.activeInput,null);assert.equal(c.audioContext.suspended,1);
 c.setPaused(false);assert.equal(c.awaitingHoldInput,true);assert.equal(c.audioContext.resumed,0);
 c.frame(10000);assert.equal(c.progress,1.4);assert.equal(c.awards,0);
 c.press(17);assert.equal(c.activeInput,17);assert.equal(c.awaitingHoldInput,false);assert.equal(c.audioContext.resumed,1);
 c.frame(1100);assert.equal(c.awards,1);assert.equal(c.holdTarget,null);
});
test('Polyrhythm resumed holds still fail if the reattached input is released early',()=>{
 const c=holdHarness();c.progress=.4;c.setPaused(true);c.setPaused(false);c.press('keyboard');c.release('keyboard');
 assert.equal(c.losses,1);assert.equal(c.awards,0);assert.equal(c.activeInput,null);
});
function editorHarness(){
 const els=new Map(),get=id=>{if(!els.has(id))els.set(id,{textContent:'',value:'',listeners:{},blur(){this.blurred=true},setAttribute(){},addEventListener(type,fn){this.listeners[type]=fn}});return els.get(id)};
 let resolve,reject;
 const audio={currentTime:3,pauseCount:0,pause(){this.pauseCount++},play(){return new Promise((ok,fail)=>{resolve=ok;reject=fail})}};
 const c=env(section(poly,'function editorRefresh(message)','function editorStamp('),{
  editing:false,editorStarting:false,editorAttempt:0,editorEvents:[{time:.25,kind:'normal'}],editorDirection:1,editorAudioUrl:'blob:local',editorStarted:0,
  document:{hidden:false,querySelector:get},editor:{hidden:false},editorAudio:audio,editorStatus:get('status'),editorNotes:get('notes'),running:false,confirm:()=>true,performance:{now:()=>500},URL:{revokeObjectURL(){},createObjectURL(){return 'blob:local'}}
 });
 return {c,start:()=>get('#editorRecord').listeners.click(),resolve:()=>resolve(),reject:()=>reject(Error('blocked')),get};
}
test('Polyrhythm retains an existing draft while audio is preparing or blocked',async()=>{
 const h=editorHarness(),p=h.start();assert.equal(h.c.editorEvents.length,1);assert.equal(h.c.editorStarting,true);
 h.reject();await p;assert.equal(h.c.editorEvents.length,1);assert.equal(h.c.editing,false);assert.equal(h.c.editorStarting,false);
 assert.match(h.c.editorStatus.textContent,/초안 유지/);
});
test('Polyrhythm cancels a pending recording when the editor closes',async()=>{
 const h=editorHarness(),p=h.start();
 h.get('#editorToggle').listeners.click();assert.equal(h.c.editor.hidden,true);
 h.resolve();await p;assert.equal(h.c.editing,false);assert.equal(h.c.editorEvents.length,1);
});
test('Polyrhythm only replaces a draft after a successful audio start',async()=>{
 const h=editorHarness(),p=h.start();h.resolve();await p;assert.equal(h.c.editing,true);assert.equal(h.c.editorStarting,false);assert.equal(h.c.editorEvents.length,0);assert.equal(h.get('#editorRecord').blurred,true);
});
function studioHarness(now=.3){
 const played=[],timers=new Map(),lit=[],buttons=[Array.from({length:8},(_,i)=>({classList:{toggle(name,on){if(on)lit.push(i)},remove(){}}}))];
 let id=0;
 const c=env(section(loop,'function schedule(){','$(\'play\').onclick='),{
  playing:true,starting:false,generation:0,audio:{state:'running',currentTime:now},step:3,nextAt:.1,state:{bpm:120,tracks:[{period:8,steps:Array(8).fill(true)}]},
  buttons,visualTimers:new Set(),voices:new Set(),timer:1,playVoice(t,at){played.push(at)},setTimeout(fn){timers.set(++id,fn);return id},clearTimeout(i){timers.delete(i)},clearInterval(){},say(s){c.status=s},$:()=>({})
 });
 return {c,played,timers,lit};
}
test('LOOP Studio skips stale notes while preserving the correct step phase',()=>{
 const h=studioHarness();h.c.schedule();
 assert.equal(h.played.length,1);assert.ok(Math.abs(h.played[0]-.35)<1e-10);assert.equal(h.c.step,6);
 assert.ok(h.played.every(at=>at>=h.c.audio.currentTime));
 for(const fn of h.timers.values())fn();assert.deepEqual(h.lit,[5]);
});
test('LOOP Studio suppresses expired visual timers and stops on audio interruption',()=>{
 const h=studioHarness();h.c.schedule();h.c.audio.currentTime=.8;
 for(const [id,fn] of h.timers){h.timers.delete(id);fn()}assert.deepEqual(h.lit,[]);
 h.c.audio.state='interrupted';h.c.schedule();assert.equal(h.c.playing,false);assert.match(h.c.status,/오디오가 중단/);assert.equal(h.timers.size,0);
});
test('LOOP Studio restores valid scenes even when current arrangement JSON is damaged',()=>{
 const stored={};
 const ctx=env(section(loop,"const $=id=>document.getElementById('ls-'+id)","let audio=null,master=null"),{document:{},localStorage:{getItem:k=>stored[k]??null}});
 const scene=vm.runInContext('fresh()',ctx);scene.bpm=137;stored['fw-loop-studio-v1']='{bad';stored['fw-loop-studio-scenes-v1']=JSON.stringify([scene]);
 const c=env(section(loop,"const $=id=>document.getElementById('ls-'+id)","let audio=null,master=null"),{document:{},localStorage:{getItem:k=>stored[k]??null}});
 assert.equal(vm.runInContext('scenes[0].bpm',c),137);assert.equal(vm.runInContext('state.bpm',c),120);
});
test('AFTERBEAT accepts the first note inside its early judgment window, not outside',()=>{
 const note={t:0,end:0,state:'waiting',kind:'tap',lane:0};
 const c=env(section(after,'function press(lane,flick,owner,event)','function release('),{
  run:{start:10,window:.17,cursor:[0,0,0,0],active:[null,null,null,null],lanes:[[note],[],[],[]]},audio:{currentTime:9.9},t:-.08,
  inputTime(){return c.t},advance(){},points(n,hit){c.hit=hit;n.state='done'}
 });
 c.t=-.18;assert.equal(c.press(0,false,'KeyD',{}),false);assert.equal(note.state,'waiting');
 c.t=-.08;assert.equal(c.press(0,false,'KeyD',{}),true);assert.equal(c.hit,'PERFECT');
});
test('AFTERBEAT ignores an unconsumed countdown-started touch after the clock starts',()=>{
 const canvas={getBoundingClientRect:()=>({left:0,width:400}),setPointerCapture(){}},pointers=new Map();
 const c=env(section(after,'canvas.onpointerdown=event=>{','addEventListener("blur"'),{
  canvas,pointers,run:{start:10},audio:{currentTime:9},press:()=>false,release(){},miss:0,stray(){c.miss++}
 });
 const e={pointerId:1,button:0,clientX:40,clientY:80,cancelable:true,preventDefault(){}};
 canvas.onpointerdown(e);c.audio.currentTime=10.5;canvas.onpointerup({...e,type:'pointerup'});assert.equal(c.miss,0);assert.equal(pointers.size,0);
 canvas.onpointerdown({...e,pointerId:2});canvas.onpointerup({...e,pointerId:2,type:'pointerup'});assert.equal(c.miss,1);
});
test('AFTERBEAT all 120 generated charts are deterministic and reserve every hold/slide lane',()=>{
 const c=env(section(after,'const tracks = [','const scenes=')+section(after,'function random(seed)','function noteSound('));
 for(let song=0;song<20;song++)for(let level=0;level<6;level++){
  const result=vm.runInContext('chart('+song+','+level+')',c);
  assert.equal(JSON.stringify(result),JSON.stringify(vm.runInContext('chart('+song+','+level+')',c)));
  const until=[0,0,0,0];let prev=-1;
  for(const n of result){
   assert.ok(n.t>=prev);prev=n.t;
   const lanes=n.kind==='slide'?[...new Set(n.path)]:[n.lane];
   assert.ok(lanes.every(l=>n.t+1e-8>=until[l]),'song '+song+' level '+level);
   for(const lane of lanes)until[lane]=n.end;
  }
 }
});
