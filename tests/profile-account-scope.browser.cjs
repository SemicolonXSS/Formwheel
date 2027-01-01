'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const authMock=`
 const current=localStorage.getItem('profile-test-member')==='yes'?{uid:'member-a',displayName:'Account',isAnonymous:false}:null;
 const auth={currentUser:current,authStateReady:()=>new Promise(r=>setTimeout(r,350))};
 export const getAuth=()=>auth, onAuthStateChanged=(a,fn)=>{const t=setTimeout(()=>fn(current),350);return()=>clearTimeout(t)};
 export const GoogleAuthProvider=class{};export const signInWithPopup=async()=>{},signOut=async()=>{},setPersistence=async()=>{},browserLocalPersistence={};
`;
const dbMock=`
 const prefix='profile-test-db:',subscriptions=new Map();const snapshot=v=>({val:()=>v,exists:()=>v!==null});
 const read=p=>JSON.parse(localStorage.getItem(prefix+p)||'null');
 export const getDatabase=()=>({}),ref=(_,p)=>p,get=async p=>snapshot(read(p));
 export const onValue=(p,fn,error)=>{const list=subscriptions.get(p)||new Set();list.add(fn);subscriptions.set(p,list);const delay=p.includes('hubProfiles/member-a')?900:0;const t=setTimeout(()=>{if(p.includes('hubProfiles/member-a')&&localStorage.getItem('profile-test-fail')==='yes')return error?.({code:'PERMISSION_DENIED'});fn(snapshot(read(p)))},delay);return()=>{clearTimeout(t);list.delete(fn)}};
 export const set=async(p,v)=>{localStorage.setItem(prefix+p,JSON.stringify(v));for(const fn of subscriptions.get(p)||[])fn(snapshot(v))};
 export const runTransaction=async(p,fn)=>{const val=fn(read(p));await set(p,val);return {committed:true,snapshot:snapshot(val)}};
`;
function fileFor(url){const pathname=new URL(url).pathname;if(!pathname.startsWith('/Formwheel/'))return null;let f=path.resolve(root,decodeURIComponent(pathname.slice('/Formwheel/'.length)));if(!f.startsWith(root+path.sep)&&f!==root)return null;if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return fs.existsSync(f)&&fs.statSync(f).isFile()?f:null}
const server=http.createServer((req,res)=>{const f=fileFor(new URL(req.url,'http://localhost'));if(!f){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/Formwheel/',browser=await chromium.launch({headless:true,executablePath:process.env.FORMWHEEL_CHROMIUM||undefined,args:['--no-sandbox']});
try{for(const width of [320,390,1280]){const ctx=await browser.newContext({viewport:{width,height:800},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block',reducedMotion:'reduce'});await ctx.route('**/*',async route=>{
 const u=new URL(route.request().url());if(u.href.startsWith(base))return route.continue();if(u.hostname==='semicolonxss.github.io'){const f=fileFor(u);if(f)return route.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'})}
 const mock=u.pathname.endsWith('firebase-auth.js')?authMock:u.pathname.endsWith('firebase-database.js')?dbMock:u.pathname.endsWith('firebase-app.js')?'export const initializeApp=()=>({});export const getApps=()=>[];export const getApp=()=>({});':null;
 if(u.hostname==='www.gstatic.com'&&mock!==null)return route.fulfill({body:mock,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}});
 return route.abort();
});const p=await ctx.newPage();await p.goto(base+'profile.html?utm_source=chatgpt',{waitUntil:'domcontentloaded'});
if(process.env.PROFILE_BASELINE==='1'){console.log('BASELINE',width,await p.locator('#fw-profile-name').textContent(),await p.locator('#fw-profile-form').innerText(),await p.locator('a[href*="#fw-account"]').count());await ctx.close();continue;}
const scope=p.locator('#fw-profile-scope'),save=p.locator('#fw-profile-save'),nick=p.locator('#fw-profile-nickname'),link=p.locator('#fw-profile-account-link');
assert.match(await scope.textContent(),/확인 중|이 브라우저/);if((await scope.textContent()).includes('확인 중'))assert.equal(await save.isDisabled(),true);
await p.waitForFunction(()=>document.querySelector('#fw-profile-scope').textContent.includes('이 브라우저'));
assert.equal(await save.isEnabled(),true);assert.match(await scope.textContent(),/기기|브라우저/);assert.equal(await nick.getAttribute('aria-describedby'),'fw-profile-scope');
await nick.fill('GuestDraft');await save.click();await p.waitForFunction(()=>document.querySelector('#fw-profile-status').textContent.includes('게스트 프로필'));
const guest=await p.evaluate(()=>JSON.parse(localStorage.getItem('fw:profile:guest:v1')));assert.equal(guest.nickname,'GuestDraft');
assert.equal(await p.evaluate(()=>localStorage.getItem('profile-test-db:formwheelV2/hubProfiles/member-a')),null);
await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.querySelector('#fw-profile-nickname').value==='GuestDraft');
await link.focus();await p.keyboard.press('Enter');await p.waitForURL('**/index.html#fw-account');const target=p.locator('#fw-account');await p.waitForFunction(()=>{const r=document.getElementById('fw-account').getBoundingClientRect();return r.bottom>0&&r.top<innerHeight});
assert.equal(await target.evaluate(el=>el===document.activeElement),true,'anchor receives keyboard focus');
await p.waitForFunction(()=>!document.getElementById('fw-id-login').hidden);await p.keyboard.press('Tab');assert.equal(await p.locator('#fw-id-login').evaluate(el=>document.activeElement===el),true,'next tab is Google login');
await p.goto(base+'profile.html?utm_source=chatgpt');await p.evaluate(()=>{localStorage.setItem('profile-test-member','yes');localStorage.setItem('profile-test-db:formwheelV2/hubProfiles/member-a',JSON.stringify({nickname:'MemberOriginal',icon:'🎮',color:'#123456'}))});
await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.getElementById('fw-profile-scope').textContent.includes('기존 기록을 확인'));
assert.equal(await save.isDisabled(),true);assert.equal(await nick.isDisabled(),true);
await p.waitForFunction(()=>document.getElementById('fw-profile-nickname').value==='MemberOriginal');assert.match(await scope.textContent(),/계정/);assert.equal(await save.isEnabled(),true);
await nick.fill('MemberUpdated');await save.click();await p.waitForFunction(()=>document.getElementById('fw-profile-status').textContent.includes('계정 프로필'));
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('profile-test-db:formwheelV2/hubProfiles/member-a')).nickname),'MemberUpdated');assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('fw:profile:guest:v1')).nickname),'GuestDraft');
await p.reload();await p.waitForFunction(()=>document.getElementById('fw-profile-nickname').value==='MemberUpdated');
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
await p.evaluate(()=>localStorage.setItem('profile-test-fail','yes'));await p.reload({waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>document.getElementById('fw-profile-scope').textContent.includes('조회 실패'));
assert.equal(await save.isDisabled(),true);assert.equal(await nick.isDisabled(),true);
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('profile-test-db:formwheelV2/hubProfiles/member-a')).nickname),'MemberUpdated');
console.log('PASS profile auth loading/member/guest scope, local and member reload, no merge, direct keyboard login route',width);await ctx.close();}}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
