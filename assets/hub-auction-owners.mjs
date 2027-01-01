import {routeOf,readAuctionOwners,fetchAuctionBoard} from './predict-ownership.mjs?v=2';
// Small read-only caption, never changes project links, rank, or event handlers.
export function mountAuctionOwners({root=document.getElementById('cards'),load=fetchAuctionBoard}={}){
 if(!root)return;
 let owners=new Map(),busy=false;
 const style=document.createElement('style');
 style.textContent='.fw-auction-owner{grid-column:1/-1;grid-row:7;display:block;max-width:100%;font:600 11px/1.35 system-ui,sans-serif;opacity:.8;color:inherit;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0;padding:0 10px 5px;pointer-events:none}html[data-fw-hub-layout=list] .fw-auction-owner{grid-row:6;grid-column:2/-1}.fw-auction-owner-entry{display:block;max-width:100%;font:600 10px/1.35 system-ui,sans-serif;opacity:.85;color:inherit;overflow-wrap:anywhere;pointer-events:none;margin-top:3px}';
 document.head.append(style);
 function caption(host,row,cls){
  let label=host.querySelector('.'+cls);
  if(!row){label?.remove();return}
  const value='소유주: '+(row.nickname||row.alias);
  if(!label){label=document.createElement('small');label.className=cls;host.append(label);}
  if(label.textContent!==value){label.textContent=value;label.title=value+' · PREDICT 게임 내 소유권';}
 }
 function render(){
  for(const card of root.querySelectorAll('.card')){
   caption(card,owners.get(routeOf(card.querySelector('.cardBottom a[href]')?.getAttribute('href'))),'fw-auction-owner');
  }
  // Independent public entries use the same virtual ownership projection as
  // cards. Keep their native link behavior and never add a competing control.
  for(const link of document.querySelectorAll('a[data-fw-project-entry][href]')){
   caption(link,owners.get(routeOf(link.getAttribute('href'))),'fw-auction-owner-entry');
  }
 }
 async function refresh(){
  if(busy)return;busy=true;
  try{const board=await load();if(!Number.isSafeInteger(board?.updatedAt)||Date.now()-board.updatedAt>15*60*1000||board.updatedAt>Date.now()+60000)throw Error('stale');
   owners=new Map(Object.values(readAuctionOwners(board)).map(row=>[routeOf(row.url),row]));
  }catch{owners=new Map()}
  finally{busy=false;render()}
 }
 const observer=new MutationObserver(()=>render());observer.observe(root,{childList:true,subtree:true});
 void refresh();const timer=setInterval(()=>{if(!document.hidden)void refresh()},60000);
 const visible=()=>{if(!document.hidden)void refresh()};document.addEventListener('visibilitychange',visible);
 window.addEventListener('pagehide',()=>{clearInterval(timer);observer.disconnect();document.removeEventListener('visibilitychange',visible)},{once:true});
 return {refresh,render};
}
if(typeof document!=='undefined')mountAuctionOwners();
