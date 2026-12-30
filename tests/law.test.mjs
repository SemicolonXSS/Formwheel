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

import {BLOCK_WORDS,turnWords,makeBlockLayout,placeWord,analyzeBlocks,applyLawBlocks,solveBlocks} from '../assets/law-core.mjs';
test('actual individual word blocks include native subject and predicate tiles',()=>{
 assert.ok(BLOCK_WORDS.some(w=>w.type==='subject'&&w.label==='차단벽은'));
 assert.ok(BLOCK_WORDS.some(w=>w.type==='subject'&&w.label==='추진판은'));
 for(const label of ['열린다','닫힌다','켜진다','꺼진다'])assert.ok(BLOCK_WORDS.some(w=>w.label===label));
 assert.equal(turnWords(LEVELS[0]).length,6);
 assert.equal(turnWords(LEVELS[9]).length,12);
});
test('block swap is tangible, reversible, and refuses grammatical mismatch or excess active laws',()=>{
 const l=LEVELS[0],s=createState(l),rows=makeBlockLayout(l,s);
 const newSubject=placeWord(l,rows,'s1',0);assert.equal(newSubject[0].subject,'s1');assert.equal(newSubject[1].subject,'s0');
 assert.equal(analyzeBlocks(l,newSubject).valid,false);assert.equal(applyLawBlocks(l,s,newSubject),null);
 const swapped=placeWord(l,newSubject,'p1a',0);assert.ok(analyzeBlocks(l,swapped).valid);assert.deepEqual(applyLawBlocks(l,s,swapped),s);
 const excess=placeWord(l,rows,'p0a',0);assert.equal(analyzeBlocks(l,excess).valid,false);assert.equal(applyLawBlocks(l,s,excess),null);
 const legal=placeWord(l,excess,'p1z',1);assert.equal(analyzeBlocks(l,legal).valid,true);
 const next=applyLawBlocks(l,s,legal);assert.equal(next.mask,1);assert.equal(next.revisions,1);assert.equal(s.mask,2);
 assert.equal(rows[0].predicate,'p0z');assert.equal(legal[0].predicate,'p0a');
 const noPositive=placeWord(l,rows,'p1z',1);assert.equal(analyzeBlocks(l,noPositive).valid,false);
 assert.equal(analyzeBlocks(l,[rows[0],rows[0]]).valid,false);assert.equal(placeWord(l,rows,'p3a',0),null);
});
test('every movement turn allows new block laws, including non-terminal positions',()=>{
 const l=LEVELS[0],s=move(l,createState(l),'right');assert.equal(isEditor(l,s),false);
 const next=applyLawBlocks(l,s,makeBlockLayout(l,{...s,mask:1}));assert.equal(next.mask,1);
 assert.ok(move(l,next,'right'));assert.equal(move(l,s,'right'),null);
});
test('the ninth level requires both water and propulsion to cross the combined obstacle',()=>{
 const l=LEVELS[8];let s=createState(l);
 const maskFor=(mask)=>{s=applyLawBlocks(l,s,makeBlockLayout(l,{...s,mask}));assert.ok(s);};
 maskFor(3);while(l.tiles[s.pos]!=='E')s=move(l,s,'right');
 s=move(l,s,'right');maskFor(5);s=move(l,s,'right');assert.equal(l.tiles[s.pos],'>');assert.equal(move(l,s,'right'),null);
 s=move(l,s,'left');maskFor(6);s=move(l,s,'right');assert.equal(l.tiles[s.pos],'W');
});
for(const [i,l]of LEVELS.entries())test('word-block mode deterministic solution '+(i+1),()=>{
 const proof=solveBlocks(l);assert.ok(proof);assert.ok(proof.final.won);assert.equal(proof.final.keys,l.target);assert.ok(proof.final.revisions>0);
 let s=createState(l);
 for(const a of proof.actions){s=a.dir?move(l,s,a.dir):applyLawBlocks(l,s,a.rows);assert.ok(s);assert.equal(count(s.mask),count(l.initial));}
 assert.deepEqual(s,proof.final);assert.deepEqual(solveBlocks(l).actions,proof.actions);
});

import {BLOCK_LEVELS,moveBlocks} from '../assets/law-core.mjs';
import {CONDITIONAL_LEVELS,initial as conditionalInitial,arrange,advance,solveConditional} from '../assets/law-conditional-core.mjs';
for(const l of BLOCK_LEVELS)test('limited revisions, unlimited active laws: '+l.name,()=>{
 const proof=solveBlocks(l);assert.ok(proof);let s=createState(l);
 for(const a of proof.actions){s=a.dir?moveBlocks(l,s,a.dir):applyLawBlocks(l,s,a.rows);assert.ok(s&&!s.lost);}
 assert.ok(s.won);assert.ok(s.revisions<=l.revisionBudget);
 const allMask=l.allowed.reduce((n,i)=>n|(1<<i),0);assert.ok(analyzeBlocks(l,makeBlockLayout(l,{mask:allMask})).valid);assert.ok(analyzeBlocks(l,makeBlockLayout(l,{mask:0})).valid);
});
test('changed valid applications consume a revision; no-op is free; enabled water can lose',()=>{
 const l=BLOCK_LEVELS[1];let s=createState(l);s=applyLawBlocks(l,s,makeBlockLayout(l,{mask:3}));assert.equal(s.revisions,1);assert.equal(applyLawBlocks(l,s,makeBlockLayout(l,s)).revisions,1);
 while(!s.lost){s=moveBlocks(l,s,'right');assert.ok(s);}assert.ok(s.lost);assert.equal(s.won,false);
 const exhausted={...createState(l),revisions:l.revisionBudget};assert.equal(applyLawBlocks(l,exhausted,makeBlockLayout(l,{mask:3})),null);
});
for(const l of CONDITIONAL_LEVELS)test('conditional proof: '+l.name,()=>{const p=solveConditional(l);assert.ok(p?.s.won);assert.ok(p.s.revisions<=l.budget);let s=conditionalInitial(l);for(const a of p.actions){s=arrange(l,s,a.rules);assert.ok(s);s=advance(l,s,a.dir);assert.ok(s&&!s.lost);}assert.deepEqual(p.s,s);});
test('conditional loss evaluates when condition happens and true alternate rule opens gate',()=>{const l=CONDITIONAL_LEVELS[0];let s=conditionalInitial(l);s=advance(l,s,'right');assert.ok(!s.lost);s=advance(l,s,'right');assert.ok(s.lost);s=arrange(l,conditionalInitial(l),['open','lose']);s=advance(l,s,'right');s=advance(l,s,'right');assert.equal(s.mask&1,1);assert.ok(!s.lost);assert.equal(arrange(l,s,['lose','open']),null);});
