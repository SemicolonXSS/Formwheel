/* Hub-only view preferences and shortcuts. Existing account/rank/game handlers stay authoritative. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),root=document.documentElement,select=$('fw-playfirst-layout');
const navSelect=$('fw-playfirst-nav-layout');
const normalized=()=>window.FormwheelSettings?.read?.().hubLayout==='list'?'list':'grid';
function sync(){const value=normalized();root.dataset.fwHubLayout=value;if(select)select.value=value;const direction=window.FormwheelSettings?.read?.().hubNavLayout==='vertical'?'vertical':'horizontal';root.dataset.fwHubNavLayout=direction;if(navSelect)navSelect.value=direction;}
sync();window.addEventListener('fw-settings-v2-changed',sync);
select?.addEventListener('change',()=>{const value=select.value==='list'?'list':'grid';const result=window.FormwheelSettings?.write?.({hubLayout:value});if(result?.ok){sync();$('fw-playfirst-layout-status').textContent='이 기기에 보기 방식 저장 완료';}else{root.dataset.fwHubLayout=value;select.value=value;$('fw-playfirst-layout-status').textContent='저장할 수 없어 이번 방문에만 적용됩니다.';}window.dispatchEvent(new Event('fw-hub-display-changed'));});
navSelect?.addEventListener('change',()=>{const value=navSelect.value==='vertical'?'vertical':'horizontal';const result=window.FormwheelSettings?.write?.({hubNavLayout:value});if(result?.ok){sync();$('fw-playfirst-nav-layout-status').textContent='이 기기에 메뉴 바 방향 저장 완료';}else{root.dataset.fwHubNavLayout=value;navSelect.value=value;$('fw-playfirst-nav-layout-status').textContent='저장할 수 없어 이번 방문에만 적용됩니다.';}window.dispatchEvent(new Event('fw-hub-display-changed'));});
// Header login invokes the already-registered production Google login handler.
// While auth is loading, the original account panel is the accessible fallback.
const link=document.querySelector('.fw-header-login-link'),login=$('fw-id-login'),logout=$('fw-id-logout');
function paintAccount(){if(!link||!logout)return;const signedIn=!logout.hidden;link.textContent=signedIn?'내 계정':'로그인';link.setAttribute('aria-label',signedIn?'내 계정 및 프로필 열기':'Formwheel ID 로그인 및 회원가입');link.href=signedIn?'./profile.html':'#fw-account';}
if(link&&login&&logout){paintAccount();new MutationObserver(paintAccount).observe(logout,{attributes:true,attributeFilter:['hidden']});link.addEventListener('click',event=>{if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!logout.hidden)return;event.preventDefault();if(document.body.dataset.horizonView!=='home')document.querySelector('#fw-horizon-nav [data-horizon-view="home"]')?.click();const account=$('fw-account');account?.focus({preventScroll:true});account?.scrollIntoView({block:'center'});if(!login.hidden&&!login.disabled)login.click();},false)}
// The existing touch shortcut button belongs beside the other utility buttons;
// keep its original listener and reattach it if the existing display handler moves it.
const header=document.querySelector('body > header'),utilities=header?.querySelector('nav');
function placePad(){const pad=$('fw-vk-toggle');if(pad&&utilities&&pad.parentElement===header)utilities.prepend(pad);}
if(header){new MutationObserver(placePad).observe(header,{childList:true});placePad();}
const fixedNav=$('fw-horizon-nav');
function measureChrome(){
 if(header)root.style.setProperty('--fw-playfirst-header-height',Math.ceil(header.getBoundingClientRect().height)+'px');
 if(fixedNav&&root.dataset.fwHubNavLayout!=='vertical'){
  const height=fixedNav.getBoundingClientRect().height;
  if(height>0)root.style.setProperty('--fw-hub-nav-clearance',Math.ceil(height)+12+'px');
 }else root.style.removeProperty('--fw-hub-nav-clearance');
}
measureChrome();
if(typeof ResizeObserver==='function'){
 const observer=new ResizeObserver(measureChrome);
 if(header)observer.observe(header);
 if(fixedNav)observer.observe(fixedNav);
}
window.addEventListener('resize',measureChrome);
window.addEventListener('fw-hub-display-changed',measureChrome);
window.addEventListener('fw-settings-v2-changed',measureChrome);
// Search and back navigation share history-entry state, not persistent preferences.
const search=$('search'),nav=$('fw-horizon-nav'),clear=$('fw-search-clear'),status=$('fw-search-status'),catalog=$('projects');
if(search&&nav){
 const api=window.FormwheelHubView;
 const readState=()=>{try{return history.state||{}}catch{return {}}};
 const writeState=(patch,url)=>{try{history.replaceState({...readState(),...patch},'',url??location.href)}catch{}};
 const view=()=>api?.capture();
 const position=()=>{
  const y=window.scrollY||0,top=header?.getBoundingClientRect().bottom||0;
  const anchor=[...document.querySelectorAll('#cards>.card[data-discovery-name]')].find(e=>{const r=e.getBoundingClientRect();return r.bottom>top&&r.top<window.innerHeight;});
  return {y,anchor:anchor?.dataset.discoveryName||null,offset:anchor?anchor.getBoundingClientRect().top:null};
 };
 function savePosition(){writeState({fwHubPosition:position()})}
 function restorePosition(pos){if(!pos||!Number.isFinite(pos.y))return;requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const anchor=pos.anchor&&[...document.querySelectorAll('#cards>.card[data-discovery-name]')].find(e=>e.dataset.discoveryName===pos.anchor&&e.getClientRects().length);
  const y=anchor&&Number.isFinite(pos.offset)?window.scrollY+anchor.getBoundingClientRect().top-pos.offset:pos.y;
  window.scrollTo({top:Math.max(0,y),behavior:'instant'});
 }));}
 try{history.scrollRestoration='manual'}catch{}
 window.FormwheelHubSavePosition=savePosition;
 let previousQuery=search.value.trim(),idleY=window.scrollY||0,focusPosition=null;
 // Track only a number while scrolling. Measuring every card on scroll forces
 // an expensive layout on mobile; capture the anchor only on deliberate navigation.
 window.addEventListener('scroll',()=>{if(!previousQuery&&document.activeElement!==search)idleY=window.scrollY||0},{passive:true});
 search.addEventListener('pointerdown',()=>{if(!previousQuery)focusPosition=position()});
 search.addEventListener('focus',()=>{if(!previousQuery&&!focusPosition)focusPosition={y:idleY}});
 search.addEventListener('blur',()=>{if(!previousQuery)focusPosition=null});
 function searchState(){const q=search.value.trim();document.body.dataset.fwHubSearching=String(!!q);if(clear)clear.hidden=!q;if(status){status.hidden=!q;status.textContent=q?(window.FormwheelI18n?.t('검색 중')||'검색 중')+': '+q:'';}}
 function clearPrevious(){writeState({fwHubPreSearch:null});previousQuery='';focusPosition=null;searchState();}
 searchState();
 search.addEventListener('input',()=>{
  const q=search.value.trim(),pre=readState().fwHubPreSearch;
  if(q&&!previousQuery){
   const snapshot=view();if(snapshot){snapshot.search='';writeState({fwHubPreSearch:{view:snapshot,hash:location.hash,pos:focusPosition||{y:idleY}}});}
   if(document.body.dataset.horizonView!=='home'){
    writeState({},location.pathname+location.search+'#horizon-home');window.FormwheelHorizonApply?.();
   }else document.querySelector('.categoryButtons [data-filter="all"]')?.click();
   searchState();requestAnimationFrame(()=>catalog?.scrollIntoView({block:'start',behavior:'instant'}));
  }else if(!q&&previousQuery&&pre?.view){
   writeState({fwHubPreSearch:null},location.pathname+location.search+(typeof pre.hash==='string'?pre.hash:''));
   window.FormwheelHorizonApply?.({...pre.view,...view(),category:pre.view.category,search:''});searchState();focusPosition=null;idleY=pre.pos?.y||0;restorePosition(pre.pos);
  }else searchState();
  previousQuery=q;
 },true);
 clear?.addEventListener('click',()=>{search.value='';search.dispatchEvent(new Event('input',{bubbles:true}));search.focus({preventScroll:true})});
 window.addEventListener('fw-hub-search-reset',clearPrevious);window.addEventListener('formwheel:languagechange',searchState);
 nav.addEventListener('click',savePosition,true);
 // Capture when following a project link (includes keyboard Enter) and before unload.
 document.addEventListener('click',e=>{if(e.target.closest?.('a[href]'))savePosition()},true);
 window.addEventListener('pagehide',savePosition);
 function historicalView(){previousQuery=search.value.trim();searchState();restorePosition(readState().fwHubPosition);}
 window.addEventListener('popstate',historicalView);window.addEventListener('hashchange',()=>{previousQuery=search.value.trim();searchState()});
 window.addEventListener('pageshow',historicalView);
 if(api?.initial)restorePosition(readState().fwHubPosition);
 $('fw-playfirst-browse')?.addEventListener('click',()=>{
  nav.querySelector('[data-horizon-view="game"]')?.click();
  catalog?.focus({preventScroll:true});catalog?.scrollIntoView({block:'start',behavior:'instant'});
 });
}
})();
