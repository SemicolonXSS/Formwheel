/**
 * Formwheel public visitor counter synchronizer.
 * Run only in a trusted GitHub Actions environment with FIREBASE_SERVICE_ACCOUNT.
 * Never expose the service account to the browser or commit it to Git.
 */
import { initializeApp, cert, getApps, deleteApp } from "firebase-admin/app";
import { getDatabase, ServerValue } from "firebase-admin/database";
import { getAuth } from "firebase-admin/auth";
import { buildPrivateVisitorEmailIndex,buildPrivateAccountEmailIndex } from "./private-visitor-email-index.mjs";

const json = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!json) throw new Error("Missing FIREBASE_SERVICE_ACCOUNT GitHub Actions secret.");
let serviceAccount;
try { serviceAccount = JSON.parse(json); } catch { throw new Error("FIREBASE_SERVICE_ACCOUNT must contain valid service account JSON."); }
if (serviceAccount.project_id !== "formwheel") throw new Error("Firebase service account project_id does not match formwheel.");
const app = getApps()[0] || initializeApp({
  credential: cert(serviceAccount),
  databaseURL: "https://formwheel-default-rtdb.firebaseio.com",
});
const db = getDatabase(app);
const root = "formwheelV2";
async function publishLiveCount() {
  const checkedAt = Date.now();
  const sessions = await db.ref(root + "/liveHubSessions").get();
  let live = 0;
  sessions.forEach(user => {
    const value = user.val();
    // Ignore malformed user records rather than treating strings or arrays as sessions.
    if (!value || typeof value !== "object" || Array.isArray(value)) return;
    const active = Object.values(value).some(session => {
      if (!session || typeof session !== "object" || Array.isArray(session)) return false;
      const lastSeen = session.lastSeen;
      return typeof lastSeen === "number" &&
        Number.isFinite(lastSeen) &&
        lastSeen <= checkedAt + 60_000 &&
        checkedAt - lastSeen < 5 * 60_000;
    });
    if (active) live++;
  });
  const result = await db.ref(root + "/publicVisitorCounts/live").transaction(current => {
    if (Number(current?.updatedAt) >= checkedAt) return;
    return { count: live, updatedAt: checkedAt };
  }, undefined, false);
  console.log(JSON.stringify({ liveVisitors: live, publishedLive: result.committed }));
}

function coarseAnalytics(entries, checkedAt){
 const daily=Object.create(null),channels=Object.create(null);let repeat=0,engaged=0;
 const kst=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"});
 for(const [,v] of entries){
  if(Number(v.visitCount)>1)repeat++;
  if(Number(v.totalMs)>=60000)engaged++;
  const t=Number(v.firstSeen);
  if(Number.isFinite(t)&&t>0&&t<=checkedAt){const day=kst.format(new Date(t));daily[day]=(daily[day]||0)+1}
  const channel=String(v.firstAttribution?.channel||"untracked").replace(/[^a-z0-9_-]/gi,"").slice(0,32)||"untracked";
  channels[channel]=(channels[channel]||0)+1;
 }
 // Hide small segments to avoid exposing individual visit times or origins.
 const grouped=values=>Object.fromEntries(Object.entries(values).filter(([,count])=>count>=5));
 const countryCounts=new Map();
 const names=new Intl.DisplayNames(["ko"],{type:"region",fallback:"none"});
 let unknown=0;
 for(const [,v] of entries){
  const code=typeof v.firstCountryCode==="string"?v.firstCountryCode.toUpperCase():"";
  if(!/^[A-Z]{2}$/.test(code)||["ZZ","XX","EU","UN","QO"].includes(code)||!names.of(code)){unknown++;continue}
  countryCounts.set(code,(countryCounts.get(code)||0)+1);
 }
 const countries={};let other=0;
 for(const [code,count] of countryCounts){if(count>=5)countries[code]=count;else other+=count}
 if(other>=5)countries.other=other;
 if(unknown>=5)countries.unknown=unknown;
 return {countries,countryCount:Object.keys(countries).filter(k=>/^[A-Z]{2}$/.test(k)).length,total:entries.length,returning:repeat>=5?repeat:null,engaged:engaged>=5?engaged:null,daily:grouped(daily),channels:grouped(channels),updatedAt:checkedAt,schema:1};
}

async function publishUniqueTotal() {
  const checkedAt = Date.now();
  const visitorSnapshot = await db.ref(root + "/visitorStats/uniqueVisitors").get();
  if (!visitorSnapshot.exists()) {
    throw new Error("Visitor records unavailable or empty. Refusing to reset the public count.");
  }
  const entries = [];
  visitorSnapshot.forEach(child => {
    const record = child.val();
    // Arrays are malformed visitor records and must not increase the total.
    if (record && typeof record === "object" && !Array.isArray(record)) entries.push([child.key, record]);
  });
  const actual = entries.length;
  if (!Number.isSafeInteger(actual) || actual < 1) throw new Error("Invalid unique visitor count.");
  const ref = db.ref(root + "/publicVisitorCounts/total");
  const tx = await ref.transaction(current => {
    const previous = Number(current?.count ?? current ?? 0);
    if (!Number.isSafeInteger(previous) || previous < 0) return;
    if (actual <= previous) return;
    return { count: actual, updatedAt: ServerValue.TIMESTAMP };
  }, undefined, false);
  const published = tx.snapshot.val()?.count;
  console.log(JSON.stringify({ uniqueVisitors: actual, publishedCount: published ?? null, increased: tx.committed }));
  // Publish the same anonymous analytics schema as the trusted Hub publisher.
  // Small country segments remain suppressed; no individual records are exposed.
  if (actual >= 5) {
    const aggregate = coarseAnalytics(entries, checkedAt);
    // Existing visitor records only; no new tracking fields or identifiers published.
    try {
      const [{gameCatalogIds},{gameEntryAggregate}]=await Promise.all([import('./pick-book.mjs'),import('../shared/hub-experience-core.mjs')]);
      aggregate.gameEntry=gameEntryAggregate(entries,gameCatalogIds());
    } catch { console.warn('A21 game-entry aggregate unavailable; other public metrics unaffected'); }
    const analyticsTx = await db.ref(root + "/publicVisitorCounts/analytics").transaction(current => {
      if (Number(current?.updatedAt) >= checkedAt) return;
      return aggregate;
    }, undefined, false);
    console.log(JSON.stringify({ publishedAnalytics: analyticsTx.committed, publicCountries: aggregate.countryCount }));
  }
  // Only the existing trusted service account writes this separate, owner-only index.
  // Replace the whole index after a complete lookup so deleted/disabled users disappear.
  // Never emit the lookup data, email addresses, UIDs or underlying Auth errors in CI logs.
  let emailSyncPhase="auth-lookup",registeredAccountSync=false;
  try {
    const auth=getAuth(app);
    let index;
    try{
      index=await buildPrivateAccountEmailIndex(auth,checkedAt);
      registeredAccountSync=true;
    }catch{
      // Keep existing visitor email lookup working if directory enumeration is unavailable.
      // Never log any directory lookup details or publish an incomplete registration list.
      console.warn("Owner-only registered account directory synchronization unavailable; falling back to visitor email lookup.");
      index=await buildPrivateVisitorEmailIndex(entries,auth,checkedAt);
    }
    const privateIndex=JSON.parse(JSON.stringify(index));
    emailSyncPhase="private-index-write";
    const saved=await db.ref(root+"/privateVisitorEmailsV1").transaction(current=>{
      if(Number(current?.updatedAt)>=checkedAt)return;
      return privateIndex;
    },undefined,false);
    console.log(JSON.stringify({privateVisitorEmailSync:saved.committed,privateRegisteredEmailSync:saved.committed&&registeredAccountSync}));
  }catch(error){
    const rawCode=typeof error?.code==="string"?error.code:"";
    const code=/^(auth|database|app)\/[a-z-]+$/.test(rawCode)?rawCode:error?.name==="TypeError"?"type-error":"unclassified";
    console.warn(JSON.stringify({privateVisitorEmailSync:false,phase:emailSyncPhase,code}));
    console.warn("Owner-only visitor email synchronization unavailable; public visitor totals are unaffected.");
  }
}

async function publishFormRank(){
 // Load ranking dependencies only here so their failures cannot stop visitor totals.
 const [{updatePicks,rankCatalogEntries,marketQuoteForSnapshot},{aggregateRank,ROUTES},{projectUpdates,externalUpdates,liveBonuses,mergeLeague},{advanceMovementHistory}]=await Promise.all([
  import("./pick-book.mjs"),
  import("../shared/form-rank-core.mjs"),
  import("./form-rank-metadata.mjs"),
  import("../shared/rank-movers-core.mjs"),
 ]);
 const at=Date.now(),snapshot=await db.ref(root+"/formRankActivity").get();
 const aggregate=aggregateRank(snapshot.val(),at);
 const rankRef=db.ref(root+"/publicVisitorCounts/formRank");
 const currentSnapshot=(await rankRef.get()).val();
 const catalog=rankCatalogEntries(),routes={...ROUTES,...Object.fromEntries(catalog.map(({route,id})=>[route,id]))};
 const external=await externalUpdates(at,currentSnapshot,process.env.GITHUB_TOKEN,fetch,routes);
 const updates={...projectUpdates(at,undefined,routes),...external.updates};
 let live={};
 try{live=liveBonuses((await db.ref(root+"/liveHubSessions").get()).val(),at,routes);}
 catch{console.warn("FORM RANK live signal unavailable; left neutral");}
 await rankRef.transaction(current=>{
  if(Number(current?.updatedAt)>=at)return;
  // Transaction callbacks may retry; do not mutate a reused aggregate.
  const next=mergeLeague(structuredClone(aggregate),updates,live,current,external.checkedAt,catalog);
  next.picks=updatePicks(current?.picks,at,next.league.projects);
  next.market=marketQuoteForSnapshot(next,current?.market);
  if(!next.market||next.market.rows.length!==catalog.length||next.market.rows.some(row=>!row.serverKnown))throw Error("Invalid market publication");
  const movementHistory=advanceMovementHistory(current,next.market);
  if(movementHistory)next.movementHistory=movementHistory;
  return next;
 },undefined,false);
 console.log(JSON.stringify({formRankProjects:Object.keys(aggregate.projects).length,formRankCatalog:catalog.length}));
}
async function retryTransient(label, operation) {
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const reason = [error?.code, error?.message, error?.status].filter(Boolean).join(" ");
      const retryable = /network|timeout|deadline|unavailable|disconnected|reset|econn|etimedout|eai_again|resource_exhausted|429|5\d\d/i.test(reason);
      if (!retryable || attempt === maxAttempts) throw error;
      const delayMs = 1000 * 2 ** (attempt - 1);
      console.warn(`${label} transient failure (attempt ${attempt}/${maxAttempts}); retrying in ${delayMs}ms: ${reason}`);
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
}

try {
  const operations = [
    retryTransient("Live visitor sync", publishLiveCount),
    retryTransient("Unique visitor sync", publishUniqueTotal),
  ];
  if (process.env.FORMRANK_SKIP === "true") {
    console.warn("FORM RANK validation failed or was unavailable; preserving the last published ranking.");
  } else {
    operations.push(retryTransient("FORM RANK sync", publishFormRank));
  }
  const results = await Promise.allSettled(operations);
  for (const result of results) {
    if (result.status === "rejected") console.error(result.reason);
  }
  process.exitCode = results.some(result => result.status === "rejected") ? 1 : 0;
} finally {
  await deleteApp(app);
}
