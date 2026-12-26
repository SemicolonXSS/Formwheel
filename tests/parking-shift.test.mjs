import test from "node:test";
import assert from "node:assert/strict";
import {SHIFT_STAGES,SHIFT_RECORD_KEY,LEGACY_SHIFT_RECORD_KEY,createShift,currentCar,parkedCount,switchShift,tickShift,saveShiftRecord} from "../shared/parking-shift.mjs";
import {blocked,overlaps} from "../shared/parking-core.mjs";
import fs from "node:fs";
const plans=JSON.parse(fs.readFileSync(new URL("./fixtures/parking-shift-v2-plans.json",import.meta.url),"utf8"));
test("all 30 SHIFT v2 layouts require joystick or keyboard steering and solve using real physics",()=>{
 assert.equal(SHIFT_STAGES.length,30);
 assert.equal(new Set(SHIFT_STAGES).size,30);
 assert.deepEqual(SHIFT_STAGES.slice(0,3),["1 · SUV와 픽시","2 · 반대편 코너","3 · 물류센터"]);
 assert.ok(new Set(Array.from({length:30},(_,i)=>createShift(i).cars.length)).size>=4);
 let reverseInsertion=0;
 for(let i=0;i<SHIFT_STAGES.length;i++){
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
