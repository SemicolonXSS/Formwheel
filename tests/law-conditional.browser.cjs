'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;if(pathname==='/shared/form-rank-tracker.mjs'){res.setHeader('Content-Type','text/javascript');return res.end('export {};');}const file=path.resolve(root,'.'+pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{const {CONDITIONAL_LEVELS:LEVELS,EFFECTS,solveConditional}=await import('../assets/law-conditional-core.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/law.html';const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{}),args:['--no-sandbox']});
try {for(const width of [320,390,1280]){const mobile=width<700,ctx=await browser.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.waitForFunction(()=>document.querySelector('#stage-name').textContent);
const oldBase='{"3":{"moves":5,"revisions":1}}',oldConditional='{"4":{"moves":12,"revisions":2}}';
await p.evaluate(([b,c])=>{localStorage.setItem('formwheel-law-prototype-1',b);localStorage.setItem('formwheel-law-conditional-v1',c);localStorage.setItem('formwheel-law-prototype-1-stage','3');localStorage.setItem('formwheel-law-conditional-v1-stage','0');},[oldBase,oldConditional]);
await p.goto(base+'?mode=conditional');await p.waitForFunction(()=>document.querySelector('[data-effect]'));assert.equal(await p.locator('#stage-name').textContent(),LEVELS[0].name);assert.equal(await p.locator('#levels button').count(),16);assert.equal(await p.locator('#progress').textContent(),'2/16 완료');
const click=sel=>mobile?p.locator(sel).tap():p.locator(sel).click();const step=dir=>mobile?click('[data-dir="'+dir+'"]'):p.keyboard.press({up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'}[dir]);
await step('right');await step('right');assert.match(await p.locator('#status').textContent(),/패배/);await click('#reset');
// Editing already-composed conditions and results, including real drag on desktop.
const swap=async field=>{if(!mobile)await p.locator('[data-'+field+'="0"]').dragTo(p.locator('[data-'+field+'="1"]'));else{await click('[data-'+field+'="0"]');await click('[data-'+field+'="1"]');}};
await swap('condition');await swap('effect');assert.match(await p.locator('#draft-feedback').textContent(),/차감되지/);
await click('#law-apply');assert.equal(await p.locator('#revision-count').textContent(),'0');
await swap('condition');await click('#law-apply');assert.equal(await p.locator('#revision-count').textContent(),'1');await step('right');assert.equal(await p.locator('[data-condition="0"]').isDisabled(),true);await p.locator('[data-condition="0"]').dispatchEvent('click');assert.equal(await p.locator('[data-condition="0"]').getAttribute('aria-pressed'),'false');await step('right');assert.ok(!await p.locator('#status').evaluate(e=>e.classList.contains('failure')));await click('#undo');await click('#reset');
await click('[data-level="15"]');await swap('condition');await click('#law-apply');assert.equal(await p.locator('#revision-count').textContent(),'1');
await swap('effect');await click('#law-cancel');assert.equal(await p.locator('#revision-count').textContent(),'1');
await swap('effect');await click('#law-apply');assert.equal(await p.locator('#revision-count').textContent(),'2');await click('#undo');assert.equal(await p.locator('#revision-count').textContent(),'1');
// Start, ordinary cell and switch lock, intermediate E tile unlock; undo off E returns to it.
await click('#reset');await swap('effect');await click('#law-apply');
await step('right');assert.equal(await p.locator('[data-condition="0"]').isDisabled(),true);
await step('right');assert.equal(await p.locator('[data-effect="0"]').isDisabled(),true);
await step('right');assert.equal(await p.locator('[data-condition="0"]').isDisabled(),false);
await swap('condition');assert.equal(await p.locator('#law-apply').isDisabled(),false);await click('#law-cancel');
await step('right');assert.equal(await p.locator('[data-effect="0"]').isDisabled(),true);await click('#undo');assert.equal(await p.locator('[data-effect="0"]').isDisabled(),false);
await click('[data-level="1"]');
let current=[...LEVELS[0].effects];for(const a of solveConditional(LEVELS[0]).actions){if(current.join()!==a.rules.join()){await click('[data-effect="0"]');await click('[data-effect="1"]');await click('#law-apply');current=[...a.rules];}await step(a.dir);}
assert.ok(await p.locator('#status').evaluate(e=>e.classList.contains('win')));assert.equal(await p.locator('#progress').textContent(),'3/16 완료');await click('#next');assert.equal(await p.locator('#stage-name').textContent(),'바뀌는 길');
const records=await p.evaluate(()=>({base:localStorage.getItem('formwheel-law-prototype-1'),conditional:localStorage.getItem('formwheel-law-conditional-v1'),official:JSON.parse(localStorage.getItem('formwheel-law-official-v1'))}));assert.equal(records.base,oldBase);assert.equal(records.conditional,oldConditional);assert.deepEqual(records.official.b3,{moves:5,revisions:1});assert.deepEqual(records.official.c4,{moves:12,revisions:2});assert.ok(records.official.c0);// Official stage 08: both real flowing-water motions and fallback.
await click('[data-level="7"]');assert.equal(await p.locator('#stage-name').textContent(),'흐르는 길의 예외');
assert.match(await p.locator('#law-list').textContent(),/흐르는 물에 닿으면/);assert.match(await p.locator('#law-list').textContent(),/왼쪽으로 갈 수 없으면/);
await click('[data-effect="0"]');await click('[data-effect="1"]');await click('[data-effect="2"]');await click('[data-effect="3"]');await click('#law-apply');
assert.equal(await p.locator('#revision-count').textContent(),'1');
await step('right');await step('right');await step('down');
assert.equal(await p.locator('.tile.player').getAttribute('data-pos'),'22');assert.match(await p.locator('#status').textContent(),/왼쪽으로 한 칸 이동/);
assert.equal(await p.locator('[data-condition="2"]').isDisabled(),true);
await step('down');await step('down');assert.equal(await p.locator('.tile.player').getAttribute('data-pos'),'41');assert.match(await p.locator('#status').textContent(),/왼쪽이 막혀 오른쪽으로 한 칸 이동/);
await step('down');await step('right');assert.ok(await p.locator('#status').evaluate(e=>e.classList.contains('win')));
// Stage 11: three successful directions cause one extra forward tile and a real portal transfer.
await click('[data-level="10"]');assert.match(await p.locator('#law-list').textContent(),/세 번 연속 이동하면/);
await click('[data-effect="0"]');await click('[data-effect="2"]');await click('#law-apply');
await step('right');await step('right');assert.match(await p.locator('#token-meter').textContent(),/연속 이동 2\/3/);
await step('right');assert.equal(await p.locator('.tile.player').getAttribute('data-pos'),'40');assert.match(await p.locator('#status').textContent(),/순간이동/);
await click('#undo');assert.match(await p.locator('#token-meter').textContent(),/연속 이동 2\/3/);await step('right');
await step('right');await step('up');await step('up');await step('right');assert.ok(await p.locator('#status').evaluate(e=>e.classList.contains('win')));
// Stage 14: a different rule triggers a maximum-right slide, including a gate opening.
await click('[data-level="13"]');assert.match(await p.locator('#law-list').textContent(),/다른 법칙이 작동하였다면/);
await click('[data-effect="0"]');await click('[data-effect="1"]');await click('[data-effect="1"]');await click('[data-effect="3"]');await click('[data-effect="2"]');await click('[data-effect="3"]');await click('#law-apply');
await step('right');await step('right');assert.equal(await p.locator('.tile.player').getAttribute('data-pos'),'20');assert.match(await p.locator('#status').textContent(),/오른쪽으로 2칸 이동/);
await step('right');assert.ok(await p.locator('#status').evaluate(e=>e.classList.contains('win')));
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
assert.deepEqual(errors,[]);console.log('PASS official conditional compatibility, workspace and real flowing-water fallback',width);await ctx.close();}} finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
