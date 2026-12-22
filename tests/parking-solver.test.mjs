import test from "node:test";
import assert from "node:assert/strict";
import {makeStage,VEHICLES,score} from "../shared/parking-core.mjs";
import {solveParking,verifyPath,demoInputs} from "../shared/parking-solver.mjs";
import {readFileSync} from "node:fs";
test("SUV extreme parallel parking: real 120 Hz keyboard inputs, zero hits and three stars",()=>{
 const v=VEHICLES[2],stage=makeStage(6,v),r=solveParking(stage,v);
 assert.ok(r.path);
 const s=verifyPath(stage,v,r.path);
 assert.equal(s.clear,true);assert.equal(s.hits,0);
 assert.equal(score(s,stage).stars,3);
 for(const input of demoInputs(r.path))assert.ok([-1,0,1].includes(input.steer));
});
test("search generates and verifies an answer for another stage and vehicle",()=>{
 const v=VEHICLES[0],stage=makeStage(0,v),r=solveParking(stage,v);
 assert.ok(r.visited>0);assert.ok(r.path);assert.ok(verifyPath(stage,v,r.path)?.clear);
});
test("bounded failed search does not fabricate an answer",()=>{
 const v=VEHICLES[0],stage=makeStage(0,v);
 assert.equal(solveParking(stage,v,{maxNodes:0}).path,null);
 assert.equal(verifyPath(stage,v,[]),null);
});
test("AI button follows the mobile menu; demo runs separate from scoring",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const html=read("parking.html"),js=read("assets/parking.mjs");
 assert.match(html,/id="mobileMenu"[^>]*>메뉴<\/button><button id="aiDemo"/);
 const demoTick=js.slice(js.indexOf("function tickDemo"),js.indexOf("function updateHud"));
 assert.doesNotMatch(demoTick,/\bfinish\(|\bsave\(|FormWorldMission|recorder/);
 assert.match(js,/demo\.state=step\(demo\.state/);
 assert.match(js,/demoWorker\.terminate\(\)/);
});


test("both bicycles have a verified AI answer on the extreme parallel stage",()=>{
 for(const v of VEHICLES.slice(18,20)){
  const stage=makeStage(6,v),r=solveParking(stage,v);
  assert.ok(r.path,v.name);
  const result=verifyPath(stage,v,r.path);
  assert.ok(result?.clear,v.name);assert.equal(result.hits,0);assert.equal(score(result,stage).stars,3);
  if(v.trait==="brake-lock")assert.ok([...demoInputs(r.path,v)].every(i=>!i.brake));
  const front=makeStage(0,v),generated=solveParking(front,v);
  assert.ok(generated.visited>0);assert.ok(verifyPath(front,v,generated.path)?.clear);
 }
});

test("AI answers for other special vehicles avoid walls and never consume abilities",()=>{
 for(const v of VEHICLES.filter(v=>["wall-bounce","wall-shield","quick-park"].includes(v.trait))){
  const st=makeStage(0,v),r=solveParking(st,v);assert.ok(r.path,v.name);
  const result=verifyPath(st,v,r.path);assert.ok(result?.clear,v.name);
  assert.equal(result.bounces,0);assert.equal(result.wallShieldUsed,false);
 }
});
