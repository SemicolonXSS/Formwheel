'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),baseline=process.env.FORMWHEEL_AUDIT_BASELINE;
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const makerKey='formwheel.maker.games.v1',questKey='fw:quest:daily:v1',historyKey='fw:quest:history:v1',labKey='fw-daily-experiments-v1';
function fileFor(u){const rel=new URL(u).pathname.replace(/^\/Formwheel\//,'');let f=path.resolve(root,rel);if(!f.startsWith(root+path.sep))return null;if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(baseline){const old=path.join(baseline,path.relative(root,f));if(fs.existsSync(old)&&fs.statSync(old).isFile())f=old}return fs.existsSync(f)&&fs.statSync(f).isFile()?f:null}
const server=http.createServer((req,res)=>{const f=fileFor(new URL(req.url,'http://localhost'));if(!f){res.writeHead(404);return res.end()}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));});
const mockAuth=`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(auth.currentUser))};
 window.__questSetUser=uid=>{auth.currentUser=uid?{uid,isAnonymous:false}:null;for(const cb of listeners)cb(auth.currentUser)};
`;
const mockFunctions=`
 window.__questPending=[];
 export const getFunctions=()=>({});
 export const httpsCallable=(f,name)=>()=>new Promise((resolve,reject)=>window.__questPending.push({name,resolve:data=>resolve({data}),reject}));
`;
const game=()=>({version:1,title:'보존할 게임',genre:'maze',grid:Array.from({length:96},(_,i)=>i===73?'start':i===22?'goal':'empty'),events:[]});
let browser,base,failed=0,passed=0;
async function scenario(name,fn){try{await fn();passed++;console.log('PASS '+name)}catch(e){failed++;console.log('FAIL '+name+': '+e.message)}}
async function withPage(file,width,init,fn,auth=false){
 const context=await browser.newContext({viewport:{width,height:800},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block'});
 try{
  if(init)await context.addInitScript(init);
  await context.route('**/*',route=>{const u=route.request().url();if(u.startsWith(base))return route.continue();if(u.startsWith('https://semicolonxss.github.io/Formwheel/')){const f=fileFor(u);if(f)return route.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'})}
    if(auth&&u.startsWith('https://www.gstatic.com/firebasejs/')){const mock=u.endsWith('firebase-app.js')?'export const getApps=()=>[];export const initializeApp=()=>({});':u.endsWith('firebase-auth.js')?mockAuth:u.endsWith('firebase-functions.js')?mockFunctions:null;if(mock!==null)return route.fulfill({body:mock,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})}return route.abort()});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.type()==='prompt'?d.accept('new-game'):d.accept());
  await page.goto(base+file+'?utm_source=chatgpt',{waitUntil:'domcontentloaded'});
  await fn(page,errors);
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port+'/Formwheel/';
 browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{}),args:['--no-sandbox']});
 for(const width of [320,390,1280]){
  await scenario('Maker '+width+'px no horizontal overflow and edit-mode movement hidden',()=>withPage('maker/index.html',width,null,async p=>{
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),true);
   assert.equal(await p.locator('#move').isVisible(),false);await p.locator('#toggle').click();assert.equal(await p.locator('#move').isVisible(),true);await p.locator('#toggle').click();assert.equal(await p.locator('#move').isVisible(),false);
  }));
 }
 await scenario('Maker damaged library cannot be overwritten',()=>withPage('maker/index.html',390,()=>localStorage.setItem('formwheel.maker.games.v1','{broken'),async p=>{
  await p.locator('#save').click();assert.equal(await p.evaluate(k=>localStorage.getItem(k),makerKey),'{broken');assert.match(await p.locator('#message').innerText(),/보존|저장할 수 없어/);
 }));
 await scenario('Maker malformed entry is preserved while other valid works can be saved',()=>withPage('maker/index.html',390,()=>localStorage.setItem('formwheel.maker.games.v1','{"bad":null}'),async(p,errors)=>{
  await p.locator('#save').click();const items=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),makerKey);assert.equal(items.bad,null);assert.ok(items['new-game']);assert.match(await p.locator('#library').innerText(),/원본 보존/);assert.deepEqual(errors,[]);
 }));
 await scenario('Maker cannot retain invisible platform tool after genre change',()=>withPage('maker/index.html',390,null,async p=>{
  await p.locator('#genre').selectOption('platform');await p.locator('#tools button').filter({hasText:'발판'}).click();await p.locator('#genre').selectOption('maze');
  assert.equal(await p.locator('#tools .active').count(),1);
  await p.locator('#board .cell').first().click();assert.equal(await p.locator('#board .cell').first().evaluate(e=>e.classList.contains('platform')),false);
 }));
 await scenario('Maker platform controls do not consume title text entry',()=>withPage('maker/index.html',390,null,async p=>{
  await p.locator('#genre').selectOption('platform');await p.locator('#toggle').click();
  await p.locator('#title').fill('test');await p.locator('#title').press('End');await p.locator('#title').press('a');assert.equal(await p.locator('#title').inputValue(),'testa');
 }));
 await scenario('Maker import rejects inherited prototype names and preserves existing map',()=>withPage('maker/index.html',390,null,async p=>{
  const bad=game();bad.grid[0]='toString';bad.title='invalid import';
  await p.locator('#import').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bad))});
  await p.waitForTimeout(100);assert.notEqual(await p.locator('#title').inputValue(),'invalid import');assert.match(await p.locator('#message').innerText(),/올바르지/);
 }));
 await scenario('Quest storage access denied still renders three missions and visible warning',()=>withPage('quest.html',390,()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('storage disabled','SecurityError')}}),async p=>{
  assert.equal(await p.locator('#tasks .task').count(),3);assert.match(await p.locator('#status').innerText(),/저장/);
 }));
 await scenario('Quest malformed daily baseline and history do not crash or overwrite',()=>withPage('quest.html',390,()=>{
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  localStorage.setItem('fw:quest:daily:v1',JSON.stringify({day}));localStorage.setItem('fw:quest:history:v1','{broken');
 },async p=>{assert.equal(await p.locator('#tasks .task').count(),3);assert.match(await p.locator('#status').innerText(),/저장/);assert.equal(await p.evaluate(k=>localStorage.getItem(k),historyKey),'{broken');assert.equal(await p.evaluate(k=>Object.hasOwn(JSON.parse(localStorage.getItem(k)),'baseline'),questKey),false)}));
 await scenario('Quest late account status and claim responses cannot expose another user XP',()=>withPage('quest.html',390,null,async p=>{
  await p.waitForFunction(()=>typeof window.__questSetUser==='function');
  await p.evaluate(()=>{window.__questSetUser('A');window.__questSetUser('B');});
  await p.waitForFunction(()=>window.__questPending.length===2);
  await p.evaluate(()=>window.__questPending[0].resolve({xp:901,claimedToday:false}));await p.waitForTimeout(60);
  assert.notEqual(await p.locator('#xp').innerText(),'901 XP');assert.equal(await p.locator('#claim-xp').isDisabled(),true);
  await p.evaluate(()=>window.__questPending[1].resolve({xp:12,claimedToday:false}));await p.waitForFunction(()=>document.querySelector('#xp').textContent==='12 XP');await p.locator('#claim-xp').click();
  await p.waitForFunction(()=>window.__questPending.length===3);
  await p.evaluate(()=>{window.__questSetUser('C');window.__questPending[2].resolve({xp:22,awarded:true})});await p.waitForTimeout(60);
  assert.notEqual(await p.locator('#xp').innerText(),'22 XP');await p.evaluate(()=>window.__questPending[3].resolve({xp:31,claimedToday:false}));await p.waitForFunction(()=>document.querySelector('#xp').textContent==='31 XP');
 },true));
 async function finishLab(p){
  await p.locator('#de-mode').selectOption('reverse');await p.locator('#de-start').click();
  for(let i=0;i<5;i++){await p.waitForFunction(()=>document.querySelector('#de-options button:not([disabled])'));await p.locator('#de-options button:not([disabled])').first().click()}
  await p.waitForFunction(()=>document.querySelector('#de-cue').textContent.includes('실험 완료'));
 }
 await scenario('Random Lab corrupt daily record is preserved and failed save clearly displayed',()=>withPage('random-lab.html',390,()=>localStorage.setItem('fw-daily-experiments-v1','broken'),async p=>{
  await finishLab(p);assert.equal(await p.evaluate(k=>localStorage.getItem(k),labKey),'broken');assert.match(await p.locator('#de-status').innerText(),/저장 실패/);
 }));
 await scenario('Random Lab save preserves records added in another tab after load',()=>withPage('random-lab.html',390,null,async p=>{
  await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({'2026-10-10|1|reverse':80})),labKey);await finishLab(p);
  const result=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),labKey);
  assert.equal(result['2026-10-10|1|reverse'],80);assert.equal(Object.keys(result).length,2);assert.match(await p.locator('#de-status').innerText(),/저장 완료/);
 }));
 await scenario('Random Lab arcade corrupt best score cannot be overwritten',()=>withPage('random-lab.html',390,()=>localStorage.setItem('fw-random-lab-best','broken'),async p=>{
  await p.clock.install();await p.locator('#start').click();await p.locator('#target').click();await p.clock.fastForward(10001);
  assert.equal(await p.evaluate(()=>localStorage.getItem('fw-random-lab-best')),'broken');assert.match(await p.locator('#score').innerText(),/저장 실패/);
 }));
 await scenario('Random Lab arcade preserves a higher score saved by another tab',()=>withPage('random-lab.html',390,null,async p=>{
  await p.clock.install();await p.locator('#start').click();await p.locator('#target').click();
  await p.evaluate(()=>localStorage.setItem('fw-random-lab-best','100'));await p.clock.fastForward(10001);
  assert.equal(await p.evaluate(()=>localStorage.getItem('fw-random-lab-best')),'100');assert.match(await p.locator('#score').innerText(),/최고 100점/);
 }));
 await browser.close();server.close();
 console.log(passed+' passed, '+failed+' failed');if(failed)process.exitCode=1;
})().catch(async e=>{console.error(e);await browser?.close();server.close();process.exitCode=1});
