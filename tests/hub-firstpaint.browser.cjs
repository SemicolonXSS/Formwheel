'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base='https://semicolonxss.github.io/Formwheel/';
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox']}:{})});try{
for(const [width,mode] of [[320,'actual'],[390,'actual'],[390,'classic'],[1280,'actual']]){
 const mobile=width<=700,ctx=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',locale:'ko-KR',reducedMotion:'reduce'});
 if(mode==='classic')await ctx.addInitScript(()=>localStorage.setItem('fw.settings.v2',JSON.stringify({hubThumbnailStyle:'classic'})));
 await ctx.addInitScript(()=>{window.fwLayoutShifts=[];new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.fwLayoutShifts.push(e.value)}).observe({type:'layout-shift',buffered:true});});
 let release;const gate=new Promise(r=>release=r);
 await ctx.route('**/*',async r=>{const url=r.request().url();if(!url.startsWith(base)||r.request().method()!=='GET')return r.abort();const u=new URL(url);let file=path.resolve(root,decodeURIComponent(u.pathname.slice('/Formwheel/'.length))||'index.html');if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();if(u.pathname.endsWith('/assets/app.js'))await gate;return r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});});
 const p=await ctx.newPage(); const loading=p.goto(base+'?utm_source=chatgpt',{waitUntil:'load'});
 const measure=()=>p.evaluate(()=>({top:document.querySelector('#projects').getBoundingClientRect().top,nav:document.querySelector('#fw-nav-quick').getBoundingClientRect().left,fold:!!document.querySelector('#fw-mobile-home-discovery'),closed:!document.querySelector('#fw-mobile-home-discovery')?.open}));
 try{
  await p.waitForFunction(()=>document.querySelector('#cards')&&document.querySelector('#fw-nav-quick'),{},{timeout:15000});
  await p.waitForTimeout(150);
  const before=await measure();
  assert.equal(before.fold,mobile);assert(before.closed);if(mobile)assert(before.top<900,JSON.stringify(before));
  release();await loading;await p.waitForFunction(()=>document.body.dataset.fwCatalogReady==='true');
  await p.waitForTimeout(1000);const after=await measure();
  if(mobile){assert(Math.abs(after.top-before.top)<20,JSON.stringify({width,mode,before,after}));assert(Math.abs(after.nav-before.nav)<2,JSON.stringify({before,after}));assert.equal(await p.locator('#fw-mobile-home-discovery').count(),1);await p.locator('#fw-vk-toggle').click();assert(await p.locator('#fw-vk').isVisible());await p.locator('#fw-vk .fw-vk-close').click();await p.locator('#fw-mobile-home-discovery>summary').click();assert(await p.locator('#fw4-featured').isVisible());await p.locator('#fw-mobile-home-discovery>summary').click();}
  else assert.equal(after.fold,false);
  assert.equal(await p.locator('#fw-vk-toggle').count(),1);
  // A no-op curator/rank refresh must not replace the existing grid nodes.
  // The DOM retains lazy image state and active controls across unchanged renders.
  assert.equal(await p.evaluate(()=>{
   const card=document.querySelector('#cards>.card');if(!card)return false;
   window.dispatchEvent(new Event('formwheel-creator-sort-updated'));
   return card===document.querySelector('#cards>.card')&&card.isConnected;
  }),true);

  const image=p.locator('#cards>.card .fw-card-thumbnail img').first();if(mode==='classic')assert.match(await image.getAttribute('src'),/^data:image\/svg/);else assert.match(await image.getAttribute('data-fw-preview'),/game-previews\//);
  console.log('PASS',width,mode,{before,after,shifts:await p.evaluate(()=>window.fwLayoutShifts)});
 }finally{release();await ctx.close();}
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
