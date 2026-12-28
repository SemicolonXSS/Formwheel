import {mountRankTimelineAnalysis} from './rank-timeline-analysis-ui.mjs';
import {kstDate,kstMinute,parseKstMinute,selectTimelineQuote,timelineQuotes} from '../shared/rank-timeline-core.mjs';
const BASE='https://formwheel-default-rtdb.firebaseio.com/formwheelV2/publicVisitorCounts/';
const ARCHIVE=BASE+'formRankTimelineV1/';
const stamp=at=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date(at));
const dialog=document.getElementById('fw-movers-dialog'),status=document.getElementById('fw-movers-status'),body=document.getElementById('fw-movers-body'),input=document.getElementById('fw-timeline-at'),lookup=document.getElementById('fw-movers-refresh'),latest=document.getElementById('fw-timeline-latest'),hint=document.getElementById('fw-timeline-hint');
let controller=null;
function node(tag,text,cls){const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;}
const fetchJson=async(url,signal)=>{const r=await fetch(url,{cache:'no-store',credentials:'omit',signal});if(!r.ok)throw Error('unavailable');return r.json()};
const analysis=mountRankTimelineAnalysis({dialog,body,status,hint,lookup,archive:ARCHIVE,fetchJson});
function render(quote,requested){
 analysis.observe(quote);
 body.replaceChildren();
 if(!quote){status.textContent='선택한 날짜와 전날에 해당 시각 이전의 저장 순위가 없어요. 다른 시간을 선택해 주세요.';return;}
 status.textContent='실제 집계: '+stamp(quote.at)+' KST · '+quote.rows.length+'개 프로젝트'+(kstDate(quote.at)!==kstDate(requested)?' · 전날 마지막 실제 기록':requested>quote.at?' · 선택 시각 이전 마지막 기록':'');
 const table=node('table',null,'fw-timeline-table'),head=node('thead'),tr=node('tr');
 for(const label of ['순위','프로젝트','FormRank 점수']){const th=node('th',label);th.scope='col';tr.append(th)}
 head.append(tr);table.append(head);const tbody=node('tbody');
 for(const r of quote.rows){const row=node('tr');row.append(node('td',r.rank+'위'),node('td',r.name),node('td',r.score.toLocaleString('ko-KR',{maximumFractionDigits:2})+'점'));tbody.append(row)}
 table.append(tbody);body.append(table);
}
async function load(useLatest=false){
 controller?.abort();const active=new AbortController();controller=active;
 const now=Date.now();input.max=kstMinute(now);
 const minute=parseKstMinute(input.value);
 const at=useLatest?now:minute==null||minute>now?null:Math.min(now,minute+59999);
 body.replaceChildren();
 if(at==null||at>now){lookup.disabled=latest.disabled=false;status.textContent='현재 시각 이전의 올바른 날짜와 시간을 선택해 주세요.';return}
 const timer=setTimeout(()=>active.abort(),10000);lookup.disabled=latest.disabled=true;status.textContent='실제 순위 기록 불러오는 중…';
 try{
  const query=new URLSearchParams({orderBy:'"$key"',endAt:JSON.stringify(String(at)),limitToLast:'1'});
  const [history,meta]=await Promise.allSettled([fetchJson(ARCHIVE+'days/'+kstDate(at)+'.json?'+query,active.signal),fetchJson(ARCHIVE+'meta.json',active.signal)]);
  if(controller!==active)return;
  if(meta.status==='fulfilled')analysis.updateMeta(meta.value);
  if(meta.status==='fulfilled'&&Number.isSafeInteger(meta.value?.firstAt))hint.textContent='기록 시작: '+stamp(meta.value.firstAt)+' KST · 약 5분마다 실제 집계 저장 (서버 지연 가능)';
  let quote=history.status==='fulfilled'?selectTimelineQuote(history.value,at):null;
  // In-flight archive delay: also consult already-public actual current/recent/start records,
  // never market.prior (which is a reconstructed quote).
  let publicError=false,liveRows=null;
  if(!quote||useLatest){
   try{const live=await fetchJson(BASE+'formRank.json',active.signal);liveRows=Object.fromEntries(timelineQuotes(live).map(q=>[String(q.at),q]));const candidate=selectTimelineQuote(liveRows,at);if(candidate&&(!quote||candidate.at>quote.at))quote=candidate;}
   catch{publicError=true;}
  }
  if(controller!==active)return;
  if(!quote&&history.status==='rejected'){status.textContent='순위 기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';return;}
  // At KST midnight the last real quote may be from the preceding day.
  // Never substitute a previous-day value unless the selected day has no earlier quote.
  if(!quote&&history.status==='fulfilled'&&!(meta.status==='fulfilled'&&Number(meta.value?.firstAt)>at)){
   try{
    const previous=await fetchJson(ARCHIVE+'days/'+kstDate(at-86400000)+'.json?'+query,active.signal);
    const stored=selectTimelineQuote(previous,at,true),livePrevious=selectTimelineQuote(liveRows,at,true);
    quote=livePrevious&&(!stored||livePrevious.at>stored.at)?livePrevious:stored;
   }catch{if(controller===active)status.textContent='전날 순위 기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';return;}
   if(controller!==active)return;
  }
  if(!quote&&publicError&&useLatest){status.textContent='최신 순위 기록을 불러오지 못했어요.';return;}
  if(useLatest&&quote)input.value=kstMinute(quote.at);
  render(quote,at);
 }catch{if(controller===active)status.textContent='순위 기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';}
 finally{clearTimeout(timer);if(controller===active)lookup.disabled=latest.disabled=false;}
}
lookup.addEventListener('click',()=>load());latest.addEventListener('click',()=>load(true));input.addEventListener('change',()=>load());dialog.addEventListener('close',()=>{analysis.close();controller?.abort();controller=null;lookup.disabled=latest.disabled=false});
export async function openRankMovers(){analysis.reset();input.value=kstMinute(Date.now());await load(true)}
