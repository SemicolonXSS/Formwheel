'use strict';
const {hubVisibleCount}=require('./fixtures/catalog-expectations.cjs');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
function localFile(url){const pathname=new URL(url).pathname;if(!pathname.startsWith('/Formwheel/'))return null;let file=path.resolve(root,decodeURIComponent(pathname.slice('/Formwheel/'.length)));if(!file.startsWith(root+path.sep)&&file!==root)return null;if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;}
const server=http.createServer((req,res)=>{const file=localFile(new URL(req.url,'http://localhost'));if(!file){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});
 try{
 for(const [width,height,theme] of [[1280,844,'collection-semicolon'],[1280,844,null],[1640,874,'collection-semicolon'],[1280,844,'level2-astral-bloom'],[390,844,'collection-semicolon'],[320,740,'collection-semicolon'],[768,1024,null],[844,390,null],[1440,900,null]]){
  const mobile=width<700||width===844,context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
  if(theme)await context.addInitScript(theme=>localStorage.setItem('formwheel_rapid_shop_beta_v1',JSON.stringify({purchases:[{theme,refunded:false}],equipped:theme})),theme);
  await context.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();if(url.startsWith('https://semicolonxss.github.io/Formwheel/')){const file=localFile(url);if(file)return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});}return route.abort()});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'index.html?utm_source=chatgpt'+(theme?'&fwTheme='+theme:''),{waitUntil:'load'});
  if(theme)await page.waitForFunction(theme=>document.body.dataset.fwGlobalTheme===theme,theme);
  // Polish regression: the three stats and their connection notes must remain visible.
  const presence=await page.evaluate(()=>{
   const root=document.getElementById('fw-live-presence'),nav=document.getElementById('fw-horizon-nav');
   return {notes:['fw-live-note','fw-total-visitor-note'].map(id=>{const el=document.getElementById(id),style=getComputedStyle(el);return {display:style.display,font:parseFloat(style.fontSize),height:el.getBoundingClientRect().height}}),navHeight:nav.getBoundingClientRect().height,clearance:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fw-hub-nav-clearance')),statsWidth:root.getBoundingClientRect().width,statsScrollWidth:root.scrollWidth};
  });
  for(const note of presence.notes){assert.notEqual(note.display,'none');assert.ok(note.font>=12&&note.height>0,JSON.stringify(note));}
  assert.ok(presence.clearance>=presence.navHeight,JSON.stringify(presence));
  assert.ok(presence.statsScrollWidth<=presence.statsWidth+2,JSON.stringify(presence));
  await page.locator('#fw-a21 details:has(#fw-a21-milestones)').evaluate(el=>el.open=true);
  const read=()=>page.evaluate(()=>{const header=document.querySelector('body > header'),nav=document.getElementById('fw-horizon-nav'),h=header.getBoundingClientRect(),n=nav.getBoundingClientRect(),last=nav.lastElementChild.getBoundingClientRect();return {scroll:scrollY,headerPosition:getComputedStyle(header).position,headerTop:h.top,headerBottom:h.bottom,navTop:n.top,navBottom:n.bottom,navPosition:getComputedStyle(nav).position,navRight:n.right,navLeft:n.left,lastRight:last.right,mainLeft:document.getElementById("fw-main-content").getBoundingClientRect().left,innerHeight,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth}});
  const rewindIsFullWidth=async()=>{
   for(const view of ['home','game','create','tool','events','home']){
    await page.locator('#fw-horizon-nav [data-horizon-view="'+view+'"]').click();
    const banner=page.locator('#fw-rewind-banner');
    if(view==='home'&&width<=700){const fold=page.locator('#fw-mobile-home-discovery');if(!await fold.evaluate(el=>el.open))await fold.locator('summary').first().click();}
    if(!['home','events'].includes(view)){assert.equal(await banner.isVisible(),false);continue;}
    assert.equal(await banner.isVisible(),true);
    const dimensions=await banner.evaluate(el=>{const rect=el.getBoundingClientRect(),parent=el.parentElement.getBoundingClientRect();return {left:rect.left,right:rect.right,width:rect.width,parentLeft:parent.left,parentRight:parent.right,parentWidth:parent.width};});
    assert.ok(Math.abs(dimensions.left-dimensions.parentLeft)<=1&&Math.abs(dimensions.right-dimensions.parentRight)<=1,view+' Rewind fills its content row: '+JSON.stringify(dimensions));
   }
  };
  await rewindIsFullWidth();
  for(const top of [300,900,1800]){
   await page.evaluate(top=>window.scrollTo({top,behavior:'instant'}),top);await page.waitForTimeout(100);const actual=await read();console.log(width,theme||'default',top,JSON.stringify(actual));
   assert.ok(actual.scroll>100,'page scrolled');
   assert.equal(actual.headerPosition,'sticky','header must remain sticky even when shared premium themes load');
   assert.ok(Math.abs(actual.headerTop)<=1,JSON.stringify(actual));
   assert.equal(actual.navPosition,'fixed');assert.ok(Math.abs(actual.navBottom-actual.innerHeight)<=2,JSON.stringify(actual));assert.ok(actual.navRight-actual.lastRight<12,'navigation buttons should fill the bar');
   assert.ok(actual.scrollWidth<=actual.clientWidth+1);
  }
  await page.locator('#fw-horizon-nav [data-horizon-view="game"]').click();assert.equal(await page.locator('#fw-horizon-nav [data-horizon-view="game"]').getAttribute('aria-current'),'page');
  await page.locator('#fw-horizon-nav [data-horizon-view="home"]').click();assert.equal(await page.locator('#fw-horizon-nav [data-horizon-view="home"]').getAttribute('aria-current'),'page');
  const total=await page.locator('#cards>.card:visible').count();assert.equal(total,hubVisibleCount);
  await page.locator('#fw-settings-button').click();await page.locator('[data-fw21="appearance"]').click();
  const select=page.getByLabel('메뉴 바 방향',{exact:true});assert.equal(await select.inputValue(),'horizontal');await select.selectOption('vertical');await page.keyboard.press('Escape');
  await page.evaluate(()=>window.scrollTo({top:1000,behavior:'instant'}));await page.waitForTimeout(100);let actual=await read();assert.equal(actual.navPosition,'fixed');assert.ok(actual.navLeft<=6&&actual.navRight<=actual.mainLeft+1&&actual.navTop>=actual.headerBottom-1,JSON.stringify(actual));assert.ok(actual.scrollWidth<=actual.clientWidth+1,JSON.stringify(actual));
  await page.reload({waitUntil:'load'});await rewindIsFullWidth();assert.equal(await page.locator('html').getAttribute('data-fw-hub-nav-layout'),'vertical');
  await page.locator('#fw-horizon-nav [data-horizon-view="tool"]').click();assert.ok(await page.locator('#cards>.card:visible').count()<total);
  await page.locator('#fw-horizon-nav [data-horizon-view="home"]').click();assert.equal(await page.locator('#cards>.card:visible').count(),total);
  await page.locator('#fw-settings-button').click();await page.locator('[data-fw21="appearance"]').click();await select.selectOption('horizontal');await page.keyboard.press('Escape');
  actual=await read();assert.ok(Math.abs(actual.navBottom-actual.innerHeight)<=2);
  assert.deepEqual(errors,[]);await context.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
