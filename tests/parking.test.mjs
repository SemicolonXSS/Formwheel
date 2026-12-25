import test from "node:test";
import assert from "node:assert/strict";
import {VEHICLES,STAGES,makeStage,blocked,parked,initialState,step,score,rect,overlaps,dailyKey,dailySeed,seedRandom} from "../shared/parking-core.mjs";
import {projectId,aggregateRank,dayKey} from "../shared/form-rank-core.mjs";
import {readFileSync} from "node:fs";
const tick=1/120;
test("all stages and all vehicles: valid start and target, including seeds",()=>{
 for(let i=0;i<STAGES.length;i++)for(const v of VEHICLES)for(const seed of [0,1,20261220,987654321,4294967295]){
  const st=makeStage(i,v,seed);const target={...st.target,length:v.length,width:v.width};
  assert.equal(blocked(st.start,st),false, v.name+" "+st.name+" start");
  assert.equal(blocked(target,st),false, v.name+" "+st.name+" target");
  assert.equal(parked(target,st,0),true);
  assert.equal(parked({...target,a:target.a+Math.PI},st,0),false);
  assert.equal(parked(target,st,10),false);
 }
});
test("SAT tests rotated collision and separation",()=>{
 assert.ok(overlaps(rect(0,0,30,12,Math.PI/4),rect(8,0,30,12)));
 assert.equal(overlaps(rect(0,0,30,12,Math.PI/4),rect(50,0,30,12)),false);
});
// Drive the real physics from rest over an arc or straight segment, braking or coasting to a stop.
function driveSegment(state,stage,vehicle,gear,length,steer){
 let s=state;
 const tickStep=gas=>{
  s=step(s,stage,vehicle,{gear,gas,brake:!gas,steer},tick);
  assert.equal(s.hits,0,vehicle.name+" "+stage.name+" collision");
 };
 for(let i=0;i<30;i++)tickStep(false); // settle steering before moving
 const distance=ticks=>{
  let v=0,d=0,max=vehicle.max*(gear<0?.72:1);
  for(let i=0;i<ticks;i++){v=Math.min(max,v+105*tick);d+=v*tick}
  const decel=vehicle.trait==="brake-lock"?145:310; // Fixies coast even with brake input.
  while(v>0){v=Math.max(0,v-decel*tick);d+=v*tick}
  return d;
 };
 let lo=0,hi=2500;
 while(distance(hi)<length)hi*=2;
 while(lo+1<hi){const mid=(lo+hi)>>1;if(distance(mid)<length)lo=mid;else hi=mid}
 const ticks=Math.abs(distance(hi)-length)<Math.abs(distance(lo)-length)?hi:lo;
 for(let i=0;i<ticks;i++)tickStep(true);
 while(Math.abs(s.speed)>0)tickStep(false);
 return s;
}
test("front and reverse stages can be completed by every vehicle without contact",()=>{
 for(const v of VEHICLES)for(const i of [0,1])for(const seed of [0,1,20261222,987654321]){
  const st=makeStage(i,v,seed),t=st.target;let s=initialState(st);const gear=i===1?-1:1;
  const turn=Math.atan2(Math.sin(s.a-t.a),Math.cos(s.a-t.a));
  if(Math.abs(turn)>1e-6){
   // Rear approach now starts at the end of a collision-checked turning arc.
   // Reverse along the arc, then finish the straight approach. Do not teleport.
   assert.equal(i,1);
   const radius=v.base/Math.tan(.55);
   s=driveSegment(s,st,v,gear,radius*Math.abs(turn),Math.sign(turn)*.55/.67);
  }
  const length=(t.x-s.x)*Math.cos(t.a)*gear+(t.y-s.y)*Math.sin(t.a)*gear;
  assert.ok(length>0);
  s=driveSegment(s,st,v,gear,length,0);
  for(let n=0;n<100&&!s.clear;n++)s=step(s,st,v,{gear,brake:true,steer:0},tick);
  assert.ok(s.clear,v.name+" "+i+" "+seed+" "+JSON.stringify(s));
  assert.equal(s.hits,0);assert.ok(score(s,st).stars>=2);
 }
});
test("collision blocks movement; consecutive contact counted once, reverse recovers",()=>{
 const v=VEHICLES[0],st={...makeStage(0,v),obstacles:[rect(400,280,100,50)]};
 let s=initialState(st);
 for(let n=0;n<480;n++)s=step(s,st,v,{gear:1,gas:true,steer:0},tick);
 assert.equal(s.hits,1);assert.equal(blocked(s,st),false);const y=s.y;
 for(let n=0;n<100;n++)s=step(s,st,v,{gear:-1,gas:true,steer:0},tick);
 assert.ok(s.y>y);assert.equal(s.contact,false);
});
test("steering response changes with movement direction; stationary hold must be continuous",()=>{
 const v=VEHICLES[0],st=makeStage(0,v),s=initialState(st);
 const drive=gear=>{let p=s;for(let n=0;n<60;n++)p=step(p,st,v,{gear,gas:true,steer:1},tick);return p};
 assert.ok(drive(1).a>s.a);assert.ok(drive(-1).a<s.a);
 let p={...s,x:st.target.x,y:st.target.y,a:st.target.a,started:true};
 for(let n=0;n<100;n++)p=step(p,st,v,{brake:true},tick);
 assert.ok(p.clear);assert.equal(score(p,st).stars,3);
});
test("KST daily seed is deterministic",()=>{
 assert.equal(dailyKey(Date.UTC(2026,11,19,14,59)),"2026-12-19");
 assert.equal(dailyKey(Date.UTC(2026,11,19,15,0)),"2026-12-20");
 const seed=dailySeed("2026-12-20"),r=seedRandom(seed),r2=seedRandom(seed);assert.equal(r(),r2());
 assert.deepEqual(makeStage(3,VEHICLES[2],seed),makeStage(3,VEHICLES[2],seed));
});
test("Hub, tracker route, aggregation, sitemap references",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 assert.match(read("assets/app.js"),/"name":"FORM PARKING"/);assert.match(read("assets/app.js"),/"\/formwheel\/parking.html":"parking"/);
 assert.equal(projectId("/Formwheel/parking.html"),"parking");
 const now=Date.UTC(2026,11,20),day=dayKey(now);
 const raw=Object.fromEntries(Array.from({length:5},(_,i)=>["test"+i,{parking:{[day]:{count:1,lastAt:now,engaged:true}}}]));
 assert.equal(aggregateRank(raw,now).projects.parking.unique,5);
 assert.match(read("parking.html"),/shared\/form-rank-tracker.mjs/);assert.match(read("sitemap.xml"),/Formwheel\/parking.html/);
});
