// Trusted append-only archive of public, already published rankings.
// Runs in the existing Firebase Admin sync job; no user data or client writes.
import {initializeApp,cert,deleteApp} from 'firebase-admin/app';
import {getDatabase} from 'firebase-admin/database';
import {timelineQuotes,kstDate} from '../shared/rank-timeline-core.mjs';
const account=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT||'{}');
if(account.project_id!=='formwheel')throw Error('Incorrect Firebase project');
const app=initializeApp({credential:cert(account),databaseURL:'https://formwheel-default-rtdb.firebaseio.com'});
try{
 const db=getDatabase(app),base='formwheelV2/publicVisitorCounts/';
 const source=(await db.ref(base+'formRank').get()).val(),quotes=timelineQuotes(source);
 if(!quotes.length)throw Error('No validated published FormRank quote');
 const archive=db.ref(base+'formRankTimelineV1');
 const results=await Promise.all(quotes.map(q=>archive.child('days/'+kstDate(q.at)+'/'+q.at)
  .transaction(old=>old==null?q:undefined,undefined,false)));
 const firstAt=quotes[0].at,lastAt=quotes.at(-1).at;
 await archive.child('meta').transaction(old=>({schema:1,firstAt:Math.min(Number(old?.firstAt)||firstAt,firstAt),lastAt:Math.max(Number(old?.lastAt)||lastAt,lastAt)}),undefined,false);
 console.log(JSON.stringify({timelineSnapshots:quotes.length,added:results.filter(r=>r.committed).length,firstAt,lastAt}));
}finally{await deleteApp(app)}
