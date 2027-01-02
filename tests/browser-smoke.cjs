'use strict';
const {hubVisibleCount}=require('./fixtures/catalog-expectations.cjs');
// Exercise real DOM/layout with production scripts and markup, with all external
// traffic blocked. Authentication and live Firebase are intentionally excluded.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const original=read('index.html'),scripts=[...original.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
const inline=code=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>';
const settings=scripts.find(s=>s.includes("const KEY='fw.settings.v2'")&&s.includes('window.FormwheelSettings.read()'));
const skip=scripts.find(s=>s.includes("document.getElementById('fw-hub-keyboard-skip').addEventListener"));
const panel=scripts.find(s=>s.includes('/* Keep existing language and opt-in Smart Return controls'));
const search=scripts.find(s=>s.includes('/* Hub project search keyboard accessibility;'));
assert(settings&&panel&&skip&&search,'Production UI scripts must be found');
const shared=read('shared/formwheel-ui.js'),keyboardStart=shared.indexOf('/* Hub keyboard shortcuts'),keyboardEnd=shared.indexOf('/* Global live broadcast',keyboardStart);
assert(keyboardStart>=0&&keyboardEnd>keyboardStart,'Production keyboard shortcut code must be found');
const keyboard=shared.slice(keyboardStart,keyboardEnd);
// Preserve parser-time initialization in its original DOM positions.
const fixture=original.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,tag=>/^<script id="fw-(?:horizon-first-paint|mobile-discovery-first-paint)">/.test(tag)?tag:'').replace('</body>',[
 inline(skip),inline(read('shared/settings-state.js')),inline(read('assets/app.js')),inline(read('assets/smart-return.js')),inline(panel),inline(settings),inline(keyboard),inline(search),inline(read('assets/formwheel-virtual-keyboard.js')),inline(read('assets/formwheel-devtools.js')),inline(read('assets/hub-play-first.js')),'</body>'
].join('\n'));
const horizon=scripts.find(s=>s.includes('const eventNodes=')&&s.includes('FormwheelHorizonFilter'));
const firstPaint=scripts.find(s=>s.includes('document.body.dataset.horizonView=location.hash.startsWith'));
const discoveryFirstPaint=scripts.find(s=>s.includes('window.FormwheelMobileDiscovery=Object.freeze'));
assert(horizon&&firstPaint&&discoveryFirstPaint,'Production Horizon scripts must be found');
assert(fixture.includes(firstPaint)&&fixture.includes(discoveryFirstPaint),'Fixture must preserve parser-time Horizon initialization');
assert(!original.includes('src="./assets/edu-hub-beta.js'),'Retired EDU BETA banner must not load');
const horizonFixture=fixture.replace('</body>',[inline(horizon),inline(read('shared/form-rewind.js')),inline(read('assets/rewind-hub.js')),'</body>'].join('\n'));
const types={'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.html':'text/html'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/Formwheel/index.html'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fixture);return;}
 if(url.pathname==='/Formwheel/horizon-test.html'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(horizonFixture);return;}
 const file=path.resolve(root,decodeURIComponent(url.pathname.replace(/^\/Formwheel\//,'')));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});
 try{
  const url='http://127.0.0.1:'+server.address().port+'/Formwheel/index.html';
  async function page(options={},blocked=false){
   const context=await browser.newContext(options),errors=[];
   await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
   await context.addInitScript(blocked?()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError');}});}:()=>{});
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(url,{waitUntil:'networkidle'});return {page,context,errors};
  }
  const desktop=await page();
  const skipLink=desktop.page.locator('#fw-hub-keyboard-skip');
  assert.notEqual(await skipLink.evaluate(el=>getComputedStyle(el).clipPath),'none');
  await skipLink.focus();assert.equal(await skipLink.evaluate(el=>getComputedStyle(el).clipPath),'none');
  await desktop.page.keyboard.press('Enter');
  assert.equal(await desktop.page.locator('#fw-main-content').evaluate(el=>el===document.activeElement),true);
  await desktop.page.click('#fw-settings-button');await desktop.page.click('[data-fw21="appearance"]');
  await desktop.page.getByLabel('글자 크기',{exact:true}).selectOption('large');
  assert.equal(await desktop.page.evaluate(()=>document.documentElement.style.fontSize),'18px');
  await desktop.page.keyboard.press('Escape');await desktop.page.keyboard.press('Control+/');await desktop.page.keyboard.press('Tab');
  assert.equal(await desktop.page.getByLabel('세미콜론 단축키 동작').evaluate(el=>el===document.activeElement),true);
  await desktop.page.keyboard.press('Escape');await desktop.page.keyboard.press('/');
  assert.equal(await desktop.page.locator('#search').evaluate(el=>el===document.activeElement&&el.getBoundingClientRect().height>0),true);
  await desktop.page.keyboard.press('Control+;');assert.equal(await desktop.page.locator('#fw-dev-panel').isVisible(),true);await desktop.page.keyboard.press('Control+;');assert.equal(await desktop.page.locator('#fw-dev-panel').isVisible(),false);assert.deepEqual(desktop.errors,[]);await desktop.context.close();
  console.log('PASS browser: desktop preferences, keyboard focus and current catalog search');
  const mobile=await page({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await mobile.page.evaluate(()=>{window.__scrollCalls=0;const original=window.scrollTo;window.scrollTo=function(...args){window.__scrollCalls++;return original.apply(this,args);};});
  await mobile.page.click('#fw-vk-toggle');await mobile.page.getByRole('button',{name:'↓ 카드 아래로',exact:true}).click();
  assert.equal(await mobile.page.evaluate(()=>window.__scrollCalls),1);
  assert.deepEqual(mobile.errors,[]);await mobile.context.close();
  console.log('PASS browser: touch shortcut dispatch scrolls once');
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:844},isMobile:width<700,hasTouch:width<700});
   await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
   const p=await context.newPage();
   await p.goto(url.replace('index.html','horizon-test.html')+'#horizon-game',{waitUntil:'domcontentloaded'});
   assert.equal(await p.locator('#fw-rewind-banner').isVisible(),false);
   for(const view of ['home','game','create','tool','events','home']){
    await p.locator('#fw-horizon-nav [data-horizon-view="'+view+'"]').click();
    if(view==='home'&&width<700){
     const fold=p.locator('#fw-mobile-home-discovery');
     assert.equal(await fold.count(),1);
     if(!await fold.evaluate(el=>el.open)){
      assert.equal(await p.locator('#fw-rewind-banner').isVisible(),false,'closed mobile discovery');
      await fold.locator('summary').first().click();
     }
     assert.equal(await fold.evaluate(el=>el.open),true);
    }else assert.equal(await p.locator('#fw-mobile-home-discovery').count(),0);
    assert.equal(await p.locator('#fw-rewind-banner').isVisible(),['home','events'].includes(view),view);
    assert.equal(await p.locator('#fw-edu-beta-entry').count(),0);
    if(view==='events')assert.equal(await p.locator('#fw-horizon-event-content #fw-rewind-banner').count(),1);
   }
   assert.equal(await p.locator('#fw-a21').isVisible(),true);
   assert.equal(await p.locator('#fw-daily-pick').isVisible(),true);
   assert.equal(await p.locator('.fw-playfirst-card:visible').count(),4);
   assert.ok(await p.locator('.fw-playfirst-card.parking').getAttribute('href').then(h=>h.endsWith('/parking.html')));
   assert.equal(await p.locator('#cards>.card:visible').count(),hubVisibleCount);
   assert.equal(await p.locator('header #search').count(),1);
   assert.equal(await p.locator('header .fw-header-login-link').isVisible(),true);if(width<700)assert.equal(await p.locator('header nav #fw-vk-toggle').count(),1);
   await p.evaluate(()=>{const login=document.getElementById('fw-id-login');login.hidden=false;login.disabled=false;login.addEventListener('click',()=>window.__loginClicks=(window.__loginClicks||0)+1);});
   await p.locator('header .fw-header-login-link').click();assert.equal(await p.evaluate(()=>window.__loginClicks),1);
   await p.evaluate(()=>{document.getElementById('fw-id-login').hidden=true;document.getElementById('fw-id-logout').hidden=false});
   assert.equal(await p.locator('header .fw-header-login-link').textContent(),'내 계정');
   await p.evaluate(()=>{document.getElementById('fw-id-logout').hidden=true});
   await p.locator('#fw-settings-button').click();await p.locator('[data-fw21="appearance"]').click();assert.equal(await p.getByLabel('프로젝트 보기 방식',{exact:true}).inputValue(),'grid');
   await p.getByLabel('프로젝트 보기 방식',{exact:true}).selectOption('list');assert.equal(await p.locator('html').getAttribute('data-fw-hub-layout'),'list');assert.equal(await p.locator('#cards').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),1);
   await p.keyboard.press('Escape');await p.reload({waitUntil:'domcontentloaded'});assert.equal(await p.locator('html').getAttribute('data-fw-hub-layout'),'list');
   await p.locator('#fw-settings-button').click();await p.locator('[data-fw21="appearance"]').click();await p.getByLabel('프로젝트 보기 방식',{exact:true}).selectOption('grid');await p.keyboard.press('Escape');
   assert.equal(await p.locator('#cards').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width<900?2:3);
   const art=await p.locator('#cards .fw-card-thumbnail img').first().evaluate(el=>({ratio:el.getBoundingClientRect().width/el.getBoundingClientRect().height,fit:getComputedStyle(el).objectFit}));assert.ok(Math.abs(art.ratio-1200/630)<0.04,JSON.stringify(art));assert.equal(art.fit,'contain');
   await p.locator('header #search').fill('CODE');assert.ok(await p.locator('#cards>.card:visible').filter({hasText:'CODE'}).count()>0);await p.locator('header #search').fill('Parking');const parkingCard=p.locator('#cards>.card[data-discovery-name="FORM PARKING"]');assert.equal(await parkingCard.count(),1);assert.equal(await parkingCard.isVisible(),true);assert.match(await parkingCard.locator('.fw-maturity-caption').textContent(),/8.50/);
   const pin=p.locator('#cards [data-fw-pin="FORM PARKING"]');await pin.click();assert.equal(await pin.getAttribute('aria-pressed'),'true');await pin.click();assert.equal(await pin.getAttribute('aria-pressed'),'false');await p.locator('header #search').fill('');assert.equal(await p.locator('#cards>.card:visible').count(),hubVisibleCount);
   await p.evaluate(()=>window.scrollTo(0,0));
   if(process.env.FORMWHEEL_SCREENSHOTS)await p.screenshot({path:'/tmp/formwheel-playfirst-'+width+'.png'});
   const n=p.locator('#fw-horizon-nav');assert.equal(await n.evaluate(el=>getComputedStyle(el).position),'fixed');await p.evaluate(()=>window.scrollTo({top:1000,behavior:'instant'}));await p.waitForTimeout(100);assert.ok(await n.evaluate(el=>Math.abs(el.getBoundingClientRect().bottom-innerHeight)<=2));await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));

   await p.mouse.move(0,0);
   const controls=await p.evaluate(()=>[...document.querySelectorAll('header > nav > a:not([hidden]),#fw-settings-button,header > .fw-header-login-link,header > .fw-profile-trigger,.fw4-actions > a,#fw-horizon-home-banners > a')].filter(el=>el.getClientRects().length).map(el=>{const c=getComputedStyle(el);return {height:el.getBoundingClientRect().height,bg:c.backgroundColor,color:c.color,radius:c.borderRadius}}));
   assert.ok(controls.length>=8);
   for(const c of controls){assert.ok(c.height>=44,JSON.stringify(c));assert.equal(c.bg,controls[0].bg);assert.equal(c.color,controls[0].color);assert.equal(c.radius,'10px');}
   assert.ok(await p.evaluate(()=>document.querySelector('header').scrollWidth<=document.documentElement.clientWidth+1),'header overflow at '+width);
   await context.close();console.log('PASS browser: Horizon banner visibility and consistent controls at '+width+'px');
  }
  const denied=await page({},true);
  assert.equal(await denied.page.locator('#fw-resume-enabled').isChecked(),false);
  await denied.page.click('#fw-settings-button');await denied.page.click('[data-fw21="appearance"]');
  await denied.page.getByLabel('글자 크기',{exact:true}).selectOption('large');
  assert.match(await denied.page.locator('#fw21-status').textContent(),/저장하지 못/);
  assert.deepEqual(denied.errors,[]);await denied.context.close();
  console.log('PASS browser: blocked storage keeps Hub controls working and reports save failure');
 }finally{await browser.close();}
 // Also exercise the full production entry point with actual shared theme styles.
 require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'hub-sticky-theme.browser.cjs')],{stdio:'inherit'});
 require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'notice-response.browser.cjs')],{stdio:'inherit'});
 require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'hub-palette.browser.cjs')],{stdio:'inherit'});
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
