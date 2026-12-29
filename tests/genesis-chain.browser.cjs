'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');const root=path.resolve(__dirname,'..'),base='https://semicolonxss.github.io/Formwheel/',mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const solutions=JSON.parse(fs.readFileSync(path.join(root,'tests','grid-solutions.json')));
const keys={U:'ArrowUp',D:'ArrowDown',L:'ArrowLeft',R:'ArrowRight',W:'q',P:'p'},acts={U:'up',D:'down',L:'left',R:'right',W:'wait',P:'potion'};
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox']}:{})});
try{for(const width of [320,390,1280]){
 const c=await browser.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block',acceptDownloads:true});
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(req.method()!=='GET'||!u.href.startsWith(base))return r.abort();const f=path.resolve(root,decodeURIComponent(u.pathname.slice('/Formwheel/'.length))||'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});return r.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await c.addInitScript(()=>{try{Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true})}catch{}});const p=await c.newPage();await p.goto(base+'genesis.html');
 await p.locator('input[name=length][value="5"]').check();assert.match(await p.locator('#genesis-route').textContent(),/FORM PARKING/);
 await p.getByRole('button',{name:'도전 시작'}).click();await p.waitForURL(base+'optical-chaos.html?genesis=1');await p.waitForFunction(()=>!!window.FormGenesis);
 // Optical/rhythm completion hooks are tested inside the isolated fixture; no
 // live Firebase visits, no fake production records.
 await p.evaluate(()=>FormGenesis.optical(1,false));await p.locator('[data-genesis-next]').click();await p.waitForURL(base+'polyrhythm.html?genesis=1');
 await p.waitForFunction(()=>!!FormGenesis.rhythm());await p.locator('#start').click();assert.equal(await p.locator('#lives').textContent(),'❤️'.repeat(7));
 await p.evaluate(()=>FormGenesis.finish(10,true));await p.locator('[data-genesis-next]').click();await p.waitForURL(base+'grid.html?genesis=1');await p.locator('.tile.player').waitFor();
 assert.match(await p.locator('#chapter').textContent(),/GENESIS/);assert.ok(await p.locator('#mode-boss').isDisabled());
 // Actual deterministic GRID clear route and real game completion hook.
 for(const a of solutions[0]){if(width<500)await p.locator('[data-action='+acts[a]+']').tap();else{await p.locator('#fw-main-content').focus();await p.keyboard.press(keys[a]);}}
 await p.locator('[data-genesis-next]').waitFor();assert.equal(await p.evaluate(()=>FormGenesis.read().stage),'orbit');
 assert.equal(await p.evaluate(()=>localStorage.getItem('fw-grid-signal-run-v2')),null);
 await p.locator('[data-fw-result-card]').getByRole('button',{name:'🖼️ 기록 이미지 저장/공유',exact:true}).waitFor();
 // Record card is rendered from the actual GRID clear and is an actual PNG.
 const download=p.waitForEvent('download');await p.locator('[data-fw-result-card]').getByRole('button',{name:'🖼️ 기록 이미지 저장/공유',exact:true}).click();const d=await download,fp=await d.path();assert.equal(fs.readFileSync(fp).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 await p.locator('[data-genesis-next]').click();await p.waitForURL(base+'dual-orbit.html?genesis=1');await p.waitForFunction(()=>window.FormGenesis?.current('orbit'));assert.ok(await p.locator('#level').isDisabled());assert.ok(await p.locator('#racePanel').isHidden());
 // Exercise the same completion API that a real orbit finish invokes.
 await p.evaluate(()=>FormGenesis.complete('orbit',{metric:3000,clean:true}));await p.locator('[data-genesis-next]').click();await p.waitForURL(base+'parking.html?genesis=1');await p.waitForFunction(()=>!!window.FormGenesis?.current('parking'));assert.equal(await p.locator('#mode').inputValue(),'stage');assert.ok(await p.locator('#mode').isDisabled());assert.equal(await p.locator('#stage').inputValue(),'0');
 await p.evaluate(()=>{FormGenesis.complete('parking',{metric:14,clean:true});document.getElementById('result').hidden=false});await p.locator('[data-genesis-next]').click();await p.waitForURL(base+'genesis.html?genesis=1');assert.match(await p.locator('#genesis-result').textContent(),/CLEAR/);assert.equal(await p.evaluate(()=>FormGenesis.read().steps.length),5);
 await c.close();console.log('PASS GENESIS extended chain / real GRID result PNG / '+width)}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
