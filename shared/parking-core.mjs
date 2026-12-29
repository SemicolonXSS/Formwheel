// FORM PARKING: fictional arcade vehicle physics in canvas world units.
export const WIDTH=800, HEIGHT=560;
export const PARKING_CONTROL_KEY="fw:parking:keyboard:v1";
export function parkingKeyboardMode(value){return value==="wasd"?"wasd":"arrows"}
export function readParkingKeyboard(storage){try{return parkingKeyboardMode((storage??globalThis.localStorage).getItem(PARKING_CONTROL_KEY))}catch{return "arrows"}}
export function saveParkingKeyboard(storage,value){const mode=parkingKeyboardMode(value);try{(storage??globalThis.localStorage).setItem(PARKING_CONTROL_KEY,mode)}catch{}return mode}
const arrowKeys=Object.freeze({ArrowLeft:"left",ArrowRight:"right",ArrowUp:"gas",ArrowDown:"brake",Space:"brake",KeyD:"gearForward",KeyR:"gearReverse"});
const wasdKeys=Object.freeze({KeyA:"left",KeyD:"right",KeyW:"gas",KeyS:"brake",Space:"brake",KeyQ:"gearToggle"});
export function parkingKeyboardAction(mode,code){const keys=parkingKeyboardMode(mode)==="wasd"?wasdKeys:arrowKeys;return Object.hasOwn(keys,code)?keys[code]:null}
export function parkingKeyboardHelp(mode){return parkingKeyboardMode(mode)==="wasd"?"A / D 조향 · W 가속 · S / Space 브레이크 · Q 전진·후진 전환":"← → 조향 · ↑ 가속 · ↓ / Space 브레이크 · D 전진 · R 후진"}

export const WAVE_DELAY_DEFAULT=5, WAVE_SPEED_DEFAULT=12;
export const VEHICLES=Object.freeze([
 {name:"경차",length:56,width:29,base:36,max:124,color:"#47dbc1"},
 {name:"세단",length:70,width:34,base:43,max:120,color:"#63b7ff"},
 {name:"SUV",length:80,width:40,base:49,max:108,color:"#ffc77d"},
 {name:"버스",length:102,width:43,base:63,max:92,color:"#d4a6ff"},
 // Append-only: numeric vehicle IDs are part of players' existing record keys.
 {name:"초소형차",length:44,width:25,base:27,max:112,color:"#f4e76b",body:"compact",trait:"quick-park",traitLabel:"빠른 주차 판정"},
 {name:"오토바이",length:43,width:16,base:25,max:151,color:"#fb8b74",body:"bike"},
 {name:"고카트",length:48,width:30,base:26,max:142,color:"#ff9d46",body:"kart",trait:"wall-bounce",traitLabel:"벽 반사 · 차량 충돌"},
 {name:"해치백",length:62,width:31,base:39,max:130,color:"#a3e34d",body:"hatch"},
 {name:"쿠페",length:67,width:32,base:41,max:145,color:"#a88bff",body:"sport"},
 {name:"스포츠카",length:73,width:36,base:44,max:158,color:"#ff596b",body:"sport"},
 {name:"슈퍼카",length:77,width:38,base:47,max:178,color:"#edbf41",body:"super"},
 {name:"왜건",length:78,width:35,base:48,max:117,color:"#92d8ef",body:"wagon"},
 {name:"픽업트럭",length:88,width:40,base:55,max:105,color:"#bd926f",body:"pickup"},
 {name:"밴",length:85,width:39,base:52,max:111,color:"#e3e9f1",body:"van"},
 {name:"배송 트럭",length:96,width:42,base:60,max:95,color:"#f0ae62",body:"truck"},
 {name:"미니버스",length:92,width:41,base:56,max:101,color:"#f1a7d4",body:"minibus"},
 {name:"경운기",length:106,width:39,base:65,max:45,color:"#dd8745",body:"cultivator"},
 {name:"트랙터",length:76,width:43,base:48,max:66,color:"#8dc35b",body:"tractor",trait:"wall-shield",traitLabel:"벽 충돌 1회 방어"},
 {name:"픽시",length:48,width:18,base:25,max:112,color:"#f2a6d9",body:"fixie",trait:"brake-lock",traitLabel:"브레이크 잠금"},
 {name:"자전거",length:52,width:21,base:32,max:83,color:"#7ce8bd",body:"bicycle"},
 {name:"탱크",length:80,width:40,base:49,max:108,color:"#a3b66c",body:"tank",trait:"wall-break",traitLabel:"전방 벽 제거 1회 (F)"},
 {name:"펄스카",length:62,width:31,base:39,max:130,color:"#c28cff",body:"pulse",trait:"pulse-break",traitLabel:"가까운 벽 제거 1회 (F)"},
 {name:"DRIFT X300",length:67,width:32,base:41,max:300,color:"#ff5bae",body:"drift",trait:"drift",traitLabel:"최고 속도 300 · 고속 드리프트"}
]);
// New layouts are appended: the original seven stage IDs and record keys stay stable.
// [name, target x/y, heading degrees, approach distance, lateral offset, angle offset, clearance, obstacle rectangles]
const EXTRA_STAGES=[
 ["쇼핑몰 전면",400,120,-90,235,-95,0,30,[[140,300,55,70],[660,300,55,70]]],
 ["쇼핑몰 후면",400,135,90,-230,90,0,28,[[150,285,70,60],[650,285,70,60]]],
 ["좌측 사선 주차",255,150,-135,235,0,0,28,[[100,360,45,110],[690,145,85,85]]],
 ["우측 사선 주차",545,150,-45,235,0,0,28,[[700,360,45,110],[110,145,85,85]]],
 ["남쪽 전면 주차",400,420,90,235,0,0,26,[[160,170,80,60],[640,170,80,60]]],
 ["남쪽 후면 주차",400,420,-90,-235,85,0,26,[[160,260,65,70],[640,260,65,70]]],
 ["서쪽 골목 주차",170,280,180,245,0,0,24,[[425,170,250,30],[425,390,250,30]]],
 ["동쪽 골목 주차",630,280,0,245,0,0,24,[[375,170,250,30],[375,390,250,30]]],
 ["주차 타워 1층",400,130,-90,235,0,0,22,[[310,320,36,150],[490,320,36,150]]],
 ["주차 타워 2층",400,135,90,-230,0,0,20,[[300,330,42,135],[500,330,42,135]]],
 ["정원 옆 주차",400,425,90,230,-100,0,30,[[175,270,115,110],[625,270,115,110]]],
 ["좁은 중앙 통로",400,120,-90,245,0,0,20,[[320,300,28,220],[480,300,28,220]]],
 ["코너 진입",225,135,-90,235,-0,25,25,[[590,260,100,100],[700,400,85,65]]],
 ["반대편 코너",575,135,90,-235,0,-25,25,[[210,260,100,100],[100,400,85,65]]],
 ["대각선 후진",245,135,45,-255,0,0,24,[[100,360,60,80],[660,190,80,90]]],
 ["역대각선 후진",555,135,135,-255,0,0,24,[[700,360,60,80],[140,190,80,90]]],
 ["섬 주차장",400,125,-90,235,125,0,24,[[205,300,70,100],[595,230,85,55]]],
 ["물류센터 후면",630,280,180,-250,0,0,24,[[380,165,220,30],[380,395,220,30]]],
 ["물류센터 전면",170,280,180,250,0,0,22,[[425,170,260,36],[425,390,260,36]]],
 ["정밀 사선 주차",255,150,-135,250,0,0,18,[[110,395,55,100],[665,170,95,75]]],
 ["좁은 후진 통로",400,145,90,-225,0,0,16,[[320,330,30,170],[480,330,30,170]]],
 ["극한 코너 주차",575,140,-45,235,40,0,18,[[180,200,95,90],[120,380,80,110]]],
 ["FINAL · 마스터 주차",400,125,90,-245,95,0,14,[[205,305,80,150],[595,305,80,150],[400,470,180,28]]]
];
export const LEGACY_STAGE_COUNT=7;
const MAZE_NAMES=["미로 1 · S자 갈림길","미로 2 · 역방향 S자","미로 3 · 교차 통로","미로 4 · 지하 갈림길","미로 5 · U자 막다른 길","미로 6 · 후진 미로"];
export const MAZE_START=LEGACY_STAGE_COUNT+EXTRA_STAGES.length;
export const TIMING_START=MAZE_START+MAZE_NAMES.length;
export const HARD_TIMING_START=TIMING_START+3;
const TIMING_NAMES=["타이밍 1 · 이동 셔터","타이밍 2 · 더블 셔터","타이밍 3 · 엇갈린 게이트",
 "타이밍 4 · 2초 동시 개방","타이밍 5 · S자 셔터 미로","타이밍 6 · 역방향 S자 연쇄문",
 "타이밍 7 · 교차 통로 트윈락","타이밍 8 · 역교차 셔터","타이밍 9 · U자 5연속 셔터",
 "타이밍 10 · 후진 연쇄 셔터","타이밍 11 · 트윈락 미로","타이밍 12 · FINAL 스네이크 4코너"];
export const TRAFFIC_START=HARD_TIMING_START+TIMING_NAMES.length-3;
const TRAFFIC_NAMES=["교통 1 · 양보 교차로","교통 2 · 2초 맞물림","교통 3 · 엇갈린 차선","교통 4 · FINAL 교통 러시"];
export const MECHANISM_START=TRAFFIC_START+TRAFFIC_NAMES.length;
const MECHANISM_NAMES=["회전 벽 · 회전 차단기","엘리베이터 · 층간 운반","교통 5 · 좁은 교차로"];
export const STAGES=["전면 주차","후면 주차","평행 주차","사선 주차","좁은 골목","지하 주차장","극한 평행 주차",...EXTRA_STAGES.map(row=>row[0]),...MAZE_NAMES,...TIMING_NAMES,...TRAFFIC_NAMES,...MECHANISM_NAMES];
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const rect=(x,y,length,width,a=0)=>({x,y,length,width,a});
export function corners(r){
 const c=Math.cos(r.a),s=Math.sin(r.a);
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>({x:r.x+u*r.length/2*c-v*r.width/2*s,y:r.y+u*r.length/2*s+v*r.width/2*c}));
}
export function inside(p,r){
 const x=p.x-r.x,y=p.y-r.y,c=Math.cos(r.a),s=Math.sin(r.a);
 return Math.abs(x*c+y*s)<=r.length/2+.001&&Math.abs(-x*s+y*c)<=r.width/2+.001;
}
export function overlaps(a,b){
 const ac=corners(a),bc=corners(b);
 for(const t of [a.a,a.a+Math.PI/2,b.a,b.a+Math.PI/2]){
  const x=Math.cos(t),y=Math.sin(t),p=ac.map(q=>q.x*x+q.y*y),q=bc.map(q=>q.x*x+q.y*y);
  if(Math.max(...p)<=Math.min(...q)||Math.max(...q)<=Math.min(...p))return false;
 }
 return true;
}
export function blocked(car,stage){
 return corners(car).some(p=>p.x<8||p.x>WIDTH-8||p.y<8||p.y>HEIGHT-8)||stage.obstacles.some(o=>overlaps(car,o));
}
export function seedRandom(seed){
 let a=seed>>>0;
 return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296};
}
export function dailyKey(at=Date.now()){return new Date(at+9*3600000).toISOString().slice(0,10)}
export function dailySeed(key){return Number(key.replace(/-/g,""))>>>0}
// Build a collision-checked approach by tracing a straight exit and a turning arc
// backwards from the parking pose. The same path can be driven in reverse order.
function turningApproach(stage,vehicle,direction){
 const t=stage.target,L=vehicle.length,W=vehicle.width;
 const radius=vehicle.base/Math.tan(.55);
 for(const side of (stage.index%2?[-1,1]:[1,-1])){
  for(const straight of [L+65,L+100,L+135]){
   for(const turn of [Math.PI/2,Math.PI/3,Math.PI/4]){
    let valid=true,p;
    for(let d=0;d<=straight;d+=2){
     p=rect(t.x+direction*d*Math.cos(t.a),t.y+direction*d*Math.sin(t.a),L,W,t.a);
     if(blocked(p,stage)){valid=false;break}
    }
    if(!valid)continue;
    const x=t.x+direction*straight*Math.cos(t.a),y=t.y+direction*straight*Math.sin(t.a);
    const n=Math.ceil(radius*turn/2);
    for(let j=0;j<=n;j++){
     const u=turn*j/n,a=t.a+side*u;
     p=rect(x+direction*radius/side*(Math.sin(a)-Math.sin(t.a)),y+direction*radius/side*(Math.cos(t.a)-Math.cos(a)),L,W,a);
     if(blocked(p,stage)){valid=false;break}
    }
    if(valid)return p;
   }
  }
 }
 return null;
}
function refineApproach(stage,vehicle,direction){
 if(stage.index===0||stage.index===2||stage.index===6)return stage;
 const start=turningApproach(stage,vehicle,direction);
 return start?{...stage,start}:stage;
}
// Three maze topologies, with mirrored variants and a reverse challenge.
function mazeStage(index,vehicle,seed){
 const n=index-MAZE_START, kind=Math.floor(n/2), rng=seedRandom(seed);
 const flipX=Boolean(n%2)^Boolean(seed&&rng()<.5);
 const flipY=Boolean(seed&&rng()<.5);
 const mirror=(x,y)=>[flipX?WIDTH-x:x,flipY?HEIGHT-y:y];
 const angle=a=>Math.atan2((flipY?-1:1)*Math.sin(a),(flipX?-1:1)*Math.cos(a));
 const layouts=[
  {start:[100,430,0],goal:[700,130,0],walls:[[250,175,24,334],[550,385,24,334],[70,230,125,24],[730,330,125,24]]},
  {start:[130,75,Math.PI/2],goal:[670,485,Math.PI/2],walls:[[515,190,554,24],[285,370,554,24],[410,66,24,116],[390,494,24,116]]},
  {start:[100,430,0],goal:[100,130,Math.PI],walls:[[264,280,512,118],[780,280,24,110]]}
 ];
 const {start,goal,walls}=layouts[kind],reverse=n===5?Math.PI:0;
 const {length:L,width:W}=vehicle;
 const pose=([x,y,a],length,width)=>rect(...mirror(x,y),length,width,angle(a+reverse));
 return {index,name:STAGES[index],seed,maze:true,
  start:pose(start,L,W),target:pose(goal,L+28,W+22),
  obstacles:walls.map(([x,y,l,w])=>rect(...mirror(x,y),l,w)),
  parTime:[55,60,65,70,75,95][n]};
}
// A round owns its vehicle; retrying never rerolls the vehicle or map.
export function chooseParkingRound({mode,index,vehicleChoice,day,previous,newRound=false,seed=0},random=Math.random){
 const sameMode=previous?.mode===mode;
 const draw=()=>{
  const last=sameMode?previous.vehicleIndex:-1;
  const pool=VEHICLES.map((_,i)=>i).filter(i=>i!==last);
  return pool[Math.floor(random()*pool.length)];
 };
 let vehicleIndex,runKey;
 if(mode==="daily"){
  seed=dailySeed(day);
  const rng=seedRandom(seed);
  index=Math.floor(rng()*LEGACY_STAGE_COUNT);
  // Keep previously published daily challenges reproducible.
  const dailyCount=day<"2026-12-24"?4:day<"2026-12-30"?20:day<"2026-12-31"?22:VEHICLES.length;
  vehicleIndex=Math.floor(rng()*dailyCount);
  runKey="daily:"+day;
 }else if(mode==="random"){
  if(sameMode&&!newRound)return previous;
  seed=seed>>>0||1;
  index=Math.floor(seedRandom(seed)()*STAGES.length);
  vehicleIndex=draw();
  runKey="";
 }else{
  seed=0;
  vehicleIndex=vehicleChoice==="random"?
   (sameMode&&!newRound&&previous.index===index&&previous.vehicleChoice==="random"?previous.vehicleIndex:draw()):
   clamp(Math.trunc(Number(vehicleChoice))||0,0,VEHICLES.length-1);
  runKey="stage:"+index+":"+vehicleIndex;
 }
 return {mode,index,vehicleIndex,vehicleChoice,seed,runKey};
}
// Periodic moving walls use the same deterministic 120 Hz simulation clock
// as the car. Gate rectangles genuinely move and are collision obstacles.
function timingStage(index,vehicle,seed){
 const difficulty=index-TIMING_START;
 const specs=[
  [[400,300,158,1,2.3,1,5,0]],
  [[400,350,166,1,2.4,.85,4.8,0],[400,200,166,-1,2.6,.85,4.8,3.1]],
  [[350,350,200,-1,2.1,.9,4.5,1.9],[450,200,200,1,2.4,.9,4.5,4.8]]
 ][difficulty];
 const obstacles=[],movingWalls=[];
 specs.forEach(([x,y,gap,direction,closedFor,moveFor,openFor,phase],i)=>{
  const left=x-gap/2,right=x+gap/2;
  obstacles.push(rect((8+left)/2,y,left-8,18,0),rect((right+WIDTH-8)/2,y,WIDTH-8-right,18,0));
  movingWalls.push({label:String(i+1),closed:rect(x,y,gap,18,0),travel:direction*(gap+12),closedFor,moveFor,openFor,phase});
 });
 return {index,name:STAGES[index],seed,maze:true,timing:true,obstacles,movingWalls,
  start:rect(400,480,vehicle.length,vehicle.width,-Math.PI/2),
  target:rect(400,80,vehicle.length+32,vehicle.width+24,-Math.PI/2),
  parTime:[27,42,48][difficulty]};
}
// Each barrier spans a real corridor; shutter pairs occupy the entire
// opening independently and are separated by a thin, non-waitable gap.
// For a pair: 5 seconds open per panel, phase offset 3 => exactly 2s
// when both are fully retracted, per 12-second cycle.
function hardTimingStage(index,vehicle,seed){
 const n=index-HARD_TIMING_START;
 const kind=n===0?-1:n<=2?0:n<=4?1:n<=7?2:3;
 const flip=n===2||n===4||n===6,reverse=n===6;
 const pose=(x,y,a,L,W)=>rect(flip?WIDTH-x:x,y,L,W,Math.atan2(Math.sin(a+(reverse?Math.PI:0)),(flip?-1:1)*Math.cos(a+(reverse?Math.PI:0))));
 const mirror=([x,y])=>[flip?WIDTH-x:x,y];
 const points=kind===-1?[[400,480],[400,80]]:kind===0?[[100,430],[400,430],[400,130],[700,130]]:kind===1?[[130,75],[130,280],[670,280],[670,485]]:kind===2?[[100,430],[680,430],[680,130],[100,130]]:[[100,80],[100,460],[400,460],[400,100],[700,100],[700,480]];
 const staticWalls=kind===-1?[]:kind===0?[[250,175,24,334],[550,385,24,334],[70,230,125,24],[730,330,125,24]]:kind===1?[[515,190,554,24],[285,370,554,24],[410,66,24,116],[390,494,24,116]]:kind===2?[[264,280,512,118],[780,280,24,110]]:[[250,175,24,334],[550,385,24,334]];
 const obstacles=staticWalls.map(([x,y,l,w])=>rect(...mirror([x,y]),l,w));
 const movingWalls=[];let group=0;
 // x axis denotes a horizontal barrier, y axis a vertical barrier.
 const barrier=(x,y,axis,lo,hi,gap,phase,pair=false)=>{
  // The slow cultivator is wider-open geometrically, but has the same 2s full-open overlap.
  if(vehicle.max<=45){gap+=40;if(n===8)pair=false;}
  const center=axis==="x"?x:y,low=center-gap/2,high=center+gap/2;
  const a=axis==="x"?0:Math.PI/2;
  const make=(along,across,length,width)=>rect(...mirror(axis==="x"?[along,across]:[across,along]),length,width,a);
  const cross=axis==="x"?y:x;
  if(low>lo)obstacles.push(make((lo+low)/2,cross,low-lo,16));
  if(hi>high)obstacles.push(make((high+hi)/2,cross,hi-high,16));
  group++;
  for(let j=0;j<(pair?2:1);j++){
   const closed=make(center,cross+(pair?(j?8:-8):0),gap,16);
   const direction=(j?-1:1)*(flip&&axis==="x"?-1:1);
   movingWalls.push({label:String(movingWalls.length+1),closed,axis,group,paired:pair,panel:j,travel:direction*(gap+14),
    closedFor:4,moveFor:1.5,openFor:5,phase:(phase+(j?3:0))%12});
  }
 };
 if(kind===-1){
  barrier(400,280,"x",8,792,76,0,true);
 }else if(kind===0){
  barrier(210,430,"y",342,552,84,1,n===2);
  barrier(400,280,"x",262,538,82,4,true);
  barrier(590,130,"y",8,218,84,8,n===2);
 }else if(kind===1){
  barrier(130,136,"x",8,238,86,1,false);
  barrier(290,280,"y",202,358,76,4,true);
  barrier(510,280,"y",202,358,76,8,n===4);
  barrier(670,424,"x",562,792,86,2,false);
 }else if(kind===2){
  barrier(245,430,"y",339,552,80,1,n===7);
  barrier(465,430,"y",339,552,78,5,n===7);
  barrier(680,280,"x",520,768,86,8,n!==6);
  barrier(465,130,"y",8,221,78,3,n===7);
  barrier(245,130,"y",8,221,80,7,n===7);
 }else{
  barrier(100,250,"x",8,238,76,1,true);
  barrier(250,460,"y",342,552,78,4,true);
  barrier(400,280,"x",262,538,80,7,true);
  barrier(550,100,"y",8,218,78,10,true);
  barrier(700,320,"x",562,792,76,2,true);
 }
 const first=points[0],next=points[1],last=points.at(-1),prev=points.at(-2);
 const heading=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0]);
 return {index,name:STAGES[index],seed,maze:true,timing:true,hardTiming:true,
  route:points.map(mirror),splitLong:kind!==3,reverse,obstacles,movingWalls,
  start:pose(...first,heading(first,next),vehicle.length,vehicle.width),
  target:pose(...last,heading(prev,last),vehicle.length+32,vehicle.width+24),
  parTime:[20,60,70,80,90,100,125,145,150][n]};
}
// NPC cars travel continuously through the roadway; respawn only fully off-map.
function trafficStage(index,vehicle,seed){
 const n=index===MECHANISM_START+2?4:index-TRAFFIC_START;
 const specs=[
  [[355,1,2.5]],
  [[355,1,2.5],[325,-1,6.5]],
  [[365,1,2.5],[335,-1,6.5],[195,1,9]],
  [[365,1,2.5],[335,-1,6.5],[195,1,5],[165,-1,9]],
  [[365,1,2.75],[335,-1,6.75],[195,1,5.25],[165,-1,9.25]]
 ][n];
 const obstacles=[];
 // Waiting islands narrow the approach without obstructing the NPC roadway.
 for(const y of [452,n<2?145:276,83]){
  const narrow=n===4;
  obstacles.push(rect(narrow?177:170,y,narrow?336:300,22),rect(narrow?623:630,y,narrow?336:300,22));
 }
 const movingWalls=specs.map(([y,direction,centerTime],i)=>({
  label:String(i+1),traffic:true,direction,centerTime,period:12,speed:105,
  closed:rect(400,y,70,28,direction===1?0:Math.PI),travel:610,axis:"x"
 }));
 return {index,name:STAGES[index],seed,maze:true,timing:true,hardTiming:true,traffic:true,
  obstacles,movingWalls,route:[[400,480],[400,80]],splitLong:n>=2,
  start:rect(400,480,vehicle.length,vehicle.width,-Math.PI/2),
  target:rect(400,80,vehicle.length+32,vehicle.width+24,-Math.PI/2),parTime:[24,32,50,65,80][n]};
}
export function trafficCrossingState(stage,elapsed=0,y=stage.start.y){
 const all=stage.movingWalls||[],nearest=all.reduce((best,w)=>Math.abs(w.closed.y-y)<Math.abs(best.closed.y-y)?w:best,all[0]);
 if(!nearest)return {danger:false,remaining:0};
 const lanes=all.filter(w=>Math.abs(w.closed.y-nearest.closed.y)<=40);
 const t=Math.max(0,Number(elapsed)||0),period=nearest.period;
 const phase=(time,w)=>((time-w.centerTime+period/2)%period+period)%period-period/2;
 const occupied=time=>lanes.some(w=>Math.abs(phase(time,w))<105/w.speed);
 const danger=occupied(t),events=[];
 for(const w of lanes){
  for(const boundary of [w.centerTime-105/w.speed,w.centerTime+105/w.speed]){
   let dt=((boundary-t)%period+period)%period;if(dt<1e-7)dt=period;
   events.push(dt);
  }
 }
 const remaining=events.sort((a,b)=>a-b).find(dt=>occupied(t+dt+1e-6)!==danger)??period;
 return {danger,remaining,nearY:nearest.closed.y};
}
export function movingWallStates(stage,elapsed=0){
 return (stage.movingWalls||[]).map(w=>{
  if(w.traffic){
   const phase=((Math.max(0,Number(elapsed)||0)-w.centerTime+w.period/2)%w.period+w.period)%w.period-w.period/2;
   return {...w.closed,x:400+w.direction*w.speed*phase,traffic:true,label:w.label,status:"traffic",remaining:0};
  }
  const period=w.closedFor+2*w.moveFor+w.openFor;
  const t=((Math.max(0,Number(elapsed)||0)+w.phase)%period+period)%period;
  let progress=0,status="closed",remaining=w.closedFor-t;
  if(t>=w.closedFor&&t<w.closedFor+w.moveFor){
   progress=(t-w.closedFor)/w.moveFor;status="opening";remaining=w.closedFor+w.moveFor-t;
  }else if(t>=w.closedFor+w.moveFor&&t<w.closedFor+w.moveFor+w.openFor){
   progress=1;status="open";remaining=w.closedFor+w.moveFor+w.openFor-t;
  }else if(t>=w.closedFor+w.moveFor+w.openFor){
   progress=(period-t)/w.moveFor;status="closing";remaining=period-t;
  }
  if(w.rotating){
   const a=w.closed.a+w.rotation*progress;
   return {...w.closed,a,x:w.pivot.x+Math.cos(a)*w.closed.length/2,y:w.pivot.y+Math.sin(a)*w.closed.length/2,rotating:true,label:w.label,status,remaining,progress};
  }
  return {...w.closed,x:w.closed.x+(w.axis==="y"?0:w.travel*progress),y:w.closed.y+(w.axis==="y"?w.travel*progress:0),label:w.label,group:w.group,paired:w.paired,panel:w.panel,status,remaining,progress};
 });
}
// The swing gate rotates around its actual hinge. The lift carries a fully
// parked vehicle through an otherwise impassable floor partition.
function mechanismStage(index,vehicle,seed){
 if(index===MECHANISM_START+2)return trafficStage(index,vehicle,seed);
 const start=rect(400,480,vehicle.length,vehicle.width,-Math.PI/2);
 const target=rect(400,80,vehicle.length+32,vehicle.width+24,-Math.PI/2);
 const base={index,name:STAGES[index],seed,maze:true,timing:true,start,target,parTime:34};
 if(index===MECHANISM_START){
  const pivot={x:321,y:280},length=158;
  return {...base,hardTiming:true,rotating:true,route:[[400,480],[400,80]],splitLong:false,
   obstacles:[rect(164.5,280,313,18),rect(635.5,280,313,18)],
   movingWalls:[{label:"1",rotating:true,pivot,rotation:-Math.PI/2,closed:rect(pivot.x+length/2,pivot.y,length,16),axis:"x",travel:length,closedFor:2.5,moveFor:1.2,openFor:6.5,phase:0}]};
 }
 const cabin=(y)=>rect(400,y,vehicle.length+36,vehicle.width+32,-Math.PI/2);
 return {...base,elevator:{source:cabin(390),destination:cabin(170),duration:2.4},
  movingWalls:[],obstacles:[rect(400,280,784,24)],parTime:36};
}
export function makeStage(index,vehicle,seed=0){
 index=clamp(Math.trunc(index)||0,0,STAGES.length-1);
 if(index>=MECHANISM_START)return mechanismStage(index,vehicle,seed);
 if(index>=TRAFFIC_START)return trafficStage(index,vehicle,seed);
 if(index>=HARD_TIMING_START)return hardTimingStage(index,vehicle,seed);
 if(index>=TIMING_START)return timingStage(index,vehicle,seed);
 if(index>=MAZE_START)return mazeStage(index,vehicle,seed);
 const {length:L,width:W}=vehicle,random=seedRandom(seed),r=seed?Math.round((random()-.5)*56):0;
 if(index>=LEGACY_STAGE_COUNT){
  const [name,x,y,degrees,distance,offset,turn,gap,blocks]=EXTRA_STAGES[index-LEGACY_STAGE_COUNT];
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const cx=x+r,cy=y;
  const target=rect(cx,cy,L+gap+8,W+gap,a);
  const start=rect(cx-c*distance-s*offset,cy-s*distance+c*offset,L,W,a+turn*Math.PI/180);
  const spacing=target.width/2+W/2+14;
  const obstacles=[-1,1].map(side=>rect(cx-s*spacing*side,cy+c*spacing*side,L+4,W+3,a));
  obstacles.push(...blocks.map(b=>rect(...b)));
  return refineApproach({index,name,target,start,obstacles,seed,parTime:35+Math.floor((index-LEGACY_STAGE_COUNT)/4)*7},vehicle,distance<0?1:-1);
 }
 let target,start,obstacles=[],parallel=index===2||index===6;
 const parked=(x,y,a)=>rect(x,y,L+4,W+3,a);
 if(parallel){
  const gap=index===6?22:48,cy=118+r/2,cx=410+r;
  target=rect(cx,cy,L+gap,W+18,0);
  for(const side of [-1,1])obstacles.push(parked(cx+side*(target.length/2+L/2+7),cy,0));
  obstacles.push(rect(400,cy-W/2-32,780,20));
  start=rect(cx-150,cy+130,L,W,0);
  if(index===6){obstacles.push(rect(400,cy+225,390,24));obstacles.push(rect(690,cy+135,62,72));}
 }else{
  const a=index===3?-Math.PI/3:index===1?Math.PI/2:-Math.PI/2;
  const tight=index===4||index===5, cx=400+r,cy=122+r/3;
  target=rect(cx,cy,L+(tight?21:33),W+(tight?17:25),a);
  const spacing=target.width/2+W/2+12;
  for(const side of [-1,1]){
   obstacles.push(parked(cx-Math.sin(a)*spacing*side,cy+Math.cos(a)*spacing*side,a));
  }
  start=rect(cx,360,L,W,index===1?Math.PI/2:a);
  if(index===4){obstacles.push(rect(cx-135,310,210,32,Math.PI/2));obstacles.push(rect(cx+135,310,210,32,Math.PI/2));}
  if(index===5){obstacles.push(rect(cx-185,295,70,65),rect(cx+185,295,70,65),rect(145,100,72,72),rect(655,100,72,72));}
 }
 return refineApproach({index,name:STAGES[index],target,start,obstacles,seed,parTime:[25,30,45,35,45,45,65][index]},vehicle,index===1?1:-1);
}
export function parked(car,stage,speed){
 return Math.abs(speed)<4&&Math.abs(angleDiff(car.a,stage.target.a))<Math.PI/12&&corners(car).every(p=>inside(p,stage.target));
}
export function initialState(stage){
 const start={...stage.start,speed:0,steer:0,hits:0,contact:false,elapsed:0,hold:0,clear:false,started:false,bounces:0,wallShieldUsed:false};
 if(stage.customSwaps?.length)Object.assign(start,{vehicleIndex:stage.startVehicleIndex,usedSwaps:[]});
 if(stage.customMode==="chase")Object.assign(start,{chaser:{...stage.start},chaseTrail:[{...stage.start}],chasePlanAt:0,chaseGoal:null,chaseSpeed:0});
 return start;
}
// Distinguish parked-car obstacles from solid arcade walls. The first two
// non-maze obstacles are parked cars; maze obstacles are all walls.
function wallNormal(next,stage){
 const points=corners(next);
 if(points.some(p=>p.x<8||p.x>WIDTH-8))return 0;
 if(points.some(p=>p.y<8||p.y>HEIGHT-8))return Math.PI/2;
 const wall=stage.obstacles.find((o,i)=>(stage.maze||i>=2)&&overlaps(next,o));
 if(!wall)return null;
 const c=Math.cos(wall.a),s=Math.sin(wall.a);
 const local=points.map(p=>[Math.abs((p.x-wall.x)*c+(p.y-wall.y)*s),Math.abs(-(p.x-wall.x)*s+(p.y-wall.y)*c)]);
 const dx=wall.length/2-Math.min(...local.map(p=>p[0]));
 const dy=wall.width/2-Math.min(...local.map(p=>p[1]));
 return wall.a+(dx<dy?0:Math.PI/2);
}
// Custom editor hazards, in game-world coordinates only. Clock starts at entry.
export function customHazardStates(stage,elapsed=0,state){
 const result=[];
 for(const h of stage.customFeatures||[]){
  const phase=((elapsed%8)+8)%8;
  if(h.kind==="gate"){if(phase>=2&&phase<5)continue;result.push({...h});}
  if(h.kind==="slider"){const offset=Math.sin(elapsed*Math.PI/4)*h.travel;result.push({...h,x:h.x-Math.sin(h.a)*offset,y:h.y+Math.cos(h.a)*offset});}
  if(h.kind==="rotor")result.push({...h,a:h.a+Math.sin(elapsed*Math.PI/4)*Math.PI/2});
 }
 const waveDelay=stage.waveDelay??WAVE_DELAY_DEFAULT;
 if(stage.customMode==="wave"&&elapsed>waveDelay){
  const dir=stage.waveDirection,span=dir==="left"||dir==="right"?WIDTH:HEIGHT,depth=Math.min(span,(elapsed-waveDelay)*(stage.waveSpeed??WAVE_SPEED_DEFAULT));
  const vertical=dir==="left"||dir==="right";
  result.push({...rect(vertical?(dir==="left"?depth/2:WIDTH-depth/2):WIDTH/2,vertical?HEIGHT/2:(dir==="top"?depth/2:HEIGHT-depth/2),vertical?depth:WIDTH,vertical?HEIGHT:depth),kind:"wave"});
 }
 if(stage.customMode==="chase"&&state?.chaser&&elapsed>=(stage.chaseHeadStart??CHASE_HEAD_START))result.push({...state.chaser,kind:"chaser"});
 return result;
}
// Validate legacy embedded solution paths with the original normal physics.
// Pursuit now tracks the actual player, never the pre-recorded solution.
export function traceCustomChaser(stage,vehicle,path){
 if(!Array.isArray(path)||!path.length||path.length>80)return null;
 const base={...stage,customMode:"normal",chaserTrace:undefined};
 let state=initialState(base),tick=0;
 const poses=[rect(state.x,state.y,state.length,state.width,state.a)];
 const feed=input=>{state=step(state,base,vehicle,input,1/120);if(++tick%4===0)poses.push(rect(state.x,state.y,state.length,state.width,state.a));return !state.hits&&!state.bounces&&!state.wallShieldUsed;};
 for(const segment of path){
  if(!Array.isArray(segment)||segment.length!==4)return null;
  const [gear,steer,g,b]=segment;
  if(![-1,1].includes(gear)||![-1,0,1].includes(steer)||!Number.isInteger(g)||g<1||g>255||!Number.isInteger(b)||b<0||b>255)return null;
  for(const [count,input] of [[60,{gear,steer}],[g,{gear,steer,gas:true}],[b,{gear,steer,brake:vehicle.trait!=="brake-lock"}]]){
   for(let i=0;i<count;i++){if(!feed(input))return null;if(state.clear){poses.push(rect(state.x,state.y,state.length,state.width,state.a));return poses}}
  }
 }
 for(let i=0;i<120;i++){if(!feed({gear:1,steer:0}))return null;if(state.clear){poses.push(rect(state.x,state.y,state.length,state.width,state.a));return poses}}
 return null;
}
// Arcade pursuit: follow the moving player's actual trail, taking safe direct
// shortcuts when possible. The search and player use identical fixed-tick state.
export const CHASE_SPEED_RATIO=1, CHASE_HEAD_START=6;
const pursuitDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pursuePose=(from,to,t)=>rect(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t,from.length,from.width,angleDiff(from.a+angleDiff(to.a,from.a)*t,0));
function clearPursuitLine(from,to,stage){
 const count=Math.max(1,Math.ceil(pursuitDistance(from,to)/2),Math.ceil(Math.abs(angleDiff(to.a,from.a))/.045));
 for(let i=1;i<=count;i++){const pose=pursuePose(from,to,i/count);if(blocked({...pose,length:pose.length+.5,width:pose.width+.5},stage))return false;}
 return true;
}
function advancePursuit(s,stage,vehicle,next,dt,moving){
 const player=rect(next.x,next.y,next.length,next.width,next.a),past=s.chaseTrail||[stage.start];
 const last=past.at(-1);
 if(pursuitDistance(last,player)>=6||Math.abs(angleDiff(player.a,last.a))>=.18){
  // Immutable tick state: solver candidates must not share mutable history.
  s.chaseTrail=past.length<4096?[...past,player]:[...past.slice(0,-1),player];
 }else s.chaseTrail=past;
 if(s.elapsed<(stage.chaseHeadStart??CHASE_HEAD_START))return;
 const obstacleStage={...stage,obstacles:[...stage.obstacles,...moving]};
 let car=s.chaser||stage.start,goal=s.chaseGoal;
 if(!goal&&s.elapsed>=s.chasePlanAt){
  s.chasePlanAt=s.elapsed+.15;
  // Player is the target; trail is a navigable fallback for corners/obstacles.
  const trail=s.chaseTrail;
  if(pursuitDistance(car,player)<180&&clearPursuitLine(car,player,obstacleStage))goal={pose:player,index:trail.length-1,direct:true};
  else {
   goal=null;
   const offset=Math.min(trail.length-1,12);
   for(let i=offset;i>=0;i--){
    const p=trail[i];
    if(pursuitDistance(car,p)<.2&&Math.abs(angleDiff(p.a,car.a))<.03)continue;
    if(clearPursuitLine(car,p,obstacleStage)){goal={pose:p,index:i,direct:false};break}
   }
   // Do not push blindly into a wall. Wait for moving barriers to open,
   // then re-evaluate the player's actually travelled route.
  }
 }
 if(!goal){s.chaseSpeed=0;return}
 const target=goal.pose,dist=pursuitDistance(car,target),max=vehicle.max*CHASE_SPEED_RATIO;
 // Accelerate and slow for the next tight turn; never exceed player top speed.
 const turn=Math.abs(angleDiff(target.a,car.a)),desired=turn>1?max*.45:turn>.45?max*.7:max;
 s.chaseSpeed=Math.min(desired,(s.chaseSpeed||0)+105*dt);
 const fraction=Math.min(1,dist>0?s.chaseSpeed*dt/dist:1,turn>0?2.6*dt/turn:1);
 const candidate=pursuePose(car,target,fraction);
 if(!blocked(candidate,obstacleStage)){
  car=candidate;
  if(fraction>=1-1e-9){
   if(goal.index>=0)s.chaseTrail=s.chaseTrail.slice(Math.min(goal.index+1,s.chaseTrail.length-1));
   goal=null;
  }
 }else{s.chaseSpeed=0;goal=null;s.chasePlanAt=s.elapsed+.15}
 s.chaser=car;s.chaseGoal=goal;
}
export function parkingVehicleForState(stage,baseVehicle,state){return stage?.customSwaps?.length?VEHICLES[state?.vehicleIndex]||baseVehicle:baseVehicle}
export function parkingTargetForVehicle(stage,vehicle){return stage.customSwaps?.length?{...stage.target,length:vehicle.length+28,width:vehicle.width+22}:stage.target}
export function hasParkingSpecial(vehicle){return vehicle?.trait==="wall-break"||vehicle?.trait==="pulse-break"}
export function visibleParkingObstacles(stage,state){const removed=state?.removedWalls||[];return stage.obstacles.filter((_,i)=>!removed.includes(i))}
export function activateParkingSpecial(state,stage,vehicle){
 vehicle=parkingVehicleForState(stage,vehicle,state);
 if(!hasParkingSpecial(vehicle)||!state||state.clear||state.hits||state.specialUsed||Number.isFinite(state.liftAt)&&!state.liftDone)return state;
 const blockedKind=(o,i)=>o.customParked||(!stage.maze&&i<2)||stage.custom&&o.customKind!=="wall"&&o.customKind!=="barrier";
 const active=stage.obstacles.map((o,i)=>({o,i})).filter(({i})=>!(state.removedWalls||[]).includes(i));
 let candidate;
 if(vehicle.trait==="wall-break"){
  // Canvas-only interaction: choose the first rectangle crossing the car's forward screen lane.
  const c=Math.cos(state.a),s=Math.sin(state.a);
  candidate=active.map(({o,i})=>{const pts=corners(o).map(p=>({forward:(p.x-state.x)*c+(p.y-state.y)*s,side:-(p.x-state.x)*s+(p.y-state.y)*c}));const low=Math.min(...pts.map(p=>p.forward)),high=Math.max(...pts.map(p=>p.forward)),left=Math.min(...pts.map(p=>p.side)),right=Math.max(...pts.map(p=>p.side));return {o,i,dist:Math.max(0,low),inLane:high>state.length/2&&left<=0&&right>=0}}).filter(x=>x.inLane).sort((a,b)=>a.dist-b.dist||a.i-b.i)[0];
 }else candidate=active.map(({o,i})=>({o,i,dist:Math.hypot(o.x-state.x,o.y-state.y)})).filter(x=>!blockedKind(x.o,x.i)&&x.dist<=120).sort((a,b)=>a.dist-b.dist||a.i-b.i)[0];
 if(!candidate||blockedKind(candidate.o,candidate.i))return state;
 return {...state,specialUsed:true,removedWalls:[...(state.removedWalls||[]),candidate.i],specialAt:state.elapsed};
}
export function step(state,stage,vehicle,input,dt){
 if(state.clear)return state;
 vehicle=parkingVehicleForState(stage,vehicle,state);
 dt=clamp(dt,0,1/30);
 const s={...state};
 if(s.removedWalls?.length)stage={...stage,obstacles:visibleParkingObstacles(stage,s)};
 // Lift passengers cannot steer, accelerate or trigger a parking clear in transit.
 if(stage.elevator&&Number.isFinite(state.liftAt)&&!state.liftDone){
  const lift=stage.elevator,ride=Math.min(lift.duration,state.liftAt+dt);
  s.liftAt=ride;s.elapsed+=dt;s.started=true;s.speed=0;s.steer=0;s.hold=0;
  const f=ride/lift.duration;
  s.x=state.liftX+(lift.destination.x-lift.source.x)*f;
  s.y=state.liftY+(lift.destination.y-lift.source.y)*f;
  if(ride>=lift.duration)s.liftDone=true;
  return s;
 }
 const steer=clamp(input.steer||0,-1,1)*.67;
 s.steer+=clamp(steer-s.steer,-dt*3,dt*3);
 const brake=vehicle.trait!=="brake-lock"&&!!input.brake;
 const dir=input.gear===-1?-1:1;
 if(!input.gas||dir!==s.wallShieldLatch)s.wallShieldLatch=null;
 const gas=!!input.gas&&!brake&&s.wallShieldLatch!==dir;
 const desired=gas?vehicle.max*dir*(dir<0?.72:1):0;
 // Keep existing low-speed parking and timed-course acceleration predictable.
 // The new arcade car reaches 300 on open lanes and slides at high speed.
 const driftCar=vehicle.trait==="drift";
 const accel=brake?310:gas?105:145;
 s.speed+=clamp(desired-s.speed,-accel*dt,accel*dt);
 if(Math.abs(s.speed)<.01)s.speed=0;
 if(stage.timing||stage.customFeatures?.length||stage.customMode==="wave"||stage.customMode==="chase"||stage.customMode==="time"||gas||Math.abs(s.speed)>0)s.started=true;
 if(s.started)s.elapsed+=dt;
 const da=s.speed/vehicle.base*Math.tan(s.steer)*dt,mid=s.a+da/2;
 let travel=mid;
 if(driftCar){
  const factor=clamp((Math.abs(s.speed)-180)/100,0,1);
  const targetSlip=-s.steer*factor*(brake?.9:.68);
  s.driftOffset=(s.driftOffset||0)+clamp(targetSlip-(s.driftOffset||0),-dt*2.8,dt*2.8);
  if(!s.speed)s.driftOffset=0;
  travel+=s.driftOffset;s.drifting=Math.abs(s.driftOffset)>.08;
 }
 const next={...s,x:s.x+Math.cos(travel)*s.speed*dt,y:s.y+Math.sin(travel)*s.speed*dt,a:angleDiff(s.a+da,0)};
 const moving=[...(stage.timing?movingWallStates(stage,s.elapsed):[]),...(stage.custom?customHazardStates(stage,s.elapsed):[])];
 if(stage.customMode==="chase"){
  advancePursuit(s,stage,vehicle,blocked(next,{...stage,obstacles:[...stage.obstacles,...moving]})?state:next,dt,moving);
  if(s.elapsed>=(stage.chaseHeadStart??CHASE_HEAD_START))moving.push({...s.chaser,kind:"chaser"});
 }
 const collisionStage=moving.length?{...stage,obstacles:[...stage.obstacles,...moving]}:stage;
 if(blocked(next,collisionStage)||moving.some(o=>o.kind==="chaser"&&overlaps(state,o))){
  const movingHit=moving.some(o=>overlaps(next,o)||(o.kind==="chaser"&&overlaps(state,o)));
  const carHit=(!stage.maze&&stage.obstacles.slice(0,2).some(o=>overlaps(next,o)))||stage.obstacles.some(o=>o.customParked&&overlaps(next,o));
  // Mobile barriers are real timing hazards, even for bouncing/shield vehicles.
  const normal=!carHit&&!movingHit?wallNormal(next,collisionStage):null;
  if(normal!==null&&vehicle.trait==="wall-bounce"){
   // Reflect the heading, not the collision footprint. If the angle would
   // overlap a wall at the previous safe position, turn around instead.
   const reflected=angleDiff(2*normal+Math.PI-next.a,0);
   const pose={...s,a:reflected};
   s.a=blocked(pose,collisionStage)?angleDiff(s.a+Math.PI,0):reflected;
   s.speed*=.65;s.steer=0;s.contact=false;s.bounces=(s.bounces||0)+1;s.specialAt=s.elapsed;
  }else if(normal!==null&&vehicle.trait==="wall-shield"&&!s.wallShieldUsed){
   s.speed=0;s.wallShieldUsed=true;s.wallShieldLatch=dir;s.contact=false;s.specialAt=s.elapsed;
  }else{
   if(!s.contact){s.hits++;s.contactX=s.x;s.contactY=s.y;}
   s.speed=0;s.contact=true;if(driftCar){s.driftOffset=0;s.drifting=false;}
  }
 }else{
  s.x=next.x;s.y=next.y;s.a=next.a;
  if(s.contact&&Math.hypot(s.x-s.contactX,s.y-s.contactY)>3)s.contact=false;
 }
 if(stage.customSwaps?.length&&!s.hits){
  s.swapBlocked=null;
  const machine=stage.customSwaps.find(p=>!(s.usedSwaps||[]).includes(p.id)&&overlaps(s,p));
  if(machine){const target=VEHICLES[machine.vehicleIndex],candidate={...s,length:target.length,width:target.width};if(!blocked(candidate,collisionStage)){
   s.length=target.length;s.width=target.width;s.vehicleIndex=machine.vehicleIndex;s.usedSwaps=[...(s.usedSwaps||[]),machine.id];s.swapAt=s.elapsed;s.speed=clamp(s.speed,-target.max*.72,target.max);s.driftOffset=0;s.drifting=false;s.hold=0;vehicle=target;
  }else s.swapBlocked=machine.id;}
 }
 if(stage.custom&&s.hits){s.hold=0;s.clear=false;return s}
 if(stage.customMode==="time"&&s.elapsed>=30){s.hits=Math.max(1,s.hits);s.speed=0;s.hold=0;return s}
 if(stage.elevator&&!s.liftDone){
  const board=!gas&&parked(s,{target:stage.elevator.source},s.speed)&&!s.hits;
  s.liftHold=board?(s.liftHold||0)+dt:0;
  if(s.liftHold>=.65){
   s.liftAt=0;s.liftX=s.x;s.liftY=s.y;s.speed=0;s.steer=0;
  }
 }
 s.hold=parked(s,stage.customSwaps?.length?{...stage,target:parkingTargetForVehicle(stage,vehicle)}:stage,s.speed)&&!gas&&(!stage.elevator||s.liftDone)?s.hold+dt:0;
 if(s.hold>=(vehicle.trait==="quick-park"?.35:.65)){s.clear=true;s.speed=0}
 return s;
}
export function score(s,stage){
 const accuracy=Math.max(0,100-Math.round(Math.hypot(s.x-stage.target.x,s.y-stage.target.y)*2+Math.abs(angleDiff(s.a,stage.target.a))*100));
 const stars=s.hits===0&&s.elapsed<=stage.parTime&&accuracy>=80?3:s.hits<=2&&accuracy>=55?2:1;
 return {accuracy,stars,time:Math.round(s.elapsed*10)/10,hits:s.hits};
}

// Keep record storage independent from the in-memory driving simulation.
export const PARKING_RECORD_KEY="fw:parking:records:v1";
export function validRecord(r){
 return r&&Number.isInteger(r.stars)&&r.stars>=1&&r.stars<=3&&Number.isFinite(r.time)&&r.time>=0;
}
export function readParkingRecords(storage){
 const raw=storage.getItem(PARKING_RECORD_KEY);
 if(raw===null)return {};
 const data=JSON.parse(raw);
 if(!data||typeof data!=="object"||Array.isArray(data))throw new Error("Invalid parking records");
 return data;
}
export function mergeParkingRecords(records,updates){
 let data=records,changed=false;
 for(const [key,result] of Object.entries(updates)){
  if(!/^(stage:\d+:\d+|drift:[0-9]|daily:\d{4}-\d{2}-\d{2})$/.test(key)||!validRecord(result))continue;
  const old=data[key];
  if(validRecord(old)&&(old.stars>result.stars||old.stars===result.stars&&old.time<=result.time))continue;
  if(!changed){data={...records};changed=true}
  data[key]=result;
 }
 if(changed)for(const key of Object.keys(data).filter(k=>/^daily:\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(0,-60))delete data[key];
 return {data,changed};
}
export async function persistParkingRecords(storage,updates,locks){
 const commit=()=>{
  // Read the latest data inside the lock. A malformed/unreadable record is not an empty one.
  const {data,changed}=mergeParkingRecords(readParkingRecords(storage),updates);
  if(changed)storage.setItem(PARKING_RECORD_KEY,JSON.stringify(data));
  return data;
 };
 return typeof locks?.request==="function"?locks.request(PARKING_RECORD_KEY,{mode:"exclusive"},commit):commit();
}

