import {STORAGE_KEY,VISIT_KEY,readVisits,writeVisits,visitCredit,dayLabel,readForecasts,writeForecasts,settleForecasts,summary,PORTFOLIO_KEY,readPortfolio,writePortfolio,buyPosition,sellPosition,portfolioSummary,investmentQuote,rankReturn,LOAN_KEY,MAX_LOAN,LOAN_FEE_PERCENT,emptyLoan,readLoan,writeLoan,borrowChips,repayChips,chipCents,loanFee,loanInterest,loanStatus,accrueLoan,LOAN_TERM_DAYS,marketHighlights,settleLifecycle,MIN_BUY_CENTS,groupPositions,groupQuote} from "../shared/rank-market-core.mjs?v=9";

import {practiceStorage,exportPractice,validatePracticeRecord} from "../shared/predict-practice-sync.mjs?v=2";

const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(className)node.className=className;return node;};
const button=(label,action,cls)=>{const b=el("button",label,cls);b.type="button";b.addEventListener("click",action);return b;};
const visitLink=row=>{
 try{
  const url=new URL(row.url);if(url.origin!=="https://semicolonxss.github.io")return null;
  const a=el("a","프로젝트 방문하기 ↗","rm-visit");a.href=url.href;a.target="_blank";a.rel="noopener";
  a.setAttribute("aria-label",row.name+" 프로젝트 방문하기 (새 탭)");return a;
 }catch{return null}
};
const number=n=>Number.isFinite(n)?n.toLocaleString("ko-KR",{maximumFractionDigits:2}):"—";
const signed=n=>!Number.isFinite(n)?"—":n===0?"0":(n>0?"+":"−")+number(Math.abs(n));
const direction=n=>n==null?"":n>0?"up":n<0?"down":"flat";
const time=at=>new Date(at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
const outcome={pending:"마감 대기",correct:"적중 +100 P",wrong:"미적중 · 0 P",tie:"변동 없음 · 0 P",void:"자료 없음 · 무효"};
const css=`
#fw-rank-market{box-sizing:border-box;width:min(1180px,100%);margin:0 auto;background:#f2faf8;color:#153b38;min-height:100dvh;padding:0;font:15px/1.5 system-ui,sans-serif}
#fw-rank-market *{box-sizing:border-box}
#fw-rank-market a{color:#155d51}
#fw-rank-market h1,#fw-rank-market h2,#fw-rank-market h3,#fw-rank-market p{margin:0;color:inherit}
#fw-rank-market h1{font-size:clamp(25px,5vw,40px);font-weight:850;line-height:1.12;overflow-wrap:anywhere}
#fw-rank-market h3{font-size:19px}
#fw-rank-market button,#fw-rank-market select,#fw-rank-market input{min-height:44px;max-width:100%;border:1px solid #a0c3bb;border-radius:10px;background:#fff;color:#153b38;padding:8px 11px;font:inherit;font-weight:650}
#fw-rank-market button{cursor:pointer}
#fw-rank-market button:disabled{opacity:.45;cursor:not-allowed}
#fw-rank-market :is(button,input,select):focus-visible{outline:3px solid #0c7998;outline-offset:2px}
#fw-rank-market .rm-head{background:linear-gradient(125deg,#0d3937,#165f53);color:#fff;padding:20px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
#fw-rank-market .rm-head p{margin-top:6px;color:#e2f7f1;font-size:13px}
#fw-rank-market .rm-eyebrow{display:block;letter-spacing:1.6px;color:#a5f0d8;font-size:11px;font-weight:800;margin-bottom:6px}
#fw-rank-market .rm-close{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 13px;border:1px solid #b6ded2;border-radius:10px;background:#fff;color:#153b38;font-size:13px;font-weight:800;text-decoration:none;white-space:nowrap}
#fw-rank-market .rm-main{padding:16px 20px 20px;display:grid;gap:14px}
#fw-rank-market .rm-notice{border:1px solid #beded5;background:#fff;border-radius:12px;padding:11px 12px;font-size:13px;overflow-wrap:anywhere}
#fw-rank-market .rm-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
#fw-rank-market .rm-metric{background:#fff;border:1px solid #d2e8e2;border-radius:12px;padding:10px 12px;min-width:0}
#fw-rank-market .rm-metric small{display:block;color:#426b63;font-size:12px}
#fw-rank-market .rm-metric strong{display:block;font-size:clamp(19px,4vw,29px);overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
#fw-rank-market .rm-body{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,.85fr);gap:12px;align-items:start}
#fw-rank-market .rm-panel{background:#fff;border:1px solid #c6e2d9;border-radius:15px;padding:13px;min-width:0;display:grid;gap:9px}
#fw-rank-market .rm-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#fw-rank-market .rm-row>*{min-width:0}
#fw-rank-market .rm-tools input{flex:1 1 160px;width:100%}
#fw-rank-market .rm-tools select{flex:1 1 110px}
#fw-rank-market .rm-caption,#fw-rank-market .rm-muted{font-size:12px;color:#436960}
#fw-rank-market .rm-list{display:grid;gap:6px;max-height:420px;overflow:auto;padding:3px}
#fw-rank-market .rm-project{width:100%;display:grid;grid-template-columns:1fr auto;gap:6px;text-align:left;align-items:center;min-height:63px;padding:8px}
#fw-rank-market .rm-project[aria-pressed=true]{border-color:#097b69;background:#e2f7ee;outline:2px solid #097b69}
#fw-rank-market .rm-project-row{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;border:1px solid #d2e8e2;border-radius:12px;padding:5px;min-width:0}
#fw-rank-market .rm-project-row[data-owned=true],#fw-rank-market .rm-feature-card[data-owned=true]{border:2px solid #258b6d;background:#e9f8f0}
#fw-rank-market .rm-owned{display:inline-block;max-width:100%;width:fit-content;white-space:normal;overflow-wrap:anywhere;margin-top:4px;padding:3px 8px;border-radius:999px;background:#145e48;color:#fff;font-size:12px;font-weight:800;line-height:1.4}
#fw-rank-market .rm-project-desc{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12px;font-weight:400;color:#365d56;overflow-wrap:anywhere;margin-top:3px}
#fw-rank-market .rm-full-description{font-size:14px;line-height:1.55;overflow-wrap:anywhere}
#fw-rank-market .rm-visit{display:inline-flex;align-items:center;justify-content:center;min-height:44px;max-width:100%;padding:6px 10px;border:1px solid #a0c3bb;border-radius:10px;background:#fff;color:#155d51;font-size:12px;font-weight:750;text-decoration:none;overflow-wrap:anywhere;text-align:center}
#fw-rank-market .rm-visit:focus-visible{outline:3px solid #0c7998;outline-offset:2px}
#fw-rank-market .rm-featured{display:grid;gap:10px}
#fw-rank-market .rm-view-nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#fw-rank-market .rm-view-nav button{min-height:46px;font-weight:800}
#fw-rank-market .rm-view-nav button[aria-pressed=true]{background:#155d51;color:white;border-color:#155d51}
#fw-rank-market[data-wallet=unified] .rm-practice-only{display:none!important}
#fw-rank-market[data-predict-view=auction] .rm-investment-only{display:none!important}
#fw-rank-market:not([data-predict-view=auction]) .rm-auction-only{display:none!important}
#fw-rank-market .rm-feature-section{display:grid;gap:6px;min-width:0}
#fw-rank-market .rm-feature-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;min-width:0}
#fw-rank-market .rm-feature-card{display:grid;gap:4px;padding:9px;border:1px solid #c6e2d9;border-radius:12px;background:#fff;min-width:0;overflow-wrap:anywhere}
#fw-rank-market .rm-feature-card button{display:grid;text-align:left;gap:4px;min-width:0;border:none;padding:3px;background:transparent}
#fw-rank-market .rm-feature-card button strong{font-size:14px}
#fw-rank-market .rm-feature-card .rm-visit{min-height:44px}
#fw-rank-market .rm-project-name{font-size:14px;overflow-wrap:anywhere;display:block}
#fw-rank-market .rm-quote{text-align:right;white-space:nowrap;font-size:16px;font-weight:850;display:block}
#fw-rank-market .rm-delta{font-variant-numeric:tabular-nums;display:block;font-size:12px}
#fw-rank-market .up{color:#08623d}#fw-rank-market .down{color:#aa294e}#fw-rank-market .flat{color:#496b64}
#fw-rank-market .rm-selection{border:1px solid #b9ddcf;border-radius:12px;background:#f0fbf6;padding:12px;display:grid;gap:6px}
#fw-rank-market .rm-selection strong{font-size:22px}
#fw-rank-market .rm-actions{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#fw-rank-market .rm-actions button{white-space:normal}
#fw-rank-market .rm-chip-input{display:grid;grid-template-columns:1fr auto;gap:6px;align-items:end}
#fw-rank-market .rm-chip-input label{display:grid;gap:4px;min-width:0}
#fw-rank-market .rm-chip-input input{width:100%}
#fw-rank-market .rm-record .rm-row{justify-content:space-between;margin-top:6px}
#fw-rank-market .rm-record button{font-size:13px;min-height:40px}
#fw-rank-market .rm-actions .up{background:#e3f6eb;border-color:#459c71}
#fw-rank-market .rm-actions .down{background:#fcecf0;border-color:#c97a91}
#fw-rank-market .rm-history{display:grid;gap:5px;max-height:270px;overflow:auto}
#fw-rank-market .rm-record{border:1px solid #d3e6df;border-radius:10px;padding:9px;overflow-wrap:anywhere;font-size:13px}
#fw-rank-market .rm-record strong{display:block;font-size:14px}
#fw-rank-market .rm-contact{min-height:20px;font-size:13px;font-weight:650;color:#155d51}
#fw-rank-market .rm-parts{font-size:12px;color:#416a60}
#fw-rank-market .rm-parts summary{min-height:38px;padding:6px 0;cursor:pointer}
#fw-rank-market .rm-parts ul{padding-inline-start:20px;margin:4px 0}
@media(max-width:680px){#fw-rank-market{width:100%;min-height:100dvh}.rm-body{grid-template-columns:1fr!important}#fw-rank-market .rm-main{padding:10px;gap:10px}#fw-rank-market .rm-head{padding:14px}#fw-rank-market .rm-panel{padding:10px}#fw-rank-market .rm-list{max-height:220px}#fw-rank-market .rm-metric{padding:8px}#fw-rank-market .rm-feature-list{display:grid;grid-template-columns:none;grid-auto-columns:minmax(190px,78%);grid-auto-flow:column;overflow-x:auto;scroll-snap-type:x proximity;padding-bottom:4px}#fw-rank-market .rm-feature-card{scroll-snap-align:start}}
`;

export function mountRankMarket({source,catalog=[],refresh,root,makePracticeClient=async callbacks=>(await import("./predict-practice-client.mjs?v=2")).createPracticeClient(callbacks)}){
 if(document.getElementById("fw-rank-market"))return;
 const dialog=el("div");dialog.id="fw-rank-market";dialog.setAttribute("aria-labelledby","fw-rank-market-title");
 const style=el("style",css),head=el("div",null,"rm-head"),heading=el("div"),title=el("h1","PREDICT");
 title.id="fw-rank-market-title";
 heading.append(el("span","📈 FORM RANK · CHIP MARKET","rm-eyebrow"),title,el("p","주식 투자와 프로젝트 경매를 한 곳에서 즐기세요."));
 const close=el("a","⌂ 허브","rm-close");const home=new URL("./",location.href);for(const key of ["utm_source","fwTheme"]){const value=new URL(location.href).searchParams.get(key);if(value!==null)home.searchParams.set(key,value);}close.href=home.href;close.setAttribute("aria-label","Formwheel 허브 돌아가기");head.append(heading,close);
 const main=el("div",null,"rm-main"),notice=el("p","최소 매수 3칩 · 100칩으로 시작 · 이후 KST 날짜별 첫 방문 기본 +10칩(연체 시 감소). 순위 한 칸 상승 +5%, 하락 −5% (투자 원금 기준, 최대 손실 100%). 1~3위 특별 수익률이 우선 적용됩니다. 실제 돈, Rapid, 구매, 현금화, 상품과 무관한 개인 모의 투자입니다. 계정 연결 시 기기 간 연습 기록이 동기화되며 공식 시즌과 별도입니다.","rm-notice");
 const accountPanel=el("section",null,"rm-panel"),accountStatus=el("p","계정 상태 확인 중…","rm-caption");
 accountStatus.setAttribute("role","status");
 const accountConnect=button("Google 로그인 / 계정 연결",()=>void connectPractice(true)),accountImport=button("이 계정에 기기 기록 연결",()=>void linkPractice()),accountRetry=button("계정 다시 확인",()=>void connectPractice(false,true));
 accountImport.hidden=accountRetry.hidden=true;
 accountPanel.append(el("h3","🔐 개인 PREDICT 계정"),accountStatus,el("p","칩·보유 프로젝트·거래·대출·일일 보너스를 같은 Google 계정에서 이어서 플레이하세요. 공개 공식 순위 기록에는 연습 잔액을 합산하지 않습니다.","rm-caption"),accountConnect,accountImport,accountRetry);
 const metrics=el("div",null,"rm-metrics"),points=el("strong"),total=el("strong"),realized=el("strong"),debtValue=el("strong"),netValue=el("strong");
 for(const [label,value] of [["사용 가능 칩",points],["총 평가 칩",total],["실현 손익",realized],["남은 빚",debtValue],["순자산",netValue]]){const tile=el("div",null,"rm-metric");tile.append(el("small",label),value);metrics.append(tile);}
 const featured=el("div",null,"rm-featured"),trending=el("div",null,"rm-feature-list"),discovery=el("div",null,"rm-feature-list");
 const trendSection=el("section",null,"rm-feature-section"),discoverySection=el("section",null,"rm-feature-section");
 trendSection.setAttribute("aria-label","오늘의 트렌딩");discoverySection.setAttribute("aria-label","새로운 발견");
 trendSection.append(el("h3","🔥 오늘의 트렌딩"),el("p","전일 공식 집계 대비 실제 순위·점수 상승","rm-caption"),trending);
 discoverySection.append(el("h3","🔎 새로운 발견"),el("p","하위권 프로젝트를 매일 순환 소개합니다.","rm-caption"),discovery);featured.append(trendSection,discoverySection);
 const info=el("p","공식 집계 연결 중…","rm-notice");info.setAttribute("role","status");
 const body=el("div",null,"rm-body"),board=el("section",null,"rm-panel"),personal=el("section",null,"rm-panel");
 const search=el("input");search.type="search";search.placeholder="프로젝트 검색";search.setAttribute("aria-label","프로젝트 검색");
 const sort=el("select");sort.setAttribute("aria-label","마켓 정렬");
 for(const [value,label] of [["rank","현재 순위"],["gainers","점수 상승순"],["fallers","점수 하락순"],["movement","순위 상승순"],["name","프로젝트 이름"]]){const opt=el("option",label);opt.value=value;sort.append(opt);}
 const tools=el("div",null,"rm-row rm-tools");tools.append(search,sort);
 const reload=button("↻ 최신 집계",async()=>{
  reload.disabled=true;message.textContent="공개 집계를 확인 중…";
  try{await refresh();await update();message.textContent="현재 확인 가능한 공식 집계를 표시했어요."}catch{message.textContent="집계 확인에 실패했어요. 잠시 후 다시 시도해 주세요."}
  finally{reload.disabled=false}
 });
 const boardHead=el("div",null,"rm-row");boardHead.style.justifyContent="space-between";boardHead.append(el("h3","프로젝트 마켓"),reload);
 const caption=el("p","전일 마지막 공개 집계 대비 변동 · 수익률은 매수한 순위 기준입니다.","rm-caption"),list=el("div",null,"rm-list");
 board.append(boardHead,caption,tools,list);
 const topBonus=el("section",null,"rm-panel");topBonus.append(el("h3","🏆 TOP 3 특별 수익률"),el("p","24시간 이상 보유 후 공식 순위 유지: 1위 +15% · 2위 +10% · 3위 +5%. 상승: 2위→1위 +15% · 3위→1위 +15% · 3위→2위 +10%. 나머지는 기존 순위당 ±5%입니다.","rm-caption"),el("p","공식 섭종: 투자 원금 95% 반환. 공식 합병: 원금을 합병 대상의 현재 순위에 자동 이전. 이미 보유한 대상은 현재 평가액과 합칩니다.","rm-caption"));
 const picked=el("div",null,"rm-selection"),actions=el("div",null,"rm-actions");
 const inputWrap=el("div",null,"rm-chip-input"),label=el("label","투자할 칩");
 const amount=el("input");amount.type="number";amount.min=String(MIN_BUY_CENTS/100);amount.step="0.01";amount.inputMode="decimal";amount.value="10";amount.setAttribute("aria-label","투자할 칩");
 label.append(amount);const max=button("전액",()=>{amount.value=String(stats().cash/100)});inputWrap.append(label,max);
 const buy=button("매수",()=>void trade("buy",selected,amount.value),"up"),sell=button("매도",()=>void trade("sell",selected),"down");
 actions.append(buy,sell);
 const loanPanel=el("section",null,"rm-selection");
 const loanAmount=el("input");loanAmount.type="number";loanAmount.min="0.01";loanAmount.step="0.01";loanAmount.inputMode="decimal";loanAmount.value="50";loanAmount.setAttribute("aria-label","대출 또는 상환할 칩");
 const loanLabel=el("label","대출 또는 상환할 칩");loanLabel.append(loanAmount);
 const loanWrap=el("div",null,"rm-chip-input"),loanMax=button("최대",()=>{const s=stats();loanAmount.value=String((s.debt?Math.min(s.cash,s.debt):MAX_LOAN)/100);drawLoan()});loanWrap.append(loanLabel,loanMax);
 const loanPreview=el("p","","rm-caption"),bonusStatus=el("p","","rm-caption"),loanMessage=el("p","","rm-contact");loanMessage.setAttribute("aria-live","polite");
 const loanActions=el("div",null,"rm-actions"),borrow=button("대출 받기",()=>void loanAction("borrow")),repay=button("상환하기",()=>void loanAction("repay")),repayAll=button("전액 상환",()=>void loanAction("all"));
 loanActions.append(borrow,repay,repayAll);
 loanPanel.append(el("h3","가상 칩 대출"),el("p","최대 100칩 · 최초 5% 수수료 + 원금 기준 24시간마다 1% 단리, 최대 7일. 칩 단위 올림(0.01칩). 7일 안에 상환하세요. 연체 1회마다 일일 보너스가 영구적으로 1칩 감소(최소 1칩). 그 이후 연체할 때마다 신규 투자·대출 제한: 1시간 → 3시간 → 12시간 → 1일 → 2일 → 3일 → 5일 → 7일(최대). 기한 후 추가 이자 없음. 실제 돈과 무관합니다.","rm-caption"),loanWrap,loanPreview,bonusStatus,loanActions,loanMessage);
 const message=el("p","","rm-contact");message.setAttribute("aria-live","polite");
 const holdings=el("div",null,"rm-history"),history=el("div",null,"rm-history"),legacy=el("details",null,"rm-parts"),oldHistory=el("div",null,"rm-history");
 legacy.append(el("summary","기존 예측 기록 (이전 버전)"),oldHistory);
 personal.append(el("h3","투자 / 매도"),picked,inputWrap,actions,el("p","예: 10위에서 100칩 투자 → 8위 110칩 · 12위 90칩. 추가 매수는 매수 당시 순위와 시간이 따로 기록됩니다. 매도 시 해당 프로젝트의 모든 매수분을 정산합니다.","rm-caption"),message,loanPanel,el("h3","보유 프로젝트"),holdings,el("h3","거래 기록"),history,legacy);
 body.append(board,personal);
 const viewNav=el("nav",null,"rm-view-nav");viewNav.setAttribute("aria-label","PREDICT 메뉴");
 const investmentTab=button("📈 주식 투자",()=>setView("investment")),auctionTab=button("🏷 프로젝트 경매",()=>setView("auction"));
 viewNav.append(investmentTab,auctionTab);
 function setView(view){dialog.dataset.predictView=view;investmentTab.setAttribute("aria-pressed",String(view==="investment"));auctionTab.setAttribute("aria-pressed",String(view==="auction"));const url=new URL(location.href);if(view==="auction")url.searchParams.set("view","auction");else url.searchParams.delete("view");try{window.history.replaceState(window.history.state,"",url)}catch{}}
 for(const item of [accountPanel,featured,notice,topBonus,metrics,info,body])item.classList.add("rm-investment-only","rm-practice-only");
 main.append(viewNav,accountPanel,featured,notice,topBonus,metrics,info,body);
 dialog.append(style,head,main);root.append(dialog);
 setView(new URL(location.href).searchParams.get("view")==="auction"?"auction":"investment");
 let saved=[],positions=[],loan=emptyLoan(),visits=null,persistence=true,storageBroken=false,market=null,selected=null;
 let storage=localStorage,accountUid=null,accountRecord=null,accountMode="guest",accountBusy=false,accountClient=null,accountConnecting=false,accountGeneration=0;
 const accountLocked=()=>accountBusy||accountMode==="loading"||accountMode==="error";
 function markAccount(){
  accountConnect.hidden=!!accountUid;accountConnect.disabled=accountConnecting;
  accountImport.hidden=accountMode!=="unlinked";accountImport.disabled=accountBusy;
  accountRetry.hidden=accountMode!=="error";accountRetry.disabled=accountBusy||accountConnecting;
  accountStatus.textContent=accountMode==="ready"?(accountBusy?"계정에 저장 중…":"계정 연동 완료 · 모든 기기에서 같은 연습 기록") :accountMode==="loading"?"계정 기록 확인 중…":accountMode==="unlinked"?"로그인 완료 · 연결 버튼으로 이 기기의 연습 기록을 처음 한 번만 가져올 수 있어요.":accountMode==="error"?"계정 기록을 확인하지 못했어요. 저장 확인 전 거래를 잠갔습니다.":"기기 연습 모드 · 로그인하여 계정에 연결할 수 있어요.";
 }
 function useStorage(next){
  storage=next;persistence=true;storageBroken=false;saved=[];visits=null;positions=[];loan=emptyLoan();mergeStorage();
 }
 function identity(uid){
  accountGeneration++;accountBusy=false;accountUid=uid;accountRecord=null;
  accountMode=uid?"loading":"guest";useStorage(localStorage);markAccount();draw();
 }
 function receiveRecord(uid,next){
  if(uid!==accountUid)return;
  try{next=validatePracticeRecord(next);if(accountRecord&&(!next||next.rev<accountRecord.rev))return;
   accountRecord=next;
   if(accountBusy)return;
   if(next){accountMode="ready";useStorage(practiceStorage(next.payload));markAccount();draw();if(accountClient)void update(true);}
   else{accountMode="unlinked";useStorage(localStorage);markAccount();draw()}
  }catch{accountMode="error";markAccount();draw()}
 }
 async function connectPractice(signIn=false,retry=false){
  if(accountConnecting)return;accountConnecting=true;markAccount();
  try{
   if(retry){accountClient?.disconnect?.();accountClient=null;identity(accountUid);}
   if(!accountClient)accountClient=await makePracticeClient({onIdentity:identity,onRecord:receiveRecord,onError:(uid)=>{if(uid===accountUid&&uid){accountGeneration++;accountMode="error";accountBusy=false;markAccount();draw()}}});
   if(signIn&&!accountUid)await accountClient.signIn();
   if(accountMode==="ready")void update(true);
  }catch{if(accountUid)accountMode="error";else accountStatus.textContent="Google 로그인 연결을 확인하지 못했습니다."}
  finally{accountConnecting=false;markAccount();draw()}
 }
 async function linkPractice(){
  if(accountMode!=="unlinked"||!accountUid||accountBusy)return;
  const uid=accountUid,gen=accountGeneration;
  if(!confirm("이 기기의 개인 연습 기록을 이 Google 계정에 처음 연결할까요? 기존 기기 기록은 그대로 보존되며 공식 리더보드에는 반영되지 않습니다."))return;
  accountBusy=true;markAccount();draw();
  try{const payload=exportPractice(localStorage),record=await accountClient.save(uid,0,payload);
   if(gen===accountGeneration){accountBusy=false;receiveRecord(uid,record);}
  }catch(e){if(gen===accountGeneration){accountBusy=false;if(accountRecord)receiveRecord(uid,accountRecord);else{accountMode="error";markAccount();draw();}message.textContent=e.message||"연결 실패"}}
 }

 const chips=n=>n==null?"—":number(n/100)+" 칩",change=n=>n==null?"—":signed(n/100)+" 칩";
 const earned=()=>summary(saved,visits).points;
 const stats=()=>portfolioSummary(positions,earned(),market,Date.now(),loan);
 try{saved=readForecasts(storage);visits=readVisits(storage);positions=readPortfolio(storage);loan=readLoan(storage);portfolioSummary(positions,earned(),null,Date.now(),loan)}catch{
  persistence=false;storageBroken=true;saved=[];visits=null;positions=[];loan=emptyLoan();
 }
 function commit(next){
  if(persistence){try{writePortfolio(storage,next)}catch{persistence=false;storageBroken=true;}}
  positions=next;
 }
 function mergeStorage(){
  if(!persistence)return;
  try{const a=readForecasts(storage),b=readVisits(storage),p=readPortfolio(storage),l=readLoan(storage);portfolioSummary(p,summary(a,b).points,null,Date.now(),l);saved=a;visits=b;positions=p;loan=l}catch{persistence=false;storageBroken=true;}
 }
 function syncLoan(){
  const next=accrueLoan(loan);
  if(next===loan)return;
  if(persistence){try{writeLoan(storage,next)}catch{persistence=false;storageBroken=true;}}
  loan=next;
 }
 async function locked(apply){
  if(accountLocked())return;
  if(accountMode==="ready"){
   if(!accountRecord||!accountUid)return;
   const base=accountRecord,uid=accountUid,gen=accountGeneration;
   accountBusy=true;markAccount();
   try{
    useStorage(practiceStorage(base.payload));apply();const payload=storage.serialize(),tradeResult=message.textContent,loanResult=loanMessage.textContent;
    if(payload!==base.payload){
     message.textContent="계정에 저장 중…";loanMessage.textContent="계정에 저장 중…";
     const next=await accountClient.save(uid,base.rev,payload);
     if(gen===accountGeneration){if(!accountRecord||next.rev>=accountRecord.rev)accountRecord=next;message.textContent=tradeResult;loanMessage.textContent=loanResult;}
    }
   }catch(e){if(gen===accountGeneration){message.textContent=e.message||"계정 저장 실패 · 확인 후 다시 시도하세요.";loanMessage.textContent=message.textContent;}}
   finally{if(gen===accountGeneration){accountBusy=false;if(accountRecord)useStorage(practiceStorage(accountRecord.payload));markAccount();draw();}}
   return;
  }
  if(navigator.locks?.request){
   try{await navigator.locks.request(STORAGE_KEY,()=>{if(!accountLocked()&&accountMode!=="ready")apply()})}
   catch{message.textContent="다른 탭에서 기록 저장 중이에요. 다시 시도해 주세요."}
  }else apply();
 }
 async function trade(kind,id,value){
  buy.disabled=true;sell.disabled=true;
  await locked(()=>{
   mergeStorage();syncLoan();market=source();
   try{
    const migrated=settleLifecycle(positions,market);if(migrated!==positions)commit(migrated);
    if(kind==="buy"){
     const next=buyPosition(positions,market,id,value,earned(),Date.now(),loan);commit(next);
     message.textContent="매수 완료! "+next.at(-1).name+" · "+chips(next.at(-1).stake);
    }else{
     const next=sellPosition(positions,market,id),closed=next.filter((p,i)=>p!==positions[i]);
     const proceeds=closed.reduce((n,p)=>n+p.proceeds,0),stake=closed.reduce((n,p)=>n+p.stake,0);
     commit(next);message.textContent=closed.every(p=>p.status==="refunded")?"순위 산정 방식 변경으로 투자 칩을 반환했어요.":"매도 완료! "+chips(proceeds)+" (손익 "+change(proceeds-stake)+")";
    }
   }catch(e){message.textContent=e.message}
   draw();
  });
  drawSelected();
 }
 function drawLoan(){
  const s=stats(),terms=loanStatus(loan);let amount=null;try{amount=chipCents(loanAmount.value)}catch{}
  loanAmount.max=String((s.debt?Math.min(s.cash,s.debt):MAX_LOAN)/100);
  loanAmount.disabled=!persistence||accountLocked();loanMax.disabled=loanAmount.disabled;
  borrow.disabled=accountLocked()||!persistence||terms.blocked||s.debt>0||amount===null||amount>MAX_LOAN;
  repay.disabled=accountLocked()||!persistence||s.debt===0||amount===null||amount>s.debt||amount>s.cash;
  repayAll.disabled=accountLocked()||!persistence||s.debt===0||s.cash<s.debt;
  loanPreview.textContent=!persistence?"기기 저장 불가: 빚의 안전한 보존을 위해 대출·상환을 사용할 수 없어요.":s.debt?"갚아야 할 칩 "+chips(s.debt)+" · 상환 가능 "+chips(Math.min(s.cash,s.debt))+(terms.legacy?" · 기존 대출: 기한·추가 이자 없음":" · 누적 이자 "+chips(terms.interest)+" · 상환 기한 "+time(terms.dueAt)+" KST"+(terms.overdue?" · 기한 경과 / 보너스 감소":" · "+Math.max(0,Math.ceil((terms.dueAt-Date.now())/86400000))+"일 남음")):amount!==null&&amount<=MAX_LOAN?"받는 칩 "+chips(amount)+" · 즉시 상환 "+chips(amount+loanFee(amount))+" · 7일 후 최대 "+chips(amount+loanFee(amount)+loanInterest(amount,LOAN_TERM_DAYS)):"0.01~100칩을 입력하세요.";
  bonusStatus.textContent="일일 보너스 +"+terms.dailyBonus+"칩 · 누적 연체 "+terms.penalties+"회"+(terms.blocked?" · 신규 투자·대출 제한: "+time(terms.blockedUntil)+" KST까지":"");
 }
 async function loanAction(kind){
  borrow.disabled=repay.disabled=repayAll.disabled=true;
  await locked(()=>{
   mergeStorage();syncLoan();
   try{
    if(!persistence)throw Error("기기 저장을 확인한 후 다시 시도해 주세요.");
    const now=Date.now(),s=portfolioSummary(positions,earned(),market,now,loan),value=kind==="all"?String(s.debt/100):loanAmount.value;
    const next=kind==="borrow"?borrowChips(loan,value,now):repayChips(loan,value,s.cash,now);
    portfolioSummary(positions,earned(),market,Date.now(),next);
    writeLoan(storage,next);loan=next;
    loanMessage.textContent=kind==="borrow"?"대출 완료! 갚을 칩 "+chips(stats().debt):"상환 완료! 남은 빚 "+chips(stats().debt);
   }catch(e){loanMessage.textContent=e.message}
   draw();
  });
  drawLoan();
 }
 loanAmount.addEventListener("input",drawLoan);
 function selectProject(id,scroll=false){
  selected=id;if(scroll)search.value="";drawBoard();drawSelected();
  if(scroll){picked.setAttribute("tabindex","-1");picked.focus({preventScroll:true});picked.scrollIntoView({block:"nearest",behavior:"instant"});}
  else list.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
 }
 function markOwned(container,projectId){
  const held=groupPositions(positions).find(p=>p.id===projectId);
  if(!held)return false;
  container.append(el("span","✓ 보유 중 · "+chips(held.stake),"rm-owned"));
  return true;
 }
 function drawFeatured(){
  const h=marketHighlights(market);
  const render=(container,rows,metric)=>{
   container.replaceChildren();
   if(!rows.length){container.append(el("p",market?(metric==="discovery"?"현재 소개할 하위권 프로젝트가 없어요.":"확인된 상승 프로젝트가 아직 없어요."):"공식 집계를 기다리는 중이에요.","rm-muted"));return;}
   for(const row of rows){
    const tile=el("article",null,"rm-feature-card");
    const open=button("",()=>selectProject(row.id,true));open.setAttribute("aria-label",row.name+" 상세 보기");
    open.append(el("strong",(row.icon||"✦")+" "+row.name),
     el("span",metric==="rank"?"▲ "+row.rankDelta+"위 상승 · "+row.rank+"위":metric==="score"?"▲ "+number(row.delta)+"점 · "+row.rank+"위":"현재 "+row.rank+"위 · 하위권 발견",metric==="discovery"?"rm-caption":"rm-delta up"),
     el("span",row.description||"","rm-project-desc"));
    if(markOwned(open,row.id))tile.dataset.owned="true";
    tile.append(open);const link=visitLink(row);if(link)tile.append(link);container.append(tile);
   }
  };
  render(trending,h.trending,h.trendMetric);render(discovery,h.discovery,"discovery");
 }
 function drawBoard(){
  list.replaceChildren();
  const rows=(market?.rows||catalog).filter(r=>r.name.toLowerCase().includes(search.value.trim().toLowerCase()));
  const cmp={rank:(a,b)=>a.rank-b.rank,gainers:(a,b)=>(b.delta??-Infinity)-(a.delta??-Infinity),fallers:(a,b)=>(a.delta??Infinity)-(b.delta??Infinity),movement:(a,b)=>(b.rankDelta??-Infinity)-(a.rankDelta??-Infinity),name:(a,b)=>a.name.localeCompare(b.name,"ko")};
  rows.sort((a,b)=>Number(!!b.serverKnown)-Number(!!a.serverKnown)||(a.serverKnown&&b.serverKnown?cmp[sort.value](a,b)||a.rank-b.rank:0)||a.name.localeCompare(b.name,"ko"));
  if(!rows.length){list.append(el("p",market?"검색 결과가 없어요.":"공식 집계가 준비되면 프로젝트가 표시됩니다.","rm-muted"));return}
  for(const row of rows){
   const b=button("",()=>selectProject(row.id),"rm-project");
   b.setAttribute("aria-pressed",String(selected===row.id));
   const left=el("span"),right=el("span");
   left.append(el("strong",(row.icon||"✦")+" "+row.name,"rm-project-name"),el("span",row.serverKnown?(row.tied?"공동 ":"")+row.rank+"위 · "+(row.rankDelta==null?"전일 자료 없음":row.rankDelta===0?"순위 유지":(row.rankDelta>0?"▲ ":"▼ ")+Math.abs(row.rankDelta)+"위"):"공식 집계 대기","rm-caption"));
   right.append(el("strong",row.serverKnown?number(row.score)+"점":"—","rm-quote"),el("span",!row.serverKnown?"거래 대기":row.delta==null?"전일 자료 없음":signed(row.delta)+"점","rm-delta "+direction(row.delta)));
   if(row.description)left.append(el("span",row.description,"rm-project-desc"));
   const owned=markOwned(left,row.id);
   b.append(left,right);const wrap=el("div",null,"rm-project-row");if(owned)wrap.dataset.owned="true";wrap.append(b);const link=visitLink(row);if(link)wrap.append(link);list.append(wrap);
  }
 }

 function drawSelected(){
  picked.replaceChildren();
  const row=(market?.rows||catalog).find(r=>r.id===selected),position=groupPositions(positions).find(p=>p.id===selected),quote=position&&groupQuote(position,market);
  buy.disabled=accountLocked()||!row?.serverKnown||stats().cash<MIN_BUY_CENTS||loanStatus(loan).blocked;amount.disabled=buy.disabled;max.disabled=buy.disabled;buy.textContent=position?"추가 매수":"매수";
  amount.max=String(stats().cash/100);
  sell.disabled=accountLocked()||!position||!quote;sell.textContent=quote?.refund?"원금 반환":"매도";
  if(!row){picked.append(el("p","왼쪽 또는 위 마켓에서 프로젝트를 선택하세요."));return}
  picked.append(el("h3",row.name));if(row.description)picked.append(el("p",row.description,"rm-full-description"));const projectLink=visitLink(row);if(projectLink)picked.append(projectLink);
  if(!row.serverKnown){picked.append(el("p","다음 공식 FormRank 집계 후 투자할 수 있어요. 임의 점수는 사용하지 않습니다.","rm-muted"));return}
  picked.append(el("strong",number(row.score)+"점 · "+(row.tied?"공동 ":"")+row.rank+"위"),
   el("p","전일 대비 "+(row.delta==null?"자료 없음":signed(row.delta)+"점")+" · "+(row.rankDelta==null?"순위 자료 없음":signed(row.rankDelta)+"위"),"rm-delta "+direction(row.rankDelta)),
   el("p",row.activityKnown?"공개 활동 지표 반영":"활동 지표 부족/미수집 · 공개된 기타 점수 항목만 반영","rm-muted"));
  if(position){
   picked.append(el("p",position.lots.length===1?"매수 "+position.lots[0].entryRank+"위 · 원금 "+chips(position.stake):position.lots.length+"회 매수 · 합계 원금 "+chips(position.stake),"rm-caption"));
   if(quote){picked.append(el("strong",chips(quote.value)+" ("+signed(quote.percent)+"%)",direction(quote.profit)));if(quote.quotes.some(q=>q.bonusKind))picked.append(el("p",quote.quotes.length===1?(quote.quotes[0].bonusKind==="hold"?"TOP 3 · 24시간 유지 보너스":"TOP 3 · 순위 상승 보너스"):"TOP 3 · 매수별 보너스 적용","rm-caption"));}
   else picked.append(el("p","최신 평가 대기 · 실제 순위를 확인할 수 없어요.","rm-muted"));
   if(position.lots.length>1){const details=el("details",null,"rm-parts");details.append(el("summary","매수별 원금·수익률 보기"));const ul=el("ul");position.lots.forEach((p,i)=>{const q=quote?.quotes[i];ul.append(el("li",p.entryRank+"위 · "+chips(p.stake)+(q?" → "+chips(q.value)+" ("+signed(q.percent)+"%)":"")));});details.append(ul);picked.append(details);}
  }
  const explanation=el("details",null,"rm-parts");explanation.append(el("summary","점수 구성 보기"));const ul=el("ul");
  ul.append(el("li","기본 점수 100"));for(const p of row.parts||[])ul.append(el("li",p.label+" "+signed(p.points)));explanation.append(ul);picked.append(explanation);
 }
 function draw(){
  const s=stats();points.textContent=chips(s.cash);total.textContent=chips(s.total);realized.textContent=change(s.realized);realized.className=direction(s.realized);debtValue.textContent=chips(s.debt);netValue.textContent=chips(s.net);netValue.className=s.net<0?"down":"";drawLoan();
  info.textContent=(market?"공식 집계 · "+time(market.at)+" KST · "+market.rows.length+"개 프로젝트 · 거래 가능 "+market.rows.filter(r=>r.serverKnown).length+"개":"공식 집계 대기 · 최신 공개 자료가 없어 매수·매도할 수 없어요.")+
   (s.missing?" · "+s.missing+"개 보유 평가 대기":"")+(storageBroken?" · 기기 저장 불가: 이번 화면에만 기록":accountMode==="ready"?" · Google 계정 저장":" · 이 브라우저에만 저장");
  const available=market?.rows||catalog;if(!available.some(r=>r.id===selected))selected=available.find(r=>r.serverKnown)?.id??available[0]?.id??null;
  drawFeatured();drawBoard();drawSelected();holdings.replaceChildren();history.replaceChildren();oldHistory.replaceChildren();
  const active=groupPositions(positions);
  if(!active.length)holdings.append(el("p","아직 보유한 프로젝트가 없어요.","rm-muted"));
  for(const p of active){
   const q=groupQuote(p,market),record=el("div",null,"rm-record"),row=el("div",null,"rm-row");
   record.append(el("strong",p.name),el("span",p.lots.length===1?"매수 "+p.lots[0].entryRank+"위 · 원금 "+chips(p.stake):p.lots.length+"회 매수 · 합계 원금 "+chips(p.stake)));
   const current=el("p",q?(q.refund?"산정 변경 · 원금 반환":chips(q.value)+" · "+signed(q.percent)+"% · "+change(q.profit)):"현재 평가 대기",q?direction(q.profit):"rm-muted");
   const btn=button(q?.refund?"원금 반환":"매도",()=>void trade("sell",p.id));btn.disabled=accountLocked()||!q;const add=button("추가 매수 선택",()=>selectProject(p.id,true));add.disabled=accountLocked()||stats().cash<MIN_BUY_CENTS||loanStatus(loan).blocked||!market?.rows.some(r=>r.id===p.id&&r.serverKnown);row.append(current,add,btn);record.append(row);holdings.append(record);
  }
  const closed=positions.filter(p=>p.status!=="open").sort((a,b)=>b.soldAt-a.soldAt);
  if(!closed.length)history.append(el("p","아직 확정된 거래가 없어요.","rm-muted"));
  for(const p of closed){
   const record=el("div",null,"rm-record");record.append(el("strong",p.name),el("span",time(p.soldAt)+" · "+p.entryRank+"위 → "+(p.exitRank?p.exitRank+"위":p.status==="retired"?"섭종 95% 반환":p.status==="merged"?"합병 → "+((market?.rows||catalog).find(r=>r.id===p.mergedInto)?.name||p.mergedInto):"산정 변경")),
    el("p",chips(p.stake)+" → "+chips(p.proceeds)+" · "+change(p.proceeds-p.stake),direction(p.proceeds-p.stake)));
   history.append(record);
  }
  if(!saved.length)oldHistory.append(el("p","이전 예측 기록 없음","rm-muted"));
  for(const f of [...saved].reverse()){
   const record=el("div",null,"rm-record");record.append(el("strong",f.name+" · "+(f.metric==="score"?"점수":"순위")+" "+(f.direction==="up"?"▲ 상승":"▼ 하락")),el("span",dayLabel(f.day)),el("p",outcome[f.status]));oldHistory.append(record);
  }
 }
 async function update(enter=false){
  await locked(()=>{
   market=source();mergeStorage();syncLoan();
   const migrated=settleLifecycle(positions,market);if(migrated!==positions){commit(migrated);message.textContent="공식 섭종·합병에 따른 보유 기록을 정리했어요.";}
   if(enter){const now=Date.now(),credited=visitCredit(visits,now,loanStatus(loan,now).dailyBonus);if(credited!==visits){visits=credited;if(persistence){try{writeVisits(storage,visits)}catch{persistence=false;storageBroken=true}}}}
   const settled=settleForecasts(saved,market);
   if(settled!==saved){saved=settled;if(persistence){try{writeForecasts(storage,saved)}catch{persistence=false;storageBroken=true}}}
   draw();
  });
 }
 search.addEventListener("input",drawBoard);sort.addEventListener("change",drawBoard);
 const onStorage=e=>{if(accountMode!=="ready"&&[STORAGE_KEY,VISIT_KEY,PORTFOLIO_KEY,LOAN_KEY,null].includes(e.key))void update()};
 window.addEventListener("storage",onStorage);
 const onPublished=()=>void update();window.addEventListener("fw-picks-loaded",onPublished);
 setInterval(()=>void update(),60000);
 window.addEventListener("pageshow",()=>void update());
 void update(true);void connectPractice();
 window.addEventListener("pagehide",()=>{accountClient?.disconnect?.();accountClient=null;});
 window.addEventListener("pageshow",e=>{if(e.persisted){identity(accountUid);void connectPractice()}});
}
