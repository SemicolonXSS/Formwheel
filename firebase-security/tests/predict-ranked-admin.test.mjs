import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {ref,set,get,serverTimestamp} from 'firebase/database';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getDatabase} from 'firebase-admin/database';
import {dayKey} from '../../shared/rank-market-core.mjs';
import {RANKED_PATH} from '../../shared/predict-ranked-core.mjs';
import {syncPredictRanked} from '../../scripts/predict-ranked-worker.mjs';
const host=process.env.FIREBASE_DATABASE_EMULATOR_HOST,projectId=process.env.GCLOUD_PROJECT||'demo-formwheel';
if(!/^127\.0\.0\.1:\d+$|^localhost:\d+$/.test(host||'')||!projectId.startsWith('demo-'))throw Error('Refusing to run ranked Admin test outside local demo emulator');
const member={email_verified:true,firebase:{sign_in_provider:'google'}};
const uid='ranked-admin-fixture',path=RANKED_PATH+'/accounts/'+uid;
function quote(at,rank){const day=dayKey(at);return {schema:2,updatedAt:at,league:{model:4,day,snapshotAt:at,projects:{grid:{catalogRegistered:true}}},picks:{day},market:{at,day,model:4,rows:[{id:'grid',name:'Grid',description:'Fixture',url:'https://semicolonxss.github.io/Formwheel/grid.html',score:20,rank,serverKnown:true,activityKnown:true,parts:[{label:'test',points:0}]}]}}}
test('actual Firebase Admin worker consumes immutable client queue, published quote, exactly-once transactions and current bans',async()=>{
 const [hostname,port]=host.split(':'),rules=await readFile(process.env.FW_FULL_RULES_PATH||new URL('../database.rules.json',import.meta.url),'utf8');
 const env=await initializeTestEnvironment({projectId,database:{host:hostname,port:Number(port),rules}});
 const app=initializeApp({projectId,databaseURL:'https://'+projectId+'.firebaseio.com'},'predict-ranked-admin-test'),db=getDatabase(app);
 const client=env.authenticatedContext(uid,member).database();
 const marketRef=db.ref('formwheelV2/publicVisitorCounts/formRank'),priorMarket=(await marketRef.get()).val();
 let t=Date.now();
 const nextNow=()=>{t=Math.max(t+1000,Date.now()+200);return t};
 const send=(seq,kind,projectId='',stake=0,nickname)=>assertSucceeds(set(ref(client,path+'/request'),{seq,kind,projectId,stake,createdAt:serverTimestamp(),...(kind==='rename'?{nickname}:{})}));
 try{
  await db.ref(RANKED_PATH).set(null);
  await db.ref('formwheelV2/bans/'+uid).set(null);
  await db.ref('formwheelV2/publicVisitorCounts/formRank').set(quote(t,10));
  await send(1,'join');await syncPredictRanked(db,nextNow());
  let account=(await get(ref(client,path))).val();assert.equal(account.ledger.cash,10000);assert.equal(account.seq,1);assert.equal(account.request,undefined);
  const alias=account.ledger.alias;assert.match(alias,/^P-[A-F0-9]{12}$/);
  await syncPredictRanked(db,nextNow());account=(await get(ref(client,path))).val();assert.equal(account.ledger.cash,10000);
  await send(2,'buy','grid',10000);await syncPredictRanked(db,nextNow());
  account=(await get(ref(client,path))).val();assert.equal(account.ledger.cash,0);assert.equal(account.ledger.positions[0].entryRank,10);
  await db.ref('formwheelV2/publicVisitorCounts/formRank').set(quote(nextNow(),8));
  await send(3,'sell','grid');await syncPredictRanked(db,nextNow());
  account=(await get(ref(client,path))).val();assert.equal(account.ledger.cash,11000);
  let board=(await db.ref(RANKED_PATH+'/publicLeaderboard').get()).val();assert.equal(board.rows[0].netCents,11000);assert.equal(board.rows[0].alias,alias);assert.ok(!JSON.stringify(board).includes(uid));
  await send(4,'rename','',0,'Sem;Colon');await syncPredictRanked(db,nextNow());
  account=(await get(ref(client,path))).val();assert.equal(account.ledger.nickname,'Sem;Colon');assert.equal(account.ledger.cash,11000);assert.equal(account.ledger.alias,alias);
  board=(await db.ref(RANKED_PATH+'/publicLeaderboard').get()).val();assert.equal(board.rows[0].nickname,'Sem;Colon');
  await send(5,'rename','',0,'');await syncPredictRanked(db,nextNow());
  account=(await get(ref(client,path))).val();assert.equal(account.ledger.nickname,undefined);assert.equal(account.ledger.cash,11000);
  // New Hub projects do not wait for a stock quote and auctions keep functioning without that quote.
  await marketRef.set(null);await send(6,'auction','law',5000);await syncPredictRanked(db,nextNow());
  account=(await get(ref(client,path))).val();assert.equal(account.ledger.cash,6000);assert.equal(account.ledger.auctionBids.law.cents,5000);
  board=(await db.ref(RANKED_PATH+'/publicLeaderboard').get()).val();assert.equal(board.auctionOwners.law.alias,alias);assert.equal(board.status,'quote-unavailable');assert.ok(board.auctionCatalog.some(r=>r.id==='law'));
  const admin=env.authenticatedContext('auction-test-admin',{...member,email:'not404spam@gmail.com'}).database();
  const mod=RANKED_PATH+'/auctionModeration/auction-test-admin/request';
  await assertSucceeds(set(ref(admin,mod),{seq:1,kind:'rename',alias,projectId:'',nickname:'AdminChanged',createdAt:serverTimestamp()}));
  await syncPredictRanked(db,nextNow());board=(await db.ref(RANKED_PATH+'/publicLeaderboard').get()).val();assert.equal(board.auctionOwners.law.nickname,'AdminChanged');
  await assertSucceeds(set(ref(admin,mod),{seq:2,kind:'cancel',alias,projectId:'law',nickname:'',createdAt:serverTimestamp()}));
  await syncPredictRanked(db,nextNow());account=(await get(ref(client,path))).val();assert.equal(account.ledger.cash,6000);assert.equal(account.ledger.auctionBids,undefined);
  board=(await db.ref(RANKED_PATH+'/publicLeaderboard').get()).val();assert.equal(board.auctionOwners,undefined);
  // Only a trusted administrator can queue a revision-bound wallet replacement.
  const legacyAt=nextNow(),legacyLot={id:'grid',name:'Grid',entryRank:8,stake:2500,model:4,quoteAt:legacyAt,boughtAt:legacyAt,status:'open'};
  const legacyPath='formwheelV2/predictPracticeV1/'+uid,approval={rev:1,expectedSeq:6};
  await assertFails(set(ref(client,path+'/legacyMigrationRequest'),approval));
  await db.ref(legacyPath).set({rev:1,updatedAt:legacyAt,payload:JSON.stringify({'fw:predict:portfolio:v2':JSON.stringify([legacyLot])})});
  await db.ref(path+'/legacyMigrationRequest').set(approval);
  await db.ref('formwheelV2/publicVisitorCounts/formRank').set(quote(legacyAt,8));
  await syncPredictRanked(db,nextNow());account=(await get(ref(client,path))).val();
  assert.equal(account.ledger.cash,7500);assert.equal(account.ledger.legacyMigration.rev,1);assert.equal(account.ledger.legacyMigration.previousLedger.cash,6000);
  assert.equal(account.ledger.positions[0].stake,2500);assert.equal(account.legacyMigrationRequest,undefined);assert.equal(account.seq,6);
  await syncPredictRanked(db,nextNow());assert.equal((await db.ref(path+'/ledger/cash').get()).val(),7500);
  // Enqueue while eligible, then ban before the trusted worker reads the request.
  await send(7,'buy','grid',1000);await db.ref('formwheelV2/bans/'+uid).set(true);await syncPredictRanked(db,nextNow());
  account=(await get(ref(client,path))).val();assert.equal(account.receipt.code,'banned');assert.equal(account.ledger.cash,7500);
  board=(await db.ref(RANKED_PATH+'/publicLeaderboard').get()).val();assert.equal(board.rankedCount,0);
  await send(8,'leave');await syncPredictRanked(db,nextNow());account=(await get(ref(client,path))).val();assert.equal(account.ledger.active,false);
 }finally{await db.ref('formwheelV2/predictPracticeV1/'+uid).set(null);await db.ref(RANKED_PATH).set(null);await db.ref('formwheelV2/bans/'+uid).set(null);await marketRef.set(priorMarket);await deleteApp(app);await env.cleanup()}
});
