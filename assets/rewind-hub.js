/* Reveal the seasonal banner without creating a project/ranking entry. */
(()=>{
 const banner=document.getElementById("fw-rewind-banner");
 if(!banner||!window.FormRewind)return;
 const link=banner.querySelector("a"), title=banner.querySelector("strong"), archive=document.getElementById("fw-rewind-archive");
 function refresh(){
  const state=FormRewind.schedule();
  banner.hidden=!state.open;
  banner.style.display=state.open?"block":"none";
  if(archive){archive.hidden=state.year<=FormRewind.firstYear;archive.style.display=archive.hidden?"none":"";}
  if(state.open){
   title.textContent="FORM REWIND "+state.year;
   link.href="./rewind.html?year="+state.year;
  }
 }
 refresh();
 setInterval(refresh,30000);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
 window.addEventListener("pageshow",refresh);
})();
