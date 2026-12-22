(()=>{'use strict';
const api=window.FormWorld,el=id=>document.getElementById(id),map=el('map'),svg=el('routes'),ns='http://www.w3.org/2000/svg';
let current={};
const ranks=[api.nodes.slice(0,6),api.nodes.slice(6,12),api.nodes.slice(12,15),api.nodes.slice(15)];
function tag(t,text,cls){const e=document.createElement(t);if(text)e.textContent=text;if(cls)e.className=cls;return e}
function draw(){svg.replaceChildren();const base=map.getBoundingClientRect();
 const path=(from,to,done)=>{const a=el('node-'+from)||el(from),b=el('node-'+to);if(!a||!b)return;const ar=a.getBoundingClientRect(),br=b.getBoundingClientRect(),x=ar.left+ar.width/2-base.left,y=ar.bottom-base.top,u=br.left+br.width/2-base.left,v=br.top-base.top,m=(y+v)/2;
 const p=document.createElementNS(ns,'path');p.setAttribute('d','M '+x+' '+y+' C '+x+' '+m+' '+u+' '+m+' '+u+' '+v);p.setAttribute('stroke',done?'#78e6c5':'#607b77');p.setAttribute('stroke-width',done?'2.5':'1.6');p.setAttribute('fill','none');if(!done)p.setAttribute('stroke-dasharray','5 7');svg.append(p)};
 for(const n of api.nodes){if(!current[n.id]?.visible)continue;for(const id of n.requires.length?n.requires:['start']){if(id==='start'||current[id]?.complete)path(id,n.id,current[n.id].complete)}}
}
function render(){const focus=document.activeElement?.id;
 try{current=api.snapshot(localStorage);el('status').textContent='';}catch{current=api.snapshot({length:0});el('status').textContent='저장소를 읽을 수 없습니다. 저장 허용 후 다시 시도하세요.';}
 const primary=api.nodes.filter(n=>!n.secret),done=primary.filter(n=>current[n.id].complete).length;
 el('total').textContent=done+' / '+primary.length;el('progress').max=primary.length;el('progress').value=done;
 if(current.final.complete)el('status').textContent='세계의 중심 도달! '+(current.secret.complete?'비밀 길도 완료했습니다.':'비밀 길을 찾아보세요.');
 ranks.forEach((nodes,i)=>{const row=el('tier-'+i);row.replaceChildren();for(const n of nodes){const s=current[n.id];if(n.secret&&!s.visible)continue;const card=tag('article',null,'node '+(!s.unlocked?'fog':s.complete?'complete':'open')+(n.secret?' secret':''));card.id='node-'+n.id;
 if(!s.unlocked){card.append(tag('strong','?'),tag('small',s.visible?'연결된 갈래를 완료하세요':'미발견'));row.append(card);continue}
 card.append(tag('span',n.region,'region'),tag('strong',n.name),tag('small',n.project||'종합 관문'),tag('p',n.mission),tag('span',s.complete?'✓ 완료':s.count+' / '+n.goal,'state'));
 if(n.event){const a=tag('a',s.complete?'다시 플레이':'미션 입장');a.href=n.path+'?fw-world='+encodeURIComponent(n.id);a.id='enter-'+n.id;card.append(a)}
 row.append(card);}});
 draw();if(focus)el(focus)?.focus({preventScroll:true});
}
render();window.addEventListener('pageshow',render);window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(api.prefix))render()});if('ResizeObserver'in window)new ResizeObserver(draw).observe(map);else window.addEventListener('resize',draw);
})();