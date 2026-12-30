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
console.log('PASS settings tabs and merged feature keyboard redirects',width);await ctx.close();}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
