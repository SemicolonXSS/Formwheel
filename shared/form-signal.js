/* FORM SIGNAL #091: visual preferences only; never touches timing or scoring. */
(function(){
"use strict";
const KEY="fw-form-signal-mode", modes=["color","shape","combined"];
let mode="color";try{const v=localStorage.getItem(KEY);if(modes.includes(v))mode=v}catch{}
const glyphs={normal:"●",tap:"●",flip:"↔",speed:"⚡",hold:"Ⅱ",heart:"♥",flick:"↑",slide:"↗"};
function mark(ctx,x,y,kind,size=18){
 if(mode==="color")return;
 const r=Math.max(5,size*.5);
 ctx.save();ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.fillStyle="#101827";ctx.strokeStyle="#fff";ctx.lineWidth=1.5;
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.fillStyle="#fff";ctx.font="bold "+Math.max(8,size*.65)+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(glyphs[kind]||"●",x,y);ctx.restore();
}
function outline(ctx,x,y,r,kind){
 if(mode==="color")return;
 ctx.save();ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();
 if(kind==="speed"){ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();}
 else if(kind==="flip"){ctx.rect(x-r*.8,y-r*.8,r*1.6,r*1.6);}
 else{ctx.arc(x,y,r,0,Math.PI*2)}
 ctx.stroke();ctx.restore();
}
function apply(){document.documentElement.dataset.fwSignal=mode;window.dispatchEvent(new Event("fw-signal-change"));}
function mount(){
 const field=document.querySelector("canvas#field,canvas#stage,#stage");if(!field)return;
 const style=document.createElement("style");
 style.textContent='[data-fw-signal="shape"] canvas#field,[data-fw-signal="shape"] canvas#stage,[data-fw-signal="shape"] #stage.stage{filter:grayscale(1)}.fw-signal-setting{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0;font:inherit;color:inherit}.fw-signal-setting select{font:inherit;min-height:44px;max-width:100%;padding:7px;border-radius:8px}.fw-signal-setting small{flex-basis:100%;font-size:12px}#stage.stage[data-signal-icon]::after{content:attr(data-signal-icon);position:absolute;top:10px;right:12px;font:bold 36px system-ui;color:#fff;background:#111827;border:2px solid white;border-radius:12px;padding:3px 12px;pointer-events:none}#stage.stage{position:relative}[data-fw-signal="color"] #stage.stage::after{display:none}';
 document.head.append(style);
 const wrap=document.createElement("div");wrap.className="fw-signal-setting";
 const label=document.createElement("label");label.htmlFor="fw-signal-mode";label.textContent="FORM SIGNAL · 신호 표시";
 const select=document.createElement("select");select.id="fw-signal-mode";
 for(const [v,t] of [["color","기존 색상"],["shape","도형 · 흑백"],["combined","색상 + 도형"]]){const o=document.createElement("option");o.value=v;o.textContent=t;select.append(o);}
 select.value=mode;const hint=document.createElement("small");hint.textContent="● 일반 · ↔ 전환 · ⚡ 속도 · Ⅱ 홀드 · ↑ 플릭 · ↗ 슬라이드";
 if(field.tagName!=="CANVAS"){hint.textContent="○ 대기 · ▶ 시작 신호 · □ 종료";const sync=()=>{field.dataset.signalIcon=field.classList.contains("go")?"▶":field.classList.contains("done")?"□":"○"};new MutationObserver(sync).observe(field,{attributes:true,attributeFilter:["class"]});sync();}
 wrap.append(label,select,hint);(field.tagName==='CANVAS'&&field.parentElement.classList.contains('stage')?field.parentElement:field).before(wrap);
 select.onchange=()=>{mode=modes.includes(select.value)?select.value:"color";try{localStorage.setItem(KEY,mode)}catch{}apply();};
 apply();
}
window.FormSignal={mark,outline,get mode(){return mode}};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();