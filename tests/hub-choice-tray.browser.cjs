'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root=path.resolve(__dirname,'..'), origin='https://semicolonxss.github.io', base=origin+'/Formwheel/';
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};

async function scenario(browser,width,theme,listLayout){
 const context=await browser.newContext({viewport:{width,height:844},locale:'ko-KR',isMobile:width<700,hasTouch:width<700,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  if(theme)await context.addInitScript(theme=>localStorage.setItem('formwheel_rapid_shop_beta_v1',JSON.stringify({purchases:[{theme,refunded:false}],equipped:theme})),theme);
  await context.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(r.request().method()!=='GET'||u.origin!==origin||!u.pathname.startsWith('/Formwheel/'))return r.abort();
   let f=path.resolve(root,decodeURIComponent(u.pathname.slice('/Formwheel/'.length))||'index.html');
   if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
   if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
   return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'?utm_source=chatgpt'+(theme?'&fwTheme='+theme:''),{waitUntil:'load'});
  const search=page.locator('#search'), tray=page.locator('#fw-choice-tray'), dialog=page.locator('#fw-choice-dialog');
  await page.locator('#cards>.card').first().waitFor({state:'visible'});
  const open=tray.locator('#fw-choice-open'), clear=tray.locator('#fw-choice-clear'), count=tray.locator('#fw-choice-count');
  assert.equal(await open.isEnabled(),false);assert.equal(await clear.isEnabled(),false);
  assert.equal(await count.innerText(),'0/3');assert(!await dialog.isVisible());
  assert.equal(await tray.isVisible(),width>=700);
  if(width<700){const firstTop=await page.locator('#cards>.card').first().evaluate(e=>Math.round(e.getBoundingClientRect().top+scrollY));assert(firstTop<=1000,'first project within short phone scroll: '+firstTop);}
  if(listLayout){await page.locator('#fw-playfirst-layout').evaluate(el=>{el.value='list';el.dispatchEvent(new Event('change',{bubbles:true}));});await page.waitForFunction(()=>document.documentElement.dataset.fwHubLayout==='list');}
  const card=name=>page.locator('#cards>.card[data-discovery-name="'+name+'"]');
  const select=name=>card(name).locator('[data-fw-choice]');
  async function locate(name,query=name){await search.fill(query);await card(name).waitFor({state:'visible'});}
  async function centerClick(el){await el.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));await el.click();}
  async function choose(name,query=name){await locate(name,query);await centerClick(select(name));assert.equal(await select(name).getAttribute('aria-pressed'),'true');}
  await choose('Board','오목');
  assert.equal(await count.innerText(),'1/3');assert.equal(await open.isEnabled(),false);assert(await tray.isVisible());
  await choose('FORM PARKING','주차');
  assert.equal(await count.innerText(),'2/3');assert.equal(await open.isEnabled(),true);
  await choose('Wiki');
  assert.equal(await count.innerText(),'3/3');
  await locate('Grid');assert.equal(await select('Grid').isEnabled(),false);
  assert.match(await select('Grid').innerText(),/최대 3개/);
  await locate('Board','오목');assert.equal(await select('Board').getAttribute('aria-pressed'),'true');
  // A card-level shortcut avoids having to return to the top of the catalog.
  const fromCard=card('Board').locator('[data-fw-choice-open]');
  const original=await page.evaluate(()=>window.FormwheelHubView.capture());
  await centerClick(fromCard);await dialog.waitFor({state:'visible'});
  assert.deepEqual(await dialog.locator('thead th').allTextContents(),['Board','FORM PARKING','Wiki']);
  assert.equal(await dialog.locator('tbody').count(),6);
  const values=await dialog.locator('tbody tr:nth-child(2)').allTextContents();
  assert.match(values[1],/1인 · 다인/);assert.match(values[2],/온라인 · 오프라인/);
  assert.match(values[4],/10분\+ 여유롭게/);assert.match(values[4],/약 5분 체험/);
  assert.match(values[5],/키보드.*터치.*마우스/);assert.match(values[5],/조작 미확인/);
  assert.equal(await dialog.locator('tfoot a').nth(0).getAttribute('href'),base+'board/');
  assert.equal(await dialog.locator('tfoot a').nth(1).getAttribute('href'),base+'parking.html');
  const metrics=await dialog.evaluate(d=>({rect:d.getBoundingClientRect().toJSON(),vw:innerWidth,vh:innerHeight,client:d.clientWidth,scroll:d.scrollWidth,page:document.documentElement.scrollWidth}));
  assert(metrics.rect.left>=0&&metrics.rect.right<=metrics.vw+1&&metrics.rect.top>=0&&metrics.rect.bottom<=metrics.vh+1,JSON.stringify(metrics));
  assert(metrics.scroll<=metrics.client+2&&metrics.page<=metrics.vw+2,JSON.stringify(metrics));
  assert(await dialog.locator('#fw-choice-close').evaluate(e=>document.activeElement===e));
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  assert(await fromCard.evaluate(e=>e===document.activeElement),'keyboard focus returns to the card');
  assert.deepEqual(await page.evaluate(()=>window.FormwheelHubView.capture()),original);

  // Reload within same tab preserves only the explicit comparison choices.
  await page.reload({waitUntil:'load'});await card('Board').waitFor({state:'visible'});
  assert.equal(await count.innerText(),'3/3');assert.equal(await select('Board').getAttribute('aria-pressed'),'true');
  await page.evaluate(()=>window.FormwheelI18n.setLanguage('en'));
  await centerClick(open);await dialog.waitFor({state:'visible'});
  assert.match(await dialog.locator('h2').innerText(),/Compare projects/);
  assert.match(await dialog.locator('tbody').last().innerText(),/Controls not verified/);
  await page.evaluate(()=>{localStorage.setItem('formwheel.fullKorean','1');window.FormwheelI18n.setLanguage('ko');});
  assert.deepEqual(await dialog.locator('thead th').allTextContents(),['보드게임 모음','주차 퍼즐','공식 백과사전']);
  await centerClick(dialog.locator('#fw-choice-close'));await dialog.waitFor({state:'hidden'});
  assert(await open.evaluate(e=>e===document.activeElement),'focus returns to tray');
  await centerClick(tray.locator('[data-fw-choice-remove="Wiki"]'));assert.equal(await count.innerText(),'2/3');
  await centerClick(tray.locator('[data-fw-choice-remove="FORM PARKING"]'));assert.equal(await count.innerText(),'1/3');assert.equal(await open.isEnabled(),false);
  await centerClick(clear);assert.equal(await count.innerText(),'0/3');assert.equal(await select('Board').getAttribute('aria-pressed'),'false');assert.equal(await tray.isVisible(),width>=700);assert(await page.evaluate(()=>document.activeElement!==document.body));
  await page.reload({waitUntil:'load'});assert.equal(await count.innerText(),'0/3');
  assert(await page.locator('#cards>.card[data-discovery-name="Board"] [data-fw-pin]').isVisible(),'existing favourite control retained');
  assert.deepEqual(errors,[]);
  console.log('PASS choice tray',width,theme||'default',listLayout?'list':'grid','selection, cap, search, dialog, locale, focus, persistence, clear');
 }finally{await context.close();}
}
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox']}:{})});try{for(const [width,theme,list] of [[320,'',false],[390,'collection-cotton-candy',false],[1280,'',true]])await scenario(browser,width,theme,list);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
