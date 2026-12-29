'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const files=new Set(['parking-editor.html','assets/parking-editor.mjs','assets/parking-solver-worker.mjs','shared/parking-core.mjs','shared/parking-solver.mjs','shared/parking-editor-core.mjs','shared/parking-player-proof.mjs']);
const server=http.createServer((req,res)=>{const file=new URL(req.url,'http://localhost').pathname.replace(/^\/Formwheel\//,'');if(!files.has(file)){res.writeHead(404);return res.end()}res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8');res.end(fs.readFileSync(path.join(root,file)))});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/Formwheel/parking-editor.html';const browser=await chromium.launch({headless:true,executablePath:process.env.FORMWHEEL_CHROMIUM||undefined,args:['--no-sandbox']});
try{for(const width of [320,390,1280]){
const context=await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(url);await p.waitForFunction(()=>document.querySelector('#mapInfo').textContent.includes('벽 4'));
await p.locator('#empty').click();
for(const [i,type] of ['pillar','parked','barrier','gate','slider','rotor'].entries()){
 await p.locator('#tool').selectOption(type);await p.locator('#x').fill(i%2?'680':'100');await p.locator('#y').fill(String(120+Math.floor(i/2)*130));await p.locator('#place').click();
}
await p.locator('#export').click();const draft=JSON.parse(await p.locator('#json').inputValue());assert.equal(draft.version,2);assert.deepEqual(draft.kinds,['pillar','parked','barrier','gate','slider','rotor']);assert.equal(draft.walls.length,6);await p.locator('#empty').click();
const raw={version:1,name:'Chase',vehicle:0,start:[400,420,-90],target:[400,340,-90],walls:[]};await p.locator('#json').fill(JSON.stringify(raw));await p.locator('#import').click();await p.locator('#challenge').selectOption('chase');
await p.locator('#play').click();assert.match(await p.locator('#status').textContent(),/직접 주행/);await p.locator('#edit').click();
await p.locator('#validate').click();await p.waitForFunction(()=>document.querySelector('#proofInfo').textContent.includes('AI 경로 검증 완료'),{},{timeout:20000});
await p.locator('#export').click();const chase=JSON.parse(await p.locator('#json').inputValue());assert.ok(chase.route.length);assert.equal(chase.mode,'chase');
await p.locator('#shareMap').click();assert.match(await p.locator('#shareUrl').inputValue(),/#map=v2\./);
await p.clock.install({time:new Date('2026-12-29T00:00:00Z')});await p.locator('#demo').click();await p.clock.runFor(5000);assert.match(await p.locator('#status').textContent(),/주차 성공/);await p.locator('#edit').click();
assert.match(await p.locator('#challengeHelp').textContent(),/1배/);await p.locator('#play').click();await p.clock.runFor(1000);assert.match(await p.locator('#playStats').textContent(),/추격 시작까지/);await p.clock.runFor(7000);assert.match(await p.locator('#status').textContent(),/충돌/);await p.locator('#edit').click();
await p.locator('#challenge').selectOption('wave');await p.locator('#waveDirection').selectOption('bottom');await p.locator('#export').click();const wave=JSON.parse(await p.locator('#json').inputValue());assert.equal(wave.direction,'bottom');assert.equal(wave.route.length,0);assert.ok(await p.locator('#demo').isDisabled());
await p.locator('#play').click();await p.clock.runFor(18000);assert.match(await p.locator('#status').textContent(),/충돌/);assert.ok(await p.locator('#publishClear').isHidden());
await p.locator('#edit').click();
const walls=Array.from({length:160},(_,i)=>[100+(i%8)*12.01,110+Math.floor(i/8)*12,10,10,0]),big={...raw,version:2,walls,kinds:walls.map(()=> "pillar"),mode:"normal",direction:"left",route:[]};
await p.locator('#json').fill(JSON.stringify(big));await p.locator('#import').click();assert.match(await p.locator('#mapInfo').textContent(),/벽 160개/);await p.locator('#shareMap').click();assert.match(await p.locator('#shareUrl').inputValue(),/#map=v3\./);await p.locator('#tool').selectOption("wall");await p.locator('#x').fill("700");await p.locator('#y').fill("410");await p.locator('#place').click();assert.match(await p.locator('#mapInfo').textContent(),/벽 161개/);
const huge={...raw,walls:Array.from({length:1000},(_,i)=>[100+i%20,150+Math.floor(i/20),10,10,0])};await p.locator('#json').fill(JSON.stringify(huge));await p.locator('#import').click();await p.locator('#export').click();assert.equal(JSON.parse(await p.locator('#json').inputValue()).walls.length,1000);await p.locator('#shareMap').click();assert.match(await p.locator('#shareStatus').textContent(),/JSON 파일/);
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));assert.deepEqual(errors,[]);console.log('PASS custom hazard placement, actual chaser route, shared v2, wave loss '+width);await context.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
