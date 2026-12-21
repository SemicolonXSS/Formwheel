/* FORM PLAYBACK: bounded, in-memory game-state snapshots. No video or network. */
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.FormPlayback=api;
})(globalThis,function(){
 "use strict";
 const clone=value=>JSON.parse(JSON.stringify(value));
 function recorder({interval=100,limit=1800}={}){
  if(!Number.isInteger(limit)||limit<2||!Number.isFinite(interval)||interval<0)throw new RangeError("Invalid playback bounds");
  let frames=[],meta=null,truncated=false;
  return {
   start(info){meta=clone(info);frames=[];truncated=false},
   add(time,state,force=false){
    if(meta===null||!Number.isFinite(time)||time<0)return;
    const last=frames.at(-1);
    if(last&&(time<last.time||(!force&&time-last.time<interval)))return;
    const frame={time,state:clone(state)};
    if(last&&time===last.time)frames[frames.length-1]=frame;
    else frames.push(frame);
    if(frames.length>limit){frames.shift();truncated=true}
   },
   snapshot(result){return frames.length?clone({meta,frames,truncated,result}):null}
  };
 }
 function atTime(frames,time){
  let lo=0,hi=frames.length-1;
  while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(frames[mid].time<=time)lo=mid;else hi=mid-1}
  return frames[lo];
 }
 function panel(anchor,{width=800,height=560,draw,describe=()=>""}){
  const el=(tag,label)=>{const node=document.createElement(tag);if(label)node.textContent=label;return node};
  const root=el("details");root.style.cssText="margin:12px 0;padding:12px;border:1px solid currentColor;border-radius:12px";root.hidden=true;
  const title=el("summary","FORM PLAYBACK · 최근 플레이 복기");title.style.cursor="pointer";root.append(title);
  const caption=el("p"),canvas=el("canvas");canvas.width=width;canvas.height=height;canvas.style.cssText="display:block;width:100%;height:auto;max-height:420px;object-fit:contain;background:#20313b";canvas.setAttribute("role","img");canvas.setAttribute("aria-label","기록된 게임 상태");
  const slider=el("input");slider.type="range";slider.step="1";slider.style.width="100%";slider.setAttribute("aria-label","복기 시간");
  const info=el("p"),play=el("button","재생"),clear=el("button","복기 삭제");play.type=clear.type="button";
  root.append(caption,canvas,slider,info,play,clear);anchor.after(root);
  let data=null,raf=0,start=0,offset=0;
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;play.textContent="재생"}
  function render(){
   if(!data)return;
   const time=Number(slider.value),frame=atTime(data.frames,time);
   draw(canvas.getContext("2d"),frame.state,data.meta,data.frames.filter(f=>f.time<=frame.time));
   info.textContent=(time/1000).toFixed(1)+"초 · "+describe(frame.state,data.meta);
  }
  function tick(now){if(!data||!root.open||document.hidden){stop();return}
   slider.value=String(Math.min(+slider.max,offset+now-start));render();
   if(+slider.value>=+slider.max)stop();else raf=requestAnimationFrame(tick);
  }
  play.onclick=()=>{if(!data)return;if(raf){stop();return}
   if(+slider.value>=+slider.max)slider.value=slider.min;
   offset=+slider.value;start=performance.now();play.textContent="일시 정지";raf=requestAnimationFrame(tick);
  };
  slider.oninput=()=>{stop();render()};root.addEventListener("toggle",()=>{if(!root.open)stop();else render()});
  function discard(){stop();data=null;root.open=false;root.hidden=true}
  clear.onclick=discard;
  return {show(replay){if(!replay)return;stop();data=replay;slider.min=String(Math.floor(data.frames[0].time));slider.max=String(Math.ceil(data.frames.at(-1).time));slider.value=slider.max;play.disabled=slider.min===slider.max;caption.textContent=data.result+(data.truncated?" · 긴 기록의 최근 구간만 표시":"")+" · 이 페이지에서만 보관";root.hidden=false;if(root.open)render()},discard};
 }
 return {recorder,atTime,panel};
});
