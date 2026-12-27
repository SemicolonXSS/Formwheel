'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const now=Date.now(),d=86400000;
const registration=Object.fromEntries(Array.from({length:16},(_,i)=>["registered-"+i,{email:"signup-"+i+"@example.test",verified:i!==15,createdAt:now-i*1000,checkedAt:now}]));
const visitors={memberOne:{accountType:'account',firstSeen:now-20*d,lastVisitAt:now-20*d,visitCount:1,totalMs:0},memberRepeat:{accountType:'account',firstSeen:now-9*d,lastVisitAt:now,visitCount:3,totalMs:60000},guestRepeat:{accountType:'guest',firstSeen:now-8*d,lastVisitAt:now,visitCount:2,totalMs:1000},legacyRepeat:{firstSeen:now-5*d,lastVisitAt:now,visitCount:2,totalMs:3000},...Object.fromEntries(Array.from({length:18},(_,i)=>['guest'+i,{accountType:'guest',firstSeen:now-i*d,lastVisitAt:now-i*d,visitCount:1,totalMs:0}]))};
const server=http.createServer((req,res)=>{const parsed=new URL(req.url,'http://localhost');if(!parsed.pathname.startsWith('/Formwheel/')){res.writeHead(404);return res.end()}let file=path.resolve(root,decodeURIComponent(parsed.pathname.slice('/Formwheel/'.length)));if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(404);return res.end()}if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file))});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});
 try{
  for(const [width,admin,owner] of [[320,true,true],[390,true,true],[1280,true,true],[390,true,false],[390,false,false]]){
   const context=await browser.newContext({viewport:{width,height:840},serviceWorkers:'block',acceptDownloads:true});
   await context.route('**/*',async route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();if(url.includes('www.gstatic.com/firebasejs/10.14.1/firebase-app.js'))return route.fulfill({contentType:'text/javascript',body:'export const initializeApp=()=>({name:"[DEFAULT]"}),getApps=()=>[];'});if(url.includes('www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'))return route.fulfill({contentType:'text/javascript',body:'const user={uid:"fixture-owner",isAnonymous:'+(!admin)+',email:'+JSON.stringify(owner?'not404spam@gmail.com':'other@example.test')+',emailVerified:true};const auth={currentUser:user};export const getAuth=()=>auth,onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(user),0);return()=>{}},getIdTokenResult=async()=>({claims:{admin:'+admin+'}}),signInAnonymously=async()=>({user});'});if(url.includes('www.gstatic.com/firebasejs/10.14.1/firebase-database.js'))return route.fulfill({contentType:'text/javascript',body:'const records='+JSON.stringify(visitors)+',registration='+JSON.stringify(registration)+',stamp='+now+';export const getDatabase=()=>({}),ref=(_db,p)=>p,onValue=(p,cb)=>{if(p==="formwheelV2/visitorStats/uniqueVisitors")window.detailReads=(window.detailReads||0)+1;setTimeout(()=>cb({val:()=>p==="formwheelV2/visitorStats/uniqueVisitors"?records:p.endsWith("/total")?{count:22}:p.endsWith("/analytics")?{schema:1,total:22,returning:3}:p.endsWith("/live")?{count:1,updatedAt:Date.now()}:p.endsWith("livePeak")?{count:1}:p===".info/connected"?false:{}}),0);return()=>{}},onDisconnect=()=>({remove:async()=>{},cancel:async()=>{}}),set=async()=>{},remove=async()=>{},serverTimestamp=()=>Date.now(),runTransaction=async()=>({committed:false,snapshot:{val:()=>null}}),get=async p=>{if(p.endsWith("/registeredSummary")){window.registrationReads=(window.registrationReads||0)+1;return {val:()=>({updatedAt:stamp,count:16,pageSize:15})}}if(p.includes("/registeredPages/p")){window.registrationReads=(window.registrationReads||0)+1;return {val:()=>({updatedAt:stamp,uids:Object.keys(registration).slice(p.endsWith("p0")?0:15,p.endsWith("p0")?15:30)})}}if(p.includes("/entries/registered-")){window.registrationReads=(window.registrationReads||0)+1;return {val:()=>registration[p.split("/").at(-1)]}}if(p.includes("privateVisitorEmailsV1")){window.emailReads=(window.emailReads||0)+1;return {val:()=>p.endsWith("memberRepeat")?{email:"fixture-repeat@example.test",verified:true}:null}}return {val:()=>null}};'});return route.abort()});
   const page=await context.newPage();await page.goto(base+'index.html?utm_source=chatgpt',{waitUntil:'domcontentloaded'});
   await page.locator('#fw-live-presence > button').click({timeout:15000});
   await page.locator('#presence-code').fill('asdf1340');await page.locator('#presence-code-form button').click();
   const details=page.locator('#visitor-list');
   const registrationPanel=page.locator('#registered-email-list');
   const signupToggle=registrationPanel.locator('#fw-registered-email-toggle');
   if(owner){
    await signupToggle.waitFor({state:'visible'});
    assert.equal(await page.evaluate(()=>window.registrationReads||0),0);
    await signupToggle.click();
    await registrationPanel.getByText('signup-0@example.test',{exact:true}).waitFor({state:'visible'});
    assert.equal(await registrationPanel.getByText(/signup-\d+@example\.test/).count(),15);
    assert.equal(await page.evaluate(()=>window.registrationReads),17);
    assert.match(await registrationPanel.innerText(),/이메일 등록 회원 16명 · 1\/2 페이지/);
    await registrationPanel.getByRole('button',{name:'다음 가입 회원'}).click();
    await registrationPanel.getByText('signup-15@example.test',{exact:true}).waitFor({state:'visible'});
    assert.equal(await registrationPanel.getByText('signup-0@example.test').count(),0);
    assert.match(await registrationPanel.innerText(),/이메일 미인증/);
    await signupToggle.click();assert.equal(await registrationPanel.getByText(/signup-\d+@example\.test/).count(),0);
    await signupToggle.click();await registrationPanel.getByText('signup-0@example.test',{exact:true}).waitFor();
    await page.locator('#presence-close').click();assert.equal(await registrationPanel.getByText(/signup-\d+@example\.test/).count(),0);
    await page.locator('#fw-live-presence > button').click();
    await page.locator('#presence-code').fill('asdf1340');await page.locator('#presence-code-form button').click();
    assert.equal(await signupToggle.getAttribute('aria-expanded'),'false');
   }
   else{assert.equal(await signupToggle.count(),0);assert.equal(await page.evaluate(()=>window.registrationReads||0),0);}
   if(admin){
    const controls=details.locator('#fw-visitor-type-controls');await controls.waitFor({state:'visible'});
    const assertFilter=async(key,count)=>{const b=controls.locator('[data-visitor-type="'+key+'"]');await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true');assert.match(await details.getByRole('status').innerText(),new RegExp('조건에 맞는 방문자 '+count+'명'));};
    await assertFilter('account',2);assert.match(await controls.innerText(),/로그인 회원 \(2\)/);
    const emailToggle=details.locator('#fw-visitor-email-toggle');
    if(owner){assert(await emailToggle.isVisible());assert.equal(await page.evaluate(()=>window.emailReads||0),0);await emailToggle.click();await details.getByText('· 이메일: fixture-repeat@example.test',{exact:true}).waitFor({state:'visible'});assert.equal(await emailToggle.getAttribute('aria-pressed'),'true');}else{assert.equal(await emailToggle.count(),0);assert.equal(await page.evaluate(()=>window.emailReads||0),0);}
    await assertFilter('repeat',3);await assertFilter('account-repeat',1);await assertFilter('unknown',1);await assertFilter('guest',19);await assertFilter('all',22);
    await details.getByRole('button',{name:'다음 →'}).click();assert.match(await details.getByRole('status').innerText(),/2\/2 페이지/);
    await assertFilter('account',2);assert.match(await details.getByRole('status').innerText(),/1\/1 페이지/);
    const [download]=await Promise.all([page.waitForEvent('download'),details.getByRole('button',{name:'⬇ 방문 기록 CSV'}).click()]);const csv=fs.readFileSync(await download.path(),'utf8');assert.equal(csv.trim().split(/\r?\n/).length,3);assert(!csv.includes('memberRepeat')&&!csv.includes('guestRepeat')&&!csv.includes('게스트')&&!csv.includes('fixture-repeat@example.test'));
    const search=details.getByRole('searchbox',{name:'방문자 검색'});await search.fill('missing');await search.press('Tab');assert.match(await details.getByRole('status').innerText(),/0명/);
    assert(await details.getByText('조건에 맞는 방문 기록이 없습니다.').isVisible());
    await details.getByRole('searchbox',{name:'방문자 검색'}).fill('');await details.getByRole('searchbox',{name:'방문자 검색'}).press('Tab');
    await details.getByRole('combobox',{name:'분석 기간'}).selectOption('7d');await assertFilter('account',1);await assertFilter('repeat',3);
    assert(await controls.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(owner){await emailToggle.click();assert(!await details.getByText('fixture-repeat@example.test',{exact:false}).count());}
   }else{
    await details.getByText('📊 공개 방문자 통계').waitFor({state:'visible'});assert.equal(await details.locator('#fw-visitor-type-controls').count(),0);assert.equal(await page.evaluate(()=>window.detailReads||0),0);
   }
   console.log('PASS visitor filter admin/guest',width,admin);await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
