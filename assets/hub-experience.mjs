import {readResume,paletteAudit,parseA21Analytics} from '../shared/hub-experience-core.mjs';
const $=id=>document.getElementById(id),el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
let local;try{local=localStorage}catch{}
function mountResume(){
 const cards=$('cards');if(!cards||!local)return;
 const render=()=>{for(const card of cards.querySelectorAll('.card[data-discovery-name]')){
  const current=readResume(local,card.dataset.discoveryName),old=card.querySelector('[data-fw-resume-stage]');
  if(!current){old?.remove();continue}
  const a=old||el('a');a.dataset.fwResumeStage='1';a.className='fw-resume-stage';
  if(a.getAttribute('href')!==current.url)a.setAttribute('href',current.url);
  if(a.textContent!==current.label)a.textContent=current.label;
  a.title='이 기기에서 마지막으로 선택한 단계부터 다시 시작합니다. 기존 기록은 유지됩니다.';
  if(!old)(card.querySelector('.cardBottom')||card).prepend(a);
 }};
 new MutationObserver(render).observe(cards,{childList:true,subtree:false});
 window.addEventListener('pageshow',render);window.addEventListener('storage',render);render();
}
function mountContrast(){
 const target=$('fw-hub-palette-feedback');if(!target||$('fw-theme-contrast-audit'))return;
 const details=el('details'),summary=el('summary','글자 대비 자동 확인'),content=el('div');details.id='fw-theme-contrast-audit';details.append(summary,content);target.after(details);
 function render(){
  if(!details.open)return;
  content.replaceChildren();
  const root=document.documentElement;
  if(!root.dataset.fwHubPalette){content.append(el('p','2색 테마를 선택하면 현재 팔레트를 검사해요. 기본 구매 테마는 이 검사 대상이 아닙니다.'));return}
  const css=getComputedStyle(root),names=['ink','panel','bg','mint','muted','accent','accent-on'];
  const colors=Object.fromEntries(names.map(k=>[k,css.getPropertyValue('--hp-'+k).trim()]));
  const audit=paletteAudit(colors);content.append(el('p',audit.every(r=>r.pass)?'✓ 팔레트 글자 대비 4.5:1 이상':'일부 색상 대비를 확인해 주세요.'));
  const list=el('ul');for(const row of audit)list.append(el('li',row.name+' · '+(row.ratio===null?'확인 불가':row.ratio.toFixed(2)+':1 '+(row.pass?'통과':'주의'))));
  content.append(list,el('small','WCAG 일반 글자 4.5:1 기준의 팔레트 점검이며 전체 사이트 접근성 인증은 아닙니다.'));
 }
 details.addEventListener('toggle',render);document.addEventListener('input',e=>{if(e.target.id==='fw-hub-color-1'||e.target.id==='fw-hub-color-2')queueMicrotask(render)});
 document.addEventListener('click',e=>{if(e.target.closest?.('[data-fw-hub-theme-choice]'))queueMicrotask(render)});
 window.addEventListener('storage',render);
}
function mountA21(){
 const panel=$('fw-a21');if(!panel||$('fw-a21-behavior'))return;
 const details=el('details'),summary=el('summary','📊 A21 방문 행동 분석'),out=el('div'),button=el('button','새로고침');
 details.id='fw-a21-behavior';button.type='button';out.setAttribute('aria-live','polite');details.append(summary,out,button);panel.append(details);
 let loaded=false;
 async function load(){
  button.disabled=true;out.textContent='공개 집계 확인 중…';const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const res=await fetch('https://formwheel-default-rtdb.firebaseio.com/formwheelV2/publicVisitorCounts/analytics.json',{cache:'no-store',credentials:'omit',signal:controller.signal});
   if(!res.ok)throw Error('unavailable');const data=parseA21Analytics(await res.json());if(!data)throw Error('invalid');
   out.replaceChildren();const list=el('dl');const pct=n=>n==null?'확인 대기 · 소수 기록 비공개':n.toLocaleString('ko-KR')+'명 ('+(n/data.total*100).toFixed(1)+'%)';
   for(const [name,value] of [['집계 방문자',data.total.toLocaleString('ko-KR')+'명'],['재방문 기록',pct(data.returning)],['첫 게임 페이지 진입 기록률',pct(data.recorded)],['한 게임에서 60초 이상 체류',pct(data.engaged)]]){
    list.append(el('dt',name),el('dd',value));
   }
   out.append(list,el('small','기존 공개 집계 기록 기준. 게임 페이지 최초 진입 확인이며 실제 게임 시작 버튼 클릭이나 첫 방문 세션 전환율은 아닙니다. 누락 기록이 있을 수 있습니다.'),el('p',data.updatedAt?'집계 '+new Date(data.updatedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' KST':'집계 시각 확인 불가'));
   loaded=true;
  }catch{out.textContent='방문 행동 집계를 불러오지 못했어요. 새로고침해 주세요.'}
  finally{clearTimeout(timer);button.disabled=false;}
 }
 details.addEventListener('toggle',()=>{if(details.open&&!loaded)void load()});button.addEventListener('click',load);
}
mountResume();mountContrast();mountA21();
