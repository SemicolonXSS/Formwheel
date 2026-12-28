import test from "node:test";
import assert from "node:assert/strict";
import {SHIFT_STAGES,SHIFT_RECORD_KEY,LEGACY_SHIFT_RECORD_KEY,createShift,currentCar,parkedCount,switchShift,tickShift,saveShiftRecord,closedShiftGates,targetLocked,activeStage} from "../shared/parking-shift.mjs";
import {blocked,overlaps,VEHICLES,rect} from "../shared/parking-core.mjs";
import fs from "node:fs";
const plans=JSON.parse(fs.readFileSync(new URL("./fixtures/parking-shift-v2-plans.json",import.meta.url),"utf8"));
test("all 30 original SHIFT v2 layouts require joystick or keyboard steering and solve using real physics",()=>{
 assert.equal(SHIFT_STAGES.length,38);
 assert.equal(new Set(SHIFT_STAGES).size,38);
 assert.deepEqual(SHIFT_STAGES.slice(0,3),["1 · SUV와 픽시","2 · 반대편 코너","3 · 물류센터"]);
 assert.ok(new Set(Array.from({length:30},(_,i)=>createShift(i).cars.length)).size>=4);
 let reverseInsertion=0;
 for(let i=0;i<plans.length;i++){
  const s=createShift(i);assert.ok(s.walls.length>=5);
  for(const c of s.cars){
   assert.equal(blocked(c.state,{obstacles:[...s.walls,...s.cars.filter(o=>o!==c).map(o=>o.state)]}),false,s.name+" start");
   const end={...c.target,length:c.vehicle.length,width:c.vehicle.width};
   assert.equal(blocked(end,{obstacles:s.walls}),false,s.name+" target");
   assert.ok(Math.abs(Math.sin(c.target.a-c.state.a))>.65,s.name+" needs steering");
   for(const o of s.cars.filter(o=>o!==c))assert.equal(overlaps(end,{...o.target,length:o.vehicle.length,width:o.vehicle.width}),false,s.name+" target overlap");
  }
  for(let j=0;j<s.cars.length;j++){
   const c=currentCar(s),route=plans[i][j];
   assert.ok(route.some(p=>Math.abs(p[1])===1));
   if(route.at(-1)[0]!==route[0][0])reverseInsertion++;
   for(const [gear,steer,frames] of route){
    for(let f=0;f<frames&&!s.hit;f++)tickShift(s,{gear,gas:true,steer},1/120);
    for(let f=0;f<600&&!s.hit;f++){tickShift(s,{gear,gas:false,steer},1/120);if(Math.abs(c.state.speed)<.01){for(let n=0;n<4;n++)tickShift(s,{gear,gas:false,steer:0},1/120);break}}
   }
   for(let f=0;f<100&&!c.state.clear&&!s.hit;f++)tickShift(s,{gear:route.at(-1)[0],gas:false,steer:0},1/120);
   assert.equal(s.hit,false,s.name+" car "+j);assert.equal(c.state.clear,true,s.name+" car "+j);
   assert.equal(parkedCount(s),j+1);
   if(j<s.cars.length-1){assert.equal(s.clear,false);assert.equal(switchShift(s,j+1),true)}
  }
  assert.equal(s.clear,true,s.name);assert.equal(s.switches,s.cars.length-1);
 }
 assert.ok(reverseInsertion>=20,"late stages require actual gear changes");
});
test("wrong order causes collision; moving car cannot switch",()=>{
 const s=createShift();assert.equal(switchShift(s,1),true);
 tickShift(s,{gear:1,gas:true},1/120);assert.equal(switchShift(s,0),false);
 for(let i=0;i<1000&&!s.hit;i++)tickShift(s,{gear:1,gas:true},1/120);
 assert.equal(s.hit,true);assert.equal(s.clear,false);
});
test("independent shift records, no incomplete saves and no worse record overwrite",()=>{
 let map=new Map();const legacy=JSON.stringify({0:{time:4,switches:1}});map.set(LEGACY_SHIFT_RECORD_KEY,legacy);const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const s=createShift();assert.equal(saveShiftRecord(storage,s),false);assert.equal(map.size,1);
 s.clear=true;s.elapsed=12;s.switches=2;assert.equal(saveShiftRecord(storage,s),true);
 s.elapsed=20;saveShiftRecord(storage,s);assert.equal(map.size,2);assert.equal(map.get(LEGACY_SHIFT_RECORD_KEY),legacy);assert.deepEqual(JSON.parse(map.get(SHIFT_RECORD_KEY))[0],{time:12,switches:2});
});

test("shift V2 records favor stars over time without touching old records",()=>{
 const map=new Map([[LEGACY_SHIFT_RECORD_KEY,JSON.stringify({0:{time:3,switches:1}})]]),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const s=createShift();s.clear=true;s.switches=2;s.elapsed=15;saveShiftRecord(storage,s,{stars:2,accuracy:80});
 s.elapsed=25;saveShiftRecord(storage,s,{stars:3,accuracy:95});
 s.elapsed=12;saveShiftRecord(storage,s,{stars:1,accuracy:70});
 assert.deepEqual(JSON.parse(map.get(SHIFT_RECORD_KEY))[0],{time:25,switches:2,stars:3,accuracy:95});
 assert.equal(JSON.parse(map.get(LEGACY_SHIFT_RECORD_KEY))[0].time,3);
});


const gatePlans=[
 [[[1,1,89],[1,0,235]],[[1,-1,125],[1,0,240]]],
 [[[1,1,89],[1,0,235]],[[-1,-1,164],[-1,0,280]]],
 [[[1,1,89],[1,0,235]],[[1,1,106],[1,0,290]],[[1,-1,125],[1,0,240]]]
];
function drivePlan(s,route){
 const c=currentCar(s);
 for(const [gear,steer,frames] of route){
  for(let f=0;f<frames&&!s.hit;f++)tickShift(s,{gear,gas:true,steer},1/120);
  for(let f=0;f<600&&!s.hit;f++){tickShift(s,{gear,gas:false,steer},1/120);if(Math.abs(c.state.speed)<.01){for(let n=0;n<4;n++)tickShift(s,{gear,gas:false,steer:0},1/120);break}}
 }
 for(let f=0;f<100&&!c.state.clear&&!s.hit;f++)tickShift(s,{gear:route.at(-1)[0],gas:false,steer:0},1/120);
}
test("three SWITCH GATE layouts clear with actual driving and each pad unlocks its physical gate",()=>{
 for(let i=30;i<33;i++){
  const s=createShift(i),count=s.locks.length;
  assert.equal(count,i===32?2:1);
  for(const c of s.cars){
   assert.equal(blocked(c.state,{obstacles:[...s.walls,...closedShiftGates(s),...s.cars.filter(o=>o!==c).map(o=>o.state)]}),false,s.name+" start");
   assert.equal(blocked({...c.target,length:c.vehicle.length,width:c.vehicle.width},{obstacles:s.walls}),false,s.name+" goal");
  }
  assert.equal(targetLocked(s,s.cars.length-1),true);
  for(let j=0;j<s.cars.length;j++){
   drivePlan(s,gatePlans[i-30][j]);
   assert.equal(s.hit,false,s.name+" car "+j);
   assert.equal(currentCar(s).state.clear,true);
   assert.equal(parkedCount(s),j+1);
   assert.equal(s.locks.filter(l=>l.open).length,Math.min(j+1,count));
   if(j<s.cars.length-1){assert.equal(s.clear,false);assert.equal(switchShift(s,j+1),true)}
  }
  assert.equal(s.clear,true);assert.equal(closedShiftGates(s).length,0);
  assert.equal(targetLocked(s,s.cars.length-1),false);
 }
});
test("SUV cannot physically fit into either narrow switch pocket at any orientation",()=>{
 for(let i=30;i<33;i++){
  const s=createShift(i);
  for(const lock of s.locks){
   const p=lock.pad;const vehicle=VEHICLES[lock.vehicleIndex];
   const small=rect(p.x,p.y,vehicle.length,vehicle.width,i===31?Math.PI/2:0);
   assert.equal(blocked(small,{obstacles:s.walls}),false);
   for(let deg=0;deg<180;deg++)assert.equal(blocked(rect(p.x,p.y,VEHICLES[2].length,VEHICLES[2].width,deg*Math.PI/180),{obstacles:s.walls}),true,s.name+" "+lock.label+" "+deg);
  }
 }
});
test("locked gates block wrong order, both double switches are required, and reset closes every gate",()=>{
 for(let i=30;i<33;i++){
  const s=createShift(i),last=s.cars.length-1;
  assert.equal(switchShift(s,last),true);
  assert.equal(activeStage(s).obstacles.includes(s.locks[0].gate),true);
  drivePlan(s,gatePlans[i-30][last]);
  assert.equal(s.hit,true);assert.equal(s.clear,false);assert.equal(s.locks.some(l=>l.open),false);
 }
 const s=createShift(32);drivePlan(s,gatePlans[2][0]);assert.equal(s.locks[0].open,true);assert.equal(s.locks[1].open,false);
 assert.equal(switchShift(s,2),true);drivePlan(s,gatePlans[2][2]);assert.equal(s.hit,true);assert.equal(s.clear,false);
 const retry=createShift(32);assert.ok(retry.locks.every(l=>!l.open));assert.equal(parkedCount(retry),0);
});
test("a wrong small vehicle crossing the other switch cannot unlock it",()=>{
 const s=createShift(32);assert.equal(switchShift(s,1),true);
 const car=currentCar(s);Object.assign(car.state,{x:345,y:196,a:0,speed:0});
 tickShift(s,{gear:1,gas:false,steer:0},1/120);
 assert.equal(s.hit,false);assert.equal(s.locks[0].open,false);assert.equal(s.locks[1].open,false);
});


test("the gated SUV room is spacious, with a wide entrance and ample turning/parking clearance",()=>{
 for(let i=30;i<33;i++){
  const s=createShift(i),car=s.cars.at(-1);
  assert.ok(s.locks.every(l=>l.gate.length>=180));
  assert.ok(car.target.width>=66&&car.target.length>=116);
  // The car can turn through 180 degrees within the room, rather than being
  // forced into a 60-unit slot; its entry must still be opened by switches.
  for(let deg=0;deg<180;deg+=5){
   assert.equal(blocked(rect(car.target.x,car.target.y,car.vehicle.length,car.vehicle.width,deg*Math.PI/180),{obstacles:s.walls}),false,s.name+" room turn "+deg);
  }
  assert.equal(targetLocked(s,s.cars.length-1),true);
 }
});


// All authored one-way maps are real drives, not teleport or assumed paths.
// Track center crossings so each arrow is proven to be usable in its direction.
test("four ONE WAY layouts clear with mandatory direction gates and forward/reverse gears",()=>{
 const variants=[0,2,10,29];
 for(const [n,base] of variants.entries()){
  const s=createShift(33+n),gates=s.oneWays;
  assert.equal(gates.length,[3,4,5,5][n]);
  assert.equal(s.cars.length,n+2);
  let traversed=new Set();
  for(let j=0;j<s.cars.length;j++){
   const c=currentCar(s),route=plans[base][j];
   assert.equal(blocked(c.state,activeStage(s)),false,s.name+" start");
   const tick=input=>{
    const before={...c.state};
    tickShift(s,input,1/120);
    for(const g of gates){
     const pos=p=>(p.x-g.gate.x)*g.nx+(p.y-g.gate.y)*g.ny;
     if(pos(before)<=0&&pos(c.state)>0&&overlaps(c.state,g.gate))traversed.add(g.label);
    }
   };
   for(const [gear,steer,frames] of route){
    for(let f=0;f<frames&&!s.hit;f++)tick({gear,gas:true,steer});
    for(let f=0;f<600&&!s.hit;f++){tick({gear,gas:false,steer});if(Math.abs(c.state.speed)<.01){for(let k=0;k<4;k++)tick({gear,gas:false,steer:0});break}}
   }
   for(let f=0;f<100&&!c.state.clear&&!s.hit;f++)tick({gear:route.at(-1)[0],gas:false,steer:0});
   assert.equal(s.hit,false,s.name+" car "+j);
   assert.equal(c.state.clear,true,s.name+" car "+j);
   assert.equal(parkedCount(s),j+1);
   if(j<s.cars.length-1)assert.equal(switchShift(s,j+1),true);
  }
  assert.equal(s.clear,true,s.name);
  assert.equal(traversed.size,gates.length,s.name+" gates traversed "+[...traversed]);
 }
});
test("wrong one-way room is a genuine trap, backing out fails even after switching cars",()=>{
 const s=createShift(33),c=currentCar(s);
 // Unlike its correct upper target, the SUV can elect to enter the
 // lower fixie parking chamber. Every surrounding wall is real.
 const drive=(gear,steer,frames)=>{
  for(let f=0;f<frames&&!s.hit;f++)tickShift(s,{gear,gas:true,steer},1/120);
  for(let f=0;f<600&&!s.hit;f++){tickShift(s,{gear,gas:false,steer},1/120);if(Math.abs(c.state.speed)<.01){for(let k=0;k<4;k++)tickShift(s,{gear,gas:false,steer:0},1/120);break}}
 };
 drive(1,0,65);drive(1,1,125);drive(1,0,100);
 assert.equal(s.hit,false);assert.ok(c.state.y>390);
 assert.equal(c.state.clear,false);assert.equal(switchShift(s,1),true);
 assert.equal(switchShift(s,0),true);
 drive(-1,0,200);
 assert.equal(s.hit,true);assert.equal(s.oneWayHit,"3");assert.equal(c.state.hits,1);assert.equal(s.clear,false);
 assert.equal(c.state.speed,0);assert.equal(switchShift(s,1),false);
 const retry=createShift(33);assert.equal(retry.hit,false);assert.equal(retry.oneWayHit,undefined);assert.equal(retry.cars[0].state.hits,0);
});
