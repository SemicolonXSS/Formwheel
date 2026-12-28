const test=require('node:test'),assert=require('node:assert/strict');
const modulePromise=import('../shared/double-beam.mjs');
test('12 distinct staged puzzles have actual two-source integer solutions on shared M1',async()=>{
 const {DOUBLE_BEAM_STAGES:S,traceDoubleBeam:trace}=await modulePromise;
 assert.equal(S.length,12);
 assert.equal(new Set(S.map(s=>JSON.stringify(s))).size,12);
 for(const [i,s] of S.entries()){
  assert.equal(s.sources.length,2);
  assert.notDeepEqual(s.sources[0].p,s.sources[1].p);
  assert.equal(s.mirrors[0].shared,true);
  assert.ok(s.solution.angles.every(Number.isInteger));
  assert.equal(s.mirrors.length,1+Math.floor(i/3));
  assert.equal(s.walls.length,Math.floor(i/3));
  const result=trace(s,s.solution.angles);
  assert.equal(result.won,true,'stage '+(i+1));
  for(const [k,ray] of result.rays.entries()){
   assert.equal(ray.hit,true);assert.deepEqual(ray.visited,s.routes[k]);assert.equal(ray.visited[0],0);
  }
  assert.equal(trace(s,s.mirrors.map(()=>0)).won,false,'zero '+(i+1));
 }
});
test('shared mirror angle redirects both sources, and an independent branch can miss alone',async()=>{
 const {DOUBLE_BEAM_STAGES:S,traceDoubleBeam:trace}=await modulePromise;
 const s=S[0],angles=s.solution.angles.slice();angles[0]+=20;
 const wrong=trace(s,angles);
 assert.equal(wrong.won,false);assert.deepEqual(wrong.rays.map(r=>r.hit),[false,false]);
 const advanced=S[3],changed=advanced.solution.angles.slice();changed[1]+=20;
 const partial=trace(advanced,changed);
 assert.equal(partial.won,false);assert.equal(partial.rays.filter(r=>r.hit).length,1);
});
test('wrong receiver, blocked ray, wrong route and invalid controls cannot win',async()=>{
 const {DOUBLE_BEAM_STAGES:S,traceDoubleBeam:trace}=await modulePromise;
 const s=S[0],angles=s.solution.angles;
 const swap=structuredClone(s);[swap.targets[0],swap.targets[1]]=[swap.targets[1],swap.targets[0]];
 assert.equal(trace(swap,angles).won,false);
 const blocked=structuredClone(s),source=s.sources[0].p;
 blocked.walls.push([source[0]+18,source[1]-15,12,45]);assert.equal(trace(blocked,angles).won,false);
 const wrong=structuredClone(s);wrong.routes[0]=[];assert.equal(trace(wrong,angles).won,false);
 for(const a of [null,[],[91],[NaN],[1.5],['4']])assert.equal(trace(s,a).won,false);
});
test('exact chapter URLs are included in offline service worker cache',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const sw=fs.readFileSync(path.resolve(__dirname,'../sw.js'),'utf8');
 assert.ok(sw.includes('/Formwheel/assets/double-beam.mjs?v=20261229'));
 assert.ok(sw.includes('/Formwheel/shared/double-beam.mjs?v=20261229'));
 assert.ok(sw.includes('/Formwheel/assets/spectrum-split.mjs?v=20261229'));
});
