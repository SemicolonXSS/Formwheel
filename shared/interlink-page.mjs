import {groups,projects,routesFor,getRoute,steps,begin,advance,read,write,metricLabels} from './interlink-core.mjs';

const page=location.pathname.split('/').pop();
const projectId=Object.keys(projects).find(id=>projects[id].path===page);
const isNexus=projectId==='nexus';
const $=s=>document.getElementById(s);
const local=()=>{try{return localStorage}catch{return null}};
const session=()=>{try{return sessionStorage}catch{return null}};
const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n};
const btn=(label,fn)=>{const b=el('button',label);b.type='button';b.addEventListener('click',fn);return b};
const link=(p,label)=>{const a=el('a',label||p.name);a.href='./'+p.path+(p.path==='nexus.html'?'#interlink':'');return a};
const current=()=>read(session());
let group='EDU',root,context,status,routeList,filters;
function style(){
 if($('fw-interlink-style'))return;
 const s=el('style');s.id='fw-interlink-style';
 s.textContent=`
 .fw-interlink{box-sizing:border-box;margin:12px auto;padding:16px;border:1px solid #70988e;border-radius:14px;max-width:100%;text-align:start;line-height:1.5;overflow-wrap:anywhere;background:transparent;color:inherit;font:inherit}
 .fw-interlink *{box-sizing:border-box}
 .fw-interlink [hidden]{display:none!important}
 .fw-interlink h2,.fw-interlink h3,.fw-interlink p{margin:0 0 8px;color:inherit}
 .fw-interlink h2{font-size:1.35em}
 .fw-interlink h3{font-size:1.05em}
 .fw-interlink .fw-il-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
 .fw-interlink button,.fw-interlink a{font:inherit;color:inherit;background:transparent;display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 12px;border:1px solid currentColor;border-radius:10px;text-decoration:none;line-height:1.3;cursor:pointer;max-width:100%;white-space:normal}
 .fw-interlink button[aria-pressed=true]{background:#176c5e;color:#fff;border-color:#176c5e}
 .fw-interlink button:disabled{opacity:.55;cursor:not-allowed}
 .fw-interlink :is(button,a,textarea):focus-visible{outline:3px solid #26a994;outline-offset:2px}
 .fw-interlink .fw-il-route{border-top:1px solid #70988e;padding:12px 0 4px}
 .fw-interlink textarea{display:block;width:100%;min-height:65px;margin:6px 0;padding:8px;border:1px solid #70988e;border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:16px;resize:vertical}
 .fw-interlink .fw-il-note{white-space:pre-wrap;overflow-wrap:anywhere}
 .fw-interlink .fw-il-small{font-size:.88em}
 .fw-interlink [role=status]{min-height:1.5em}
 `;
 document.head.append(s);
}
function go(id){
 const p=projects[id];if(!p)return;
 if(id===projectId){render();if(isNexus)root.scrollIntoView({block:'start'});return}
 location.assign('./'+p.path+(id==='nexus'?'#interlink':''));
}
function clearJourney(){
 if(!write(session(),null)){status.textContent='이 탭의 기록을 지우지 못했습니다. 저장 설정을 확인하세요.';return}
 if(isNexus)render();else go('nexus');
}
function journey(s){
 const route=getRoute(s.route),ordered=steps(route,s.reverse);
 const active=ordered[s.step];
 const panel=el('div',null,'fw-il-route');
 panel.append(el('h3',route.title),el('p',ordered.map(t=>projects[t.project].group+' · '+projects[t.project].name).join(' → ')));
 for(const [i,entry] of s.entries.entries()){
  const labels=metricLabels(entry.project,entry.metrics);
  panel.append(el('p',(i+1)+'단계 · '+projects[entry.project].name+' · '+(labels.length?labels.join(' / '):'자동으로 전달할 기록 없음'),'fw-il-small'));
  if(entry.note)panel.append(el('p','메모: '+entry.note,'fw-il-note'));
 }
 const row=el('div',null,'fw-il-row');
 if(s.step===2){
  panel.append(el('p','두 단계의 기록을 정리했어요. 활동을 직접 완료했다고 표시한 것이며 게임 점수나 학습 인증은 아니에요.'));
  row.append(btn('연결 기록 지우기',clearJourney));
 }else if(active.project!==projectId){
  panel.append(el('p','다음 단계: '+projects[active.project].name+' · '+active.task));
  row.append(btn('이어서 진행',()=>go(active.project)),btn('연결 종료',clearJourney));
 }else{
  panel.append(el('p',(s.step+1)+'/2 단계 · '+active.task));
  const label=el('label','전달할 관찰 메모 (선택, 280자 이내)');
  const note=el('textarea');note.maxLength=280;note.rows=2;note.placeholder='관찰한 규칙, 아이디어 또는 결과';label.append(note);
  panel.append(label,el('p','저장된 수치와 이 메모만 같은 탭의 다음 단계에 전달됩니다. 개인 정보·비밀정보는 입력하지 마세요.','fw-il-small'));
  row.append(btn(s.step===0?'기록 전달하고 다음 단계':'기록 정리하고 NEXUS로',()=>{
   // Re-read before advancing: a stale page cannot advance a different journey.
   const live=current();if(!live||live.route!==s.route||live.reverse!==s.reverse||live.step!==s.step){render();status.textContent='연결 상태가 바뀌었습니다. 단계 확인 후 다시 진행하세요.';return}
   const next=advance(live,projectId,note.value,local());
   if(!next||!write(session(),next)){status.textContent='기록 전달 실패 · 이 탭의 저장 설정을 확인하세요.';return}
   if(next.step===2)go('nexus');else go(ordered[next.step].project);
  }),btn('연결 종료',clearJourney));
 }
 panel.append(row);return panel;
}
function render(){
 const s=current();
 if(!isNexus){
  if(!s||s.step===2||steps(getRoute(s.route),s.reverse)[s.step].project!==projectId){root?.remove();root=null;return}
  if(!root){
   style();root=el('section',null,'fw-interlink');root.id='fw-interlink-context';root.setAttribute('aria-label','FORM INTERLINK 연결 기록');
   // Only an active journey inserts this panel; ordinary project layout is unchanged.
   const anchor=document.querySelector('main,[role=main]')||document.body;
   anchor.prepend(root);
  }
  context=el('div');status=el('p');status.setAttribute('role','status');
  root.replaceChildren(el('h2','FORM INTERLINK'),context,status);
  context.append(journey(s),link(projects.nexus,'NEXUS 연결 지도'));return;
 }
 context.replaceChildren();
 status.textContent='';
 filters.hidden=Boolean(s);routeList.hidden=Boolean(s);
 if(s){context.append(journey(s));routeList.replaceChildren();return;}
 else context.append(el('p','생태계를 선택해 다른 분야로 연결하세요. 두 프로젝트를 순서대로 진행하고 저장된 수치와 메모를 전달할 수 있습니다.'));
 for(const button of filters.children)button.setAttribute('aria-pressed',String(button.dataset.group===group));
 routeList.replaceChildren();
 for(const r of routesFor(group)){
  const ordered=steps(r,projects[r.steps[1].project].group===group);
  const route=el('article',null,'fw-il-route');
  route.append(el('h3',projects[ordered[0].project].group+' → '+projects[ordered[1].project].group+' · '+r.title));
  for(const step of ordered)route.append(el('p',projects[step.project].name+' · '+step.task,'fw-il-small'));
  const start=btn('연결 시작',()=>{
   if(current()){status.textContent='기존 연결을 종료하거나 기록을 지운 후 시작하세요.';return}
   const next=begin(r.id,group);
   if(!write(session(),next)){status.textContent='이 탭에 연결 기록을 저장할 수 없습니다. 아래 프로젝트를 직접 열 수 있어요.';return}
   go(ordered[0].project);
  });
  start.disabled=Boolean(s);
  const actions=el('div',null,'fw-il-row');actions.append(start,...ordered.map(step=>link(projects[step.project])));route.append(actions);
  routeList.append(route);
 }
}
if(isNexus&&$('interlink')){
 style();root=$('interlink');root.classList.add('fw-interlink');
 filters=el('div',null,'fw-il-row');filters.setAttribute('role','group');filters.setAttribute('aria-label','출발 생태계');
 for(const name of groups){const b=btn(name,()=>{group=name;render()});b.dataset.group=name;filters.append(b)}
 context=el('div');status=el('p');status.setAttribute('role','status');routeList=el('div');
 $('interlink-body').replaceChildren(context,filters,status,routeList,el('p','같은 탭에서만 유지되는 연결 기록입니다. NEXUS의 8종 에너지, FormRank, 공개 순위는 기존 방식으로만 집계됩니다.','fw-il-small'));
}
if(projectId){
 render();
 window.addEventListener('pageshow',e=>{if(e.persisted)render()});
}
