import {test} from 'node:test';import assert from 'node:assert/strict';
import {practiceStorage,exportPractice,nextPracticeRecord,validatePracticeRecord,MAX_PRACTICE_PAYLOAD} from '../shared/predict-practice-sync.mjs';
import {writeVisits,writeLoan,readLoan,readVisits,visitCredit,borrowChips} from '../shared/rank-market-core.mjs';
const t=Date.UTC(2026,11,28,0);
test('practice snapshot keeps only four existing records, preserves debt and daily credit',()=>{
 const s=practiceStorage();writeVisits(s,visitCredit(null,t));writeLoan(s,borrowChips(readLoan(s),'10',t));
 const payload=exportPractice(s),r=nextPracticeRecord(null,0,payload,t),copy=practiceStorage(validatePracticeRecord(r).payload);
 assert.deepEqual(readLoan(copy),readLoan(s));assert.deepEqual(readVisits(copy),readVisits(s));
 assert.equal(visitCredit(readVisits(copy),t).days,0);assert.equal(visitCredit(readVisits(copy),t+86400000).days,1);
 assert.throws(()=>practiceStorage('{"other":"leak"}'));assert.throws(()=>practiceStorage(' '.repeat(MAX_PRACTICE_PAYLOAD+1)));
});
test('version guard prevents stale device overwrites, duplicate imports, and malformed input',()=>{
 const r=nextPracticeRecord(null,0,'{}',t);assert.equal(r.rev,1);
 assert.equal(nextPracticeRecord(r,0,'{}',t+1),undefined);
 assert.equal(nextPracticeRecord(r,2,'{}',t+1),undefined);
 assert.equal(nextPracticeRecord(r,1,'{}',t+1).rev,2);
 assert.throws(()=>validatePracticeRecord({rev:1,payload:'bad',updatedAt:t}));
 assert.throws(()=>validatePracticeRecord({rev:1,payload:'{}',updatedAt:'invalid'}));
});

import {buyPosition,readPortfolio,writePortfolio,dayKey} from '../shared/rank-market-core.mjs';
test('multi-lot account snapshot round trip retains each cost basis',()=>{
 const s=practiceStorage(),market={at:t,day:dayKey(t),model:4,rows:[{id:"grid",name:"Grid",serverKnown:true,rank:10}]};
 let p=buyPosition([],market,"grid","20",100,t);p=buyPosition(p,{...market,at:t+1,rows:[{...market.rows[0],rank:8}]},"grid","30",100,t+1);
 writePortfolio(s,p);const record=nextPracticeRecord(null,0,s.serialize(),t+1);
 assert.deepEqual(readPortfolio(practiceStorage(validatePracticeRecord(record).payload)),p);
});
