import {readPublishedMarket,currentPublishedMarket} from "../shared/rank-market-core.mjs?v=9";
import {mountRankMarket} from "./rank-market-page.mjs?v=14";
const root=document.getElementById("predict-root"),catalog=[];
let published=null,inflight=null;
function source(){return currentPublishedMarket(published);}
async function refresh(){
 if(inflight)return inflight;
 inflight=(async()=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const response=await fetch("https://formwheel-default-rtdb.firebaseio.com/formwheelV2/publicVisitorCounts/formRank.json",{signal:controller.signal,cache:"no-store",credentials:"omit"});
   if(!response.ok)throw Error("rank unavailable");
   const next=await response.json(),market=readPublishedMarket(next);
   if(!market)throw Error("rank market publication pending");
   if(!published||next.updatedAt>=published.updatedAt){
    published=next;
    catalog.splice(0,catalog.length,...market.rows.map(({id,name,icon,description,url})=>({id,name,icon,description,url,serverKnown:false})));
   }
   window.dispatchEvent(new Event("fw-picks-loaded"));
   if(!source())throw Error("rank market snapshot stale");
  }finally{clearTimeout(timer);}
 })().finally(()=>{inflight=null});
 return inflight;
}
root.replaceChildren();mountRankMarket({source,catalog,refresh,root});
void import("./predict-leaderboard.mjs?v=8").then(({mountPredictLeaderboard})=>mountPredictLeaderboard({root:root.querySelector(".rm-main"),market:source})).catch(()=>{});
const auto=()=>{if(!document.hidden)void refresh().catch(()=>{});};
auto();setInterval(auto,300000);document.addEventListener("visibilitychange",auto);
