/* BETA LAB v1: fail-closed, device-local, UID-scoped feature flags. */
const FEATURES=Object.freeze([
['hub-next-3','HUB NEXT 3.0','차세대 허브 탐색 실험'],
['fw12-experimental','FW12 EXPERIMENTAL','차세대 진단 기능 실험'],
['smart-login','SMART LOGIN','인증 지속성 실험 (기존 인증 설정은 변경하지 않음)'],
['live-analytics','LIVE ANALYTICS','실시간 통계 표시 실험'],
['theme-engine','THEME ENGINE','새로운 테마 엔진 실험'],
['seren-ai','SEREN AI','추천 아이디어 실험'],
['rapid-next','RAPID NEXT','경제 시스템 샌드박스 실험 (실제 지갑 변경 없음)'],
['secret-lab','SECRET LAB','비공개 콘텐츠 실험']
]);
const PREFIX='fw.betaLab.v1.';
let account='guest',ready=false,undo=null,filter='all',identityRevision=0;
const key=()=>PREFIX+account;
const preview=document.getElementById('lab-preview');
const previewStatus=document.getElementById('preview-status');
const previewUrl='https://semicolonxss.github.io/FormLab/lab-preview.html';
let channelId;
try{
 channelId=typeof globalThis.crypto?.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
}catch{
 // Optional preview messaging namespace, not an authentication or security token.
 channelId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
}
try{
  channelId=sessionStorage.getItem('fw.betaLab.previewChannel')||channelId;
  sessionStorage.setItem('fw.betaLab.previewChannel',channelId);
}catch{}
let channel=null;
try{if(typeof BroadcastChannel==='function')channel=new BroadcastChannel('fw.betaLab.'+channelId)}catch{/* preview remains available through hash and iframe */}
let previewRevision=0,previewTimer;
const knownIds=new Set(FEATURES.map(([id])=>id));
let search='',history=[],redo=[];
function remember(previous){history.push(previous);if(history.length>20)history.shift();redo=[];}
function clearHistory(){history=[];redo=[];undo=null;}
const enabledFeatures=()=>ready?Object.entries(read()).filter(([,on])=>on).map(([id])=>id):[];
const publishSelection=()=>{try{channel?.postMessage({type:'formwheel-beta-preview',enabled:enabledFeatures()})}catch{try{channel?.close()}catch{}channel=null}};
channel?.addEventListener('message',event=>{
  if(event.data?.type==='formlab-preview-request')publishSelection();
});
function updatePreview(){
  const enabled=enabledFeatures();
  const hash='#enabled='+encodeURIComponent(enabled.join(','));
  publishSelection();
  const link=document.getElementById('lab-preview-link');
  if(link)link.href=previewUrl+hash+(channel?'&channel='+encodeURIComponent(channelId):'');
  if(!preview)return;
  const target=previewUrl+hash;
  if(preview.getAttribute('src')!==target)preview.setAttribute('src',target);
  const revision=++previewRevision;
  clearTimeout(previewTimer);
  if(previewStatus)previewStatus.textContent='미리보기 연결 확인 중…';
  previewTimer=setTimeout(()=>{
    if(previewStatus)previewStatus.textContent='미리보기 응답이 없어요. 위의 새 탭 링크로 열 수 있어요.';
  },5000);
  preview.contentWindow?.postMessage({type:'formwheel-beta-preview',enabled,revision},'*');
}
window.addEventListener('message',event=>{
  if(!preview||event.source!==preview.contentWindow||event.origin!=='null'||
     event.data?.type!=='formlab-preview-applied'||event.data.revision!==previewRevision)return;
  clearTimeout(previewTimer);
  if(previewStatus)previewStatus.textContent='미리보기 연결됨 · 활성 모듈 '+enabledFeatures().length+'개';
});
preview?.addEventListener('load',updatePreview);
window.addEventListener('storage',event=>{if(event.key===null||event.key===key()){clearHistory();render();}});
function read(){try{const v=JSON.parse(localStorage.getItem(key())||'{}');if(!v||typeof v!=='object'||Array.isArray(v))return {};return Object.fromEntries(FEATURES.map(([id])=>[id,v[id]===true]));}catch{return {};}}
function save(data){try{localStorage.setItem(key(),JSON.stringify(data));return true;}catch{return false;}}
function render(syncPreview=true){if(syncPreview)updatePreview();renderControls();document.getElementById('reset').disabled=!ready;const state=ready?read():{},root=document.getElementById('experiments');root.replaceChildren();for(const [id,name,description] of FEATURES){if(filter==='on'&&!state[id]||filter==='off'&&state[id]||!(`${name} ${description} ${id}`.toLowerCase().includes(search)))continue;const card=document.createElement('article');card.className='item';const title=document.createElement('h3');title.textContent=name;const desc=document.createElement('p');desc.textContent=description;const label=document.createElement('label');const caption=document.createElement('span');caption.textContent='실험 설정';const input=document.createElement('input');input.type='checkbox';input.checked=state[id]===true;input.disabled=!ready;input.setAttribute('aria-label',name+' 활성화');input.addEventListener('change',()=>{if(!ready){render();return;}const previous=read();const next={...previous,[id]:input.checked};if(!save(next)){input.checked=!input.checked;status('저장 실패: 기존 상태 유지');return;}remember(previous);if(filter!=='all')render(false);else renderControls();status(name+(input.checked?' 설정 ON':' 설정 OFF')+' · 설정 저장 완료');updatePreview();window.dispatchEvent(new CustomEvent('fw:beta-lab:changed',{detail:{id,enabled:input.checked}}));});label.append(caption,input);const info=document.createElement('small');info.textContent='ALPHA · 체험 모듈';card.append(title,desc,label,info);root.append(card);}if(!root.childElementCount){const empty=document.createElement('p');empty.textContent='조건에 맞는 실험이 없습니다.';root.append(empty);}}
function status(message){document.getElementById('status').textContent=message;}
document.getElementById('reset').addEventListener('click',()=>{if(!ready)return;if(!confirm('이 계정의 이 기기에서 모든 실험을 끌까요? 기존 플레이 데이터는 유지됩니다.'))return;const previous=read();if(save({})){remember(previous);render();status('모든 실험 OFF · 기존 플레이 데이터 유지');window.dispatchEvent(new Event('fw:beta-lab:reset'));}else status('초기화 실패: 저장 공간을 확인해 주세요.');});
async function init(){try{const [{getApps,initializeApp},{getAuth,onAuthStateChanged}]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js')]);const app=getApps().find(x=>x.name==='[DEFAULT]')||initializeApp({apiKey:'AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE',authDomain:'formwheel.firebaseapp.com',projectId:'formwheel',appId:'1:431583088241:web:74e0e34ea1e3e1170c55d0'});onAuthStateChanged(getAuth(app),user=>{identityRevision++;account=user?'uid:'+user.uid:'guest';clearHistory();ready=true;document.getElementById('identity').textContent=user?'로그인 계정별 이 기기 저장':'비로그인 · 이 브라우저 저장';render();},()=>{identityRevision++;ready=false;clearHistory();status('인증 확인 실패: 계정 설정 변경을 막았습니다.');render();});}catch{ready=false;status('인증 모듈을 불러오지 못했습니다. 안전을 위해 설정 변경을 차단했습니다.');render();}}
const controls=document.createElement('div');controls.style.cssText='display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:14px 0';controls.innerHTML='<strong id="lab-count" role="status"></strong><label> 표시 <select id="lab-filter"><option value="all">전체</option><option value="on">활성</option><option value="off">비활성</option></select></label><label> 검색 <input id="lab-search" type="search" placeholder="실험 이름 검색"></label><button type="button" id="lab-export">설정 내보내기</button><button type="button" id="lab-import">설정 가져오기</button><input id="lab-file" type="file" accept=".json,application/json" hidden><button type="button" id="lab-compare">활성 설정 요약</button><button type="button" id="lab-undo">변경 취소</button><button type="button" id="lab-redo">다시 적용</button><button type="button" id="lab-history">변경 이력</button><button type="button" id="lab-retry">미리보기 다시 연결</button>';document.getElementById('experiments').before(controls);const summary=document.createElement('p');summary.hidden=true;summary.setAttribute('role','status');controls.after(summary);document.getElementById('lab-compare').onclick=()=>{summary.hidden=!summary.hidden;renderControls()};
const historyPanel=document.createElement('div');historyPanel.hidden=true;controls.after(historyPanel);document.getElementById('lab-history').onclick=()=>{historyPanel.hidden=!historyPanel.hidden;renderControls()};
function renderControls(){const enabled=enabledFeatures(),count=enabled.length;document.getElementById('lab-compare').disabled=!ready;if(!ready)summary.hidden=true;summary.textContent=ready?(count?FEATURES.filter(([id])=>enabled.includes(id)).map(([,name])=>name).join(' · '):'활성 실험 없음'):'인증 확인 필요';document.getElementById('lab-count').textContent=ready?count+' / '+FEATURES.length+' 활성':'인증 확인 필요';document.getElementById('lab-export').disabled=!ready;document.getElementById('lab-import').disabled=!ready;document.getElementById('lab-undo').disabled=!ready||!history.length;document.getElementById('lab-redo').disabled=!ready||!redo.length;document.getElementById('lab-history').disabled=!ready;if(!ready)historyPanel.hidden=true;historyPanel.replaceChildren();if(ready){const p=document.createElement('p');p.textContent='현재 페이지 변경 이력: '+history.length+'개 · 다시 적용 '+redo.length+'개';historyPanel.append(p);for(const [i,state] of history.slice().reverse().entries()){const line=document.createElement('p');line.textContent=(i+1)+'단계 전: '+(FEATURES.filter(([id])=>state[id]).map(([,name])=>name).join(' · ')||'모두 OFF');historyPanel.append(line)}}}
document.getElementById('lab-filter').onchange=e=>{filter=e.target.value;render(false);};
function travel(from,to,message){if(!ready||!from.length)return;const previous=read();if(!save(from[from.length-1])){status('복원 실패: 기존 상태 유지');return}from.pop();to.push(previous);if(to.length>20)to.shift();render();status(message);window.dispatchEvent(new Event('fw:beta-lab:reset'))}
document.getElementById('lab-undo').onclick=()=>travel(history,redo,'변경을 취소했습니다.');document.getElementById('lab-redo').onclick=()=>travel(redo,history,'변경을 다시 적용했습니다.');
document.getElementById('lab-retry').onclick=()=>{if(preview){preview.removeAttribute('src');}updatePreview();};
document.getElementById('lab-search').oninput=e=>{search=e.target.value.trim().toLowerCase();render(false);};
document.getElementById('lab-export').onclick=()=>{if(!ready)return;const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,enabled:enabledFeatures()},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='beta-lab-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
const file=document.getElementById('lab-file');
document.getElementById('lab-import').onclick=()=>{if(ready)file.click();};
file.onchange=async()=>{const f=file.files[0];file.value='';if(!f||!ready)return;const owner=account,revision=identityRevision;try{if(f.size>16384)throw Error();const data=JSON.parse(await f.text());if(data?.version!==1||!Array.isArray(data.enabled)||data.enabled.length>FEATURES.length||!data.enabled.every(id=>knownIds.has(id)))throw Error();if(!ready||account!==owner||revision!==identityRevision)return;if(!confirm('이 기기의 실험 설정을 가져온 설정으로 바꿀까요?'))return;const previous=read();const next=Object.fromEntries(FEATURES.map(([id])=>[id,data.enabled.includes(id)]));if(!save(next)){status('가져오기 저장 실패');return;}remember(previous);render();status('설정 가져오기 완료');window.dispatchEvent(new Event('fw:beta-lab:reset'));}catch{status('올바른 BETA LAB 설정 파일이 아닙니다.');}};
render();init();
