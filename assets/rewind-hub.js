/* Reveal the seasonal banner without creating a project/ranking entry. */
(()=>{
 const banner=document.getElementById("fw-rewind-banner");
 if(!banner||!window.FormRewind)return;
 const link=banner.querySelector("a"), title=banner.querySelector("strong"), countdown=banner.querySelector("p"), archive=document.getElementById("fw-rewind-archive");
 function refresh(){
  const state=FormRewind.schedule();
  banner.hidden=false;
  banner.style.display="block";
  if(archive){archive.hidden=state.year<=FormRewind.firstYear;archive.style.display=archive.hidden?"none":"";if(!archive.hidden)archive.href="./rewind.html?year="+(state.year-1);}
  title.textContent="FORM REWIND "+state.year;
  link.href="./rewind.html?year="+state.year;
  if(state.open){
   countdown.textContent="올해의 Formwheel, 함께 돌아보기";
   link.textContent="연말 결산 보기 ›";
  }else{
   const left=FormRewind.countdown(state.start);
   const pad=n=>String(n).padStart(2,"0");
   countdown.textContent="공개까지 "+left.days+"일 "+pad(left.hours)+":"+pad(left.minutes)+":"+pad(left.seconds)+" (KST)";
   link.textContent="카운트다운 보기 ›";
  }
 }
 refresh();
 setInterval(()=>{if(!document.hidden)refresh()},1000);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
 window.addEventListener("pageshow",refresh);
})();
