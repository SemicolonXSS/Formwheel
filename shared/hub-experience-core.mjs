import {stayProjectKey} from './form-rank-core.mjs';
const safeObj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
export function readResume(storage,name){
 try{
  if(name==='Grid'){
   const raw=storage.getItem('fw-grid-selected-stage-v1');if(!/^\d+$/.test(raw||''))return null;
   const n=Number(raw);if(!Number.isSafeInteger(n)||n<0||n>=30)return null;
   const legacy=safeObj(JSON.parse(storage.getItem('fw-grid-expedition-v1')||'{}')),runs=safeObj(JSON.parse(storage.getItem('fw-grid-signal-run-v2')||'{}'));
   for(let i=0;i<n;i++){const old=legacy[i],r=runs[i];if(!(Number.isInteger(old)&&old>0)&&!(Number.isInteger(r?.turns)&&r.turns>0&&Number.isInteger(r?.hp)&&r.hp>0&&r.hp<=5))return null;}
   // Grid's own engine validates unlocks; resume link never unlocks anything.
   return {label:'GRID '+(n+1)+'단계 이어하기',url:'./grid.html'};
  }
  if(name==='FORM PARKING'){
   const r=JSON.parse(storage.getItem('fw:hub:resume:parking:v1')||'null');
   if(!r||!['stage','shift'].includes(r.mode)||!Number.isSafeInteger(r.stage)||r.stage<1||r.stage>500)return null;
   return {label:(r.mode==='shift'?'SHIFT ':'PARKING ')+r.stage+'단계 이어하기',url:'./parking.html?mode='+r.mode+'&stage='+r.stage};
  }
 }catch{}return null;
}
function luminance(hex){
 if(typeof hex!=='string'||!/^#[0-9a-f]{6}$/i.test(hex))return null;
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
}
export function contrastRatio(a,b){const x=luminance(a),y=luminance(b);return x===null||y===null?null:(Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
export function paletteAudit(colors){
 const pairs=[['본문/카드','ink','panel'],['본문/배경','ink','bg'],['본문/선택','ink','mint'],['보조 글자/카드','muted','panel'],['강조 글자/카드','accent','panel'],['강조 버튼 글자','accent-on','accent']];
 return pairs.map(([name,fg,bg])=>{const ratio=contrastRatio(colors[fg],colors[bg]);return {name,ratio,pass:ratio!==null&&ratio>=4.5}});
}
// Existing aggregate records only. One visitor counted once; no new raw tracking.
// A recognized nonnegative projectMs key indicates entry registration even before time accumulates.
export function gameEntryAggregate(entries,gameIds){
 const ids=new Set(gameIds),total=entries.length;
 let entered=0,engaged=0;
 for(const [,raw] of entries){const v=safeObj(raw);const ms=Object.entries(safeObj(v.projectMs)).filter(([k,n])=>ids.has(stayProjectKey(k))&&typeof n==='number'&&Number.isFinite(n)&&n>=0);
  const visits=Object.entries(safeObj(v.projectVisits)).some(([k,n])=>ids.has(stayProjectKey(k))&&Number.isSafeInteger(n)&&n>0);
  if(ms.length||visits)entered++;
  if(ms.some(([,n])=>n>=60000))engaged++;
 }
 return {schema:1,recorded:entered>=5?entered:null,engaged:engaged>=5?engaged:null,denominator:total>=5?total:null};
}
export function parseA21Analytics(raw){
 if(!raw||raw.schema!==1||!Number.isSafeInteger(raw.total)||raw.total<5)return null;
 const good=n=>Number.isSafeInteger(n)&&n>=5&&n<=raw.total?n:null;
 const game=raw.gameEntry?.schema===1&&raw.gameEntry.denominator===raw.total?raw.gameEntry:null;
 return {total:raw.total,returning:good(raw.returning),recorded:good(game?.recorded),engaged:good(game?.engaged),updatedAt:Number.isSafeInteger(raw.updatedAt)?raw.updatedAt:null};
}
