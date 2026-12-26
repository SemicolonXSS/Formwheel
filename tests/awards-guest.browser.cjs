const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const authMock=`
 const state=JSON.parse(localStorage.getItem('awards-test-user')||'null');
 const wrap=u=>u&&({...u,getIdTokenResult:async()=>({claims:{}})});
 const auth={currentUser:wrap(state)},listeners=new Set();
 function publish(u){auth.currentUser=wrap(u);localStorage.setItem('awards-test-user',JSON.stringify(u));for(const f of listeners)f(auth.currentUser);return {user:auth.currentUser}}
 export const getAuth=()=>auth;
 export const onIdTokenChanged=(a,fn)=>{listeners.add(fn);queueMicrotask(()=>fn(auth.currentUser));return()=>listeners.delete(fn)};
 export const GoogleAuthProvider=class {};
 export const browserLocalPersistence={};
 export const setPersistence=async()=>{};
 export const signInAnonymously=async()=>publish({uid:'guest-uid',isAnonymous:true});
 export const signInWithPopup=async()=>{localStorage.setItem('awards-test-direct-login','yes');return publish({uid:'member-uid',displayName:'Member',isAnonymous:false})};
 export const linkWithPopup=async(u)=>{if(localStorage.getItem('awards-test-conflict')==='yes')throw Object.assign(new Error('existing'),{code:'auth/credential-already-in-use'});return publish({uid:u.uid,isAnonymous:false,displayName:'Linked'})};
 export const signOut=async()=>publish(null);
`;
const dbMock=`
 const subscriptions=new Map(),prefix='awards-test-ballot:';
 export const getDatabase=()=>({});
 export const ref=(d,p)=>p;
 const values=p=>p==='.info/connected'?true:p==='.info/serverTimeOffset'?Number(localStorage.getItem('awards-test-offset')||0):(JSON.parse(localStorage.getItem(prefix+p)||'null'));
 export const onValue=(p,fn)=>{const set=subscriptions.get(p)||new Set;set.add(fn);subscriptions.set(p,set);queueMicrotask(()=>fn({val:()=>values(p)}));return()=>set.delete(fn)};
 export const get=async p=>({val:()=>values(p)});
 export const set=async(p,v)=>{localStorage.setItem(prefix+p,JSON.stringify(v));for(const f of subscriptions.get(p)||[])f({val:()=>v});};
 export const serverTimestamp=()=>Date.now();
`;
const testNow=Date.parse('2026-12-27T03:00:00Z');
(async()=>{
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://local').pathname;
  const file=path.resolve(root,'.'+pathname);
  if(!file.startsWith(root+'/')||!fs.existsSync(file)){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Content-Type':/\.m?js$/.test(file)?'text/javascript':file.endsWith('.html')?'text/html; charset=utf-8':'image/svg+xml'});
  res.end(fs.readFileSync(file))
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.FORMWHEEL_CHROMIUM||undefined,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port+'/awards.html';
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:800}});
   await context.addInitScript(({timestamp})=>{if(!localStorage.getItem('awards-test-offset'))localStorage.setItem('awards-test-offset',String(timestamp-Date.now()))},{timestamp:testNow});
   await context.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.hostname==='127.0.0.1')return route.continue();
    const mock=u.pathname.endsWith('firebase-auth.js')?authMock:u.pathname.endsWith('firebase-database.js')?dbMock:u.pathname.endsWith('firebase-app.js')?'export const initializeApp=()=>({});export const getApps=()=>[];':null;
    if(u.hostname==='www.gstatic.com'&&mock!==null)return route.fulfill({body:mock,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}});
    return route.abort();
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);await page.waitForFunction(()=>!document.querySelector('#guest').disabled);
   assert.equal(await page.locator('.candidate').count(),84);
   assert.equal(await page.locator('#login').isVisible(),true);
   assert.equal(await page.locator('#account').innerText(),'게스트 참여 또는 Google 로그인을 선택하세요.');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.locator('#search').fill('주차');assert.equal(await page.locator('.candidate').count(),1);
   await page.locator('#search').fill('');
   await page.locator('#category').selectOption('create');
   assert((await page.locator('.candidate').count())<84);
   await page.locator('#category').selectOption('all');
   if(width===1280){
    await page.locator('#login').click();await page.waitForFunction(()=>document.querySelector('#account').textContent.includes('Member'));
    await page.locator('input[value=parking]').check();await page.locator('#submit').click();
    await page.waitForFunction(()=>document.querySelector('#submit').textContent==='투표 완료');
    assert.equal(await page.locator('#logout').isDisabled(),true);
    await page.reload();await page.waitForFunction(()=>document.querySelector('input[value=parking]')?.checked);
    assert.equal(await page.locator('#submit').isDisabled(),true);
   }else{
    await page.locator('#guest').click();await page.waitForFunction(()=>document.querySelector('#account').textContent.includes('게스트 참여 중'));
    await page.locator('input[value=parking]').check();await page.locator('#submit').click();
    await page.waitForFunction(()=>document.querySelector('#submit').textContent==='투표 완료');
    await page.reload();await page.waitForFunction(()=>document.querySelector('input[value=parking]')?.checked);
    await page.locator('input[value=piano]').check();assert.equal(await page.locator('#submit').innerText(),'투표 변경');
    await page.locator('#submit').click();await page.waitForFunction(()=>document.querySelector('#submit').textContent==='투표 완료');
    await page.evaluate(()=>localStorage.setItem('awards-test-conflict','yes'));await page.locator('#login').click();
    await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('전환하지 않습니다'));
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('awards-test-user')).uid),'guest-uid');
    assert.equal(await page.evaluate(()=>localStorage.getItem('awards-test-direct-login')),null);
    await page.evaluate(()=>localStorage.removeItem('awards-test-conflict'));await page.locator('#login').click();
    await page.waitForFunction(()=>document.querySelector('#account').textContent.includes('Linked'));
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('awards-test-user')).uid),'guest-uid');
    await page.waitForFunction(()=>document.querySelector('input[value=piano]')?.checked);
    assert.equal(await page.locator('#submit').isDisabled(),true);
   }
   assert.equal(await page.locator('#allResults').isVisible(),false);
   await page.evaluate(()=>localStorage.setItem('awards-test-offset',String(Date.parse('2027-01-01T00:01:00+09:00')-Date.now())));
   await page.reload();await page.waitForFunction(()=>document.querySelector('#phase').textContent.includes('마감'));
   assert.equal(await page.locator('#submit').isDisabled(),true);
   assert.equal(await page.locator('#guest').isVisible(),false);
   assert.deepEqual(errors,[]);
   console.log('PASS AWARDS UI '+width+'px: candidate filters, vote/reload, account flow, closed');
   await context.close();
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
