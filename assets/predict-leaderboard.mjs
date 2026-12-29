import {buyChipCents,MIN_BUY_CENTS,dayKey,groupPositions} from '../shared/rank-market-core.mjs?v=9';
import {validNickname} from '../shared/predict-ranked-core.mjs?v=3';
const BOARD_URL='https://formwheel-default-rtdb.firebaseio.com/formwheelV2/predictRankedV1/publicLeaderboard.json';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined&&text!==null)e.textContent=text;if(cls)e.className=cls;return e};
const button=(label,fn)=>{const b=el('button',label);b.type='button';b.addEventListener('click',fn);return b};
const chips=c=>Number.isSafeInteger(c)?(c/100).toLocaleString('ko-KR',{maximumFractionDigits:2})+' 칩':'—';
const date=t=>Number.isFinite(t)?new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
const messages={banned:'공식 참가가 제한된 계정입니다.',renamed:'공개 닉네임 변경 완료',joined:'공식 시즌 참가 완료',resumed:'기존 공식 계정으로 참가 재개',left:'리더보드 공개 참가 종료 (기록은 보존)',claimed:'일일 10칩 지급 완료','already-claimed':'오늘 보너스는 이미 받았어요.',bought:'공식 매수 완료',sold:'공식 매도 완료','insufficient-balance':'공식 보유 칩이 부족합니다.','minimum-buy':'최소 매수는 3칩입니다.','already-owned':'이미 보유한 프로젝트입니다.','not-owned':'보유 중인 프로젝트가 아닙니다.','market-unavailable':'공식 순위 집계가 오래되어 거래를 처리하지 못했습니다.','daily-trade-limit':'오늘 공식 거래 20회 한도에 도달했습니다.','join-required':'공식 시즌에 먼저 참가하세요.','invalid-or-expired':'잘못되었거나 만료된 요청입니다.','trade-unavailable':'현재 공식 가격으로 거래할 수 없습니다.','balance-limit':'공식 잔액 한도 초과','ledger-invalid':'공식 기록을 점검 중입니다.'};
function validBoard(raw){
 if(!raw||raw.schema!==1||raw.season!=='2026-27-v1'||!Number.isSafeInteger(raw.updatedAt)||!['ready','quote-unavailable'].includes(raw.status)||!Number.isSafeInteger(raw.activeCount)||!Number.isSafeInteger(raw.rankedCount)||!Number.isSafeInteger(raw.excludedCount)||raw.activeCount<0||raw.rankedCount<0||raw.excludedCount<0)return null;
 const rows=raw.rows??[];
 if(!Array.isArray(rows)||rows.length>100||rows.some(r=>!r||!/^P-[A-F0-9]{12}$/.test(r.alias)||(r.nickname!==undefined&&(!r.nickname||!validNickname(r.nickname)))||!Number.isSafeInteger(r.rank)||r.rank<1||!Number.isSafeInteger(r.netCents)||r.netCents<0))return null;
 if(raw.status==='ready'&&!Number.isSafeInteger(raw.quoteAt))return null;
 return {...raw,rows};
}
const css=`
#predict-leaderboard{border:1px solid #83c9b9!important;background:linear-gradient(160deg,#fff,#edf9f5)!important}
#predict-leaderboard .pl-header{display:flex;gap:8px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap}
#predict-leaderboard .pl-title{font-size:20px;font-weight:850}
#predict-leaderboard .pl-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;min-width:0}
#predict-leaderboard .pl-section{min-width:0;display:grid;gap:7px;align-content:start;border:1px solid #c6e2d9;border-radius:12px;padding:10px;background:#fff}
#predict-leaderboard .pl-row{display:grid;grid-template-columns:2em minmax(0,1fr) auto;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #e2efea;font-size:13px}
#predict-leaderboard .pl-row span:nth-child(2){overflow-wrap:anywhere}
#predict-leaderboard .pl-row strong{font-variant-numeric:tabular-nums}
#predict-leaderboard .pl-list{max-height:360px;overflow:auto;min-width:0}
#predict-leaderboard .pl-me{background:#dcf7eb;font-weight:800}
#predict-leaderboard .pl-status{font-size:13px;color:#365e55;overflow-wrap:anywhere}
#predict-leaderboard .pl-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
#predict-leaderboard .pl-actions button{min-width:0;font-size:12px;overflow-wrap:anywhere}
#predict-leaderboard .pl-select,#predict-leaderboard .pl-amount,#predict-leaderboard .pl-nickname{display:grid;gap:4px;font-size:12px;min-width:0}
#predict-leaderboard select,#predict-leaderboard input{width:100%;min-width:0}
#predict-leaderboard .pl-alias{display:block;color:#365e55;font-size:10px;font-weight:400;overflow-wrap:anywhere}
#predict-leaderboard .pl-danger{color:#9b2950}
#predict-leaderboard .pl-confirmed{font-size:16px;font-weight:800}
#predict-leaderboard :is(button,select,input)[hidden],#predict-leaderboard [hidden]{display:none!important}
@media(max-width:720px){#predict-leaderboard .pl-grid{grid-template-columns:minmax(0,1fr)}}
`;
export function mountPredictLeaderboard({root,market,fetchBoard=async()=>{
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),8000);
 try{const res=await fetch(BOARD_URL,{signal:c.signal,cache:'no-store',credentials:'omit'});if(!res.ok)throw Error('leaderboard unavailable');return await res.json()}finally{clearTimeout(timer)}
},makeClient=async callbacks=>(await import('./predict-ranked-client.mjs?v=4')).createRankedClient(callbacks)}){
 if(!root||document.getElementById('predict-leaderboard'))return;
 const panel=el('section',null,'rm-panel');panel.id='predict-leaderboard';panel.setAttribute('aria-label','공식 PREDICT 리더보드');
 const header=el('div',null,'pl-header'),heading=el('div'),title=el('h2','🏆 PREDICT 공식 리더보드','pl-title');
 heading.append(title,el('p','서버 검증 시즌 · 브라우저 연습 잔액과 완전히 별도','rm-caption'));
 const refreshButton=button('↻ 순위 새로고침',()=>void refresh());header.append(heading,refreshButton);
 const boardStatus=el('p','공식 시즌 상태 확인 중…','pl-status');boardStatus.setAttribute('role','status');
 const explanation=el('p','가상 칩 100개로 시작 · KST 하루 한 번 +10칩 받기 · 기존 순위별 수익률 적용. 공식 시즌은 대출 없이 순자산으로 경쟁하고, 로그인 계정당 한 기록만 유지합니다. 실물 상품·현금·Rapid와 무관합니다.','rm-caption');
 const grid=el('div',null,'pl-grid'),leader=el('section',null,'pl-section'),profile=el('section',null,'pl-section'),rows=el('div',null,'pl-list');
 leader.append(el('h3','순자산 TOP 100'),rows);
 const more=button('전체 순위 보기',()=>{showAll=!showAll;render()});leader.append(more);
 const accountStatus=el('p','계정 연결 전','pl-status');accountStatus.setAttribute('role','status');
 const ownBalance=el('p','공식 잔액 —','pl-confirmed'),ownHoldings=el('p','','pl-status');
 const login=button('Google 계정 연결',()=>void connect(true)),join=button('공식 시즌 참가',()=>void submit('join')),claim=button('오늘 +10칩 받기',()=>void submit('claim'));
 const leave=button('리더보드 참가 종료',()=>{if(confirm('별칭이 공개 순위에서 제외되며 기존 공식 기록은 보존됩니다. 종료할까요?'))void submit('leave')});leave.className='pl-danger';
 const namePanel=el('section',null,'pl-section'),nicknameLabel=el('label','공개 닉네임','pl-nickname'),nicknameInput=el('input');
 nicknameInput.type='text';nicknameInput.maxLength=20;nicknameInput.placeholder='예: MintPlayer';nicknameInput.setAttribute('aria-label','공개 닉네임');nicknameLabel.append(nicknameInput);
 const rename=button('닉네임 변경',()=>{const value=nicknameInput.value.trim();if(!value||!validNickname(value)){notice='닉네임은 2~20자 한글·영문·숫자·공백·밑줄·하이픈·세미콜론만 사용할 수 있어요. 연락처·공식 명칭은 금지입니다.';render();return}void submit('rename','',0,value)});
 const resetName=button('기본 별칭으로',()=>void submit('rename','',0,''));
 const nameActions=el('div',null,'pl-actions');nameActions.append(rename,resetName);
 namePanel.append(el('h3','공개 닉네임 변경'),nicknameLabel,nameActions,el('p','모두에게 표시됩니다. 실명·이메일·전화번호는 입력하지 마세요. 고유 별칭은 유지되며 같은 닉네임도 구분됩니다.','rm-caption'));
 const selection=el('label','공식 프로젝트','pl-select'),select=el('select');select.setAttribute('aria-label','공식 시즌 프로젝트');selection.append(select);
 const amountLabel=el('label','공식 매수 칩','pl-amount'),amount=el('input');amount.type='number';amount.min=String(MIN_BUY_CENTS/100);amount.step='0.01';amount.inputMode='decimal';amount.value='10';amount.setAttribute('aria-label','공식 매수 칩');amountLabel.append(amount);
 const buy=button('공식 매수',()=>{let stake;try{stake=buyChipCents(amount.value)}catch(e){accountStatus.textContent=e.message;return}void submit('buy',select.value,stake)});
 const sell=button('공식 매도',()=>void submit('sell',select.value));
 const actions=el('div',null,'pl-actions');actions.append(buy,sell);
 const memberControls=el('div',null,'pl-actions');memberControls.append(claim,leave);
 profile.append(el('h3','내 공식 계정'),login,join,accountStatus,ownBalance,ownHoldings,memberControls,namePanel,selection,amountLabel,actions,el('p','최소 매수 3칩 · 추가 매수는 거래별 가격 유지, 매도는 프로젝트 전체 정산 · 요청은 약 5분 주기 서버에서 처리하며 GitHub Actions 지연 시 더 걸릴 수 있습니다. 매수·매도 가격은 처리 당시 공식 순위입니다. 공개 정보는 선택한 닉네임, 고유 별칭, 순자산뿐입니다.','rm-caption'));
 grid.append(leader,profile);panel.append(el('style',css),header,boardStatus,explanation,grid);const featured=root.querySelector('.rm-featured');if(featured)featured.after(panel);else root.prepend(panel);
 let board=null,identity=false,account=null,accountLoaded=false,transport=null,loadingClient=null,sending=false,refreshing=false,showAll=false,fetchFailed=false,notice='',nameKey=null;
 function render(){
  const usable=!!board&&!fetchFailed;
  if(!board){boardStatus.textContent=fetchFailed?'공식 서버가 아직 열리지 않았거나 연결할 수 없습니다. 브라우저 연습 모드는 계속 사용할 수 있습니다.':'공식 시즌 상태 확인 중…';rows.replaceChildren(el('p','공식 순위를 불러오지 못했어요.','rm-caption'))}
  else{
   const delayed=Date.now()-board.updatedAt>15*60*1000;
   boardStatus.textContent=(board.status==='ready'?'공식 집계 '+date(board.quoteAt)+' KST · '+board.rankedCount+'명 순위 산정':'공식 순위 집계 대기 · 현재 순위 미공개')+' · 업데이트 '+date(board.updatedAt)+' KST'+(delayed?' · 서버 작업 지연 중':'')+(fetchFailed?' · 마지막 성공 데이터(갱신 실패)':'')+(board.excludedCount?' · 가격 확인 대기 '+board.excludedCount+'명':'');
   const view=showAll?board.rows:board.rows.slice(0,10);
   rows.replaceChildren(...view.map(r=>{const row=el('div',null,'pl-row'+(account?.ledger?.alias===r.alias?' pl-me':''));const display=el('span',r.nickname||r.alias);if(r.nickname)display.append(el('small',r.alias,'pl-alias'));row.append(el('span',String(r.rank)+'위'),display,el('strong',chips(r.netCents)));return row}));
   if(!view.length)rows.append(el('p',board.status==='ready'?'아직 공개 참가자가 없습니다. 공식 시즌 첫 참가자가 되어 보세요.':'검증된 최신 공식 집계를 기다리고 있습니다.','rm-caption'));
  }
  more.hidden=!board||board.rows.length<=10;more.textContent=showAll?'TOP 10만 보기':'전체 순위 보기';
  const l=account?.ledger,pending=!!account?.request,active=l?.active===true;
  login.hidden=identity;login.disabled=!usable||!!loadingClient;
  join.hidden=!identity||active;join.disabled=!usable||!accountLoaded||pending||sending;
  claim.hidden=leave.hidden=!active;
  claim.disabled=!usable||pending||sending||l?.claimDay>=dayKey(Date.now());
  leave.disabled=!identity||!accountLoaded||pending||sending;
  namePanel.hidden=!active;
  const key=l?l.alias+'|'+(l.nickname||''):'';
  if(key!==nameKey){nicknameInput.value=l?.nickname||'';nameKey=key}
  const nameLocked=!identity||!accountLoaded||pending||sending||fetchFailed||!active;
  nicknameInput.disabled=nameLocked;rename.disabled=nameLocked||nicknameInput.value.trim()===(l?.nickname||'')||!nicknameInput.value.trim();
  resetName.disabled=nameLocked||!l?.nickname;
  const readyMarket=market();
  const candidates=readyMarket?.rows?.filter(r=>r.serverKnown)||[];
  const selected=select.value;select.replaceChildren(...candidates.map(r=>new Option(r.rank+'위 · '+r.name,r.id)));
  if(candidates.some(r=>r.id===selected))select.value=selected;
  selection.hidden=amountLabel.hidden=actions.hidden=!active;select.disabled=!usable||pending||sending||!readyMarket||board?.status!=='ready';
  const owned=(l?.positions||[]).some(p=>p.id===select.value);
  buy.textContent=owned?"공식 추가 매수":"공식 매수";buy.disabled=select.disabled||!select.value||(l?.cash??0)<MIN_BUY_CENTS;sell.disabled=select.disabled||!owned;
  amount.disabled=buy.disabled;
  ownBalance.textContent=l?'공식 보유 칩 '+chips(l.cash)+' · '+(l.nickname?l.nickname+' ('+l.alias+')':l.alias):'공식 잔액 —';
  const myRank=board?.rows?.find(r=>r.alias===l?.alias),holdings=groupPositions(l?.positions||[]);
  ownHoldings.textContent=l?(myRank?'공식 '+myRank.rank+'위 · 순자산 '+chips(myRank.netCents)+' · ':'')+'보유 '+holdings.length+'개'+(holdings.length?' · '+holdings.map(p=>p.name+' '+chips(p.stake)+(p.lots.length>1?' ('+p.lots.length+'회 매수)':'')).join(' / '):''):'';
  if(notice)accountStatus.textContent=notice;
  else if(pending)accountStatus.textContent='요청 #'+account.request.seq+' 처리 대기 · 서버 확인 전에는 실제 잔액으로 반영되지 않습니다.';
  else if(account?.receipt)accountStatus.textContent=(messages[account.receipt.code]||'서버 처리 결과 확인')+' · '+date(account.receipt.processedAt)+' KST';
  else accountStatus.textContent=identity?(accountLoaded?'계정 연결 완료 · 참가 버튼으로 별칭 공개에 동의할 수 있습니다.':'공식 기록 확인 중…'):'공식 기록은 Google 로그인과 별도 참가 동의가 필요합니다.';
 }
 nicknameInput.addEventListener('input',()=>{rename.disabled=nicknameInput.disabled||!nicknameInput.value.trim()||nicknameInput.value.trim()===(account?.ledger?.nickname||'')});
 select.addEventListener('change',render);
 window.addEventListener('fw-picks-loaded',render);
 async function connect(signIn=false){
  if(!board||fetchFailed)return;
  try{
   if(!transport){if(!loadingClient)loadingClient=makeClient({onIdentity:yes=>{identity=yes;account=null;accountLoaded=false;nameKey=null;notice='';render()},onAccount:value=>{account=value;accountLoaded=identity;notice='';render()},onError:msg=>{notice=msg;accountLoaded=false;render()}}).finally(()=>{loadingClient=null;render()});transport=await loadingClient}
   if(signIn&&!identity){await transport.signIn()}
  }catch{notice='계정 연결에 실패했습니다. 다른 기능은 계속 이용할 수 있습니다.'}
  render();
 }
 async function submit(kind,id='',stake=0,nickname){
  if(!transport||sending||!identity||!accountLoaded||account?.request||(fetchFailed&&kind!=='leave'))return;
  sending=true;notice='요청을 보내는 중…';render();
  try{await transport.submit(kind,id,stake,nickname);notice='요청이 등록되었습니다. 서버 처리 결과를 기다려 주세요.'}
  catch{notice='요청 등록에 실패했습니다. 다른 탭의 대기 요청 또는 서버 권한을 확인한 후 다시 시도하세요.'}
  finally{sending=false;render()}
 }
 async function refresh(){
  if(refreshing)return;refreshing=true;refreshButton.disabled=true;
  try{const next=validBoard(await fetchBoard());if(!next)throw Error('not active');board=next;fetchFailed=false;void connect()}
  catch{fetchFailed=true}
  finally{refreshing=false;refreshButton.disabled=false;render()}
 }
 render();void refresh();const timer=setInterval(()=>{if(!document.hidden)void refresh()},60000);window.addEventListener('pagehide',()=>{clearInterval(timer);transport?.disconnect?.()},{once:true});
 return {refresh};
}
