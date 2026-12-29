import {test} from 'node:test';
import assert from 'node:assert/strict';
import {STAGES,BEATS,initial,move,rewind,retry,undoEcho,echoAt,heldPlates,openGate,hazardAt,solveLoop,solveLevel} from '../assets/echo-core.mjs';
import {ROUTES} from '../shared/form-rank-core.mjs';
for(const [index,l] of STAGES.entries())test('real engine: stage '+(index+1)+' '+l.name+' clears in 8-second loops',()=>{
 const proof=solveLevel(l);assert.ok(proof);assert.equal(proof.loops.length,l.budget);
 let s=initial(l);
 for(let i=0;i<proof.loops.length;i++){
  for(const a of proof.loops[i])s=move(s,a);
  assert.equal(s.pos,l.plates[i]);assert.ok(s.tick<=BEATS);assert.notEqual(s.status,'failed');
  const prior=s.trace;s=rewind(s);assert.equal(s.tick,0);assert.equal(s.pos,l.start);
  assert.deepEqual(s.echoes.at(-1),prior);assert.equal(echoAt(s.echoes.at(-1),BEATS),l.plates[i]);
 }
 for(const a of proof.finish)s=move(s,a);
 assert.equal(s.status,'cleared');assert.equal(heldPlates(s).length,l.plates.length);assert.ok(s.tick<=BEATS);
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
 assert.equal(hazardAt(l,hazard.pos,3),'laser');assert.equal(hazardAt(l,hazard.pos,2),null);
 const failed={...s,pos:hazard.pos,tick:2,trace:[l.start,hazard.pos]};s=move(failed,'wait');
 assert.equal(s.status,'failed');assert.equal(rewind(s).echoes.length,0);assert.equal(retry(s).status,'playing');
 const f=STAGES[4].floors[0];assert.equal(hazardAt(STAGES[4],f.pos,2),'floor');assert.equal(hazardAt(STAGES[4],f.pos,0),null);
});
test('PREDICT and FormRank route is stable',()=>assert.equal(ROUTES['/formwheel/echo.html'],'echo'));
