'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const authMock=`
 const mkUser=uid=>uid?{uid,displayName:uid,isAnonymous:false,emailVerified:true}:null;
 const auth={currentUser:mkUser(localStorage.getItem('guest-audit-auth')),authStateReady:async()=>{}},listeners=new Set();
 window.__guestAuditAuth=uid=>{auth.currentUser=mkUser(uid);if(uid)localStorage.setItem('guest-audit-auth',uid);else localStorage.removeItem('guest-audit-auth');for(const fn of listeners)fn(auth.currentUser)};
 export const getAuth=()=>auth,onAuthStateChanged=(a,fn)=>{listeners.add(fn);queueMicrotask(()=>fn(a.currentUser));return()=>listeners.delete(fn)},GoogleAuthProvider=class{},signInWithPopup=async()=>{},signOut=async()=>window.__guestAuditAuth(null),setPersistence=async()=>{},browserLocalPersistence={};
`;
const dbMock=`
 const pref='guest-audit-db:',subs=new Map(),snapshot=v=>({val:()=>v,exists:()=>v!==null});
 const read=p=>JSON.parse(localStorage.getItem(pref+p)||'null');
 function checked(p,v){if(p.startsWith('formwheelV2/hubHomes/')){
  if(!v||v.version!==1)throw Error('invalid hub home version');
  for(const [id,visit] of Object.entries(v.visits||{}))if(id.length>120||!Number.isInteger(visit.count)||visit.count<0||visit.count>100000||visit.last<0||visit.last>Date.now()+60000)throw Error('invalid home visit');
  if((v.pinned||[]).length>3||(v.excluded||[]).length>100)throw Error('invalid list length');
 }}
 function write(p,v){checked(p,v);localStorage.setItem(pref+p,JSON.stringify(v));for(const fn of subs.get(p)||[])fn(snapshot(v));}
 export const getDatabase=()=>({}),ref=(_,p)=>p,get=async p=>snapshot(read(p)),set=async(p,v)=>write(p,v);
 export const update=async(p,v)=>{const data=read(p)||{};for(const [k,x] of Object.entries(v)){if(x===null)delete data[k];else data[k]=x;}write(p,data)};
 export const runTransaction=async(p,fn)=>{const current=read(p),next=fn(current);if(next!==undefined)write(p,next);return {committed:next!==undefined,snapshot:snapshot(next===undefined?current:next)}};
 export const onValue=(p,fn)=>{if(!subs.has(p))subs.set(p,new Set());subs.get(p).add(fn);queueMicrotask(()=>fn(snapshot(read(p))));return()=>subs.get(p)?.delete(fn)};
 export const serverTimestamp=()=>Date.now();
`;
function fileFor(u){const name=u.pathname;if(!name.startsWith('/Formwheel/'))return null;let f=path.resolve(root,decodeURIComponent(name.slice('/Formwheel/'.length)));if(f!==root&&!f.startsWith(root+path.sep))return null;if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return fs.existsSync(f)&&fs.statSync(f).isFile()?f:null}
const server=http.createServer((req,res)=>{const f=fileFor(new URL(req.url,'http://localhost'));if(!f){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/Formwheel/',browser=await chromium.launch({headless:true,executablePath:process.env.FORMWHEEL_CHROMIUM||undefined,args:['--no-sandbox']});
 try{for(const width of [320,390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:800},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block',reducedMotion:'reduce'});
  await ctx.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.href.startsWith(base))return route.continue();
   if(u.hostname==='semicolonxss.github.io'){const f=fileFor(u);if(f)return route.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'})}
   const mock=u.pathname.endsWith('firebase-auth.js')?authMock:u.pathname.endsWith('firebase-database.js')?dbMock:u.pathname.endsWith('firebase-app.js')?'export const initializeApp=()=>({});export const getApps=()=>[];export const getApp=()=>({});':null;
   if(u.hostname==='www.gstatic.com'&&mock!==null)return route.fulfill({body:mock,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}});
   return route.abort();
  });
  const page=await ctx.newPage();await page.goto(base+'index.html?utm_source=chatgpt',{waitUntil:'domcontentloaded'});
  const ready=()=>page.waitForFunction(()=>window.FormwheelCore&&window.FormwheelAccountThemes&&!window.FormwheelAccountThemes.status().loading&&!document.querySelector('#fw-id-login').disabled);
  await ready();
  await page.evaluate(()=>{
   FormwheelCore.recordProjectOpen('Wheel');localStorage.setItem('fw-global-theme-v1','sunset');
   localStorage.setItem('fw-project-themes-v1',JSON.stringify({Wheel:'forest'}));
   localStorage.setItem('guest-audit-db:formwheelV2/hubHomes/a',JSON.stringify({version:1,pinned:[],excluded:[],visits:{wheel:{count:37,last:37}}}));
   localStorage.setItem('guest-audit-db:formwheelV2/themePreferences/a',JSON.stringify({selected:'ocean',projects:{Wheel:'galaxy'}}));
   __guestAuditAuth('a');
  });
  await page.waitForFunction(()=>window.FormwheelCore?.readHome().visits.wheel?.count===37&&localStorage.getItem('fw-global-theme-v1')==='ocean');
  await page.reload({waitUntil:'domcontentloaded'});await ready();
  await page.waitForFunction(()=>window.FormwheelCore?.readHome().visits.wheel?.count===37&&localStorage.getItem('fw-global-theme-v1')==='ocean');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('fw:hub:guest:v1')).visits.wheel.count),1);
  await page.evaluate(()=>__guestAuditAuth('b'));
  await page.waitForFunction(()=>window.FormwheelCore?.readHome().visits.wheel?.count===1&&!FormwheelAccountThemes.status().loading);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('guest-audit-db:formwheelV2/hubHomes/b')).visits.wheel.count),1);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('guest-audit-db:formwheelV2/themePreferences/b')).selected),'sunset');
  await page.evaluate(()=>{
   const key='fw:hub:home:v1',oldValue=localStorage.getItem(key);
   localStorage.setItem('fw:hub:home-owner:v1','member:a');
   localStorage.setItem(key,JSON.stringify({visits:{wheel:{count:999,last:999}}}));
   dispatchEvent(new StorageEvent('storage',{key,oldValue,newValue:localStorage.getItem(key),storageArea:localStorage}));
   localStorage.setItem('fw:hub:home-owner:v1','member:b');
  });
  assert.equal(await page.evaluate(()=>FormwheelCore.readHome().visits.wheel.count),1);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('guest-audit-db:formwheelV2/hubHomes/b')).visits.wheel.count),1);
  await page.evaluate(()=>__guestAuditAuth(null));await page.waitForFunction(()=>!FormwheelAccountThemes.status().loading&&!FormwheelAccountThemes.status().signedIn&&!document.querySelector('#fw-id-login').hidden);
  assert.equal(await page.evaluate(()=>FormwheelCore.readHome().visits.wheel.count),1);
  assert.equal(await page.evaluate(()=>localStorage.getItem('fw-global-theme-v1')),'sunset');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('fw-project-themes-v1'))),{Wheel:'forest'});
  await page.evaluate(()=>FormwheelCore.recordProjectOpen('Wheel'));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('fw:hub:guest:v1')).visits.wheel.count),2);
  console.log('PASS real Hub entry point: guest → A → reload → B → foreign-tab storage → guest; guest and account home/theme stay separate',width);await ctx.close();
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
