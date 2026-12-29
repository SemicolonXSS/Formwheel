// FORM RANK MARKET: personal forecasting challenge, not a wallet or exchange.
// Public aggregate snapshots only. No requests, authentication, or server mutations.
export const STORAGE_KEY="fw:predict:predictions:v1";
export const VISIT_KEY="fw:predict:visits:v1";
export const STARTING_BALANCE=100, DAILY_VISIT_POINTS=10;
export const DAY_MS=86400000, KST_OFFSET=9*3600000;
export const MAX_DAILY=5, CORRECT_POINTS=100, LOCK_BEFORE_MS=30*60000;
export const dayKey=at=>Math.floor((at+KST_OFFSET)/DAY_MS);
export const dayLabel=day=>new Date(day*DAY_MS).toISOString().slice(0,10);
export const closingAt=day=>(day+1)*DAY_MS-KST_OFFSET;
const validDay=d=>Number.isSafeInteger(d)&&d>=0&&d<100000;
export function readVisits(storage){
 const raw=storage.getItem(VISIT_KEY);if(raw===null)return null;
 const v=JSON.parse(raw);
 if(!v||!validDay(v.firstDay)||!validDay(v.lastDay)||v.firstDay>v.lastDay||!Number.isSafeInteger(v.days)||v.days<0||v.days>v.lastDay-v.firstDay||(v.lostBonus!==undefined&&(!Number.isSafeInteger(v.lostBonus)||v.lostBonus<0||v.lostBonus>9*v.days)))throw Error("invalid visits");
 return v;
}
export function visitCredit(profile,now=Date.now(),bonus=DAILY_VISIT_POINTS){
 if(!Number.isInteger(bonus)||bonus<1||bonus>DAILY_VISIT_POINTS)throw Error("일일 보너스 오류");
 const day=dayKey(now);
 if(!profile)return {firstDay:day,lastDay:day,days:0};
 if(day<=profile.lastDay)return profile;
 return {...profile,lastDay:day,days:profile.days+1,lostBonus:(profile.lostBonus||0)+DAILY_VISIT_POINTS-bonus};
}
export function writeVisits(storage,profile){storage.setItem(VISIT_KEY,JSON.stringify(profile));}
const validTimestamp=t=>Number.isSafeInteger(t)&&t>=0;
const validScore=n=>Number.isFinite(n)&&n>=0&&n<=100000&&Math.round(n*100)/100===n;
const validRank=n=>Number.isSafeInteger(n)&&n>=1&&n<=100000;
const validValue=(n,metric)=>metric==="score"?validScore(n):validRank(n);
const validId=id=>typeof id==="string"&&/^[a-z0-9-]{1,80}$/.test(id);
const statusSet=new Set(["pending","correct","wrong","tie","void"]);
const validForecast=f=>f&&validId(f.id)&&typeof f.name==="string"&&f.name.length>0&&f.name.length<=120&&
 validDay(f.day)&&Number.isSafeInteger(f.model)&&f.model>=2&&f.model<=4&&
 (f.metric==="score"||f.metric==="rank")&&(["up","down"].includes(f.direction))&&
 validValue(f.baseline,f.metric)&&validTimestamp(f.quoteAt)&&dayKey(f.quoteAt)===f.day&&
 validTimestamp(f.savedAt)&&dayKey(f.savedAt)===f.day&&f.savedAt<closingAt(f.day)-LOCK_BEFORE_MS&&
 statusSet.has(f.status)&&(f.status==="pending"||f.status==="void"||validValue(f.final,f.metric));
export function readForecasts(storage){
 const raw=storage.getItem(STORAGE_KEY);
 if(raw===null)return [];
 const data=JSON.parse(raw);
 if(!Array.isArray(data)||data.length>10000||!data.every(validForecast))throw Error("invalid forecasts");
 const seen=new Set(),daily=new Map();
 for(const f of data){
  const key=f.day+":"+f.id;
  if(seen.has(key))throw Error("duplicate forecast");
  seen.add(key);daily.set(f.day,(daily.get(f.day)||0)+1);
  if(daily.get(f.day)>MAX_DAILY)throw Error("too many forecasts");
 }
 return data;
}
export function writeForecasts(storage,rows){storage.setItem(STORAGE_KEY,JSON.stringify(rows));}
function fresh(market,now){
 return market&&validTimestamp(market.at)&&market.at<=now+60000&&now-market.at<=3600000&&
  validDay(market.day)&&dayKey(now)===market.day&&dayKey(market.at)===market.day&&[2,3,4].includes(market.model)&&Array.isArray(market.rows);
}
export function placeForecast(rows,market,id,metric,direction,now=Date.now()){
 if(!fresh(market,now))throw Error("최신 공식 집계를 기다려 주세요.");
 if(rows.length>=10000)throw Error("이 브라우저의 예측 기록 한도에 도달했어요.");
 if(now>=closingAt(market.day)-LOCK_BEFORE_MS)throw Error("오늘 예측은 23:30에 마감됐어요.");
 if(rows.some(f=>f.day===market.day&&f.id===id))throw Error("이 프로젝트는 오늘 이미 예측했어요.");
 if(rows.filter(f=>f.day===market.day).length>=MAX_DAILY)throw Error("오늘 예측 5개를 모두 사용했어요.");
 const row=market.rows.find(r=>r.id===id&&r.serverKnown);
 if(!row||!["score","rank"].includes(metric)||!["up","down"].includes(direction))throw Error("예측할 프로젝트와 방향을 선택해 주세요.");
 const forecast={id:row.id,name:row.name,day:market.day,model:market.model,metric,direction,
  baseline:row[metric],quoteAt:market.at,savedAt:now,status:"pending"};
 if(!validForecast(forecast))throw Error("공식 점수를 확인할 수 없어요.");
 return [...rows,forecast];
}
// Resolve only against the actual closing aggregate of the prediction's KST day.
// If the browser misses the single published historical day, void rather than
// pretending the newest score is the historical closing score.
export function settleForecasts(rows,market,now=Date.now()){
 if(!fresh(market,now))return rows;
 let changed=false;
 const next=rows.map(f=>{
  if(f.status!=="pending"||f.day>=market.day)return f;
  let final=null,valid=false;
  const prior=market.prior;
  if(prior?.day===f.day&&prior?.model===f.model&&validTimestamp(prior.at)&&prior.at>f.quoteAt&&dayKey(prior.at)===f.day){
   const quote=prior.rows?.find(r=>r.id===f.id&&r.serverKnown);
   final=quote?.[f.metric];
   valid=validValue(final,f.metric);
  }
  changed=true;
  if(!valid)return {...f,status:"void"};
  const change=f.metric==="rank"?f.baseline-final:Math.round((final-f.baseline)*100)/100;
  return {...f,final,status:change===0?"tie":(change>0)===(f.direction==="up")?"correct":"wrong",closedAt:prior.at};
 });
 return changed?next:rows;
}
export function summary(rows,profile=null){
 const completed=rows.filter(f=>["correct","wrong","tie"].includes(f.status));
 const hits=completed.filter(f=>f.status==="correct").length;
 const decided=completed.filter(f=>f.status!=="tie").length;
 return {points:STARTING_BALANCE+(profile?.days||0)*DAILY_VISIT_POINTS-(profile?.lostBonus||0)+hits*CORRECT_POINTS,hits,decided,accuracy:decided?Math.round(100*hits/decided):null,pending:rows.filter(f=>f.status==="pending").length};
}

// PREDICT 2.0 — simulated chip portfolio. A rank number becoming smaller is
// a gain. Each rank position changes value by 5% of the ORIGINAL principal.
// Values use integer hundredths of a chip, never real currency.
export const PORTFOLIO_KEY="fw:predict:portfolio:v2";
export const RANK_PERCENT=5, MAX_POSITIONS=72, MAX_OPEN_LOTS=1000, MIN_BUY_CENTS=300;
export function chipCents(input){
 const x=String(input).trim();if(!/^(?:\d{1,9})(?:\.\d{1,2})?$/.test(x))throw Error("칩은 소수점 둘째 자리까지 입력해 주세요.");
 const [whole,fraction=""]=x.split(".");const n=Number(whole)*100+Number(fraction.padEnd(2,"0"));
 if(!Number.isSafeInteger(n)||n<=0)throw Error("0.01칩 이상을 입력해 주세요.");
 return n;
}
export function buyChipCents(input){const n=chipCents(input);if(n<MIN_BUY_CENTS)throw Error("최소 매수는 3칩이에요.");return n;}
export function rankReturn(stake,entryRank,rank){
 if(!Number.isSafeInteger(stake)||stake<=0||!validRank(entryRank)||!validRank(rank))throw Error("순위나 투자 칩이 잘못되었어요.");
 const percent=Math.max(-100,(entryRank-rank)*RANK_PERCENT);
 const value=Number((BigInt(stake)*BigInt(100+percent)+50n)/100n);
 if(!Number.isSafeInteger(value))throw Error("계산 가능한 칩 범위를 초과했어요.");
 return {percent,value,profit:value-stake};
}
// Top-three special returns. Holding rewards require at least 24 hours
// between acquisition and the official quote to prevent immediate chip loops.
export function rankMarketReturn(stake,entryRank,rank,heldMs=0){
 const base=rankReturn(stake,entryRank,rank);
 let percent=base.percent,bonusKind=null;
 if(entryRank===rank&&entryRank<=3&&heldMs>=DAY_MS){percent=20-5*entryRank;bonusKind="hold";}
 else if((entryRank===2&&rank===1)||(entryRank===3&&rank===1)){percent=15;bonusKind="rise";}
 else if(entryRank===3&&rank===2){percent=10;bonusKind="rise";}
 const value=Number((BigInt(stake)*BigInt(100+percent)+50n)/100n);
 if(!Number.isSafeInteger(value))throw Error("계산 가능한 칩 범위를 초과했어요.");
 return {percent,value,profit:value-stake,bonusKind};
}
const validPosition=p=>{
 if(!p||!validId(p.id)||typeof p.name!=="string"||p.name.length<1||p.name.length>120||!validRank(p.entryRank)||
  (p.lot!==undefined&&(!Number.isSafeInteger(p.lot)||p.lot<1||p.lot>1000000000))||!Number.isSafeInteger(p.stake)||p.stake<=0||p.stake>100000000000||![2,3,4].includes(p.model)||
  !validTimestamp(p.quoteAt)||!validTimestamp(p.boughtAt)||p.quoteAt>p.boughtAt+60000||
  !["open","sold","refunded","retired","merged"].includes(p.status))return false;
 if(p.status==="open")return p.soldAt===undefined&&p.proceeds===undefined&&p.returnRule===undefined;
 if(!validTimestamp(p.soldAt)||p.soldAt<p.boughtAt||!validTimestamp(p.exitQuoteAt)||p.exitQuoteAt<p.quoteAt||p.exitQuoteAt>p.soldAt+60000||
  !Number.isSafeInteger(p.proceeds)||p.proceeds<0)return false;
 if(p.status==="refunded")return p.proceeds===p.stake&&p.exitRank===undefined&&p.returnRule===undefined;
 if(p.status==="retired")return p.proceeds===Math.round(p.stake*0.95)&&p.exitRank===undefined&&p.returnRule===undefined;
 if(p.status==="merged")return p.proceeds===p.stake&&p.exitRank===undefined&&p.returnRule===undefined&&validId(p.mergedInto)&&p.mergedInto!==p.id;
 if(!validRank(p.exitRank)||![undefined,2].includes(p.returnRule))return false;
 const achieved=p.returnRule===2?rankMarketReturn(p.stake,p.entryRank,p.exitRank,p.exitQuoteAt-p.boughtAt):rankReturn(p.stake,p.entryRank,p.exitRank);
 return p.proceeds===achieved.value;
};
export function readPortfolio(storage){
 const raw=storage.getItem(PORTFOLIO_KEY);if(raw===null)return [];
 const p=JSON.parse(raw);
 if(!Array.isArray(p)||p.length>10000||!p.every(validPosition))throw Error("투자 기록을 읽을 수 없어요.");
 validateOpenLots(p.filter(item=>item.status==="open"));
 return p;
}
// Legacy positions without a lot number retain slot zero. New buys are
// separate cost bases, not averaged ranks or reset holding periods.
export function validateOpenLots(open){
 if(open.length>MAX_OPEN_LOTS)throw Error("매수 기록 한도 초과");
 const ids=new Set(),keys=new Set();
 for(const p of open){
  if(!validPosition(p)||p.status!=="open")throw Error("투자 기록을 읽을 수 없어요.");
  const key=p.id+":"+(p.lot??0);if(keys.has(key))throw Error("중복 투자 기록");
  keys.add(key);ids.add(p.id);
 }
 if(ids.size>MAX_POSITIONS)throw Error("보유 한도 초과");
 return true;
}
function nextLot(positions,id){
 const latest=positions.reduce((n,p)=>p.id===id?Math.max(n,p.lot??0):n,0);
 if(latest>=1000000000)throw Error("매수 기록 한도 초과");
 return latest+1;
}
export function groupPositions(positions){
 const groups=new Map();
 for(const p of positions)if(p.status==="open"){
  if(!groups.has(p.id))groups.set(p.id,{id:p.id,name:p.name,stake:0,lots:[]});
  const g=groups.get(p.id);g.stake+=p.stake;g.lots.push(p);
 }
 return [...groups.values()];
}
export function groupQuote(group,market,now=Date.now()){
 if(!group?.lots?.length)return null;
 const quotes=group.lots.map(p=>investmentQuote(p,market,now));
 if(quotes.some(q=>!q))return null;
 const value=quotes.reduce((n,q)=>n+q.value,0),profit=value-group.stake;
 return {value,profit,percent:profit*100/group.stake,refund:quotes.every(q=>q.refund),partialRefund:quotes.some(q=>q.refund)&&!quotes.every(q=>q.refund),quotes};
}
export function writePortfolio(storage,positions){storage.setItem(PORTFOLIO_KEY,JSON.stringify(positions))}
export function portfolioBalance(positions,earnedPoints,loan=emptyLoan()){
 const base=Math.round(earnedPoints*100);
 if(!Number.isSafeInteger(base)||base<0)throw Error("잔액 오류");
 const balance=positions.reduce((n,p)=>n-p.stake+(p.status==="open"?0:p.proceeds),base+loan.borrowed-loan.repaid);
 if(!Number.isSafeInteger(balance)||balance<0)throw Error("저장된 칩 잔액 오류");
 return balance;
}
export function investmentQuote(position,market,now=Date.now()){
 if(!fresh(market,now)||market.at<position.quoteAt)return null;
 if(market.model!==position.model)return {refund:true,percent:0,value:position.stake,profit:0};
 const row=market.rows.find(r=>r.id===position.id&&r.serverKnown&&validRank(r.rank));
 return row?{...rankMarketReturn(position.stake,position.entryRank,row.rank,market.at-position.boughtAt),rank:row.rank,refund:false}:null;
}
export function buyPosition(positions,market,id,amount,earnedPoints,now=Date.now(),loan=emptyLoan()){
 if(loanStatus(loan,now).blocked)throw Error("연체로 인한 신규 투자 제한 기간이에요. 기존 투자는 매도하고 빚을 상환할 수 있어요.");
 if(!fresh(market,now))throw Error("최신 공식 집계를 기다려 주세요.");
 if(positions.length>=10000)throw Error("이 브라우저의 투자 기록 한도에 도달했어요.");
 const open=positions.filter(p=>p.status==="open");validateOpenLots(open);
 if(open.length>=MAX_OPEN_LOTS)throw Error("매수 기록 한도에 도달했어요.");
 if(!open.some(p=>p.id===id)&&new Set(open.map(p=>p.id)).size>=MAX_POSITIONS)throw Error("보유 한도에 도달했어요.");
 const stake=buyChipCents(amount);
 if(stake>portfolioBalance(positions,earnedPoints,loan))throw Error("보유 칩이 부족해요.");
 const row=market.rows.find(r=>r.id===id&&r.serverKnown&&validRank(r.rank));
 if(!row)throw Error("현재 순위를 확인할 수 없어요.");
 const item={id:row.id,name:row.name,entryRank:row.rank,stake,model:market.model,quoteAt:market.at,boughtAt:now,status:"open",lot:nextLot(positions,id)};
 if(!validPosition(item))throw Error("공식 순위를 확인할 수 없어요.");
 return [...positions,item];
}
export function sellPosition(positions,market,id,now=Date.now()){
 const active=positions.filter(p=>p.status==="open"&&p.id===id);
 if(!active.length)throw Error("보유 중인 프로젝트가 아니에요.");
 // All lots sell atomically at their own verified basis; a missing quote
 // aborts the entire transaction, never credits only a subset.
 const sold=new Map();
 for(const p of active){
  const q=investmentQuote(p,market,now);if(!q)throw Error("최신 순위를 확인할 수 없어 매도할 수 없어요.");
  const item={...p,status:q.refund?"refunded":"sold",soldAt:now,exitQuoteAt:market.at,proceeds:q.value,...(q.refund?{}:{exitRank:q.rank,returnRule:2})};
  if(!validPosition(item))throw Error("매도 정보를 확인할 수 없어요.");
  sold.set(p,item);
 }
 return positions.map(p=>sold.get(p)||p);
}
// Explicit lifecycle events only. Missing or stale quotes never trigger
// a refund. Merged principal moves to the destination at its current rank.
export function settleLifecycle(positions,market,now=Date.now()){
 if(!fresh(market,now)||!market.lifecycle)return positions;
 let next=positions;
 for(const sourceGroup of groupPositions(positions)){
  const sources=next.filter(p=>p.status==="open"&&p.id===sourceGroup.id);
  if(!sources.length||sources.some(p=>market.at<p.quoteAt||now<p.boughtAt))continue;
  if(market.rows.some(r=>r.id===sourceGroup.id))continue;
  let id=sourceGroup.id,event=market.lifecycle[id];const seen=new Set();
  while(event?.kind==="merged"&&validId(event.targetId)&&!seen.has(id)){
   seen.add(id);id=event.targetId;event=market.lifecycle[id];
  }
  if(seen.has(id))continue;
  const close=(p,status,other)=>({...p,soldAt:now,exitQuoteAt:market.at,status,...other});
  if(event?.kind==="retired"){
   const retired=new Map(sources.map(p=>[p,close(p,"retired",{proceeds:Math.round(p.stake*0.95)})]));
   if([...retired.values()].every(validPosition))next=next.map(p=>retired.get(p)||p);
   continue;
  }
  if(id===sourceGroup.id||event)continue;
  const target=market.rows.find(r=>r.id===id&&r.serverKnown&&validRank(r.rank));
  if(!target||next.length>=10000)continue;
  const existing=next.filter(p=>p.status==="open"&&p.id===id);
  if(existing.some(p=>now<p.boughtAt))continue;
  const merged=new Map(sources.map(p=>[p,close(p,"merged",{proceeds:p.stake,mergedInto:id})]));
  let candidate=next.map(p=>merged.get(p)||p),stake=sources.reduce((sum,p)=>sum+p.stake,0);
  // Preserve existing merger semantics: transfer source original principal;
  // realize each destination lot at its own verified price before combining.
  if(existing.length){
   const quotes=existing.map(p=>investmentQuote(p,market,now));if(quotes.some(q=>!q))continue;
   candidate=sellPosition(candidate,market,id,now);stake+=quotes.reduce((sum,q)=>sum+q.value,0);
  }
  const position={id:target.id,name:target.name,entryRank:target.rank,stake,model:market.model,quoteAt:market.at,boughtAt:now,status:"open",lot:nextLot(candidate,id)};
  if([...merged.values()].every(validPosition)&&validPosition(position))next=[...candidate,position];
 }
 return next;
}
export function portfolioSummary(positions,earnedPoints,market,now=Date.now(),loan=emptyLoan()){
 const cash=portfolioBalance(positions,earnedPoints,loan),open=positions.filter(p=>p.status==="open");
 let value=0,missing=0,principal=0;
 for(const p of open){principal+=p.stake;const q=investmentQuote(p,market,now);if(q)value+=q.value;else missing++}
 const realized=positions.filter(p=>p.status!=="open").reduce((n,p)=>n+p.proceeds-p.stake,0);
 const debt=loanDebt(loan,now);
 return {cash,open:new Set(open.map(p=>p.id)).size,principal,value:missing?null:value,total:missing?null:cash+value,net:missing?null:cash+value-debt,debt,missing,realized};
}

// PREDICT fictional-chip credit. New loans: fixed 5% charge, 1% of
// original principal per completed 24 hours, max seven days. No compounding.
// Prior loans keep their original no-deadline terms. No real currency.
export const LOAN_KEY="fw:predict:loan:v1", MAX_LOAN=10000, LOAN_FEE_PERCENT=5, LOAN_DAILY_PERCENT=1, LOAN_TERM_DAYS=7;
export const LATE_PAUSE_HOURS=Object.freeze([1,3,12,24,48,72,120,168]);
export function latePauseMs(count){const i=count-DAILY_VISIT_POINTS;return i<0?0:LATE_PAUSE_HOURS[Math.min(i,LATE_PAUSE_HOURS.length-1)]*3600000;}
export const emptyLoan=()=>({borrowed:0,fees:0,repaid:0});
const rawDebt=l=>l.borrowed+l.fees-l.repaid;
export const loanFee=principal=>Math.ceil(principal*LOAN_FEE_PERCENT/100);
export const loanInterest=(principal,days)=>Math.ceil(principal*LOAN_DAILY_PERCENT*days/100);
const validLoan=l=>l&&[l.borrowed,l.fees,l.repaid].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12)&&
 (l.penalties===undefined||Number.isSafeInteger(l.penalties)&&l.penalties>=0&&l.penalties<=1e6)&&
 (l.blockedUntil===undefined||validTimestamp(l.blockedUntil))&&l.fees<=2*l.borrowed&&l.repaid<=l.borrowed+l.fees&&rawDebt(l)<=MAX_LOAN+loanFee(MAX_LOAN)+loanInterest(MAX_LOAN,LOAN_TERM_DAYS)&&
 (l.active===undefined?rawDebt(l)<=MAX_LOAN+loanFee(MAX_LOAN):l.active&&
 Number.isSafeInteger(l.active.principal)&&l.active.principal>0&&l.active.principal<=MAX_LOAN&&l.active.principal<=l.borrowed&&
 validTimestamp(l.active.openedAt)&&Number.isSafeInteger(l.active.days)&&l.active.days>=0&&l.active.days<=LOAN_TERM_DAYS&&(l.active.penalized===undefined||typeof l.active.penalized==="boolean")&&
 rawDebt(l)>0&&rawDebt(l)<=l.active.principal+loanFee(l.active.principal)+loanInterest(l.active.principal,l.active.days));
export function accrueLoan(loan,now=Date.now()){
 if(!validLoan(loan))throw Error("대출 기록이 잘못되었어요.");
 if(!loan.active)return loan;
 const {principal,openedAt,days}=loan.active;
 const elapsed=Math.min(LOAN_TERM_DAYS,Math.max(days,Math.floor((now-openedAt)/DAY_MS)));
 const penaltyDue=elapsed>=LOAN_TERM_DAYS&&!loan.active.penalized;
 if(elapsed===days&&!penaltyDue)return loan;
 const next={...loan,fees:loan.fees+loanInterest(principal,elapsed)-loanInterest(principal,days),active:{...loan.active,days:elapsed}};
 if(penaltyDue){
  const count=(loan.penalties||0)+1;
  next.penalties=count;next.active.penalized=true;
  const pause=latePauseMs(count);
  if(pause>0)next.blockedUntil=Math.max(loan.blockedUntil||0,openedAt+LOAN_TERM_DAYS*DAY_MS+pause);
 }
 if(!validLoan(next))throw Error("이자 계산 오류");
 return next;
}
export function loanDebt(loan,now=Date.now()){return rawDebt(accrueLoan(loan,now));}
export function loanStatus(loan,now=Date.now()){
 const l=accrueLoan(loan,now),debt=rawDebt(l),a=l.active;
 return {debt,dueAt:a?a.openedAt+LOAN_TERM_DAYS*DAY_MS:null,interest:a?loanInterest(a.principal,a.days):0,
  days:a?.days||0,overdue:!!a&&a.days>=LOAN_TERM_DAYS,legacy:debt>0&&!a,penalties:l.penalties||0,
  dailyBonus:Math.max(1,DAILY_VISIT_POINTS-(l.penalties||0)),blockedUntil:l.blockedUntil||0,blocked:(l.blockedUntil||0)>now};
}
export function readLoan(storage){
 const raw=storage.getItem(LOAN_KEY);if(raw===null)return emptyLoan();
 const loan=JSON.parse(raw);if(!validLoan(loan))throw Error("대출 기록이 잘못되었어요.");return loan;
}
export function writeLoan(storage,loan){if(!validLoan(loan))throw Error("대출 기록이 잘못되었어요.");storage.setItem(LOAN_KEY,JSON.stringify(loan));}
export function borrowChips(loan,amount,now=Date.now()){
 if(loanStatus(loan,now).blocked)throw Error("연체로 인한 신규 대출 제한 기간이에요.");
 if(loanDebt(loan,now)>0)throw Error("기존 빚을 모두 갚은 뒤 다시 대출할 수 있어요.");
 const principal=chipCents(amount);
 if(principal>MAX_LOAN)throw Error("최대 100칩까지 대출할 수 있어요.");
 const next={...loan,borrowed:loan.borrowed+principal,fees:loan.fees+loanFee(principal),active:{principal,openedAt:now,days:0}};
 if(!validLoan(next))throw Error("대출 기록 오류");return next;
}
export function repayChips(loan,amount,cash,now=Date.now()){
 const current=accrueLoan(loan,now),debt=rawDebt(current),payment=chipCents(amount);
 if(payment>debt)throw Error("남은 빚보다 많이 갚을 수 없어요.");
 if(!Number.isSafeInteger(cash)||payment>cash)throw Error("사용 가능 칩이 부족해요.");
 const next={...current,repaid:current.repaid+payment};
 if(rawDebt(next)===0)delete next.active;
 if(!validLoan(next))throw Error("상환 기록 오류");return next;
}

// Read-only discovery. Ranking movements require a real prior quote. Rotate
// through the lower half by KST date, without changing ranking or rewards.
export function marketHighlights(market,now=Date.now(),limit=3){
 if(!fresh(market,now))return {trending:[],discovery:[],trendMetric:"rank"};
 const eligible=market.rows.filter(r=>r.serverKnown&&validId(r.id)&&validRank(r.rank));
 const previous=market.prior;
 const priorRows=new Map((previous?.day===market.day-1&&previous.model===market.model&&validTimestamp(previous.at)&&dayKey(previous.at)===previous.day?previous.rows||[]:[]).filter(r=>r.serverKnown).map(r=>[r.id,r]));
 const order=(a,b)=>a.id.localeCompare(b.id);
 const comparable=eligible.filter(r=>priorRows.has(r.id));
 let trending=comparable.filter(r=>validRank(priorRows.get(r.id).rank)&&Number.isSafeInteger(r.rankDelta)&&r.rankDelta>0&&r.rankDelta===priorRows.get(r.id).rank-r.rank)
  .sort((a,b)=>b.rankDelta-a.rankDelta||(b.delta||0)-(a.delta||0)||order(a,b)),trendMetric="rank";
 if(!trending.length){
  trendMetric="score";
  trending=comparable.filter(r=>validScore(priorRows.get(r.id).score)&&validScore(r.score)&&Number.isFinite(r.delta)&&r.delta>0&&Math.round((r.score-priorRows.get(r.id).score)*100)/100===r.delta).sort((a,b)=>b.delta-a.delta||order(a,b));
 }
 trending=trending.slice(0,limit);
 const highlighted=new Set(trending.map(r=>r.id)),ranked=[...eligible].sort((a,b)=>a.rank-b.rank||order(a,b));
 const cutoff=ranked[Math.floor(ranked.length/2)]?.rank;
 const lower=ranked.filter(r=>r.rank>=cutoff&&r.rank>ranked[0]?.rank&&!highlighted.has(r.id)).sort(order);
 const discovery=[];
 if(lower.length){
  const offset=(dayKey(now)*limit)%lower.length;
  for(let i=0;i<Math.min(limit,lower.length);i++)discovery.push(lower[(offset+i)%lower.length]);
 }
 return {trending,trendMetric,discovery};
}

// The new page consumes trusted published market data only. Never guess data
// from a stale or malformed payload, and do not execute remote JavaScript.
export function readPublishedMarket(data){
 const m=data?.market,l=data?.league;
 if(data?.schema!==2||!m||!l||!validTimestamp(data.updatedAt)||m.at!==data.updatedAt||l.snapshotAt!==m.at||
 m.day!==l.day||m.day!==dayKey(m.at)||m.model!==l.model||![2,3,4].includes(m.model)||data.picks?.day!==m.day||
 !Array.isArray(m.rows)||m.rows.length<1||m.rows.length>10000)return null;
 const ids=new Set();
 for(const r of m.rows){
  if(!r||!validId(r.id)||ids.has(r.id)||typeof r.name!=="string"||!r.name||r.name.length>120||
   typeof r.description!=="string"||r.description.length>10000||!validScore(r.score)||!validRank(r.rank)||
   typeof r.serverKnown!=="boolean"||r.serverKnown!==Object.hasOwn(l.projects||{},r.id)||
   typeof r.activityKnown!=="boolean"||!Array.isArray(r.parts)||r.parts.length>100||
   !r.parts.every(p=>p&&typeof p.label==="string"&&Number.isFinite(p.points)))return null;
  try{if(new URL(r.url).origin!=="https://semicolonxss.github.io")return null;}catch{return null}
  ids.add(r.id);
 }
 if(m.lifecycle!==undefined&&(!m.lifecycle||typeof m.lifecycle!=="object"||Array.isArray(m.lifecycle)||
  !Object.entries(m.lifecycle).every(([id,event])=>validId(id)&&!ids.has(id)&&event&&
   (event.kind==="retired"||event.kind==="merged"&&validId(event.targetId)&&event.targetId!==id))))return null;
 return m;
}
export function currentPublishedMarket(data,now=Date.now()){
 const m=readPublishedMarket(data);return fresh(m,now)?m:null;
}
