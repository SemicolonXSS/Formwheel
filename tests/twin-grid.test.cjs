const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../sudoku.html'),'utf8');
const sandbox={};vm.runInNewContext(html.match(/<script id="twin-grid-engine">([\s\S]*?)<\/script>/)[1],sandbox);
const E=sandbox.FormTwinGrid;
test('TWIN GRID maps exactly nine shared center cells and 153 logical cells',()=>{
 assert.equal(new Set(E.maps.flat()).size,153);
 assert.equal(E.maps[0].filter(x=>E.maps[1].includes(x)).length,9);
 E.maps[0].forEach((x,i)=>assert.equal(x===E.maps[1][i],E.center(i)));
 assert.equal(E.peers[40].length,32);
});
test('generated two-board puzzles always match one unique valid solution',()=>{
 for(let seed=1;seed<=20;seed++){
  let state=seed;const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32);
  const {puzzle,solution}=E.generate(rng);
  const proof=E.solve(puzzle);
  assert.equal(proof.exhausted,false);assert.equal(proof.count,1);assert.deepEqual(proof.first,solution);assert.equal(E.valid(solution),true);
  assert.equal(E.validProgress(solution,puzzle),true);assert.ok(puzzle.filter(x=>!x).length>=70);
  assert.ok(E.maps[0].some((j,i)=>E.center(i)&&!puzzle[j]));
 }
});
test('shared candidates/conflicts honour both boards and invalid progress cannot change clues',()=>{
 const {puzzle,solution}=E.generate();
 const shared=40,b=E.maps[1][4],values=Array(153).fill(0);
 values[b]=5;assert.ok(!E.candidates(values,shared).includes(5));values[shared]=5;assert.equal(E.valid(values),false);
 const i=puzzle.findIndex(Boolean),changed=solution.slice();changed[i]=changed[i]%9+1;
 assert.equal(E.validProgress(changed,puzzle),false);
});
