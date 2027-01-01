import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dayKey} from '../shared/rank-market-core.mjs';
import {SEASON,processAccount,valuation,buildLeaderboard,validRequest,TRADE_LIMIT,migrateApprovedPractice} from '../shared/predict-ranked-core.mjs';
const now=Date.UTC(2026,11,27,10),alias='P-ABCDEF123456',other='P-000000000001';
const market=(at=now,rank=10,model=4,lifecycle)=>({at,day:dayKey(at),model,rows:[{id:'grid',name:'Grid',rank,serverKnown:true},{id:'escape',name:'Escape',rank:1,serverKnown:true}],lifecycle});
const req=(seq,kind,projectId='',stake=0,createdAt=now)=>({seq,kind,projectId,stake,createdAt});
const apply=(account,request,quote=market(),time=now,id=alias)=>processAccount({...account,request},{market:quote,now:time,alias:id});
const join=(id=alias)=>apply({},req(1,'join'),null,now,id);
test('official join only initializes once; leave/rejoin retains wallet and alias; local imports not accepted',()=>{
 let a=join();assert.equal(a.ledger.cash,10000);assert.equal(a.ledger.alias,alias);assert.equal(a.ledger.season,SEASON);
 a=apply(a,req(2,'leave'));assert.equal(a.ledger.active,false);
 assert.equal(buildLeaderboard({uid:a},market(),now).rows.length,0);
 a=apply(a,req(3,'join'));assert.equal(a.ledger.cash,10000);assert.equal(a.ledger.alias,alias);
 const forged=apply({}, {...req(1,'join'),cash:99999999});assert.equal(forged.receipt.status,'rejected');assert.equal(forged.ledger,undefined);
});
test('KST daily bonus is server-timestamped, once per day, no backfill or duplicate sequence',()=>{
 let a=join(),next=now+3*86400000;
 a=apply(a,req(2,'claim','','',now));assert.equal(a.receipt.status,'rejected');
 a=apply(a,req(3,'claim','',0,next),null,next);assert.equal(a.ledger.cash,11000);
 const retry=processAccount(a,{market:null,now:next,alias});assert.equal(retry,undefined);
 a=apply(a,req(4,'claim','',0,next),null,next);assert.equal(a.ledger.cash,11000);assert.equal(a.receipt.code,'already-claimed');
 a=apply(a,req(4,'claim','',0,next),null,next);assert.equal(a.ledger.cash,11000);assert.equal(a.receipt.status,'rejected');
});
test('actual trusted ranks determine official returns and no client prices/balance can enter',()=>{
 let a=join();a=apply(a,req(2,'buy','grid',10000));assert.equal(a.ledger.cash,0);assert.equal(a.ledger.positions[0].entryRank,10);
 assert.equal(valuation(a.ledger,market(now,8),now),11000);
 a=apply(a,req(3,'buy','escape',300));assert.equal(a.receipt.code,'insufficient-balance');
 a=apply(a,req(4,'sell','grid',0),market(now,8));assert.equal(a.ledger.cash,11000);assert.equal(a.ledger.positions.length,0);
 const bad=apply(a,{...req(5,'buy','grid',100),rank:100});assert.equal(bad.receipt.status,'rejected');assert.equal(bad.ledger.cash,11000);
});
test('top 3 bonus needs verified 24 hours; rank losses can never exceed stake',()=>{
 let a=join();a=apply(a,req(2,'buy','escape',10000));assert.equal(valuation(a.ledger,market(now),now),10000);
 const later=now+86400000;assert.equal(valuation(a.ledger,market(later),later),11500);
 let b=join();b=apply(b,req(2,'buy','grid',10000));assert.equal(valuation(b.ledger,market(now,100),now),0);
});
test('explicit shutdown refunds 95%; a missing quote is not a fabricated ranking',()=>{
 let a=join();a=apply(a,req(2,'buy','grid',10000));
 const q=market();q.rows=q.rows.filter(r=>r.id!=='grid');assert.equal(valuation(a.ledger,q,now),null);
 assert.equal(processAccount(a,{market:q,now,alias}),undefined);
 q.lifecycle={grid:{kind:'retired'}};
 a=processAccount(a,{market:q,now,alias});assert.equal(a.ledger.cash,9500);assert.equal(a.ledger.positions.length,0);
 assert.equal(processAccount(a,{market:q,now,alias}),undefined);
});
test('merge moves original stake, combining verified destination value without duplicate principal',()=>{
 let a=join();a=apply(a,req(2,'buy','grid',4000));a=apply(a,req(3,'buy','escape',4000));
 const q=market();q.rows=q.rows.filter(r=>r.id!=='grid');q.lifecycle={grid:{kind:'merged',targetId:'escape'}};
 a=processAccount(a,{market:q,now,alias});assert.equal(a.ledger.cash,2000);assert.equal(a.ledger.positions.length,1);assert.equal(a.ledger.positions[0].stake,8000);
 assert.equal(valuation(a.ledger,q,now),10000);
});
test('stale market blocks trades; command TTL, one daily limit and expired/future requests are safe',()=>{
 let a=join();a=apply(a,req(2,'buy','grid',1),null);assert.equal(a.receipt.code,'market-unavailable');
 for(let n=0;n<TRADE_LIMIT;n++){a=apply(a,req(3+n,n%2?'sell':'buy','grid',n%2?0:1000));assert.equal(a.receipt.status,'accepted')}
 a=apply(a,req(3+TRADE_LIMIT,'buy','grid',1000));assert.equal(a.receipt.code,'daily-trade-limit');
 assert.equal(validRequest(req(1,'claim','',0,now-2*86400000),1,now),false);
 assert.equal(processAccount({...a,request:req(4+TRADE_LIMIT,'claim','',0,now+1)},{market:null,now,alias}),undefined);
});
test('public board ties by net chips, no private uid or positions and no stale quote ranking',()=>{
 const a=join(alias),b=join(other),c=apply(join('P-FAFFFAFFFAFF'),req(2,'leave'));
 const result=buildLeaderboard({'PRIVATE-UID-1':a,'PRIVATE-UID-2':b,'PRIVATE-UID-3':c},market(),now);
 assert.equal(result.activeCount,2);assert.equal(result.rankedCount,2);assert.deepEqual(result.rows.map(r=>r.rank),[1,1]);
 assert.ok(!JSON.stringify(result).includes('PRIVATE-UID'));assert.ok(!JSON.stringify(result).includes('positions'));assert.deepEqual(Object.keys(result.rows[0]).sort(),['alias','netCents','rank']);
 const stale=buildLeaderboard({uid:a},null,now);assert.equal(stale.status,'quote-unavailable');assert.equal(stale.rows.length,0);
});
test('queued trade is rejected if account banned before processing; public list excludes banned, opt-out still works',()=>{
 let a=join(),b=join(other);
 const result=processAccount({...a,request:req(2,'buy','grid',1000)},{market:market(),now,alias,banned:true});
 assert.equal(result.receipt.code,'banned');assert.equal(result.ledger.cash,10000);
 const board=buildLeaderboard({a:result,b},market(),now,new Set(['a']));assert.deepEqual(board.rows.map(r=>r.alias),[other]);
 const left=processAccount({...result,request:req(3,'leave')},{market:null,now,alias,banned:true});assert.equal(left.ledger.active,false);
});

test('PREDICT can itself be traded using its published canonical catalog rank, never a fabricated row',async()=>{
 const {rankCatalogEntries,marketQuoteForSnapshot}=await import('../scripts/pick-book.mjs');
 const registry=rankCatalogEntries(),self=registry.find(row=>row.route==='/formwheel/predict.html');
 assert.ok(self);assert.equal(registry.filter(row=>row.route===self.route).length,1);
 const day=dayKey(now),snapshot={schema:2,updatedAt:now,projects:{},league:{model:4,day,snapshotAt:now,projects:Object.fromEntries(registry.map(({id})=>[id,{catalogRegistered:true,bonuses:{}}]))},picks:{day,ids:[],totals:{}}};
 const quote=marketQuoteForSnapshot(snapshot),row=quote.rows.find(r=>r.id===self.id);
 assert.equal(row.name,'PREDICT');assert.equal(row.serverKnown,true);
 let a=join();a=apply(a,req(2,'buy',self.id,1000),quote);assert.equal(a.receipt.code,'bought');
 assert.equal(a.ledger.positions[0].entryRank,row.rank);
 a=apply(a,req(3,'sell',self.id,0),quote);assert.equal(a.receipt.code,'sold');assert.equal(a.ledger.cash,10000);
 const unpublished={...quote,rows:quote.rows.filter(r=>r.id!==self.id)};
 a=apply(a,req(4,'buy',self.id,1000),unpublished);assert.equal(a.receipt.status,'rejected');
});

test('public nickname can change and reset after join, preserving stable alias, holdings and chips',()=>{
 let a=join();a=apply(a,req(2,'buy','grid',4000));const before=structuredClone(a.ledger);
 const rename=(seq,nickname)=>({...req(seq,'rename'),nickname});
 for(const invalid of ['A','<script>','person@example.com','010-1234-5678','ADMIN','관리자','P-ABCDEF123456','x'.repeat(21),'   ']){
  const bad=apply(a,rename(3,invalid));assert.equal(bad.receipt.status,'rejected',invalid);assert.deepEqual(bad.ledger,before)
 }
 const banned=processAccount({...a,request:rename(3,'MintPlayer')},{market:null,now,alias,banned:true});assert.equal(banned.receipt.code,'banned');
 a=apply(a,rename(3,'Sem;Colon'),null);assert.equal(a.receipt.code,'renamed');assert.equal(a.ledger.nickname,'Sem;Colon');
 assert.deepEqual({...a.ledger,nickname:undefined},{...before,nickname:undefined});
 const board=buildLeaderboard({PRIVATE_UID:a},market(),now);assert.deepEqual(board.rows[0],{alias,nickname:'Sem;Colon',netCents:10000,rank:1});assert.ok(!JSON.stringify(board).includes('PRIVATE_UID'));
 a=apply(a,rename(4,'민트 플레이어'),null);assert.equal(a.ledger.nickname,'민트 플레이어');
 a=apply(a,rename(5,''),null);assert.equal(a.receipt.code,'renamed');assert.equal(a.ledger.nickname,undefined);assert.equal(buildLeaderboard({a},market(),now).rows[0].nickname,undefined);
 a=apply(a,req(6,'leave'),null);assert.equal(apply(a,rename(7,'MintPlayer'),null).receipt.code,'join-required');
 assert.equal(apply({},rename(1,'MintPlayer'),null).receipt.code,'join-required');
});

test('official minimum is 3 chips, rejects tiny request without changing existing ledger',()=>{let a=join();let previous=structuredClone(a.ledger);a=apply(a,req(2,'buy','grid',299));assert.equal(a.receipt.code,'minimum-buy');assert.deepEqual(a.ledger,previous);a=apply(a,req(3,'buy','grid',300));assert.equal(a.receipt.code,'bought');assert.equal(a.ledger.positions[0].stake,300);assert.equal(a.ledger.cash,9700);});

test('official additional buys retain separate rank bases and settle together without changing other positions',()=>{
 let a=join();a=apply(a,req(2,'buy','grid',3000));a=apply(a,req(3,'buy','grid',2000,now+1),market(now+1,8),now+1);
 assert.equal(a.receipt.code,'bought');assert.equal(a.ledger.cash,5000);assert.deepEqual(a.ledger.positions.map(p=>p.entryRank),[10,8]);assert.equal(a.ledger.tradeCount,2);
 assert.equal(valuation(a.ledger,market(now+2,6),now+2),10800);
 a=apply(a,req(4,'sell','grid',0,now+2),market(now+2,6),now+2);assert.equal(a.receipt.code,'sold');assert.equal(a.ledger.cash,10800);assert.equal(a.ledger.positions.length,0);
 assert.equal(processAccount(a,{market:market(now+2,6),now:now+2,alias}),undefined);
});

test('auction debit is exact, cumulative and nonrefundable; tie keeps earlier owner, only higher total takes it',()=>{
 const q=market();q.rows[0].url='https://semicolonxss.github.io/Formwheel/grid.html';
 q.rows[1].url='https://semicolonxss.github.io/Formwheel/escape.html';
 let a=join(alias),b=join(other);
 a=apply(a,req(2,'auction','grid',5000),q);assert.equal(a.ledger.cash,5000);
 b=apply(b,req(2,'auction','grid',5000,now+1),q,now+1,other);
 const owners=()=>buildLeaderboard({a,b},q,now+3).auctionOwners;
 assert.equal(owners().grid.alias,alias);
 b=apply(b,req(3,'auction','grid',100,now+2),q,now+2,other);assert.equal(owners().grid.alias,other);
 a=apply(a,req(3,'auction','grid',200,now+3),q,now+3);assert.equal(owners().grid.alias,alias);
 assert.equal(a.ledger.auctionBids.grid.cents,5200);assert.equal(b.ledger.auctionBids.grid.cents,5100);
 const bad=apply(a,req(4,'auction','grid',5000,now+3),q,now+3);assert.equal(bad.receipt.code,'insufficient-balance');assert.equal(bad.ledger.cash,4800);
 const fake=apply(a,req(4,'auction','made-up',100,now+3),q,now+3);assert.equal(fake.receipt.code,'trade-unavailable');
 assert.equal(valuation(a.ledger,q,now+3),4800);assert.equal(processAccount(a,{market:q,now:now+3,alias}),undefined);
 a=apply(a,req(4,'auction-cancel','grid',0,now+4),q,now+4);assert.equal(a.ledger.cash,4800);assert.equal(a.ledger.auctionBids.grid,undefined);assert.equal(owners().grid.alias,other);
 assert.ok(!JSON.stringify(owners()).includes('uid'));assert.ok(!JSON.stringify(owners()).includes('auctionBids'));
});
test('auction opt-out and ban hide ownership without erasing prior debit',()=>{
 const q=market();q.rows[0].url='https://semicolonxss.github.io/Formwheel/grid.html';let a=join();
 a=apply(a,req(2,'auction','grid',100),q);
 assert.equal(buildLeaderboard({privateUid:a},q,now,new Set(['privateUid'])).auctionOwners.grid,undefined);
 a=apply(a,req(3,'leave'),q);assert.equal(buildLeaderboard({a},q,now).auctionOwners.grid,undefined);
 a=apply(a,req(4,'join'),q);assert.equal(a.ledger.cash,9900);assert.equal(buildLeaderboard({a},q,now).auctionOwners.grid.cents,100);
});
test('moderation consumes exact intent atomically; cancellation and rename never change cash',async()=>{
 const {moderateAuctionRoot}=await import('../shared/predict-ranked-core.mjs');
 const q=market();let a=apply(join(),req(2,'auction','grid',5000),q);
 let root={accounts:{target:a},auctionModeration:{admin:{request:{seq:1,kind:'rename',alias,projectId:'',nickname:'세미콜론',createdAt:now}}}};
 root=moderateAuctionRoot(root,'admin',now);assert.equal(root.accounts.target.ledger.nickname,'세미콜론');assert.equal(root.accounts.target.ledger.cash,5000);
 assert.equal(moderateAuctionRoot(root,'admin',now),undefined);
 root.auctionModeration.admin.request={seq:2,kind:'cancel',alias,projectId:'grid',nickname:'',createdAt:now};
 root=moderateAuctionRoot(root,'admin',now);assert.equal(root.accounts.target.ledger.auctionBids.grid,undefined);assert.equal(root.accounts.target.ledger.cash,5000);
 assert.equal(root.auctionModeration.admin.seq,2);assert.equal(root.accounts.target.seq,2);
});

test('operator-approved legacy migration replaces prior official wallet, preserves legacy lots and archives former ledger once',()=>{
 const day=dayKey(now),legacyLot={id:'escape',name:'Escape',entryRank:1,stake:1500,model:4,quoteAt:now-86400000,boughtAt:now-86400000,status:'open'};
 const practice={rev:7,updatedAt:now-1000,payload:JSON.stringify({'fw:predict:visits:v1':JSON.stringify({firstDay:day-1,lastDay:day,days:1,lostBonus:0}),'fw:predict:portfolio:v2':JSON.stringify([legacyLot])})};
 const old=apply(join(),req(2,'buy','grid',3000)),approved={...old,legacyMigrationRequest:{rev:7,expectedSeq:2}};
 const migrated=migrateApprovedPractice(approved,practice,{now,market:market()});
 assert.equal(migrated.receipt.code,'legacy-migrated');assert.equal(migrated.ledger.cash,9500);
 assert.deepEqual(migrated.ledger.positions,[legacyLot]);assert.equal(migrated.ledger.alias,old.ledger.alias);assert.equal(migrated.ledger.claimDay,day);
 assert.deepEqual(migrated.ledger.legacyMigration.previousLedger,old.ledger);assert.deepEqual(migrated.ledger.legacyMigration.sourceArchive,practice);
 assert.equal(valuation(migrated.ledger,market(),now),11225);
 assert.equal(migrateApprovedPractice(migrated,practice,{now,market:market()}),undefined);
 assert.equal(migrateApprovedPractice({...migrated,legacyMigrationRequest:{rev:7,expectedSeq:2}},practice,{now,market:market()}).legacyMigrationResult.code,'already-migrated');
 assert.equal(migrateApprovedPractice(approved,{...practice,rev:8},{now,market:market()}).legacyMigrationResult.code,'practice-changed');
 assert.equal(migrateApprovedPractice({...approved,seq:3},practice,{now,market:market()}).legacyMigrationResult.code,'account-changed');
 assert.equal(migrateApprovedPractice({...approved,request:req(3,'buy','grid',300)},practice,{now,market:market()}).legacyMigrationResult.code,'account-changed');
 const updated=apply(migrated,req(3,'auction','grid',300),market());
 assert.equal(updated.ledger.cash,9200);assert.equal(updated.ledger.legacyMigration.rev,7);
 const publicBoard=buildLeaderboard({uid:migrated},market(),now);assert.ok(!JSON.stringify(publicBoard).includes('legacyMigration'));assert.ok(!JSON.stringify(publicBoard).includes('sourceArchive'));
});

test('auction catalogue automatically includes every active canonical Hub project and independent public entry links',async()=>{
 const {auctionCatalogEntries,rankCatalogEntries,hubProjectEntryLinks}=await import('../scripts/pick-book.mjs');
 const {readAuctionCatalog}=await import('../assets/predict-ownership.mjs');
 const {readFileSync}=await import('node:fs');
 const catalog=readAuctionCatalog(auctionCatalogEntries());
 const rankIds=new Set(rankCatalogEntries().map(r=>r.id));
 assert.ok(catalog);assert.deepEqual(catalog.filter(r=>rankIds.has(r.id)).map(r=>r.id).sort(),[...rankIds].sort());
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const links=new Set(hubProjectEntryLinks(html).map(r=>r.name));
 const independent=catalog.filter(r=>!rankIds.has(r.id));
 assert.deepEqual(independent.map(r=>r.name).sort(),[...links].sort());
 for(const name of ['FORM WORLD','FORM REWIND','FORMAPI','FORM AWARDS','PROMOTION ENGINE'])assert.ok(independent.some(r=>r.name===name),name);
 assert.ok(catalog.some(r=>r.name==='FORM GROUP'));assert.ok(catalog.some(r=>r.name==='FORM LAW'));
 assert.ok(!catalog.some(r=>['PROMPT','LOOP','Duck','100120','WINTER FESTIVAL'].includes(r.name)));
 assert.equal(readAuctionCatalog([...catalog,catalog[0]]),null);
 assert.equal(readAuctionCatalog([{id:'fake',name:'Fake',url:'https://example.org/Formwheel/fake.html'}]),null);
 assert.equal(readAuctionCatalog([{id:'fake',name:'Fake',url:'https://someone@semicolonxss.github.io/Formwheel/fake.html'}]),null);
});

test('new Hub cards and marked public entry links register automatically without rank, merger or retired duplicates',async()=>{
 const {auctionCatalogEntries,rankCatalogEntries}=await import('../scripts/pick-book.mjs');
 const {readAuctionCatalog}=await import('../assets/predict-ownership.mjs');
 const {readFileSync}=await import('node:fs');
 const vm=await import('node:vm');
 const source=readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
 const projects=vm.runInNewContext(source.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/)[1]);
 const base='https://semicolonxss.github.io/Formwheel/';
 const active={name:'Synthetic New Card',url:base+'future-card.html'};
 const merged={name:'Synthetic Merge',url:base+'future-merged.html',mergedInto:'Grid'};
 const retired={name:'Synthetic Retired',url:base+'future-retired.html',retired:true};
 const sourceHtml=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const html=sourceHtml+`<a data-fw-project-entry="Synthetic New Link" href="./future-link.html">new</a>
 <a href="./future-link.html" data-fw-project-entry="Synthetic New Link" title="a > b">duplicate</a>
 <a data-fw-project-entry="Synthetic New Card" href="./future-card.html">card shortcut</a>
 <a data-fw-project-entry="Synthetic Merge" href="./future-merged.html">merged shortcut</a>
 <a data-fw-project-entry="Synthetic Retired" href="./future-retired.html">retired shortcut</a>
 <a data-fw-project-entry="Retired Duck" href="./duck.html">old shortcut</a>
 <a data-fw-project-entry="Grid duplicate" href="./grid.html">normal duplicate</a>
 <a data-fw-project-entry="Old Optical" href="./optical-chaos-v2.html">known legacy id</a>
 <a href="./settings.html">ordinary navigation, not a project</a>
 <!-- <a data-fw-project-entry="Fake Comment" href="./fake-comment.html">ignore</a> -->
 <script>const fake='<a data-fw-project-entry="Fake Script" href="./fake-script.html">ignore</a>';</script>`;
 const original=auctionCatalogEntries();
 const later=readAuctionCatalog(auctionCatalogEntries({projects:[...projects,active,merged,retired],html}));
 assert.ok(later);
 assert.deepEqual(later.filter(r=>original.some(old=>old.id===r.id)),original);
 assert.deepEqual(later.filter(r=>!original.some(old=>old.id===r.id)).map(r=>r.name).sort(),['Synthetic New Card','Synthetic New Link']);
 assert.equal(rankCatalogEntries().some(row=>row.id===later.find(r=>r.name==='Synthetic New Link').id),false);
 assert.throws(()=>auctionCatalogEntries({projects,html:'<a data-fw-project-entry="Unsafe" href="https://example.org/Formwheel/x.html">x</a>'}),/Invalid Hub project URL/);
 assert.throws(()=>auctionCatalogEntries({projects,html:'<a data-fw-project-entry="Unsafe" href="https://someone@semicolonxss.github.io/Formwheel/x.html">x</a>'}),/Invalid Hub project URL/);
 assert.throws(()=>auctionCatalogEntries({projects,html:'<a data-fw-project-entry="Missing">x</a>'}),/Invalid Hub project link/);
});

test('new Hub project accepted for auction before it has any stock rank; untrusted IDs and stock remain rejected',async()=>{
 const {readAuctionOwners}=await import('../assets/predict-ownership.mjs');
 const fresh={id:'new-hub-project',name:'New Hub Project',url:'https://semicolonxss.github.io/Formwheel/new-project.html'};
 const catalog=[{id:'grid',name:'Grid',url:'https://semicolonxss.github.io/Formwheel/grid.html'},fresh];
 let a=join();
 a=processAccount({...a,request:req(2,'auction',fresh.id,123)},{market:null,auctionCatalog:catalog,now,alias});
 assert.equal(a.receipt.code,'auction-bid');assert.equal(a.ledger.cash,9877);
 const board=buildLeaderboard({privateUid:a},null,now,new Set(),{},catalog);
 assert.equal(board.status,'quote-unavailable');assert.equal(board.rankedCount,0);
 assert.equal(board.auctionCatalogVersion,1);assert.deepEqual(board.auctionCatalog,catalog);
 assert.equal(readAuctionOwners(board)[fresh.id].cents,123);
 assert.ok(!JSON.stringify(board).includes('privateUid'));
 for(const [kind,id,expected] of [['auction','not-in-hub','trade-unavailable'],['buy',fresh.id,'market-unavailable']]){
  const rejected=processAccount({...a,request:req(3,kind,id,300)},{market:null,auctionCatalog:catalog,now,alias});
  assert.equal(rejected.receipt.code,expected);assert.equal(rejected.ledger.cash,9877);
 }
 const withoutNew=buildLeaderboard({a},null,now,new Set(),board.auctionOwners,catalog.slice(0,1));
 assert.equal(withoutNew.auctionOwners[fresh.id],undefined);assert.equal(a.ledger.auctionBids[fresh.id].cents,123);
});
