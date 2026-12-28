import {DOUBLE_BEAM_STAGES,traceDoubleBeam,mirrorEnds,WIDTH,HEIGHT} from '../shared/double-beam.mjs?v=20261229';
const palette=['#2ee7ee','#ffbd52'],names=['A · 청록','B · 호박'],KEY='fw-optical-double-beam-v1';
const chapters=['Prism','Classic Nightmare','Practice','Classic Nightmare','Spectrum Split','Double Beam'];
export function mountDoubleBeam(main){
 main.classList.add('double-beam');
 main.innerHTML=`<a href="./">← Formwheel Hub</a><h1>🔦 OPTICAL CHAOS · DOUBLE BEAM</h1>
 <nav aria-label="챕터 선택" style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0">${chapters.map((name,i)=>'<a href="./optical-chaos.html?chapter='+(i+1)+'"'+(i===5?' aria-current="page"':'')+'>Chapter '+(i+1)+' · '+name+'</a>').join('')}</nav>
 <p>A와 B, 서로 다른 광원 두 개가 M1 거울을 공유합니다. 같은 각도로 두 광선을 각각의 수신기에 보내세요.</p>
 <div class="game-layout"><div class="board"><canvas width="900" height="560" id="double-scene" aria-label="두 광원이 공용 거울에서 반사되는 광학 퍼즐"></canvas><p class="double-legend"><span>🔷 A → A</span><span>🔶 B → B</span><span>◆ M1 공용 거울</span></p></div>
 <div class="panel"><label for="double-stage">스테이지 <select id="double-stage"></select></label><p id="double-progress"></p>
 <p id="double-hits" aria-live="polite"></p><p id="double-routes"></p><div id="double-controls"></div>
 <div class="action-row"><button id="double-fire">🔦 발사</button><button id="double-preview" aria-pressed="false">미리보기: 끔</button><button id="double-reset">다시 시작</button><button id="double-next" disabled>다음 스테이지 →</button></div>
 <p id="double-status" role="status"></p><small>정수 각도를 조절하세요. 같은 거울을 두 광선이 함께 사용하며, 각 경로의 모든 지정 거울을 순서대로 거쳐야 성공합니다. 별도 기기 기록이며 기존 챕터 및 공식 미션에는 합산되지 않습니다.</small></div></div>`;
 const $=id=>main.querySelector('#'+id),ctx=$('double-scene').getContext('2d');
 let level=0,angles=[],fired=false,preview=false,won=false,attempts=0,completed=new Set(),canSave=true;
 const stage=()=>DOUBLE_BEAM_STAGES[level];
 function parse(raw){const data=raw===null?[]:JSON.parse(raw);if(!Array.isArray(data)||data.some(v=>!Number.isInteger(v)||v<0||v>=DOUBLE_BEAM_STAGES.length))throw Error('invalid progress');return data}
 try{completed=new Set(parse(localStorage.getItem(KEY)))}catch{canSave=false}
 function status(t){$('double-status').textContent=t}
 function line(a,b,color,w=3,dash=[]){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();ctx.setLineDash([])}
 function circle(p,r,fill,stroke){ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.beginPath();ctx.arc(...p,r,0,Math.PI*2);ctx.fill();ctx.stroke()}
 function label(p,text,color='#e2e8f0'){ctx.fillStyle=color;ctx.font='bold 22px system-ui';ctx.textAlign='center';ctx.fillText(text,...p)}
 function render(){
  const s=stage(),result=traceDoubleBeam(s,angles);
  ctx.fillStyle='#0c1830';ctx.fillRect(0,0,WIDTH,HEIGHT);
  for(let x=0;x<=WIDTH;x+=50)line([x,0],[x,HEIGHT],'#20344b',1);
  for(let y=0;y<=HEIGHT;y+=50)line([0,y],[WIDTH,y],'#20344b',1);
  for(const [x,y,w,h] of s.walls){ctx.fillStyle='#8e334c';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#fda4af';ctx.strokeRect(x,y,w,h)}
  if(fired||preview)for(const [i,ray] of result.rays.entries())for(const [a,b] of ray.segments)line(a,b,palette[i],5,i===1?[15,6]:[]);
  s.sources.forEach((source,i)=>{
   circle(source.p,14,'#16263d',palette[i]);label([source.p[0],source.p[1]-23],String.fromCharCode(65+i)+' 광원',palette[i]);
   const a=source.angle*Math.PI/180;line(source.p,[source.p[0]+Math.cos(a)*42,source.p[1]+Math.sin(a)*42],palette[i],3,i===1?[10,4]:[]);
  });
  s.mirrors.forEach((m,i)=>{const [a,b]=mirrorEnds(m,angles[i]);line(a,b,m.shared?'#d1b7ff':'#e2e8f0',7);circle(m.p,6,m.shared?'#a78bfa':'#94a3b8','#fff');label([m.p[0],m.p[1]-22],'M'+(i+1)+(m.shared?' ◆':''),m.shared?'#d1b7ff':'#fff')});
  s.targets.forEach((p,i)=>{const hit=fired&&result.rays[i].hit;circle(p,16,hit?palette[i]:'#15223a',palette[i]);label([p[0],p[1]+7],String.fromCharCode(65+i),hit?'#0c1830':palette[i]);label([p[0],p[1]-26],'수신기',palette[i])});
  $('double-hits').textContent=fired?result.rays.map((r,i)=>names[i]+(r.hit?' ✓':' ✗')).join('　'):'두 수신기 모두 맞혀 보세요.';
  $('double-progress').textContent='완료 '+completed.size+' / '+DOUBLE_BEAM_STAGES.length+' · 발사 '+attempts+'회';
  return result;
 }
 function update(){won=false;fired=false;$('double-next').disabled=true;status('각도 변경 · 다시 발사하세요.');render()}
 function control(m,index){
  const wrap=document.createElement('div');wrap.className='double-angle';
  const id='double-angle-'+index,label=document.createElement('label');label.htmlFor=id;label.textContent='M'+(index+1)+(m.shared?' · 공용 거울':' · 반사 거울');
  const out=document.createElement('output');out.value='0°';out.htmlFor=id;label.append(out);
  const row=document.createElement('div');row.className='double-angle-row';
  const range=document.createElement('input');range.id=id;range.type='range';range.min=-90;range.max=90;range.step=1;range.value=0;
  function set(value){angles[index]=Math.max(-90,Math.min(90,value));range.value=angles[index];out.value=angles[index]+'°';update()}
  const step=(delta)=>{const b=document.createElement('button');b.type='button';b.textContent=delta<0?'−1°':'+1°';b.setAttribute('aria-label','M'+(index+1)+(delta<0?' 각도 1도 감소':' 각도 1도 증가'));b.onclick=()=>set(angles[index]+delta);return b};
  range.oninput=()=>set(Number(range.value));row.append(step(-1),range,step(1));wrap.append(label,row);return wrap;
 }
 function load(){
  angles=stage().mirrors.map(()=>0);fired=false;won=false;attempts=0;$('double-next').disabled=true;
  $('double-stage').value=String(level);
  $('double-controls').replaceChildren(...stage().mirrors.map(control));
  $('double-routes').textContent=stage().routes.map((route,i)=>String.fromCharCode(65+i)+' : '+route.map(m=>'M'+(m+1)).join(' → ')+' → 수신').join(' / ');
  status('M1 각도 하나를 조절하면 양쪽 광선이 함께 바뀝니다.');render();
 }
 DOUBLE_BEAM_STAGES.forEach((s,i)=>{const opt=document.createElement('option');opt.value=i;opt.textContent=(i+1)+' / '+DOUBLE_BEAM_STAGES.length+' · 거울 '+s.mirrors.length+'개 · 벽 '+s.walls.length+'개';$('double-stage').append(opt)});
 $('double-stage').onchange=()=>{level=Number($('double-stage').value);load()};
 $('double-reset').onclick=load;
 $('double-preview').onclick=()=>{preview=!preview;$('double-preview').setAttribute('aria-pressed',String(preview));$('double-preview').textContent='미리보기: '+(preview?'켬':'끔');render()};
 $('double-fire').onclick=()=>{
  fired=true;attempts++;const result=render();won=result.won;$('double-next').disabled=!won||level===DOUBLE_BEAM_STAGES.length-1;
  if(!won){status('동시 수신 '+result.rays.filter(r=>r.hit).length+' / 2 · 두 광선 모두 맞혀야 합니다.');return}
  completed.add(level);let saved=false;
  if(canSave)try{for(const v of parse(localStorage.getItem(KEY)))completed.add(v);localStorage.setItem(KEY,JSON.stringify([...completed]));saved=true}catch{canSave=false}
  status('🎉 2 / 2 동시 수신 성공!'+(level===DOUBLE_BEAM_STAGES.length-1?' 마지막 스테이지 완료!':'')+(saved?'':' 기기 저장 불가 · 이번 세션만 유지'));render();
 };
 $('double-next').onclick=()=>{if(won&&level<DOUBLE_BEAM_STAGES.length-1){level++;load()}};
 load();
}
