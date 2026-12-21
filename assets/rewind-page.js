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
 ()=>{heading("NEXT ADVENTURE","다음 이야기로.");story.append(el("p",year+"년 Formwheel을 함께해 주셔서 감사합니다."));note("다음 FORM REWIND는 "+(year+1)+"년 12월 22일에 공개됩니다.");note("현재 연간 집계가 없는 인기 게임, 국가별 연간 통계, 개인 기록 등은 임의로 생성하지 않습니다.");}
];
function render(focus=false){slides[step]();$("step").textContent=(step+1)+" / "+slides.length;$("prev").disabled=step===0;$("next").disabled=step===slides.length-1;if(focus)story.focus()}
function change(delta){const next=Math.min(slides.length-1,Math.max(0,step+delta));if(next!==step){step=next;render(true)}}
controls.hidden=false;$("actions").hidden=false;$("prev").onclick=()=>change(-1);$("next").onclick=()=>change(1);
document.addEventListener("keydown",e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest("select,button,input,textarea,a"))return;if(e.key==="ArrowLeft"){e.preventDefault();change(-1)}if(e.key==="ArrowRight"){e.preventDefault();change(1)}});
let swipe=null;story.addEventListener("touchstart",e=>{swipe=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
story.addEventListener("touchend",e=>{if(!swipe)return;const t=e.changedTouches[0],dx=t.clientX-swipe[0],dy=t.clientY-swipe[1];swipe=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)change(dx<0?1:-1)},{passive:true});
story.addEventListener("touchcancel",()=>{swipe=null});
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
 analytics=a?.schema===1?a:null;total=api.count(t?.count??t);loaded=true;if(step===1||step===2)render();
}
render();void refresh();
if(live){setInterval(()=>{if(!document.hidden&&(preview||api.schedule().open))void refresh()},300000)}
window.addEventListener("pageshow",()=>{if(api.schedule().open!==season.open||api.schedule().year!==season.year)location.reload()});
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;const s=api.schedule();if(s.open!==season.open||s.year!==season.year)location.reload();else if(live)void refresh()});
setInterval(()=>{const s=api.schedule();if(s.open!==season.open||s.year!==season.year)location.reload()},30000);
}
})();
