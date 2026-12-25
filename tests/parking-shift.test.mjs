import test from "node:test";
import assert from "node:assert/strict";
import {SHIFT_STAGES,SHIFT_RECORD_KEY,createShift,currentCar,parkedCount,switchShift,tickShift,saveShiftRecord} from "../shared/parking-shift.mjs";
import {blocked,overlaps} from "../shared/parking-core.mjs";
// For the ten side-bay stages, the lead-car solution uses real fixed-step
// input followed by coasting. Other cars use distance-based straight inputs.
const curvePlans=[{"frames":180,"gear":1,"steer":-0.65},{"frames":175,"gear":1,"steer":0.6},{"frames":185,"gear":1,"steer":0.65},{"frames":155,"gear":1,"steer":-0.65},{"frames":195,"gear":1,"steer":-0.55},{"frames":210,"gear":1,"steer":0.6},{"frames":130,"gear":1,"steer":0.55},{"frames":170,"gear":1,"steer":-0.65},{"frames":230,"gear":-1,"steer":0.65},{"frames":175,"gear":1,"steer":0.6}];
test("all 30 SHIFT layouts have collision-free starts/targets and solve using real physics",()=>{
 assert.equal(SHIFT_STAGES.length,30);
 assert.equal(new Set(SHIFT_STAGES).size,SHIFT_STAGES.length);
 assert.deepEqual(SHIFT_STAGES.slice(0,3),["1 · SUV와 픽시","2 · 후진 대열","3 · 물류센터"]);
 assert.ok(new Set(Array.from({length:30},(_,i)=>createShift(i).cars.length)).size>=4);
 for(let i=0;i<SHIFT_STAGES.length;i++){
  const s=createShift(i);
  for(const c of s.cars){
   assert.equal(blocked(c.state,{obstacles:[...s.walls,...s.cars.filter(o=>o!==c).map(o=>o.state)]}),false,s.name+" start");
   const end={...c.target,length:c.vehicle.length,width:c.vehicle.width};
   assert.equal(blocked(end,{obstacles:s.walls}),false,s.name+" target");
   for(const o of s.cars.filter(o=>o!==c))assert.equal(overlaps(end,{...o.target,length:o.vehicle.length,width:o.vehicle.width}),false,s.name+" target overlap");
  }
  for(let j=0;j<s.cars.length;j++){
   const c=currentCar(s),gear=(c.target.x-c.state.x)*Math.cos(c.state.a)+(c.target.y-c.state.y)*Math.sin(c.state.a)<0?-1:1;
   const plan=j===0&&i>=20?curvePlans[i-20]:null;
   if(plan){
    for(let f=0;f<plan.frames&&!s.hit;f++)tickShift(s,{gear:plan.gear,gas:true,steer:plan.steer},1/120);
    for(let f=0;f<500&&!c.state.clear&&!s.hit;f++)tickShift(s,{gear:plan.gear,gas:false,steer:plan.steer},1/120);
   }else{
    for(let f=0;f<3600&&!c.state.clear&&!s.hit;f++){
     const distance=Math.hypot(c.state.x-c.target.x,c.state.y-c.target.y),stopping=c.state.speed**2/290;
     tickShift(s,{gear,gas:distance>stopping+1,steer:0},1/120);
    }
   }
   assert.equal(s.hit,false,s.name+" car "+j);assert.equal(c.state.clear,true,s.name+" car "+j);
   assert.equal(parkedCount(s),j+1);
   if(j<s.cars.length-1){assert.equal(s.clear,false);assert.equal(switchShift(s,j+1),true)}
  }
  assert.equal(s.clear,true,s.name);assert.equal(s.switches,s.cars.length-1);
 }
});
test("wrong order causes collision; moving car cannot switch",()=>{
 const s=createShift();assert.equal(switchShift(s,1),true);
 tickShift(s,{gear:1,gas:true},1/120);assert.equal(switchShift(s,0),false);
 for(let i=0;i<1000&&!s.hit;i++)tickShift(s,{gear:1,gas:true},1/120);
 assert.equal(s.hit,true);assert.equal(s.clear,false);
});
test("independent shift records, no incomplete saves and no worse record overwrite",()=>{
 let map=new Map();const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const s=createShift();assert.equal(saveShiftRecord(storage,s),false);assert.equal(map.size,0);
 s.clear=true;s.elapsed=12;s.switches=2;assert.equal(saveShiftRecord(storage,s),true);
 s.elapsed=20;saveShiftRecord(storage,s);assert.equal(map.size,1);assert.deepEqual(JSON.parse(map.get(SHIFT_RECORD_KEY))[0],{time:12,switches:2});
});
