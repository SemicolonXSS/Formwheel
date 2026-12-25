import test from "node:test";
import assert from "node:assert/strict";
import {SHIFT_STAGES,SHIFT_RECORD_KEY,createShift,currentCar,parkedCount,switchShift,tickShift,saveShiftRecord} from "../shared/parking-shift.mjs";
test("all three shift layouts solve with correct ordered arcade inputs",()=>{
 for(let i=0;i<SHIFT_STAGES.length;i++){
  const s=createShift(i),gear=i===1?-1:1;
  for(let j=0;j<s.cars.length;j++){
   const c=currentCar(s);
   for(let frame=0;frame<3600&&!c.state.clear&&!s.hit;frame++){
    const distance=Math.abs(c.state.x-c.target.x),stopping=c.state.speed**2/290;
    tickShift(s,{gear,gas:distance>stopping+1,steer:0},1/120);
   }
   assert.equal(s.hit,false,s.name);assert.equal(c.state.clear,true,s.name);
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
