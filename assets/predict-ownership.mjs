// Read only the public, server-derived PREDICT auction projection.
export const AUCTION_BOARD_URL='https://formwheel-default-rtdb.firebaseio.com/formwheelV2/predictRankedV1/publicLeaderboard.json';
export function routeOf(value){
 try{const url=new URL(value,'https://semicolonxss.github.io/Formwheel/');if(url.origin!=='https://semicolonxss.github.io'||!/^\/Formwheel(?:\/|_[A-Za-z0-9_-]+\/)/i.test(url.pathname))return null;return url.pathname.toLowerCase().replace(/\/index\.html$/,'/').replace(/\/$/,'')}catch{return null}
}
export function readAuctionOwners(board){
 const result=Object.create(null);
 if(board?.auctionVersion!==1||board.status!=='ready'||!board.auctionOwners||typeof board.auctionOwners!=='object'||Array.isArray(board.auctionOwners))return result;
 for(const [id,row] of Object.entries(board.auctionOwners)){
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
