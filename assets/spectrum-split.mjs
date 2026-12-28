import {SPECTRUM_STAGES,traceSpectrum,mirrorEnds,WIDTH,HEIGHT,PRISM,SOURCE,COLORS} from '../shared/spectrum-split.mjs';
const palette={red:'#ff6475',green:'#4ade80',blue:'#60a5fa'}, labels={red:'R · 빨강',green:'G · 초록',blue:'B · 파랑'};
const KEY='fw-optical-spectrum-split-v1';
export function mountSpectrum(main){
  // Keep this mode independent of normal chapter, GENESIS and mission progress.
  main.classList.add('spectrum-split');
  main.innerHTML=`<a href="./">← Formwheel Hub</a><h1>🔦 OPTICAL CHAOS · SPECTRUM SPLIT</h1>
    <nav aria-label="챕터 선택" style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><a href="./optical-chaos.html?chapter=1">Chapter 1 · Prism</a><a href="./optical-chaos.html?chapter=2">Chapter 2 · Classic Nightmare</a><a href="./optical-chaos.html?chapter=3">Chapter 3 · Practice</a><a href="./optical-chaos.html?chapter=4">Chapter 4 · Classic Nightmare</a><a href="./optical-chaos.html?chapter=5" aria-current="page">Chapter 5 · Spectrum Split</a><a href="./optical-chaos.html?chapter=6">Chapter 6 · Double Beam</a></nav>
    <p>프리즘과 거울을 함께 조절해 빨강(R)·초록(G)·파랑(B) 광선을 각각의 수신기에 동시에 보내세요. 모든 표시된 거울을 순서대로 거쳐야 성공입니다.</p>
    <div class="game-layout"><div class="board"><canvas width="900" height="560" id="spectrum-scene" aria-label="세 가지 색의 광학 반사 퍼즐"></canvas></div>
    <div class="panel"><label for="spectrum-stage">스테이지 <select id="spectrum-stage"></select></label>
    <p id="spectrum-progress"></p><p id="spectrum-hits" aria-live="polite"></p>
    <div id="spectrum-controls"></div>
    <div class="action-row"><button id="spectrum-fire">🔦 발사</button><button id="spectrum-preview" aria-pressed="false">광선 미리보기: 끔</button><button id="spectrum-reset">다시 시작</button><button id="spectrum-next" disabled>다음 스테이지 →</button></div>
    <p id="spectrum-status" role="status"></p><small>정수 각도만 사용합니다. 프리즘 회전은 세 광선 모두에 영향을 줍니다. 이 모드는 별도 기기 기록으로 저장되며 기존 진행률·공식 미션에 합산되지 않습니다.</small></div></div>`;
  const $=id=>main.querySelector('#'+id),canvas=$('spectrum-scene'),ctx=canvas.getContext('2d');
  let level=0,step=0,angles=[],won=false,fired=false,preview=false,attempts=0,completed=new Set(),canSave=true;
  try{const raw=localStorage.getItem(KEY);if(raw!==null){const data=JSON.parse(raw);if(!Array.isArray(data)||data.some(v=>!Number.isInteger(v)||v<0||v>=SPECTRUM_STAGES.length))canSave=false;else completed=new Set(data)}}catch{canSave=false}
  const stage=()=>SPECTRUM_STAGES[level];
  const status=t=>{$('spectrum-status').textContent=t};
  const line=(a,b,color,w=4)=>{ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()};
  const circle=(p,r,fill,stroke)=>{ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.beginPath();ctx.arc(...p,r,0,Math.PI*2);ctx.fill();ctx.stroke()};
  const label=(p,text,color='#e2e8f0')=>{ctx.fillStyle=color;ctx.font='bold 24px system-ui';ctx.textAlign='center';ctx.fillText(text,...p)};
  function render(){
    const s=stage();ctx.fillStyle='#111c32';ctx.fillRect(0,0,WIDTH,HEIGHT);
    for(let x=0;x<=WIDTH;x+=50)line([x,0],[x,HEIGHT],'#23344c',1);
    for(let y=0;y<=HEIGHT;y+=50)line([0,y],[WIDTH,y],'#23344c',1);
    for(const [x,y,w,h] of s.walls){ctx.fillStyle='#9f1239';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#fda4af';ctx.strokeRect(x,y,w,h)}
    const result=traceSpectrum(s,step,angles);
    if(fired||preview){line(SOURCE,PRISM,'#fff',5);for(const ray of result.rays)for(const [a,b] of ray.segments)line(a,b,palette[ray.color],5)}
    circle(SOURCE,12,'#fff','#e2e8f0');label([SOURCE[0]+12,SOURCE[1]+39],'빛');
    ctx.save();ctx.translate(...PRISM);ctx.rotate(step*Math.PI/180);ctx.fillStyle='#c4b5fd';ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-22,23);ctx.lineTo(0,-25);ctx.lineTo(22,23);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();label([PRISM[0],PRISM[1]+49],'P');
    s.mirrors.forEach((m,i)=>{const [a,b]=mirrorEnds(m,angles[i]);line(a,b,'#e2e8f0',7);circle(m.p,5,palette[m.color],'#fff');label([m.p[0],m.p[1]-18],'M'+(i+1),palette[m.color])});
    s.targets.forEach((p,i)=>{const color=COLORS[i];circle(p,15,palette[color],fired&&result.rays[i].hit?'#fff':'#94a3b8');label([p[0],p[1]-21],color[0].toUpperCase(),palette[color])});
    $('spectrum-hits').textContent=fired?result.rays.map(r=>labels[r.color]+(r.hit?' ✓':' ✗')).join('　'):'R · G · B 모두 맞혀 보세요.';
    $('spectrum-progress').textContent='완료 '+completed.size+' / '+SPECTRUM_STAGES.length+' · 발사 '+attempts+'회';
    return result;
  }
  function update(){won=false;fired=false;$('spectrum-next').disabled=true;status('각도 변경 · 다시 발사하세요.');render()}
  function control(name,index,min,max,value){
    const wrap=document.createElement('label');wrap.className='spectrum-angle';wrap.textContent=name+' ';
    const out=document.createElement('output'),range=document.createElement('input');range.type='range';range.min=min;range.max=max;range.step='1';range.value=value;range.setAttribute('aria-label',name+' 각도');out.textContent=value+'°';
    range.addEventListener('input',()=>{const v=Number(range.value);if(index<0)step=v;else angles[index]=v;out.textContent=v+'°';update()});
    wrap.append(out,range);return wrap;
  }
  function load(){
    step=0;angles=stage().mirrors.map(()=>0);won=false;fired=false;attempts=0;$('spectrum-next').disabled=true;
    $('spectrum-stage').value=String(level);
    $('spectrum-controls').replaceChildren(control('P · 프리즘',-1,-15,15,step),...stage().mirrors.map((m,i)=>control('M'+(i+1)+' · '+labels[m.color],i,-90,90,angles[i])));
    status('거울 및 프리즘 각도를 조절하세요.');render();
  }
  SPECTRUM_STAGES.forEach((s,i)=>{const opt=document.createElement('option');opt.value=i;opt.textContent=(i+1)+' / '+SPECTRUM_STAGES.length+' · 거울 '+s.mirrors.length+'개';$('spectrum-stage').append(opt)});
  $('spectrum-stage').onchange=()=>{level=Number($('spectrum-stage').value);load()};
  $('spectrum-reset').onclick=load;
  $('spectrum-preview').onclick=()=>{preview=!preview;$('spectrum-preview').setAttribute('aria-pressed',String(preview));$('spectrum-preview').textContent='광선 미리보기: '+(preview?'켬':'끔');render()};
  $('spectrum-fire').onclick=()=>{
    fired=true;attempts++;const result=render();won=result.won;$('spectrum-next').disabled=!won||level===SPECTRUM_STAGES.length-1;
    if(!won){status('수신 완료 '+result.rays.filter(r=>r.hit).length+' / 3 · 모든 색을 동시에 맞혀야 합니다.');return}
    completed.add(level);let saved=false;
    if(canSave)try{
      const raw=localStorage.getItem(KEY),prior=raw===null?[]:JSON.parse(raw);
      if(!Array.isArray(prior)||prior.some(v=>!Number.isInteger(v)||v<0||v>=SPECTRUM_STAGES.length))throw Error('invalid progress');
      for(const v of prior)completed.add(v);localStorage.setItem(KEY,JSON.stringify([...completed]));saved=true;
    }catch{canSave=false}
    status('🎉 3 / 3 동시 수신 성공!'+(level===SPECTRUM_STAGES.length-1?' 마지막 스테이지 완료!':'')+(saved?'':' 기기 저장 불가 · 이번 세션만 유지'));render();
  };
  $('spectrum-next').onclick=()=>{if(won&&level<SPECTRUM_STAGES.length-1){level++;load()}};
  load();
}
