'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin='https://semicolonxss.github.io',base=origin+'/Formwheel/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox']}:{})});try{
 for(const width of [320,390,1280]) for(const theme of ['', 'collection-semicolon']){
  const ctx=await browser.newContext({viewport:{width,height:844},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block',reducedMotion:'reduce'});
  if(theme)await ctx.addInitScript(theme=>localStorage.setItem('formwheel_rapid_shop_beta_v1',JSON.stringify({purchases:[{theme,refunded:false}],equipped:theme})),theme);
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().method()!=='GET'||u.origin!==origin||!u.pathname.startsWith('/Formwheel/'))return r.abort();const f=path.resolve(root,decodeURIComponent(u.pathname.slice('/Formwheel/'.length))||'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'})});
  const page=await ctx.newPage();await page.goto(base+'?utm_source=chatgpt'+(theme?'&fwTheme='+theme:''),{waitUntil:'load'});
  await page.waitForFunction(()=>window.FormwheelHubProjects?.length>0);
  if(theme)await page.waitForFunction(theme=>document.body.dataset.fwGlobalTheme===theme,theme);
  const trigger=page.locator('#fw-playfirst-random'),overlay=page.locator('#fw-solo-backdrop'),cancel=overlay.locator('.fw-solo-cancel');
  await trigger.scrollIntoViewIfNeeded();const before=await page.evaluate(()=>scrollY);await trigger.click();await overlay.waitFor({state:'visible'});
  const details=await overlay.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.querySelector('.fw-solo-panel').getBoundingClientRect();return {scrollY,position:getComputedStyle(e).position,rect:[r.x,r.y,r.width,r.height],panel:[p.x,p.y,p.right,p.bottom],w:innerWidth,h:innerHeight}});
  assert.equal(details.position,'fixed',JSON.stringify(details));assert.ok(Math.abs(details.scrollY-before)<=1,JSON.stringify(details));assert.deepEqual(details.rect,[0,0,details.w,details.h]);assert.ok(details.panel[0]>=0&&details.panel[1]>=0&&details.panel[2]<=details.w&&details.panel[3]<=details.h);
  assert.equal(await trigger.getAttribute('aria-expanded'),'true');await page.keyboard.press('Tab');assert.equal(await cancel.evaluate(e=>e===document.activeElement),true);
  await cancel.click();await overlay.waitFor({state:'hidden'});assert.equal(await trigger.getAttribute('aria-expanded'),'false');assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);assert.ok(Math.abs(await page.evaluate(()=>scrollY)-before)<=1);
  await trigger.click();await page.keyboard.press('Escape');await overlay.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>location.pathname),'/Formwheel/');
  console.log('PASS random modal',width,theme||'default');await ctx.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
