import test from "node:test";
import assert from "node:assert/strict";
import {buildParkingMap,defaultParkingMap,parkingMapLink,parseParkingMapLink,encodeParkingMap,decodeParkingMap} from "../shared/parking-editor-core.mjs";
import {initialState,step,customHazardStates} from "../shared/parking-core.mjs";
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
 let map={...base,mode:"chase"};let {stage,vehicle}=buildParkingMap(map);assert.throws(()=>parkingMapLink(map));const solution=solveParking(stage,vehicle);assert.ok(solution.path);
 map={...map,route:solution.path};const copy=parseParkingMapLink(parkingMapLink(map));assert.deepEqual(copy,map);({stage,vehicle}=buildParkingMap(copy));
 assert.ok(stage.chaserTrace.length>1);assert.ok(verifyPath(stage,vehicle,solution.path)?.clear);
 let s=initialState(stage);for(let i=0;i<500&&!s.hits;i++)s=step(s,stage,vehicle,{},1/120);assert.equal(s.hits,1);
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
