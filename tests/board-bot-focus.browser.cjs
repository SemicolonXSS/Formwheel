'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin='https://semicolonxss.github.io',base=origin+'/Formwheel/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox']}:{})});try{
 for(const width of [320,390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block',reducedMotion:'reduce'});
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().method()!=='GET'||u.origin!==origin||!u.pathname.startsWith('/Formwheel/'))return r.abort();let f=path.resolve(root,decodeURIComponent(u.pathname.slice('/Formwheel/'.length))||'index.html');if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'})});
  const page=await ctx.newPage();await page.goto(base+'board/?utm_source=chatgpt',{waitUntil:'load'});
  const start=page.locator('#bot-toggle'),heading=page.locator('#game-title'),board=page.locator('#board');
  for(const game of ['chess','ttt']){
   await page.locator('[data-game="'+game+'"]').click();
   await page.locator('a[href="#bot-panel"]').click();
   const before=await page.evaluate(()=>scrollY);
   await start.click();
   assert.equal(await start.getAttribute('aria-pressed'),'true');
   assert.equal(await heading.evaluate(e=>e===document.activeElement),true);
   const after=await page.evaluate(()=>{const board=document.getElementById('board').getBoundingClientRect();return {y:scrollY,heading:document.getElementById('game-title').getBoundingClientRect().top,board:{top:board.top,bottom:board.bottom},h:innerHeight};});
   assert.ok(after.y<before,JSON.stringify({width,game,before,after}));assert.ok(after.heading>=0&&after.heading<150,JSON.stringify(after));
   assert.ok(after.board.top>=0&&after.board.bottom<=after.h+1,JSON.stringify(after));
   assert.ok(await board.locator('button').count()>0);
   if(game==='ttt'){await board.locator('button').first().click();await page.waitForTimeout(500);assert.match(await page.locator('#bot-status').innerText(),/봇 대전 중/);}
   await start.scrollIntoViewIfNeeded();
   await start.click();assert.equal(await start.getAttribute('aria-pressed'),'false');assert.equal(await start.evaluate(e=>e===document.activeElement),true);
  }
  await ctx.close();console.log('PASS Board bot start/focus/exit/AI move',width);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
