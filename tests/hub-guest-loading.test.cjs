const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function boot(source,{blocked=false,rankResponse={ok:false},cached=null}={}){
 class El{
  constructor(){this.value='';this.children=[];this.dataset={};this.textContent='';this.innerHTML='';this.options=[];this.classList={contains:()=>false,toggle(){}};this.events={};}
  append(...items){this.children.push(...items);this.options.push(...items);if(this.tag==="select"&&this.options.length===items.length)this.value=items[0].value;}
  prepend(item){this.children.unshift(item);this.options.unshift(item);}
  after(){} closest(){return this} setAttribute(){} addEventListener(k,fn){this.events[k]=fn}
  querySelectorAll(){return []} querySelector(q){return this[q]??=new El()} replaceChildren(){this.children=[]} contains(){return false}
 }
 const elements=new Map(),get=id=>{if(!elements.has(id)){const el=new El();if(/Filter$/.test(id))el.value='all';elements.set(id,el)}return elements.get(id)};
 const document={getElementById:get,createElement:tag=>Object.assign(new El(),{tag}),querySelectorAll:()=>[],addEventListener(){},body:new El(),hidden:false,activeElement:null};
 const storage={getItem:key=>key==='formwheel-hub-view-v2'&&cached?JSON.stringify(cached):null,setItem(){}};
 const ctx={document,URL,AbortController,Event,console,fetch:async()=>rankResponse,setTimeout:()=>0,clearTimeout(){},setInterval(){},localStorage:storage};
 ctx.window=ctx;ctx.addEventListener=()=>{};ctx.dispatchEvent=()=>{};ctx.matchMedia=()=>({matches:false,addEventListener(){}});
 if(blocked)Object.defineProperty(ctx,'localStorage',{get(){throw Error('storage unavailable')}});
 const context=vm.createContext(ctx);vm.runInContext(source,context);
 return {get,ctx,context};
}
const path=require('node:path');
const after=fs.readFileSync(path.join(__dirname,'../assets/app.js'),'utf8');
for(const blocked of [false,true]){
 const {get,ctx,context}=boot(after,{blocked});
 const count=ctx.FormwheelHubProjects.filter(p=>!p.mergedInto&&!p.hubHidden&&!p.retired).length+1;
 assert(!ctx.FormwheelHubProjects.some(p=>p.name==='FORM GROUP'));
 assert.match(get('cards').innerHTML,/data-discovery-name="FORM GROUP" data-hub-common/);
 assert.equal(Number(get('count').textContent),count);
 assert.equal((get('cards').innerHTML.match(/<article/g)||[]).length,count);
 const picks=get('fw-daily-pick').querySelector('[data-daily-list]').children;
 assert.equal(picks.length,4);
 assert.equal(vm.runInContext('pickWeights.join(",")',context),'3,2,2,1');
 // Inject a rank-only error: catalogue must still work.
 vm.runInContext('formRankBuildView=()=>{throw Error("rank unavailable")};render()',context);
 assert.equal(Number(get('count').textContent),count);
 console.log('PASS',blocked?'storage blocked':'empty storage',count,'cards',picks.length,'picks');
}
async function publicCounts(){
 const source=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').match(/<script id="fw-public-count-fallback">([\s\S]*?)<\/script>/)[1];
 for(const scenario of ['denied','valid','invalid','existing']){
  const total={textContent:scenario==='existing'?'9명':'—'},live={textContent:'—'},peak={textContent:scenario==='existing'?'12명':'—'},note={textContent:'모든 게임 포함 · Firebase 연결 중'},pending=[],calls=[];
  const elements={'fw-total-visitor-count':total,'fw-live-count':live,'fw-live-peak':peak,'fw-live-note':note};
  const ctx={document:{getElementById:id=>elements[id]},AbortController,setTimeout:(fn,ms)=>{if(ms===8000)pending.push(fn);return 0},clearTimeout(){},fetch:async(url,options)=>{calls.push({url,options});return {ok:scenario!=='denied',json:async()=>({count:scenario==='invalid'?-1:1234})}}};
  vm.runInNewContext(source,ctx);await pending[0]();
  assert.equal(total.textContent,scenario==='existing'?'9명':scenario==='valid'?'1,234명':'조회 불가');
  assert.equal(live.textContent,['valid','existing'].includes(scenario)?'마지막 공개 집계 1,234명':'조회 불가');
  assert.equal(peak.textContent,scenario==='existing'?'12명':scenario==='valid'?'1,234명':'조회 불가');
  assert.match(note.textContent,/실시간 연결 지연/);
  assert(calls.every(c=>c.options.credentials==='omit'&&/(publicVisitorCounts\/(total|live)|visitorStats\/livePeak)\.json$/.test(c.url)));
  if(scenario!=='existing')assert.deepEqual(calls.map(c=>c.url.split('.com/')[1]).sort(),['formwheelV2/publicVisitorCounts/live.json','formwheelV2/publicVisitorCounts/total.json','formwheelV2/visitorStats/livePeak.json']);
  if(scenario==='existing')assert.deepEqual(calls.map(c=>c.url.split('.com/')[1]),['formwheelV2/publicVisitorCounts/live.json']);
  console.log('PASS public counts',scenario);
 }
}
publicCounts().catch(e=>{console.error(e);process.exitCode=1});
