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
function note(s){story.append(el("p",s,"muted"))}
function metric(label,value){story.append(el("p",label),el("div",fmt(value),"big"))}

const names={"parking":["FORM PARKING","퍼즐"],"escape":["Escape","퍼즐"],"dual-orbit":["DUAL ORBIT","리듬"],"polyrhythm":["Polyrhythm","리듬"],"afterbeat":["Afterbeat","리듬"],"pulse":["Pulse","리듬"],"reflex":["Reflex","반응"],"sudoku":["Sudoku","퍼즐"],"maze":["Maze","퍼즐"],"quiz":["Quiz","학습"],"edu":["EDU","학습"],"code":["Code","학습"],"typing":["Typing","학습"],"optical-chaos-v4":["Optical Chaos","퍼즐"],"loop":["LOOP","창작"],"music":["Music","창작"],"piano":["Piano","리듬"],"paint":["Paint","창작"],"whiteboard":["Whiteboard","창작"],"animation":["Animation","창작"],"scribble":["Scribble","창작"],"mix":["Mix","창작"],"story":["Story","창작"],"grid":["Grid","퍼즐"],"calendar":["Calendar","도구"]};
Object.assign(names,{"nexus":["FORM NEXUS","게임"],"eokgga":["억까 맞추기.io","퍼즐"],"prompt":["PROMPT","창작"],"two":["TWO","도구"],"time-capsule":["TIME CAPSULE","도구"],"fork-lab":["FORK LAB","도구"],"impact-map":["IMPACT MAP","도구"],"project-rush":["PROJECT RUSH","게임"],"unite":["UNITE FINALE","도구"],"secol-lab":["SECOL LAB","도구"],"passport":["PLAY PASSPORT","도구"],"hall-of-fame":["명예의 전당","도구"],"workshop":["Workshop","창작"],"tycoon":["CITY TYCOON","게임"],"pixel-war":["PIXEL WAR","게임"],"atom":["Atom","도구"],"alarm":["ALARM","도구"],"daily-challenge":["DAILY CHALLENGE","게임"],"sns":["Formwheel SNS","도구"],"beta-lab":["BETA LAB","도구"],"festival":["Game Festival","게임"],"party":["Party","도구"],"sports":["Sports","게임"],"board":["Board","게임"],"sync":["SYNC","게임"],"glitch":["Glitch","게임"],"form":["Form","창작"],"decode":["Decode","도구"],"edit":["Edit","창작"],"tool":["Tool","도구"],"vote":["Vote","도구"],"check":["Check","도구"],"note":["Note","창작"],"chat":["Chat","도구"],"ai":["AI","도구"],"wiki":["Wiki","도구"],"aqs":["AQS","도구"],"spotlight":["Spotlight","도구"],"territory":["Territory","게임"],"cook":["Cook","게임"],"spy":["Spy","게임"],"clicker":["Clicker","게임"],"time":["Time","게임"],"balance":["Balance","게임"],"vault":["Vault","도구"]});
const rank=rows=>[...rows].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0])));
const sum=rows=>rows.reduce((n,r)=>n+r[1],0);
const days=86400000,kst=9*3600000,dayKey=t=>Math.floor((t+kst)/days),dayLabel=k=>new Date(k*days).toISOString().slice(0,10);
const weekdays=["일","월","화","수","목","금","토"];
function bars(rows,suffix="회",limit=7){
 const max=Math.max(1,...rows.map(r=>r[1]));
 for(const [name,n] of rows.slice(0,limit)){
  const block=el("div",undefined,"bar"),head=el("div",undefined,"row"),meter=el("progress",undefined,"meter");
  head.append(el("span",String(name)),el("strong",fmt(n)+suffix));meter.value=n;meter.max=max;meter.setAttribute("aria-label",name+" "+fmt(n)+suffix);block.append(head,meter);story.append(block);
 }
}
function annual(){return api.yearlyRows(analytics,year)}
function noPublic(){note(loaded?"공개된 집계가 없어요.":"공개 통계를 불러오는 중…")}
function publicGroup(key){return rank(Object.entries(analytics?.[key]||{}).filter(([k,v])=>k.length<=32&&api.count(v)!==null&&v>=5))}
function snapshotNote(){note("연간 수치가 아닌 사이트 전체 누적 공개 통계입니다."+(analytics?.updatedAt?" 갱신: "+dateFmt(analytics.updatedAt)+" KST":""))}
function localHistory(){
 const read=key=>{try{return JSON.parse(localStorage.getItem(key)||"null")}catch{return null}};
 return api.browserHistory(read("fw:hub:home:v1"),read("fw:hub:guest:v1"),names);
}
function localRows(){return localHistory().rows}
function personalData(raw){
 const start=dayKey(Date.UTC(year,0,1)-kst),end=dayKey(Date.UTC(year+1,0,1)-kst),today=dayKey(Date.now());
 const projects=[],active=new Map(),months=new Map(),groups=new Map();let engaged=0,visits=0;
 for(const [id,[name,group]] of Object.entries(names)){
  let count=0;
  for(const [k,v] of Object.entries(raw?.[id]||{})){
   const d=Number(k);
   if(!/^\d{5}$/.test(k)||d<start||d>=end||d>today||!Number.isSafeInteger(v?.count)||v.count<1||v.count>48||!Number.isSafeInteger(v.lastAt)||v.lastAt>Date.now()||dayKey(v.lastAt)!==d)continue;
   count+=v.count;visits+=v.count;engaged+=Number(v.engaged===true);active.set(d,(active.get(d)||0)+v.count);
   const m=dayLabel(d).slice(0,7);months.set(m,(months.get(m)||0)+v.count);groups.set(group,(groups.get(group)||0)+v.count);
  }
  if(count)projects.push([name,count]);
 }
 return {projects:rank(projects),days:[...active].sort((a,b)=>a[0]-b[0]),months:[...months].sort((a,b)=>a[0].localeCompare(b[0])),groups:rank([...groups]),engaged,visits};
}
let legacy=null,legacyStatus="",personal=null,personalStatus="개인 기록 자동 집계 중…",personalMode="",busy=false,ticket=0,unsub,observedUID;
function redrawPersonal(){if(step>=10&&step<22)render()}
async function loadPersonal(){
 if(busy)return;busy=true;const seq=++ticket;let timeout;
 if(!personal){personalStatus="개인 기록 자동 집계 중…";redrawPersonal()}
 try{
 const task=(async()=>{
  const [a,b,d]=await Promise.all([import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),import("https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js")]);
  const app=a.getApps().find(x=>x.name==="[DEFAULT]")||a.initializeApp({apiKey:"AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",authDomain:"formwheel.firebaseapp.com",databaseURL:"https://formwheel-default-rtdb.firebaseio.com",projectId:"formwheel",appId:"1:431583088241:web:74e0e34ea1e3e1170c55d0"});
  const auth=b.getAuth(app);await auth.authStateReady();if(seq!==ticket)return;
  const user=auth.currentUser,uid=user?.uid??null;
  if(observedUID!==uid){personal=null;legacy=null;legacyStatus="";personalMode="";observedUID=uid;resetQuiz();redrawPersonal()}
  if(!unsub)unsub=b.onAuthStateChanged(auth,u=>{
   const next=u?.uid??null;if(next===observedUID)return;
   observedUID=next;ticket++;personal=null;legacy=null;legacyStatus="";personalMode="";busy=false;personalStatus="개인 기록 자동 갱신 중…";resetQuiz();void loadPersonal();
  });
  if(!uid){personalStatus="이 브라우저에 연결된 계정·익명 세션 기록이 없어요. 브라우저 기록은 자동으로 집계됩니다.";return}
  const db=d.getDatabase(app);
  const readOwn=async path=>{
   let timer;
   try{return {ok:true,value:(await Promise.race([d.get(d.ref(db,"formwheelV2/"+path+"/"+uid)),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("timeout")),6500)})])).val()}}
   catch{return {ok:false,value:null}}finally{clearTimeout(timer)}
  };
  const [activity,home,visitor]=await Promise.all([readOwn("formRankActivity"),
   live&&!user.isAnonymous?readOwn("hubHomes"):Promise.resolve({ok:true,value:null}),
   live?readOwn("visitorStats/uniqueVisitors"):Promise.resolve({ok:true,value:null})]);
  if(seq!==ticket||auth.currentUser?.uid!==uid)return;
  if(activity.ok)personal=personalData(activity.value);
  if(live){
   // Keep successful sources independently; denied reads are not treated as zero.
   legacy=api.legacyData(home.value,visitor.value,names);
   legacyStatus=home.ok&&visitor.ok?"":"일부 누적 기록을 읽지 못했어요. 연결 시 다시 확인합니다.";
  }
  personalMode=user.isAnonymous?"게스트 익명 세션":"내 계정";
  personalStatus=!activity.ok?"FormRank 날짜별 기록 조회 실패 · 연결 시 다시 확인합니다.":personal.visits?"개인 기록 자동 집계 완료":"해당 연도에 날짜별 집계된 기록이 없어요.";
 })();
 await Promise.race([task,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error("timeout")),10000)})]);
 }catch{if(seq===ticket){ticket++;busy=false;personalStatus="개인 기록 연결을 확인하는 중이에요. 연결이 복구되면 자동 갱신합니다.";if(!personal)personalMode="";redrawPersonal()}}
 finally{clearTimeout(timeout);if(seq===ticket){busy=false;redrawPersonal()}}
}
function mySlide(label,title,body,history){return ()=>{
 heading(label,title);
 if(personal?.visits){body(personal);note(personalMode+" · "+year+"년 FormRank 날짜별 기록 · 미집계 활동 제외")}
 if(!personal?.visits||personalStatus!=="개인 기록 자동 집계 완료")note(personalStatus);
 if(history&&live){
  if(legacy){history(legacy);if(legacyStatus)note(legacyStatus)}
  else if(!busy)note("누적 계정 기록을 확인할 수 없어요.");
  if(history===historySummary||history===historyFavorites){
   const local=localHistory();
   if(local.rows.length){
    story.append(el("h3","이 브라우저의 누적 기록"));
    note(local.source+" · 계정과 별도 표시 · 중복 가능");
    if(history===historySummary)metric("저장된 프로젝트 열기",sum(local.rows.map(r=>[r.name,r.count])));
    else bars(rank(local.rows.map(r=>[r.name,r.count])),"회",5);
   }
   if(history===historySummary&&!busy)note("집계 출처 확인: FormRank "+(personal?.visits??"조회 불가")+"회 · 계정 허브 "+(legacy?.opens.length??"조회 불가")+"개 · 기존 방문 "+(legacy?.visits.length??"조회 불가")+"개 · 브라우저 "+local.rows.length+"개");
  }
 }
 if(!personal?.visits&&!busy){const b=el("button","브라우저 기록 보기");b.type="button";b.onclick=()=>{step=22;render(true)};story.append(b)}
}}
function durationText(ms){const minutes=Math.floor(ms/60000);return minutes>=60?Math.floor(minutes/60)+"시간 "+minutes%60+"분":minutes>0?minutes+"분":Math.floor(ms/1000)+"초"}
function historyLabel(label){story.append(el("h3",label));note("현재 계정·익명 세션의 저장된 누적 기록 · FormRank 도입 전후 포함 가능 · 연간 횟수와 합산하지 않음")}
function historySummary(h){
 if(h.firstSeen||h.visitCount!==null||h.opens.length||h.visits.length){
  historyLabel("누적 활동");
  if(h.firstSeen)note("Formwheel 첫 방문: "+dateFmt(h.firstSeen));
  if(h.visitCount!==null)metric("사이트 방문 세션",h.visitCount);
  if(h.opens.length)metric("허브 프로젝트 열기 합계",sum(h.opens));
  if(h.visits.length)metric("기존 프로젝트 방문 합계",sum(h.visits));
 }
}
function historyFavorites(h){
 if(h.opens.length){historyLabel("누적 허브 열기 TOP");bars(h.opens,"회",5)}
 if(h.visits.length){historyLabel("기존 방문 기록 TOP");bars(h.visits,"회",5)}
}
function historyDuration(h){
 if(h.totalMs!==null||h.duration.length){historyLabel("누적 보이는 화면 체류 시간");
  if(h.totalMs!==null)story.append(el("p","사이트 누적 체류"),el("div",durationText(h.totalMs),"big"));
  for(const [name,ms] of h.duration.slice(0,5))story.append(el("p",name+" · "+durationText(ms)));
  note("저장된 화면 체류 시간이며 실제 게임 플레이 시간은 아닙니다.");
 }
}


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
 const local=localRows(),cloud=live&&legacy&&(legacy.opens.length?legacy.opens:legacy.visits);
 const historical=cloud?.length?cloud:live?local.map(r=>[r.name,r.count]):[];
 if(historical.length){
  const isBrowser=!cloud?.length,isOpen=isBrowser||legacy.opens.length>0,source=isOpen?"허브 열기":"기존 프로젝트 방문";
  const p=personal,groups=new Map();
  for(const [name,n] of historical){const g=Object.values(names).find(x=>x[0]===name)?.[1];if(g)groups.set(g,(groups.get(g)||0)+n)}
  return {source:(isBrowser?"이 브라우저":personalMode)+" · 누적 "+source+" 기록 (연간 수치 아님)"+(p?.visits?" · 날짜별 문항은 "+year+"년 FormRank 기준":""),questions:[
   topQuestion("누적 "+source+"가 가장 많았던 프로젝트는?",historical,allNames,"회"),
   countQuestion("누적 "+source+" 횟수는?",sum(historical),"회"),
   topQuestion("누적 기록에서 가장 자주 탐색한 분야는?",[...groups],allGroups,"회"),
   p?.visits?topQuestion("FormRank 방문 횟수가 가장 많았던 달은?",p.months.map(([m,n])=>[Number(m.slice(5))+"월",n]),Array.from({length:12},(_,i)=>(i+1)+"월"),"회"):countQuestion("누적 기록에 나타난 프로젝트 수는?",historical.length,"개")
  ]};
 }
 if(personal?.visits){
  const p=personal;
  return {source:personalMode+" · "+year+"년 집계 기록",questions:[
   topQuestion("내가 가장 많이 방문한 프로젝트는?",p.projects,allNames,"회"),
   countQuestion("올해 기록된 프로젝트 방문 횟수는?",p.visits,"회"),
   topQuestion("내가 가장 자주 탐색한 분야는?",p.groups,allGroups,"회"),
   topQuestion("방문 횟수가 가장 많았던 달은?",p.months.map(([m,n])=>[Number(m.slice(5))+"월",n]),Array.from({length:12},(_,i)=>(i+1)+"월"),"회")
  ]};
 }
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
 if(!quizSnapshot&&!busy)quizSnapshot=buildQuiz();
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

const slides=[
 ()=>{heading("FORM REWIND",year+";");story.append(el("p","Formwheel의 한 해를 돌아보세요."));note(preview?"공개 전 미리보기 · 집계는 12월 31일까지 계속됩니다.":live?"연말 프리뷰 · 집계는 12월 31일까지 계속됩니다.":"지난 연도 결산 · 현재 공개 데이터에서 해당 연도의 기록을 조회합니다.");},
 ()=>{heading("VISITOR RECORD","우리의 발자취");const rows=api.yearlyRows(analytics,year);
 metric("공개된 날짜의 신규 고유 방문자 합계",rows.length?rows.reduce((s,r)=>s+r[1],0):null);
 note(!loaded?"공개 통계를 불러오는 중…":rows.length?"5명 미만인 날짜는 원본에서 비공개입니다. 연간 전체 방문자 수가 아닌 확인 가능한 최소 합계예요.":"해당 연도 공개 데이터가 없거나 아직 집계되지 않았어요.");
 if(live){metric("현재 사이트 전체 누적 고유 방문자 (연간 수치 아님)",total)}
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
 mySlide("MY REWIND","나의 "+year+"년",p=>{metric("기록된 프로젝트 방문 횟수",p.visits);metric("방문한 프로젝트",p.projects.length)},historySummary),
 mySlide("MY FAVORITES","내가 가장 자주 연 프로젝트",p=>{story.append(el("div",p.projects[0][0],"big"));bars(p.projects,"회",5)},historyFavorites),
 mySlide("MY MONTHS","나의 월별 기록",p=>{bars(p.months,"회",12)}),
 mySlide("MY DAYS","나의 방문 날짜",p=>{metric("기록된 활동 날짜",p.days.length);note("첫 기록: "+dayLabel(p.days[0][0]));note("마지막 기록: "+dayLabel(p.days.at(-1)[0]))}),
 mySlide("MY GENRE","내가 탐색한 분야",p=>{bars(p.groups,"회",6)}),
 mySlide("MY PEAK","가장 많이 방문한 날",p=>{const best=rank(p.days)[0];metric(dayLabel(best[0]),best[1]);note("방문 횟수 기준이며 플레이 시간은 아닙니다.")}),
 mySlide("MY FOCUS","집계된 참여 기록",p=>{metric("60초 이상 활동 확인 프로젝트·일",p.engaged);note("정확한 플레이 시간이나 실력 점수가 아닙니다.")},historyDuration),
 ()=>{heading("THIS BROWSER","이 브라우저의 발자취");const r=localRows();if(!r.length)return note("이 브라우저에 저장된 지원 프로젝트 기록이 없어요.");metric("저장된 누적 프로젝트 열기 횟수",r.reduce((n,v)=>n+v.count,0));metric("기록된 프로젝트",r.length);note(localHistory().source+" · 브라우저 저장 기록은 계정과 동기화됐을 수 있으며 연간 합계는 아닙니다.")},
 ()=>{heading("BROWSER FAVORITES","자주 연 프로젝트");const r=rank(localRows().map(x=>[x.name,x.count]));if(!r.length)return note("브라우저에 저장된 지원 프로젝트 기록이 없어요.");bars(r,"회",6);note("브라우저의 누적 기록 기준입니다.")},
 ()=>{heading("BROWSER RECENT","최근에 만난 프로젝트");const r=localRows().filter(x=>new Date(x.last+kst).getUTCFullYear()===year).sort((a,b)=>b.last-a.last).slice(0,5);if(!r.length)return note("선택 연도에 마지막으로 연 프로젝트 기록이 없어요.");for(const x of r)story.append(el("p",x.name+" · "+dateFmt(x.last)));note("마지막 열기 기록 기준입니다.")},
 ()=>{heading("NEXT ADVENTURE","다음 이야기로.");story.append(el("p",year+"년 Formwheel을 함께해 주셔서 감사합니다."));note("다음 FORM REWIND는 "+(year+1)+"년 12월 22일에 공개됩니다.");note("개인 기록은 공유 링크에 포함되지 않으며, 새로운 통계 저장은 하지 않습니다. 미집계 수치는 만들지 않습니다.")}

];
const motion=window.matchMedia?.("(prefers-reduced-motion: reduce)"),playButton=$("rewind-play"),segments=$("rewind-segments");
let playing=!motion?.matches,elapsed=0,lastTick=performance.now(),shown=-1,touching=false,segmentFills=[];
const slideDuration=()=>[2,4,5,8,9,16,17,19,23,24].includes(step)?14000:9500;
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
 if(changed){shown=step;elapsed=0;lastTick=performance.now();story.dataset.scene=step===0?"intro":step<10?"world":step<15?"quiz":step<22?"personal":step<25?"browser":"final"}
 slides[step]();$("step").textContent=(step+1)+" / "+slides.length;
 const jump=$("rewind-jump");if(jump)jump.value=String(step>=25?25:step>=22?22:step>=15?15:step>=10?10:step>=1?1:0);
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
 if(!playing||document.hidden||touching||(step>0&&step<10&&!loaded)||(step>=10&&step<22&&busy)||quizWaiting)return;
 elapsed+=delta;paintProgress();if(elapsed>=slideDuration())change(1,false);
}
if(playButton)playButton.onclick=togglePlayback;
motion?.addEventListener?.("change",event=>{if(event.matches&&playing){playing=false;syncPlayback()}});
controls.hidden=false;$("actions").hidden=false;const jump=$("rewind-jump");if(jump){jump.hidden=false;jump.onchange=()=>{const i=Number(jump.value);if([0,1,10,15,22,25].includes(i)){step=i;render(true)}}}
$("prev").onclick=()=>change(-1);$("next").onclick=()=>change(1);
document.addEventListener("keydown",e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest("select,button,input,textarea,a"))return;if(e.key==="ArrowLeft"){e.preventDefault();change(-1)}if(e.key==="ArrowRight"){e.preventDefault();change(1)}if(e.code==="Space"){e.preventDefault();togglePlayback()}});
setInterval(tickStory,100);
document.addEventListener("visibilitychange",()=>{lastTick=performance.now()});
let swipe=null;story.addEventListener("touchstart",e=>{touching=true;swipe=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
story.addEventListener("touchend",e=>{touching=false;lastTick=performance.now();if(!swipe)return;const t=e.changedTouches[0],dx=t.clientX-swipe[0],dy=t.clientY-swipe[1];swipe=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)change(dx<0?1:-1)},{passive:true});
story.addEventListener("touchcancel",()=>{swipe=null;touching=false;lastTick=performance.now()});
$("share").onclick=async()=>{const url=new URL("./rewind.html?year="+year,location.href).href;try{if(navigator.share){await navigator.share({title:document.title,url});$("share-status").textContent="공유 메뉴 완료";}else{await navigator.clipboard.writeText(url);$("share-status").textContent="링크 복사 완료";}}catch(e){if(e.name!=="AbortError")$("share-status").textContent="공유할 수 없어요. 주소창의 링크를 복사해 주세요."}};
const endpoint="https://formwheel-default-rtdb.firebaseio.com/formwheelV2/publicVisitorCounts/";
async function read(path){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
 try{const r=await fetch(endpoint+path+".json",{credentials:"omit",cache:"no-store",signal:controller.signal});return r.ok?await r.json():null}catch{return null}finally{clearTimeout(timer)}
}
async function refresh(){
 const seq=++loadSequence;
 const [a,t]=await Promise.all([read("analytics"),live?read("total"):Promise.resolve(null)]);
 if(seq!==loadSequence)return;
 analytics=a?.schema===1?a:null;total=api.count(t?.count??t);loaded=true;if(step>0&&step<10)render();
}
function refreshAll(){
 void refresh();void loadPersonal();
 if(step>=22&&step<25)render();
}
render();refreshAll();
setInterval(()=>{if(!document.hidden)refreshAll()},300000);
window.addEventListener("pageshow",e=>{if(api.schedule().open!==season.open||api.schedule().year!==season.year)location.reload();else if(e.persisted)refreshAll()});
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;const s=api.schedule();if(s.open!==season.open||s.year!==season.year)location.reload();else refreshAll()});
window.addEventListener("online",refreshAll);
window.addEventListener("storage",e=>{if((e.key===null||e.key==="fw:hub:guest:v1"||e.key==="fw:hub:home:v1")&&step>=22&&step<25)render()});
setInterval(()=>{const s=api.schedule();if(s.open!==season.open||s.year!==season.year)location.reload()},30000);
}
})();
