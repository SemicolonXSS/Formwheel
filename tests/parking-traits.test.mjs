import test from "node:test";
import assert from "node:assert/strict";
import {VEHICLES,initialState,step,blocked,rect,makeStage} from "../shared/parking-core.mjs";
const dt=1/120;
const get=name=>VEHICLES.find(v=>v.name===name);
const stageFor=(v,obstacles=[],maze=true)=>({start:rect(400,280,v.length,v.width),target:rect(100,100,100,100),obstacles,maze});
const gas={gear:1,gas:true};
test("fixie brake is locked in arcade physics; releasing throttle coasts to a stop",()=>{
 const v=get("픽시"),st=stageFor(v),s={...initialState(st),speed:50};
 assert.deepEqual(step(s,st,v,{gear:1,brake:true},dt),step(s,st,v,{gear:1},dt));
 assert.deepEqual(step(s,st,v,{...gas,brake:true},dt),step(s,st,v,gas,dt));
 let x=s;for(let i=0;i<120;i++)x=step(x,st,v,{},dt);
 assert.equal(x.speed,0);
 const bike=get("자전거"),b=stageFor(bike);
 assert.ok(step({...initialState(b),speed:50},b,bike,{brake:true},dt).speed<step({...initialState(b),speed:50},b,bike,{},dt).speed);
});
test("kart reflects off outer boundary and internal wall, never overlaps",()=>{
 const v=get("고카트");
 for(const st of [stageFor(v),stageFor(v,[rect(450,280,20,180)])]){
  const x=st.obstacles.length?440-v.length/2-.1:800-8-v.length/2-.1;
  const s={...initialState(st),x,speed:50};
  const n=step(s,st,v,gas,dt);
  assert.equal(n.hits,0);assert.equal(n.bounces,1);assert.equal(blocked(n,st),false);
  assert.ok(Math.cos(n.a)<0);assert.ok(step(n,st,v,gas,dt).x<n.x);
 }
});
test("kart still crashes on parked vehicles even beside walls",()=>{
 const v=get("고카트"),st=stageFor(v,[rect(450,280,20,180),rect(170,170,40,30),rect(450,280,20,180)],false);
 const s={...initialState(st),x:440-v.length/2-.1,speed:50};
 const n=step(s,st,v,gas,dt);
 assert.equal(n.hits,1);assert.equal(n.bounces,0);
});
test("tractor wall shield works once, holds until throttle released, and never protects car crashes",()=>{
 const v=get("트랙터"),st=stageFor(v,[rect(450,280,20,180)]);
 const s={...initialState(st),x:440-v.length/2-.1,speed:50};
 let n=step(s,st,v,gas,dt);assert.equal(n.hits,0);assert.equal(n.wallShieldUsed,true);
 for(let i=0;i<30;i++)n=step(n,st,v,gas,dt);
 assert.equal(n.speed,0);assert.equal(n.hits,0);
 n=step(n,st,v,{},dt);
 for(let i=0;i<60&&!n.hits;i++)n=step(n,st,v,gas,dt);
 assert.equal(n.hits,1);
 const carStage={...st,maze:false};
 assert.equal(step(s,carStage,v,gas,dt).hits,1);
});
test("microcar confirms parking faster without changing pose requirements",()=>{
 const v=get("초소형차"),st=makeStage(0,v);
 const s={...initialState(st),x:st.target.x,y:st.target.y,a:st.target.a};
 let n=s;for(let i=0;i<44;i++)n=step(n,st,v,{},dt);
 assert.equal(n.clear,true);
 const plain={...v,trait:undefined};let p=s;for(let i=0;i<44;i++)p=step(p,st,plain,{},dt);
 assert.equal(p.clear,false);
});
