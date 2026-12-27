'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const origin='https://semicolonxss.github.io',base=origin+'/Formwheel/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox']}:{})});
 try{
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:width<500?844:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
   await context.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()!=='GET'||url.origin!==origin||!url.pathname.startsWith('/Formwheel/'))return route.abort();
    const relative=decodeURIComponent(url.pathname.slice('/Formwheel/'.length))||'index.html';
    const file=path.resolve(root,relative);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
    return route.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});
   });
   const page=await context.newPage();
   await page.goto(base+'?utm_source=chatgpt',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.FormwheelHubProjects?.length>0);
   assert.equal(await page.evaluate(()=>window.FormwheelHubProjects.filter(p=>p.name==='FORM GENESIS').length),1);
   assert.equal(await page.locator('main > details').filter({hasText:'FORM GENESIS · 연계 도전'}).count(),0);
   await page.locator('#search').fill('FORM GENESIS');
   const card=page.locator('#cards article[data-discovery-name="FORM GENESIS"]');
   await card.waitFor({state:'visible'});
   assert.equal(await card.count(),1);
   assert.equal(await card.locator('a[data-fw-project]').getAttribute('href'),base+'genesis.html');
   await page.locator('#search').fill('zzzz-no-genesis');
   assert.equal(await card.count(),0);
   await page.locator('#search').fill('제네시스');
   await card.waitFor({state:'visible'});
   assert.equal(await card.count(),1);
   await card.locator('a[data-fw-project]').click();
   await page.waitForURL(url=>url.origin===origin&&url.pathname==="/Formwheel/genesis.html");
   // Hub navigation appends the selected project ID; assert it is accurate when present.
   const sourceProject=new URL(page.url()).searchParams.get("fwProject");
   assert.equal(sourceProject,"FORM GENESIS");
   assert.equal(await page.locator('input[name=target]:checked').inputValue(),'10');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.locator('input[value="20"]').check();
   await page.getByRole('button',{name:'도전 시작'}).click();
   await page.waitForURL(base+'optical-chaos.html?genesis=1');
   await page.waitForFunction(()=>!!window.FormGenesis);
   assert.deepEqual(await page.evaluate(()=>FormGenesis.read()),{stage:'optical',bonus:0,target:20});
   assert.deepEqual(await page.evaluate(()=>[FormGenesis.bonus(1,false),FormGenesis.bonus(3,false),FormGenesis.bonus(4,false),FormGenesis.bonus(1,true)]),[2,1,0,0]);
   // Exercise the same completion hook that the optical game uses, without solving the puzzle.
   await page.evaluate(()=>FormGenesis.optical(1,false));
   const next=page.getByRole('link',{name:/GENESIS · 추가 목숨 2개/});
   await next.click();
   await page.waitForURL(base+'polyrhythm.html?genesis=1');
   await page.waitForFunction(()=>!!window.FormGenesis);
   assert.deepEqual(await page.evaluate(()=>FormGenesis.rhythm()),{stage:'rhythm',bonus:2,target:20});
   await page.locator('#start').click();
   assert.equal(await page.locator('#lives').textContent(),'❤️'.repeat(7));
   // Invoke the finish hook, rather than playing a full rhythm run.
   await page.evaluate(()=>FormGenesis.finish(20));
   await page.getByRole('link',{name:/GENESIS · CLEAR · 결과 확인/}).click();
   await page.waitForURL(base+'genesis.html?genesis=1');
   assert.equal(await page.locator('#genesis-result').textContent(),'지난 결과: 20/20 · CLEAR');
   await page.getByRole('link',{name:/Formwheel 허브/}).click();
   await page.waitForURL(base);
   await page.locator('#search').fill('FORM GENESIS');
   await card.waitFor({state:'visible'});
   assert.equal(await card.count(),1);
   await context.close();
   console.log('PASS '+width+'px: single searchable card, settings, challenge hooks, bonus lives and result');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
