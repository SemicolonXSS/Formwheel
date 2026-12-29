'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const files=new Set(['parking-editor.html','assets/parking-editor.mjs','assets/parking-solver-worker.mjs','shared/parking-core.mjs','shared/parking-solver.mjs','shared/parking-editor-core.mjs','shared/parking-player-proof.mjs','workshop/gallery.html']);
const server=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.replace(/^\/Formwheel\//,'');
 if(!files.has(file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8');res.end(fs.readFileSync(path.join(root,file)));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/Formwheel/parking-editor.html';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 try{
  for(const width of [320,390,1280]){
   const mobile=width<500;
   const context=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile});
   await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
   await context.addInitScript(()=>localStorage.setItem('fw:parking:records:v1','{"retained":1}'));
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.clock.install({time:new Date('2026-12-29T00:00:00Z')});
   await page.goto(url);await page.waitForFunction(()=>document.getElementById('mapInfo').textContent.includes('벽 4'));
   const fixture={version:1,name:'직접 클리어',vehicle:0,start:[400,420,-90],target:[400,340,-90],walls:[]};
   await page.locator('#json').fill(JSON.stringify(fixture));await page.locator('#import').click();
   assert.ok(await page.locator('#demo').isDisabled());
   await page.locator('#publishMap').click();assert.match(await page.locator('#shareStatus').textContent(),/검증을 통과/);
   await page.locator('#play').click();
   const press=async(name,key,ms)=>{
    if(mobile){const b=page.locator('[data-input="'+name+'"]');await b.scrollIntoViewIfNeeded();const box=await b.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.clock.runFor(ms);await page.mouse.up();}
    else {await page.keyboard.down(key);await page.clock.runFor(ms);await page.keyboard.up(key);}
   };
   // Same real controller events and rendering callback; advance a deterministic clock in Chromium.
   await press('gas','ArrowUp',1040);
   await press('brake','ArrowDown',1250);
   await page.clock.runFor(350);
   assert.match(await page.locator('#status').textContent(),/직접 플레이 검증 통과/,'human proof on '+width);
   await page.locator('#edit').click();
   assert.equal(await page.locator('#demo').isEnabled(),true);
   assert.match(await page.locator('#proofInfo').textContent(),/직접 플레이 검증 완료/);
   await page.locator('#demo').click();await page.clock.runFor(4000);
   assert.match(await page.locator('#status').textContent(),/주차 성공/);
   await page.locator('#edit').click();
   assert.equal(await page.evaluate(()=>localStorage.getItem('fw:parking:records:v1')),'{"retained":1}');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   // Valid human route now opens ordinary gallery review, not a direct publication.
   await page.locator('#publishMap').click();await page.waitForURL(/\/workshop\/gallery\.html\?category=Parking#parking=v1\./);
   await page.goto(url);await page.waitForFunction(()=>document.getElementById('mapInfo').textContent.includes('벽 4'));
   assert.ok(await page.locator('#demo').isDisabled()); // proof cannot be carried across reload/map
   assert.deepEqual(errors,[]);
   console.log('PASS player proof/replay/gallery gate '+width+'px');
   await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
