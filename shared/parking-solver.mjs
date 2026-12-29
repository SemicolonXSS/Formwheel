// Arcade game only: search stopped keyboard-input sequences, then replay the
// original 120 Hz physics to reject every candidate with a collision.
import {WIDTH,HEIGHT,initialState,step,parked,movingWallStates,overlaps,MAZE_START,TIMING_START,seedRandom} from "./parking-core.mjs?v=20261229-x300";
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
// Timing stages have a deterministic straight safe lane through their
// staggered openings. Generate real gas/brake/wait controls against the same
// clock used by the moving walls; verify the entire path before displaying it.
function solveTiming(stage,vehicle){
 let state=initialState(stage),path=[],visited=0;
 const driveControl=(from,control)=>{
  let x=from;const [gear,steer,gasTicks,brakeTicks]=control;
  for(let i=0;i<SETTLE;i++)x=step(x,stage,vehicle,{gear,steer},TICK);
  for(let i=0;i<gasTicks;i++)x=step(x,stage,vehicle,{gear,steer,gas:true},TICK);
  for(let i=0;i<brakeTicks;i++)x=step(x,stage,vehicle,{gear,steer,brake:vehicle.trait!=="brake-lock"},TICK);
  return x;
 };
 const moveTo=y=>{
  const decel=vehicle.trait==="brake-lock"?145:310,distance=state.y-y;
  const measure=n=>{
   let speed=0,d=0,b=0;
   for(let f=0;f<n;f++){speed=Math.min(vehicle.max,speed+105*TICK);d+=speed*TICK}
   while(speed>.01){speed=Math.max(0,speed-decel*TICK);d+=speed*TICK;b++}
   return {d,b};
  };
  let lo=0,hi=1200;
  while(measure(hi).d<distance)hi*=2;
  while(lo+1<hi){const mid=(lo+hi)>>1;if(measure(mid).d<distance)lo=mid;else hi=mid}
  const n=Math.abs(measure(hi).d-distance)<Math.abs(measure(lo).d-distance)?hi:lo;
  const control=[1,0,n,measure(n).b];
  state=driveControl(state,control);path.push(control);visited++;
  return !state.hits&&!state.bounces&&!state.wallShieldUsed;
 };
 const walls=stage.movingWalls;
 // Approach the first shutter while staying entirely outside its footprint.
 if(!moveTo(walls[0].closed.y+vehicle.length/2+walls[0].closed.width/2+12))return {path:null,visited};
 for(let i=0;i<walls.length;i++){
  const w=walls[i],next=walls[i+1];
  let wait=null;
  const maxWait=Math.ceil((w.closedFor+2*w.moveFor+w.openFor+1)/TICK);
  for(let frames=0;frames<=maxWait;frames++){
   if(frames>0&&frames<SETTLE)continue;
   const phase=movingWallStates(stage,state.elapsed+(frames+SETTLE)*TICK)[i];
   if(phase.status==="open"&&phase.remaining>=Math.min(w.openFor-.05,3.85)){wait=frames;break}
  }
  if(wait===null)return {path:null,visited};
  if(wait>=SETTLE){const control=[1,0,0,wait-SETTLE];state=driveControl(state,control);path.push(control);visited++;if(state.hits)return {path:null,visited}}
  const y=next?(w.closed.y+next.closed.y)/2:stage.target.y;
  if(!moveTo(y))return {path:null,visited};
 }
 return {path:verifyPath(stage,vehicle,path)?path:null,visited};
}
// A timed route is assembled from stopped straight/arc primitives. Search
// the phase of each segment rather than teleporting: every returned command
// is replayed through the normal 120Hz collision physics.
function solveHardTiming(stage,vehicle){
 const staticStage={...stage,movingWalls:[]};
 const route=stage.route,gear=stage.reverse?-1:1,radius=vehicle.base/Math.tan(.67);
 let state=initialState(stage),path=[],visited=0;
 const distance=n=>{
  let speed=0,d=0,b=0;
  for(let f=0;f<n;f++){speed=Math.min(vehicle.max*(gear<0?.72:1),speed+105*TICK);d+=speed*TICK}
  while(speed>.01){speed=Math.max(0,speed-(vehicle.trait==="brake-lock"?145:310)*TICK);d+=speed*TICK;b++}
  return {d,b};
 };
 const control=(length,steer)=>{
  let lo=0,hi=1500;
  while(distance(hi).d<length)hi*=2;
  while(lo+1<hi){const m=(lo+hi)>>1;if(distance(m).d<length)lo=m;else hi=m}
  const n=Math.abs(distance(hi).d-length)<Math.abs(distance(lo).d-length)?hi:lo;
  return [gear,steer,n,distance(n).b];
 };
 const simulate=(from,command,st,collect)=>{
  let x=from;const [g,steer,n,b]=command;
  for(let i=0;i<SETTLE+n+b;i++){
   const gas=i>=SETTLE&&i<SETTLE+n;
   x=step(x,st,vehicle,{gear:g,steer,gas,brake:i>=SETTLE+n&&vehicle.trait!=="brake-lock"},TICK);
   if(x.hits||x.bounces||x.wallShieldUsed)return null;
   if(collect)collect(x,i+1);
  }
  return x;
 };
 const segment=(length,steer)=>{
  if(length<.1)return true;
  const command=control(length,steer),samples=[];
  // Only near a gate's swept rectangle can a sample collide with that gate.
  const near=(car,w)=>{const ex=vehicle.length/2+12;if(w.rotating)return Math.hypot(car.x-w.pivot.x,car.y-w.pivot.y)<w.closed.length+ex;const along=w.axis==="y"?"y":"x",cross=along==="y"?"x":"y";return Math.abs(car[cross]-w.closed[cross])<ex&&Math.abs(car[along]-w.closed[along])<ex+w.closed.length/2+Math.abs(w.travel)};
  const candidate=simulate(state,command,staticStage,(car,t)=>{
   const gates=stage.movingWalls.map((w,i)=>near(car,w)?i:-1).filter(i=>i>=0);
   if(gates.length)samples.push({car,t,gates});
  });
  if(!candidate)return false;
  const stationary=stage.movingWalls.some(w=>near(state,w)); // may not wait inside a moving gate
  for(let wait=0;wait<=1440;wait+=6){
   if(wait>0&&wait<SETTLE)continue;
   if(wait>0&&stationary){
    let safe=true;
    for(let k=1;k<=wait;k+=6)if(movingWallStates(stage,state.elapsed+k*TICK).some(w=>overlaps(state,w))){safe=false;break}
    if(!safe)continue;
   }
   let safe=true;
   for(const sample of samples){
    const walls=movingWallStates(stage,state.elapsed+(wait+sample.t)*TICK);
    if(sample.gates.some(i=>overlaps(sample.car,walls[i]))){safe=false;break}
   }
   if(!safe)continue;
   let x=state,waiting=null;
   if(wait){waiting=[gear,0,0,wait-SETTLE];x=simulate(x,waiting,stage);if(!x)continue}
   x=simulate(x,command,stage);visited++;
   if(!x)continue;
   // A stopped pose must be safe to wait in until the next maneuver starts.
   if(waiting)path.push(waiting);path.push(command);state=x;return true;
  }
  return false;
 };
 for(let i=0;i<route.length-1;i++){
  const [x,y]=route[i],[nx,ny]=route[i+1],heading=Math.atan2(ny-y,nx-x);
  const length=Math.hypot(nx-x,ny-y)-(i?radius:0)-(i<route.length-2?radius:0);
  // Long corridors have separated gates with a safe waiting pocket between.
  const cuts=stage.splitLong!==false&&length>300?2:1;
  for(let k=0;k<cuts;k++)if(!segment(length/cuts,0))return {path:null,visited};
  if(i<route.length-2){
   const [fx,fy]=route[i+2],next=Math.atan2(fy-ny,fx-nx);
   if(!segment(radius*Math.PI/2,Math.sign(wrap(next-heading))*gear))return {path:null,visited};
  }
 }
 return {path:verifyPath(stage,vehicle,path)?path:null,visited};
}
function solveElevator(stage,vehicle){
 const gear=1,decel=vehicle.trait==="brake-lock"?145:310;
 const move=length=>{
  const distance=n=>{let v=0,d=0,b=0;for(let i=0;i<n;i++){v=Math.min(vehicle.max,v+105*TICK);d+=v*TICK}while(v>.01){v=Math.max(0,v-decel*TICK);d+=v*TICK;b++}return {d,b}};
  let lo=0,hi=1200;while(distance(hi).d<length)hi*=2;
  while(lo+1<hi){const mid=(lo+hi)>>1;if(distance(mid).d<length)lo=mid;else hi=mid}
  const n=Math.abs(distance(lo).d-length)<Math.abs(distance(hi).d-length)?lo:hi;
  return [gear,0,n,distance(n).b];
 };
 const lift=stage.elevator,path=[move(stage.start.y-lift.source.y),[1,0,0,Math.ceil((lift.duration+1.1)/TICK)],move(lift.destination.y-stage.target.y)];
 return {path:verifyPath(stage,vehicle,path)?path:null,visited:path.length};
}

/* Approximate map topology for the custom editor. This is a search hint only;
   every actual pose and the final answer still use rectangular collision physics. */
function customDistanceField(stage,vehicle){
 const cell=10,cols=Math.floor((WIDTH-16)/cell)+1,rows=Math.floor((HEIGHT-16)/cell)+1;
 const size=cols*rows,pass=new Uint8Array(size),dist=new Float64Array(size);dist.fill(Infinity);
 const r=Math.max(0,vehicle.width/2-3);
 const obs=stage.obstacles.map(o=>({...o,c:Math.cos(o.a),s:Math.sin(o.a)}));
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=8+i*cell,y=8+j*cell;
  pass[j*cols+i]=x-r>=8&&x+r<=WIDTH-8&&y-r>=8&&y+r<=HEIGHT-8&&!obs.some(o=>{
   const dx=x-o.x,dy=y-o.y,u=Math.abs(dx*o.c+dy*o.s)-o.length/2,v=Math.abs(-dx*o.s+dy*o.c)-o.width/2;
   return Math.hypot(Math.max(0,u),Math.max(0,v))<=r;
  })?1:0;
 }
 let root=-1,best=Infinity;
 for(let k=0;k<size;k++)if(pass[k]){
  const d=Math.hypot(8+(k%cols)*cell-stage.target.x,8+Math.floor(k/cols)*cell-stage.target.y);
  if(d<best){best=d;root=k}
 }
 if(root<0||best>2*cell)return ()=>Infinity;
 const heap=new Heap();dist[root]=best;heap.push({k:root,f:best});
 const moves=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
 while(heap.a.length){
  const {k,f}=heap.pop();if(dist[k]!==f)continue;const i=k%cols,j=Math.floor(k/cols);
  for(const [di,dj] of moves){const x=i+di,y=j+dj;if(x<0||y<0||x>=cols||y>=rows)continue;
   const n=y*cols+x;if(!pass[n]||(di&&dj&&(!pass[j*cols+x]||!pass[y*cols+i])))continue;
   const cost=f+cell*Math.hypot(di,dj);if(cost<dist[n]){dist[n]=cost;heap.push({k:n,f:cost})}
  }
 }
 return (x,y)=>{
  const i=Math.round((x-8)/cell),j=Math.round((y-8)/cell);if(i<0||i>=cols||j<0||j>=rows)return Infinity;
  let best=Infinity;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const ni=i+dx,nj=j+dy;if(ni<0||nj<0||ni>=cols||nj>=rows)continue;
   best=Math.min(best,dist[nj*cols+ni]+Math.hypot(x-8-ni*cell,y-8-nj*cell));
  }
  return best;
 };
}
// Static search as a resumable state machine. The frontier, deduplicated states
// and cumulative node count survive each bounded slice until the map changes.
export function createParkingSearch(stage,vehicle,{topology=!!stage.custom,positionStep=4,angleStep=.075}={}){
 const t=stage.target,coll=collisionTest(stage,vehicle),moves=primitives(vehicle);
 const heap=new Heap(),seen=new Map(),queued=new Map();
 const field=topology?customDistanceField(stage,vehicle):null;
 const h=(x,y,a)=>{
  const direct=Math.hypot(x-t.x,y-t.y),rough=field?.(x,y);
  if(Number.isFinite(rough))return Math.max(direct,rough)+Math.min(85,Math.max(4,1200/(direct+10)))*Math.abs(wrap(a-t.a));
  return direct+85*Math.abs(wrap(a-t.a))+Math.max(0,Math.abs(y-t.y)-10)*.15;
 };
 const key=(x,y,a)=>Math.round(x/positionStep)+","+Math.round(y/positionStep)+","+Math.round(wrap(a)/angleStep);
 let visited=0,answer=null,exhausted=coll(stage.start.x,stage.start.y,stage.start.a)||coll(t.x,t.y,t.a),limited=false;
 if(!exhausted)heap.push({...stage.start,g:0,f:0,parent:null});
 const result=()=>({path:answer,visited,exhausted,limited,canContinue:!answer&&!exhausted&&!limited});
 function advance({maxNodes=24000,maxMs=12000,onProgress=()=>{}}={}){
  if(answer||exhausted||limited)return result();
  const startTime=Date.now(),end=visited+Math.max(1,maxNodes);
  while(heap.a.length&&visited<end&&heap.a.length<250000&&seen.size<250000&&queued.size<500000&&Date.now()-startTime<maxMs){
   const cur=heap.pop(),k=key(cur.x,cur.y,cur.a);
   if((seen.get(k)??Infinity)<=cur.g||(queued.get(k)??Infinity)<cur.g)continue;
   seen.set(k,cur.g);visited++;
   if(visited%1000===0)onProgress(visited);
   if(parked(cur,stage,0)){
    const path=[];for(let r=cur;r.parent;r=r.parent)path.unshift(r.control);
    if(verifyPath(stage,vehicle,path)){answer=path;return result()}
   }
   const c=Math.cos(cur.a),s=Math.sin(cur.a);
   for(const p of moves){
    let x,y,a,valid=true;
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
  exhausted=!heap.a.length;limited=heap.a.length>=250000||seen.size>=250000||queued.size>=500000;
  return result();
 }
 return {advance};
}
// X300 can clear these original maze routes without using its high-speed
// drift around corners. Generate the stopped segment answer and replay-check it.
function solveDriftMaze(stage,vehicle){
 const n=stage.index-MAZE_START,rng=seedRandom(stage.seed),flipX=Boolean(n%2)^Boolean(stage.seed&&rng()<.5),flipY=Boolean(stage.seed&&rng()<.5);
 const routes=[[[100,430],[400,430],[400,130],[700,130]],[[130,75],[130,280],[670,280],[670,485]],[[100,430],[680,430],[680,130],[100,130]]];
 const route=routes[Math.floor(n/2)].map(([x,y])=>[flipX?WIDTH-x:x,flipY?HEIGHT-y:y]);
 const gear=n===5?-1:1,radius=vehicle.base/Math.tan(.67),path=[];
 const distance=ticks=>{let speed=0,d=0,b=0;const max=vehicle.max*(gear<0?.72:1);for(let i=0;i<ticks;i++){speed=Math.min(max,speed+105*TICK);d+=speed*TICK}while(speed>0){speed=Math.max(0,speed-310*TICK);d+=speed*TICK;b++}return {d,b}};
 function segment(length,steer){let lo=0,hi=1500;while(distance(hi).d<length)hi*=2;while(lo+1<hi){const mid=(lo+hi)>>1;if(distance(mid).d<length)lo=mid;else hi=mid}const ticks=Math.abs(distance(hi).d-length)<Math.abs(distance(lo).d-length)?hi:lo;path.push([gear,steer,ticks,distance(ticks).b])}
 for(let i=0;i<route.length-1;i++){const [x,y]=route[i],[nx,ny]=route[i+1],heading=Math.atan2(ny-y,nx-x);segment(Math.hypot(nx-x,ny-y)-(i?radius:0)-(i<route.length-2?radius:0),0);if(i<route.length-2){const [fx,fy]=route[i+2],next=Math.atan2(fy-ny,fx-nx);segment(radius*Math.PI/2,Math.sign(wrap(next-heading))*gear)}}
 return verifyPath(stage,vehicle,path)?{path,visited:path.length}:null;
}
export function solveParking(stage,vehicle,{maxNodes=24000,maxMs=12000,onProgress=()=>{}}={}){
 if(vehicle.trait==="drift"&&!stage.custom&&stage.index>=MAZE_START&&stage.index<TIMING_START){const maze=solveDriftMaze(stage,vehicle);if(maze)return maze}
 if(stage.elevator)return solveElevator(stage,vehicle);
 if(stage.hardTiming)return solveHardTiming(stage,vehicle);
 if(stage.timing)return solveTiming(stage,vehicle);
 const example=stage.index===6&&EXTREME_EXAMPLES.get(vehicle.name);
 if(example&&verifyPath(stage,vehicle,example))return {path:example,visited:0};
 const {path,visited}=createParkingSearch(stage,vehicle).advance({maxNodes,maxMs,onProgress});
 return {path,visited};
}
