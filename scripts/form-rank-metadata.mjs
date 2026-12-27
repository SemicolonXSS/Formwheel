// Trusted scheduled aggregation only. No project pages, rules or client records are modified.
import { execFileSync } from "node:child_process";
import { ROUTES, dayKey } from "../shared/form-rank-core.mjs";

const validIds=new Set(Object.values(ROUTES));
function git(args){return execFileSync("git",args,{encoding:"utf8",timeout:20000,maxBuffer:8*1024*1024}).trim()}
export function projectUpdates(at,run=git,routes=ROUTES){
 const updates={};
 try{
  // A shallow checkout cannot distinguish old files from the checkout boundary.
  if(run(["rev-parse","--is-shallow-repository"])!=="false")return updates;
  const paths=run(["ls-tree","-r","--name-only","HEAD"]).split("\n");
  const files=new Map(paths.map(path=>[path.toLowerCase(),path]));
  for(const [route,id] of Object.entries(routes)){
   if(!route.startsWith("/formwheel/")||Object.keys(updates).includes(id))continue; // Primary route only; redirects are not updates.
   const relative=route.slice("/formwheel/".length);
   const actual=files.get(relative)||paths.find(path=>path.toLowerCase().startsWith(relative+"/"))?.split("/").slice(0,relative.split("/").length).join("/");
   if(!actual)continue;
   const raw=run(["log","-1","--format=%ct","--",actual]);
   const ms=Number(raw)*1000;
   if(raw&&Number.isSafeInteger(ms)&&ms>0&&ms<=at)updates[id]=Math.max(updates[id]||0,ms);
  }
 }catch{
  // Partial results from verified paths are safe; missing paths are neutral.
 }
 return updates;
}
// Read the latest default-branch commit of allowlisted external public repositories.
export async function externalUpdates(at,current,token,request=fetch,routes=ROUTES){
 const externalRoutes=Object.entries(routes).filter(([route])=>/^\/formwheel_[a-z0-9_-]+$/.test(route));
 const cached=current?.league?.externalCheckedAt;
 if(Number.isSafeInteger(cached)&&cached<=at&&at-cached<3600000){
  const updates={};
  for(const [,id] of externalRoutes){
   const value=current.league.projects?.[id]?.updatedAt;
   if(Number.isSafeInteger(value)&&value>0&&value<=at)updates[id]=value;
  }
  return {updates,checkedAt:cached};
 }
 if(!token)return {updates:{},checkedAt:null};
 const updates={};
 for(let i=0;i<externalRoutes.length;i+=6){
  await Promise.all(externalRoutes.slice(i,i+6).map(async ([route,id])=>{
   try{
    const response=await request("https://api.github.com/repos/SemicolonXSS/"+route.slice(1)+"/commits?per_page=1",{
     headers:{Accept:"application/vnd.github+json",Authorization:"Bearer "+token},
     signal:AbortSignal.timeout(5000)
    });
    if(!response.ok)return;
    const commits=await response.json(),ms=Date.parse(commits?.[0]?.commit?.committer?.date);
    if(Number.isSafeInteger(ms)&&ms>0&&ms<=at)updates[id]=ms;
   }catch{/* An unavailable repository is neutral, not stale. */}
  }));
 }
 return {updates,checkedAt:at};
}
export function liveBonuses(raw,at,routes=ROUTES){
 const ids=new Set(Object.values(routes));
 const counts=new Map();
 for(const sessions of Object.values(raw||{})){
  if(!sessions||typeof sessions!=="object"||Array.isArray(sessions))continue;
  const seen=new Set();
  for(const session of Object.values(sessions)){
   if(!session||typeof session.project!=="string"||!Number.isFinite(session.lastSeen)||session.lastSeen>at+60000||at-session.lastSeen>=300000)continue;
   // Existing presence stores repository names, not Hub subpage IDs. Never attribute Hub users to a game.
   const route="/"+session.project.toLowerCase();
   if(!route.startsWith("/formwheel_"))continue;
   const id=routes[route];
   if(id&&ids.has(id))seen.add(id);
  }
  for(const id of seen)counts.set(id,(counts.get(id)||0)+1);
 }
 // Preserve existing privacy threshold: no public signal for 1–4 users.
 return Object.fromEntries([...counts].filter(([,count])=>count>=5).map(([id,count])=>[id,count>=10?18:count>=6?12:8]));
}
export function mergeLeague(aggregate,updates,live,current,externalCheckedAt=null,catalog=[]){
 const catalogIds=new Set(catalog.map(row=>row.id)),known=new Set([...validIds,...catalogIds]);
 const league=aggregate.league,day=dayKey(aggregate.updatedAt);
 if(Number.isSafeInteger(externalCheckedAt))league.externalCheckedAt=externalCheckedAt;
 for(const [id,updatedAt] of Object.entries(updates||{})){
  if(!known.has(id)||!Number.isSafeInteger(updatedAt)||updatedAt<=0||updatedAt>aggregate.updatedAt)continue;
  (league.projects[id]??={bonuses:{}}).updatedAt=updatedAt;
 }
 for(const [id,bonus] of Object.entries(live||{})){
  if(!known.has(id)||![8,12,18].includes(bonus))continue;
  const row=(league.projects[id]??={bonuses:{}});row.bonuses.live=bonus===8?3:5;(row.points??={}).live=bonus;
 }
 // Register real catalog membership without inventing visitor counts or activity.
 for(const id of catalogIds)(league.projects[id]??={bonuses:{}}).catalogRegistered=true;
 // Store only the most recent completed day's coarse snapshot, with no per-UID data.
 const previous=current?.league?.day===day-1?current.league:current?.league?.previous;
 if(previous?.day===day-1)league.previous={model:previous.model||1,day:previous.day,snapshotAt:previous.snapshotAt||((day*86400000)-9*3600000-1),projects:previous.projects||{}};
 return aggregate;
}
