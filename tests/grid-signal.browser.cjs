'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base='https://semicolonxss.github.io/Formwheel/',mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const solutions=JSON.parse(fs.readFileSync(path.join(__dirname,'grid-solutions.json')));
const decoySolutions=JSON.parse(fs.readFileSync(path.join(__dirname,'grid-decoy-solutions.json')));
const action={U:'up',D:'down',L:'left',R:'right',W:'wait',P:'potion'};
const keys={U:'ArrowUp',D:'ArrowDown',L:'ArrowLeft',R:'ArrowRight',W:'q',P:'p'};
(async()=>{
 const {BOSSES,buildCustom,solveStage,demoDraft,BOSS_KEY,exportDraft}=await import('../assets/grid-lab.mjs');
 const customRoute=solveStage(buildCustom(demoDraft())).actions,bossRoute=solveStage(BOSSES[0].stage).actions;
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
   // The custom map editor and boss mode use isolated saves and the actual game engine.
   const campaignBefore=await page.evaluate(()=>({runs:localStorage.getItem('fw-grid-signal-run-v2'),selected:localStorage.getItem('fw-grid-selected-stage-v1'),legacy:localStorage.getItem('fw-grid-expedition-v1')}));
   await page.locator('#mode-editor').click();await page.locator('#grid-lab').waitFor();
   assert.equal(await page.locator('#grid-lab #lab-board button').count(),81);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.locator('#lab-demo').click();
   await page.locator('#lab-palette [data-palette="#"]').click();
   await page.locator('#lab-board button').nth(11).click();
   assert.equal(await page.locator('#lab-board button').nth(11).getAttribute('data-symbol'),'#');
   await page.locator('#lab-export').click();assert.match(await page.locator('#lab-json').inputValue(),/"schema": 1/);
   const edited=await page.locator('#lab-json').inputValue();
   await page.locator('#lab-json').fill('{"schema":99}');await page.locator('#lab-import').click();assert.match(await page.locator('#lab-status').textContent(),/지원하지/);
   assert.equal(await page.locator('#lab-board button').nth(11).getAttribute('data-symbol'),'#');
   await page.locator('#lab-json').fill(edited);await page.locator('#lab-import').click();assert.match(await page.locator('#lab-status').textContent(),/가져오기 완료/);
   await page.locator('#lab-demo').click();await page.locator('#lab-validate').click();
   await page.waitForFunction(()=>document.querySelector('#lab-status').textContent.includes('클리어 검증 완료'),{},{timeout:26000});
   await page.locator('#lab-play').click();assert.match(await page.locator('#chapter').textContent(),/GRID LAB/);
   const playAction=async name=>{if(width<500)await page.locator('[data-action='+name+']').tap();else{await page.locator('#fw-main-content').focus();await page.keyboard.press({up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',wait:'q',potion:'p'}[name]);}};
   for(const a of customRoute)await playAction(a);
   assert.match(await page.locator('#result-title').textContent(),/LAB CLEAR/);
   assert.equal(await page.locator('#next-stage').isHidden(),true);
   assert.deepEqual(await page.evaluate(()=>({runs:localStorage.getItem('fw-grid-signal-run-v2'),selected:localStorage.getItem('fw-grid-selected-stage-v1'),legacy:localStorage.getItem('fw-grid-expedition-v1')})),campaignBefore);
   await page.locator('#back-editor').click();assert.equal(await page.locator('#grid-lab').isVisible(),true);
   // Objects are restricted by free board cells, not the former four type-specific caps.
   const dense={schema:1,rows:['#############','#S.........E#','#############',...Array.from({length:9},(_,i)=>'#'+(i<3?'PPPPPPPPPPP':i<6?'TTTTTTTTTTT':i===6?'MMMMMMMMMMM':i===7?'LLLLLLLLLLL':'VVVVVVVVVVV')+'#'),'#############'],turnLimit:180,startHp:5,startPotions:0};
   await page.locator('#lab-json').fill(JSON.stringify(dense));await page.locator('#lab-import').click();
   assert.match(await page.locator('#lab-status').textContent(),/가져오기 완료/);
   for(const [symbol,count] of [['P',33],['T',33],['M',11],['L',11],['V',11]])assert.equal(await page.locator('#lab-board [data-symbol='+symbol+']').count(),count);
   // Add another potion manually above the old cap and export the exact edit.
   await page.locator('#lab-palette [data-palette=P]').click();
   await page.locator('#lab-board button').nth(15).click();
   await page.locator('#lab-export').click();const denseEdited=JSON.parse(await page.locator('#lab-json').inputValue());
   assert.equal(denseEdited.rows[1][2],'P');assert.equal(denseEdited.rows.join('').split('P').length-1,34);
   await page.locator('#lab-validate').click();await page.waitForFunction(()=>document.querySelector('#lab-status').textContent.includes('클리어 검증 완료'),{},{timeout:26000});
   await page.locator('#lab-play').click();assert.match(await page.locator('#chapter').textContent(),/GRID LAB/);
   assert.equal(await page.locator('.tile').count(),169);assert.ok(await page.locator('.tile.foe').count()>3);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   for(let step=0;step<10;step++)await playAction('right');
   assert.match(await page.locator('#result-title').textContent(),/LAB CLEAR/);
   assert.match(await page.locator('#potion').textContent(),/×1/);
   await page.locator('#back-editor').click();assert.equal(await page.locator('#lab-board [data-symbol=P]').count(),34);
   await page.locator('#mode-boss').click();assert.match(await page.locator('#chapter').textContent(),/BOSS CHALLENGE/);
   assert.equal(await page.locator('#stage-select option').count(),3);assert.ok(await page.locator('.tile.boss').count());
   for(const a of bossRoute)await playAction(a);
   assert.match(await page.locator('#result-title').textContent(),/BOSS CLEAR/);
   assert.ok(await page.evaluate(key=>JSON.parse(localStorage.getItem(key))['0'],BOSS_KEY));
   await page.locator('#next-stage').click();assert.match(await page.locator('#stage').textContent(),/CHARGER/);
   // Signal decoy is a fourth isolated mode with actual place-target controls.
   const bossBefore=await page.evaluate(key=>localStorage.getItem(key),BOSS_KEY);
   await page.locator('#mode-decoy').click();assert.match(await page.locator('#chapter').textContent(),/SIGNAL DECOY/);
   assert.equal(await page.locator('#stage-select option').count(),6);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.match(await page.locator('#decoy-supply').textContent(),/미끼 ×1/);
   const aim=async()=>{if(width<500)await page.locator('#decoy-aim').tap();else{await page.locator('#fw-main-content').focus();await page.keyboard.press('f')}};
   await aim();assert.ok(await page.locator('.tile.decoy-target').count()>0);
   if(width===1280)await page.keyboard.press('Escape');else await page.locator('#decoy-aim').tap();
   assert.equal(await page.locator('.tile.decoy-target').count(),0);
   const playDecoy=async a=>{
    if(typeof a==='object'){
     const before=await page.locator('#turns').textContent();
     await aim();assert.equal(await page.locator('.tile[data-tile="'+a.tile+'"]').getAttribute('tabindex'),'0');
     const cell=page.locator('.tile[data-tile="'+a.tile+'"]');assert.match(await cell.getAttribute('class'),/decoy-target/);
     if(width<500)await cell.tap();else{await cell.focus();await page.keyboard.press('Enter')}
     assert.equal(await page.locator('#turns').textContent(),before);
     assert.match(await page.locator('#decoy-supply').textContent(),/유인 3턴/);
     assert.equal(await page.locator('.tile.decoy-live').count(),1);
     assert.equal(await page.locator('#decoy-aim').isDisabled(),true);
    }else await playAction(a);
   };
   for(const a of decoySolutions[0])await playDecoy(a);
   assert.match(await page.locator('#result-title').textContent(),/DECOY CLEAR/);
   assert.equal(await page.locator('.tile.decoy-live').count(),0);
   assert.match(await page.locator('#best-steps').textContent(),/최고 기록/);
   assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('fw-grid-decoy-runs-v1'))['0']));
   await page.locator('#next-stage').click();assert.equal(await page.locator('#stage-select').inputValue(),'1');
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('.tile.player').waitFor();
   assert.match(await page.locator('#chapter').textContent(),/SIGNAL DECOY/);assert.equal(await page.locator('#stage-select').inputValue(),'1');
   await page.locator('#stage-select').selectOption('2');
   for(const a of decoySolutions[2])await playDecoy(a);
   assert.match(await page.locator('#result-title').textContent(),/DECOY CLEAR/);assert.equal(await page.locator('#hp').textContent(),'5 / 5');
   assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('fw-grid-decoy-runs-v1'))['2']));
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),BOSS_KEY),bossBefore);
   assert.deepEqual(await page.evaluate(()=>({runs:localStorage.getItem('fw-grid-signal-run-v2'),selected:localStorage.getItem('fw-grid-selected-stage-v1'),legacy:localStorage.getItem('fw-grid-expedition-v1')})),campaignBefore);
   await page.locator('#mode-campaign').click();assert.equal(await page.locator('#stage-select').inputValue(),'2');
   assert.deepEqual(await page.evaluate(()=>({runs:localStorage.getItem('fw-grid-signal-run-v2'),selected:localStorage.getItem('fw-grid-selected-stage-v1'),legacy:localStorage.getItem('fw-grid-expedition-v1')})),campaignBefore);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('.tile.player').waitFor();assert.equal(await page.locator('#stage-select').inputValue(),'2');
   if(process.env.GRID_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.GRID_SCREENSHOT_DIR,'grid-'+width+'.png'),fullPage:true});
   assert.deepEqual(errors,[]);
   await context.close();
   console.log('PASS '+width+'px: failure, reset, real controls, full clear, record, legacy unlock and reload, custom proof, bosses and decoy isolation');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
