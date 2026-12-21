(function(){
'use strict';
const data=window.FWRealCTF,id=document.body.dataset.site,site=data.sites.find(s=>s.id===id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function solvedAnswers(){let ids=[];try{const v=JSON.parse(localStorage.getItem('fw-ctf-progress-v1')||'[]');if(Array.isArray(v))ids=v}catch{}const out={};for(const p of data.problems)if(ids.includes(p.id))out[p.number]=p.answer;return out}
const mine=data.problems.filter(p=>p.site===id),focus=Number(new URLSearchParams(location.search).get('q'))||0;
document.title=site.name+' · Formwheel CTF REAL';
document.getElementById('brand').textContent=site.name;document.getElementById('url').textContent='https://'+site.host+'/ (가상 사이트)';
document.getElementById('title').textContent=site.name;document.getElementById('tagline').textContent=site.tagline;
let filter='all';const tabs=document.getElementById('tabs'),list=document.getElementById('list');
function draw(){
  const answers=solvedAnswers();list.replaceChildren();
  for(const p of mine){if(filter!=='all'&&p.kind!==filter)continue;
    const card=el('article','card');card.id='q'+p.number;card.dataset.focus=String(p.number===focus);
    card.append(el('p','tag','#'+p.number+' · '+data.kinds[p.kind]+' · '+p.difficulty),el('h2','',p.title),el('p','muted',p.prompt),el('pre','',data.resolve(p.evidence,answers)));
    const a=el('a','','FLAG 제출 화면 →');a.href='../CTF.html?que='+p.number;card.append(a);list.append(card);
  }
  if(!list.children.length)list.append(el('p','muted','이 분류에는 자료가 없습니다.'));
}
const kinds=['all',...new Set(mine.map(p=>p.kind))];
for(const k of kinds){const b=el('button','',k==='all'?'전체':data.kinds[k]);b.type='button';b.setAttribute('aria-pressed',String(k===filter));b.onclick=()=>{filter=k;for(const x of tabs.children)x.setAttribute('aria-pressed',String(x===b));draw()};tabs.append(b)}
const other=document.getElementById('other');
for(const s of data.sites){if(s.id===id)continue;const a=el('a','',s.name);a.href='./'+s.id+'.html';other.append(a)}
draw();window.addEventListener('storage',draw);
if(focus){const t=document.getElementById('q'+focus);if(t)t.scrollIntoView({block:'start'})}
})();
