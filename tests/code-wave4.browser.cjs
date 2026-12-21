'use strict';
// Exercise the production CODE document in a fresh browser context. No live
// Firebase, compiler, analytics, or other external requests are permitted.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'..','code.html'),'utf8');
const url='http://127.0.0.1:8787/Formwheel/code.html';
const key='fw-code-snapshot-v1-html--1',lockName='formwheel-code-draft:'+key;
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  async function context(options={}){
   const ctx=await browser.newContext({serviceWorkers:'block',...options});
   await ctx.route('**/*',route=>route.request().url()===url
    ?route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html})
    :route.abort());
   return ctx;
  }
  const ctx=await context(),a=await ctx.newPage(),b=await ctx.newPage(),errors=[];
  for(const p of [a,b])p.on('pageerror',e=>errors.push(e.message));
  await Promise.all([a.goto(url),b.goto(url)]);
  assert.equal(await a.evaluate(()=>typeof navigator.locks?.request),'function');
  await a.evaluate(name=>{window.__hold=navigator.locks.request(name,()=>new Promise(resolve=>{window.__release=resolve}))},lockName);
  await a.waitForFunction(()=>typeof window.__release==='function');
  const write=(page,code,stdin)=>page.evaluate(({code,stdin})=>{
   document.getElementById('editor').value=code;document.getElementById('stdin').value=stdin;
   return document.getElementById('saveWork').onclick();
  },{code,stdin});
  const saves=Promise.all([write(a,'tab A','input A'),write(b,'tab B','input B')]);
  // Deliberately queue both requests behind an actual browser Web Lock.
  await a.waitForFunction(async name=>(await navigator.locks.query()).pending.filter(x=>x.name===name).length===2,lockName);
  await a.evaluate(()=>window.__release());
  const results=await saves;assert.equal(results.filter(Boolean).length,1);
  const winner=results[0]?a:b,loser=results[0]?b:a,letter=results[0]?'A':'B',other=results[0]?'B':'A';
  assert.deepEqual(await winner.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),{v:1,code:'tab '+letter,stdin:'input '+letter});
  assert.equal(await loser.locator('#editor').inputValue(),'tab '+other);
  assert.equal(await loser.locator('#stdin').inputValue(),'input '+other);
  assert.match(await loser.locator('#saveState').textContent(),/다른 탭/);
  await winner.locator('#editor').focus();await winner.keyboard.press('Shift+Tab');
  assert.equal(await winner.locator('#editor').evaluate(el=>el===document.activeElement),false);
  await winner.locator('#editor').focus();await winner.keyboard.press('Escape');await winner.keyboard.press('Tab');
  assert.equal(await winner.locator('#editor').evaluate(el=>el===document.activeElement),false);
  await winner.locator('#editor').focus();await winner.keyboard.press('Home');await winner.keyboard.press('Tab');
  assert.match(await winner.locator('#editor').inputValue(),/^  tab /);
  await winner.waitForFunction(()=>document.getElementById('saveState').textContent.includes('저장 완료'));
  assert.deepEqual(errors,[]);await ctx.close();
  console.log('PASS CODE real Chromium: competing tab saves, paired stdin, keyboard focus and indent');
  // Fresh mobile-size touch context with no external access and a blocked storage API.
  const denied=await context({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await denied.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}}));
  const mobile=await denied.newPage(),mobileErrors=[];mobile.on('pageerror',e=>mobileErrors.push(e.message));await mobile.goto(url);
  assert.ok(await mobile.locator('#editor').isVisible());
  await mobile.locator('#editor').fill('offline draft');
  await mobile.waitForFunction(()=>document.getElementById('saveState').textContent.includes('자동 저장을 중지'));
  assert.equal(await mobile.locator('#editor').inputValue(),'offline draft');
  assert.deepEqual(mobileErrors,[]);await denied.close();
  console.log('PASS CODE Chromium touch viewport: blocked storage and external network keep editor usable');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
