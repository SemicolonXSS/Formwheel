// Stable local stage bookmarks. Parameter parsing is strict; URLs have no account
// IDs, private room codes, scores, storage tokens or arbitrary destinations.
const BASE='https://semicolonxss.github.io/Formwheel/';
const integer=(s,min,max)=>typeof s==='string'&&/^(0|[1-9]\d{0,3})$/.test(s)&&Number(s)>=min&&Number(s)<=max?Number(s):null;
export function markShareUrl(value){
 if(!value)return null;
 try{const u=new URL(value,BASE);if(u.origin!==new URL(BASE).origin||!u.pathname.startsWith("/Formwheel/"))return null;
  const out=new URL(u.pathname,BASE);for(const key of ["stage","level","mode","vehicle","challenge"]){if(u.searchParams.getAll(key).length===1){const val=u.searchParams.get(key);if(/^[a-z0-9-]{1,24}$/i.test(val))out.searchParams.set(key,val)}}
  out.searchParams.set("utm_source","game_share");out.searchParams.set("utm_medium","friend");return out.href;
 }catch{return null}
}
export function buildStageLink(game,{stage,mode='stage',vehicle}={}){
 if(!Number.isInteger(stage))return null;
 let u;
 if(game==='grid'&&stage>=1&&stage<=1000){u=new URL('grid.html',BASE);u.searchParams.set('stage',String(stage));}
 else if(game==='orbit'&&stage>=0&&stage<=1000){u=new URL('dual-orbit.html',BASE);u.searchParams.set('level',String(stage));}
 else if(game==='parking'&&stage>=1&&stage<=1000&&['stage','shift','drift'].includes(mode)){u=new URL('parking.html',BASE);u.searchParams.set('mode',mode);u.searchParams.set('stage',String(stage));if(mode==='stage'&&Number.isInteger(vehicle)&&vehicle>=0&&vehicle<=1000)u.searchParams.set('vehicle',String(vehicle));}
 else return null;
 u.searchParams.set('challenge','1');return markShareUrl(u.href);
}
export function readStageLink(game,search,{stageCount=0,shiftCount=0,driftCount=10,vehicleCount=0}={}){
 const p=new URLSearchParams(search);if(p.getAll('challenge').length!==1||p.get('challenge')!=='1'||p.has('genesis')||p.has('room'))return null;
 const only=k=>p.getAll(k).length===1?p.get(k):null;
 if(game==='grid'){const stage=integer(only('stage'),1,stageCount);return stage===null?null:{stage}}
 if(game==='orbit'){const stage=integer(only('level'),0,stageCount-1);return stage===null?null:{stage}}
 if(game==='parking'){const mode=only('mode'),stage=integer(only('stage'),1,mode==='shift'?shiftCount:mode==='drift'?driftCount:stageCount);if(!['stage','shift','drift'].includes(mode)||stage===null)return null;const vehicle=p.has('vehicle')?integer(only('vehicle'),0,vehicleCount-1):null;if(p.has('vehicle')&&(mode!=='stage'||vehicle===null))return null;return {mode,stage,vehicle}}
 return null;
}
export async function shareStageLink(url,status){
 url=markShareUrl(url);
 if(!url){status('공유 가능한 스테이지를 먼저 선택하세요.');return}
 try{
  if(navigator.share){await navigator.share({title:'Formwheel 스테이지 도전',url});status('공유 메뉴를 열었어요.');return}
  if(navigator.clipboard&&isSecureContext){await navigator.clipboard.writeText(url);status('도전 링크를 복사했어요!');return}
 }catch(e){if(e?.name==='AbortError'){status('공유 취소');return}}
 window.prompt('이 도전 링크를 복사하세요.',url);status('주소를 확인하세요.');
}
