import test from 'node:test';import assert from 'node:assert/strict';
import {timelineQuotes,readTimelineQuote,selectTimelineQuote,kstDate,kstMinute,parseKstMinute} from '../shared/rank-timeline-core.mjs';
import {dayKey} from '../shared/rank-market-core.mjs';
const t=Date.UTC(2026,11,28,8,55),day=dayKey(t);
const row=(id,rank,score)=>({id,name:id.toUpperCase(),rank,score,serverKnown:true});
const quote=(at,rows)=>({at,day:dayKey(at),model:4,rows});
test('KST minute parsing independent of browser time zone and strict dates',()=>{
 assert.equal(kstDate(t),'2026-12-28');assert.equal(kstMinute(t),'2026-12-28T17:55');
 assert.equal(parseKstMinute('2026-12-28T17:55'),t);assert.equal(parseKstMinute('2026-02-30T12:00'),null);assert.equal(parseKstMinute('2026-12-28T24:00'),null);
});
test('archive only actually published and preserved compact records; never reconstructed prior',()=>{
 const market=quote(t,[row('a',1,112),row('b',2,111),row('c',2,111)]);
 market.prior=quote(t-86400000,[row('a',5,100)]);
 const start=quote(t-600000,[['a',2,109],['b',1,112]]);
 const recent=quote(t-300000,[['a',1,111],['b',2,110]]);
 const quotes=timelineQuotes({market,movementHistory:{schema:1,start,recent}});
 assert.deepEqual(quotes.map(q=>q.at),[start.at,recent.at,t]);assert.deepEqual(quotes[2].rows[2],['c',2,111,'C']);
 assert.equal(readTimelineQuote(quotes[2]).rows.length,3);
 assert.deepEqual(timelineQuotes({market:{...market,rows:[{...market.rows[0],serverKnown:false}]}}),[]);
});
test('selection never uses future or fabricated dates; tie and names preserved',()=>{
 const a={...quote(t,[['a',2,108,'Alpha'],['b',1,110,'Beta'],['c',1,110,'Charlie']])};
 const b={...quote(t+300000,[['a',1,112,'Alpha'],['b',2,110,'Beta']])};
 const records={[a.at]:a,[b.at]:b,invalid:b};
 assert.equal(selectTimelineQuote(records,t-1),null);
 assert.equal(selectTimelineQuote(records,t+60000).at,t);
 assert.deepEqual(selectTimelineQuote(records,t).rows.map(r=>r.rank),[1,1,2]);
 assert.equal(selectTimelineQuote(records,t+300000).rows[0].name,'Alpha');
 assert.equal(selectTimelineQuote(records,t+86400000),null);
 assert.equal(readTimelineQuote({...a,rows:[['a',0,100,'Alpha']]}),null);
});

test('KST midnight: previous-day actual 23:57 snapshot is eligible for 00:01, never a subsequent quote',()=>{
 const before=Date.UTC(2026,11,28,14,57),after=Date.UTC(2026,11,28,15,4),selected=Date.UTC(2026,11,28,15,1);
 const a=quote(before,[['a',2,108,'Alpha']]),b=quote(after,[['a',1,110,'Alpha']]);
 assert.equal(selectTimelineQuote({[before]:a,[after]:b},selected),null);
 const actual=selectTimelineQuote({[before]:a,[after]:b},selected,true);
 assert.equal(actual.at,before);assert.equal(actual.rows[0].rank,2);
 assert.equal(selectTimelineQuote({[before]:a},selected+86400000,true),null);
});

import {DAY,HOUR,timelineSamplePlan,projectHistory,compareTimelineRows,uniqueSampleQuotes,createArchiveReader} from '../shared/rank-timeline-analysis.mjs';
test('sampling is bounded to 26 hourly or 32 daily reads and labels the actual start',()=>{
 const end=Date.UTC(2026,11,30,8,37,22),first=end-3*HOUR-6;
 for(const days of [1,7,30]){
  const full=timelineSamplePlan(end,days),partial=timelineSamplePlan(end,days,first);
  assert.ok(full.cutoffs.length<=(days===1?26:days+2));
  assert.equal(partial.cutoffs[0],first);assert.equal(partial.cutoffs.at(-1),end);
  assert.ok(partial.cutoffs.every(at=>at>=first&&at<=end));
  assert.equal(new Set(partial.cutoffs).size,partial.cutoffs.length);
 }
 assert.deepEqual(timelineSamplePlan(end,30,end+1).cutoffs,[]);
 assert.equal(timelineSamplePlan(end,4),null);
});
test('historical comparison preserves IDs, ties, missing records and signed rank/score changes',()=>{
 const a=readTimelineQuote(quote(t,[['a',2,108,'Alpha'],['b',1,110,'Beta'],['retired',2,108,'Retired']]));
 const b=readTimelineQuote(quote(t+600000,[['a',1,115,'Alpha renamed'],['b',2,110,'Beta'],['new',2,110,'New']]));
 const rows=compareTimelineRows(a,b);
 assert.deepEqual(rows.map(r=>r.id),['a','b','new','retired']);
 assert.deepEqual(rows.map(r=>r.rankGain),[1,-1,null,null]);
 assert.deepEqual(rows.map(r=>r.scoreDelta),[7,0,null,null]);
 assert.equal(rows[0].name,'Alpha renamed');assert.equal(rows[2].before,null);
 assert.equal(rows[3].after,null);
 assert.deepEqual(projectHistory([a,b],'new').map(p=>p.row?.rank??null),[null,2]);
});
test('sample dedup excludes outside-interval quotes and previous-day lookup is explicit',async()=>{
 const before=Date.UTC(2026,11,28,14,57),next=before+7*60000,chosen=before+4*60000;
 const q1=quote(before,[['a',2,108,'Alpha']]),q2=quote(next,[['a',1,110,'Alpha']]);
 const calls=[];
 const fetcher=async raw=>{
  const u=new URL(raw),at=Number(JSON.parse(u.searchParams.get('endAt'))),date=u.pathname.split('/').at(-1).replace('.json','');
  assert.equal(u.searchParams.get('orderBy'),'"$key"');assert.equal(u.searchParams.get('limitToLast'),'1');calls.push(raw);
  const q=[q1,q2].filter(q=>q.at<=at&&kstDate(q.at)===date).at(-1);return q?{[q.at]:q}:null;
 };
 const reader=createArchiveReader('https://example.invalid/',fetcher);
 const result=await reader.lookup(chosen,new AbortController().signal);
 assert.equal(result.at,before);assert.equal(calls.length,2);
 assert.equal((await reader.lookup(chosen,new AbortController().signal)).at,before);assert.equal(calls.length,2);
 const plan=timelineSamplePlan(next,1,before);
 const sample=await reader.sample(plan,new AbortController().signal);
 assert.equal(sample.failed,0);assert.deepEqual(sample.quotes.map(q=>q.at),[before,next]);
 assert.deepEqual(uniqueSampleQuotes([readTimelineQuote(q1),readTimelineQuote(q1),readTimelineQuote(q2)],{from:before+1,end:next}).map(q=>q.at),[next]);
 assert.equal(await reader.lookup(before-DAY,new AbortController().signal,before),null);
});
