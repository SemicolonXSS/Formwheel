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
$('fw-playfirst-random')?.addEventListener('click',()=> $('fw-nav-solo')?.click());
// Header login invokes the already-registered production Google login handler.
// While auth is loading, the original account panel is the accessible fallback.
const link=document.querySelector('.fw-header-login-link'),login=$('fw-id-login'),logout=$('fw-id-logout');
function paintAccount(){if(!link||!logout)return;const signedIn=!logout.hidden;link.textContent=signedIn?'내 계정':'로그인';link.setAttribute('aria-label',signedIn?'내 계정 및 프로필 열기':'Formwheel ID 로그인');link.href=signedIn?'./profile.html':'#fw-account';}
if(link&&login&&logout){paintAccount();new MutationObserver(paintAccount).observe(logout,{attributes:true,attributeFilter:['hidden']});link.addEventListener('click',event=>{if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!logout.hidden)return;event.preventDefault();if(!login.hidden&&!login.disabled){login.click();return;}if(document.body.dataset.horizonView!=='home')document.querySelector('#fw-horizon-nav [data-horizon-view="home"]')?.click();$('fw-account')?.scrollIntoView({block:'center'});},false)}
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
// Header search is global (like FormLab); the regular catalogue filter controls still work.
const search=$('search'),nav=document.getElementById('fw-horizon-nav');let globalSearch=false;
function searchState(){document.body.dataset.fwHubSearching=String(!!search?.value.trim());}
searchState();
search?.addEventListener('input',()=>{const query=search.value.trim();if(query){if(document.body.dataset.horizonView!=='home')nav?.querySelector('[data-horizon-view="home"]')?.click();if(!globalSearch){document.querySelector('.categoryButtons [data-filter="all"]')?.click();globalSearch=true;}}else if(globalSearch){globalSearch=false;if(document.body.dataset.horizonView==='home')document.querySelector('.categoryButtons [data-filter="all"]')?.click();}searchState();},true);
nav?.addEventListener('click',searchState);window.addEventListener('popstate',searchState);window.addEventListener('hashchange',searchState);
})();
