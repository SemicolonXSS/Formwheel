// FORM RANK MARKET: personal forecasting challenge, not a wallet or exchange.
// Public aggregate snapshots only. No requests, authentication, or server mutations.
export const STORAGE_KEY="fw:predict:predictions:v1";
export const VISIT_KEY="fw:predict:visits:v1";
export const STARTING_BALANCE=100, DAILY_VISIT_POINTS=10;
export const DAY_MS=86400000, KST_OFFSET=9*3600000;
export const MAX_DAILY=5, CORRECT_POINTS=100, LOCK_BEFORE_MS=30*60000;
export const dayKey=at=>Math.floor((at+KST_OFFSET)/DAY_MS);
export const dayLabel=day=>new Date(day*DAY_MS).toISOString().slice(0,10);
export const closingAt=day=>(day+1)*DAY_MS-KST_OFFSET;
const validDay=d=>Number.isSafeInteger(d)&&d>=0&&d<100000;
export function readVisits(storage){
 const raw=storage.getItem(VISIT_KEY);if(raw===null)return null;
 const v=JSON.parse(raw);
 if(!v||!validDay(v.firstDay)||!validDay(v.lastDay)||v.firstDay>v.lastDay||!Number.isSafeInteger(v.days)||v.days<0||v.days>v.lastDay-v.firstDay)throw Error("invalid visits");
 return v;
}
export function visitCredit(profile,now=Date.now()){
 const day=dayKey(now);
 if(!profile)return {firstDay:day,lastDay:day,days:0};
 if(day<=profile.lastDay)return profile;
 return {...profile,lastDay:day,days:profile.days+1};
}
export function writeVisits(storage,profile){storage.setItem(VISIT_KEY,JSON.stringify(profile));}
const validTimestamp=t=>Number.isSafeInteger(t)&&t>=0;
const validScore=n=>Number.isFinite(n)&&n>=0&&n<=100000&&Math.round(n*100)/100===n;
const validRank=n=>Number.isSafeInteger(n)&&n>=1&&n<=100000;
const validValue=(n,metric)=>metric==="score"?validScore(n):validRank(n);
const validId=id=>typeof id==="string"&&/^[a-z0-9-]{1,80}$/.test(id);
const statusSet=new Set(["pending","correct","wrong","tie","void"]);
const validForecast=f=>f&&validId(f.id)&&typeof f.name==="string"&&f.name.length>0&&f.name.length<=120&&
 validDay(f.day)&&Number.isSafeInteger(f.model)&&f.model>=2&&f.model<=4&&
 (f.metric==="score"||f.metric==="rank")&&(["up","down"].includes(f.direction))&&
 validValue(f.baseline,f.metric)&&validTimestamp(f.quoteAt)&&dayKey(f.quoteAt)===f.day&&
 validTimestamp(f.savedAt)&&dayKey(f.savedAt)===f.day&&f.savedAt<closingAt(f.day)-LOCK_BEFORE_MS&&
 statusSet.has(f.status)&&(f.status==="pending"||f.status==="void"||validValue(f.final,f.metric));
export function readForecasts(storage){
 const raw=storage.getItem(STORAGE_KEY);
 if(raw===null)return [];
 const data=JSON.parse(raw);
 if(!Array.isArray(data)||data.length>10000||!data.every(validForecast))throw Error("invalid forecasts");
 const seen=new Set(),daily=new Map();
 for(const f of data){
  const key=f.day+":"+f.id;
  if(seen.has(key))throw Error("duplicate forecast");
  seen.add(key);daily.set(f.day,(daily.get(f.day)||0)+1);
  if(daily.get(f.day)>MAX_DAILY)throw Error("too many forecasts");
 }
 return data;
}
export function writeForecasts(storage,rows){storage.setItem(STORAGE_KEY,JSON.stringify(rows));}
function fresh(market,now){
 return market&&validTimestamp(market.at)&&market.at<=now+60000&&now-market.at<=3600000&&
  validDay(market.day)&&dayKey(now)===market.day&&dayKey(market.at)===market.day&&[2,3,4].includes(market.model)&&Array.isArray(market.rows);
}
export function placeForecast(rows,market,id,metric,direction,now=Date.now()){
 if(!fresh(market,now))throw Error("최신 공식 집계를 기다려 주세요.");
 if(rows.length>=10000)throw Error("이 브라우저의 예측 기록 한도에 도달했어요.");
 if(now>=closingAt(market.day)-LOCK_BEFORE_MS)throw Error("오늘 예측은 23:30에 마감됐어요.");
 if(rows.some(f=>f.day===market.day&&f.id===id))throw Error("이 프로젝트는 오늘 이미 예측했어요.");
 if(rows.filter(f=>f.day===market.day).length>=MAX_DAILY)throw Error("오늘 예측 5개를 모두 사용했어요.");
 const row=market.rows.find(r=>r.id===id&&r.serverKnown);
 if(!row||!["score","rank"].includes(metric)||!["up","down"].includes(direction))throw Error("예측할 프로젝트와 방향을 선택해 주세요.");
 const forecast={id:row.id,name:row.name,day:market.day,model:market.model,metric,direction,
  baseline:row[metric],quoteAt:market.at,savedAt:now,status:"pending"};
 if(!validForecast(forecast))throw Error("공식 점수를 확인할 수 없어요.");
 return [...rows,forecast];
}
// Resolve only against the actual closing aggregate of the prediction's KST day.
// If the browser misses the single published historical day, void rather than
// pretending the newest score is the historical closing score.
export function settleForecasts(rows,market,now=Date.now()){
 if(!fresh(market,now))return rows;
 let changed=false;
 const next=rows.map(f=>{
  if(f.status!=="pending"||f.day>=market.day)return f;
  let final=null,valid=false;
  const prior=market.prior;
  if(prior?.day===f.day&&prior?.model===f.model&&validTimestamp(prior.at)&&prior.at>f.quoteAt&&dayKey(prior.at)===f.day){
   const quote=prior.rows?.find(r=>r.id===f.id&&r.serverKnown);
   final=quote?.[f.metric];
   valid=validValue(final,f.metric);
  }
  changed=true;
  if(!valid)return {...f,status:"void"};
  const change=f.metric==="rank"?f.baseline-final:Math.round((final-f.baseline)*100)/100;
  return {...f,final,status:change===0?"tie":(change>0)===(f.direction==="up")?"correct":"wrong",closedAt:prior.at};
 });
 return changed?next:rows;
}
export function summary(rows,profile=null){
 const completed=rows.filter(f=>["correct","wrong","tie"].includes(f.status));
 const hits=completed.filter(f=>f.status==="correct").length;
 const decided=completed.filter(f=>f.status!=="tie").length;
 return {points:STARTING_BALANCE+(profile?.days||0)*DAILY_VISIT_POINTS+hits*CORRECT_POINTS,hits,decided,accuracy:decided?Math.round(100*hits/decided):null,pending:rows.filter(f=>f.status==="pending").length};
}
