'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{test}=require('node:test');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'assets/app.js'),'utf8');
const records=JSON.parse(fs.readFileSync(path.join(root,'docs/FWES-SOURCE-AUDIT-2026-12-27.json'),'utf8'));
const catalog=source.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/)[0];
const scores=source.slice(source.indexOf('const projectFwesLegacyReview'),source.indexOf('const maturityLabel'));
const cards=source.slice(source.indexOf('function projectProgressCard'),source.indexOf('/* ======================================================\n   ELEMENTS'));
const ctx=vm.createContext({escapeHTML:s=>String(s),maturityBand:()=> 'test'});
vm.runInContext(catalog+'\n'+scores+'\n'+cards+'\nglobalThis.active=projects.filter(p=>!p.mergedInto&&!p.retired);globalThis.old=projectFwesLegacyReview;globalThis.newScores=projectFwesSourceReview;globalThis.scores=projectFwesReview;globalThis.card=projectProgressCard;',ctx);
const weights={hierarchy:20,status:20,onboarding:36,scope:24,navigation:20,accessibility:20};
test('new FWES source scores exactly match evidence, weighting and live card data',()=>{
 const valid=records.filter(x=>!x.error);
 assert.equal(valid.length,49);
 assert.equal(Object.keys(ctx.newScores).length,valid.length);
 assert.equal(new Set(valid.map(x=>x.name)).size,valid.length);
 for(const x of valid){
  assert.ok(ctx.active.some(p=>p.name===x.name),x.name);
  assert.ok(!Object.hasOwn(ctx.old,x.name),x.name+' old score cannot be overwritten');
  assert.equal(x.verifiedWeight,14);
  assert.equal(x.method,'source-indicator-only');
  assert.match(x.revision,/^[0-9a-f]{40}$/);
  assert.ok(x.sourceFiles.some(f=>f.path===x.entry));
  for(const f of x.sourceFiles)assert.match(f.sha256,/^[0-9a-f]{64}$/);
  let weighted=0;
  for(const [key,weight] of Object.entries(weights)){
   const checks=Object.values(x.checks[key]);
   assert.equal(checks.length,5);
   for(const [points,proof] of checks){
    assert.ok([0,1,2].includes(points));
    if(points)assert.ok(typeof proof==='string'&&proof.length>0,x.name+' '+key);
   }
   const sum=checks.reduce((a,[p])=>a+p,0);assert.equal(sum,x.criterionPoints[key]);
   weighted+=sum*weight;
  }
  assert.equal(Math.round(weighted*100/140),x.scoreHundredths);
  assert.equal(ctx.scores[x.name],x.scoreHundredths);
  const card=ctx.card(x.name);
  assert.ok(card.includes((x.scoreHundredths/100).toFixed(2)+'/10'));
  assert.ok(card.includes('정적 부분평가 14% · 실행 미검증'));
  assert.ok(card.includes(x.reviewDate||'2026-12-27'));
  assert.ok(card.includes('aria-valuenow="'+x.scoreHundredths/10+'"'));
 }
});
test('historical scores, uncertainty and redirected feature evidence remain explicit',()=>{
 assert.equal(Object.keys(ctx.old).length,28);
 assert.equal(ctx.scores.Reflex,893);assert.equal(ctx.scores['FORM PARKING'],850);
 assert.ok(ctx.card('Reflex').includes('2026-12-23'));
 const pending=ctx.active.filter(p=>!Object.hasOwn(ctx.scores,p.name)).map(p=>p.name);
 assert.deepEqual(Array.from(pending),["FORM STACK","FORM SLIDE","FORM LAW","FORM ECHO"]);
 assert.equal(ctx.active.length,79);
 assert.ok(ctx.card('Grid').includes('2026-12-27'));
 assert.ok(ctx.card('Grid').includes('aria-valuenow='));
 assert.equal(records.find(x=>x.name==='Grid').revision,'f63206058ad97ca32c5687b0d2629a24098e0400');
 assert.ok(!ctx.card('Future project').includes('aria-valuenow='));
 assert.ok(ctx.card('Future project').includes('점수 없음'));
 for(const name of ['TIME CAPSULE','PLAY PASSPORT','DAILY CHALLENGE','Game Festival'])assert.match(records.find(x=>x.name===name).auditedDestination,/\.html#/);
});
