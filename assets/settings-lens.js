/* SETTINGS LENS: read-only, conservative source-audited scope. Never infer support from a project name. */
(function(root){
'use strict';
const fields={
 reducedMotion:['움직임 줄이기','허브 CSS의 움직임만 줄입니다. 게임 자체 움직임·판정에는 자동 적용되지 않습니다.',true,false],
 animation:['애니메이션 강도','끄기일 때 허브 CSS 움직임을 줄입니다. 게임 엔진에 자동 적용되는 것은 아닙니다.',true,false],
 colorVision:['색각 보조 모드','허브의 색각 보조 팔레트, 선택 윤곽선 및 밑줄을 적용합니다. 게임 내부에는 적용되지 않습니다.',true,true],
 highContrast:['고대비 모드','허브 화면의 대비를 변경합니다.',true,false],
 largeControls:['큰 버튼과 조작 영역','허브 컨트롤 크기를 조정합니다.',true,false],
 font:['글자 크기','허브 문서의 기본 글자 크기를 조정합니다.',true,false],
 density:['화면 밀도','허브 카드 간격을 변경합니다.',true,true],
 hubTheme:['허브 테마 · 색 1 / 색 2','허브 전용 팔레트입니다. 구매한 테마와 게임 자체 테마는 별개입니다.',true,true],
 hubLayout:['프로젝트 보기 방식','허브 프로젝트 목록에만 적용합니다.',true,true],
 hubThumbnailStyle:['프로젝트 썸네일','허브의 프로젝트 및 추천 카드 썸네일에만 적용합니다.',true,true],
 hubNavLayout:['메뉴 바 방향','허브 메뉴 바에만 적용합니다.',true,true],
 language:['언어','허브 번역 기능에 적용합니다. 프로젝트별 지원 여부는 별도로 확인해야 합니다.',true,false],
 fullKorean:['완전 한국어 모드','허브 프로젝트 이름과 메뉴에만 적용합니다.',true,true],
 sound:['효과음','허브 설정값은 저장되지만 전체 게임의 효과음이 실제로 바뀌는지는 미검증입니다.',false,false],
 performance:['성능 모드','절전 선택 시 허브 CSS 움직임을 줄입니다. 게임 FPS를 바꾸는 기능은 별도입니다.',true,false],
 start:['시작 화면','허브 시작 화면 설정입니다. 동작 범위는 추가 확인이 필요합니다.',false,true],
 recommend:['프로젝트 종료 후 추천','설정값은 저장되며 개별 프로젝트의 실제 적용 여부는 미검증입니다.',false,false],
 achievement:['업적 알림','허브·프로필 업적 알림 모듈에서 설정값을 읽습니다. 프로젝트별 적용은 별도입니다.',true,false],
 reward:['보상 알림','설정값은 저장되지만 프로젝트별 알림 적용 여부는 미검증입니다.',false,false],
 update:['업데이트 알림','설정값은 저장되지만 프로젝트별 알림 적용 여부는 미검증입니다.',false,false],
 event:['이벤트 알림','설정값은 저장되지만 프로젝트별 알림 적용 여부는 미검증입니다.',false,false]
};
// Verified native alternatives, deliberately not described as synchronization.
// Polyrhythm: #trailMode, #deathEffect, #visualTheme and native reduced-motion checks.
// Pulse: #mute toggles its own audio state.
const local={
 Polyrhythm:{
  reducedMotion:['게임의 잔상·실패 효과를 끄거나 기기의 움직임 줄이기를 사용할 수 있습니다.','#deathEffect'],
  animation:['게임 자체 잔상·실패 효과를 별도로 끌 수 있습니다.','#deathEffect'],
  hubTheme:['게임의 시각 테마는 별도 선택입니다.','#visualTheme']
 },
 Pulse:{sound:['Pulse의 Sound 버튼으로 직접 소리를 켜거나 끌 수 있습니다.','#mute']}
};
// Only pages whose CSS explicitly handles prefers-reduced-motion; not a hub setting.
const deviceReduced=new Set(['AFTERBEAT','DUAL ORBIT','Board','Grid','Escape','억까 맞추기.io','Party','EDU','Calendar','BETA LAB','SECOL LAB','Formwheel SNS','Rapid 2.0','UNITE FINALE','명예의 전당']);
const base='https://semicolonxss.github.io/';
function safeUrl(url){try{const u=new URL(url,base);return u.origin==='https://semicolonxss.github.io'&&/^\/Formwheel(?:\/|_[A-Za-z0-9_-]+\/)/i.test(u.pathname)?u.href:null}catch{return null}}
function catalog(source){
 const seen=new Set();
 const list=[{name:'HUB',hub:true,url:base+'Formwheel/?settings=settings-lens'}];
 for(const p of source||[]){if(!p||typeof p.name!=='string'||!safeUrl(p.url)||p.mergedInto||p.retired||(p.hubHidden&&!['PLAY PASSPORT','TIME CAPSULE'].includes(p.name))||seen.has(p.name))continue;seen.add(p.name);list.push(p)}
 return list;
}
function describe(p,key){
 const f=fields[key];if(!f)return null;
 if(p.hub)return {status:f[2]?'direct':'unknown',note:f[1],url:safeUrl(p.url)};
 const entry=local[p.name]?.[key];
 if(entry){const url=new URL(safeUrl(p.url));url.hash=entry[1];return {status:'local',note:entry[0],url:url.href}}
 if((key==='reducedMotion'||key==='animation')&&deviceReduced.has(p.name))return {status:'local',note:'기기/브라우저의 움직임 줄이기 옵션을 일부 화면 효과에 반영합니다. 허브 설정과는 별개입니다.',url:safeUrl(p.url)};
 if(f[3])return {status:'unsupported',note:'이 설정은 허브 전용입니다. 게임 내부 적용 대상이 아닙니다.',url:safeUrl(p.url)};
 return {status:'unknown',note:'이 프로젝트의 허브 설정 연동은 아직 확인되지 않았습니다.',url:safeUrl(p.url)};
}
const labels={direct:'직접 지원',local:'별도 지원',unsupported:'미지원',unknown:'미검증'};
function rows(source,key,filter='all',query='',display=p=>p.name){
 const q=query.trim().toLowerCase();
 return catalog(source).map(p=>({...describe(p,key),name:p.name,display:display(p)})).filter(r=>(filter==='all'||filter==='supported'&&['direct','local'].includes(r.status)||filter===r.status)&&(!q||[r.name,r.display].some(n=>n.toLowerCase().includes(q))));
}
const api={fields,catalog,describe,rows,labels};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
if(!root?.document)return;
const doc=root.document,el=id=>doc.getElementById(id);
function mount(){
 const panel=el('settings-lens'),setting=el('fw-lens-setting'),filter=el('fw-lens-filter'),search=el('fw-lens-search'),out=el('fw-lens-results');if(!panel||!setting||!filter||!search||!out)return;
 for(const [key,[label]] of Object.entries(fields)){const opt=doc.createElement('option');opt.value=key;opt.textContent=label;setting.append(opt)}
 function getSource(){return typeof hubDisplayProjects!=='undefined'?hubDisplayProjects:root.FormwheelHubProjects||[]}
 function display(p){return root.FormwheelI18n?.fullKorean?.()?root.FormwheelI18n.koreanName(p.name):p.name}
 function render(){
  if(!panel.open)return;
  const source=getSource(),all=rows(source,setting.value,'all','',display),visible=rows(source,setting.value,filter.value,search.value,display);
  const count=k=>all.filter(r=>r.status===k).length;
  el('fw-lens-scope').textContent=fields[setting.value][1];
  el('fw-lens-count').textContent='전체 '+all.length+' · 직접 '+count('direct')+' · 별도 '+count('local')+' · 미지원 '+count('unsupported')+' · 미검증 '+count('unknown')+' · 표시 '+visible.length;
  const fragment=doc.createDocumentFragment();
  for(const r of visible){
   const li=doc.createElement('li'),line=doc.createElement('div'),name=doc.createElement('strong'),badge=doc.createElement('span'),note=doc.createElement('small');
   name.textContent=r.display;badge.dataset.status=r.status;badge.textContent=labels[r.status];line.append(name,badge);note.textContent=r.note;li.append(line,note);
   if(r.url&&r.name!=='HUB'){const link=doc.createElement('a');link.href=r.url;link.textContent=r.status==='local'&&new URL(r.url).hash?'개별 설정 열기 ↗':'프로젝트 열기 ↗';link.target='_blank';link.rel='noopener';li.append(link)}
   fragment.append(li)
  }
  if(!visible.length){const li=doc.createElement('li');li.textContent='조건에 맞는 프로젝트가 없습니다.';fragment.append(li)}
  out.replaceChildren(fragment)
 }
 panel.addEventListener('toggle',render);setting.addEventListener('change',render);filter.addEventListener('change',render);search.addEventListener('input',render);
 root.addEventListener('formwheel:languagechange',render);render();
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(typeof window==='undefined'?null:window);
