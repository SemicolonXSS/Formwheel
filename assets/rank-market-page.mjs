import {STORAGE_KEY,VISIT_KEY,readVisits,writeVisits,visitCredit,MAX_DAILY,LOCK_BEFORE_MS,dayKey,dayLabel,closingAt,readForecasts,writeForecasts,placeForecast,settleForecasts,summary} from "../shared/rank-market-core.mjs?v=1";

const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(className)node.className=className;return node;};
const button=(label,action,cls)=>{const b=el("button",label,cls);b.type="button";b.addEventListener("click",action);return b;};
const number=n=>Number.isFinite(n)?n.toLocaleString("ko-KR",{maximumFractionDigits:2}):"—";
const signed=n=>!Number.isFinite(n)?"—":n===0?"0":(n>0?"+":"−")+number(Math.abs(n));
const direction=n=>n==null?"":n>0?"up":n<0?"down":"flat";
const time=at=>new Date(at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
const outcome={pending:"마감 대기",correct:"적중 +100 P",wrong:"미적중 · 0 P",tie:"변동 없음 · 0 P",void:"자료 없음 · 무효"};
const css=`
#fw-rank-market{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(1000px,calc(100% - 24px));max-width:none;max-height:min(90vh,900px);max-height:min(90dvh,900px);overflow:auto;border:1px solid #a8d8d0;border-radius:22px;background:#f2faf8;color:#153b38;padding:0;box-shadow:0 28px 80px #09272266;font:15px/1.5 system-ui,sans-serif;z-index:2147483646}
#fw-rank-market::backdrop{background:#092b32a6}
#fw-rank-market *{box-sizing:border-box}
#fw-rank-market a{color:#155d51}
#fw-rank-market h2,#fw-rank-market h3,#fw-rank-market p{margin:0;color:inherit}
#fw-rank-market h2{font-size:clamp(25px,5vw,40px);font-weight:850;line-height:1.12;overflow-wrap:anywhere}
#fw-rank-market h3{font-size:19px}
#fw-rank-market button,#fw-rank-market select,#fw-rank-market input{min-height:44px;max-width:100%;border:1px solid #a0c3bb;border-radius:10px;background:#fff;color:#153b38;padding:8px 11px;font:inherit;font-weight:650}
#fw-rank-market button{cursor:pointer}
#fw-rank-market button:disabled{opacity:.45;cursor:not-allowed}
#fw-rank-market :is(button,input,select):focus-visible{outline:3px solid #0c7998;outline-offset:2px}
#fw-rank-market .rm-head{background:linear-gradient(125deg,#0d3937,#165f53);color:#fff;padding:20px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
#fw-rank-market .rm-head p{margin-top:6px;color:#e2f7f1;font-size:13px}
#fw-rank-market .rm-eyebrow{display:block;letter-spacing:1.6px;color:#a5f0d8;font-size:11px;font-weight:800;margin-bottom:6px}
#fw-rank-market .rm-close{flex:0 0 44px;color:#153b38;font-size:22px;padding:0}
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
#fw-rank-market .rm-project-name{font-size:14px;overflow-wrap:anywhere;display:block}
#fw-rank-market .rm-quote{text-align:right;white-space:nowrap;font-size:16px;font-weight:850;display:block}
#fw-rank-market .rm-delta{font-variant-numeric:tabular-nums;display:block;font-size:12px}
#fw-rank-market .up{color:#08623d}#fw-rank-market .down{color:#aa294e}#fw-rank-market .flat{color:#496b64}
#fw-rank-market .rm-selection{border:1px solid #b9ddcf;border-radius:12px;background:#f0fbf6;padding:12px;display:grid;gap:6px}
#fw-rank-market .rm-selection strong{font-size:22px}
#fw-rank-market .rm-actions{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#fw-rank-market .rm-actions button{white-space:normal}
#fw-rank-market .rm-actions .up{background:#e3f6eb;border-color:#459c71}
#fw-rank-market .rm-actions .down{background:#fcecf0;border-color:#c97a91}
#fw-rank-market .rm-history{display:grid;gap:5px;max-height:270px;overflow:auto}
#fw-rank-market .rm-record{border:1px solid #d3e6df;border-radius:10px;padding:9px;overflow-wrap:anywhere;font-size:13px}
#fw-rank-market .rm-record strong{display:block;font-size:14px}
#fw-rank-market .rm-contact{min-height:20px;font-size:13px;font-weight:650;color:#155d51}
#fw-rank-market .rm-parts{font-size:12px;color:#416a60}
#fw-rank-market .rm-parts summary{min-height:38px;padding:6px 0;cursor:pointer}
#fw-rank-market .rm-parts ul{padding-inline-start:20px;margin:4px 0}
@media(max-width:680px){#fw-rank-market{width:calc(100% - 12px);max-height:95vh;max-height:95dvh;border-radius:14px}.rm-body{grid-template-columns:1fr!important}#fw-rank-market .rm-main{padding:10px;gap:10px}#fw-rank-market .rm-head{padding:14px}#fw-rank-market .rm-panel{padding:10px}#fw-rank-market .rm-list{max-height:220px}#fw-rank-market .rm-metric{padding:8px}}
`;

export function openRankMarket({source,refresh,trigger}){
 if(document.getElementById("fw-rank-market"))return;
 const dialog=el("dialog");dialog.id="fw-rank-market";dialog.setAttribute("aria-labelledby","fw-rank-market-title");
 const style=el("style",css);
 const head=el("div",null,"rm-head"),heading=el("div"),title=el("h2","PREDICT");
 title.id="fw-rank-market-title";
 heading.append(el("span","📈 FORM RANK · MARKET","rm-eyebrow"),title,el("p","어떤 프로젝트의 점수나 순위가 오를까? 실제 FormRank로 매일 예측해 보세요."));
 const close=button("×",()=>dialog.close(),"rm-close");close.setAttribute("aria-label","순위 예측 닫기");head.append(heading,close);
 const main=el("div",null,"rm-main"),notice=el("p","공식 FormRank 공개 집계만 사용합니다. 첫 시작 100 P, 이후 KST 날짜별 첫 방문 +10 P. 하루 5개 예측, 가상 점수만 획득. 실제 돈·Rapid·구매·베팅·현금화·상품과 무관하며 개인 브라우저 기록으로만 남습니다.","rm-notice");
 const metrics=el("div",null,"rm-metrics"),points=el("strong"),accuracy=el("strong"),remaining=el("strong");
 for(const [label,value] of [["가상 잔액",points],["적중률",accuracy],["오늘 남은 예측",remaining]]){const tile=el("div",null,"rm-metric");tile.append(el("small",label),value);metrics.append(tile);}
 const info=el("p","공식 집계 연결 중…","rm-notice");info.setAttribute("role","status");
 const body=el("div",null,"rm-body"),board=el("section",null,"rm-panel"),personal=el("section",null,"rm-panel");
 const search=el("input");search.type="search";search.placeholder="프로젝트 검색";search.setAttribute("aria-label","프로젝트 검색");
 const sort=el("select");sort.setAttribute("aria-label","마켓 정렬");
 for(const [value,label] of [["rank","현재 순위"],["gainers","점수 상승순"],["fallers","점수 하락순"],["movement","순위 상승순"],["name","프로젝트 이름"]]){const opt=el("option",label);opt.value=value;sort.append(opt);}
 const tools=el("div",null,"rm-row rm-tools");tools.append(search,sort);
 const reload=button("↻ 최신 집계",async()=>{
  reload.disabled=true;message.textContent="공개 집계를 확인 중…";
  try{await refresh();update();message.textContent="현재 확인 가능한 공식 집계를 표시했어요."}catch{message.textContent="집계 확인에 실패했어요. 잠시 후 다시 시도해 주세요."}
  finally{reload.disabled=false}
 });
 const boardHead=el("div",null,"rm-row");boardHead.style.justifyContent="space-between";boardHead.append(el("h3","오늘의 마켓"),reload);
 const caption=el("p","전일 마지막 공개 집계 대비 변동입니다.","rm-caption"),list=el("div",null,"rm-list");
 board.append(boardHead,caption,tools,list);
 const picked=el("div",null,"rm-selection"),actions=el("div",null,"rm-actions");
 const message=el("p","","rm-contact");message.setAttribute("aria-live","polite");
 const history=el("div",null,"rm-history");
 personal.append(el("h3","내 예측"),picked,el("p","현재 공개 점수를 기준으로 오늘 마지막 공개 집계에서 상승·하락 여부를 판단해요. 23:30에 입력 마감, 다음 날 공개 집계로 결과 확인. 적중 +100 P, 미적중·동점 0 P. 다음 날 자료를 확인하지 못하면 무효입니다.","rm-caption"),actions,message,el("h3","예측 기록"),history);
 body.append(board,personal);main.append(notice,metrics,info,body);dialog.append(style,head,main);document.body.append(dialog);
 let saved=[],visits=null,persistence=true,storageBroken=false,market=null,selected=null;
 try{saved=readForecasts(localStorage);visits=readVisits(localStorage)}catch{
  // Do not overwrite malformed saved data; play for the current session only.
  persistence=false;storageBroken=true;
 }
 function commit(next){
  saved=next;
  if(persistence){try{writeForecasts(localStorage,saved)}catch{persistence=false;storageBroken=true;}}
 }
 function mergeStorage(){
  if(!persistence)return;
  try{saved=readForecasts(localStorage);visits=readVisits(localStorage)}catch{persistence=false;storageBroken=true;}
 }
 async function choose(metric,way){
  const apply=()=>{
   mergeStorage();market=source();
   try{
    const next=placeForecast(saved,market,selected,metric,way);commit(next);
    message.textContent="예측 완료! 오늘 마지막 공식 집계로 결과를 확인할 수 있어요.";
   }catch(e){message.textContent=e.message}
   draw();
  };
  // Prevent same-browser multi-tab writes where supported; points remain local.
  if(navigator.locks?.request){try{await navigator.locks.request(STORAGE_KEY,apply)}catch{message.textContent="다른 탭에서 예측 저장 중이에요. 다시 시도해 주세요."}}
  else apply();
 }
 const actionButtons=[];
 for(const [label,metric,way] of [["▲ 점수 상승","score","up"],["▼ 점수 하락","score","down"],["▲ 순위 상승","rank","up"],["▼ 순위 하락","rank","down"]]){
  const b=button(label,()=>void choose(metric,way),way);actions.append(b);actionButtons.push(b);
 }
 function drawBoard(){
  list.replaceChildren();
  const rows=(market?.rows||[]).filter(r=>r.name.toLowerCase().includes(search.value.trim().toLowerCase()));
  const cmp={rank:(a,b)=>a.rank-b.rank,gainers:(a,b)=>(b.delta??-Infinity)-(a.delta??-Infinity),fallers:(a,b)=>(a.delta??Infinity)-(b.delta??Infinity),movement:(a,b)=>(b.rankDelta??-Infinity)-(a.rankDelta??-Infinity),name:(a,b)=>a.name.localeCompare(b.name,"ko")};
  rows.sort((a,b)=>cmp[sort.value](a,b)||a.rank-b.rank||a.name.localeCompare(b.name,"ko"));
  if(!rows.length){list.append(el("p",market?"검색 결과가 없어요.":"공식 집계가 준비되면 프로젝트가 표시됩니다.","rm-muted"));return}
  for(const row of rows){
   const b=button("",()=>{selected=row.id;drawBoard();drawSelected();list.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})},"rm-project");
   b.setAttribute("aria-pressed",String(selected===row.id));
   const left=el("span"),right=el("span");
   left.append(el("strong",(row.icon||"✦")+" "+row.name,"rm-project-name"),el("span",(row.tied?"공동 ":"")+row.rank+"위 · "+(row.rankDelta==null?"전일 자료 없음":row.rankDelta===0?"순위 유지":(row.rankDelta>0?"▲ ":"▼ ")+Math.abs(row.rankDelta)+"위"),"rm-caption"));
   right.append(el("strong",number(row.score)+"점","rm-quote"),el("span",row.delta==null?"전일 자료 없음":signed(row.delta)+"점","rm-delta "+direction(row.delta)));
   b.append(left,right);list.append(b);
  }
 }
 function drawSelected(){
  picked.replaceChildren();
  const row=market?.rows.find(r=>r.id===selected);
  const today=market?.day??dayKey(Date.now());
  const used=saved.filter(f=>f.day===today);
  const existing=used.find(f=>f.id===selected);
  const enabled=!!row&&!existing&&used.length<MAX_DAILY&&Date.now()<closingAt(today)-LOCK_BEFORE_MS;
  for(const b of actionButtons)b.disabled=!enabled;
  if(!row){picked.append(el("p","왼쪽 또는 위 마켓에서 프로젝트를 선택하세요."));return}
  picked.append(el("h3",row.name),el("strong",number(row.score)+"점 · "+(row.tied?"공동 ":"")+row.rank+"위"),
   el("p","전일 대비 "+(row.delta==null?"자료 없음":signed(row.delta)+"점")+" · "+(row.rankDelta==null?"순위 자료 없음":signed(row.rankDelta)+"위"),"rm-delta "+direction(row.delta)),
   el("p",row.activityKnown?"공개 활동 지표 반영":"활동 지표 부족/미수집 · 공개된 기타 점수 항목만 반영","rm-muted"));
  const explanation=el("details",null,"rm-parts");explanation.append(el("summary","점수 구성 보기"));const ul=el("ul");
  ul.append(el("li","기본 점수 100"));for(const p of row.parts||[])ul.append(el("li",p.label+" "+signed(p.points)));explanation.append(ul);picked.append(explanation);
  if(existing)picked.append(el("p","오늘 이미 "+(existing.metric==="score"?"점수":"순위")+" "+(existing.direction==="up"?"상승":"하락")+" 예측을 완료했어요.","rm-muted"));
  else if(Date.now()>=closingAt(today)-LOCK_BEFORE_MS)picked.append(el("p","오늘 예측 입력 마감 · 내일 다시 참여하세요.","rm-muted"));
 }
 function draw(){
  const today=market?.day??dayKey(Date.now()),stats=summary(saved,visits),used=saved.filter(f=>f.day===today).length;
  points.textContent=number(stats.points)+" P";accuracy.textContent=stats.accuracy==null?"—":stats.accuracy+"%";remaining.textContent=(MAX_DAILY-used)+" / "+MAX_DAILY;
  info.textContent=(market?"공식 집계 · "+time(market.at)+" KST · "+market.rows.length+"개 프로젝트":"공식 집계 대기 · 최신 공개 자료가 없어 새 예측을 만들 수 없어요.")+
   (storageBroken?" · 기기 저장 불가: 이번 화면에만 기록":" · 이 브라우저에만 저장");
  if(!market?.rows.some(r=>r.id===selected))selected=market?.rows[0]?.id??null;
  drawBoard();drawSelected();history.replaceChildren();
  if(!saved.length)history.append(el("p","아직 저장된 예측이 없어요.","rm-muted"));
  for(const f of [...saved].reverse()){
   const record=el("div",null,"rm-record"),metric=f.metric==="score"?"점수":"순위",unit=f.metric==="score"?"점":"위";
   record.append(el("strong",f.name+" · "+metric+" "+(f.direction==="up"?"▲ 상승":"▼ 하락")),
    el("span",dayLabel(f.day)+" · "+number(f.baseline)+unit+(Number.isFinite(f.final)?" → "+number(f.final)+unit:"")),
    el("p",outcome[f.status],f.status==="correct"?"up":f.status==="wrong"?"down":"rm-caption"));
   history.append(record);
  }
 }
 function update(enter=false){
  const apply=()=>{
   market=source();mergeStorage();
   if(enter){
    const credited=visitCredit(visits);
    if(credited!==visits){visits=credited;if(persistence){try{writeVisits(localStorage,visits)}catch{persistence=false;storageBroken=true}}}
   }
   const settled=settleForecasts(saved,market);
   if(settled!==saved)commit(settled);
   draw();
  };
  if(navigator.locks?.request)void navigator.locks.request(STORAGE_KEY,apply).catch(()=>{if(dialog.isConnected)apply()});
  else apply();
 }
 search.addEventListener("input",drawBoard);sort.addEventListener("change",drawBoard);
 const onStorage=e=>{if(e.key===STORAGE_KEY||e.key===VISIT_KEY||e.key===null)update()};
 window.addEventListener("storage",onStorage);
 const onPublished=()=>update();
 window.addEventListener("fw-picks-loaded",onPublished);
 const timer=setInterval(update,60000);
 dialog.addEventListener("close",()=>{clearInterval(timer);window.removeEventListener("storage",onStorage);window.removeEventListener("fw-picks-loaded",onPublished);dialog.remove();trigger?.focus({preventScroll:true})},{once:true});
 dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close()});
 try{dialog.showModal()}catch{dialog.setAttribute("open","");dialog.setAttribute("aria-modal","true")}
 update(true);close.focus();
}
