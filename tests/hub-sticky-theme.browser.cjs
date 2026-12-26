'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
function localFile(url){const pathname=new URL(url).pathname;if(!pathname.startsWith('/Formwheel/'))return null;let file=path.resolve(root,decodeURIComponent(pathname.slice('/Formwheel/'.length)));if(!file.startsWith(root+path.sep)&&file!==root)return null;if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;}
const server=http.createServer((req,res)=>{const file=localFile(new URL(req.url,'http://localhost'));if(!file){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});
 try{
 for(const [width,height,theme] of [[1280,844,'collection-semicolon'],[1280,844,null],[1640,874,'collection-semicolon'],[1280,844,'level2-astral-bloom'],[390,844,'collection-semicolon'],[320,740,'collection-semicolon']]){
  const mobile=width<700,context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
  if(theme)await context.addInitScript(theme=>localStorage.setItem('formwheel_rapid_shop_beta_v1',JSON.stringify({purchases:[{theme,refunded:false}],equipped:theme})),theme);
  await context.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();if(url.startsWith('https://semicolonxss.github.io/Formwheel/')){const file=localFile(url);if(file)return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});}return route.abort()});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'index.html?utm_source=chatgpt'+(theme?'&fwTheme='+theme:''),{waitUntil:'load'});
  if(theme)await page.waitForFunction(theme=>document.body.dataset.fwGlobalTheme===theme,theme);
  await page.locator('#fw-a21 details').evaluate(el=>el.open=true);
  const read=()=>page.evaluate(()=>{const header=document.querySelector('body > header'),nav=document.getElementById('fw-horizon-nav'),h=header.getBoundingClientRect(),n=nav.getBoundingClientRect(),last=nav.lastElementChild.getBoundingClientRect();return {scroll:scrollY,headerPosition:getComputedStyle(header).position,headerTop:h.top,headerBottom:h.bottom,navTop:n.top,navBottom:n.bottom,navPosition:getComputedStyle(nav).position,navRight:n.right,lastRight:last.right,innerHeight,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth}});
  for(const top of [300,900,1800]){
   await page.evaluate(top=>window.scrollTo({top,behavior:'instant'}),top);await page.waitForTimeout(100);const actual=await read();console.log(width,theme||'default',top,JSON.stringify(actual));
   assert.ok(actual.scroll>100,'page scrolled');
   assert.equal(actual.headerPosition,'sticky','header must remain sticky even when shared premium themes load');
   assert.ok(Math.abs(actual.headerTop)<=1,JSON.stringify(actual));
   if(mobile){assert.equal(actual.navPosition,'fixed');assert.ok(Math.abs(actual.navBottom-actual.innerHeight)<=2,JSON.stringify(actual));}
   else{assert.equal(actual.navPosition,'sticky');assert.ok(actual.navTop>=actual.headerBottom-1&&actual.navTop<=actual.headerBottom+8,JSON.stringify(actual));assert.ok(actual.navRight-actual.lastRight<12,'navigation buttons should fill the bar');}
   assert.ok(actual.scrollWidth<=actual.clientWidth+1);
  }
  await page.locator('#fw-horizon-nav [data-horizon-view="game"]').click();assert.equal(await page.locator('#fw-horizon-nav [data-horizon-view="game"]').getAttribute('aria-current'),'page');
  await page.locator('#fw-horizon-nav [data-horizon-view="home"]').click();assert.equal(await page.locator('#fw-horizon-nav [data-horizon-view="home"]').getAttribute('aria-current'),'page');
  assert.deepEqual(errors,[]);await context.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
