'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/shared/form-rank-tracker.mjs'){res.setHeader('Content-Type','text/javascript');return res.end('export {};');}
 const file=path.resolve(root,'.'+pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{const {STAGES,solveLevel,BEAT_MS}=await import('../assets/echo-core.mjs');await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{}),args:['--no-sandbox']});
 const keyMap={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',wait:'q'};
 try{for(const width of [320,390,1280]){
  const mobile=width<700,context=await browser.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'echo.html');await page.locator('#stage-name').waitFor();assert.equal(await page.locator('#stage-name').textContent(),STAGES[0].name);
  const spent=()=>page.locator('.beat.spent').count(),pos=()=>page.locator('.cell:has(.piece)').getAttribute('data-cell'),clock=()=>page.locator('#clock').textContent();
  const click=sel=>mobile?page.locator(sel).tap():page.locator(sel).click();
  const press=async a=>mobile?await click('[data-move="'+a+'"]'):await page.keyboard.press(keyMap[a]);
  const awaitTick=async n=>{await page.waitForFunction(n=>document.querySelectorAll('.beat.spent').length>=n,n);assert.equal(await spent(),n);};
  const step=async a=>{const n=await spent();await press(a);await awaitTick(n+1);};
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const legend=page.getByRole('region',{name:'게임판 기호 설명'});
  assert.ok(await legend.isVisible());
  for(const name of ['레이저','사라지는 발판','시간의 문','스위치','출구','다음 박 위험','다음 박에 문 열림'])assert.ok((await legend.innerText()).includes(name),name);
  for(const [glyph,name] of [['✳','레이저'],['≋','사라지는 발판'],['▣','시간의 문'],['▥','일반 문'],['↗','출구']])assert.ok((await legend.locator('li').filter({hasText:glyph}).innerText()).includes(name));
  assert.ok(await legend.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  // True wall time: ready is stationary, no input still consumes time after start.
  await page.waitForTimeout(650);assert.equal(await clock(),'8.0');assert.equal(await spent(),0);
  await click('#start-loop');await awaitTick(2);assert.equal(await pos(),String(STAGES[0].start));assert.ok(Number(await clock())<=7);
  // Solo visibility pause retains elapsed time, then resumes.
  await page.evaluate(()=>{window.echoTestHidden=true;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.echoTestHidden});document.dispatchEvent(new Event('visibilitychange'));});
  const paused=await clock(),pausedTicks=await spent();assert.equal(await page.locator('#clock-mode').textContent(),'PAUSED');
  await page.waitForTimeout(700);assert.equal(await clock(),paused);assert.equal(await spent(),pausedTicks);
  await page.evaluate(()=>{window.echoTestHidden=false;document.dispatchEvent(new Event('visibilitychange'));});
  await awaitTick(pausedTicks+1);
  await click('#retry');assert.equal(await clock(),'8.0');
  await step('up');assert.equal(await pos(),String(STAGES[0].start));assert.equal(await spent(),1);await click('#retry');
  // Real gameplay: each direction is one actual half-second, then rewind and echo.
  const proof=solveLevel(STAGES[0]);
  for(const a of proof.loops[0])await step(a);assert.equal(await pos(),String(STAGES[0].plates[0]));assert.equal(await spent(),4);
  await click('#rewind');assert.equal(await page.locator('#echo-count').textContent(),'1 / 2');assert.equal(await clock(),'8.0');
  await click('#retry');assert.equal(await page.locator('#echo-count').textContent(),'1 / 2');
  await step('wait');await click('#rewind');assert.equal(await page.locator('#echo-count').textContent(),'2 / 2');
  for(const a of proof.finish)await step(a);assert.ok(await page.locator('#next').isVisible());assert.equal(await page.locator('#progress').textContent(),'1 / 12');
  await click('#next');assert.equal(await page.locator('#stage-name').textContent(),STAGES[1].name);await page.reload();assert.equal(await page.locator('#stage-name').textContent(),STAGES[1].name);assert.equal(await page.locator('#progress').textContent(),'1 / 12');
  assert.deepEqual(errors,[]);console.log('PASS ECHO real wall-clock idle/blocked/visibility pause, controls, rewind, clear, persistence',width);await context.close();
 }
 // Virtual browser time drives the genuine timer API, enabling a proof of the
 // hardest map including the final 8.0-second deadline without a long CI wait.
 const c=await browser.newContext({viewport:{width:1280,height:850},serviceWorkers:'block'});await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await c.newPage();
 const epoch=new Date('2027-01-01T00:00:00Z');await p.clock.install({time:epoch});await p.clock.pauseAt(new Date(+epoch+1000));
 await p.addInitScript(()=>localStorage.setItem('formwheel.echo.progress.v1',JSON.stringify({index:11,completed:Array.from({length:11},(_,i)=>i)})));
 await p.goto(base+'echo.html');assert.equal(await p.locator('#stage-name').textContent(),'ECHO ZERO');
 const proof=solveLevel(STAGES[11]),step=async a=>{await p.keyboard.press(keyMap[a]);await p.clock.runFor(BEAT_MS);},trace=()=>p.locator('.beat.spent').count();
 // Holding an arrow advances each beat without repeating keyboard events.
 await p.keyboard.down('ArrowRight');await p.clock.runFor(BEAT_MS*2);await p.keyboard.up('ArrowRight');assert.equal(await trace(),2);assert.equal(await p.locator('.cell:has(.piece)').getAttribute('data-cell'),String(STAGES[11].start+2));
 await p.locator('#retry').dispatchEvent('click');await p.locator('#start-loop').dispatchEvent('click');await p.clock.runFor(BEAT_MS*16);assert.equal(await p.locator('#clock').textContent(),'0.0');assert.equal(await p.locator('#clock-mode').textContent(),'TIME UP');
 await p.locator('#retry').dispatchEvent('click');
 for(let i=0;i<proof.loops.length;i++){for(const a of proof.loops[i])await step(a);assert.equal(await p.locator('.cell:has(.piece)').getAttribute('data-cell'),String(STAGES[11].plates[i]));await p.locator('#rewind').dispatchEvent('click');}
 for(const a of proof.finish)await step(a);assert.equal(await trace(),16);assert.equal(await p.locator('#clock-mode').textContent(),'CLEAR');assert.equal(await p.locator('#progress').textContent(),'12 / 12');
 console.log('PASS ECHO full hardest-stage timed browser proof, holding, expiry, final-beat clear');await c.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
