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
test('HUB theme CSS and random-modal JS cache versions are current, accessibility options remain available',()=>{
 assert.match(html,/hub-play-first\.css\?v=20261226-compact-stats/);
 assert.match(html,/hub-play-first\.js\?v=20261227-random-modal/);
 assert.match(html,/id="fw-hub-keyboard-skip" href="#fw-main-content"/);
 assert.match(html,/<main id="fw-main-content" tabindex="-1">/);
 assert.match(css,/body\.fw-v2-reduced #fw-main-content \.fw-playfirst-card\{transition:none!important;transform:none!important\}/);
});
