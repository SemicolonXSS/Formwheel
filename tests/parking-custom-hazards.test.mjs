import test from "node:test";
import assert from "node:assert/strict";
import {buildParkingMap,defaultParkingMap,parkingMapLink,parseParkingMapLink,encodeParkingMap,decodeParkingMap} from "../shared/parking-editor-core.mjs";
import {initialState,step,customHazardStates,CHASE_SPEED_RATIO,CHASE_HEAD_START,blocked} from "../shared/parking-core.mjs";
import {solveParking,verifyPath,demoInputs} from "../shared/parking-solver.mjs";
const base={version:2,name:"새 도전",vehicle:0,start:[400,420,-90],target:[400,100,-90],walls:[],kinds:[],mode:"normal",direction:"bottom",route:[]};
test("v1 and v2 maps roundtrip without dropping custom hazard kinds",()=>{
 const legacy=defaultParkingMap();assert.deepEqual(parseParkingMapLink(parkingMapLink(legacy)),legacy);
 const map={...base,walls:[[100,150,30,30,0],[100,220,70,34,0],[100,290,50,12,0],[100,360,45,15,0],[680,160,40,20,0],[680,330,40,20,0]],kinds:["pillar","parked","barrier","gate","slider","rotor"],mode:"wave"};
 const token=encodeParkingMap(map);assert.match(token,/^v2\./);assert.deepEqual(decodeParkingMap(token),map);assert.deepEqual(parseParkingMapLink(parkingMapLink(map)),map);
 const {stage}=buildParkingMap(map);assert.equal(stage.obstacles.length,3);assert.equal(stage.customFeatures.length,3);assert.equal(customHazardStates(stage,0).length,3);
 assert.equal(customHazardStates(stage,3).some(x=>x.kind==="gate"),false);
 assert.notEqual(customHazardStates(stage,4).find(x=>x.kind==="rotor").a,customHazardStates(stage,2).find(x=>x.kind==="rotor").a);
 assert.notEqual(customHazardStates(stage,0).find(x=>x.kind==="slider").y,customHazardStates(stage,2).find(x=>x.kind==="slider").y);
 const bad={...map,kinds:["wall"]};assert.throws(()=>buildParkingMap(bad));
});
test("wave advances without player input and cannot be driven through; wave and timed examples have real solutions",()=>{
 for(const direction of ["left","right","top","bottom"]){
  const {stage,vehicle}=buildParkingMap({...base,mode:"wave",direction});
  const answer=solveParking(stage,vehicle);assert.ok(answer.path,direction);assert.ok(verifyPath(stage,vehicle,answer.path)?.clear,direction);
  let s=initialState(stage);for(let i=0;i<120*80&&!s.hits;i++)s=step(s,stage,vehicle,{},1/120);assert.equal(s.hits,1,direction);
 }
 const {stage,vehicle}=buildParkingMap({...base,mode:"time"});assert.ok(verifyPath(stage,vehicle,solveParking(stage,vehicle).path)?.clear);
 let s=initialState(stage);for(let i=0;i<120*31&&!s.hits;i++)s=step(s,stage,vehicle,{},1/120);assert.equal(s.hits,1);
});
test("validated AI route can be shared, slow chaser kills stationary driver, and valid run wins",()=>{
 let map={...base,mode:"chase"};let {stage,vehicle}=buildParkingMap(map);assert.deepEqual(parseParkingMapLink(parkingMapLink(map)),map);const solution=solveParking(stage,vehicle);assert.ok(solution.path);
 map={...map,route:solution.path};const copy=parseParkingMapLink(parkingMapLink(map));assert.deepEqual(copy,map);({stage,vehicle}=buildParkingMap(copy));
 assert.ok(stage.chaserTrace.length>1);assert.ok(verifyPath(stage,vehicle,solution.path)?.clear);
 let s=initialState(stage);for(let i=0;i<900&&!s.hits;i++)s=step(s,stage,vehicle,{},1/120);assert.equal(s.hits,1);
 assert.throws(()=>buildParkingMap({...map,route:[[1,0,1,0]]}));
});
test("timing gate, sliding and rotating walls are collision hazards for special vehicles too",()=>{
 for(const kind of ["gate","slider","rotor"]){
  const {stage,vehicle}=buildParkingMap({...base,vehicle:6,walls:[[400,280,90,24,0]],kinds:[kind]});
  const s={...initialState(stage),x:400,y:280,a:0};
  const hit=step(s,stage,vehicle,{},1/120);assert.equal(hit.hits,1,kind);assert.equal(hit.bounces,0,kind);assert.equal(hit.clear,false);
  if(kind==="gate"){const open=step({...s,elapsed:3},stage,vehicle,{},1/120);assert.equal(open.hits,0)}
 }
});
test("large maps have no 48-object cap, keep precision and compress gallery links when possible",()=>{
 const walls=Array.from({length:160},(_,i)=>[100+(i%8)*12.01,110+Math.floor(i/8)*12,10,10,0]);
 const large={...base,walls,kinds:walls.map((_,i)=>i%2?"pillar":"wall")};
 const code=encodeParkingMap(large);assert.match(code,/^v3\./);
 const link=parkingMapLink(large);assert.ok(link.length<=2048);assert.deepEqual(parseParkingMapLink(link),large);
 const legacy={version:1,name:"large legacy",vehicle:0,start:base.start,target:base.target,walls};
 assert.match(encodeParkingMap(legacy),/^v3\./);assert.deepEqual(parseParkingMapLink(parkingMapLink(legacy)),legacy);
 const {stage,vehicle}=buildParkingMap(large);
 const simple=buildParkingMap({...base,walls:[],kinds:[]});
 const solution=solveParking(simple.stage,simple.vehicle);
 assert.ok(verifyPath(stage,vehicle,solution.path)?.clear);
});
test("very large map uses JSON file not oversized public link; oversized input still rejected",async()=>{
 const {importParkingMap,exportParkingMap,sanitizeParkingMap}=await import("../shared/parking-editor-core.mjs");
 const walls=Array.from({length:1000},(_,i)=>[100+i%20,150+Math.floor(i/20),10,10,0]);
 const huge={version:1,name:"1000 walls",vehicle:0,start:base.start,target:base.target,walls};
 const raw=exportParkingMap(huge);assert.ok(raw.length<=24000);assert.deepEqual(importParkingMap(raw),huge);assert.equal(buildParkingMap(huge).stage.obstacles.length,1000);
 assert.throws(()=>parkingMapLink(huge),/JSON 파일/);
 assert.throws(()=>sanitizeParkingMap({...huge,walls:Array(3000).fill(walls[0])}),/너무 커/);
});

test("active chaser tracks the driver, not the old parking route, and never exceeds player max speed",()=>{
 const {stage,vehicle}=buildParkingMap({...base,mode:"chase"});
 let s=initialState(stage);
 // Driver travels part-way, then stops far from the original starting pose.
 for(let i=0;i<170;i++)s=step(s,stage,vehicle,{gear:1,gas:true},1/120);
 for(let i=0;i<80;i++)s=step(s,stage,vehicle,{gear:1,brake:true},1/120);
 const point={x:s.x,y:s.y};
 assert.ok(point.y<base.start[1]-50);
 let advanced=false;
 for(let i=0;i<120*30&&!s.hits;i++){
  const prev=s.chaser;
  s=step(s,stage,vehicle,{},1/120);
  const moved=Math.hypot(s.chaser.x-prev.x,s.chaser.y-prev.y);
  assert.ok(moved<=vehicle.max*CHASE_SPEED_RATIO/120+1e-7);
  if(s.elapsed<CHASE_HEAD_START)assert.equal(moved,0);
  if(moved>.001)advanced=true;
  assert.ok(!blocked(s.chaser,stage));
 }
 assert.ok(advanced);assert.equal(s.hits,1);assert.equal(s.clear,false);
 assert.ok(Math.hypot(s.chaser.x-point.x,s.chaser.y-point.y)<vehicle.length+1);
});
test("NOT YET II existing public map retains an actual zero-hit solution under active pursuit",()=>{
 const map=decodeParkingMap("v2.ACIEFQEAKU5PVCBZRVQgSUkgwrcg64-M7JWE7IScIOq4sOuLpOugpCEBFVgAs7AARlABCaAAJxAAAAAAALmMAG1gAPeoAAZAAAAAAAA9uAB7DAAbWAAEsAAjKAEA1tgAhNAAE4gAE4gAAAACALuAAFP8ABtYAAu4AAAAAgBSCAB9AAAbWAANSAAAAAIAjKAAiLgAG1gADUgAAAACAKvgAJxAABtYAA1IAAAAAgCgKADHOAAbWAANSAAAAAIAOpgAv2gAG1gADUgAAAACAC7gAKf4ABtYAA1IAAAAAgATiACMoAAbWAANSAAAAAIAF3AAVfAAG1gADUgAAAACAEZQADqYABtYAA1IAAAAAgCMoAAfQAAbWAANSAAAAAIBHSgAPoAAG1gADUgAAAACAPYYAF3AABtYAA1IAAAAAgDLIAAfQAAbWAANSAAAAAIAhNAAWdgAG1gADUgAAAAGAHFIAD6AACMoAAlgAAAABgBtYACn-AAjKAAJYAAAAAYA5ngAs7AAIygACWAAAAABAmQiAQBkIgEBjCwBAUQYAQJkIgEAZCIBAkQYAQFEGAEARBgBAYwsAQBkIgAAGAkBAmQiAQFkIgEARBgBAowsAQBEGAECRBgBAWQiAQJkIgACKA4BAGQiAAIoDgEBjCwBAmQiAQBkIgAAKA4BAmQiAQGMLAEBRBgBAEQYAQJEGAEARBgBAkQYAQGMLAECRBgBAUQYAQBEGAEBGAkBAhgJAQAoDg");
 const {stage,vehicle}=buildParkingMap(map);
 const clear=verifyPath(stage,vehicle,map.route);
 assert.ok(clear?.clear);assert.equal(clear.hits,0);assert.ok(clear.elapsed>50);assert.ok(Math.hypot(clear.chaser.x-map.start[0],clear.chaser.y-map.start[1])>300,"chaser pursues through the maze");
});

test("player handling and top speed match normal mode before the chaser arrives",()=>{
 for(const id of [0,4,6,18]){
  const normal=buildParkingMap({...base,vehicle:id}),chase=buildParkingMap({...base,vehicle:id,mode:"chase"});
  let a=initialState(normal.stage),b=initialState(chase.stage);
  for(let i=0;i<190;i++){
   const input={gear:1,gas:true,steer:0};
   a=step(a,normal.stage,normal.vehicle,input,1/120);b=step(b,chase.stage,chase.vehicle,input,1/120);
   for(const key of ["x","y","a","speed","steer","hits"])assert.equal(a[key],b[key],key);
  }
  assert.equal(b.speed,chase.vehicle.max);
 }
});

test("wave tuning preserves old links and applies adjustable delay and speed to all directions",()=>{
 const defaults={...base,mode:"wave"};
 const old=encodeParkingMap(defaults);
 assert.match(old,/^v2\./);
 assert.equal(encodeParkingMap({...defaults,waveDelay:5,waveSpeed:12}),old);
 for(const direction of ["left","right","top","bottom"]){
  const map={...defaults,direction,waveDelay:7,waveSpeed:30};
  const token=encodeParkingMap(map);assert.match(token,/^v3\./);
  assert.deepEqual(parseParkingMapLink(parkingMapLink(map)),map);
  const {stage,vehicle}=buildParkingMap(map);
  assert.equal(customHazardStates(stage,7).length,0);
  const wave=customHazardStates(stage,9)[0];
  assert.equal(direction==="left"||direction==="right"?wave.length:wave.width,60);
  let state=initialState(stage);
  for(let i=0;i<120*7;i++)state=step(state,stage,vehicle,{},1/120);
  assert.equal(state.hits,0);
  for(let i=0;i<120*40&&!state.hits;i++)state=step(state,stage,vehicle,{},1/120);
  assert.equal(state.hits,1);
 }
 for(const patch of [{waveDelay:-1},{waveDelay:121},{waveSpeed:0},{waveSpeed:241},{waveSpeed:1.5},{waveDelay:"5"}])assert.throws(()=>buildParkingMap({...defaults,...patch}));
 assert.throws(()=>buildParkingMap({...base,waveDelay:10}));
 const one={...defaults,waveDelay:0};assert.deepEqual(decodeParkingMap(encodeParkingMap(one)),one);
 const two={...defaults,waveSpeed:60};assert.deepEqual(decodeParkingMap(encodeParkingMap(two)),two);
});
