import test from 'node:test';
import assert from 'node:assert/strict';
import {VEHICLES,STAGES,TIMING_START,makeStage,initialState,step,movingWallStates,blocked,rect} from '../shared/parking-core.mjs';
import {solveParking,verifyPath} from '../shared/parking-solver.mjs';
const dt=1/120;
test('timing stages append without changing legacy course IDs and genuinely move on the physics clock',()=>{
 assert.equal(TIMING_START,36);assert.equal(STAGES.length,39);
 const v=VEHICLES[2],st=makeStage(TIMING_START,v);
 let s=initialState(st);
 const start=movingWallStates(st,0)[0];
 assert.equal(start.status,'closed');
 for(let i=0;i<336;i++)s=step(s,st,v,{gas:false,steer:0},dt);
 assert.ok(s.elapsed>2.7);assert.equal(s.speed,0);assert.equal(s.hits,0);
 const moving=movingWallStates(st,s.elapsed)[0];assert.equal(moving.status,'opening');assert.notEqual(moving.x,start.x);
 const open=movingWallStates(st,4)[0];assert.equal(open.status,'open');assert.equal(open.progress,1);
 assert.equal(movingWallStates(st,0)[0].x,start.x);
});
test('the closed shutter blocks every vehicle; stationary vehicle hit by the closing shutter collides',()=>{
 const stage=makeStage(TIMING_START,VEHICLES[2]),closed=movingWallStates(stage,0)[0];
 for(const vehicle of VEHICLES){
  const st=makeStage(TIMING_START,vehicle),vehicleState=initialState(st);
  Object.assign(vehicleState,{x:400,y:300,a:-Math.PI/2,speed:0,elapsed:0,started:true});
  const result=step(vehicleState,st,vehicle,{gas:false},dt);assert.equal(result.hits,1,vehicle.name);assert.equal(result.bounces,0);assert.equal(result.wallShieldUsed,false);
 }
 let s=initialState(stage);
 Object.assign(s,{x:400,y:300,a:-Math.PI/2,speed:0,elapsed:7.2,started:true});
 assert.equal(blocked(s,{obstacles:[...stage.obstacles,...movingWallStates(stage,s.elapsed)]}),false);
 for(let i=0;i<280&&!s.hits;i++)s=step(s,stage,VEHICLES[2],{gas:false},dt);
 assert.equal(s.hits,1);assert.equal(s.speed,0);assert.equal(s.clear,false);
});
test('all three timing layouts have a verified real-physics AI path for every one of the 20 vehicles',()=>{
 for(let index=TIMING_START;index<STAGES.length;index++){
  let waitingSolutions=0;
  for(const vehicle of VEHICLES){
  const stage=makeStage(index,vehicle,20261227),solution=solveParking(stage,vehicle);
  assert.ok(solution.path,stage.name+' '+vehicle.name);
  assert.ok(verifyPath(stage,vehicle,solution.path)?.clear);
  if(solution.path.some(p=>p[2]===0&&p[3]>0))waitingSolutions++;
  }
  assert.ok(waitingSolutions>0,'timing gate must require deliberate waits for at least some vehicles');
 }
});
