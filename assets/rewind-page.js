(()=>{
"use strict";
const api=window.FormRewind, $=id=>document.getElementById(id), story=$("story"), controls=$("controls"), archive=$("archive");
const requested=new URLSearchParams(location.search).get("year"), now=Date.now();
let year=api.selectYear(requested??String(api.schedule(now).year),now);
const season=api.schedule(now), years=api.availableYears(now);
let live=season.open&&year===season.year, preview=false;
const fmt=n=>n===null?"미집계":n.toLocaleString("ko-KR");
const dateFmt=t=>new Date(t).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"});
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node}
function clear(){story.replaceChildren()}
function heading(label,title){clear();story.append(el("p",label,"eyebrow"),el("h1",title))}
if(years.length){
 $("archive-label").hidden=false;
 for(const y of years){const o=el("option",y+"년");o.value=y;archive.append(o)}
 if(year)archive.value=year;
 else {const o=el("option","연도를 선택하세요");o.value="";o.disabled=true;archive.prepend(o);archive.value=""}
 archive.onchange=()=>location.assign("./rewind.html?year="+encodeURIComponent(archive.value));
}
if(!year){
 const targetYear=season.year, target=season.start;
 if(season.open|| (requested!==null&&requested!==String(targetYear))){
  heading("FORM REWIND","이 결산은 아직 열 수 없어요.");
  const link=el("a","올해 결산 보기");link.href="./rewind.html?year="+targetYear;story.append(link);
  return;
 }
 heading("FORM REWIND",targetYear+" 공개까지");
 const clock=el("div",undefined,"countdown");clock.setAttribute("role","timer");clock.setAttribute("aria-live","off");
 const units=["일","시간","분","초"],digits=[];
 for(const unit of units){const part=el("div",undefined,"countdown-part"),digit=el("strong","00");digits.push(digit);part.append(digit,el("span",unit));clock.append(part)}
 story.append(clock,el("p","공개 예정: "+dateFmt(target)+" KST","muted"),el("p","공개 시 자동으로 결산 화면이 열립니다."));
 const form=el("form",undefined,"preview-form"), label=el("label","미리보기 코드"), input=el("input"), submit=el("button","미리 보기"), status=el("p",undefined,"muted");
 input.type="password";input.id="preview-code";input.autocomplete="off";input.required=true;
 label.htmlFor=input.id;submit.type="submit";status.setAttribute("role","status");status.id="preview-status";input.setAttribute("aria-describedby",status.id);
 form.append(label,input,submit,status);story.append(form);
 let timer,opening=false;
 form.addEventListener("submit",e=>{
  e.preventDefault();
  if(opening)return;
  if(input.value.trim()!=="asdf1340"){status.textContent="코드가 일치하지 않아요.";input.setAttribute("aria-invalid","true");return}
  opening=true;clearInterval(timer);year=targetYear;preview=true;live=true;
  if(!years.includes(year)){const o=el("option",year+"년 (미리보기)");o.value=year;archive.prepend(o)}
  $("archive-label").hidden=false;archive.value=year;archive.onchange=()=>location.assign("./rewind.html?year="+encodeURIComponent(archive.value));
  showRewind();story.focus();
 });
 function tick(){
  if(opening)return;
  const current=Date.now();
  if(current>=target){opening=true;clearInterval(timer);location.replace("./rewind.html?year="+targetYear);return}
  const remaining=api.countdown(target,current);
  [remaining.days,remaining.hours,remaining.minutes,remaining.seconds].forEach((n,i)=>{const value=String(n).padStart(2,"0");if(digits[i].textContent!==value)digits[i].textContent=value});
 }
 tick();if(!opening)timer=setInterval(tick,250);
 window.addEventListener("pageshow",tick);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)tick()});
 return;
}
showRewind();
function showRewind(){
document.title="FORM REWIND "+year+" · Formwheel";
let analytics=null,total=null,loaded=false,step=0,loadSequence=0;
let analyticsError=false,totalError=false;
function note(s){story.append(el("p",s,"muted"))}
function metric(label,value){story.append(el("p",label),el("div",fmt(value),"big"))}

const names={"parking":["FORM PARKING","퍼즐"],"escape":["Escape","퍼즐"],"dual-orbit":["DUAL ORBIT","리듬"],"polyrhythm":["Polyrhythm","리듬"],"afterbeat":["Afterbeat","리듬"],"pulse":["Pulse","리듬"],"reflex":["Reflex","반응"],"sudoku":["Sudoku","퍼즐"],"maze":["Maze","퍼즐"],"quiz":["Quiz","학습"],"edu":["EDU","학습"],"code":["Code","학습"],"typing":["Typing","학습"],"optical-chaos-v4":["Optical Chaos","퍼즐"],"loop":["LOOP","창작"],"music":["Music","창작"],"piano":["Piano","리듬"],"paint":["Paint","창작"],"whiteboard":["Whiteboard","창작"],"animation":["Animation","창작"],"scribble":["Scribble","창작"],"mix":["Mix","창작"],"story":["Story","창작"],"grid":["Grid","퍼즐"],"calendar":["Calendar","도구"]};
Object.assign(names,{"nexus":["FORM NEXUS","게임"],"eokgga":["억까 맞추기.io","퍼즐"],"prompt":["PROMPT","창작"],"two":["TWO","도구"],"time-capsule":["TIME CAPSULE","도구"],"fork-lab":["FORK LAB","도구"],"impact-map":["IMPACT MAP","도구"],"project-rush":["PROJECT RUSH","게임"],"unite":["UNITE FINALE","도구"],"secol-lab":["SECOL LAB","도구"],"passport":["PLAY PASSPORT","도구"],"hall-of-fame":["명예의 전당","도구"],"workshop":["Workshop","창작"],"tycoon":["CITY TYCOON","게임"],"pixel-war":["PIXEL WAR","게임"],"atom":["Atom","도구"],"alarm":["ALARM","도구"],"daily-challenge":["DAILY CHALLENGE","게임"],"sns":["Formwheel SNS","도구"],"beta-lab":["BETA LAB","도구"],"festival":["Game Festival","게임"],"party":["Party","도구"],"sports":["Sports","게임"],"board":["Board","게임"],"sync":["SYNC","게임"],"glitch":["Glitch","게임"],"form":["Form","창작"],"decode":["Decode","도구"],"edit":["Edit","창작"],"tool":["Tool","도구"],"vote":["Vote","도구"],"check":["Check","도구"],"note":["Note","창작"],"chat":["Chat","도구"],"ai":["AI","도구"],"wiki":["Wiki","도구"],"aqs":["AQS","도구"],"spotlight":["Spotlight","도구"],"territory":["Territory","게임"],"cook":["Cook","게임"],"spy":["Spy","게임"],"clicker":["Clicker","게임"],"time":["Time","게임"],"balance":["Balance","게임"],"vault":["Vault","도구"]});
const rank=rows=>[...rows].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0])));
const sum=rows=>rows.reduce((n,r)=>n+r[1],0);
const kst=9*3600000;
const weekdays=["일","월","화","수","목","금","토"];
function bars(rows,suffix="회",limit=7){
 const max=Math.max(1,...rows.map(r=>r[1]));
 for(const [name,n] of rows.slice(0,limit)){
  const block=el("div",undefined,"bar"),head=el("div",undefined,"row"),meter=el("progress",undefined,"meter");
  head.append(el("span",String(name)),el("strong",fmt(n)+suffix));meter.value=n;meter.max=max;meter.setAttribute("aria-label",name+" "+fmt(n)+suffix);block.append(head,meter);story.append(block);
 }
}
function annual(){return api.yearlyRows(analytics,year)}
function noPublic(){note(!loaded?"공개 통계를 불러오는 중…":analyticsError?"공개 통계 조회 실패 · 자동 재시도 예정":"공개된 집계가 없어요.")}
function publicGroup(key){return rank(Object.entries(analytics?.[key]||{}).filter(([k,v])=>k.length<=32&&api.count(v)!==null&&v>=5))}
function snapshotNote(){note("연간 수치가 아닌 사이트 전체 누적 공개 통계입니다."+(analytics?.updatedAt?" 갱신: "+dateFmt(analytics.updatedAt)+" KST":""))}
function localHistory(){
 const read=key=>{try{return JSON.parse(localStorage.getItem(key)||"null")}catch{return null}};
 return api.browserHistory(read("fw:hub:home:v1"),read("fw:hub:guest:v1"),names);
}
function localRows(){return localHistory().rows}
let quizSnapshot=null,quizAnswers=new Map(),quizWaiting=false;
function resetQuiz(){quizSnapshot=null;quizAnswers=new Map()}
function shuffle(values){const a=[...new Set(values)];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function question(title,correct,decoys,detail){
 const right=[...new Set(correct.map(String))],wrong=shuffle(decoys.map(String).filter(x=>!right.includes(x))).slice(0,3);
 return {title,correct:right,options:shuffle([right[0],...wrong]),detail};
}
function topQuestion(title,rows,decoys,unit){
 const r=rank(rows),top=r[0][1],winners=r.filter(x=>x[1]===top).map(x=>x[0]);
 return question(title,winners,[...r.map(x=>x[0]),...decoys],"기록: "+fmt(top)+unit+(winners.length>1?" · 공동 1위 "+winners.join(", "):""));
}
function countQuestion(title,n,unit){
 const d=Math.max(1,Math.round(n*.25));
 return question(title,[fmt(n)+unit],[Math.max(0,n-d),n+d,n+2*d].map(v=>fmt(v)+unit),"실제 기록: "+fmt(n)+unit);
}
function buildQuiz(){
 const allNames=Object.values(names).map(x=>x[0]),allGroups=[...new Set(Object.values(names).map(x=>x[1]))];
 const local=localRows();
 if(local.length){
  const groups=new Map();for(const r of local)groups.set(r.group,(groups.get(r.group)||0)+r.count);
  const recent=Math.max(...local.map(r=>r.last));
  return {source:"이 브라우저의 누적 기록 · 연간 수치 아님",questions:[
   topQuestion("이 브라우저에서 가장 자주 연 프로젝트는?",local.map(r=>[r.name,r.count]),allNames,"회"),
   countQuestion("저장된 프로젝트 열기 횟수는?",local.reduce((n,r)=>n+r.count,0),"회"),
   topQuestion("이 브라우저에서 가장 자주 연 분야는?",[...groups],allGroups,"회"),
   question("가장 최근에 연 프로젝트는?",local.filter(r=>r.last===recent).map(r=>r.name),[...local.map(r=>r.name),...allNames],"마지막 열기: "+dateFmt(recent))
  ]};
 }
 return {source:"개인 기록이 없어 Formwheel 프로젝트 상식 퀴즈로 진행합니다.",questions:[
  question("숫자를 채우는 퍼즐 프로젝트는?",["Sudoku"],["Paint","Code","DUAL ORBIT"],"숫자 퍼즐은 Sudoku!"),
  question("코딩을 연습하는 프로젝트는?",["Code"],["Escape","Paint","Reflex"],"Code에서 프로그래밍을 연습할 수 있어요."),
  question("그림을 그리는 프로젝트는?",["Paint"],["Sudoku","Reflex","DUAL ORBIT"],"Paint는 그림 창작 프로젝트예요."),
  question("두 행성을 이용한 리듬 게임은?",["DUAL ORBIT"],["Sudoku","Code","Paint"],"DUAL ORBIT는 두 행성의 박자를 맞추는 게임이에요.")
 ]};
}
function getQuiz(){
 if(!quizSnapshot)quizSnapshot=buildQuiz();
 return quizSnapshot;
}
function quizCard(index){return ()=>{
 const qset=getQuiz();heading("REWIND QUIZ · "+(index+1)+"/4",qset?.questions[index].title||"개인 기록 확인 중…");
 if(!qset){quizWaiting=true;note("자동 집계가 완료되면 문제가 열려요.");return}
 const q=qset.questions[index],answer=quizAnswers.get(index);quizWaiting=answer===undefined;
 note(qset.source);
 const options=el("div",undefined,"quiz-options");
 for(const option of q.options){
  const b=el("button",option,"quiz-option");b.type="button";
  if(answer!==undefined){b.disabled=true;if(q.correct.includes(option))b.className+=" correct";else if(option===answer)b.className+=" incorrect"}
  else b.onclick=()=>{if(quizAnswers.has(index))return;quizAnswers.set(index,option);elapsed=0;lastTick=performance.now();render(true)};
  options.append(b);
 }
 story.append(options);
 if(answer===undefined){note("정답을 선택하면 자동재생이 이어져요. 다음 버튼으로 건너뛸 수도 있어요.");}
 else{const ok=q.correct.includes(answer),result=el("div",undefined,"quiz-result");result.setAttribute("role","status");result.append(el("strong",ok?"정답!":"정답은 "+q.correct.join(", ")+"!"),el("p",q.detail));story.append(result)}
}}
function quizSummary(){
 heading("QUIZ COMPLETE","나의 기록 맞히기 결과");
 const set=getQuiz();if(!set){quizWaiting=true;note("개인 기록 확인 중…");return}
 const answered=quizAnswers.size,correct=[...quizAnswers].filter(([i,a])=>set.questions[i].correct.includes(a)).length;
 story.append(el("div",correct+" / 4","big"),el("p","정답 "+correct+"개 · 응답 "+answered+"개 · 건너뜀 "+(4-answered)+"개"));
 note(set.source);const b=el("button","퀴즈 다시 하기");b.type="button";b.onclick=()=>{resetQuiz();step=10;render(true)};story.append(b);
}

function browserCard(label,title,draw){return ()=>{
 heading(label,title);const h=localHistory(),r=h.rows;
 if(!r.length)return note("이 브라우저에 저장된 프로젝트 기록이 없어요.");
 draw(r,h);
}}
const pairs=r=>r.map(x=>[x.name,x.count]);
function countBy(r,key,value=()=>1){
 const m=new Map();for(const x of r){const k=key(x);m.set(k,(m.get(k)||0)+value(x))}
 return [...m];
}
const browserSlides=[
 browserCard("MY REWIND","나의 누적 기록",(r,h)=>{
  metric("누적 프로젝트 열기 횟수",sum(pairs(r)));metric("열어 본 프로젝트",r.length);
  note(h.source+" · 연간 수치가 아닌 브라우저 누적 기록입니다.");
 }),
 browserCard("MY FAVORITES","내가 가장 자주 연 프로젝트",r=>bars(rank(pairs(r)),"회",5)),
 browserCard("MY GENRE","내가 가장 자주 탐색한 분야",r=>bars(rank(countBy(r,x=>x.group,x=>x.count)),"회",8)),
 browserCard("MY RECENT","최근에 만난 프로젝트",r=>{
  for(const x of [...r].sort((a,b)=>b.last-a.last).slice(0,5))story.append(el("p",x.name+" · "+dateFmt(x.last)));
 }),
 browserCard("MY RETURN","다시 찾아간 프로젝트",r=>{
  const repeated=r.filter(x=>x.count>1);metric("두 번 이상 연 프로젝트",repeated.length);
  metric("첫 열기 이후 추가로 연 횟수",sum(pairs(r))-r.length);
 }),
 browserCard("MY DISCOVERY","한 번 열어 본 프로젝트",r=>{
  const once=r.filter(x=>x.count===1);metric("한 번 열린 프로젝트",once.length);
  if(once.length)story.append(el("p",[...once].sort((a,b)=>b.last-a.last).slice(0,8).map(x=>x.name).join(" · ")));
 }),
 browserCard("MY VARIETY","어떤 분야를 얼마나 탐색했을까?",r=>bars(rank(countBy(r,x=>x.group)),"개 프로젝트",8)),
 browserCard("MY FOCUS","가장 자주 연 세 프로젝트의 비중",r=>{
  const top=rank(pairs(r)).slice(0,3),total=sum(pairs(r));
  story.append(el("div",Math.round(sum(top)/total*100)+"%","big"));bars(top,"회",3);
  note("전체 누적 열기 중 차지하는 비중");
 }),
 browserCard("MY AVERAGE","프로젝트마다 얼마나 자주 열었을까?",r=>{
  const average=sum(pairs(r))/r.length;
  story.append(el("div",average.toLocaleString("ko-KR",{maximumFractionDigits:1})+"회","big"));
  const counts=r.map(x=>x.count).sort((a,b)=>a-b),mid=Math.floor(counts.length/2);
  const median=counts.length%2?counts[mid]:(counts[mid-1]+counts[mid])/2;
  note("프로젝트별 누적 열기 중앙값: "+median+"회");
 }),
 browserCard("MY LAST OPEN","마지막으로 열었던 달",r=>{
  const months=countBy(r,x=>new Date(x.last+kst).toISOString().slice(0,7)).sort((a,b)=>b[0].localeCompare(a[0]));
  bars(months,"개 프로젝트",12);note("각 프로젝트의 마지막 열기 달 기준 · 월별 방문 횟수는 아닙니다.");
 }),
 browserCard("MY TOP 15","그다음으로 즐겨 연 프로젝트",r=>{
  const other=rank(pairs(r)).slice(5,15);
  if(other.length)bars(other.map(([name,n],i)=>[(i+6)+". "+name,n]),"회",10);
  else note("6위 이후의 기록이 아직 없어요.");
 }),
 browserCard("MY CATEGORY TOP","분야별 최다 열기 프로젝트",r=>{
  const leaders=new Map();
  for(const x of r){const old=leaders.get(x.group)||[];if(!old.length||x.count>old[0].count)leaders.set(x.group,[x]);else if(x.count===old[0].count)old.push(x)}
  for(const [group,rows] of [...leaders].sort((a,b)=>b[1][0].count-a[1][0].count)){
   story.append(el("p",group+" · "+rows.map(x=>x.name).join(" / ")+" · "+fmt(rows[0].count)+"회"));
  }
 }),
 browserCard("MY FREQUENCY","프로젝트 열기 횟수 분포",r=>{
  const bands=[["1회",1,1],["2~4회",2,4],["5~9회",5,9],["10~29회",10,29],["30회 이상",30,Infinity]];
  bars(bands.map(([label,min,max])=>[label,r.filter(x=>x.count>=min&&x.count<=max).length]),"개 프로젝트",5);
 }),
 browserCard("MY RECENT ACTIVITY","최근에 열어 본 프로젝트",r=>{
  const now=Date.now(),day=86400000;
  metric("최근 7일 내 마지막 열기",r.filter(x=>now-x.last<7*day).length);
  metric("최근 30일 내 마지막 열기",r.filter(x=>now-x.last<30*day).length);
  note("각 프로젝트의 마지막 열기 시각 기준");
 }),
 browserCard("MY OLDER RECORDS","오래전에 마지막으로 연 프로젝트",r=>{
  for(const x of [...r].sort((a,b)=>a.last-b.last).slice(0,5))story.append(el("p",x.name+" · "+dateFmt(x.last)));
  note("첫 방문일이 아닌, 저장된 마지막 열기 날짜입니다.");
 }),
 browserCard("MY CLOSE CALL","1위와 2위의 차이",r=>{
  const top=rank(pairs(r)).slice(0,2);bars(top,"회",2);
  if(top.length===2)metric(top[0][1]===top[1][1]?"공동 1위 · 차이":"열기 횟수 차이",top[0][1]-top[1][1]);
  else note("두 번째 프로젝트의 기록이 아직 없어요.");
 }),
 browserCard("MY RETURN MIX","첫 열기와 추가 열기의 비율",r=>{
  const total=sum(pairs(r)),again=total-r.length;
  bars([["각 프로젝트 첫 열기",r.length],["추가 열기",again]],"회",2);
  story.append(el("div",Math.round(again/total*100)+"%","big"));note("추가 열기가 누적 횟수에서 차지하는 비중");
 }),
 browserCard("MY EXPLORATION","프로젝트 탐색 범위",r=>{
  const supported=Object.keys(names).length;
  metric("기록이 있는 지원 프로젝트",r.length);
  metric("리와인드 지원 프로젝트",supported);
  const meter=el("progress",undefined,"meter");meter.max=supported;meter.value=Math.min(r.length,supported);meter.setAttribute("aria-label","지원 프로젝트 탐색 범위");story.append(meter);
  note("현재 리와인드 지원 목록 기준 · 사이트 전체 프로젝트 수와 다를 수 있습니다.");
 })
];

const goalOptions=["새로운 프로젝트 5개 탐색하기","새로운 창작물 완성하기","새로운 학습 주제 시작하기","나만의 게임 기록 갱신하기"];
function goalCard(){
 heading("NEXT YEAR", (year+1)+"년의 나에게");
 // Interactive scene does not advance while the visitor is choosing.
 quizWaiting=true;
 const key="fw:rewind:goal:"+year;
 const select=el("select");select.setAttribute("aria-label","다음 해 목표");select.style.width="100%";
 const empty=el("option","목표 선택 (선택 사항)");empty.value="";select.append(empty);
 for(const goal of goalOptions){const o=el("option",goal);o.value=goal;select.append(o)}
 const status=el("p","","muted");status.setAttribute("role","status");
 try{const saved=localStorage.getItem(key);if(goalOptions.includes(saved))select.value=saved}catch{}
 select.onchange=()=>{try{if(goalOptions.includes(select.value))localStorage.setItem(key,select.value);else localStorage.removeItem(key);status.textContent=select.value?"이 브라우저에만 저장했어요.":"목표를 삭제했어요."}catch{status.textContent="브라우저 저장을 사용할 수 없어요."}};
 story.append(select,status);note("목표는 선택 사항이며 계정이나 서버에 저장하지 않아요. 다음 버튼으로 계속할 수 있어요.");
}
function adventureCard(){
 heading("A21 · ADVENTURE 2 10000","함께 만드는 다음 여정");
 if(!live){note("과거 결산에는 현재 누적 방문자 수를 섞지 않아요.");return}
 const result=api.adventure(total);
 if(!result)return noPublic();
 metric("사이트 전체 누적 고유 방문자",result.count);
 const p=el("progress",undefined,"meter");p.max=10000;p.value=Math.min(result.count,10000);p.setAttribute("aria-label","A21 목표 달성률");story.append(p);
 note(result.percent.toLocaleString("ko-KR",{maximumFractionDigits:2})+"% · "+fmt(result.remaining)+"명 남음");
 note(result.next===null?"A21 목표 달성!":"다음 체크포인트: "+fmt(result.next)+"명");
 const personal=localRows();if(personal.length)metric("이 브라우저의 누적 프로젝트 열기 횟수",sum(pairs(personal)));
 note("방문자 수와 개인 열기 횟수는 단위와 범위가 달라 순위나 비율로 비교하지 않아요.");
}
function shareImage(){
 const status=$("share-status");
 try{
  const c=document.createElement("canvas");c.width=1080;c.height=1080;
  const ctx=c.getContext("2d");if(!ctx)throw Error("canvas");
  const g=ctx.createLinearGradient(0,0,1080,1080);g.addColorStop(0,"#c5ecff");g.addColorStop(1,"#a6f5d7");
  ctx.fillStyle=g;ctx.fillRect(0,0,1080,1080);ctx.strokeStyle="#0c777133";ctx.lineWidth=25;ctx.beginPath();ctx.arc(980,80,235,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle="#103a50";ctx.font="700 44px system-ui";ctx.fillText("FORMWHEEL  /  REWIND PLUS",72,115);
  ctx.font="900 200px system-ui";ctx.fillText(String(year)+";",65,365);
  ctx.font="700 66px system-ui";ctx.fillText("A new adventure awaits.",72,525);
  ctx.font="500 36px system-ui";ctx.fillText("Games · Create · Learn",72,625);
  ctx.font="700 38px system-ui";ctx.fillText("ADVENTURE 2 10000",72,840);
  ctx.font="500 29px system-ui";ctx.fillText("semicolonxss.github.io/Formwheel/",72,940);
  // This image is intentionally public-only: no history, goal, identifiers or timestamps.
  c.toBlob(blob=>{if(!blob){status.textContent="이미지를 만들 수 없어요.";return}const url=URL.createObjectURL(blob);const a=el("a","이미지 저장");a.href=url;a.download="form-rewind-"+year+".png";a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent="이미지 저장 요청 완료 · 개인 기록은 포함하지 않았어요."},"image/png");
 }catch{status.textContent="이 브라우저에서는 이미지 생성이 지원되지 않아요."}
}

const slides=[
 ()=>{heading("FORM REWIND",year+";");story.append(el("p","Formwheel의 한 해를 돌아보세요."));note(preview?"공개 전 미리보기 · 집계는 12월 31일까지 계속됩니다.":live?"연말 프리뷰 · 집계는 12월 31일까지 계속됩니다.":"지난 연도 결산 · 현재 공개 데이터에서 해당 연도의 기록을 조회합니다.");},
 ()=>{heading("VISITOR RECORD","우리의 발자취");const rows=api.yearlyRows(analytics,year);
 metric("공개된 날짜의 신규 고유 방문자 합계",rows.length?rows.reduce((s,r)=>s+r[1],0):null);
 note(!loaded?"공개 통계를 불러오는 중…":rows.length?"5명 미만인 날짜는 원본에서 비공개입니다. 연간 전체 방문자 수가 아닌 확인 가능한 최소 합계예요.":analyticsError?"연간 공개 통계 조회 실패 · 자동 재시도 예정":"해당 연도 공개 데이터가 없거나 아직 집계되지 않았어요.");
 if(live){metric("현재 사이트 전체 누적 고유 방문자 (연간 수치 아님)",total);if(totalError)note(total===null?"누적 방문자 조회 실패 · 자동 재시도 예정":"마지막으로 확인한 누적 방문자 수입니다.")}
 if(Number.isFinite(analytics?.updatedAt)&&analytics.updatedAt>0)note("공개 통계 갱신: "+dateFmt(analytics.updatedAt)+" KST");
 },
 ()=>{heading("THE YEAR IN MONTHS","월별 방문 기록");const rows=api.monthlyRows(api.yearlyRows(analytics,year));
 if(!rows.length){note(loaded?"공개된 날짜 집계가 없습니다.":"공개 통계를 불러오는 중…");return}
 const max=Math.max(...rows.map(r=>r[1]));
 for(const [month,n] of rows){
  const block=el("div",undefined,"bar"), header=el("div",undefined,"row"), meter=el("progress",undefined,"meter");
  header.append(el("span",Number(month.slice(5))+"월"),el("strong",fmt(n)+"명 이상"));
  meter.max=max;meter.value=n;meter.setAttribute("aria-label",month+" 공개 신규 방문자 "+n+"명");
  block.append(header,meter);story.append(block);
 }
 note("공개된 날짜만 합산합니다. 비공개 날짜는 0명으로 처리하지 않습니다.");
 },

 ()=>{heading("PEAK DAY","가장 반가웠던 날");const r=rank(annual());if(!r.length)return noPublic();metric(r[0][0]+" 공개 신규 방문자",r[0][1]);bars(r,"명 이상",3);note("공개된 날짜 사이의 비교입니다.")},
 ()=>{heading("PEAK MONTH","우리의 최고 기록 월");const r=rank(api.monthlyRows(annual()));if(!r.length)return noPublic();metric(r[0][0]+" 신규 방문자 최소 합계",r[0][1]);bars(r,"명 이상",4);note("비공개 날짜는 포함하지 않습니다.")},
 ()=>{heading("WEEKLY RHYTHM","요일별 발자취");const w=new Map();for(const [d,n] of annual()){const k=weekdays[new Date(d+"T00:00:00Z").getUTCDay()]+"요일";w.set(k,(w.get(k)||0)+n)}if(!w.size)return noPublic();bars(rank([...w]),"명 이상");note("공개된 날짜의 합계입니다.")},
 ()=>{heading("MILESTONES","한 해의 공개 기록");const r=annual();if(!r.length)return noPublic();metric("공개 집계 날짜",r.length);metric("공개 날짜의 신규 방문자 평균",Math.round(sum(r)/r.length));note("비공개와 미집계일 제외") },
 ()=>{heading("COMMUNITY","다시 찾아온 사람들");if(!live)return note("지난 연도의 재방문율 스냅샷은 별도 보관되지 않았어요.");const n=api.count(analytics?.returning),den=api.count(analytics?.total);if(n===null||!den||n>den)return noPublic();metric("누적 재방문 방문자",n);story.append(el("p",Math.round(n/den*100)+"%","big"));snapshotNote()},
 ()=>{heading("WORLD","세계와 연결되다");if(!live)return note("지난 연도 국가별 스냅샷은 없어요.");const r=publicGroup("countries").filter(([k])=>/^[A-Z]{2}$/.test(k));if(!r.length)return noPublic();metric("공개 집계 국가·지역",r.length);const display=typeof Intl.DisplayNames==="function"?new Intl.DisplayNames(["ko"],{type:"region"}):null;bars(r.map(([k,n])=>[display?.of(k)||k,n]),"명",5);snapshotNote()},
 ()=>{heading("DISCOVERY","어디서 찾아왔을까?");if(!live)return note("지난 연도 유입 경로 스냅샷은 없어요.");const r=publicGroup("channels");if(!r.length)return noPublic();bars(r,"명");snapshotNote()},
 quizCard(0),quizCard(1),quizCard(2),quizCard(3),quizSummary,
 ...browserSlides,
 browserCard("MY STYLE","나의 이용 유형",r=>{
  const profile=api.usageType(r);if(!profile)return note("분석할 기록이 없어요.");
  story.append(el("div",profile.label,"big"));note(profile.group?profile.group+" 분야가 누적 열기의 "+profile.percent+"%를 차지해요.":"한 분야에 과반이 집중되지 않은 기록이에요.");
  note("이 브라우저의 누적 기록으로 계산한 재미용 유형이며 성격 검사가 아닙니다.");
 }),
 adventureCard,goalCard,
 ()=>{heading("NEXT ADVENTURE","다음 이야기로.");story.append(el("p",year+"년 Formwheel을 함께해 주셔서 감사합니다."));note("다음 FORM REWIND는 "+(year+1)+"년 12월 22일에 공개됩니다.");note("개인 기록은 공유 링크와 이미지에 포함되지 않아요. 미집계 수치는 만들지 않습니다.");const link=el("a","처음 방문하는 친구에게 Formwheel 소개하기");link.href="./#horizon-home";story.append(link);const secret=el("details");secret.append(el("summary",";"),el("p","숨겨진 메시지: 새로운 이야기는 세미콜론 뒤에 이어집니다."));story.append(secret)}

];
const finalStep=slides.length-1, plusStart=15+browserSlides.length, adventureStep=plusStart+1, goalStep=plusStart+2;
const motion=window.matchMedia?.("(prefers-reduced-motion: reduce)"),playButton=$("rewind-play"),segments=$("rewind-segments");
let playing=!motion?.matches,elapsed=0,lastTick=performance.now(),shown=-1,touching=false,segmentFills=[];
const slideDuration=()=>[2,4,5,8,9,16,17,18,21,22,24,25,26,27,28,29,30,31,32].includes(step)||step===plusStart||step===adventureStep?7000:4750;
if(segments){segments.hidden=false;for(let i=0;i<slides.length;i++){const track=el("span",undefined,"segment"),fill=el("span",undefined,"segment-fill");track.append(fill);segments.append(track);segmentFills.push(fill)}}
function syncPlayback(){
 const done=step===slides.length-1;if(done)playing=false;
 if(playButton){playButton.textContent=done?"↻ 처음부터":playing?"Ⅱ 일시정지":"▶ 자동재생";playButton.setAttribute("aria-pressed",String(playing));playButton.setAttribute("aria-label",done?"처음부터 다시 재생":playing?"자동재생 일시정지":"자동재생 시작")}
 story.setAttribute("aria-live",playing&&!quizWaiting?"off":"polite");$("step").setAttribute("aria-live",playing?"off":"polite");
}
function paintProgress(){
 const fraction=step===slides.length-1?1:Math.min(1,elapsed/slideDuration());
 segmentFills.forEach((fill,i)=>{const value=i<step?1:i===step?fraction:0;fill.style.width=(value*100)+"%"});
 const progress=$("rewind-progress");if(progress){progress.max=slides.length;progress.value=step+fraction;progress.hidden=false}
}
function render(focus=false){
 const changed=shown!==step;quizWaiting=false;
 if(changed){shown=step;elapsed=0;lastTick=performance.now();story.dataset.scene=step===0?"intro":step<10?"world":step<15?"quiz":step<finalStep?"browser":"final"}
 slides[step]();$("step").textContent=(step+1)+" / "+slides.length;
 const jump=$("rewind-jump");if(jump)jump.value=String(step===finalStep?finalStep:step>=plusStart?plusStart:step>=15?15:step>=10?10:step>=1?1:0);
 $("prev").disabled=step===0;$("next").disabled=step===slides.length-1;syncPlayback();paintProgress();
 if(changed&&!motion?.matches&&story.animate)story.animate([{opacity:.72,transform:"translateY(9px) scale(.99)"},{opacity:1,transform:"translateY(0) scale(1)"}],{duration:320,easing:"cubic-bezier(.2,.8,.2,1)"});
 if(focus)story.focus();
}
function change(delta,focus=true){const next=Math.min(slides.length-1,Math.max(0,step+delta));if(next!==step){step=next;render(focus)}}
function togglePlayback(){
 if(step===slides.length-1){step=0;resetQuiz();playing=true;render();return}
 playing=!playing;lastTick=performance.now();syncPlayback();paintProgress();
}
function tickStory(){
 const t=performance.now(),delta=Math.max(0,Math.min(250,t-lastTick));lastTick=t;
 if(!playing||document.hidden||touching||(step>0&&step<10&&!loaded)||quizWaiting)return;
 elapsed+=delta;paintProgress();if(elapsed>=slideDuration())change(1,false);
}
if(playButton)playButton.onclick=togglePlayback;
motion?.addEventListener?.("change",event=>{if(event.matches&&playing){playing=false;syncPlayback()}});
controls.hidden=false;$("actions").hidden=false;const jump=$("rewind-jump");if(jump){jump.hidden=false;jump.options[jump.options.length-2].value=plusStart;jump.options[jump.options.length-1].value=finalStep;jump.onchange=()=>{const i=Number(jump.value);if([0,1,10,15,plusStart,finalStep].includes(i)){step=i;render(true)}}}
$("prev").onclick=()=>change(-1);$("next").onclick=()=>change(1);
document.addEventListener("keydown",e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest("select,button,input,textarea,a"))return;if(e.key==="ArrowLeft"){e.preventDefault();change(-1)}if(e.key==="ArrowRight"){e.preventDefault();change(1)}if(e.code==="Space"){e.preventDefault();togglePlayback()}});
setInterval(tickStory,100);
document.addEventListener("visibilitychange",()=>{lastTick=performance.now()});
let swipe=null;story.addEventListener("touchstart",e=>{touching=true;swipe=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
story.addEventListener("touchend",e=>{touching=false;lastTick=performance.now();if(!swipe)return;const t=e.changedTouches[0],dx=t.clientX-swipe[0],dy=t.clientY-swipe[1];swipe=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)change(dx<0?1:-1)},{passive:true});
story.addEventListener("touchcancel",()=>{swipe=null;touching=false;lastTick=performance.now()});
$("share").onclick=async()=>{const url=api.shareUrl(year);try{if(navigator.share){await navigator.share({title:document.title,url});$("share-status").textContent="공유 메뉴 완료";}else{await navigator.clipboard.writeText(url);$("share-status").textContent="링크 복사 완료";}}catch(e){if(e.name!=="AbortError")$("share-status").textContent="공유할 수 없어요. 주소창의 링크를 복사해 주세요."}};
$("share-image").onclick=shareImage;
const endpoint="https://formwheel-default-rtdb.firebaseio.com/formwheelV2/publicVisitorCounts/";
async function read(path){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
 try{const r=await fetch(endpoint+path+".json",{credentials:"omit",cache:"no-store",signal:controller.signal});if(!r.ok)throw Error("HTTP "+r.status);return {ok:true,value:await r.json()}}catch{return {ok:false,value:null}}finally{clearTimeout(timer)}
}
async function refresh(){
 const seq=++loadSequence;
 const [a,t]=await Promise.all([read("analytics"),live?read("total"):Promise.resolve({ok:true,value:null})]);
 if(seq!==loadSequence)return;
 analyticsError=!a.ok||(a.value!==null&&a.value?.schema!==1);totalError=!t.ok;
 if(!analyticsError)analytics=a.value;
 if(t.ok){const n=api.count(t.value?.count??t.value);totalError=t.value!==null&&n===null;if(!totalError)total=n;}
 loaded=true;if((step>0&&step<10)||step===adventureStep)render();
}
function refreshAll(){
 void refresh();
 if(step>=15&&step<goalStep)render();
}
render();refreshAll();
setInterval(()=>{if(!document.hidden&&(analyticsError||totalError))void refresh()},15000);
setInterval(()=>{if(!document.hidden)refreshAll()},300000);
window.addEventListener("pageshow",e=>{if(api.schedule().open!==season.open||api.schedule().year!==season.year)location.reload();else if(e.persisted)refreshAll()});
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;const s=api.schedule();if(s.open!==season.open||s.year!==season.year)location.reload();else refreshAll()});
window.addEventListener("online",refreshAll);
window.addEventListener("storage",e=>{if((e.key===null||e.key==="fw:hub:guest:v1"||e.key==="fw:hub:home:v1")&&step>=15&&step<goalStep)render()});
setInterval(()=>{const s=api.schedule();if(s.open!==season.open||s.year!==season.year)location.reload()},30000);
}
})();
