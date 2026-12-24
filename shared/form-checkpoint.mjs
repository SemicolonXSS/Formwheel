// Checkpoints: per-project adapter supplies capture() and restore(data).
export const MAX=5;
export function createStore(storage,id){
 const key='formwheel.checkpoint.v1.'+id;
 const read=()=>{const raw=storage.getItem(key);if(raw===null)return {v:1,slots:[],auto:null};
  try{const d=JSON.parse(raw);if(d?.v>1)throw new RangeError('newer');
   if(d?.v!==1||!Array.isArray(d.slots))throw new Error('corrupt');
   return {v:1,slots:d.slots.filter(s=>s&&typeof s.name==='string'&&s.data).slice(0,MAX),auto:d.auto?.data?d.auto:null};
  }catch(e){if(e instanceof RangeError)throw e;storage.setItem(key+'.corrupt',raw);return {v:1,slots:[],auto:null}}};
 const edit=fn=>{const d=read();fn(d);storage.setItem(key,JSON.stringify(d))};// re-read: other tabs
 const entry=(name,data)=>({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:String(name).slice(0,30),at:Date.now(),data});
 const find=(d,i)=>{const n=d.slots.findIndex(s=>s.id===i);if(n<0)throw new Error('이미 삭제됐거나 바뀐 체크포인트예요.');return n};
 return {read,
  add:(n,data)=>edit(d=>{if(d.slots.length>=MAX)throw new Error('최대 5개예요. 덮어쓰거나 삭제해 주세요.');d.slots.push(entry(n,data))}),
  overwrite:(i,data)=>edit(d=>{const n=find(d,i);d.slots[n]={...d.slots[n],at:Date.now(),data}}),
  rename:(i,name)=>edit(d=>{d.slots[find(d,i)].name=String(name).slice(0,30)}),
  remove:i=>edit(d=>{d.slots.splice(find(d,i),1)}),
  setAuto:data=>edit(d=>{d.auto=entry('실패 직전',data)})};
}
export function mountPanel(store,{capture,restore,anchors}){
 const box=document.createElement('dialog'),el=(t,x,f)=>{const n=document.createElement(t);n.textContent=x;if(f)n.onclick=f;return n};
 box.style.cssText='width:min(92vw,420px);max-height:80vh;overflow:auto;border-radius:16px';document.body.append(box);
 const render=(msg='')=>{const run=f=>()=>{try{f();render()}catch(e){render(e.message)}};
  box.replaceChildren(el('h3','체크포인트 (복원하면 연습 기록)'),el('p',msg));
  try{const d=store.read();
   box.append(el('button','현재 상태 저장',run(()=>store.add('체크포인트 '+(d.slots.length+1),capture()))));
   for(const s of [...d.slots,...(d.auto?[d.auto]:[])]){const row=el('p',s.name+' '),auto=s===d.auto;
    row.append(el('button','복원',()=>{try{restore(s.data);box.close()}catch(e){render(e.message)}}));
    if(!auto)row.append(el('button','덮어쓰기',run(()=>{if(confirm('덮어쓸까요?'))store.overwrite(s.id,capture())})),
     el('button','이름',run(()=>{const n=prompt('새 이름',s.name);if(n?.trim())store.rename(s.id,n.trim())})),
     el('button','삭제',run(()=>{if(confirm('삭제할까요?'))store.remove(s.id)})));
    box.append(row)}
  }catch(e){box.append(el('p','저장 데이터를 열 수 없어요: '+e.message))}
  box.append(el('button','닫기',()=>box.close()));};
 for(const a of anchors){const b=el('button','💾',()=>{render();box.showModal()});b.type='button';b.setAttribute('aria-label','체크포인트');a.after(b)}
 return box;
}
