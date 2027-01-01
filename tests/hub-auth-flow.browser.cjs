'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const authMock=`
 const callbacks=new Set();
 const auth={currentUser:null,authStateReady:()=>new Promise(r=>setTimeout(r,100))};
 const emit=user=>{auth.currentUser=user;for(const cb of callbacks)cb(user)};
 export const getAuth=()=>auth,onAuthStateChanged=(a,cb)=>{callbacks.add(cb);setTimeout(()=>cb(auth.currentUser),100);return()=>callbacks.delete(cb)};
 export const GoogleAuthProvider=class{};
 export const signInWithPopup=async()=>{window.__loginAttempts=(window.__loginAttempts||0)+1;const code=window.__authError;if(code)throw Object.assign(Error(code),{code});emit({uid:'mock-member',isAnonymous:false});await new Promise(r=>setTimeout(r,200));return {user:auth.currentUser}};
 export const signOut=async()=>{window.__logoutAttempts=(window.__logoutAttempts||0)+1;emit(null);await new Promise(r=>setTimeout(r,100))};
 export const browserLocalPersistence={};export const setPersistence=async()=>{if(window.__storageBlocked)throw Object.assign(Error('storage blocked'),{code:'auth/unsupported-persistence'})};
`;
const dbMock=`
 const snapshot=v=>({val:()=>v,exists:()=>v!==null});
 export const getDatabase=()=>({}),ref=(_,p)=>p,get=async()=>snapshot(null),set=async()=>{},onValue=()=>()=>{},runTransaction=async(p,fn)=>({committed:true,snapshot:snapshot(fn(null))});
`;
function fileFor(url){const pathname=new URL(url).pathname;if(!pathname.startsWith('/Formwheel/'))return null;let f=path.resolve(root,decodeURIComponent(pathname.slice('/Formwheel/'.length)));if(!f.startsWith(root+path.sep)&&f!==root)return null;if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return fs.existsSync(f)&&fs.statSync(f).isFile()?f:null}
const server=http.createServer((req,res)=>{const f=fileFor(new URL(req.url,'http://localhost'));if(!f){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/Formwheel/',browser=await chromium.launch({headless:true,executablePath:process.env.FORMWHEEL_CHROMIUM||undefined,args:['--no-sandbox']});
try{
async function open(width,opts={}){const ctx=await browser.newContext({viewport:{width,height:800},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block',reducedMotion:'reduce'});await ctx.addInitScript(opts=>{window.__authError=opts.error;window.__storageBlocked=opts.storage},opts);await ctx.route('**/*',async route=>{
const u=new URL(route.request().url());if(u.href.startsWith(base))return route.continue();if(u.hostname==='semicolonxss.github.io'){const f=fileFor(u);if(f)return route.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'})}
const mock=u.pathname.endsWith('firebase-auth.js')?(opts.offline?null:authMock):u.pathname.endsWith('firebase-database.js')?dbMock:u.pathname.endsWith('firebase-app.js')?'export const initializeApp=()=>({});export const getApps=()=>[];export const getApp=()=>({});':null;
if(u.hostname==='www.gstatic.com'&&mock!==null)return route.fulfill({body:mock,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}});return route.abort();
});const p=await ctx.newPage();await p.goto(base+'index.html?utm_source=chatgpt',{waitUntil:'domcontentloaded'});return {ctx,p};}
const loginVisible=p=>p.waitForFunction(()=>!document.getElementById('fw-id-login').hidden&&!document.getElementById('fw-id-login').disabled);
const accountVisible=p=>p.locator('#fw-account').evaluate(el=>{const r=el.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0});
for(const width of [320,390,1280]){
 const {ctx,p}=await open(width,{error:'auth/popup-closed-by-user'});await loginVisible(p);
 const header=p.locator('.fw-header-login-link'),status=p.locator('#fw-id-status'),login=p.locator('#fw-id-login'),logout=p.locator('#fw-id-logout');
 await header.click();await p.waitForFunction(()=>window.__loginAttempts===1);await p.waitForTimeout(350);
 if(process.env.AUTH_BASELINE==='1'){console.log('BASELINE cancel',width,'visible',await accountVisible(p),await status.textContent());await p.evaluate(()=>{window.__authError=null});await header.click();await p.waitForTimeout(500);console.log('BASELINE success',width,await status.textContent());await ctx.close();continue;}
 assert.equal(await accountVisible(p),true,'header error must be visible');assert.ok((await login.boundingBox()).height>=44,'touch login target must be at least 44px');assert.equal(await p.locator('#fw-account').evaluate(el=>el===document.activeElement),true,'auth shortcut moves keyboard focus to account panel');assert.match(await status.textContent(),/로그인을 취소/);assert.doesNotMatch(await status.textContent(),/팝업 차단/);
 await p.evaluate(()=>{window.__authError='auth/popup-blocked'});await login.click();await p.waitForFunction(()=>document.getElementById('fw-id-status').textContent.includes('팝업을 차단'));assert.equal(await login.isEnabled(),true);
 await p.evaluate(()=>{window.__authError=null});await login.click();await p.waitForTimeout(500);assert.match(await status.textContent(),/로그인됨 · 홈 설정 동기화 활성/);assert.equal(await header.textContent(),'내 계정');
 await logout.click();await p.waitForTimeout(350);assert.match(await status.textContent(),/로그아웃|로그인하면/);assert.equal(await logout.isHidden(),true);assert.equal(await login.isEnabled(),true);assert.equal(await p.evaluate(()=>window.__logoutAttempts),1);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 console.log('PASS actual Hub header status/error/cancel/retry/login/logout',width);await ctx.close();
}
const offlineOptions={offline:true};const {ctx:off,p:offline}=await open(390,offlineOptions);if(process.env.AUTH_BASELINE==='1'){await offline.waitForTimeout(700);console.log('BASELINE module failure',await offline.locator('#fw-id-status').textContent());}else{await offline.locator('#fw-id-retry').waitFor({timeout:12000});assert.match(await offline.locator('#fw-id-status').textContent(),/연결을 확인하지 못/);await offline.locator('.fw-header-login-link').click();assert.equal(await accountVisible(offline),true);offlineOptions.offline=false;await offline.locator('#fw-id-retry').click();await loginVisible(offline);assert.equal(await offline.locator('#fw-id-retry').isHidden(),true);console.log('PASS auth dependency blocked: visible retry + recovery after reload');}await off.close();
const {ctx:blocked,p:storage}=await open(390,{storage:true});await loginVisible(storage);if(process.env.AUTH_BASELINE==='1'){console.log('BASELINE blocked storage',await storage.locator('#fw-id-status').textContent());}else{assert.match(await storage.locator('#fw-id-status').textContent(),/저장소를 사용할 수 없/);await storage.locator('#fw-id-login').click();await storage.waitForTimeout(300);assert.equal(await storage.evaluate(()=>window.__loginAttempts||0),0);assert.match(await storage.locator('#fw-id-status').textContent(),/저장소를 사용할 수 없/);console.log('PASS blocked auth persistence remains explicit and avoids popup');}await blocked.close();
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
