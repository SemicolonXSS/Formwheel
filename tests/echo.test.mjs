import {test} from 'node:test';
import assert from 'node:assert/strict';
import {STAGES,BEATS,BEAT_MS,LOOP_MS,initial,move,advanceBeat,rewind,retry,undoEcho,echoAt,heldPlates,openGate,pulseOpen,gateAt,hazardAt,solveLoop,solveLevel} from '../assets/echo-core.mjs';
import {ROUTES} from '../shared/form-rank-core.mjs';
for(const [index,l] of STAGES.entries())test('real engine: stage '+(index+1)+' '+l.name+' clears in 8-second loops',()=>{
 const proof=solveLevel(l);assert.ok(proof);assert.equal(proof.loops.length,l.plates.length);assert.ok(l.budget>=Math.max(2,l.plates.length));
 let s=initial(l);
 for(let i=0;i<proof.loops.length;i++){
  for(const a of proof.loops[i])s=advanceBeat(s,a);
  assert.equal(s.pos,l.plates[i]);assert.ok(s.tick<=BEATS);assert.notEqual(s.status,'failed');
  const prior=s.trace;s=rewind(s);assert.equal(s.tick,0);assert.equal(s.pos,l.start);
  assert.deepEqual(s.echoes.at(-1),prior);assert.equal(echoAt(s.echoes.at(-1),BEATS),l.plates[i]);
 }
 for(const a of proof.finish)s=advanceBeat(s,a);
 assert.equal(s.status,'cleared');assert.equal(heldPlates(s).length,l.plates.length);assert.ok(s.tick<=BEATS);
 assert.ok(l.gates.every(p=>s.trace.includes(p)), 'proof traverses all intended gates');
});
test('timeline, invalid wall, locking, retry and erase are deterministic',()=>{
 const l=STAGES[0];let s=initial(l);assert.equal(move(s,'up').tick,0);assert.equal(rewind(s).echoes.length,0);
 for(let i=0;i<4;i++)s=move(s,'right');
 assert.equal(s.tick,4);assert.equal(move(s,'right').tick,4);assert.equal(openGate(s),false);
 for(let i=4;i<BEATS;i++)s=move(s,'wait');assert.equal(s.status,'expired');assert.equal(move(s,'wait'),s);
 s=rewind(s);assert.equal(s.tick,0);assert.equal(s.echoes.length,1);assert.equal(retry(s).echoes.length,1);assert.equal(undoEcho(s).echoes.length,0);
 assert.equal(solveLoop(initial(l),n=>n.status==='cleared'),null);
});
test('hazards are deterministic, retry keeps echoes and unsafe movement cannot record',()=>{
 const l=STAGES[3];let s=initial(l);const hazard=l.lasers[0];
 const hot=(4-hazard.phase)%4,cold=(hot+3)%4;
 assert.equal(hazardAt(l,hazard.pos,hot),'laser');assert.equal(hazardAt(l,hazard.pos,cold),null);
 const failed={...s,pos:hazard.pos,tick:cold,trace:[l.start,hazard.pos]};s=advanceBeat(failed,'wait');
 assert.equal(s.status,'failed');assert.equal(rewind(s).echoes.length,0);assert.equal(retry(s).status,'playing');
 const f=STAGES[4].floors[0];assert.equal(hazardAt(STAGES[4],f.pos,(6-f.phase)%4),'floor');assert.equal(hazardAt(STAGES[4],f.pos,(4-f.phase)%4),null);
});
test('PREDICT and FormRank route is stable',()=>assert.equal(ROUTES['/formwheel/echo.html'],'echo'));

test('realtime ticks spend exactly eight seconds even without input or when blocked',()=>{
 const l=STAGES[0];assert.equal(LOOP_MS,8000);assert.equal(BEAT_MS,500);let s=initial(l);
 s=advanceBeat(s,'up');assert.equal(s.tick,1);assert.equal(s.pos,l.start);assert.match(s.message,/벽/);
 for(let n=1;n<BEATS;n++)s=advanceBeat(s);
 assert.equal(s.status,'expired');assert.equal(s.trace.length,BEATS+1);assert.ok(s.trace.every(p=>p===l.start));
 assert.equal(retry(s).tick,0);
});
test('time gates require both plate occupancy and exact phase',()=>{
 const l=STAGES[6],p=l.pulses[0],closed=(6-p.phase)%4,open=(4-p.phase)%4;
 const s=initial(l,l.plates.map(p=>[p]));
 assert.ok(openGate(s,closed));assert.equal(pulseOpen(l,p.pos,closed),false);assert.equal(gateAt(s,p.pos,closed),false);
 assert.equal(gateAt(s,p.pos,open),true);assert.equal(gateAt(initial(l),p.pos,open),false);
});
test('campaign IDs remain twelve and late-stage benchmarks are tighter',()=>{
 assert.equal(STAGES.length,12);assert.equal(STAGES[0].name,'첫 번째 메아리');assert.equal(STAGES[11].name,'ECHO ZERO');
 assert.ok(STAGES.slice(6).every(l=>solveLevel(l).finish.length===BEATS),'last six need every half-second');
 // Even infinitely early echo occupancy cannot produce a shorter final walk.
 assert.ok(STAGES.slice(6).every(l=>solveLoop(initial(l,l.plates.map(p=>[p])),s=>s.status==='cleared').actions.length===BEATS),'optimistic phase-aware lower bound');
 const final=STAGES.at(-1);assert.equal(final.pulses.length,2);assert.equal(final.plates.length,4);assert.equal(final.lasers.length+final.floors.length,5);
});

test('the first two stages hold at least two distinct remembered routes',()=>{
 for(const l of STAGES.slice(0,2)){
  let s=initial(l);s=advanceBeat(s,'wait');s=rewind(s);
  s=advanceBeat(s,'wait');s=advanceBeat(s,'wait');s=rewind(s);
  assert.equal(s.echoes.length,2);assert.deepEqual(s.echoes.map(t=>t.length),[2,3]);
  assert.equal(rewind(advanceBeat(s,'wait')).echoes.length,2);
  assert.equal(undoEcho(s).echoes.length,1);
 }
});
