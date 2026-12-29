import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import * as shiftCore from "../shared/parking-shift.mjs";
import * as core from "../shared/parking-core.mjs";
import {DRIFT_MAPS,DRIFT_ROUTES} from "../assets/parking-drift-maps.mjs";
import {buildParkingMap} from "../shared/parking-editor-core.mjs";
import {createRun,advanceFreeRun,LOOP_GATES,readTrackSettings,saveTrackSettings} from "../assets/parking-free.mjs";
import {createStore} from "../shared/form-checkpoint.mjs";
import * as stageChallenge from "../assets/stage-challenge.mjs";
import {demoInputs,verifyPath,solveParking} from "../shared/parking-solver.mjs";

const html=readFileSync(new URL("../parking.html",import.meta.url),"utf8");
const source=readFileSync(new URL("../assets/parking.mjs",import.meta.url),"utf8")
 .replace(/^import .*;\r?\n/gm,"");

function setup(mobile){
 const handlers=()=>new Map();
 function emitter(obj={}){
  const events=handlers();
  return Object.assign(obj,{
   addEventListener(name,fn){if(!events.has(name))events.set(name,[]);events.get(name).push(fn)},
   emit(name,event={}){for(const fn of events.get(name)||[])fn(event)}
  });
 }
 const classList=()=>{const set=new Set();return {add:x=>set.add(x),remove:x=>set.delete(x),contains:x=>set.has(x),toggle(x,force){if(force??!set.has(x)){set.add(x);return true}set.delete(x);return false}}};
 const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 function element(){return emitter({value:"0",textContent:"",hidden:false,disabled:false,dataset:{},classList:classList(),attributes:{},children:[],
  setAttribute(k,v){this.attributes[k]=v},append(...children){this.children.push(...children)},
  replaceChildren(){this.children=[]},getContext:()=>ctx,setPointerCapture(){},blur(){},closest(){return null}})}
 const nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],element()]));
 nodes.mode.value="stage";nodes.result.parentElement=nodes.gamePanel;
 const driveButtons=["left","right","gas","brake"].map(name=>Object.assign(name==="brake"?nodes.brakeButton:element(),{dataset:{input:name}}));
 const body=element(),document=emitter({body,documentElement:element(),hidden:false,activeElement:body,
  getElementById:id=>nodes[id],createElement:element,querySelectorAll:()=>driveButtons});
 const mq=emitter({matches:mobile});
 const window=emitter({matchMedia:()=>mq,scrollTo(){}});
 let worker=null,saved=0,missions=0,resume=null,keyboardSaved=null;
 window.FormWorldMission={record(){missions++}};
 class FakeWorker{
  constructor(){worker=this}
  postMessage({stage,vehicle}){this.result=solveParking(stage,vehicle)}
  terminate(){this.terminated=true}
 }
 const sandbox={DRIFT_MAPS,DRIFT_ROUTES,buildParkingMap,createRun,advanceFreeRun,LOOP_GATES,readTrackSettings,saveTrackSettings,...core,...shiftCore,...stageChallenge,createStore,mountPanel:()=>({open:false}),structuredClone,demoInputs,verifyPath,Worker:FakeWorker,document,window,HTMLElement:class{},localStorage:{getItem:()=>null,setItem(key,value){if(key===core.PARKING_CONTROL_KEY){keyboardSaved=value;return}if(key==="fw:hub:resume:parking:v1"){resume=JSON.parse(value);return}saved++}},
  FormPlayback:{recorder:()=>({start(){},add(){},snapshot(){return null}}),panel:()=>({show(){}})},
  performance:{now:()=>1000},requestAnimationFrame(){},URLSearchParams,location:{search:""},console};
 vm.createContext(sandbox);
 vm.runInContext(source+"\nglobalThis.inspect=()=>({gear,keyboardMode,activeGas:active('gas'),activeRight:active('right'),round,paused:menuPaused(),state:{...state},demo:demo&&{...demo,state:{...demo.state}}});globalThis.runDemoTick=tickDemo;",sandbox);
 return {nodes,body,mq,window,document,driveButtons,inspect:sandbox.inspect,runDemoTick:sandbox.runDemoTick,worker:()=>worker,records:()=>({saved,missions}),resume:()=>resume,keyboardSaved:()=>keyboardSaved};
}
const pointer=(pointerId=1)=>({button:0,pointerId,preventDefault(){}});
test("touch layout, single-gear toggle, simultaneous throttle, and collision-safe input release",()=>{
 const {nodes,body,driveButtons,inspect}=setup(true);
 assert.ok(body.classList.contains("mobile-play"));
 assert.equal(nodes.gearToggle.dataset.gear,"D");
 driveButtons[2].emit("pointerdown",pointer(1));
 nodes.gearToggle.emit("pointerdown",pointer(2));
 nodes.gearToggle.emit("click",{detail:1});
 assert.equal(inspect().gear,-1);assert.ok(inspect().activeGas);
 assert.equal(nodes.gearToggle.dataset.gear,"R");
 assert.match(nodes.gearToggle.attributes["aria-label"],/후진/);
 nodes.gearToggle.emit("click",{detail:0});
 assert.equal(inspect().gear,1);
 nodes.mobileMenu.emit("click");
 assert.ok(inspect().paused);assert.ok(!inspect().activeGas);assert.ok(!body.classList.contains("mobile-play"));
 nodes.vehicle.value="16";nodes.vehicle.onchange();
 nodes.mobileOpen.emit("click");
 assert.equal(inspect().paused,false);assert.match(nodes.stageSub.textContent,/경운기/);
 assert.equal(inspect().gear,1);
});
test("desktop layout and explicit D/R controls remain available",()=>{
 const {nodes,body,window,inspect,mq}=setup(false);
 assert.ok(!body.classList.contains("mobile-device"));
 const key=code=>({code,target:{closest:()=>null},preventDefault(){}});
 window.emit("keydown",key("KeyR"));assert.equal(inspect().gear,-1);
 window.emit("keydown",key("KeyD"));assert.equal(inspect().gear,1);
 nodes.reverse.emit("pointerdown",pointer());assert.equal(inspect().gear,-1);
 mq.matches=true;mq.emit("change");assert.ok(body.classList.contains("mobile-play"));
 mq.matches=false;mq.emit("change");assert.ok(!body.classList.contains("mobile-play"));
});
test("touch playfield CSS preserves canvas ratio and overlays controls without desktop changes",()=>{
 assert.match(html,/viewport-fit=cover/);
 assert.match(html,/body\.mobile-play #gamePanel\{position:fixed;inset:0/);
 assert.match(html,/\.mobile-play #map\{[^}]*object-fit:contain/);
 assert.match(html,/\.mobile-play \.controls button\{[^}]*background:rgba/);
 assert.match(html,/\.mobile-device \.gear #drive,body\.mobile-device \.gear #reverse\{display:none\}/);
 assert.match(html,/\.mobile-play main > :not\(#gamePanel\)\{display:none\}/);
});

test("iOS touch events prevent zoom, keep throttle during gear changes, and release each finger independently",()=>{
 const {nodes,document,driveButtons,inspect}=setup(true);
 const touch=(...ids)=>({cancelable:true,prevented:false,changedTouches:ids.map(identifier=>({identifier})),touches:ids.map(identifier=>({identifier})),preventDefault(){this.prevented=true}});
 const gas=driveButtons[2];
 // Real touch pointer events must not also toggle the controls.
 gas.emit("pointerdown",{...pointer(1),pointerType:"touch"});
 assert.equal(inspect().activeGas,false);
 const start=touch(1);gas.emit("touchstart",start);assert.ok(start.prevented);assert.ok(inspect().activeGas);
 nodes.gearToggle.emit("pointerdown",{...pointer(2),pointerType:"touch"});
 assert.equal(inspect().gear,1);
 const shift=touch(2);nodes.gearToggle.emit("touchstart",shift);
 assert.ok(shift.prevented);assert.equal(inspect().gear,-1);assert.ok(inspect().activeGas);
 const shiftEnd=touch(2);nodes.gearToggle.emit("touchend",shiftEnd);assert.ok(shiftEnd.prevented);
 assert.ok(inspect().activeGas);
 const end=touch(1);gas.emit("touchcancel",end);assert.ok(end.prevented);assert.equal(inspect().activeGas,false);
 const pinch=touch(1,2);document.emit("gesturestart",pinch);assert.ok(pinch.prevented);
 const move=touch(1,2);move.target={closest:()=>null};nodes.gamePanel.emit("touchmove",move);assert.ok(move.prevented);
 nodes.mobileMenu.emit("click");
 const menuGesture=touch(1,2);document.emit("gesturestart",menuGesture);assert.equal(menuGesture.prevented,false);
 assert.ok(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\D|$)/i.test(html));
});

test("rapid taps and text selection are blocked on the playfield without affecting the settings menu",()=>{
 const {nodes,document,body}=setup(true);
 const target={closest:selector=>selector==="#gamePanel"||selector===".controls"?target:null};
 const event=()=>({target,cancelable:true,prevented:false,preventDefault(){this.prevented=true}});
 for(const type of ["touchstart","touchend","dblclick","selectstart","contextmenu","dragstart"]){
  const e=event();document.emit(type,e);assert.equal(e.prevented,true,type);
 }
 assert.ok(document.documentElement.classList.contains("parking-touch-play"));
 nodes.mobileMenu.emit("click");
 assert.ok(!document.documentElement.classList.contains("parking-touch-play"));
 const e=event();document.emit("touchend",e);assert.equal(e.prevented,false);
 assert.ok(!body.classList.contains("mobile-play"));
 assert.match(html,/\.mobile-play \.controls \.drive-label\{display:none\}/);
 assert.match(html,/#gearToggle::before\{content:attr\(data-gear\)/);
 assert.match(html,/grid-template-columns:minmax\(0,1fr\) 56px auto/);
});


 test("AI demo preserves the player's round and does not record a clear",()=>{
 const t=setup(true),{nodes,inspect}=t;
 nodes.stage.value="6";nodes.stage.onchange();nodes.vehicle.value="2";nodes.vehicle.onchange();
 const before=inspect().state;
 nodes.aiDemo.emit("click");const w=t.worker();assert.ok(w.result.path);
 w.onmessage({data:w.result});
 for(let i=0;i<5000&&!inspect().demo.done;i++)t.runDemoTick();
 assert.equal(inspect().demo.state.clear,true);assert.equal(inspect().demo.state.hits,0);
 assert.deepEqual(t.records(),{saved:0,missions:0});
 nodes.aiDemo.emit("click");assert.equal(inspect().demo,null);assert.deepEqual(inspect().state,before);
 assert.equal(nodes.aiDemo.attributes["aria-pressed"],"false");
});
test("leaving a round cancels pending AI worker",()=>{
 const t=setup(true);t.nodes.aiDemo.emit("click");const w=t.worker();
 t.nodes.vehicle.value="2";t.nodes.vehicle.onchange();
 assert.equal(w.terminated,true);assert.equal(t.inspect().demo,null);
 w.onmessage({data:w.result});assert.equal(t.inspect().demo,null);
});


test("both bicycle models can be selected and drawn in the mobile playfield",()=>{
 const {nodes,inspect}=setup(true);
 for(const [id,name] of [[18,"픽시"],[19,"자전거"]]){
  nodes.vehicle.value=String(id);nodes.vehicle.onchange();
  assert.equal(inspect().round.vehicleIndex,id);
  assert.match(nodes.stageSub.textContent,new RegExp(name));
 }
});

test("fixie brake stays locked across AI playback, and unlocks for other vehicles",()=>{
 const t=setup(true),{nodes,inspect}=t;
 nodes.stage.value="6";nodes.stage.onchange();nodes.vehicle.value="18";nodes.vehicle.onchange();
 assert.equal(nodes.brakeButton.disabled,true);assert.match(nodes.brakeLabel.textContent,/잠금/);
 nodes.aiDemo.emit("click");const w=t.worker();assert.ok(w.result.path);
 w.onmessage({data:w.result});for(let i=0;i<5000&&!inspect().demo.done;i++)t.runDemoTick();
 assert.equal(inspect().demo.state.clear,true);nodes.aiDemo.emit("click");
 assert.equal(nodes.brakeButton.disabled,true);
 nodes.vehicle.value="19";nodes.vehicle.onchange();assert.equal(nodes.brakeButton.disabled,false);
});


test("hub continuation records only selectable stage and SHIFT with 1-based IDs",()=>{
 const t=setup(false),{nodes}=t;
 nodes.stage.value="52";nodes.stage.onchange();assert.equal(t.resume().mode,"stage");assert.equal(t.resume().stage,53);
 nodes.mode.value="shift";nodes.shiftStage.value="37";nodes.mode.onchange();assert.equal(t.resume().mode,"shift");assert.equal(t.resume().stage,38);
 const previous=t.resume();nodes.mode.value="random";nodes.mode.onchange();assert.deepEqual(t.resume(),previous);
 nodes.mode.value="daily";nodes.mode.onchange();assert.deepEqual(t.resume(),previous);
});

test("WASD layout switches D to steering, Q toggles gear once, and changing layout releases held controls",()=>{const {nodes,window,inspect,keyboardSaved}=setup(false);
 const key=(code,repeat=false)=>({code,repeat,target:{closest:()=>null},preventDefault(){}});
 assert.equal(inspect().keyboardMode,"arrows");nodes.keyboardLayout.value="wasd";nodes.keyboardLayout.onchange();assert.equal(keyboardSaved(),"wasd");assert.match(nodes.modeHelp.textContent,/W 가속/);
 window.emit("keydown",key("KeyD"));assert.equal(inspect().activeRight,true);assert.equal(inspect().gear,1);window.emit("keydown",key("KeyQ"));assert.equal(inspect().gear,-1);window.emit("keydown",key("KeyQ",true));assert.equal(inspect().gear,-1);
 window.emit("keydown",key("KeyW"));assert.ok(inspect().activeGas);nodes.keyboardLayout.value="arrows";nodes.keyboardLayout.onchange();assert.equal(inspect().activeGas,false);assert.equal(inspect().activeRight,false);window.emit("keydown",key("KeyD"));assert.equal(inspect().gear,1);assert.equal(inspect().activeRight,false);
});
