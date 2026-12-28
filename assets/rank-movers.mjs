import {compareMovers} from '../shared/rank-movers-core.mjs';
const ENDPOINT='https://formwheel-default-rtdb.firebaseio.com/formwheelV2/publicVisitorCounts/formRank.json';
const fmt=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
const timestamp=at=>fmt.format(new Date(at))+' KST';
const signed=n=>n>0?'+'+n.toLocaleString('ko-KR'):n.toLocaleString('ko-KR');
const dialog=document.getElementById('fw-movers-dialog'),status=document.getElementById('fw-movers-status'),body=document.getElementById('fw-movers-body'),range=document.getElementById('fw-movers-range'),metric=document.getElementById('fw-movers-metric'),reload=document.getElementById('fw-movers-refresh');
let data=null,controller=null,expanded=false;
function node(tag,text,cls){const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;}
function list(title,rows,kind){
 const section=node('section',null,'fw-movers-group');section.append(node('h3',`${title} (${rows.length})`));
 if(!rows.length){section.append(node('p','변동 없음','fw-movers-muted'));return section;}
 const ol=node('ol',null,'fw-movers-list');
 for(const row of (expanded?rows:rows.slice(0,10))){const li=node('li',null,'fw-movers-row');const a=node('a',row.name);a.href=row.url;a.target='_blank';a.rel='noopener';
  const ranks=node('span',`${row.previousRank}위 → ${row.rank}위`,'fw-movers-muted');const d=metric.value==='score'?row.scoreChange:row.rankChange;
  const delta=node('strong',`${kind==='up'?'▲':'▼'} ${signed(d)}${metric.value==='score'?'점':'칸'}`,kind==='up'?'fw-movers-up':'fw-movers-down');
  const extra=node('small',metric.value==='score'?`${row.previousScore} → ${row.score}점`:`${row.previousScore} → ${row.score}점 (${signed(row.scoreChange)})`,'fw-movers-muted');li.append(a,delta,ranks,extra);ol.append(li);
 }
 section.append(ol);return section;
}
function render(){
 body.replaceChildren();if(!data){status.textContent='집계 기록 불러오는 중…';return;}
 const result=compareMovers(data,range.value);
 if(result.status==='unavailable'){status.textContent='최신 공식 FormRank 집계를 확인하지 못했어요. 새로고침해 주세요.';return;}
 if(result.status==='pending'){status.textContent='이 비교 구간의 실제 이전 기록이 아직 충분하지 않아요. 다음 서버 집계부터 확인할 수 있어요.';return;}
 status.textContent=`${timestamp(result.baselineAt)} → ${timestamp(result.currentAt)} · ${result.source==='reconstructed'?'전날 신호를 현재 카탈로그로 재계산한 비교':'실제 저장된 공식 집계 비교'}`;
 const summary=node('p',`비교 ${result.compared}개 · 상승 ${result.up.length} · 하락 ${result.down.length} · 유지 ${result.flat.length}`,'fw-movers-summary');body.append(summary);
 const grid=node('div',null,'fw-movers-grid');const asc=metric.value==='score'?result.scoreUp:result.up,desc=metric.value==='score'?result.scoreDown:result.down;
 grid.append(list(metric.value==='score'?'📈 점수 상승':'📈 순위 급등',asc,'up'),list(metric.value==='score'?'📉 점수 하락':'📉 순위 급락',desc,'down'));body.append(grid);
 if(result.newEntries.length)body.append(node('p','비교 제외 (이전 기록 없음): '+result.newEntries.map(r=>`${r.name} ${r.rank}위`).join(', '),'fw-movers-muted'));
 if(result.missing.length)body.append(node('p',`이전 기록에만 존재한 ${result.missing.length}개는 하락으로 계산하지 않았어요.`,'fw-movers-muted'));
 if(!expanded&&(asc.length>10||desc.length>10)){const more=node('button','전체 상승·하락 보기','fw-movers-more');more.type='button';more.addEventListener('click',()=>{expanded=true;render()});body.append(more);}
}
async function load(){
 controller?.abort();controller=new AbortController();const active=controller;const timer=setTimeout(()=>active.abort(),8000);reload.disabled=true;data=null;render();
 try{const response=await fetch(ENDPOINT,{cache:'no-store',credentials:'omit',signal:active.signal});if(!response.ok)throw Error('unavailable');const next=await response.json();if(controller!==active)return;data=next;render();}
 catch{if(controller===active){status.textContent='공식 집계를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';body.replaceChildren();}}
 finally{clearTimeout(timer);if(controller===active)reload.disabled=false;}
}
range.addEventListener('change',()=>{expanded=false;render()});metric.addEventListener('change',()=>{expanded=false;render()});reload.addEventListener('click',load);dialog.addEventListener('close',()=>{controller?.abort();controller=null;reload.disabled=false;});
export async function openRankMovers(){expanded=false;await load();}
