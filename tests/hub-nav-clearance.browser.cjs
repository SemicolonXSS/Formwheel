'use strict';
const {hubVisibleCount}=require('./fixtures/catalog-expectations.cjs');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
function fileFor(url){const pathname=new URL(url).pathname;if(!pathname.startsWith('/Formwheel/'))return null;let file=path.resolve(root,decodeURIComponent(pathname.slice('/Formwheel/'.length)));if(!file.startsWith(root+path.sep)&&file!==root)return null;if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;}
const server=http.createServer((req,res)=>{const file=fileFor(new URL(req.url,'http://localhost'));if(!file){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});
try{for(const [width,height,theme] of [[1538,812,null],[1280,720,null],[1280,844,'collection-semicolon'],[390,844,null],[320,740,'collection-semicolon'],[844,390,null]]){const mobile=width<701||width===844,ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});if(theme)await ctx.addInitScript(theme=>localStorage.setItem('formwheel_rapid_shop_beta_v1',JSON.stringify({purchases:[{theme,refunded:false}],equipped:theme})),theme);await ctx.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();if(url.startsWith('https://semicolonxss.github.io/Formwheel/')){const f=fileFor(url);if(f)return route.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});}return route.abort();});const page=await ctx.newPage();await page.goto(base+'index.html?utm_source=chatgpt'+(theme?'&fwTheme='+theme:''));await page.locator('#cards>.card').first().waitFor({state:'visible'});

const nav=page.locator('#fw-horizon-nav'),cards=page.locator('#cards>.card');
async function visibleInScrollport(target,block='start'){
 const state=await target.evaluate((el,block)=>{
  el.scrollIntoView({block,behavior:'instant'});
  const r=el.getBoundingClientRect(),h=document.querySelector('body>header').getBoundingClientRect(),n=document.getElementById('fw-horizon-nav').getBoundingClientRect();
  const vertical=document.documentElement.dataset.fwHubNavLayout==='vertical';
  const x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);
  return {r:{top:r.top,bottom:r.bottom,left:r.left},header:h.bottom,navTop:n.top,navRight:n.right,vertical,innerHeight:window.innerHeight,hit:el.contains(hit)};
 },block);
 assert.ok(state.r.top>=state.header-1,JSON.stringify(state));
 assert.ok(state.r.bottom<=(state.vertical?state.innerHeight:state.navTop)+1,JSON.stringify(state));
 if(state.vertical)assert.ok(state.r.left>=state.navRight-1,JSON.stringify(state));
 assert.ok(state.hit,JSON.stringify(state));
}
for(const direction of ['horizontal','vertical']){
 if(direction==='vertical'){
  await page.locator('#fw-settings-button').click();await page.locator('[data-fw21="appearance"]').click();await page.getByLabel('메뉴 바 방향',{exact:true}).selectOption('vertical');await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.documentElement.dataset.fwHubNavLayout==='vertical');
 }
 await nav.locator('[data-horizon-view=home]').click();assert.equal(await cards.count(),hubVisibleCount);
 // Search and card opening controls stay functional.
 await page.locator('#search').fill('레이저 Grid');assert.equal(await cards.count(),1);await page.locator('#search').fill('');assert.equal(await cards.count(),hubVisibleCount);
 await nav.locator('[data-horizon-view=game]').click();
 const middle=cards.nth(4),last=cards.last();
 for(const target of [middle.locator('.cardTitle h3'),middle.locator('.fw-thumbnail-description'),middle.locator('.info .tag').first(),middle.locator('a.fw-card-keywords'),last.locator('.cardTitle h3'),last.locator('.fw-thumbnail-description'),last.locator('a.fw-card-keywords')]){
  await visibleInScrollport(target);
 }
 // Explicit last-card bottom alignment leaves space above the fixed menu.
 await visibleInScrollport(last.locator('a.fw-card-keywords'),'end');
 // A focus target positioned under the header must scroll into view.
 const focus=middle.locator('a.fw-card-keywords');
 await focus.evaluate(el=>{const r=el.getBoundingClientRect();window.scrollBy(0,r.top-20);el.focus()});
 await page.waitForTimeout(100);
 const focusState=await focus.evaluate(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,header:document.querySelector('body>header').getBoundingClientRect().bottom,nav:document.getElementById('fw-horizon-nav').getBoundingClientRect().top,vertical:document.documentElement.dataset.fwHubNavLayout==='vertical'}});
 assert.ok(focusState.top>=focusState.header-1,JSON.stringify(focusState));
 assert.ok(focusState.bottom<=(focusState.vertical?height:focusState.nav)+1,JSON.stringify(focusState));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),true);
 console.log('PASS navigation scroll clearance',width,height,theme||'default',direction);
}
await ctx.close();}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
