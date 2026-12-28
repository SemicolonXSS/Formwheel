'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base='https://semicolonxss.github.io/Formwheel/',mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const solutions=JSON.parse(fs.readFileSync(path.join(__dirname,'grid-solutions.json')));
const action={U:'up',D:'down',L:'left',R:'right',W:'wait',P:'potion'};
const keys={U:'ArrowUp',D:'ArrowDown',L:'ArrowLeft',R:'ArrowRight',W:'q',P:'p'};
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox']}:{})});
 try{
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:width<500?844:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
   await context.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()!=='GET'||!url.href.startsWith(base))return route.abort();
    const rel=decodeURIComponent(url.pathname.slice('/Formwheel/'.length))||'grid.html',file=path.resolve(root,rel);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
    return route.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});
   });
   await context.addInitScript(()=>localStorage.setItem('fw-grid-expedition-v1','{"0":12,"1":17}'));
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'grid.html?utm_source=chatgpt',{waitUntil:'domcontentloaded'});
   await page.locator('.tile.player').waitFor();
   assert.equal(await page.locator('.tile').count(),81);
   assert.ok(await page.locator('.tile.foe').count()>0);
   assert.equal(await page.locator('#stage-select option').count(),3);
   assert.match(await page.locator('#legacy-record').textContent(),/12걸음/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   // Failed attempts don't persist and explicit restart restores state.
   const limit=Number((await page.locator('#turns').textContent()).split('/')[1]);
   for(let t=0;t<limit;t++){if(await page.locator('[data-action=wait]').isDisabled())break;await page.locator('[data-action=wait]').click();}
   assert.match(await page.locator('#result-title').textContent(),/SIGNAL LOST/);
   assert.equal(await page.evaluate(()=>localStorage.getItem('fw-grid-signal-run-v2')),null);
   await page.locator('#reset').click();
   assert.equal(await page.locator('#hp').textContent(),'5 / 5');
   assert.equal(await page.locator('#result').isHidden(),true);
   // R restarts the current stage after progress.
   if(width===1280){
    await page.locator('#fw-main-content').focus();const turnBefore=await page.locator('#turns').textContent();await page.keyboard.press('P');assert.equal(await page.locator('#turns').textContent(),turnBefore);assert.match(await page.locator('#potion').textContent(),/×2/);await page.keyboard.press('ArrowRight');
    assert.notEqual(await page.locator('.tile.player').getAttribute('data-tile'),'10');
    await page.keyboard.press('r');
    assert.equal(await page.locator('.tile.player').getAttribute('data-tile'),'10');
    assert.equal(await page.locator('#hp').textContent(),'5 / 5');
   }
   // Replay a witnessed route using actual keyboard on desktop and touch controls on mobile.
   for(const c of solutions[0]){
    if(width<500)await page.locator('[data-action='+action[c]+']').tap();
    else{await page.locator('#fw-main-content').focus();await page.keyboard.press(keys[c]);}
   }
   assert.match(await page.locator('#result-title').textContent(),/STAGE CLEAR/);
   assert.match(await page.locator('#best-steps').textContent(),/최고 기록/);
   assert.equal(await page.evaluate(()=>localStorage.getItem('fw-grid-expedition-v1')),'{"0":12,"1":17}');
   assert.equal(await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('fw-grid-signal-run-v2'))).length),1);
   if(width===1280){
    const stored=await page.evaluate(()=>localStorage.getItem('fw-grid-signal-run-v2'));
    await page.locator('#fw-main-content').focus();await page.keyboard.press('R');
    assert.ok(await page.locator('#result').isHidden());
    assert.equal(await page.evaluate(()=>localStorage.getItem('fw-grid-signal-run-v2')),stored);
    for(const c of solutions[0])await page.keyboard.press(keys[c]);
    assert.match(await page.locator('#result-title').textContent(),/STAGE CLEAR/);
   }
   await page.locator('#next-stage').click();
   assert.match(await page.locator('#stage').textContent(),/02 \/ 30/);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('.tile.player').waitFor();
   assert.equal(await page.locator('#stage-select').inputValue(),'1');
   assert.match(await page.locator('#stage').textContent(),/02 \/ 30/);
   const [remaining,total]=(await page.locator('#turns').textContent()).split(' / ');assert.equal(remaining,total);
   assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('fw-grid-signal-run-v2'))['0']));
   // Reproduce the reported stage 3 pickup: trap reduces HP to 4, the safe
   // potion tile stores the item; P or the touch button heals when chosen.
   await page.locator('#stage-select').selectOption('2');
   await page.locator('[data-action=down]').click();
   assert.notEqual(await page.locator('.tile.player').getAttribute('data-tile'),'10');
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('.tile.player').waitFor();
   assert.equal(await page.locator('#stage-select').inputValue(),'2');
   assert.match(await page.locator('#stage').textContent(),/03 \/ 30/);
   assert.equal(await page.locator('.tile.player').getAttribute('data-tile'),'10');
   const play=async c=>{if(width<500)await page.locator('[data-action='+action[c]+']').tap();else{await page.locator('#fw-main-content').focus();await page.keyboard.press(keys[c]);}};
   for(let i=0;i<5;i++)await play('D');
   assert.equal(await page.locator('#hp').textContent(),'4 / 5');
   await play('D');assert.equal(await page.locator('#hp').textContent(),'4 / 5');
   assert.match(await page.locator('#status').textContent(),/보관/);
   assert.match(await page.locator('#potion').textContent(),/×3/);
   const previousTurn=await page.locator('#turns').textContent();
   const previousFoes=await page.locator('.tile.foe').evaluateAll(tiles=>tiles.map(t=>t.dataset.tile));
   await play('P');assert.equal(await page.locator('#hp').textContent(),'5 / 5');
   assert.equal(await page.locator('#turns').textContent(),previousTurn);
   assert.deepEqual(await page.locator('.tile.foe').evaluateAll(tiles=>tiles.map(t=>t.dataset.tile)),previousFoes);
   assert.match(await page.locator('#potion').textContent(),/×2/);
   await page.locator('#reset').click();
   assert.equal(await page.locator('#stage-select').inputValue(),'2');
   for(const c of solutions[2])await play(c);
   assert.match(await page.locator('#result-title').textContent(),/STAGE CLEAR/);
   if(process.env.GRID_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.GRID_SCREENSHOT_DIR,'grid-'+width+'.png'),fullPage:true});
   assert.deepEqual(errors,[]);
   await context.close();
   console.log('PASS '+width+'px: failure, reset, real controls, full clear, record, legacy unlock and reload');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
