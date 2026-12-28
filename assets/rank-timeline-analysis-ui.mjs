import {kstDate,kstMinute,parseKstMinute} from '../shared/rank-timeline-core.mjs';
import {DAY,timelineSamplePlan,projectHistory,compareTimelineRows,createArchiveReader} from '../shared/rank-timeline-analysis.mjs';
const stamp=at=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date(at))+' KST';
const score=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:2})+'점';
const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el};
const button=(text,id)=>{const el=node('button',text);el.type='button';if(id)el.id=id;return el};
const label=(text,child)=>{const e=node('label',text);e.append(child);return e};
const svgNode=(tag,attrs={},text=null)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!=null)el.textContent=text;return el};
const tableHeader=(table,names)=>{const head=node('thead'),row=node('tr');for(const name of names){const th=node('th',name);th.scope='col';row.append(th)}head.append(row);table.append(head);const tbody=node('tbody');table.append(tbody);return tbody};
export function mountRankTimelineAnalysis({dialog,body,status,hint,lookup,archive,fetchJson}){
 const reader=createArchiveReader(archive,fetchJson);
 const controls=lookup.closest('.fw-movers-controls'),mainHidden=[controls,hint,status,body].filter(Boolean);
 const style=node('style',`
 #fw-movers-dialog .fw-analysis-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px}
 #fw-movers-dialog .fw-analysis-tabs button{flex:1 1 auto;font-size:13px;font-weight:750}
 #fw-movers-dialog .fw-analysis-tabs button[aria-pressed=true]{background:#087f70;color:#fff;border-color:#087f70}
 #fw-movers-dialog .fw-analysis-panel[hidden],#fw-movers-dialog .fw-analysis-list-hidden{display:none!important}
 #fw-movers-dialog .fw-analysis-panel{min-width:0;overflow-wrap:anywhere}
 #fw-movers-dialog .fw-analysis-controls{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px}
 #fw-movers-dialog .fw-analysis-controls label{flex:1 1 160px}
 #fw-movers-dialog .fw-analysis-controls select{min-height:40px;border:1px solid #9cb8b2;border-radius:9px;background:#fff;color:#163d37;padding:7px;max-width:100%;width:100%;font:inherit}
 #fw-movers-dialog .fw-analysis-plot{display:block;width:100%;height:auto;background:#fff;border:1px solid #c7e2dc;border-radius:12px}
 #fw-movers-dialog .fw-analysis-coverage{font-weight:700;color:#275b52}
 #fw-movers-dialog .fw-analysis-table{width:100%;table-layout:fixed;border-collapse:collapse;background:#fff}
 #fw-movers-dialog .fw-analysis-table th,#fw-movers-dialog .fw-analysis-table td{width:auto;padding:8px 5px;vertical-align:top;white-space:normal;overflow-wrap:anywhere;text-align:left}
 #fw-movers-dialog .fw-analysis-table td:first-child{color:#18302d}
 #fw-movers-dialog .fw-analysis-table td:last-child{text-align:left}
 #fw-movers-dialog .fw-analysis-table small{display:block;color:#526762}
 #fw-movers-dialog .fw-analysis-point-list th:first-child{width:55%}
 #fw-movers-dialog .fw-analysis-point-list th:last-child{width:auto}
 #fw-movers-dialog .fw-analysis-compare-table th:first-child{width:32%}
 #fw-movers-dialog .fw-analysis-compare-table th:last-child{width:24%}
 #fw-movers-dialog .fw-analysis-compare-table tbody th{font-size:13px;color:#18302d;font-weight:700;text-align:left}
 #fw-movers-dialog .fw-analysis-compare-table td{font-size:13px}
 #fw-movers-dialog .fw-analysis-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}
 #fw-movers-dialog .fw-analysis-meta p{margin:0;padding:10px;background:#e8f5f1;border-radius:9px;font-size:13px}
 @media(max-width:400px){#fw-movers-dialog .fw-analysis-compare-table th,#fw-movers-dialog .fw-analysis-compare-table td{padding:6px 3px;font-size:11px}#fw-movers-dialog .fw-analysis-tabs button{font-size:12px;padding:6px}}
 `);
 dialog.append(style);
 const tabs=node('nav',null,'fw-analysis-tabs');tabs.setAttribute('aria-label','FormRank 기록 보기');
 const listBtn=button('전체 순위표','fw-rank-list-tab'),chartBtn=button('프로젝트 추이','fw-rank-chart-tab'),compareBtn=button('두 시각 비교','fw-rank-compare-tab');
 for(const el of [listBtn,chartBtn,compareBtn])tabs.append(el);
 status.parentNode.insertBefore(tabs,status);
 const chart=node('section',null,'fw-analysis-panel'),compare=node('section',null,'fw-analysis-panel');
 chart.id='fw-rank-chart';compare.id='fw-rank-compare';
 chartBtn.setAttribute('aria-controls',chart.id);compareBtn.setAttribute('aria-controls',compare.id);listBtn.setAttribute('aria-controls',body.id);
 body.parentNode.insertBefore(chart,body);body.parentNode.insertBefore(compare,body);
 const chartCtl=node('div',null,'fw-analysis-controls'),project=document.createElement('select'),range=document.createElement('select');
 project.id='fw-rank-project';range.id='fw-rank-span';
 for(const [value,text] of [['1','24시간'],['7','7일'],['30','30일']]){const o=node('option',text);o.value=value;range.append(o)}
 const chartRefresh=button('그래프 새로고침','fw-rank-chart-refresh');
 chartCtl.append(label('프로젝트',project),label('기간',range),chartRefresh);
 const chartStatus=node('p',null,'fw-movers-muted');chartStatus.id='fw-rank-chart-status';chartStatus.role='status';chartStatus.setAttribute('aria-live','polite');
 const chartBody=node('div');chartBody.id='fw-rank-chart-body';
 chart.append(chartCtl,chartStatus,chartBody);
 const compareCtl=node('div',null,'fw-analysis-controls'),from=document.createElement('input'),to=document.createElement('input');
 from.type=to.type='datetime-local';from.step=to.step='60';from.id='fw-rank-compare-a';to.id='fw-rank-compare-b';
 const compareRefresh=button('두 기록 비교','fw-rank-compare-refresh');compareCtl.append(label('A 기록 시각 (KST)',from),label('B 기록 시각 (KST)',to),compareRefresh);
 const compareStatus=node('p',null,'fw-movers-muted');compareStatus.id='fw-rank-compare-status';compareStatus.role='status';compareStatus.setAttribute('aria-live','polite');
 const compareBody=node('div');compareBody.id='fw-rank-compare-body';
 compare.append(compareCtl,compareStatus,compareBody);
 let active=null,mode='list',meta=null,lastQuote=null,lastPlan=null,sample=null,compareInitialized=false;
 const known=new Map();
 function observe(quote){if(!quote)return;lastQuote=quote;for(const r of quote.rows||[])known.set(r.id,r.name);}
 function updateMeta(value){if(Number.isSafeInteger(value?.firstAt)&&Number.isSafeInteger(value?.lastAt)&&value.firstAt>0&&value.lastAt>=value.firstAt)meta={firstAt:value.firstAt,lastAt:value.lastAt};}
 async function ensureMeta(signal){try{updateMeta(await fetchJson(archive+'meta.json',signal))}catch{/* Missing metadata is an explicit incomplete-history condition. */}}
 function begin(){active?.abort();active=new AbortController();return active}
 function stop(){active?.abort();active=null;chartRefresh.disabled=range.disabled=project.disabled=compareRefresh.disabled=false}
 function show(next){
  stop();mode=next;
  for(const el of mainHidden)el.classList.toggle('fw-analysis-list-hidden',next!=='list');
  chart.hidden=next!=='chart';compare.hidden=next!=='compare';
  for(const [b,m] of [[listBtn,'list'],[chartBtn,'chart'],[compareBtn,'compare']])b.setAttribute('aria-pressed',String(next===m));
  if(next==='chart')void loadChart();
  if(next==='compare'){
   const now=Date.now();from.max=to.max=kstMinute(now);
   if(!compareInitialized){const b=Math.min(now,lastQuote?.at||now);const a=Math.min(b,Math.max(meta?.firstAt||0,b-DAY));from.value=kstMinute(a);to.value=kstMinute(b);compareInitialized=true;void loadComparison()}
   else if(!compareBody.childElementCount)void loadComparison()
  }
 }
 function updateProjects(){
  const previous=project.value;
  for(const quote of sample?.quotes||[])for(const r of quote.rows)known.set(r.id,r.name);
  project.replaceChildren();
  for(const [id,name] of [...known].sort((a,b)=>a[1].localeCompare(b[1],'ko')||a[0].localeCompare(b[0]))){
   const option=node('option',name);option.value=id;project.append(option)
  }
  if(previous&&known.has(previous))project.value=previous;
  else if(lastQuote?.rows?.[0]&&known.has(lastQuote.rows[0].id))project.value=lastQuote.rows[0].id;
 }
 function plot(history){
  const points=history.filter(p=>p.row),ranks=points.map(p=>p.row.rank),times=points.map(p=>p.at);
  const minRank=Math.min(...ranks),maxRank=Math.max(...ranks),minTime=Math.min(...times),maxTime=Math.max(...times);
  const svg=svgNode('svg',{viewBox:'0 0 640 220',class:'fw-analysis-plot',role:'img','aria-label':known.get(project.value)+' 실제 저장 순위 그래프'});
  const title=svgNode('title',{},'순위 그래프: 위쪽이 더 높은 순위. 모든 점은 실제 저장된 시각.');svg.append(title);
  const l=64,r=614,t=25,b=182;
  const x=at=>minTime===maxTime?(l+r)/2:l+(at-minTime)/(maxTime-minTime)*(r-l);
  const y=rank=>minRank===maxRank?(t+b)/2:t+(rank-minRank)/(maxRank-minRank)*(b-t);
  const ticks=minRank===maxRank?[minRank]:[...new Set(Array.from({length:5},(_,i)=>Math.round(minRank+i*(maxRank-minRank)/4)))];
  for(const rank of ticks){
   const yy=y(rank);svg.append(svgNode('line',{x1:l,x2:r,y1:yy,y2:yy,stroke:'#d9e8e4','stroke-dasharray':'4 4'}));
   svg.append(svgNode('text',{x:l-7,y:yy+4,fill:'#385c54','font-size':13,'text-anchor':'end'},rank+'위'))
  }
  let segment=[];
  const flush=()=>{if(segment.length>1)svg.append(svgNode('polyline',{points:segment.map(p=>x(p.at)+','+y(p.row.rank)).join(' '),fill:'none',stroke:'#087f70','stroke-width':2.5,'stroke-linejoin':'round'}));segment=[]};
  for(const p of history){if(p.row){if(segment.length&&p.at-segment.at(-1).at>(lastPlan?.step||0)*2.5)flush();segment.push(p)}else flush()}flush();
  for(const p of points){
   const dot=svgNode('circle',{cx:x(p.at),cy:y(p.row.rank),r:4,fill:'#087f70',stroke:'#fff','stroke-width':1.3});
   dot.append(svgNode('title',{},stamp(p.at)+' · '+p.row.rank+'위 · '+score(p.row.score)));svg.append(dot)
  }
  const short=at=>kstMinute(at).replace('T',' ').slice(5);
  svg.append(svgNode('text',{x:l,y:207,fill:'#385c54','font-size':12},short(minTime)),svgNode('text',{x:r,y:207,fill:'#385c54','font-size':12,'text-anchor':'end'},minTime===maxTime?'KST':short(maxTime)+' KST'));
  return svg
 }
 function renderChart(){
  chartBody.replaceChildren();if(!sample||!lastPlan)return;
  const history=projectHistory(sample.quotes,project.value),points=history.filter(p=>p.row);
  const coverage=meta&&meta.firstAt>lastPlan.start?' · 기간 일부만 저장됨 (기록 시작 '+stamp(meta.firstAt)+')':!meta?' · 기록 시작 시각 확인 불가':'';
  chartStatus.textContent='요청 기간 '+stamp(lastPlan.start)+' ~ '+stamp(lastPlan.end)+coverage+' · 실제 저장 기록 '+sample.quotes.length+'개'+(sample.failed?' · '+sample.failed+'개 표본 요청 실패':'')+'. '+(Number(range.value)===1?'시간별':'일별')+' 대표 기록을 조회하며 없는 기록은 생성하지 않아요.';
  if(!points.length){chartBody.append(node('p','이 프로젝트의 기간 내 실제 저장 순위가 없어요.','fw-movers-muted'));return}
  const first=points[0],latest=points.at(-1);
  chartBody.append(node('p',stamp(first.at)+' → '+stamp(latest.at)+' · 실제 순위 '+first.row.rank+'위 → '+latest.row.rank+'위 · '+points.length+'개 점','fw-analysis-coverage'),plot(history),node('p','위쪽이 더 높은 순위예요. 그래프에 실제 기록만 표시하고 빠진 구간은 채우지 않아요.','fw-movers-muted'));
  const details=node('details'),summary=node('summary','정확한 집계 시각·공동 순위·점수 보기');details.append(summary);
  const table=node('table',null,'fw-analysis-table fw-analysis-point-list'),tbody=tableHeader(table,['실제 시각 (KST)','순위','점수']);
  for(const p of points){const row=node('tr');row.append(node('td',stamp(p.at)),node('td',p.row.rank+'위'),node('td',score(p.row.score)));tbody.append(row)}
  details.append(table);chartBody.append(details)
 }
 async function loadChart(){
  const token=begin(),signal=token.signal;chartRefresh.disabled=range.disabled=project.disabled=true;chartBody.replaceChildren();chartStatus.textContent='실제 저장 기록 불러오는 중…';
  const timer=setTimeout(()=>token.abort(),25000);
  try{
   await ensureMeta(signal);if(active!==token)return;
   lastPlan=timelineSamplePlan(Date.now(),Number(range.value),meta?.firstAt);
   const result=await reader.sample(lastPlan,signal,(done,total)=>{if(active===token)chartStatus.textContent='실제 저장 기록 조회 중… '+done+'/'+total});
   if(active!==token)return;sample=result;updateProjects();renderChart()
  }catch{if(active===token){sample=null;chartStatus.textContent='추이 기록을 불러오지 못했어요. 다시 시도해 주세요.'}}
  finally{clearTimeout(timer);if(active===token)chartRefresh.disabled=range.disabled=project.disabled=false}
 }
 function inputTime(el,now){const t=parseKstMinute(el.value);return t==null||t>now?null:Math.min(now,t+59999)}
 function describe(label,requested,actual){
  const text=node('p');text.append(node('strong',label+' · 선택 '+kstMinute(requested).replace('T',' ')+' KST (해당 분까지)'),document.createElement('br'),node('span',actual?'실제 '+stamp(actual.at)+(kstDate(actual.at)!==kstDate(requested)?' · 전날 마지막 기록':''):'해당 시각의 저장 기록 없음'));return text
 }
 function renderCompare(a,b,ta,tb){
  compareBody.replaceChildren();
  const metaBox=node('div',null,'fw-analysis-meta');metaBox.append(describe('A',ta,a),describe('B',tb,b));compareBody.append(metaBox);
  const rows=compareTimelineRows(a,b);
  if(!rows.length){compareStatus.textContent='두 시각에 실제 저장 기록이 없어요. 다른 시각을 선택해 주세요.';return}
  compareStatus.textContent=(a&&b?'두 실제 기록 비교 · ':'한 시각의 저장 기록이 없어 일부만 표시 · ')+rows.length+'개 프로젝트 · A → B 순위 및 점수 변화. 공동 순위는 원래 기록대로 표기하고, 없는 값은 —로 표시.';
  const table=node('table',null,'fw-analysis-table fw-analysis-compare-table'),tbody=tableHeader(table,['프로젝트','A 순위·점수','B 순위·점수','변화 (A→B)']);
  for(const r of rows){
   const tr=node('tr'),name=node('th',r.name);name.scope='row';tr.append(name);
   for(const entry of [r.before,r.after]){const td=node('td',entry?entry.rank+'위':'—');if(entry)td.append(node('small',score(entry.score)));tr.append(td)}
   const change=node('td',r.rankGain==null?'—':r.rankGain===0?'유지':(r.rankGain>0?'▲ ':'▼ ')+Math.abs(r.rankGain)+'위');
   if(r.scoreDelta!=null)change.append(node('small',(r.scoreDelta>0?'+':'')+score(r.scoreDelta)));tr.append(change);tbody.append(tr)
  }
  compareBody.append(table)
 }
 async function loadComparison(){
  const token=begin(),signal=token.signal;const now=Date.now();from.max=to.max=kstMinute(now);
  const a=inputTime(from,now),b=inputTime(to,now);compareBody.replaceChildren();
  if(a==null||b==null){compareRefresh.disabled=false;compareStatus.textContent='현재 시각 이전의 올바른 두 날짜와 시간을 선택해 주세요.';return}
  compareRefresh.disabled=true;compareStatus.textContent='두 실제 저장 기록 불러오는 중…';
  const timer=setTimeout(()=>token.abort(),15000);
  try{
   await ensureMeta(signal);if(active!==token)return;
   const [before,after]=await Promise.all([reader.lookup(a,signal,meta?.firstAt),reader.lookup(b,signal,meta?.firstAt)]);
   if(active!==token)return;renderCompare(before,after,a,b)
  }catch{if(active===token)compareStatus.textContent='비교 기록을 불러오지 못했어요. 다시 시도해 주세요.'}
  finally{clearTimeout(timer);if(active===token)compareRefresh.disabled=false}
 }
 listBtn.addEventListener('click',()=>show('list'));chartBtn.addEventListener('click',()=>show('chart'));compareBtn.addEventListener('click',()=>show('compare'));
 range.addEventListener('change',loadChart);project.addEventListener('change',renderChart);chartRefresh.addEventListener('click',()=>{reader.clear();void loadChart()});
 compareRefresh.addEventListener('click',loadComparison);
 show('list');
 return {observe,updateMeta,reset:()=>{compareInitialized=false;show('list')},close:stop};
}
