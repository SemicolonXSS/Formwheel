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
  for(const at of [0,800]){
   await page.evaluate(at=>window.scrollTo({top:at,behavior:'instant'}),at);
   await page.waitForTimeout(120);
   const before=await page.evaluate(()=>scrollY);
   const button=page.locator('#fw-command-open');
   const backdrop=page.locator('#fw-command-backdrop'),field=backdrop.locator('.fw-command-search'),panel=backdrop.locator('.fw-command-panel');
   if(at===0)await button.click();else await page.keyboard.press('Control+k');
   await backdrop.waitFor({state:'visible'});
   const actual=await backdrop.evaluate(b=>{const p=b.querySelector('.fw-command-panel'),r=b.getBoundingClientRect(),q=p.getBoundingClientRect(),s=getComputedStyle(b);return {scrollY,position:s.position,zIndex:Number(s.zIndex),rect:[r.x,r.y,r.width,r.height],panel:[q.x,q.y,q.right,q.bottom],w:innerWidth,h:innerHeight,active:document.activeElement.className}});
   assert.equal(actual.position,'fixed',JSON.stringify(actual));assert.ok(actual.zIndex>=100000);
   assert.ok(Math.abs(actual.scrollY-before)<=1,JSON.stringify(actual));
   assert.ok(actual.rect[0]===0&&actual.rect[1]===0&&Math.abs(actual.rect[2]-actual.w)<=1&&Math.abs(actual.rect[3]-actual.h)<=1,JSON.stringify(actual));
   assert.ok(actual.panel[0]>=0&&actual.panel[1]>=0&&actual.panel[2]<=actual.w&&actual.panel[3]<=actual.h,JSON.stringify(actual));
   assert.equal(actual.active,'fw-command-search');
   for(let i=0;i<22;i++)await field.press('ArrowDown');
   assert.ok(Math.abs(await page.evaluate(()=>scrollY)-before)<=1,'keyboard result scrolling must not move the hub');
   await field.fill('FORM PARKING');
   assert.ok(await backdrop.locator('.fw-command-result').filter({hasText:'FORM PARKING'}).count()>0);
   if(at===0)await backdrop.locator('.fw-command-close').click();else await page.keyboard.press('Escape');
   await backdrop.waitFor({state:'hidden'});
   assert.ok(Math.abs(await page.evaluate(()=>scrollY)-before)<=1,'closing must retain scroll position');
   assert.equal(await button.getAttribute('aria-expanded'),'false');
   console.log('PASS quick popup',width,theme||'default',at);
  }
  assert.deepEqual(errors,[]);await context.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
