import test from 'node:test';import assert from 'node:assert/strict';import {buildStageLink,readStageLink,markShareUrl} from '../assets/stage-challenge.mjs';import {feedbackRecord} from '../assets/satisfaction-core.mjs';
test('specific GRID, Parking/SHIFT and Orbit links round trip without IDs',()=>{for(const [g,d,c] of [['grid',{stage:30},{stageCount:30}],['orbit',{stage:8},{stageCount:50}],['parking',{mode:'stage',stage:48,vehicle:3},{stageCount:55,vehicleCount:20}],['parking',{mode:'shift',stage:33},{shiftCount:38}]]){const url=buildStageLink(g,d),read=readStageLink(g,new URL(url).search,c);for(const [k,v] of Object.entries(d))assert.equal(read[k],v);assert.ok(!/uid=|score=|room=/.test(url));}});
test('out-of-range and tampered challenge links rejected',()=>{for(const x of ['?challenge=1&stage=31','?challenge=1&stage=1&stage=2','?challenge=1&stage=1&genesis=1','?challenge=1&stage=1&room=ABCD','?challenge=1&stage=-1','?challenge=2&stage=1'])assert.equal(readStageLink('grid',x,{stageCount:30}),null);assert.equal(readStageLink('parking','?challenge=1&mode=stage&stage=1&vehicle=50',{stageCount:55,vehicleCount:20}),null)});
test('one deterministic immutable guest feedback key per poll and feature, no names/emails',()=>{const stamp={'.sv':'timestamp'},a=feedbackRecord('guest-1','grid',4,stamp),b=feedbackRecord('guest-1','grid',5,stamp);assert.equal(a.key,b.key);assert.notEqual(a.key,feedbackRecord('guest-1','parking',4,stamp).key);assert.deepEqual(a.value,{uid:'guest-1',project:'GRID',subject:'기능 만족도 · 2026-12-28',body:'만족도: 4/5',createdAt:stamp});assert.throws(()=>feedbackRecord('someone@gmail.com','grid',4,stamp));assert.throws(()=>feedbackRecord('guest-1','unknown',4,stamp));assert.throws(()=>feedbackRecord('guest-1','grid',0,stamp));});

test("friend links track the first visit without leaking room or account parameters",()=>{
 const u=new URL(buildStageLink("parking",{mode:"drift",stage:7}));
 assert.equal(u.searchParams.get("utm_source"),"game_share");assert.equal(u.searchParams.get("utm_medium"),"friend");
 assert.deepEqual(readStageLink("parking",u.search,{driftCount:10}),{mode:"drift",stage:7,vehicle:null});
 assert.equal(readStageLink("parking","?challenge=1&mode=drift&stage=11",{driftCount:10}),null);
 const filtered=new URL(markShareUrl("https://semicolonxss.github.io/Formwheel/grid.html?stage=2&challenge=1&room=private&uid=private&token=private&utm_source=chatgpt#private"));
 assert.equal(filtered.searchParams.get("stage"),"2");assert.equal(filtered.searchParams.get("utm_source"),"game_share");
 for(const key of ["room","uid","token"])assert.equal(filtered.searchParams.has(key),false);assert.equal(filtered.hash,"");
 assert.equal(markShareUrl(null),null);assert.equal(markShareUrl("https://example.com/"),null);
});
