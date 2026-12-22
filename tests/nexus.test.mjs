import test from 'node:test';
import assert from 'node:assert/strict';
import {records,state,sync,fuse,balance,summary,rankSignal,categories} from '../assets/nexus-core.mjs';
import rank from '../functions/nexus-rank.cjs';
const makeStorage=(data={})=>({getItem:k=>data[k]??null,key:i=>Object.keys(data)[i],length:Object.keys(data).length});
const fixture={
 'fw-polyrhythm-best':'40','formwheel.afterbeat.records.v2':JSON.stringify({'0:1':{score:1000,accuracy:80}}),
 'fw_reflex_solo_history_v1':JSON.stringify([{rounds:3,success:3,avg:240}]),
 'fw-optical-progress-v1':'[0,0,1]', 'formwheel-pvp-rush-tier-v1':'3','escape.best.9':'9',
 'ruletory-v1':JSON.stringify({r:{ore:25},cells:[{type:'miner'},{type:'storage'},...Array(106).fill({type:'empty'})]}),
 'fw-code-language-solved-v1':'["c:0","c:0","java:1"]',
 'fw-edu-math-beta-01':JSON.stringify({solved:Object.fromEntries(Array.from({length:15},(_,i)=>[i,true]))})
};
test('eight real storage adapters and unique completions',()=>{
 assert.deepEqual(records(makeStorage(fixture)),{rhythm:5,reaction:6,logic:2,combat:15,explore:9,production:5,tech:2,knowledge:3});
});
test('empty, malformed and blocked storage earn nothing',()=>{
 const zero=Object.fromEntries(categories.map(c=>[c.id,0]));
 assert.deepEqual(records(makeStorage()),zero);
 assert.deepEqual(records(makeStorage({'fw-polyrhythm-best':'Infinity','fw-optical-progress-v1':'broken','fw-code-language-solved-v1':'[1]','fw-edu-math-beta-01':'{"solved":{"a":false}}'})),zero);
});
test('repeated sync and reset cannot re-award previous milestones',()=>{
 const s=sync(state(null),records(makeStorage(fixture)));assert.deepEqual(sync(s,records(makeStorage(fixture))),s);assert.deepEqual(sync(s,records(makeStorage())),s);
});
test('fusion is bounded and no negative balance',()=>{
 let s=sync(state(null),{rhythm:6,reaction:3});s=fuse(s,0);assert.equal(balance(s,'reaction'),0);assert.equal(fuse(s,0),null);assert.equal(summary(s).cores,1);
 assert.equal(state({earned:{rhythm:3,reaction:3},fusion:{0:99}}).fusion[0],1);
});
test('rank snapshot freshness and community categories',()=>{
 const now=Date.UTC(2026,11,19,10),day=rank.dayAt(now);
 let data={schema:2,updatedAt:now,league:{day,model:2,projects:{polyrhythm:{activityQualified:true,points:{weekUsers:10}},afterbeat:{activityQualified:true},edu:{activityQualified:true,points:{weekUsers:18}}}}};
 assert.equal(rankSignal(data,now).progress,2);
 assert.equal(rankSignal(data,now+3600001),null);
 assert.equal(rankSignal({...data,updatedAt:now+61000},now),null);
});
test('server participation ignores remaining days, duplicates and malformed records',()=>{
 const now=Date.UTC(2026,11,19,10),day=rank.dayAt(now),row={engaged:true,count:1,lastAt:now};
 assert.equal(rank.scoreActivity({polyrhythm:{[day]:row},afterbeat:{[day]:row},edu:{[day]:row},code:{[day]:{...row,count:999}},pvp:{[day+1]:row}},day),2);
});

test('model 3 supports extended weekly points while model 2 stays compatible',()=>{
 const now=Date.UTC(2026,11,19,10),day=rank.dayAt(now);
 const snapshot=model=>({schema:2,updatedAt:now,league:{day,model,projects:{polyrhythm:{activityQualified:true,points:{weekUsers:22}},edu:{activityQualified:true,points:{weekUsers:999}}}}});
 assert.equal(rankSignal(snapshot(3),now).rows.find(r=>r.key==='polyrhythm').weekPoints,22);
 assert.equal(rankSignal(snapshot(2),now).rows.find(r=>r.key==='polyrhythm').weekPoints,null);
 assert.equal(rankSignal(snapshot(3),now).rows.find(r=>r.key==='edu').weekPoints,null);
});

test('model 4 supports hundredth-point weekly extensions',()=>{
 const now=Date.UTC(2026,11,19,10),day=rank.dayAt(now);
 const snapshot=(model,value)=>({schema:2,updatedAt:now,league:{day,model,projects:{polyrhythm:{activityQualified:true,points:{weekUsers:value}}}}});
 assert.equal(rankSignal(snapshot(4,19.29),now).rows.find(r=>r.key==='polyrhythm').weekPoints,19.29);
 assert.equal(rankSignal(snapshot(4,19.291),now).rows.find(r=>r.key==='polyrhythm').weekPoints,null);
 assert.equal(rankSignal(snapshot(3,19.29),now).rows.find(r=>r.key==='polyrhythm').weekPoints,null);
});
