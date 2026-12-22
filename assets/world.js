/* Radial map positions are presentation only; mission IDs and progress remain unchanged. */
(function(root,factory){const layout=factory();if(typeof module==='object'&&module.exports){module.exports=layout;return}layout.mount(root)})(typeof globalThis==='undefined'?this:globalThis,function(){
'use strict';
const polar=(radius,degrees)=>({x:50+radius*Math.cos(degrees*Math.PI/180),y:50+radius*Math.sin(degrees*Math.PI/180)});
const first=['edu','create','play','connect','lab','system'],second=['typing','prompt','sudoku','two','fork','alarm'],gates=['gate1','gate2','gate3'];
const positions={final:{x:50,y:50}};
first.forEach((id,i)=>positions[id]=polar(21.5,-90+i*60));
second.forEach((id,i)=>positions[id]=polar(34,-60+i*60));
gates.forEach((id,i)=>positions[id]=polar(41.5,-30+i*120));
positions.secret=polar(41.5,150);
const colors={EDU:'#8dd1ff',CREATE:'#ffc0e5',PLAY:'#a2f5aa',CONNECT:'#f6c886',LAB:'#bdb0ff',SYSTEM:'#80e3db',GATE:'#c6b7ff',SECRET:'#f5cc79'};
const symbols={EDU:'▤',CREATE:'♫',PLAY:'◆',CONNECT:'✣',LAB:'◈',SYSTEM:'⚙',GATE:'◇',SECRET:'✦'};
function edge(from,to){const a=positions[from],b=positions[to];return a&&b?'M '+a.x+' '+a.y+' L '+b.x+' '+b.y:''}
function mount(w){const api=w.FormWorld,doc=w.document,el=id=>doc.getElementById(id),svg=el('routes'),markers=el('markers'),details=el('details');let current={},selected='final';
 const tag=(t,text,cls)=>{const e=doc.createElement(t);if(text)e.textContent=text;if(cls)e.className=cls;return e};
 const find=id=>api.nodes.find(n=>n.id===id);
 function draw(){svg.replaceChildren();
  for(const n of api.nodes){if(n.id==='final'||(n.secret&&!current[n.id].visible))continue;for(const id of n.requires.length?n.requires:['final']){
    if(id!=='final'&&!current[id]?.unlocked)continue;
    const p=doc.createElementNS('http://www.w3.org/2000/svg','path'),done=id==='final'?current[n.id].complete:current[id].complete&&current[n.id].complete;
    p.setAttribute('d',edge(id,n.id));p.setAttribute('stroke',done?'#91f8d7':current[n.id].unlocked?colors[n.region]||'#8ba8a3':'#536967');p.setAttribute('stroke-width',done?'2.8':'1.5');p.setAttribute('vector-effect','non-scaling-stroke');p.setAttribute('fill','none');if(!done&&!current[n.id].unlocked)p.setAttribute('stroke-dasharray','4 5');svg.append(p);
  }}
 }
 function showDetails(){for(const b of markers.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.regionId===selected));details.replaceChildren();const n=find(selected),s=current[selected];
  if(selected==='final'){details.append(tag('span','HUB · 시작점','region'),tag('h2',s.complete?'세계의 중심 도달!':'어느 방향으로 탐험할까요?'),tag('p','여섯 생태계에서 미션을 해결하면 새로운 가지와 종합 관문이 열립니다.'),tag('p','최종 관문 '+n.requires.filter(id=>current[id].complete).length+' / '+n.requires.length,'state'));return}
  if(!s.unlocked){details.append(tag('span','검은 안개','region'),tag('h2','미발견 지역'),tag('p',s.visible?'연결된 갈래를 모두 완료하면 이 지역이 열립니다.':'앞선 탐험을 진행하면 새로운 경로가 나타납니다.'));return}
  details.append(tag('span',n.region,'region'),tag('h2',n.name),tag('p',(n.project?n.project+' · ':'')+n.mission),tag('p',s.complete?'✓ 미션 완료':s.count+' / '+n.goal,'state'));
  if(n.event){const a=tag('a',s.complete?'다시 플레이':'미션 입장');a.href=n.path+'?fw-world='+encodeURIComponent(n.id);a.id='enter-'+n.id;details.append(a)}
 }
 function render(){const focus=doc.activeElement?.id;try{current=api.snapshot(w.localStorage);el('status').textContent=''}catch{current=api.snapshot({length:0});el('status').textContent='저장소를 읽을 수 없습니다. 저장 허용 후 다시 시도하세요.'}
  const primary=api.nodes.filter(n=>!n.secret),done=primary.filter(n=>current[n.id].complete).length;el('total').textContent=done+' / '+primary.length;el('progress').max=primary.length;el('progress').value=done;
  if(current.final.complete)el('status').textContent='세계의 중심 도달! '+(current.secret.complete?'비밀 길도 완료했습니다.':'비밀 길을 찾아보세요.');
  markers.replaceChildren();
  for(const n of [find('final'),...api.nodes.filter(n=>n.id!=='final')]){const s=current[n.id];if(n.secret&&!s.visible)continue;const isHub=n.id==='final',hidden=!s.unlocked&&!isHub,pos=positions[n.id];if(!pos)continue;
   const b=tag('button',null,'marker '+(isHub?'hub-node':first.includes(n.id)?'inner':second.includes(n.id)?'outer':n.secret?'secret':'gate')+(hidden?' fog':s.complete?' complete':''));b.type='button';b.id='node-'+n.id;b.dataset.regionId=n.id;b.style.setProperty('--x',pos.x+'%');b.style.setProperty('--y',pos.y+'%');if(!hidden)b.style.setProperty('--tone',isHub?'#8af5d1':colors[n.region]);
   b.setAttribute('aria-label',isHub?'HUB · 탐험 시작점'+(s.complete?' · 최종 관문 완료':''):hidden?'미발견 지역':n.region+' · '+n.name+(s.complete?' · 완료':' · 선택 가능'));
   b.append(tag('span',isHub?'⌂':hidden?'?':s.complete?'✓':symbols[n.region],'symbol'),tag('span',isHub?'HUB':hidden?'':first.includes(n.id)?n.region:n.project||'관문','name'));
   b.onclick=()=>{selected=n.id;showDetails()};markers.append(b);
  }
  if(!el('node-'+selected))selected='final';draw();showDetails();if(focus)el(focus)?.focus({preventScroll:true});
 }
 render();w.addEventListener('pageshow',render);w.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(api.prefix))render()});
}
return {positions,edge,mount};
});
