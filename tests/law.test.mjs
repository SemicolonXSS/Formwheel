import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS,createState,isEditor,isActive,move,revise,solve} from '../assets/law-core.mjs';
import {projectId} from '../shared/form-rank-core.mjs';
const count=n=>n.toString(2).replace(/0/g,'').length;
for(const [i,l] of LEVELS.entries())test('level '+(i+1)+' deterministic valid solution, token conservation',()=>{
 const proof=solve(l);assert.ok(proof);assert.ok(proof.final.revisions>0);assert.ok(proof.final.won);assert.equal(proof.final.keys,l.target);
 let s=createState(l);const initial=s.mask;for(const a of proof.actions){const next=a.dir?move(l,s,a.dir):revise(l,s,a.from,a.to);assert.ok(next);assert.equal(count(next.mask),count(initial));assert.notEqual(s,next);s=next;}
 assert.deepEqual(s,proof.final);assert.deepEqual(solve(l).actions,proof.actions);assert.equal(move(l,s,'up'),null);assert.equal(revise(l,s,0,1),null);
});
test('only active token can be transferred at terminal and invalid actions do not mutate',()=>{
 const l=LEVELS[0],s=createState(l);
 assert.equal(revise(l,s,0,1),null);assert.equal(revise(l,s,1,2),null);assert.equal(revise(l,s,1,1),null);
 const swapped=revise(l,s,1,0);assert.equal(s.mask,2);assert.equal(swapped.mask,1);assert.equal(swapped.revisions,1);
 const moved=move(l,swapped,'right');assert.equal(isEditor(l,moved),false);assert.equal(revise(l,moved,0,1),null);assert.equal(move(l,s,'constructor'),null);assert.equal(move(l,s,'up'),null);
});
test('closed gate, liquid water, gap block movement',()=>{
 const l=LEVELS[0];let s=move(l,createState(l),'right');assert.equal(move(l,s,'right'),null);
 const l2=LEVELS[1];s=createState(l2);for(let i=0;i<5;i++)s=move(l2,s,'right');assert.equal(move(l2,s,'right'),null);
 const l3=LEVELS[2];s=move(l3,move(l3,createState(l3),'right'),'right');assert.equal(move(l3,s,'right'),null);
});
test('thrust jumps across gap only when active',()=>{
 const l=LEVELS[2];let s=revise(l,createState(l),1,2);s=move(l,s,'right');const next=move(l,s,'right');assert.equal(next.pos-s.pos,3);assert.equal(next.moves,2);assert.equal(isActive(next,2),true);
});
test('portal transfers to distinct endpoint only when active',()=>{
 const l=LEVELS[3];let off=move(l,move(l,createState(l),'right'),'right');assert.equal(off.pos,l.portals[0]);let on=revise(l,createState(l),0,3);on=move(l,move(l,on,'right'),'right');assert.equal(on.pos,l.portals[1]);
});
test('exit cannot finish before collecting all records',()=>{
 const l=LEVELS[5],s=createState(l);let next=s;while(next.pos!==l.exit){next=move(l,next,'right');assert.ok(next);}
 assert.equal(next.keys,0);assert.equal(next.won,false);
});
test('two-active-token stages conserve both across transfer and final requires multiple revisions',()=>{
 const l=LEVELS[9],s=createState(l);assert.equal(count(s.mask),2);const next=revise(l,s,0,2);assert.equal(count(next.mask),2);assert.ok(isActive(next,1));assert.ok(isActive(next,2));assert.equal(isActive(next,0),false);assert.ok(solve(l).final.revisions>=4);
});
test('new stable FormRank route',()=>assert.equal(projectId('/Formwheel/law.html',''),'law'));
