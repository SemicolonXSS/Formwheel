'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const files=new Set(['parking-editor.html','assets/parking-editor.mjs','assets/parking-solver-worker.mjs','shared/parking-core.mjs','shared/parking-solver.mjs','shared/parking-editor-core.mjs','shared/parking-player-proof.mjs','workshop/gallery.html','workshop/gallery.js']);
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
   await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.hostname==='127.0.0.1'){
     if(u.pathname.endsWith('/parking-solver-worker.mjs'))return route.fulfill({contentType:'text/javascript',body:'self.onmessage=()=>self.postMessage({visited:25,canContinue:false});'});
     return route.continue();
    }
    // Isolated gallery fixture: authenticated user + captured write, never contact production.
    if(u.hostname==='www.gstatic.com'){
     const fixture=u.pathname.endsWith('/firebase-app.js')?'export const initializeApp=()=>({}),getApps=()=>[];':u.pathname.endsWith('/firebase-auth.js')?'const u={uid:"test-user"};export const getAuth=()=>({currentUser:u}),onAuthStateChanged=(a,f)=>f(u),GoogleAuthProvider=class{},signInWithPopup=()=>{},signInWithRedirect=()=>{},signOut=()=>{};':u.pathname.endsWith('/firebase-database.js')?'export const getDatabase=()=>({}),ref=(d,p)=>p,push=p=>p+"/test-id",set=async(p,data)=>{window.testGallerySubmission={p,data}},get=async()=>({val:()=>({})}),query=(...a)=>a,orderByChild=x=>x,limitToLast=x=>x,runTransaction=async()=>({committed:false});export const onValue=(p,cb)=>{let active=true;get(p).then(s=>{if(active)cb(s)});return ()=>{active=false}};':null;
     if(fixture)return route.fulfill({contentType:'text/javascript',body:fixture});
    }
    return route.abort();
   });
   await context.addInitScript(()=>localStorage.setItem('fw:parking:records:v1','{"retained":1}'));
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.clock.install({time:new Date('2026-12-29T00:00:00Z')});
   await page.goto(url);await page.waitForFunction(()=>document.getElementById('mapInfo').textContent.includes('벽 4'));
   const fixture={version:1,name:'직접 클리어',vehicle:0,start:[400,420,-90],target:[400,340,-90],walls:width===1280?Array.from({length:160},(_,i)=>[100+(i%8)*12.01,110+Math.floor(i/8)*12,10,10,0]):[]};
   await page.locator('#json').fill(JSON.stringify(fixture));await page.locator('#import').click();
   assert.ok(await page.locator('#demo').isDisabled());
   await page.locator('#publishMap').click();assert.match(await page.locator('#shareStatus').textContent(),/검증을 통과/);
   await page.locator('#validate').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('첫 탐색 방식 종료'));await page.locator('#play').click();assert.ok(await page.locator('#publishClear').isHidden());
   const press=async(name,key,ms)=>{
    if(mobile){const b=page.locator('[data-input="'+name+'"]');await b.scrollIntoViewIfNeeded();const box=await b.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.clock.runFor(ms);await page.mouse.up();}
    else {await page.keyboard.down(key);await page.clock.runFor(ms);await page.keyboard.up(key);}
   };
   // Same real controller events and rendering callback; advance a deterministic clock in Chromium.
   await press('gas','ArrowUp',1040);
   await press('brake','ArrowDown',1250);
   await page.clock.runFor(350);
   assert.match(await page.locator('#status').textContent(),/직접 플레이 검증 통과/,'human proof on '+width);
   assert.ok(await page.locator('#publishClear').isVisible());
   if(width===390){
   await page.locator('#edit').click();
   assert.equal(await page.locator('#demo').isEnabled(),true);
   assert.match(await page.locator('#proofInfo').textContent(),/직접 플레이 검증 완료/);
   await page.locator('#demo').click();await page.clock.runFor(4000);
   assert.match(await page.locator('#status').textContent(),/주차 성공/);
   assert.ok(await page.locator('#publishClear').isVisible());
   }
   assert.equal(await page.evaluate(()=>localStorage.getItem('fw:parking:records:v1')),'{"retained":1}');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   // Valid human route now opens ordinary gallery review, not a direct publication.
   await page.locator('#publishClear').click();await page.waitForURL(/\/workshop\/gallery\.html\?category=Parking#parking=v[13]\./);
   await page.waitForFunction(()=>document.querySelector('[name=title]').value==='직접 클리어');
   assert.equal(await page.locator('[name=type]').inputValue(),'Parking');
   assert.match(await page.locator('[name=url]').inputValue(),/parking-editor\.html#map=v[13]\./);
   await page.locator('[name=author]').fill('test');
   await page.locator('#send').click();await page.waitForFunction(()=>window.testGallerySubmission);
   const submitted=await page.evaluate(()=>window.testGallerySubmission);
   assert.equal(submitted.p,'workshopGallery/submissions/test-user/test-id');
   assert.equal(submitted.data.type,'Parking');if(width===1280)assert.match(submitted.data.url,/#map=v3\./);assert.equal(submitted.data.title,'직접 클리어');assert.match(await page.locator('#submitStatus').textContent(),/검토 요청 완료/);
   await page.goto(url);await page.waitForFunction(()=>document.getElementById('mapInfo').textContent.includes('벽 4'));
   assert.ok(await page.locator('#demo').isDisabled()); // proof cannot be carried across reload/map
   assert.deepEqual(errors,[]);
   console.log('PASS player proof/replay/gallery gate '+width+'px');
   await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
