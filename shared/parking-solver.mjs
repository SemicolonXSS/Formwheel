// Arcade game only: search stopped keyboard-input sequences, then replay the
// original 120 Hz physics to reject every candidate with a collision.
import {WIDTH,HEIGHT,initialState,step,parked} from "./parking-core.mjs?v=20261223-traits";
export const TICK=1/120, SETTLE=60;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const SUV_EXAMPLE=[[1,0,100,34],[1,-1,68,24],[1,0,140,42],[1,0,140,42],[1,1,24,9],[-1,-1,140,31],[-1,0,100,31],[-1,1,40,14],[1,-1,24,9],[1,-1,40,14],[-1,1,40,14],[1,-1,40,14],[-1,1,40,14],[-1,1,24,9],[1,-1,40,14]];
const FIXIE_EXAMPLE=[[1,0,100,73],[1,-1,40,29],[1,0,140,93],[-1,-1,68,50],[-1,0,140,67],[-1,1,40,29],[1,-1,40,29],[1,-1,40,29],[1,0,100,73],[1,1,40,29],[-1,-1,40,29],[-1,1,24,18],[-1,0,40,29],[1,-1,40,29],[1,1,24,18]];
const BICYCLE_EXAMPLE=[[1,0,140,33],[1,-1,40,14],[1,-1,40,14],[1,0,140,33],[1,0,140,33],[-1,-1,100,24],[-1,0,140,24],[-1,1,100,24],[1,0,100,33],[1,1,40,14],[1,1,40,14],[-1,-1,40,14],[-1,0,68,24],[1,-1,40,14]];
const EXTREME_EXAMPLES=new Map([["SUV",SUV_EXAMPLE],["픽시",FIXIE_EXAMPLE],["자전거",BICYCLE_EXAMPLE]]);
export function* demoInputs(path,vehicle){
 for(const [gear,steer,gasTicks,brakeTicks] of path){
  for(let i=0;i<SETTLE;i++)yield {gear,steer};
  for(let i=0;i<gasTicks;i++)yield {gear,steer,gas:true};
  for(let i=0;i<brakeTicks;i++)yield {gear,steer,brake:vehicle?.trait!=="brake-lock"};
 }
 for(let i=0;i<120;i++)yield {gear:1,steer:0};
}
export function verifyPath(stage,vehicle,path){
 let s=initialState(stage);
 for(const input of demoInputs(path,vehicle)){
  s=step(s,stage,vehicle,input,TICK);
  if(s.hits||s.bounces||s.wallShieldUsed)return null;
  if(s.clear)return s;
 }
 return null;
}
function primitives(vehicle){
 const blank={start:{x:WIDTH/2,y:HEIGHT/2,a:0,length:vehicle.length,width:vehicle.width},target:{x:0,y:0,a:0,length:0,width:0},obstacles:[]};
 const result=[];
 for(const gear of [1,-1])for(const steer of [-1,0,1])for(const n of [24,40,68,100,140]){
  let s=initialState(blank),trajectory=[];
  for(let i=0;i<SETTLE;i++)s=step(s,blank,vehicle,{gear,steer},TICK);
  const add=()=>trajectory.push([s.x-WIDTH/2,s.y-HEIGHT/2,s.a]);
  for(let i=0;i<n;i++){s=step(s,blank,vehicle,{gear,steer,gas:true},TICK);add()}
  let b=0;
  while(s.speed!==0&&b<240){s=step(s,blank,vehicle,{gear,steer,brake:true},TICK);add();b++}
  if(!s.hits&&s.speed===0)result.push({control:[gear,steer,n,b],trajectory});
 }
 return result;
}
function collisionTest(stage,vehicle){
 const l=vehicle.length/2,w=vehicle.width/2,obstacles=stage.obstacles.map(o=>({...o,c:Math.cos(o.a),s:Math.sin(o.a),l:o.length/2,w:o.width/2}));
 return (x,y,a)=>{
  const c=Math.cos(a),s=Math.sin(a),ex=l*Math.abs(c)+w*Math.abs(s),ey=l*Math.abs(s)+w*Math.abs(c);
  if(x-ex<8||x+ex>WIDTH-8||y-ey<8||y+ey>HEIGHT-8)return true;
  for(const o of obstacles){
   const dx=o.x-x,dy=o.y-y,cos=c*o.c+s*o.s,sin=s*o.c-c*o.s,ac=Math.abs(cos),as=Math.abs(sin);
   if(Math.abs(dx*c+dy*s)>=l+o.l*ac+o.w*as||Math.abs(-dx*s+dy*c)>=w+o.l*as+o.w*ac)continue;
   if(Math.abs(dx*o.c+dy*o.s)>=o.l+l*ac+w*as||Math.abs(-dx*o.s+dy*o.c)>=o.w+l*as+w*ac)continue;
   return true;
  }
  return false;
 };
}
class Heap{
 constructor(){this.a=[]}
 push(x){const a=this.a;let i=a.length;a.push(x);while(i){const j=(i-1)>>1;if(a[j].f<=x.f)break;a[i]=a[j];i=j}a[i]=x}
 pop(){const a=this.a,r=a[0],x=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1].f<a[j].f)j++;if(a[j].f>=x.f)break;a[i]=a[j];i=j}a[i]=x}return r}
}
export function solveParking(stage,vehicle,{maxNodes=24000,maxMs=12000,onProgress=()=>{}}={}){
 const example=stage.index===6&&EXTREME_EXAMPLES.get(vehicle.name);
 if(example&&verifyPath(stage,vehicle,example))return {path:example,visited:0};
 const t=stage.target,coll=collisionTest(stage,vehicle);
 if(coll(stage.start.x,stage.start.y,stage.start.a)||coll(t.x,t.y,t.a))return {path:null,visited:0};
 const startTime=Date.now(),moves=primitives(vehicle),heap=new Heap(),seen=new Map(),queued=new Map();
 const h=(x,y,a)=>Math.hypot(x-t.x,y-t.y)+85*Math.abs(wrap(a-t.a))+Math.max(0,Math.abs(y-t.y)-10)*.15;
 const key=(x,y,a)=>Math.round(x/4)+","+Math.round(y/4)+","+Math.round(wrap(a)/.075);
 heap.push({...stage.start,g:0,f:0,parent:null});let visited=0;
 while(heap.a.length&&visited<maxNodes&&heap.a.length<250000&&Date.now()-startTime<maxMs){
  const cur=heap.pop(),k=key(cur.x,cur.y,cur.a);
  if((seen.get(k)??Infinity)<=cur.g||(queued.get(k)??Infinity)<cur.g)continue;
  seen.set(k,cur.g);visited++;
  if(visited%1000===0)onProgress(visited);
  if(parked(cur,stage,0)){
   const path=[];for(let r=cur;r.parent;r=r.parent)path.unshift(r.control);
   if(verifyPath(stage,vehicle,path))return {path,visited};
  }
  const c=Math.cos(cur.a),s=Math.sin(cur.a);
  for(const p of moves){
   let x,y,a,valid=true;
   // Check every third physics sample and the endpoint during search;
   // verifyPath checks every single tick before showing an answer.
   for(let i=0;i<p.trajectory.length;i+=3){
    const [dx,dy,da]=p.trajectory[i];x=cur.x+c*dx-s*dy;y=cur.y+s*dx+c*dy;a=wrap(cur.a+da);
    if(coll(x,y,a)){valid=false;break}
   }
   if(!valid)continue;
   const [dx,dy,da]=p.trajectory.at(-1);x=cur.x+c*dx-s*dy;y=cur.y+s*dx+c*dy;a=wrap(cur.a+da);
   if(coll(x,y,a))continue;
   const g=cur.g+(SETTLE+p.control[2]+p.control[3])*TICK*25;
   const nextKey=key(x,y,a);
   if(Math.min(seen.get(nextKey)??Infinity,queued.get(nextKey)??Infinity)<=g)continue;
   queued.set(nextKey,g);
   heap.push({x,y,a,length:vehicle.length,width:vehicle.width,g,f:g+2.5*h(x,y,a),parent:cur,control:p.control});
  }
 }
 return {path:null,visited};
}

