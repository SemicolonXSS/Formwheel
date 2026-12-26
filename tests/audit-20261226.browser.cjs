'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
function localFile(url){const pathname=new URL(url).pathname;if(!pathname.startsWith('/Formwheel/'))return null;let file=path.resolve(root,decodeURIComponent(pathname.slice('/Formwheel/'.length)));if(!file.startsWith(root+path.sep)&&file!==root)return null;if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;}
const server=http.createServer((req,res)=>{const file=localFile(new URL(req.url,'http://localhost'));if(!file){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});
 try{for(const width of [320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block'});
  await context.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();if(url.startsWith('https://semicolonxss.github.io/Formwheel/')){const file=localFile(url);if(file)return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});}return route.abort()});
  for(const file of ['index.html','about.html','dual-orbit.html','about-de.html','offline.html']){
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+file+'?utm_source=chatgpt',{waitUntil:'load'});
   if(file==='index.html'||file==='about-de.html')await page.waitForFunction(()=>document.querySelector('script[data-fw-deploy-loader]')!==null);
   if(file==='about-de.html')assert.equal(new URL(page.url()).searchParams.get('utm_source'),'chatgpt');
   await page.waitForTimeout(350);
   assert.deepEqual(errors,[],file+' '+width+' unexpected runtime errors');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),file+' '+width+' horizontal overflow');
   if(file==='dual-orbit.html'){await page.locator('#level').selectOption({index:1});await page.locator('#start').click();assert.ok(await page.locator('#hit').isVisible());}
   if(file==='offline.html')assert.ok(await page.locator('[data-offline-game="dual-orbit.html"]').isVisible());
   await page.close();
  }
  await context.close();console.log('PASS full-page browser audit at '+width+'px, isolated network');
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
