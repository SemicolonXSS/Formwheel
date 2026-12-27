'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('index.html'),presence=read('assets/live-presence.js');
const between=(s,a,b)=>{const i=s.indexOf(a);assert(i>=0,a);const j=s.indexOf(b,i);assert(j>i,b);return s.slice(i,j)};
test('disconnected public count is retained with an explicit last-count label',()=>{
 const c={label:{},connection:false,publicLive:0,detailLive:null,publicLiveAt:0,liveStatus:'대기'};
 vm.runInNewContext(between(presence,'function renderLive(){','let lastPublishedLive')+'renderLive()',c);
 assert.equal(c.label.textContent,'마지막 집계 0명');
 c.publicLive=null;vm.runInNewContext(between(presence,'function renderLive(){','let lastPublishedLive')+'renderLive()',c);
 assert.equal(c.label.textContent,'연결 대기 중');
 c.connection=true;c.publicLive=17;vm.runInNewContext(between(presence,'function renderLive(){','let lastPublishedLive')+'renderLive()',c);
 assert.equal(c.label.textContent,'17명');
});
test('settings tabs have one tab stop, linked panels, and a labelled tablist in the original HTML',()=>{
 const tabs=[...html.matchAll(/<button[^>]*role="tab"[^>]*data-fw21="([^"]+)"[^>]*>/g)];
 assert.equal(tabs.length,5);
 for(const [tag,key] of tabs){
  assert.match(tag,new RegExp('id="fw21-tab-'+key+'"'));
  assert.match(tag,new RegExp('aria-controls="fw21-view-'+key+'"'));
  assert.match(tag,new RegExp('tabindex="'+(key==='general'?'0':'-1')+'"'));
  assert.match(html,new RegExp('<section[^>]*id="fw21-view-'+key+'"[^>]*aria-labelledby="fw21-tab-'+key+'"'));
 }
 assert.match(html,/<div class="fw21-tabs" role="tablist" aria-label="[^"]+"/);
});
test('inspector reset purges sensitive DOM, names, and invalidates pending profile lookups',()=>{
 const nodes=new Map(['presence-inspector','presence-code-form','presence-code','presence-message','presence-list','registered-email-list','visitor-list'].map(id=>[id,{hidden:false,value:'old',textContent:'old',children:['old'],replaceChildren(){this.children=[]}}]));
 const c={document:{getElementById:id=>nodes.get(id)},adminUnlocked:true,profileCache:new Map([['uid','name']]),profileLoad:7,registeredView:{visible:true,page:2,load:5,checkedAt:123}};
 vm.runInNewContext(between(presence,'function lockInspector(){','setInterval(()=>{if(adminUnlocked)')+'lockInspector()',c);
 assert.equal(c.adminUnlocked,false);assert.equal(c.profileCache.size,0);assert.equal(c.profileLoad,8);
 assert.deepEqual(c.registeredView,{visible:false,page:0,load:6,checkedAt:0});
 assert.equal(nodes.get('presence-inspector').hidden,true);assert.equal(nodes.get('presence-code-form').hidden,false);assert.equal(nodes.get('presence-code').value,'');
 for(const id of ['presence-list','registered-email-list','visitor-list']){assert.equal(nodes.get(id).hidden,true);assert.equal(nodes.get(id).children.length,0)}
 assert.match(presence,/const ticket=\+\+authGeneration;canPublish=false;presenceRetries=0;\s*if\(!keepPublicInspector\)lockInspector\(\)/);
});
test('queued callbacks after permission changes cannot repopulate detail records',()=>{
 for(const [name,end] of [['watchVisitors','function getEntryChannel'],['watchSessions','onValue(ref(db,".info/connected")']]){
  let handlers;const c={authGeneration:1,canPublish:true,db:{},visitorBase:'visitors',base:'sessions',ref:(_,p)=>p,onValue:(_,success,error)=>{handlers={success,error};return()=>{}},latestVisitors:{},latestSessions:{}};
  vm.runInNewContext(between(presence,'const '+name+'=',end)+'\n'+name+'()',c);
  c.authGeneration=2;c.canPublish=false;
  assert.doesNotThrow(()=>handlers.success({val(){throw Error('stale callback must not read snapshot')}}));
  assert.doesNotThrow(()=>handlers.error({get code(){throw Error('stale error must not be read')}}));
  assert.deepEqual(c.latestVisitors,{});assert.deepEqual(c.latestSessions,{});
 }
});
test('settings tab activation updates keyboard stop, panel visibility and arrow focus',()=>{
 const keys=['general','appearance','convenience','data','advanced'];
 const mk=key=>({id:'fw21-view-'+key,dataset:{fw21:key},attrs:{},handlers:{},hidden:key!=='general',setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){this.handlers[k]=fn},click(){this.handlers.click?.()},focus(){this.focused=true}});
 const tabs=keys.map(mk),panels=keys.map(mk);
 const document={querySelectorAll:sel=>sel==='.fw21-view'?panels:tabs,getElementById:()=>mk('other')};
 const clickCode=between(html,'const settingsTabs=','const KEY=\'fw.settings.v2\'');
 const keyCode=html.match(/<script id="fw48-interaction">([\s\S]*?)<\/script>/)[1];
 vm.runInNewContext(clickCode+';'+keyCode,{document});
 tabs[0].click();tabs[0].handlers.keydown({key:'ArrowRight',preventDefault(){}});
 assert.deepEqual(tabs.map(t=>t.tabIndex),[-1,0,-1,-1,-1]);
 assert.equal(tabs[1].attrs['aria-selected'],'true');assert.equal(tabs[1].focused,true);
 assert.deepEqual(panels.map(p=>p.hidden),[true,false,true,true,true]);
 tabs[1].handlers.keydown({key:'End',preventDefault(){}});
 assert.deepEqual(tabs.map(t=>t.tabIndex),[-1,-1,-1,-1,0]);assert.equal(panels[4].hidden,false);
 tabs[4].handlers.keydown({key:'ArrowRight',preventDefault(){}});
 assert.equal(tabs[0].tabIndex,0);assert.equal(panels[0].hidden,false);
});
test('a pending profile lookup cannot restore a name after the inspector was closed and reopened',async()=>{
 let resolve;const c={canPublish:true,adminUnlocked:true,profileLoad:1,profileCache:new Map(),renderAdmin(){},fakeGet:()=>new Promise(r=>resolve=r)};
 const source=between(presence,'async function loadName(uid){','/* Dashboard filters').replace(/await import\([^\n]+/,'await fakeGet(uid);');
 vm.runInNewContext(source+'globalThis.lookup=loadName;',c);
 const pending=c.lookup('old');c.profileLoad++;c.profileCache.clear();
 resolve({val:()=>({nickname:'old profile'})});await pending;
 assert.equal(c.profileCache.size,0);
});
test('public count fallback ignores invalid responses and does not overwrite a count resolved during a slow request',async()=>{
 const source=html.match(/<script id="fw-public-count-fallback">([\s\S]*?)<\/script>/)[1];
 for(const scenario of ['slow','denied','invalid']){
  const total={textContent:'—'},live={textContent:'—'},pending=[],calls=[];
  let release;
  const c={document:{getElementById:id=>id.includes('total')?total:live},AbortController,setTimeout:(fn,ms)=>{if(ms===8000)pending.push(fn);return 1},clearTimeout(){},fetch:(url,options)=>{calls.push(options);return scenario==='slow'?new Promise(r=>{if(url.includes('/total.'))release=r;else r({ok:true,json:async()=>({count:4})})}):Promise.resolve({ok:scenario!=='denied',json:async()=>({count:-1})})}};
  vm.runInNewContext(source,c);pending[0]();
  if(scenario==='slow'){total.textContent='10명';release({ok:true,json:async()=>({count:9})});}
  await new Promise(r=>setImmediate(r));
  assert.equal(total.textContent,scenario==='slow'?'10명':'조회 불가');
  assert.equal(live.textContent,scenario==='slow'?'마지막 공개 집계 4명':'조회 불가');
  assert(calls.every(x=>x.credentials==='omit'));
 }
});
test('blocked local storage allows settings startup without reporting a successful write',()=>{
 const classes={toggle(){}};const ctx={document:{body:{classList:classes},documentElement:{style:{setProperty(){}}},readyState:'complete'},window:{addEventListener(){}},localStorage:{getItem(){throw Error('storage unavailable')},setItem(){throw Error('storage unavailable')}}};
 vm.runInNewContext(read('shared/settings-state.js'),ctx);
 assert.equal(ctx.window.FormwheelSettings.read().font,'normal');
 assert.equal(ctx.window.FormwheelSettings.write({font:'large'}).ok,false);
});
test('public count timeout aborts a slow request and settles with unavailable status',async()=>{
 const source=html.match(/<script id="fw-public-count-fallback">([\s\S]*?)<\/script>/)[1];
 const timers=[],nodes={total:{textContent:'—'},live:{textContent:'—'}};
 const ctx={document:{getElementById:id=>id.includes('total')?nodes.total:nodes.live},AbortController,setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length},clearTimeout(){},fetch:(_,options)=>new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}))};
 vm.runInNewContext(source,ctx);timers.find(t=>t.ms===8000).fn();timers.filter(t=>t.ms===5000).forEach(t=>t.fn());await new Promise(r=>setImmediate(r));
 assert.equal(nodes.total.textContent,'조회 불가');assert.equal(nodes.live.textContent,'조회 불가');
});

test('guest inspector stays open through anonymous auth but locks on privileged or account changes',()=>{
 const logic=between(presence,'const keepPublicInspector=','if(visitorRetryTimer)');
 const run=(previousAuthWasGuest,user,canPublish)=>{let locks=0;const c={previousAuthWasGuest,user,canPublish,authGeneration:0,presenceRetries:0,lockInspector(){locks++}};vm.runInNewContext(logic,c);return locks};
 assert.equal(run(true,null,false),0);assert.equal(run(true,{isAnonymous:true},false),0);
 assert.equal(run(true,{isAnonymous:false},false),1);assert.equal(run(false,{isAnonymous:true},true),1);assert.equal(run(false,null,false),1);
});
test('guest inspector displays public count without reading individual sessions or inventing zero',()=>{
 const list={children:[],replaceChildren(){this.children=[]},appendChild(x){this.children.push(x)}};
 let renders=0;const c={document:{getElementById:()=>list,createElement:()=>({style:{}})},adminUnlocked:true,presenceRoot:{},canPublish:false,connection:true,publicLiveAt:Date.now(),publicLive:12,liveStatus:'집계 대기 중',renderVisitorAdmin(){renders++}};
 vm.runInNewContext(between(presence,'function renderPublicPresence(){','async function loadName(uid){')+'renderAdmin()',c);
 assert.equal(list.children[0].textContent,'현재 접속 12명');assert.equal(renders,1);
 c.publicLive=null;vm.runInNewContext('renderAdmin()',c);assert.equal(list.children[0].textContent,'현재 접속 집계 대기 중');
 c.publicLive=0;c.connection=false;vm.runInNewContext('renderAdmin()',c);assert.equal(list.children[0].textContent,'마지막 공개 집계 0명');
});
