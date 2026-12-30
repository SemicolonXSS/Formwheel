const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),files=new Set(['optical-chaos.html','optical-chaos-v4.html','shared/form-genesis.js','shared/form-playback.js']);
const server=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.replace(/^\/Formwheel\//,'');
 res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8');
 if(['shared/direct-visitor.js','shared/edu-ecosystem.js'].includes(file)){res.end('');return}
 if(file==='shared/puzzle-race-group.mjs'){res.end("window.raceBridgeLoaded=true;");return}
 if(file==='shared/group-beta.js'){res.end("window.groupBetaLoaded=true;");return}
 if(!files.has(file)){res.writeHead(404);res.end();return}
 res.end(fs.readFileSync(path.join(root,file)));
});
const solution=[-45,-45,45],mirrorCounts=[1,1,2,2,3,3,1,2,3,3,2,3],saved='[1,3,7]';
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/Formwheel';
 const browser=await chromium.launch({...(process.env.FORMWHEEL_CHROMIUM||process.env.CHROMIUM_PATH?{executablePath:process.env.FORMWHEEL_CHROMIUM||process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:840},isMobile:width<500,hasTouch:width<500}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  await page.goto(base+'/optical-chaos-v4.html?fwGroupAuto=1&fwGroupGuest=code&fwGroupSide=host&utm_source=chatgpt');
  await page.waitForFunction(()=>window.FormwheelPuzzleRace?.ready()&&window.raceBridgeLoaded&&window.groupBetaLoaded);
  await page.evaluate(value=>localStorage.setItem('fw-optical-progress-v1',value),saved);
  assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.stageCount),12);
  assert.equal(await page.locator('canvas#scene').isVisible(),false);
  assert.equal(await page.locator('#fire').isDisabled(),true);
  assert.equal(await page.locator('#reset').isDisabled(),true);
  assert.equal(await page.locator('nav[aria-label="챕터 선택"]').isVisible(),false);
  assert.equal(await page.locator('#next').isVisible(),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'viewport overflow '+width);
  // Guard against synthetic input, not just disabled presentation.
  assert.deepEqual(await page.evaluate(()=>{
   window.raceEvents=[];window.addEventListener('formwheel-puzzle-progress',e=>window.raceEvents.push(e.detail));
   let input=document.querySelector('#m0');input.value='-45';input.dispatchEvent(new Event('input'));document.querySelector('#fire').dispatchEvent(new MouseEvent('click'));
   return [window.FormwheelPuzzleRace.getProgress(),input.value,window.raceEvents.length];
  }),[{stage:0,moves:0,revisions:0,won:false},'0',0]);
  assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.setStage(-1)),false);
  assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.setStage(12)),false);
  assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.setStage(1.5)),false);
  for(let i=0;i<mirrorCounts.length;i++){
   assert.equal(await page.evaluate(i=>{const race=window.FormwheelPuzzleRace;race.setLocked(true);return race.setStage(i)},i),true);
   assert.match(await page.locator('#levels').innerText(),new RegExp('STAGE '+(i+1)+' / 12'));
   assert.equal(await page.locator('#fire').isDisabled(),true);
   assert.equal(await page.locator('#controls input').count(),mirrorCounts[i]);
   assert.deepEqual(await page.evaluate(()=>window.FormwheelPuzzleRace.getProgress()),{stage:i,moves:0,revisions:0,won:false});
   await page.evaluate(()=>window.FormwheelPuzzleRace.setLocked(false));
   assert.equal(await page.locator('#scene').isVisible(),true);
   if(i===0){
    await page.locator('#fire').click();
    assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.getProgress().won),false);
    await page.locator('#m0').fill('-30');await page.locator('#reset').click();
    assert.equal(await page.locator('#m0').inputValue(),'0');
    assert.deepEqual(await page.evaluate(()=>window.FormwheelPuzzleRace.getProgress()),{stage:0,moves:1,revisions:2,won:false});
   }
   for(let j=0;j<mirrorCounts[i];j++)await page.locator('#m'+j).fill(String(solution[j]));
   if(width<500)await page.locator('#fire').tap();else await page.locator('#fire').click();
   assert.match(await page.locator('#status').innerText(),/성공/,'clear at stage '+i);
   assert.deepEqual(await page.evaluate(()=>window.FormwheelPuzzleRace.getProgress()),{stage:i,moves:i===0?2:1,revisions:mirrorCounts[i]+(i===0?2:0),won:true});
   assert.deepEqual(await page.evaluate(()=>window.raceEvents.at(-1)),await page.evaluate(()=>window.FormwheelPuzzleRace.getProgress()));
   assert.equal(await page.locator('#fire').isDisabled(),true);
   // Winner cannot change puzzle, reset or advance locally.
   await page.evaluate(()=>{document.querySelector('#next').dispatchEvent(new MouseEvent('click'));document.querySelector('#reset').dispatchEvent(new MouseEvent('click'))});
   assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.getProgress().stage),i);
   assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.getProgress().won),true);
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('fw-optical-progress-v1')),saved);
  await page.goto(base+'/optical-chaos.html?chapter=4');
  assert.equal(await page.evaluate(()=>!!window.FormwheelPuzzleRace),false);
  assert.equal(await page.evaluate(()=>!!window.raceBridgeLoaded||!!window.groupBetaLoaded),false);
  assert.equal(await page.locator('nav[aria-label="챕터 선택"]').isVisible(),true);
  await page.locator('#m0').fill('-45');await page.locator('#fire').click();
  assert.match(await page.locator('#status').innerText(),/성공/);
  await page.locator('#next').click();assert.match(await page.locator('#levels').innerText(),/STAGE 2 \/ 12/);
  await page.goto(base+'/optical-chaos.html?chapter=1');
  assert.equal(await page.locator('#oc-stats').count(),1);assert.match(await page.locator('#oc-stats').innerText(),/직접 해결 3 \/ 24/);
  assert.deepEqual(errors,[]);
  console.log('Optical group 12 native stage clears + lock/progress/reset/solo passed at '+width);
  await page.close();
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
