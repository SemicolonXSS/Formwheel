// Multi-car puzzles use the same arcade physics as the original game.
import {VEHICLES,rect,initialState,step,parked} from "./parking-core.mjs";
export const SHIFT_RECORD_KEY="fw:parking:shift:v1";
// The lead vehicle must leave the narrow lane before the following car can advance.
const laneWalls=[[400,225,780,22],[400,335,780,22]];
const verticalWalls=[[345,280,22,520],[455,280,22,520]];
const lanes=(name,cars,walls=laneWalls)=>({name,cars,walls});
// IDs are append-only: SHIFT v1 records use the puzzle index.
const layouts=[
 lanes("SUV와 픽시",[[2,370,280,0,650,280],[18,140,280,0,400,280]]),
 lanes("후진 대열",[[1,430,280,0,170,280],[0,650,280,0,410,280]]),
 lanes("물류센터",[[14,495,280,0,710,280],[2,270,280,0,475,280],[18,90,280,0,270,280]]),
 lanes("경차 행렬",[[0,430,280,0,720,280],[4,300,280,0,570,280],[5,165,280,0,425,280]]),
 lanes("긴 차 먼저",[[3,455,280,0,700,280],[11,275,280,0,495,280],[19,110,280,0,300,280]]),
 lanes("반대 방향 대열",[[8,370,280,Math.PI,110,280],[7,550,280,Math.PI,310,280],[0,700,280,Math.PI,505,280]]),
 lanes("역주행 주차",[[12,360,280,Math.PI,680,280],[4,145,280,Math.PI,430,280]]),
 lanes("네 대의 배송",[[14,480,280,0,720,280],[13,340,280,0,575,280],[0,205,280,0,430,280],[18,80,280,0,300,280]]),
 lanes("다섯 대의 행렬",[[4,425,280,0,735,280],[5,335,280,0,645,280],[18,245,280,0,555,280],[19,155,280,0,465,280],[0,65,280,0,375,280]]),
 lanes("북쪽 골목",[[0,400,220,-Math.PI/2,400,75],[4,400,335,-Math.PI/2,400,185],[18,400,460,-Math.PI/2,400,310]],verticalWalls),
 lanes("남쪽 골목",[[1,400,255,Math.PI/2,400,475],[5,400,125,Math.PI/2,400,340]],verticalWalls),
 lanes("세로 후진",[[7,400,330,Math.PI/2,400,95],[4,400,460,Math.PI/2,400,240]],verticalWalls),
 lanes("정밀 세로 대열",[[4,400,245,Math.PI/2,400,495],[18,400,175,Math.PI/2,400,410],[5,400,105,Math.PI/2,400,325],[19,400,40,Math.PI/2,400,235]],verticalWalls),
 lanes("서쪽 물류",[[16,340,280,Math.PI,130,280],[8,515,280,Math.PI,330,280],[5,680,280,Math.PI,530,280]]),
 lanes("세 갈래 교차",[[1,400,280,0,680,280],[0,400,465,-Math.PI/2,400,100],[18,140,280,0,490,280]],[[280,175,180,30],[520,385,180,30]]),
 lanes("거꾸로 교차",[[2,400,280,Math.PI,120,280],[5,400,95,Math.PI/2,400,455],[7,690,280,Math.PI,300,280]],[[520,175,180,30],[280,385,180,30]]),
 lanes("십자 교차",[[11,400,280,0,680,280],[0,400,450,-Math.PI/2,400,90],[4,120,280,0,500,280],[19,400,520,-Math.PI/2,400,210]],[[155,160,120,50],[645,405,120,50]]),
 lanes("분리 주차장",[[8,420,160,0,690,160],[0,160,160,0,450,160],[12,390,400,Math.PI,120,400],[18,680,400,Math.PI,360,400]],[[400,280,480,60]]),
 lanes("양방향 배송",[[14,410,175,0,680,175],[5,155,175,0,400,175],[13,390,385,0,115,385],[4,650,385,0,385,385]],[[400,280,560,42]]),
 lanes("네 대의 십자",[[0,400,280,0,650,280],[18,400,460,-Math.PI/2,400,95],[5,140,280,0,500,280],[4,400,530,-Math.PI/2,400,195]],[[160,160,100,46],[640,400,110,46]]),
 // A lead car turns into a side bay; the following cars cannot proceed first.
 // Target angles are authored from tested arcade manoeuvres, not a teleport.
  lanes("세단 코너",[[1,400,280,0,491.5007,172.1256,-1.7389],[0,285,280,0,705,280],[18,185,280,0,595,280]],[[100,225,175,20],[700,335,175,20],[125,115,100,32],[675,445,100,32]]),
 lanes("해치백 코너",[[7,400,280,0,489.1999,394.4576,1.8211],[4,285,280,0,705,280],[19,185,280,0,595,280]],[[100,335,175,20],[700,225,175,20],[125,445,100,32],[675,115,100,32]]),
 lanes("SUV 사선 주차",[[2,400,280,3.1416,295.3167,189.2725,-1.7097],[5,515,280,3.1416,95,280],[0,615,280,3.1416,205,280]],[[700,225,175,20],[100,335,175,20],[675,115,100,32],[125,445,100,32]]),
 lanes("경차 측면 주차",[[0,400,280,-3.1416,324.3368,375.256,1.3375],[18,515,280,-3.1416,95,280],[4,615,280,-3.1416,205,280]],[[700,335,175,20],[100,225,175,20],[675,445,100,32],[125,115,100,32]]),
 lanes("픽업 베이",[[12,400,280,0,526.8439,202.8932,-1.0943],[19,285,280,0,705,280],[5,185,280,0,595,280]],[[100,225,175,20],[700,335,175,20],[125,115,100,32],[675,445,100,32]]),
 lanes("배송차 베이",[[14,400,280,0,525.5643,356.0708,1.0917],[4,285,280,0,705,280],[18,185,280,0,595,280]],[[100,335,175,20],[700,225,175,20],[125,445,100,32],[675,115,100,32]]),
 lanes("픽시 급커브",[[18,400,280,3.1416,335.0469,212.3728,-1.5263],[7,515,280,3.1416,95,280],[4,615,280,3.1416,205,280]],[[700,225,175,20],[100,335,175,20],[675,115,100,32],[125,445,100,32]]),
 lanes("자전거 회전",[[19,400,280,-3.1416,330.8382,348.8917,1.5691],[0,515,280,-3.1416,95,280],[5,615,280,-3.1416,205,280]],[[700,335,175,20],[100,225,175,20],[675,445,100,32],[125,115,100,32]]),
 lanes("후진 코너",[[1,400,280,0,307.7642,382.6363,-1.6816],[4,515,280,3.1416,95,280],[18,615,280,3.1416,205,280]],[[100,225,175,20],[700,335,175,20],[125,115,100,32],[675,445,100,32]]),
 lanes("최종 4대 코너",[[7,400,280,0,489.1999,394.4576,1.8211],[4,285,280,0,705,280],[18,185,280,0,595,280],[5,85,280,0,485,280]],[[100,335,175,20],[700,225,175,20],[125,445,100,32],[675,115,100,32]])
];
export const SHIFT_STAGES=layouts.map((x,i)=>`${i+1} · ${x.name}`);
export function createShift(index=0){
 index=Math.max(0,Math.min(layouts.length-1,Math.trunc(index)||0));
 const layout=layouts[index];
 return {index,name:SHIFT_STAGES[index],active:0,elapsed:0,switches:0,clear:false,hit:false,
 walls:layout.walls.map(w=>rect(...w)),
 cars:layout.cars.map(([v,x,y,a,tx,ty,ta=a])=>{
  const vehicle=VEHICLES[v],start=rect(x,y,vehicle.length,vehicle.width,a),target=rect(tx,ty,vehicle.length+24,vehicle.width+16,ta);
  return {vehicle,target,state:initialState({start}),gear:1};
 })};
}
export const currentCar=s=>s.cars[s.active];
export function activeStage(s){
 const c=currentCar(s);
 return {name:s.name,index:-1,target:c.target,start:c.state,obstacles:[...s.cars.filter((_,i)=>i!==s.active).map(c=>c.state),...s.walls],maze:true};
}
export function parkedCount(s){return s.cars.filter(c=>parked(c.state,{target:c.target},c.state.speed)).length}
export function switchShift(s,index){
 if(s.clear||s.hit||!Number.isInteger(index)||index<0||index>=s.cars.length||index===s.active||Math.abs(currentCar(s).state.speed)>.01)return false;
 currentCar(s).state.steer=0;currentCar(s).state.hold=0;
 s.active=index;s.switches++;return true;
}
export function tickShift(s,input,dt){
 if(s.clear||s.hit)return;
 const c=currentCar(s);
 // No wall-bounce or shield may apply to another vehicle. Selected layouts use
 // ordinary vehicles and the fixie's original brake-lock characteristic.
 const before={...c.state,clear:false};
 c.state=step(before,activeStage(s),c.vehicle,input,dt);
 if(input.gas||Math.abs(c.state.speed)>.01)s.started=true;
 if(s.started)s.elapsed+=dt;
 s.hit=c.state.hits>0;
 s.clear=!s.hit&&c.state.clear&&parkedCount(s)===s.cars.length;
}
export function saveShiftRecord(storage,s){
 if(!s.clear)return false;
 const key=SHIFT_RECORD_KEY;
 const raw=storage.getItem(key),data=raw===null?{}:JSON.parse(raw);
 if(!data||typeof data!=="object"||Array.isArray(data))throw Error("Invalid shift records");
 const record={time:Math.round(s.elapsed*10)/10,switches:s.switches};
 const old=data[s.index];
 if(old&&Number.isFinite(old.time)&&old.time<=record.time)return true;
 storage.setItem(key,JSON.stringify({...data,[s.index]:record}));return true;
}
