'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{const {LEVELS,solve}=await import('../assets/law-core.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/law.html';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{}),args:['--no-sandbox']});
 try{for(const width of [320,390,1280]){
 const mobile=width<700,context=await browser.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForFunction(()=>document.querySelector('#stage-name').textContent==='첫 번째 문장');
 const click=sel=>{const l=page.locator(sel);return mobile?l.tap():l.click();};
 const key={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
 const step=dir=>mobile?click('[data-dir="'+dir+'"]'):page.keyboard.press(key[dir]);
 const val=id=>page.locator('#'+id).textContent();
 assert.equal(await val('move-count'),'0');await step('up');assert.equal(await val('move-count'),'0');
 await click('[data-law="1"]');assert.equal(await page.locator('[data-law="1"]').getAttribute('aria-pressed'),'true');
 if(!mobile)assert.equal(await page.evaluate(()=>document.activeElement.dataset.law),'1');
 await click('[data-law="0"]');assert.equal(await val('revision-count'),'1');await step('right');assert.equal(await page.locator('[data-law="0"]').isDisabled(),true);
 await click('#undo');assert.equal(await val('move-count'),'0');await click('#undo');assert.equal(await val('revision-count'),'0');
 await click('#reset');assert.equal(await val('revision-count'),'0');
 for(const [i,l]of LEVELS.entries()){
  await click('[data-level="'+i+'"]');assert.equal(await val('stage-name'),l.name);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow stage '+(i+1)+' at '+width);
  const proof=solve(l);
  for(const a of proof.actions){if(a.dir)await step(a.dir);else{await click('[data-law="'+a.from+'"]');await click('[data-law="'+a.to+'"]');}}
  assert.equal(await val('move-count'),String(proof.final.moves));assert.equal(await val('revision-count'),String(proof.final.revisions));assert.equal(await val('key-count'),l.keys.length+'/'+l.keys.length);
  assert.ok(await page.locator('#status').evaluate(el=>el.classList.contains('win')));assert.equal(await val('progress'),(i+1)+'/'+LEVELS.length+' 완료');
  if(i===0){assert.ok(await page.locator('#next').isVisible());await click('#next');assert.equal(await val('stage-name'),LEVELS[1].name);}
 }
 await page.reload();await page.waitForFunction(()=>document.querySelector('#stage-name').textContent==='최종 개정');assert.equal(await val('progress'),'10/10 완료');assert.equal(await val('move-count'),'0');
 assert.deepEqual(errors,[]);console.log('PASS FORM LAW all 10 real browser solutions, controls, undo, persistence, no overflow',width);await context.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
