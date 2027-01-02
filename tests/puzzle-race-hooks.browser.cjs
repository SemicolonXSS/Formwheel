'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript'};
// The native games are real. Only external session-bridge modules are replaced by
// no-op modules here, so these tests neither require nor change production Firebase.
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(['/shared/puzzle-race-group.mjs','/shared/group-beta.js','/shared/form-rank-tracker.mjs'].includes(pathname)){res.setHeader('Content-Type','text/javascript');return res.end('export {};');}
 const file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{
 const {BLOCK_LEVELS:LEVELS,solveBlocks}=await import('../assets/law-core.mjs'),{STAGES,solveLevel}=await import('../assets/echo-core.mjs');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{}),args:['--no-sandbox']});
 try{for(const width of [390,1280])for(const game of ['law','echo']){
  const mobile=width<700,context=await browser.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const solo=base+game+'.html',law=game==='law',stageCount=law?32:STAGES.length;
  const storage=law?{'formwheel-law-prototype-1':'{"3":{"moves":99,"revisions":8}}','formwheel-law-prototype-1-stage':'3'}:{'formwheel.echo.progress.v1':'{"index":0,"completed":[]}'};
  const dataAttr=law?'data-dir':'data-move';
  const button=dir=>'['+dataAttr+'="'+dir+'"]';
  const click=sel=>mobile?page.locator(sel).tap():page.locator(sel).click();
  const key={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',wait:'q'};
  const step=async dir=>{const before=law?0:await page.locator('.beat.spent').count();if(mobile)await click(button(dir));else await page.keyboard.press(key[dir]);if(!law)await page.waitForFunction(n=>document.querySelectorAll('.beat.spent').length>n,before);};
  const get=()=>page.evaluate(()=>window.FormwheelPuzzleRace.getProgress());
  const setStage=i=>page.evaluate(i=>window.FormwheelPuzzleRace.setStage(i),i);
  const lock=value=>page.evaluate(value=>window.FormwheelPuzzleRace.setLocked(value),value);
  const readStorage=()=>page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(storage));
  await page.goto(solo);await page.waitForFunction(()=>document.querySelector('#stage-name').textContent);
  assert.equal(await page.evaluate(()=>Object.hasOwn(window,'FormwheelPuzzleRace')),false);
  await page.evaluate(data=>Object.entries(data).forEach(([k,v])=>localStorage.setItem(k,v)),storage);
  await page.goto(solo+'?fwGroupAuto=1&fwGroupGuest=code&fwGroupSide=host');
  await page.waitForFunction(()=>window.FormwheelPuzzleRace?.ready());
  assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.stageCount),stageCount);
  assert.deepEqual(await get(),{stage:0,moves:0,revisions:0,won:false});
  for(const i of [-1,stageCount,1.25,null])assert.equal(await setStage(i),false);
  assert.equal(await setStage(stageCount-1),true);assert.equal((await get()).stage,stageCount-1);
  assert.equal(await page.locator('#reset').isDisabled(),true);
  assert.equal(await page.locator(button('right')).isDisabled(),true);
  assert.equal(await page.locator('#levels button').first().isDisabled(),true);
  assert.equal(await setStage(0),true);
  await page.keyboard.press('ArrowRight');await page.locator(button('right')).dispatchEvent('click');await page.locator('#reset').dispatchEvent('click');
  if(law){await page.locator('[data-word="p0a"]').dispatchEvent('click');assert.equal(await page.locator('[data-word="p0a"]').getAttribute('aria-pressed'),'false');}
  else{await page.locator('[data-cell]').nth(STAGES[0].start+1).dispatchEvent('click');assert.equal(await page.locator('#clock').textContent(),'8.0');}
  assert.deepEqual(await get(),{stage:0,moves:0,revisions:0,won:false});
  await page.evaluate(()=>{window.progressEvents=0;addEventListener('formwheel-puzzle-progress',()=>window.progressEvents++);});
  assert.equal(await lock(false),false);assert.equal(await page.locator(button('right')).isDisabled(),false);
  await step('right');assert.equal((await get()).moves,1);
  if(!law){await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});const prior=await page.locator('.beat.spent').count();await page.waitForFunction(n=>document.querySelectorAll('.beat.spent').length>n,prior);assert.equal(await page.locator('#clock-mode').textContent(),'LIVE','group clock continues when hidden');await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});}
  await click('#reset');assert.equal((await get()).stage,0);
  assert.equal(await lock(true),true);await page.keyboard.press('ArrowRight');
  assert.equal(await setStage(0),true);assert.equal(await lock(false),false);
  if(law){
   const proof=solveBlocks(LEVELS[0]),tile=id=>'[data-word="'+id+'"]';
   for(const a of proof.actions){if(a.dir)await step(a.dir);else{
    for(const row of a.rows){const slot=await page.locator(tile(row.subject)).getAttribute('data-row');const old=await page.locator('[data-row="'+slot+'"][data-field="predicate"]').getAttribute('data-word');if(old!==row.predicate){await click(tile(row.predicate));await click(tile(old));}}
    await click('#law-apply');
   }}
   assert.equal((await get()).moves,proof.final.moves);assert.equal((await get()).revisions,proof.final.revisions);
  }else{
   const proof=solveLevel(STAGES[0]);for(const loop of proof.loops){for(const dir of loop)await step(dir);await click('#rewind');}
   for(const dir of proof.finish)await step(dir);
   assert.equal((await get()).moves,proof.finish.length+proof.loops.flat().length);assert.equal((await get()).revisions,proof.loops.length);
  }
  const won=await get();assert.equal(won.won,true);
  assert.equal(await page.locator('#next').isVisible(),false);assert.equal(await page.locator('#reset').isDisabled(),true);
  await page.locator('#reset').dispatchEvent('click');await page.locator('#undo').dispatchEvent('click');await page.keyboard.press('r');
  assert.deepEqual(await get(),won);assert.ok(await page.evaluate(()=>window.progressEvents>0));
  assert.deepEqual(await readStorage(),storage);
  // The next round may choose a different stage but starts locked at its exact initial state.
  await lock(true);assert.equal(await setStage(stageCount-1),true);
  assert.deepEqual(await get(),{stage:stageCount-1,moves:0,revisions:0,won:false});assert.equal(await page.locator(button('right')).isDisabled(),true);
  assert.deepEqual(await readStorage(),storage);
  if(law){
   assert.deepEqual(await page.evaluate(()=>window.FormwheelPuzzleRace.stageOrder),[0,10,1,2,11,3,4,12,5,6,13,7,8,14,9,15,...Array.from({length:16},(_,i)=>i+16)]);
   await setStage(1);assert.equal(await page.locator('#stage-name').textContent(),'바뀌는 길');assert.equal((await get()).stage,1);
   await setStage(10);assert.equal(await page.locator('#stage-name').textContent(),'추진판을 밟으면');assert.equal(await page.locator('[data-effect="0"]').isDisabled(),true);
   await page.keyboard.press('ArrowRight');assert.equal((await get()).moves,0);
   await lock(false);await click('[data-effect="0"]');await click('[data-effect="1"]');await click('#law-apply');for(let n=0;n<6;n++)await step('right');
   assert.ok((await get()).won);assert.equal((await get()).stage,10);assert.deepEqual(await readStorage(),storage);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS native puzzle race hook, locked controls, stage sync, clear, isolation:',game,width);
  await context.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
