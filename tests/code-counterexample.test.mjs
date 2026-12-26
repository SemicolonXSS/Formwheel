import test from 'node:test';
import assert from 'node:assert/strict';
import {challenges,evaluate,readProgress,saveProgress} from '../shared/code-counterexample.mjs';
const cases = [
 ['negative-max','-3 -5','1 2'],['odd','-3','3'],['last-sum','1 2','2 0'],
 ['boundary','1','5'],['duplicate','2 3 2','1 2 3'],['mean','-1 0','2 4'],
 ['sorted','2 2 3','1 2 3'],['second','5 5 3','5 4 3'],['multiple','15','3 5']
];
for(const [id,bad,good] of cases)test(id,()=>{assert.equal(evaluate(id,bad).found,true);assert.equal(evaluate(id,good).found,false);});
test('all challenges have counterexamples',()=>assert.equal(challenges.length,cases.length));
test('strict bounded input',()=>{for(const input of ['','1.5 2','1e1 2','alert(1)','2000 1','1 2 3','0 '.repeat(100)])assert.throws(()=>evaluate('negative-max',input));assert.throws(()=>evaluate('second','2 2 2'));});
test('isolated progress and cross-tab union',()=>{
  let value=null;const storage={getItem:()=>value,setItem:(_,v)=>{value=v;}};
  assert.deepEqual([...readProgress(storage)],[]);
  assert.equal(saveProgress(storage,new Set(['negative-max'])),true);
  assert.equal(saveProgress(storage,new Set(['odd'])),true);
  assert.deepEqual([...readProgress(storage)],['negative-max','odd']);
  value='{broken';assert.equal(saveProgress(storage,new Set(['odd'])),false);assert.equal(value,'{broken');
  assert.equal(saveProgress(undefined,new Set(['odd'])),false);
});
