'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
function fileFor(url){const pathname=new URL(url).pathname;if(!pathname.startsWith('/Formwheel/'))return null;let file=path.resolve(root,decodeURIComponent(pathname.slice('/Formwheel/'.length)));if(!file.startsWith(root+path.sep)&&file!==root)return null;if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;}
const server=http.createServer((req,res)=>{const file=fileFor(new URL(req.url,'http://localhost'));if(!file){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});
try{for(const width of [320,390,1280]){const mobile=width<700,ctx=await browser.newContext({viewport:{width,height:800},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});await ctx.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();if(url.startsWith('https://semicolonxss.github.io/Formwheel/')){const f=fileFor(url);if(f)return route.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});}return route.abort();});const page=await ctx.newPage();await page.goto(base+'index.html?utm_source=chatgpt');await page.locator('#cards>.card').first().waitFor({state:'visible'});
const selected=()=>page.locator('.fw21-tabs [aria-selected="true"]').getAttribute('data-fw21');
const tab=page.locator('#fw21-tab-general');
const btn=page.locator('#fw-settings-button');
await btn.focus();await page.keyboard.press('Enter');await page.keyboard.press('Tab');
assert.equal(await tab.evaluate(el=>document.activeElement===el),true,'Tab enters selected settings tab');
await page.keyboard.press('ArrowRight');assert.equal(await selected(),'appearance','right');
assert.equal(await page.locator('#fw21-tab-appearance').evaluate(el=>el===document.activeElement),true);
await page.keyboard.press('End');assert.equal(await selected(),'advanced');
await page.keyboard.press('ArrowRight');assert.equal(await selected(),'general');
await page.keyboard.press('ArrowLeft');assert.equal(await selected(),'advanced');
await page.keyboard.press('Home');assert.equal(await selected(),'general');
await page.keyboard.press('Escape');assert.equal(await btn.evaluate(el=>el===document.activeElement),true);assert.equal(await btn.getAttribute('aria-expanded'),'false');
// Search crosses tabs without toggling preferences or invoking actions.
await btn.click();
const finder=page.locator('#fw-settings-find'), results=page.locator('#fw-settings-find-results button'), findStatus=page.locator('#fw-settings-find-status');
const prior=await page.evaluate(()=>localStorage.getItem('fw.settings.v2'));
await finder.fill('색맹');assert.ok(await results.count()>=1);await finder.press('Enter');
assert.equal(await selected(),'appearance');assert.equal(await page.locator('#fw-color-vision').evaluate(el=>document.activeElement===el),true);
assert.equal(await finder.inputValue(),'');
await finder.fill('백업');await results.first().click();
assert.equal(await selected(),'data');assert.equal(await page.locator('#save-vault > summary').evaluate(el=>document.activeElement===el),true);
assert.equal(await page.locator('#save-vault').evaluate(el=>el.open),true);
await finder.fill('font');assert.ok(await results.count()>=1);await finder.press('Enter');
assert.equal(await selected(),'appearance');assert.equal(await page.locator('[data-fw-setting-key="font"]').evaluate(el=>document.activeElement===el),true);
let dismissed=0;const onUnexpectedDialog=d=>{dismissed++;d.dismiss()};page.on('dialog',onUnexpectedDialog);
await finder.fill('설정 초기화');await finder.press('Enter');assert.equal(await selected(),'advanced');
assert.equal(await page.locator('#fw21-reset').evaluate(el=>document.activeElement===el),true);assert.equal(dismissed,0);page.off('dialog',onUnexpectedDialog);
assert.equal(await page.evaluate(()=>localStorage.getItem('fw.settings.v2')),prior);
await finder.fill('zzzz없는설정');assert.match(await findStatus.textContent(),/검색 결과가 없어요/);assert.equal(await results.count(),0);
await page.locator('#fw-settings-find-clear').click();assert.equal(await finder.inputValue(),'');assert.equal(await findStatus.textContent(),'');
await finder.press('Escape');assert.equal(await btn.getAttribute('aria-expanded'),'false');assert.equal(await btn.evaluate(el=>el===document.activeElement),true);
console.log('PASS settings search, keyboard focus, safe navigation and no storage mutation',width);
// The existing aliases really redirect into the Hub and must hand off focus.
for(const [id,section] of [['save-vault','data'],['signal-board','advanced'],['performance-dna','advanced'],['replay-trace','advanced'],['micro-patch','advanced']]){
 await page.goto(base+id+'.html?utm_source=chatgpt');
 await page.waitForURL('**/index.html?settings='+id+'&utm_source=chatgpt');
 const detail=page.locator('#'+id),summary=detail.locator('summary').first();
 await page.waitForFunction(id=>document.getElementById(id).open&&document.getElementById('fw-settings-panel').hidden===false,id);
 assert.equal(await selected(),section,id+' selected panel');
 assert.equal(await btn.getAttribute('aria-expanded'),'true');
 assert.equal(await summary.evaluate(el=>el===document.activeElement),true,id+' focus must enter merged feature instead of body');
 assert.equal(await summary.evaluate(el=>{const a=el.getBoundingClientRect(),b=document.getElementById('fw-settings-panel').getBoundingClientRect();return a.bottom>Math.max(0,b.top)&&a.top<Math.min(innerHeight,b.bottom);}),true,id+' focused summary visible in settings panel');
 await page.keyboard.press('Tab');
 assert.equal(await detail.evaluate(el=>el.contains(document.activeElement)),true,id+' next Tab remains in feature');
 await page.keyboard.press('Escape');assert.equal(await btn.getAttribute('aria-expanded'),'false');assert.equal(await btn.evaluate(el=>el===document.activeElement),true);
}
if(mobile){
 await btn.tap();await page.locator('#fw21-tab-appearance').tap();
 assert.equal(await selected(),'appearance');assert.equal(await page.locator('#fw21-view-appearance').isVisible(),true);
 await page.locator('#fw21-tab-general').tap();assert.equal(await selected(),'general');
}
// A late redirect must not steal an already active control.
await ctx.addInitScript(()=>window.addEventListener('load',()=>document.getElementById('search')?.focus(),{once:true}));
await page.goto(base+'index.html?settings=save-vault&utm_source=chatgpt');
await page.waitForFunction(()=>document.getElementById('save-vault').open);
assert.equal(await page.locator('#search').evaluate(el=>el===document.activeElement),true,'user focus during load remains intact');
// Returning to default appearance must not leave the local palette active.
await page.goto(base+'index.html?utm_source=chatgpt');await page.locator('#cards>.card').first().waitFor({state:'visible'});
await page.evaluate(()=>{localStorage.setItem('fw.hub.palette.v1',JSON.stringify({c1:'#181e2d',c2:'#9bc8f4',enabled:true}));localStorage.setItem('fw.settings.v2',JSON.stringify({font:'large',sound:false,hubNavLayout:'vertical'}));localStorage.setItem('fw-comfort-mode-v1',JSON.stringify({motion:true}));localStorage.setItem('fw.smartReturn.enabled.v1','true');localStorage.setItem('fw-settings-test-unrelated','retained');});
await page.reload();await page.locator('#cards>.card').first().waitFor({state:'visible'});
assert.equal(await page.locator('html').getAttribute('data-fw-hub-palette'),'night');
await btn.click();await page.locator('#fw21-tab-advanced').click();
page.once('dialog',d=>d.dismiss());await page.locator('#fw21-reset').click();assert.equal(await page.locator('html').getAttribute('data-fw-hub-palette'),'night','cancel preserves theme');
page.once('dialog',d=>d.accept());await Promise.all([page.waitForEvent('load'),page.locator('#fw21-reset').click()]);
assert.equal(await page.locator('html').getAttribute('data-fw-hub-palette'),null,'reset removes local palette override');
const retained=await page.evaluate(()=>({theme:localStorage.getItem('fw.hub.palette.v1'),v2:localStorage.getItem('fw.settings.v2'),legacy:localStorage.getItem('fw-comfort-mode-v1'),smart:localStorage.getItem('fw.smartReturn.enabled.v1'),unrelated:localStorage.getItem('fw-settings-test-unrelated')}));
assert.deepEqual(retained,{theme:null,v2:null,legacy:null,smart:'false',unrelated:'retained'});
await btn.click();await page.locator('#fw21-tab-advanced').click();
await page.locator('#fw21-diagnostics').click();assert.match(await page.locator('#fw21-errors').innerText(),/로컬 저장소 사용: 가능/);
assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('fw-settings-probe-'))),false);
await page.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException('blocked','QuotaExceededError')};});
await page.locator('#fw21-diagnostics').click();assert.match(await page.locator('#fw21-errors').innerText(),/로컬 저장소 사용: 제한됨/);
console.log('PASS reset, preserved unrelated storage, and honest diagnostic',width);
console.log('PASS settings tabs and merged feature keyboard redirects',width);await ctx.close();}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
