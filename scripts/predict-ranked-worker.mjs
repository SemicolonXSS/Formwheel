import {randomBytes} from 'node:crypto';
import {currentPublishedMarket} from '../shared/rank-market-core.mjs';
import {RANKED_PATH,processAccount,buildLeaderboard,MOD_PATH,moderateAuctionRoot,migrateApprovedPractice} from '../shared/predict-ranked-core.mjs';

import {auctionCatalogEntries} from './pick-book.mjs';
import {readAuctionCatalog} from '../assets/predict-ownership.mjs';
export async function syncPredictRanked(db,now=Date.now()){
 const auctionCatalog=readAuctionCatalog(auctionCatalogEntries());
 if(!auctionCatalog)throw Error('Invalid canonical Hub auction catalog');
 const root=db.ref(RANKED_PATH),accountRef=root.child('accounts');
 const isBanned=async uid=>(await db.ref('formwheelV2/bans').child(uid).get()).exists();
 const market=currentPublishedMarket((await db.ref('formwheelV2/publicVisitorCounts/formRank').get()).val(),now);
 const initial=(await accountRef.get()).val()||{},uids=Object.keys(initial).filter(uid=>uid.length<=128);
 // Process queued requests in timestamp order; one command per account, fair bounded batches.
 const pending=uids.filter(uid=>initial[uid]?.request).sort((a,b)=>(initial[a].request.createdAt??0)-(initial[b].request.createdAt??0)).slice(0,150);
 const pendingSet=new Set(pending);
 const migrations=uids.filter(uid=>initial[uid]?.legacyMigrationRequest).slice(0,30);const migrationSet=new Set(migrations);
 const lifecycle=uids.filter(uid=>{try{return !pendingSet.has(uid)&&!initial[uid]?.request&&initial[uid]?.ledger&&market&&processAccount(initial[uid],{market,auctionCatalog,now,alias:null})!==undefined}catch{return false}});
 const work=[...migrations,...pending.filter(uid=>!migrationSet.has(uid)),...lifecycle.filter(uid=>!migrationSet.has(uid))].slice(0,300);
 let processed=0;
 for(let i=0;i<work.length;i+=8)await Promise.all(work.slice(i,i+8).map(async uid=>{
  const alias='P-'+randomBytes(6).toString('hex').toUpperCase();
  const account=accountRef.child(uid),banned=await isBanned(uid);
  await account.get(); // Prime authoritative account snapshot; null callback also retries safely.
  const practice=migrationSet.has(uid)?(await db.ref("formwheelV2/predictPracticeV1").child(uid).get()).val():null;
  const tx=await account.transaction(cur=>cur===null?null:cur.legacyMigrationRequest&&migrationSet.has(uid)?migrateApprovedPractice(cur,practice,{market,now,banned}):processAccount(cur,{market,auctionCatalog,now,alias,banned}),undefined,false);
  if(tx.committed)processed++;
 }));
 // Moderator intents can only be created by the verified owner in Rules.
 // The root transaction atomically consumes the intent and changes the target ledger.
 const mods=(await root.child(MOD_PATH).get()).val()||{};
 for(const uid of Object.keys(mods).filter(uid=>mods[uid]?.request).slice(0,5)){
  await root.get();
  await root.transaction(cur=>cur===null?null:moderateAuctionRoot(cur,uid,now),undefined,false);
 }
 const accounts=(await accountRef.get()).val()||{};
 const bannedUids=new Set(),activeIds=Object.keys(accounts).filter(uid=>accounts[uid]?.ledger?.active===true);
 for(let i=0;i<activeIds.length;i+=12)await Promise.all(activeIds.slice(i,i+12).map(async uid=>{if(await isBanned(uid))bannedUids.add(uid)}));
 const boardRef=root.child('publicLeaderboard');
 await boardRef.get();
 const result=await boardRef.transaction(cur=>cur?.updatedAt>=now?undefined:buildLeaderboard(accounts,market,now,bannedUids,cur?.auctionOwners,auctionCatalog),undefined,false);
 const board=result.snapshot.val()||buildLeaderboard(accounts,market,now,bannedUids,{},auctionCatalog);
 // Log only aggregate operational counts, never UIDs, positions, balances or requests.
 console.log(JSON.stringify({predictRankedSync:true,processed,active:board.activeCount,ranked:board.rankedCount,quote:board.status,auctionProjects:auctionCatalog.length}));
 return board;
}
