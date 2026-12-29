'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('index.html'),css=read('assets/hub-play-first.css'),script=read('assets/hub-play-first.js');
test('visitor count IDs and live connection/status messages remain and are not hidden by legacy CSS',()=>{
 for(const id of ['fw-live-presence','fw-live-count','fw-live-peak','fw-total-visitor-count','fw-live-note','fw-total-visitor-note'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.match(html,/id="fw-live-presence" aria-live="polite"/);
 assert.match(html,/id="fw-live-note">[^<]+/);
 assert.match(css,/#fw-live-presence > small\{display:block;grid-column:1\/-1/);
 assert.doesNotMatch(html,/#fw-live-presence\s+small\s*\{[^}]*display\s*:\s*none/);
 assert.match(css,/#fw-live-presence > button\{[^}]*min-height:44px/);
 assert.match(css,/#fw-live-presence > strong\{[^}]*font-size:\.8125rem/);
});
test('fixed navigation clearance follows resize, layout switch, and current measured header',()=>{
 const vars={},events={},root={dataset:{},style:{setProperty:(key,v)=>vars[key]=v,removeProperty:key=>delete vars[key]}};
 let layout='horizontal',navHeight=72,headerHeight=105,observer;
 const nav={getBoundingClientRect:()=>({height:navHeight}),addEventListener(){}};
 const header={querySelector:()=>null,getBoundingClientRect:()=>({height:headerHeight})};
 const window={FormwheelSettings:{read:()=>({hubNavLayout:layout})},addEventListener:(type,cb)=>(events[type]??=[]).push(cb)};
 const document={documentElement:root,body:{dataset:{}},getElementById:id=>id==='fw-horizon-nav'?nav:null,querySelector:s=>s==='body > header'?header:null};
 vm.runInNewContext(script,{window,document,MutationObserver:class{observe(){}},ResizeObserver:class{constructor(cb){observer=cb}observe(){}}});
 const fire=type=>events[type].forEach(fn=>fn());
 assert.equal(vars['--fw-hub-nav-clearance'],'84px');assert.equal(vars['--fw-playfirst-header-height'],'105px');
 navHeight=96;headerHeight=124;observer();assert.equal(vars['--fw-hub-nav-clearance'],'108px');assert.equal(vars['--fw-playfirst-header-height'],'124px');
 layout='vertical';fire('fw-settings-v2-changed');assert.equal(vars['--fw-hub-nav-clearance'],undefined);
 layout='horizontal';navHeight=66;fire('fw-settings-v2-changed');assert.equal(vars['--fw-hub-nav-clearance'],'78px');
 navHeight=0;fire('resize');assert.equal(vars['--fw-hub-nav-clearance'],'78px','transient hidden bar retains valid last measurement');
 assert.match(css,/scroll-padding-block-end:var\(--fw-hub-nav-clearance/);
 assert.match(css,/#fw-main-content > #fw-horizon-nav a:focus-visible\{[^}]*outline-offset:-4px/);
});
test('HUB theme CSS and random-modal JS cache versions are current, accessibility options remain available',async()=>{
 const worker=read('sw.js'),cacheVersion=worker.match(/const CACHE = "formwheel-hub-v(\d+)-(\d{8})-[a-z0-9-]+";/);
 assert.ok(cacheVersion,'versioned service worker cache');
 assert.ok(Number(cacheVersion[1])>=30,'scroll clearance release must not use an older cache revision');
 const assets=[
  {name:'hub-play-first.css',tag:'link',attr:'href',minimum:20261229,content:css},
  {name:'hub-play-first.js',tag:'script',attr:'src',minimum:20261227,content:script}
 ];
 const served=new Map(),saved=new Map(),handlers={};
 for(const asset of assets){
  const escaped=asset.name.replace('.','\\.');
  const matches=Array.from(html.matchAll(new RegExp('<'+asset.tag+'\\b[^>]*\\b'+asset.attr+'="(\\./assets/'+escaped+'\\?v=(\\d{8})-[a-z0-9-]+)"','g')));
  assert.equal(matches.length,1,asset.name+' must load once through a dated release URL');
  const route=new URL(matches[0][1],'https://semicolonxss.github.io/Formwheel/index.html');
  assert.ok(Number(matches[0][2])>=asset.minimum,asset.name+' release cannot roll back');
  assert.ok(Number(cacheVersion[2])>=Number(matches[0][2]),asset.name+' cannot be newer than the service worker cache date');
  assert.equal(read(route.pathname.replace('/Formwheel/','')),asset.content);
  served.set(route.href,asset.content);
 }
 assert.match(css,/scroll-padding-block-start:calc\(var\(--fw-playfirst-header-height,110px\) \+ 12px\)/);
 assert.match(script,/function measureChrome\(/);
 const cache={
  put:async(request,response)=>saved.set(request.url,response),
  match:async request=>saved.get(typeof request==='string'?new URL(request,'https://semicolonxss.github.io').href:request.url)?.clone()
 };
 let online=true;
 vm.runInNewContext(worker,{URL,Response,Promise,
  self:{location:{origin:'https://semicolonxss.github.io'},addEventListener:(name,fn)=>handlers[name]=fn},
  caches:{open:async name=>{assert.equal(name,cacheVersion[0].match(/"([^"]+)"/)[1]);return cache;}},
  fetch:async req=>{if(!online)throw Error('offline');assert.ok(served.has(req.url));return new Response(served.get(req.url));}
 });
 async function request(url){
  let result;const pending=[];
  handlers.fetch({request:{url,method:'GET',mode:'cors'},respondWith:p=>result=p,waitUntil:p=>pending.push(p)});
  assert.ok(result,'service worker handles the current Hub asset');
  const response=await result;await Promise.all(pending);return response.text();
 }
 for(const [url,content] of served)assert.equal(await request(url),content,'network serves exact current file');
 online=false;
 for(const [url,content] of served){
  assert.equal(await request(url),content,'offline uses exact release URL');
  const stale=new URL(url);stale.searchParams.set('v','20200101-obsolete');
  await assert.rejects(request(stale.href),/offline/,'other versions must not pick a different cached release');
 }
 assert.match(html,/id="fw-hub-keyboard-skip" href="#fw-main-content"/);
 assert.match(html,/<main id="fw-main-content" tabindex="-1">/);
 assert.match(css,/body\.fw-v2-reduced #fw-main-content \.fw-playfirst-card\{transition:none!important;transform:none!important\}/);
});
