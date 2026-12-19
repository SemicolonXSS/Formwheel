(() => {
'use strict';
const $=id=>document.getElementById(id), n=Number(document.body.dataset.question), api=window.FWCTFInstance;
const token=new URLSearchParams(location.hash.slice(1)).get('instance');
const source=$('evidence-source').textContent, lines=source.split('\n');
let active=null, rendered=false, blocked=false;
function feedback(message){$('status').textContent=message}
function save(patch){try{const r=api.save(n,token,patch);if(!r){update();return false}active=r;return true}catch{feedback('이 브라우저에 메모를 저장할 수 없습니다.');return false}}
function drawMarks(){document.querySelectorAll('.record').forEach((el,i)=>{const marked=active.marked.includes(i);el.setAttribute('aria-pressed',String(marked));el.querySelector('.mark').textContent=marked?'✓':'+'});$('marked-count').textContent=active.marked.filter(i=>i<lines.length).length+' / '+lines.length+' 검토'}
function mount(){
  const list=$('records');lines.forEach((line,i)=>{
    const button=document.createElement('button');button.type='button';button.className='record';button.setAttribute('aria-label',(i+1)+'번 줄 검토 표시');const num=document.createElement('span');num.className='line-number';num.textContent=String(i+1).padStart(2,'0');const label=document.createElement('code');label.textContent=line||' ';const mark=document.createElement('span');mark.className='mark';button.append(num,label,mark);button.addEventListener('click',()=>{const set=new Set(active.marked);set.has(i)?set.delete(i):set.add(i);if(save({marked:[...set]}))drawMarks()});list.append(button);
  });
  $('notes').value=active.notes||'';$('draft').value=active.draft||'';$('notes').addEventListener('input',()=>save({notes:$('notes').value}));$('draft').addEventListener('input',()=>{if(save({draft:$('draft').value}))$('draft-count').textContent=$('draft').value.length+'자'});$('draft-count').textContent=$('draft').value.length+'자';drawMarks();rendered=true;
}
function update(){
  active=api.match(n,token);if(!active){
    $('workspace').hidden=true;$('gate').hidden=false;$('session').textContent='INACTIVE';$('clock').textContent='--:--';$('session').classList.remove('running');if(!blocked){blocked=true;$('gate-title').textContent=token?'인스턴스가 만료되었거나 종료되었습니다.':'인스턴스를 먼저 실행해 주세요.'}
    return;
  }
  blocked=false;$('workspace').hidden=false;$('gate').hidden=true;$('session').textContent='ACTIVE';$('session').classList.add('running');$('clock').textContent=api.clock(active.expiresAt);$('token').textContent=active.token;$('extend').disabled=active.extensions>=2;$('extend').textContent=active.extensions>=2?'연장 한도 도달':'15분 연장 ('+(2-active.extensions)+'회 남음)';if(!rendered)mount();else drawMarks();
}
$('extend').onclick=()=>{try{if(api.extend(n,token)){feedback('인스턴스를 15분 연장했습니다.');update()}else update()}catch{feedback('연장할 수 없습니다. 브라우저 저장 공간을 확인하세요.')}};
$('stop').onclick=()=>{if(!confirm('이 인스턴스를 종료할까요? 실습 메모와 검토 표시가 사라집니다.'))return;try{api.stop(n,token);update()}catch{feedback('인스턴스를 종료할 수 없습니다.')}};
$('download').onclick=()=>{if(!api.match(n,token)){update();return}const url=URL.createObjectURL(new Blob([source+'\n'],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='FW-CTF-'+n+'-evidence.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('clear-marks').onclick=()=>{if(save({marked:[]}))drawMarks()};
$('copy-token').onclick=async()=>{if(!active)return;try{await navigator.clipboard.writeText(active.token);feedback('인스턴스 ID를 복사했습니다.')}catch{feedback('인스턴스 ID를 직접 선택해 복사해 주세요.')}};
const bits=$('bit-board');if(bits){const state=Array(8).fill(0);state.forEach((_,i)=>{const b=document.createElement('button');b.type='button';b.textContent='0';b.setAttribute('aria-label','비트 '+(7-i));b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{state[i]^=1;b.textContent=state[i];b.setAttribute('aria-pressed',String(Boolean(state[i])));$('bit-value').textContent=state.join('')});bits.append(b)})}
window.addEventListener('storage',update);window.addEventListener('pageshow',update);document.addEventListener('visibilitychange',update);setInterval(update,1000);update();
})();
