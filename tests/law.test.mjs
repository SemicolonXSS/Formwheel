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
test('law editing is restricted to start and editor workstations',()=>{
 const l=BLOCK_LEVELS[0],s=moveBlocks(l,createState(l),'right');assert.equal(isEditor(l,s),false);
 assert.equal(applyLawBlocks(l,s,makeBlockLayout(l,{...s,mask:1})),null);
 assert.equal(moveBlocks(l,s,'right'),null);
 const first=applyLawBlocks(l,createState(l),makeBlockLayout(l,{mask:1}));assert.ok(first);
 const l2=BLOCK_LEVELS[1];let n=applyLawBlocks(l2,createState(l2),makeBlockLayout(l2,{mask:3}));while(l2.tiles[n.pos]!=='E')n=moveBlocks(l2,n,'right');
 assert.ok(isEditor(l2,n));const changed=applyLawBlocks(l2,n,makeBlockLayout(l2,{mask:1}));assert.equal(changed.revisions,2);assert.ok(moveBlocks(l2,changed,'right')&&!moveBlocks(l2,changed,'right').lost);
});
test('ninth level requires simultaneous propulsion and water before cooling workstation',()=>{
 const l=BLOCK_LEVELS[8],s=applyLawBlocks(l,createState(l),makeBlockLayout(l,{mask:7}));assert.ok(s);const p=solveBlocks(l);assert.ok(p?.final.won);assert.equal(p.final.revisions,2);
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
for(const l of CONDITIONAL_LEVELS)test('conditional proof: '+l.name,()=>{const p=solveConditional(l);assert.ok(p?.s.won);assert.ok(p.s.revisions<=l.budget);let s=conditionalInitial(l);for(const a of p.actions){if(a.rules.join()!==s.rules.join())s=arrange(l,s,a.rules);assert.ok(s);s=advance(l,s,a.dir);assert.ok(s&&!s.lost);}assert.deepEqual(p.s,s);});
test('conditional loss evaluates when condition happens and true alternate rule opens gate',()=>{const l=CONDITIONAL_LEVELS[0];let s=conditionalInitial(l);s=advance(l,s,'right');assert.ok(!s.lost);s=advance(l,s,'right');assert.ok(s.lost);s=arrange(l,conditionalInitial(l),['open','lose']);s=advance(l,s,'right');s=advance(l,s,'right');assert.equal(s.mask&1,1);assert.ok(!s.lost);assert.equal(arrange(l,s,['lose','open']),null);});
import {CAMPAIGN,OFFICIAL_STAGE_ORDER,WIRE_LABELS,mergeRecords,legacyRecords,stageForId,wireId} from '../assets/law-campaign.mjs';
test('official campaign interleaves all 16 stable stage ids with unchanged group wire ids',()=>{
 assert.equal(CAMPAIGN.length,32);assert.equal(CAMPAIGN[1].id,'c0');assert.equal(new Set(CAMPAIGN.map(l=>l.id)).size,32);
 assert.deepEqual(OFFICIAL_STAGE_ORDER,[0,10,1,2,11,3,4,12,5,6,13,7,8,14,9,15,...Array.from({length:16},(_,i)=>i+16)]);assert.equal(WIRE_LABELS[1],'03 · 바뀌는 길');assert.equal(wireId(CAMPAIGN[1]),10);
 const m=mergeRecords(legacyRecords({3:{moves:5,revisions:1}},'b'),legacyRecords({4:{moves:12,revisions:2}},'c'),{b3:{moves:20,revisions:1},invalid:{moves:1,revisions:1}});assert.deepEqual(m,{b3:{moves:5,revisions:1},c4:{moves:12,revisions:2}});assert.equal(stageForId('c4'),13);
});

import {normalizeClauses} from '../assets/law-campaign.mjs';
test('already-composed IF condition and result swaps change mapping, whole-row reorder is free',()=>{
 const l=CAMPAIGN[1],s=conditionalInitial(l),rows=l.conditions.map((condition,i)=>({condition,effect:s.rules[i]}));
 const subjectSwap=[{...rows[0],condition:rows[1].condition},{...rows[1],condition:rows[0].condition}];
 assert.deepEqual(normalizeClauses(l,subjectSwap),['open','lose']);assert.equal(arrange(l,s,normalizeClauses(l,subjectSwap)).revisions,1);
 assert.equal(arrange(l,s,normalizeClauses(l,[rows[1],rows[0]])),s);assert.deepEqual(normalizeClauses(l,[rows[0],rows[0]]),[]);
});

test('IF cannot rearrange on ordinary cells or switches, but can on E',()=>{
 const l=CONDITIONAL_LEVELS[5],first=conditionalInitial(l);
 let a=arrange(l,first,['boost','lose','stop']);assert.ok(a);a=advance(l,a,'right');assert.equal(arrange(l,a,['lose','stop','boost']),null);a=advance(l,a,'right');assert.equal(l.tiles[a.pos],'A');assert.equal(arrange(l,a,['lose','stop','boost']),null);a=advance(l,a,'right');assert.equal(l.tiles[a.pos],'E');assert.ok(arrange(l,a,['lose','stop','boost']));
});
test('flow chain official stage preserves parity and needs real left then blocked-left right',()=>{
 const l=CONDITIONAL_LEVELS[2],r=arrange(l,conditionalInitial(l),['boost','lose','leftStep','rightStep']);assert.ok(r);
 let s=advance(l,r,'right');s=advance(l,s,'right');
 assert.equal(s.pos,14);assert.ok(s.mask&4);
 s=advance(l,s,'down');assert.equal(s.pos,22);assert.equal(s.redirect,'left');assert.deepEqual(s.events,['flow']);
 s=advance(l,s,'down');s=advance(l,s,'down');assert.equal(s.pos,41);assert.equal(s.redirect,'right');assert.deepEqual(s.events,['flow','leftBlocked']);assert.equal(s.blockedRedirect,false);
 s=advance(l,s,'down');s=advance(l,s,'right');assert.equal(s.won,true);assert.equal(s.revisions,1);
});
test('blocked flowing contact cannot enter water or teleport even if both sides blocked; fallback triggers once in reverse rule order',()=>{
 const l={width:5,height:4,tiles:'######S####W########'.split(''),keys:[],portals:[],start:6,exit:18,mask:0,conditions:['leftBlocked','flow'],effects:['rightStep','leftStep'],budget:1};
 // Correct fixture: S=(1,1), W=(1,2), both adjacent cells walls.
 const s=conditionalInitial(l),n=advance(l,s,'down');assert.ok(n);assert.equal(n.pos,s.pos);assert.equal(n.won,false);assert.equal(n.moves,1);assert.equal(n.redirect,null);assert.equal(n.blockedRedirect,true);assert.deepEqual(n.events,['flow','leftBlocked']);
 const frozen=advance(l,{...s,mask:2},'down');assert.equal(frozen.pos,11);assert.deepEqual(frozen.events,['water']);assert.equal(frozen.redirect,null);
});

test('third consecutive successful direction teleports once, enables portal on landing, and resets streak',()=>{
 const l=CONDITIONAL_LEVELS[3],r=arrange(l,conditionalInitial(l),['forwardStep','connect','lose']);assert.ok(r);
 let s=advance(l,r,'right');assert.equal(s.streakCount,1);
 assert.equal(advance(l,s,'up'),null);s=advance(l,s,'right');assert.equal(s.streakCount,2);
 s=advance(l,s,'right');assert.equal(s.streakCount,0);assert.equal(s.redirect,'forward');assert.equal(s.extraDistance,1);
 assert.ok(s.events.includes('streak')&&s.events.includes('portal'));assert.equal(s.pos,l.portals[1]);
 const changed=advance(l,s,'right');assert.equal(changed.streakCount,1);
 const turned=advance(l,changed,'up');assert.equal(turned.streakCount,1);assert.equal(turned.streakDir,'up');
 const p=solveConditional(l);assert.ok(p.s.won);
});
test('streak jump cannot cross wall and blocked input is not another turn',()=>{
 const l={width:7,height:3,tiles:['#######','#S...##','#######'].join('').split(''),keys:[],portals:[],start:8,exit:12,mask:0,conditions:['streak'],effects:['forwardStep'],budget:1};
 let s=conditionalInitial(l);for(let i=0;i<3;i++)s=advance(l,s,'right');
 assert.equal(s.pos,11);assert.equal(s.extraDistance,0);assert.equal(s.blockedRedirect,true);assert.equal(s.streakCount,0);assert.equal(advance(l,s,'right'),null);
});
test('another law activates maximum-right movement once per turn, collects key, respects gap and closed gate',()=>{
 const l=CONDITIONAL_LEVELS[4],r=arrange(l,conditionalInitial(l),['boost','open','lose','rightMax']);assert.ok(r);
 let s=advance(l,r,'right');s=advance(l,s,'right');
 assert.equal(s.pos,20);assert.equal(s.redirect,'maxRight');assert.equal(s.extraDistance,2);assert.ok(s.events.includes('activated'));assert.ok(s.mask&4);
 s=advance(l,s,'right');assert.equal(s.keys,1);assert.equal(s.mask&1,1);assert.equal(s.redirect,'maxRight');assert.equal(s.extraDistance,2);assert.equal(s.won,true);
});
test('right slide checks intermediate hazards and collects keys, does not self-trigger or pass a closed gate',()=>{
 const fixture=rows=>({width:rows[0].length,height:rows.length,tiles:rows.join('').split(''),keys:[rows[0].length+4],portals:[],start:rows[0].length+1,exit:rows[0].length+6,mask:0,conditions:['activated','switch','danger','key'],effects:['rightMax','boost','lose','open'],budget:1});
 const l=fixture(['#########','#SA!*GX##','#########']);
 const n=advance(l,conditionalInitial(l),'right');assert.ok(n.lost&&!n.won);assert.equal(n.pos,12);assert.equal(n.keys,0);assert.equal(n.events.filter(x=>x==='activated').length,1);
 const l2=fixture(['#########','#SA.*GX##','#########']);
 const w=advance(l2,conditionalInitial(l2),'right');assert.equal(w.keys,1);assert.ok(w.won);assert.equal(w.pos,15);
 const l3={...l2,conditions:['activated','switch'],effects:['rightMax','boost']};
 const stopped=advance(l3,conditionalInitial(l3),'right');assert.equal(stopped.pos,13);assert.equal(stopped.mask&1,0);assert.equal(stopped.won,false);
});

import {compareLawDuel} from '../shared/law-duel-result.mjs';
test('LAW duel scoring: revisions, moves, then server finish timestamp; exact timestamp tie',()=>{const a={revisions:1,moves:8,finishedAt:101},b={...a,finishedAt:100};assert.equal(compareLawDuel(a,b),1);assert.equal(compareLawDuel(b,a),-1);assert.equal(compareLawDuel(a,a),0);assert.equal(compareLawDuel({...a,moves:7},b),-1);assert.equal(compareLawDuel({...a,revisions:0,moves:99},b),-1);});
for(const l of CAMPAIGN.slice(16))test('archive II actual solution: '+l.name,()=>{const result=l.conditional?solveConditional(l):solveBlocks(l),s=result?.s||result?.final;assert.ok(s?.won);assert.ok(s.moves>=10);assert.ok(s.revisions<= (l.conditional?l.budget:l.revisionBudget));assert.equal(s.keys,(1<<l.keys.length)-1);assert.equal(wireId(l),16+Number(l.id.slice(1)));});
