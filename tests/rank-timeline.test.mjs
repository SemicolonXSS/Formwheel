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
