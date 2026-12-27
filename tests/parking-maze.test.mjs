import test from 'node:test';
import assert from 'node:assert/strict';
import {WIDTH,HEIGHT,VEHICLES,STAGES,MAZE_START,TIMING_START,makeStage,initialState,step,blocked,parked,seedRandom} from '../shared/parking-core.mjs';

const DT=1/120;
const paths=[
 [[100,430],[400,430],[400,130],[700,130]],
 [[130,75],[130,280],[670,280],[670,485]],
 [[100,430],[680,430],[680,130],[100,130]]
];
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Compute gas duration with the same discrete acceleration/braking as step().
function distance(v,gear,ticks){
 let speed=0,d=0;
 const max=v.max*(gear<0?.72:1);
 for(let i=0;i<ticks;i++){speed=Math.min(max,speed+105*DT);d+=speed*DT}
 while(speed>0){speed=Math.max(0,speed-(v.trait==="brake-lock"?145:310)*DT);d+=speed*DT}
 return d;
}
function drive(stage,v,seed){
 const n=stage.index-MAZE_START, rng=seedRandom(seed);
 const flipX=Boolean(n%2)^Boolean(seed&&rng()<.5),flipY=Boolean(seed&&rng()<.5);
 const points=paths[Math.floor(n/2)].map(([x,y])=>[flipX?WIDTH-x:x,flipY?HEIGHT-y:y]);
 const gear=n===5?-1:1,radius=v.base/Math.tan(.67);
 let s=initialState(stage);
 const tick=(gas,steer)=>{s=step(s,stage,v,{gear,gas,steer,brake:!gas},DT);assert.equal(s.hits,0,`collision at ${s.x.toFixed(1)},${s.y.toFixed(1)}`)};
 function segment(length,steer){
  for(let i=0;i<30;i++)tick(false,steer);
  let lo=0,hi=1500;
  while(distance(v,gear,hi)<length)hi*=2;
  while(lo+1<hi){const mid=(lo+hi)>>1;if(distance(v,gear,mid)<length)lo=mid;else hi=mid}
  const ticks=Math.abs(distance(v,gear,hi)-length)<Math.abs(distance(v,gear,lo)-length)?hi:lo;
  for(let i=0;i<ticks;i++)tick(true,steer);
  while(Math.abs(s.speed)>0)tick(false,steer);
 }
 for(let i=0;i<points.length-1;i++){
  const [x,y]=points[i],[nx,ny]=points[i+1],heading=Math.atan2(ny-y,nx-x);
  segment(Math.hypot(nx-x,ny-y)-(i?radius:0)-(i<points.length-2?radius:0),0);
  if(i<points.length-2){
   const [fx,fy]=points[i+2],next=Math.atan2(fy-ny,fx-nx);
   segment(radius*Math.PI/2,Math.sign(wrap(next-heading))*gear);
  }
 }
 for(let i=0;i<100;i++)tick(false,0);
 assert.ok(s.clear,`not parked: ${s.x},${s.y},${s.a}`);
}
test('maze stages preserve existing stage IDs and have a drivable non-straight route for every vehicle and mirror variant',()=>{
 assert.equal(MAZE_START,30);assert.equal(TIMING_START,36);assert.equal(STAGES.length,52);
 for(let i=MAZE_START;i<TIMING_START;i++)for(const v of VEHICLES)for(const seed of [0,1,2,12345,987654321,20261222]){
  const s=makeStage(i,v,seed);
  try{
   assert.deepEqual(s,makeStage(i,v,seed));
   assert.ok(!blocked(s.start,s));
   const goal={...s.target,length:v.length,width:v.width};
   assert.ok(!blocked(goal,s));assert.ok(parked(goal,s,0));
   for(let d=-1000;d<=1000;d+=2){
    const p={...s.start,x:s.start.x+d*Math.cos(s.start.a),y:s.start.y+d*Math.sin(s.start.a)};
    assert.ok(!parked(p,s,0),'straight-line parking possible');
   }
   drive(s,v,seed);
  }catch(e){throw new Error(`stage ${i+1} / ${v.name} / seed ${seed}: ${e.message}`,{cause:e})}
 }
});

