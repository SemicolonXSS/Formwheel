import {markShareUrl,shareStageLink} from "./stage-challenge.mjs?v=2";
// Formwheel local share image: only the game's actual completion hook supplies values.
const BASE='https://semicolonxss.github.io/Formwheel/';
const trim=(s,n=64)=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n);
export function resultCardData(raw={}){
 const game=trim(raw.game,48),detail=trim(raw.detail,80),stats=(Array.isArray(raw.stats)?raw.stats:[]).filter(x=>Array.isArray(x)&&x.length===2).slice(0,4).map(x=>[trim(x[0],28),trim(x[1],45)]);
 if(!game||!stats.length)return null;
 let url=BASE;try{const u=new URL(raw.url||BASE,BASE);if(u.origin==='https://semicolonxss.github.io'&&u.pathname.startsWith('/Formwheel/'))url=u.href}catch{}
 return {game,detail,stats,url,practice:raw.practice===true};
}
export function drawResultCard(canvas,raw){
 const d=resultCardData(raw);if(!d)throw Error('결과를 확인할 수 없습니다.');
 canvas.width=1080;canvas.height=680;const c=canvas.getContext('2d');if(!c)throw Error('이미지 생성 불가');
 const g=c.createLinearGradient(0,0,1080,680);g.addColorStop(0,'#10354d');g.addColorStop(1,'#164b3c');c.fillStyle=g;c.fillRect(0,0,1080,680);
 c.fillStyle='#9ce9d4';c.font='700 30px system-ui,sans-serif';c.fillText('FORMWHEEL · PLAY RECORD',48,65);
 function fit(text,x,y,width,size,color='#fff'){c.fillStyle=color;let f=size;while(f>18){c.font='800 '+f+'px system-ui,sans-serif';if(c.measureText(text).width<=width)break;f-=2}c.fillText(text,x,y,width)}
 fit(d.game,48,155,970,74);fit(d.detail,48,216,970,46,'#d8f5e9');
 c.fillStyle=d.practice?'#fde49b':'#a8f4c9';c.font='700 30px system-ui,sans-serif';c.fillText(d.practice?'연습 · 비공식 결과':'실제 플레이 결과 · 개인 기록',48,278);
 d.stats.forEach(([label,value],i)=>{const x=48+i%2*500,y=316+Math.floor(i/2)*130;c.fillStyle='#ffffff18';c.fillRect(x,y,474,112);fit(label,x+20,y+39,432,25,'#b7d9d1');fit(value,x+20,y+88,432,44)});
 fit(d.url.replace(/^https:\/\//,''),48,627,984,27,'#d1f5e7');return d;
}
function png(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG 생성 실패')),'image/png'))}
export function clearResultCard(container){container?.querySelector('[data-fw-result-card]')?.remove()}
export function mountResultCard(container,raw){
 if(!container)return null;clearResultCard(container);const data=resultCardData(raw);if(!data)return null;
 const wrap=document.createElement('div');wrap.dataset.fwResultCard='1';wrap.style.cssText='display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:8px;align-items:center';
 const button=document.createElement('button');button.type='button';button.textContent='🖼️ 기록 이미지 저장/공유';button.style.cssText='min-height:44px;white-space:normal';
 const status=document.createElement('p');status.setAttribute('role','status');status.style.cssText='width:100%;margin:4px 0;text-align:center;overflow-wrap:anywhere';
 button.onclick=async()=>{button.disabled=true;try{const canvas=document.createElement('canvas');drawResultCard(canvas,data);const blob=await png(canvas);const file=new File([blob],'formwheel-record.png',{type:'image/png'});
  if(navigator.canShare?.({files:[file]})&&navigator.share){try{await navigator.share({files:[file],title:data.game+' · 플레이 기록',text:'나의 Formwheel 플레이 기록 · '+(markShareUrl(data.url)||BASE)});status.textContent='공유 메뉴를 열었어요.';return}catch(e){if(e?.name==='AbortError'){status.textContent='공유 취소';return}}}
  const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download='formwheel-record.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='PNG 이미지 저장을 요청했어요.';
 }catch(e){status.textContent='기록 이미지 생성 실패: '+trim(e?.message||'다시 시도',100)}finally{button.disabled=false}};
 const linkButton=document.createElement("button");linkButton.type="button";linkButton.textContent="🔗 친구에게 도전 링크 보내기";linkButton.style.cssText="min-height:44px;white-space:normal";linkButton.onclick=()=>shareStageLink(data.url,t=>status.textContent=t);
 wrap.append(button,linkButton,status);container.append(wrap);return wrap;
}
