(function(){
'use strict';
const api=window.FWCTFMissions, $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const link=(href,label,cls)=>{const a=el('a',cls,label);a.href=href;return a};
const storage={getItem:k=>window.localStorage.getItem(k),setItem:(k,v)=>window.localStorage.setItem(k,v)};
const num=n=>n.toLocaleString('ko-KR');
function stats(){
 const s=api.summary(storage);
 $('solved').textContent=s.solved+' / '+s.total;
 $('points').textContent=num(s.points)+' P';
 $('progress').max=s.total;$('progress').value=s.solved;
}
function dashboard(){
 stats();const box=$('site-cards');box.replaceChildren();
 for(const site of api.sites){
  const card=el('section','dashboard-site'),sum=api.summary(storage,site.id);
  const heading=el('div','dashboard-head');
  heading.append(el('h2','',site.name),el('small','',sum.solved+' / 3 완료'));
  card.append(heading);
  for(const m of api.missions.filter(m=>m.site===site.id)){
   const a=link('./ctf-real/'+site.id+'.html?mission='+m.number,'','mission-link');
   a.append(el('span','mission-name',m.title),el('small','mission-meta',m.difficulty+' · '+m.points+' P'+(api.isSolved(storage,m.id)?' · ✓ 완료':'')));
   card.append(a);
  }
  box.append(card);
 }
}
const id=document.body.dataset.site;
if(!id){
 if(new URLSearchParams(location.search).has('que')||new URLSearchParams(location.search).has('challenge')||new URLSearchParams(location.search).has('topic'))$('legacy-notice').hidden=false;
 dashboard();window.addEventListener('storage',dashboard);window.addEventListener('pageshow',dashboard);return;
}
const site=api.getSite(id);if(!site)return;
const list=api.missions.filter(m=>m.site===id);
$('brand').textContent=site.name;$('url').textContent=site.id+'.example · 가상';$('title').textContent=site.name;$('tagline').textContent=site.desc;
const other=$('other');for(const s of api.sites)if(s.id!==id)other.append(link('./'+s.id+'.html',s.name));
const host=$('mission-root');host.className='interactive-lab theme-'+site.theme;
let selected=list.find(m=>String(m.number)===new URLSearchParams(location.search).get('mission'))||list[0],picks=new Set(),notice='';
function choose(m){selected=m;picks.clear();notice='';const url=new URL(location.href);url.searchParams.set('mission',String(m.number));history.replaceState(null,'',url);draw()}
function draw(){
 stats();host.replaceChildren();
 const top=el('div','ix-top');top.append(el('span','ix-brand',site.name),el('small','ix-sub','CTF 미션 · '+api.summary(storage,id).solved+'/3 완료'));host.append(top);
 const nav=el('div','ix-nav');
 for(const m of list){
  const b=el('button','ix-tab',m.number+'. '+m.title+' · '+m.points+'P'+(api.isSolved(storage,m.id)?' ✓':''));
  b.type='button';b.setAttribute('aria-pressed',String(selected.id===m.id));b.onclick=()=>choose(m);nav.append(b);
 }
 host.append(nav);
 const m=selected,s=api.stageOf(storage,m.id),complete=api.isSolved(storage,m.id);
 const info=el('div','ix-order');info.append(el('small','ix-sub',m.difficulty+' · '+m.points+' CTF P'),el('h2','',m.title),el('p','',m.goal));host.append(info);
 const progress=el('progress','ix-progress');progress.max=m.steps.length;progress.value=s;progress.setAttribute('aria-label','미션 진행률');host.append(progress);
 if(id==='mintmarket')host.append(el('p','ix-record','가상 매출 '+num(api.revenue(storage,m.id))+'원'));
 if(complete){
  const done=el('div','ix-done');done.append(el('h2','','FLAG 획득!'),el('p','','CTF 포인트 +'+m.points+' P 반영 완료 · 중복 보상 없음'),el('code','ix-flag',api.flag(storage,m.id)),link('../CTF.html','CTF 전체 기록 보기','ix-return'));host.append(done);
 }else{
  const t=m.steps[s],order=el('div','ix-order');order.append(el('small','ix-sub','단계 '+(s+1)+' / '+m.steps.length),el('h2','',t.title),el('p','',t.clue));host.append(order);
  const grid=el('div','ix-grid');
  for(const o of t.options){
   const b=el('button','ix-option');b.type='button';b.setAttribute('aria-pressed',String(picks.has(o.id)));
   b.append(el('span','ix-option-mark',picks.has(o.id)?'✓':'+'),el('strong','',o.title),el('small','',o.detail));
   if(o.price)b.append(el('span','ix-price',num(o.price)+' 가상 원'));
   b.onclick=()=>{if(picks.has(o.id))picks.delete(o.id);else picks.add(o.id);notice='';draw();host.querySelectorAll('.ix-option')[t.options.indexOf(o)]?.focus()};
   grid.append(b);
  }
  host.append(grid);
  const checkout=el('div','ix-checkout'),label=el('div','ix-summary');
  label.append(el('strong','',(id==='mintmarket'?'장바구니 ':'선택 ')+picks.size+'개'));
  if(id==='mintmarket')label.append(el('small','',num(t.options.filter(o=>picks.has(o.id)).reduce((a,o)=>a+o.price,0))+' 가상 원'));
  const submit=el('button','ix-primary',site.action);submit.type='button';submit.disabled=!picks.size;
  submit.onclick=()=>{const result=api.submit(storage,m.id,s,[...picks]);if(result.ok){picks.clear();notice=result.complete?'미션 완료!':'정확합니다! 다음 단계로 이동합니다.'}else if(result.reason==='storage')notice='저장하지 못했습니다. 브라우저 저장 공간을 확인하세요.';else if(result.reason!=='wrong'){picks.clear();notice='다른 탭의 진행 기록을 반영했습니다.'}else notice='선택 항목과 단서를 다시 비교하세요.';draw()};checkout.append(label,submit);host.append(checkout);
 }
 const message=el('p','ix-message',notice);message.setAttribute('role','status');host.append(message);
}
draw();window.addEventListener('storage',()=>{picks.clear();draw()});window.addEventListener('pageshow',draw);
})();
