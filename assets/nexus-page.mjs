import {categories,recipes,KEY,records,state,sync,balance,fuse,summary,rankSignal} from './nexus-core.mjs';
const $=id=>document.getElementById(id), el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const add=(parent,...children)=>parent.append(...children);
const link=(text,href)=>{const a=el('a',text);a.href=href;return a};
const byId=id=>categories.find(c=>c.id===id);
const guides=['Polyrhythm 10점 또는 Afterbeat 정확도 50% 이상 곡 기록','Reflex 전체 성공 측정과 최고 평균 기록','Optical Chaos 도움 없는 클리어 / Sudoku 힌트 없는 완료','PVP 공식 Boss Rush 티어 승급','Escape 최고 통과 구역','RULETORY 채굴기·저장고 사용 및 광석 5개','Code 언어별 해결 문제','Edu 정답 5문제'];
let current=state(null),storageOK=true,busy=false;
function read(){try{return state(JSON.parse(localStorage.getItem(KEY)))}catch{storageOK=false;return current}}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));storageOK=true;current=s;return true}catch{storageOK=false;return false}}
function render(){
 const x=summary(current);$('level').textContent='Lv. '+x.level;$('xp').value=x.xp%100;$('xp-text').textContent=x.xp+' XP · 다음 레벨까지 '+(100-x.xp%100)+' XP';
 $('total').textContent=x.total;$('cores').textContent=x.cores;$('regions').textContent=x.regions+'/8';
 $('world').querySelectorAll('.node').forEach(n=>n.remove());$('energies').replaceChildren();$('recipes').replaceChildren();
 categories.forEach((c,i)=>{
  const n=el('span',c.icon,'node'+(current.earned[c.id]>=3?'':' locked'));n.style.color=c.color;n.style.left=(50+38*Math.cos(i*Math.PI/4-Math.PI/2))+'%';n.style.top=(50+38*Math.sin(i*Math.PI/4-Math.PI/2))+'%';n.title=c.name+(current.earned[c.id]>=3?' 개방':' 미개방');$('world').append(n);
  const card=el('article',null,'panel energy');card.style.setProperty('--accent',c.color);
  const links=el('div',null,'linkrow');c.projects.forEach(([name,href])=>links.append(link(name+' ↗',href)));
  add(card,el('h3',c.icon+' '+c.name),el('strong',balance(current,c.id)+' NE'),el('p','누적 '+current.earned[c.id]+' · '+(current.earned[c.id]>=3?'구역 개방':'3 NE에 구역 개방'),'small'),el('p',guides[i],'small'),links);$('energies').append(card);
 });
 recipes.forEach((r,i)=>{
  const card=el('article',null,'panel'),button=el('button','합성하기');button.disabled=!storageOK||busy||balance(current,r[0])<3||balance(current,r[1])<3;
  button.onclick=()=>mutate(s=>fuse(s,i),'합성 완료: '+r[2]);
  add(card,el('h3',r[2]),el('p',byId(r[0]).name+' 3 + '+byId(r[1]).name+' 3 NE'),el('p','보유 '+current.fusion[i]+'개','small'),button);$('recipes').append(card)
 });
 $('quests').replaceChildren();
 [['첫 발견',x.total,1],['세계 개척',x.regions,4],['첫 합성',x.cores,1],['완전한 세계',x.regions,8],['NEXUS 성장',x.level,10]].forEach(([name,value,goal])=>{
 const row=el('div',null,'quest');add(row,el('span',name),el('strong',value>=goal?'✓ 완료':value+' / '+goal));$('quests').append(row)
 });
}
async function mutate(transform,message){
 if(busy)return;busy=true;
 const run=()=>{
  const previous=read(),next=transform(previous);
  if(!next){current=previous;$('status').textContent='에너지가 부족합니다.';return}
  if(save(next))$('status').textContent=message;
  else $('status').textContent='저장할 수 없습니다. 브라우저 저장 설정을 확인하세요.';
 };
 try{if(navigator.locks?.request)await navigator.locks.request(KEY,run);else run()}catch{$('status').textContent='기록 처리 실패. 다시 시도하세요.'}
 finally{busy=false;render()}
}
function refresh(){return mutate(s=>sync(s,records(localStorage)),'저장된 플레이·학습 기록을 반영했습니다.')}
$('sync').onclick=refresh;
window.addEventListener('storage',e=>{if(e.key===KEY){current=read();render()}});
window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
current=read();render();void refresh();
let rankBusy=false;
async function community(){
 if(rankBusy)return;rankBusy=true;$('refresh-rank').disabled=true;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 try{
  const r=await fetch('https://formwheel-default-rtdb.firebaseio.com/formwheelV2/publicVisitorCounts/formRank.json',{cache:'no-store',credentials:'omit',signal:controller.signal});
  if(!r.ok)throw Error('network');const result=rankSignal(await r.json());if(!result)throw Error('stale');
  $('community').value=result.progress;$('community-status').textContent=result.progress+'/8 분야 활성화 · '+new Date(result.updatedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
  const targets=result.rows.filter(r=>r.qualified&&r.weekPoints!==null).sort((a,b)=>a.weekPoints-b.weekPoints).slice(0,3);
  $('recommendation').replaceChildren(el('h3','FormRank · 이용자 점수가 낮은 프로젝트'));
  if(targets.length)targets.forEach(t=>{const row=el('div',null,'quest');add(row,link(t.name,t.href),el('span','주간 이용자 항목 +'+t.weekPoints));$('recommendation').append(row)});
  else $('recommendation').append(el('p','비교할 수 있는 활동 데이터가 아직 없어요.'));
 }catch{$('community').removeAttribute('value');$('community-status').textContent='최신 집계 없음 · 목표 진행률 확인 대기';$('recommendation').replaceChildren()}
 finally{clearTimeout(timer);rankBusy=false;$('refresh-rank').disabled=false}
}
$('refresh-rank').onclick=community;void community();
let clientPromise;
async function rankClient(){
 if(!clientPromise)clientPromise=(async()=>{
  const [{initializeApp,getApps},{getAuth,onAuthStateChanged},{getFunctions,httpsCallable}]=await Promise.all([
   import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js')]);
  const app=getApps().find(a=>a.name==='[DEFAULT]')||initializeApp({apiKey:'AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE',authDomain:'formwheel.firebaseapp.com',databaseURL:'https://formwheel-default-rtdb.firebaseio.com',projectId:'formwheel',appId:'1:431583088241:web:74e0e34ea1e3e1170c55d0'});
  const auth=getAuth(app);await new Promise(resolve=>{const unsub=onAuthStateChanged(auth,()=>{unsub();resolve()})});
  return {auth,call:httpsCallable(getFunctions(app,'us-central1'),'nexusParticipationRank',{timeout:12000})};
 })().catch(e=>{clientPromise=null;throw e});
 return clientPromise;
}
let working=false;
async function rank(action){
 if(working)return;working=true;for(const id of ['join','list','leave'])$(id).disabled=true;$('rank-status').textContent='서버에 연결 중…';$('ranking').replaceChildren();
 try{
  const {auth,call}=await rankClient();
  if(!auth.currentUser||auth.currentUser.isAnonymous){$('rank-status').textContent='정식 Formwheel 계정 로그인 후 이용하세요.';return}
  const {data}=await call({action});$('rank-status').textContent=action==='leave'?'오늘의 참여를 취소했습니다.':data.rows?.length?'오늘 참여한 회원 · 최근 7일 참여 점수':'아직 참가자가 없습니다.';
  let place=0,last=-1;for(const [i,r] of (data.rows||[]).entries()){if(r.score!==last){place=i+1;last=r.score}const line=el('li',place+'위 · '+r.alias+' · '+r.score+'/56'+(r.me?' (나)':''));$('ranking').append(line)}
 }catch{$('rank-status').textContent='공개 참여 순위 서버가 아직 준비되지 않았거나 연결이 실패했습니다. 개인 세계에는 영향이 없습니다.'}
 finally{working=false;for(const id of ['join','list','leave'])$(id).disabled=false}
}
for(const id of ['join','list','leave'])$(id).onclick=()=>rank(id);
