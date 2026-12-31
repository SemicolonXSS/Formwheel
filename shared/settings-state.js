/* Shared local preferences. Gameplay records, wallets and login storage are never changed. */
(()=>{
'use strict';
const KEY='fw.settings.v2';
const defaults={animation:'normal',sound:true,start:'hub',notifications:{achievement:true,reward:true,update:false,event:false},performance:'auto',reducedMotion:false,highContrast:false,density:'normal',font:'normal',recommend:true,largeControls:false,hubNavLayout:"horizontal",colorVision:"off"};
const enums={animation:['off','low','normal','high'],start:['hub','recent','favorites'],performance:['auto','saving','balanced','high'],density:['spacious','normal','compact'],font:['small','normal','large'],hubNavLayout:['horizontal','vertical'],colorVision:['off','red-green','blue-yellow','mono']};
const record=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
function normalize(value){
 const raw=record(value),next={...defaults,...raw,notifications:{...defaults.notifications,...record(raw.notifications)}};
 for(const [key,allowed] of Object.entries(enums))if(!allowed.includes(next[key]))next[key]=defaults[key];
 for(const key of ['sound','reducedMotion','highContrast','recommend','largeControls'])if(typeof next[key]!=='boolean')next[key]=defaults[key];
 for(const key of Object.keys(defaults.notifications))if(typeof next.notifications[key]!=='boolean')next.notifications[key]=defaults.notifications[key];
 return next;
}
// Treat an absent current record differently from a damaged or unreadable record.
function readCurrent(){
 const stored=localStorage.getItem(KEY),raw=stored===null?{}:JSON.parse(stored);
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid saved preferences');
 // Legacy preferences are optional; their failure must not discard current settings.
 let old={};
 try{old=record(JSON.parse(localStorage.getItem('fw-comfort-mode-v1')||'{}'));}catch{}
 for(const [a,b] of [['motion','reducedMotion'],['contrast','highContrast'],['controls','largeControls']])if(typeof raw[b]!=='boolean'&&typeof old[a]==='boolean')raw[b]=old[a];
 return normalize(raw);
}
function read(){try{return readCurrent();}catch{return normalize({});}}
function apply(){
 if(!document.body)return;
 const state=read(),reduced=state.reducedMotion||state.animation==='off'||state.performance==='saving';
 document.documentElement.style.fontSize=state.font==='large'?'18px':state.font==='small'?'14px':'16px';
 document.documentElement.style.setProperty('scroll-behavior',reduced?'auto':'');
 for(const name of ['compact','spacious']){
  document.body.classList.toggle(name,state.density===name);
  document.body.classList.toggle('fw-v2-'+name,state.density===name);
 }
 document.body.classList.toggle('highcontrast',state.highContrast);
 document.body.classList.toggle('fw-v2-contrast',state.highContrast);
 document.body.classList.toggle('fw-v2-reduced',reduced);
 document.body.classList.toggle('fw-v2-large-controls',state.largeControls);
}
function write(patch){
 let current;try{current=readCurrent();}catch(error){return {ok:false,state:normalize({}),error};}
 const input=record(patch),next=normalize({...current,...input,notifications:{...current.notifications,...record(input.notifications)}});
 try{localStorage.setItem(KEY,JSON.stringify(next));apply();window.dispatchEvent(new Event('fw-settings-v2-changed'));return {ok:true,state:next};}
 catch(error){return {ok:false,state:current,error};}
}
function activity(){
 let value={};try{value=JSON.parse(localStorage.getItem('fw:hub:home:v1')||'{}')||{};}catch{}
 const visits=Object.values(record(value.visits)).filter(v=>v&&Number.isFinite(v.count)&&v.count>0);
 return {projectsOpened:visits.length,projectOpenCount:visits.reduce((n,v)=>n+Math.min(100000,Math.floor(v.count)),0),lastOpenAt:visits.reduce((n,v)=>Number.isFinite(v.last)?Math.max(n,Math.min(Date.now(),v.last)):n,0)};
}
// Test actual read/write/remove access without modifying any saved preference.
function storageAvailable(){
 let key='fw-settings-probe-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 let written=false;
 try{
  if(localStorage.getItem(key)!==null)return false;
  localStorage.setItem(key,'1');written=true;
  const readable=localStorage.getItem(key)==='1';
  localStorage.removeItem(key);written=false;
  return readable;
 }catch{if(written)try{localStorage.removeItem(key);}catch{}return false;}
}
// Reset only the explicit local appearance/convenience keys, never account or play history.
function reset(){
 const keys=[KEY,'fw-comfort-mode-v1','fw.hub.palette.v1','fw.smartReturn.enabled.v1'];
 let before;
 try{
  before=keys.map(key=>localStorage.getItem(key));
  if(!storageAvailable())return false;
  keys.slice(0,3).forEach(key=>localStorage.removeItem(key));
  localStorage.setItem(keys[3],'false');
  return true;
 }catch{
  if(before)keys.forEach((key,i)=>{try{if(before[i]===null)localStorage.removeItem(key);else localStorage.setItem(key,before[i]);}catch{}});
  return false;
 }
}
window.FormwheelSettings=Object.freeze({read,write,normalize,apply,activity,storageAvailable,reset});
window.addEventListener('storage',event=>{if(event.key===KEY||event.key===null){apply();window.dispatchEvent(new Event('fw-settings-v2-changed'));}});
window.addEventListener('focus',apply);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});else apply();
})();
