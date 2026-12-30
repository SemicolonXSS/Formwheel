'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{const {solveBlocks}=await import('../assets/law-core.mjs'),{CAMPAIGN:LEVELS}=await import('../assets/law-campaign.mjs'),{solveConditional}=await import('../assets/law-conditional-core.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/law.html';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{}),args:['--no-sandbox']});
 try{for(const width of [320,390,1280]){
 const mobile=width<700,context=await browser.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForFunction(()=>document.querySelector('#stage-name').textContent==='첫 번째 문장');
 const click=sel=>{const l=page.locator(sel);return mobile?l.tap():l.click();};
 const key={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
 const step=dir=>mobile?click('[data-dir="'+dir+'"]'):page.keyboard.press(key[dir]);
 const val=id=>page.locator('#'+id).textContent();
 assert.equal(await val('move-count'),'0');await step('up');assert.equal(await val('move-count'),'0');
 const tile=id=>'[data-word="'+id+'"]';
 // Real subject swap, invalid grammar detection, and reset.
 if(mobile)await click(tile('s1'));else{await page.locator(tile('s1')).focus();await page.keyboard.press('Enter');}assert.equal(await page.locator(tile('s1')).getAttribute('aria-pressed'),'true');await click(tile('s0'));
 assert.ok(await page.locator('#draft-feedback').evaluate(e=>e.classList.contains('invalid')));
 assert.equal(await page.locator('#law-apply').isDisabled(),true);
 await click('#law-cancel');
 // Desktop HTML5 drag and touch tap both move real native predicate blocks.
 if(!mobile){await page.locator(tile('p0a')).dragTo(page.locator(tile('p0z')));}
 else{await click(tile('p0a'));await click(tile('p0z'));}
 assert.equal(await page.locator('#law-apply').isDisabled(),false);assert.equal(await page.locator('[data-dir="right"]').isDisabled(),true);
 assert.equal(await page.locator('.tile.gate.on').count(),0);
 await click(tile('p1z'));await click(tile('p1a'));
 assert.equal(await page.locator('#law-apply').isDisabled(),false);
 await click('#law-apply');assert.equal(await val('revision-count'),'1');assert.equal(await page.locator('.tile.gate.on').count(),1);
 await step('right');assert.equal(await page.locator(tile('p0a')).isDisabled(),true);await page.locator(tile('p0a')).dispatchEvent('click');assert.equal(await page.locator(tile('p0a')).getAttribute('aria-pressed'),'false');
 assert.ok((await val('editor-state')).includes('TURN 2'));
 await click('#undo');assert.equal(await val('move-count'),'0');await click('#undo');assert.equal(await val('revision-count'),'0');
 await click('#reset');assert.equal(await val('revision-count'),'0');
 for(const [i,l]of LEVELS.entries()){
  await click('[data-level="'+i+'"]');assert.equal(await val('stage-name'),l.name);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+(i+1)+' at '+width);
  if(l.conditional){
   assert.match(await page.locator('#law-list').textContent(),/만일/);
   const proof=solveConditional(l);let current=[...l.effects];
   for(const a of proof.actions){if(current.join()!==a.rules.join()){
    for(let j=0;j<current.length;j++){if(current[j]===a.rules[j])continue;const k=current.indexOf(a.rules[j]);await click('[data-effect="'+j+'"]');await click('[data-effect="'+k+'"]');[current[j],current[k]]=[current[k],current[j]];}
    await click('#law-apply');
   }await step(a.dir);}
   assert.equal(await val('move-count'),String(proof.s.moves));assert.equal(await val('revision-count'),String(proof.s.revisions));
  }else{
   const proof=solveBlocks(l);
   for(const a of proof.actions){if(a.dir)await step(a.dir);else{
    for(const row of a.rows){const slot=await page.locator('[data-word="'+row.subject+'"]').getAttribute('data-row');const old=await page.locator('[data-row="'+slot+'"][data-field="predicate"]').getAttribute('data-word');if(old!==row.predicate){await click('[data-word="'+row.predicate+'"]');await click('[data-word="'+old+'"]');}}
    await click('#law-apply');
   }}
   assert.equal(await val('move-count'),String(proof.final.moves));assert.equal(await val('revision-count'),String(proof.final.revisions));
  }
  assert.ok(await page.locator('#status').evaluate(el=>el.classList.contains('win')));assert.equal(await val('progress'),(i+1)+'/'+LEVELS.length+' 완료');
  if(i===0){await click('#next');assert.equal(await val('stage-name'),LEVELS[1].name);assert.match(await page.locator('#law-list').textContent(),/만일/);await step('right');await step('right');assert.match(await val('status'),/패배/);await click('#undo');assert.equal(await page.locator('[data-dir="right"]').isDisabled(),false);}
 }
 await page.reload();await page.waitForFunction(()=>document.querySelector('#stage-name').textContent==='모든 결과의 역설');assert.equal(await val('progress'),'16/16 완료');assert.equal(await val('move-count'),'0');
 assert.deepEqual(errors,[]);
 await page.evaluate(()=>{let stored=JSON.parse(localStorage.getItem('formwheel-law-official-v1'));stored.b0={moves:123,revisions:7};localStorage.setItem('formwheel-law-official-v1',JSON.stringify(stored));});
 await page.reload();await page.waitForFunction(()=>document.querySelector('#stage-name').textContent==='모든 결과의 역설');
 assert.equal(await val('progress'),'16/16 완료');assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('formwheel-law-official-v1')).b0),{moves:123,revisions:7});console.log('PASS FORM LAW all 16 real browser solutions, controls, undo, persistence, no overflow',width);await context.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
