const test=require('node:test');
const assert=require('node:assert/strict');
const modulePromise=import('../shared/spectrum-split.mjs');

test('all 12 Spectrum Split stages have genuine integer-angle triple solutions',async()=>{
  const {SPECTRUM_STAGES,traceSpectrum}=await modulePromise;
  assert.equal(SPECTRUM_STAGES.length,12);
  SPECTRUM_STAGES.forEach((stage,i)=>{
    const {prism,angles}=stage.solution;
    assert.ok(Number.isInteger(prism)&&angles.every(Number.isInteger));
    const result=traceSpectrum(stage,prism,angles);
    assert.equal(result.won,true,'stage '+(i+1));
    result.rays.forEach((ray,k)=>assert.deepEqual(ray.visited,stage.routes[k]));
    assert.equal(traceSpectrum(stage,0,angles.map(()=>0)).won,false);
  });
});
test('one missing or mismatched receiver cannot win, wrong route cannot win',async()=>{
  const {SPECTRUM_STAGES,traceSpectrum}=await modulePromise;
  const stage=SPECTRUM_STAGES[0],{prism,angles}=stage.solution;
  const swap=structuredClone(stage); [swap.targets[0],swap.targets[1]]=[swap.targets[1],swap.targets[0]];
  assert.equal(traceSpectrum(swap,prism,angles).won,false);
  const blocked=structuredClone(stage);blocked.walls.push([181,230,20,100]);
  assert.equal(traceSpectrum(blocked,prism,angles).won,false);
  const wrong=structuredClone(stage);wrong.routes[0]=[1];
  assert.equal(traceSpectrum(wrong,prism,angles).won,false);
});
test('invalid controls are rejected instead of granting records',async()=>{
  const {SPECTRUM_STAGES,traceSpectrum}=await modulePromise;
  const s=SPECTRUM_STAGES[0];
  for(const [p,a] of [[NaN,s.solution.angles],[16,s.solution.angles],[0,[0.5,0,0]],[0,[]]])assert.equal(traceSpectrum(s,p,a).won,false);
});
