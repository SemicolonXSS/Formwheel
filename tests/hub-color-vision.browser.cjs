'use strict';
const {hubVisibleCount,settingsCount,expectedSettingsNames}=require('./fixtures/catalog-expectations.cjs');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
function fileFor(url){const pathname=new URL(url).pathname;if(!pathname.startsWith('/Formwheel/'))return null;let file=path.resolve(root,decodeURIComponent(pathname.slice('/Formwheel/'.length)));if(!file.startsWith(root+path.sep)&&file!==root)return null;if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;}
const server=http.createServer((req,res)=>{const file=fileFor(new URL(req.url,'http://localhost'));if(!file){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});
try{for(const width of [320,390,1280]){const mobile=width<700,ctx=await browser.newContext({viewport:{width,height:800},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});await ctx.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();if(url.startsWith('https://semicolonxss.github.io/Formwheel/')){const f=fileFor(url);if(f)return route.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});}return route.abort();});const page=await ctx.newPage();await page.goto(base+'index.html?utm_source=chatgpt');await page.locator('#cards>.card').first().waitFor({state:'visible'});
const html=page.locator('html'),btn=page.locator('#fw-settings-button');
await page.evaluate(()=>{localStorage.setItem('fw.hub.palette.v1',JSON.stringify({c1:'#fff5fa',c2:'#b7b0ef',enabled:true}));localStorage.setItem('formwheel_rapid_shop_beta_v1',JSON.stringify({purchases:[],equipped:'collection-semicolon'}));});
await page.reload({waitUntil:'load'});
const baseline=await page.evaluate(()=>[localStorage.getItem('fw.hub.palette.v1'),localStorage.getItem('formwheel_rapid_shop_beta_v1')]);
assert.equal(await html.getAttribute('data-fw-hub-palette'),'pastel');
await btn.click();await page.locator('#fw21-tab-appearance').click();
const vision=page.getByLabel('색각 보조 모드',{exact:true});
for(const mode of ['red-green','blue-yellow','mono']){
 await vision.selectOption(mode);
 assert.equal(await html.getAttribute('data-fw-color-vision'),mode);
 assert.equal(await html.getAttribute('data-fw-hub-palette'),'vision-'+mode);
 assert.equal(await page.locator('[data-fw-hub-theme-choice="pastel"]').isDisabled(),true);
 const checks=await page.evaluate(()=>{const css=getComputedStyle(document.documentElement),v=n=>css.getPropertyValue('--hp-'+n).trim(),lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0),contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);const selected=getComputedStyle(document.querySelector('#fw21-tab-appearance'));const nav=getComputedStyle(document.querySelector('#fw-horizon-nav [aria-current="page"]'));return {min:Math.min(...['ink','accent','muted'].flatMap(a=>['panel','bg','soft','mint'].map(b=>contrast(v(a),v(b))))),button:contrast(v('accent'),v('accent-on')),selected:selected.textDecorationLine,nav:nav.textDecorationLine,scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,theme:document.body.dataset.fwGlobalTheme};});
 assert.ok(checks.min>=4.5&&checks.button>=4.5,JSON.stringify(checks));assert.match(checks.selected,/underline/);assert.match(checks.nav,/underline/);assert.ok(checks.scroll<=checks.client+1);assert.equal(checks.theme,undefined);
 assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('fw.hub.palette.v1'),localStorage.getItem('formwheel_rapid_shop_beta_v1')]),baseline);
}
await page.keyboard.press('Escape');await page.reload({waitUntil:'load'});assert.equal(await html.getAttribute('data-fw-color-vision'),'mono');
await btn.click();await page.locator('#fw21-tab-appearance').click();assert.equal(await vision.inputValue(),'mono');
await vision.selectOption('off');assert.equal(await html.getAttribute('data-fw-color-vision'),null);assert.equal(await html.getAttribute('data-fw-hub-palette'),'pastel');
assert.equal(await page.locator('[data-fw-hub-theme-choice="pastel"]').isEnabled(),true);
await page.locator('#settings-lens summary').click();await page.locator('#fw-lens-setting').selectOption('colorVision');
assert.equal(await page.locator('#fw-lens-results [data-status="direct"]').count(),1);assert.equal(await page.locator('#fw-lens-results [data-status="unsupported"]').count(),settingsCount-1);
assert.deepEqual((await page.locator('#fw-lens-results li strong').allTextContents()).sort(),expectedSettingsNames);
await page.keyboard.press('Escape');assert.equal(await page.locator('#cards>.card:visible').count(),hubVisibleCount);
await page.goto(base+'index.html?settings=fw-color-vision&utm_source=chatgpt');await vision.waitFor({state:'visible'});
assert.equal(await vision.evaluate(e=>e===document.activeElement),true);
await vision.selectOption('red-green');await page.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException('blocked','QuotaExceededError')};});
await vision.selectOption('mono');assert.equal(await vision.inputValue(),'red-green');assert.equal(await html.getAttribute('data-fw-color-vision'),'red-green');
console.log('PASS color vision mode, contrast, selected markers, persistence, restore and blocked storage',width);await ctx.close();}
 // Real Hub appearance: owned-only decorative layer, including free matching colors and unowned preview.
 for(const [width,theme] of [[320,'collection-cotton-candy'],[390,'collection-semicolon'],[1280,'level2-astral-bloom']]){
 const context=await browser.newContext({viewport:{width,height:800},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block',reducedMotion:'reduce'});
 await context.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();if(url.startsWith('https://semicolonxss.github.io/Formwheel/')){const f=fileFor(url);if(f)return route.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});}return route.abort();});
 const page=await context.newPage(),target=base+'index.html?utm_source=chatgpt';
 await page.goto(target);
 await page.locator('#cards>.card').first().waitFor({state:'visible'});
 const styles=()=>page.evaluate(()=>{const body=document.body,hero=document.getElementById('fw-playfirst-intro'),card=document.querySelector('#cards>.card'),after=getComputedStyle(hero,'::after');return {theme:body.dataset.fwGlobalTheme||null,entitled:body.hasAttribute('data-fw-theme-entitled'),frame:getComputedStyle(body).getPropertyValue('--fw-hub-premium-frame').trim(),size:getComputedStyle(card).backgroundSize,art:after.content,motion:after.animationName,scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,contrast:body.classList.contains('fw-v2-contrast')}});
 const check=async active=>{const s=await styles();assert.equal(Boolean(s.frame),active,JSON.stringify(s));if(active){assert.match(s.size,/100% 4px/);assert.equal(s.art,'""');assert.equal(s.motion,'none');}else{assert.doesNotMatch(s.size,/100% 4px/);}if(!s.contrast)assert.ok(s.scroll<=s.client+1,JSON.stringify(s));};
 await check(false);
 const wallet=JSON.stringify({purchases:[{theme,refunded:false}],equipped:theme});
 await page.evaluate(wallet=>{localStorage.setItem('formwheel_rapid_shop_beta_v1',wallet);window.FormwheelTheme.apply()},wallet);
 await page.waitForFunction(theme=>document.body.dataset.fwGlobalTheme===theme,theme);
 await check(true);assert.equal((await styles()).entitled,true);
 await page.locator('#fw-settings-button').click();await page.locator('#fw21-tab-appearance').click();
 assert.ok(await page.locator('#fw-hub-palette .fw-hp-benefits').isVisible());
 assert.equal(await page.locator('#fw-hub-palette .fw-hp-benefits a').getAttribute('href'),'https://semicolonxss.github.io/Formwheel_Clicker/rapid-shop.html');
 await page.locator('#fw-hub-color-1').fill(theme==='collection-cotton-candy'?'#eab6fc':'#fffaf5');await page.locator('#fw-hub-color-2').fill(theme==='collection-cotton-candy'?'#b9dcff':'#ff63d6');
 await check(false);
 assert.equal(await page.evaluate(()=>localStorage.getItem('formwheel_rapid_shop_beta_v1')),wallet);
 await page.locator('[data-fw-hub-theme-choice="original"]').click();await check(true);
 const vision=page.getByLabel('색각 보조 모드',{exact:true});await vision.selectOption('mono');await check(false);await vision.selectOption('off');await check(true);
 const contrast=page.getByLabel('고대비 모드',{exact:true});await contrast.check();await page.waitForFunction(()=>document.body.classList.contains('fw-v2-contrast'));await check(false);await contrast.uncheck();await page.waitForFunction(()=>!document.body.classList.contains('fw-v2-contrast'));await check(true);
 await page.keyboard.press('Escape');await page.reload();await page.waitForFunction(theme=>document.body.dataset.fwGlobalTheme===theme,theme);await check(true);
 assert.equal(await page.evaluate(()=>localStorage.getItem('formwheel_rapid_shop_beta_v1')),wallet);
 await page.evaluate(theme=>{localStorage.setItem('formwheel_rapid_shop_beta_v1',JSON.stringify({purchases:[{theme,refunded:true}],equipped:theme}));window.FormwheelTheme.apply()},theme);await check(false);
 await page.goto(target+'&fwTheme=level2-astral-bloom');await page.waitForFunction(()=>document.body.dataset.fwGlobalTheme==='level2-astral-bloom');await check(false);assert.equal((await styles()).entitled,false);
 await context.close();console.log('PASS owned premium vs free palette, refund and preview',width,theme);
 }}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
