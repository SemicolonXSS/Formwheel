import {getApps} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getDatabase,ref,onValue} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import {END,ranking} from './awards-2026-model.mjs';
const app=getApps().find(a=>a.name==='[DEFAULT]'),cards=document.getElementById('cards');
if(app&&cards){
 const db=getDatabase(app);let started=false,offset=0,clock=false,winners=new Map();
 const decorate=()=>{for(const card of cards.querySelectorAll('[data-discovery-name]')){
 const row=winners.get(card.dataset.discoveryName);let badge=card.querySelector('[data-awards-2026]');
 if(!row){badge?.remove();continue}
 if(!badge){badge=document.createElement('span');badge.dataset.awards2026='';badge.style.cssText='display:inline-block;margin:6px;padding:4px 8px;border-radius:8px;background:#fff0bc;color:#513600;font-weight:700;font-size:12px';card.append(badge)}
 badge.textContent=['','🥇','🥈','🥉'][row.rank]+' FORM AWARDS 2026 · '+row.rank+'위';
 }};
 const start=()=>{if(started||!clock||Date.now()+offset<END)return;started=true;onValue(ref(db,'formwheelV2/awards/2026/results'),s=>{const result=s.val();winners=new Map((result?ranking(result.counts):[]).filter(p=>p.rank<=3).map(p=>[p.name,p]));decorate()},()=>{})};
 onValue(ref(db,'.info/serverTimeOffset'),s=>{offset=Number(s.val())||0;clock=true;start()});
 setInterval(start,60000);
 new MutationObserver(decorate).observe(cards,{childList:true});
}
