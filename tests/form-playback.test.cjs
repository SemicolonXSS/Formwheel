const {test}=require("node:test");
const assert=require("node:assert/strict");
const {recorder,atTime}=require("../shared/form-playback.js");
test("sampled copies are independent and terminal collision is retained",()=>{
 const r=recorder();r.start({stage:1});
 const p={x:1};r.add(0,p);p.x=2;r.add(50,p);r.add(100,p);p.x=3;r.add(110,{...p,hits:1},true);
 const data=r.snapshot("collision");
 assert.deepEqual(data.frames.map(f=>[f.time,f.state.x]),[[0,1],[100,2],[110,3]]);
 assert.equal(data.frames.at(-1).state.hits,1);
 r.start({stage:2});assert.equal(r.snapshot("reset"),null);
 assert.equal(data.meta.stage,1);
});
test("long recordings are bounded, seek uses previous actual snapshot",()=>{
 const r=recorder({interval:0,limit:3});r.start({});
 for(let i=0;i<10;i++)r.add(i*100,{i});
 const s=r.snapshot("done");assert.equal(s.truncated,true);
 assert.equal(s.frames.length,3);
 assert.equal(atTime(s.frames,850).state.i,8);
 assert.equal(atTime(s.frames,0).state.i,7);
 assert.equal(atTime(s.frames,1000).state.i,9);
});
test("same timestamp replaces frame; out-of-order state is ignored",()=>{
 const r=recorder();r.start({});r.add(0,{x:1});r.add(0,{x:2},true);r.add(-1,{x:3},true);
 assert.deepEqual(r.snapshot("done").frames,[{time:0,state:{x:2}}]);
});
