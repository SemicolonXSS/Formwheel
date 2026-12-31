// Read only the public, server-derived PREDICT auction projection.
export const AUCTION_BOARD_URL='https://formwheel-default-rtdb.firebaseio.com/formwheelV2/predictRankedV1/publicLeaderboard.json';
export function routeOf(value){
 try{const url=new URL(value,'https://semicolonxss.github.io/Formwheel/');if(url.origin!=='https://semicolonxss.github.io'||!/^\/Formwheel(?:\/|_[A-Za-z0-9_-]+\/)/i.test(url.pathname))return null;return url.pathname.toLowerCase().replace(/\/index\.html$/,'/').replace(/\/$/,'')}catch{return null}
}
// Validate an authoritative list as an atomic snapshot; reject duplicates and unsafe URLs.
export function readAuctionCatalog(raw){
 if(!Array.isArray(raw)||!raw.length||raw.length>10000)return null;
 const seen=new Set(),routes=new Set(),rows=[];
 for(const row of raw){
  if(!row||typeof row.id!=='string'||!(/^[a-z0-9-]{1,80}$/).test(row.id)||seen.has(row.id)||typeof row.name!=='string'||!row.name.trim()||row.name.length>120||typeof row.url!=='string')return null;
  let url;try{url=new URL(row.url)}catch{return null}
  const route=routeOf(row.url);
  if(url.origin!=='https://semicolonxss.github.io'||url.username||url.password||url.hash||!route||routes.has(route))return null;
  seen.add(row.id);routes.add(route);rows.push({id:row.id,name:row.name,url:row.url});
 }
 return rows;
}
export function readAuctionOwners(board){
 const result=Object.create(null);
 const catalog=board?.auctionCatalogVersion===1?readAuctionCatalog(board.auctionCatalog):null;
 if(board?.auctionVersion!==1||(board.auctionCatalogVersion===1?!catalog:board.status!=='ready')||!board.auctionOwners||typeof board.auctionOwners!=='object'||Array.isArray(board.auctionOwners))return result;
 const registered=catalog?new Map(catalog.map(r=>[r.id,r.url])):null;
 for(const [id,row] of Object.entries(board.auctionOwners)){
  if(registered&&registered.get(id)!==row?.url)continue;
  if(!/^[a-z0-9-]{1,80}$/.test(id)||!row||!/^P-[A-F0-9]{12}$/.test(row.alias)||!routeOf(row.url)||!Number.isSafeInteger(row.cents)||row.cents<=0)continue;
  const nickname=typeof row.nickname==='string'&&/^[A-Za-z0-9가-힣ㄱ-ㅎㅏ-ㅣ_-][A-Za-z0-9가-힣ㄱ-ㅎㅏ-ㅣ_ ;-]{0,18}[A-Za-z0-9가-힣ㄱ-ㅎㅏ-ㅣ_-]$/.test(row.nickname)?row.nickname:'';
  result[id]={alias:row.alias,nickname,cents:row.cents,url:row.url};
 }
 return result;
}
export async function fetchAuctionBoard(){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 try{const r=await fetch(AUCTION_BOARD_URL,{cache:'no-store',credentials:'omit',signal:controller.signal});if(!r.ok)throw Error('auction unavailable');return await r.json()}finally{clearTimeout(timer)}
}
