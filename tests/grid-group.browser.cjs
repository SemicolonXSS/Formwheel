'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base='https://semicolonxss.github.io/Formwheel/',mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const solutions=JSON.parse(fs.readFileSync(path.join(__dirname,'grid-solutions.json')));
const action={U:'up',D:'down',L:'left',R:'right',W:'wait',P:'potion'},keys={U:'ArrowUp',D:'ArrowDown',L:'ArrowLeft',R:'ArrowRight',W:'q',P:'p'};
(async()=>{
 const {STAGES,startGame,nextAction}=await import('../assets/grid-expedition.mjs');
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox']}:{})});
 try{
  for(const width of [320,390,1280]){
   let failAdapter=false;
   const context=await browser.newContext({viewport:{width,height:width<500?844:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
   await context.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()!=='GET'||!url.href.startsWith(base))return route.abort();
    const rel=decodeURIComponent(url.pathname.slice('/Formwheel/'.length))||'grid.html';
    // Scope this test to the actual Grid engine and contract. The adapter's own
    // integration tests exercise room synchronization and Firebase authorization.
    if(rel==='shared/puzzle-race-group.mjs'&&failAdapter)return route.abort();
    if(rel==='shared/puzzle-race-group.mjs')return route.fulfill({contentType:'text/javascript',body:'window.__puzzleLoaded=1;window.addEventListener("formwheel-puzzle-progress",()=>window.__puzzleEvents=(window.__puzzleEvents||0)+1)'});
    if(rel==='shared/group-beta.js')return route.fulfill({contentType:'text/javascript',body:'window.__groupLoaded=Boolean(window.__puzzleLoaded)'});
    const file=path.resolve(root,rel);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
    return route.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await context.addInitScript(()=>{
    if(!sessionStorage.getItem('test-initialized')){
     localStorage.setItem('fw-grid-expedition-v1','{"0":12,"1":17}');
     localStorage.setItem('fw-grid-signal-run-v2','{"0":{"turns":42,"hp":4}}');
     localStorage.setItem('fw-grid-selected-stage-v1','2');
     sessionStorage.setItem('test-initialized','1');
    }
   });
   const snapshot=()=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));
   let proof;
   await page.goto(base+'grid.html?utm_source=chatgpt',{waitUntil:'domcontentloaded'});await page.locator('.tile.player').waitFor();
   const soloBefore=await snapshot();
   assert.equal(await page.locator('#stage-select').inputValue(),'2');
   assert.equal(await page.evaluate(()=>typeof window.FormwheelPuzzleRace),'undefined');
   assert.equal(await page.evaluate(()=>Boolean(window.__puzzleLoaded)),false);
   await page.goto(base+'grid.html?fwGroupAuto=1&fwGroupGuest=code&fwGroupSide='+ (width===1280?'host':'guest')+'&mode=decoy&genesis=1&utm_source=chatgpt');
   await page.waitForFunction(()=>window.__groupLoaded===true&&window.FormwheelPuzzleRace?.ready());
   const progress=()=>page.evaluate(()=>window.FormwheelPuzzleRace.getProgress());
   assert.deepEqual(await progress(),{stage:0,moves:0,revisions:0,won:false});
   assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.stageCount),30);
   assert.equal(await page.locator('.grid-modes').isHidden(),true);
   assert.equal(await page.locator('#stage-picker').isHidden(),true);
   assert.equal(await page.locator('#grid-stage-share').isHidden(),true);
   assert.equal(await page.locator('#reset').isDisabled(),true);
   assert.equal(await page.locator('.tile.player').isDisabled(),true);
   assert.equal(await page.locator('[data-action=right]').isDisabled(),true);
   await page.keyboard.press('ArrowRight');await page.keyboard.press('q');await page.keyboard.press('r');
   assert.deepEqual(await progress(),{stage:0,moves:0,revisions:0,won:false});
   assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.setStage(29)),true);
   assert.match(await page.locator('#stage').textContent(),/STAGE 30/);
   assert.equal(await page.locator('.tile').count(),169);
   assert.equal(await page.locator('.tile.player').getAttribute('data-tile'),String(STAGES[29].start));
   assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.setStage(30)),false);
   assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.setStage(-1)),false);
   assert.equal(await page.evaluate(()=>window.FormwheelPuzzleRace.setStage(0)),true);
   assert.equal(await page.locator('.tile.player').getAttribute('data-tile'),String(STAGES[0].start));
   assert.equal(await page.locator('[data-action=right]').isDisabled(),true);
   await page.evaluate(()=>window.FormwheelPuzzleRace.setLocked(false));
   assert.equal(await page.locator('[data-action=right]').isDisabled(),false);
   const play=async c=>{if(width<500)await page.locator('[data-action='+action[c]+']').tap();else{await page.locator('#fw-main-content').focus();await page.keyboard.press(keys[c]);}};
   await play('R');
   await page.evaluate(()=>window.FormwheelPuzzleRace.setLocked(true));
   proof=await progress();await page.keyboard.press('q');assert.deepEqual(await progress(),proof);
   assert.equal(await page.locator('.tile.player').isDisabled(),true);
   await page.evaluate(()=>window.FormwheelPuzzleRace.setLocked(false));
   await page.locator('#reset').click();
   assert.equal((await progress()).moves,0);assert.equal(await page.locator('.tile.player').getAttribute('data-tile'),String(STAGES[0].start));
   let state=startGame(STAGES[0]);
   for(const c of solutions[0]){await play(c);state=nextAction(STAGES[0],state,action[c]);}
   assert.equal(state.outcome,'clear');
   assert.deepEqual(await progress(),{stage:0,moves:state.turn,revisions:0,won:true});
   assert.match(await page.locator('#result-title').textContent(),/STAGE CLEAR/);
   assert.match(await page.locator('#best-steps').textContent(),/개인 기록 없음/);
   assert.equal(await page.locator('#next-stage').isHidden(),true);
   assert.equal(await page.locator('#reset').isDisabled(),true);
   await page.keyboard.press('r');assert.equal((await progress()).won,true);
   assert.ok(await page.evaluate(()=>window.__puzzleEvents>0));
   assert.deepEqual(await snapshot(),soloBefore);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.goto(base+'grid.html?fwGroupAuto=1&fwGroupSide=guest&utm_source=chatgpt');
   await page.waitForFunction(()=>window.FormwheelPuzzleRace?.ready());
   assert.equal(await page.evaluate(()=>Boolean(window.__puzzleLoaded)),false);
   assert.match(await page.locator('#grid-group-state').textContent(),/잘못된 그룹 링크/);
   await page.keyboard.press('ArrowRight');assert.equal((await progress()).moves,0);
   assert.deepEqual(await snapshot(),soloBefore);
   failAdapter=true;
   await page.goto(base+'grid.html?fwGroupAuto=1&fwGroupGuest=code&fwGroupSide=guest&utm_source=chatgpt');
   await page.waitForFunction(()=>document.querySelector('#grid-group-state')?.textContent.includes('그룹 연결을 불러오지 못했어요.'));
   assert.equal(await page.locator('[data-action=right]').isDisabled(),true);
   await page.keyboard.press('ArrowRight');assert.equal((await progress()).moves,0);
   assert.deepEqual(await snapshot(),soloBefore);
   assert.deepEqual(errors,[]);
   await context.close();
   console.log('PASS '+width+'px: deterministic shared stages, fail-closed controls, correct clear, no solo mutations');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
