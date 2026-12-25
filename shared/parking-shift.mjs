// Multi-car puzzles use the same arcade physics as the original game.
import {VEHICLES,rect,initialState,step,parked} from "./parking-core.mjs";
export const SHIFT_RECORD_KEY="fw:parking:shift:v1";
// The lead vehicle must leave the narrow lane before the following car can advance.
const layouts=[
 {name:"1 · SUV와 픽시",cars:[[2,370,280,0,650,280],[18,140,280,0,400,280]]},
 {name:"2 · 후진 대열",cars:[[1,430,280,0,170,280],[0,650,280,0,410,280]]},
 {name:"3 · 물류센터",cars:[[14,495,280,0,710,280],[2,270,280,0,475,280],[18,90,280,0,270,280]]}
];
export const SHIFT_STAGES=layouts.map(x=>x.name);
export function createShift(index=0){
 index=Math.max(0,Math.min(layouts.length-1,Math.trunc(index)||0));
 const layout=layouts[index];
 return {index,name:layout.name,active:0,elapsed:0,switches:0,clear:false,hit:false,
 walls:[rect(400,225,780,22),rect(400,335,780,22)],
 cars:layout.cars.map(([v,x,y,a,tx,ty])=>{
  const vehicle=VEHICLES[v],start=rect(x,y,vehicle.length,vehicle.width,a),target=rect(tx,ty,vehicle.length+24,vehicle.width+16,a);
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
