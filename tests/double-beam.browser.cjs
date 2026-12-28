const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),files=new Set(['optical-chaos.html','assets/double-beam.mjs','shared/double-beam.mjs','assets/spectrum-split.mjs','shared/spectrum-split.mjs','shared/form-genesis.js','shared/form-playback.js']);
const server=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.replace(/^\/Formwheel\//,'');
 if(['shared/direct-visitor.js','shared/edu-ecosystem.js'].includes(file)){res.setHeader('Content-Type','text/javascript');res.end('');return}
 if(!files.has(file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8');res.end(fs.readFileSync(path.join(root,file)));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/Formwheel';
 const {DOUBLE_BEAM_STAGES:S}=await import('../shared/double-beam.mjs');
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:840},isMobile:width<500,hasTouch:width<500});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  await page.goto(base+'/optical-chaos.html?chapter=1&utm_source=chatgpt');
  await page.getByRole('link',{name:'Chapter 6 · Double Beam'}).click();await page.waitForSelector('#double-fire');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'viewport overflow '+width);
  assert.equal(await page.locator('#double-controls input').count(),1);
  await page.locator('#double-fire').click();assert.match(await page.locator('#double-status').innerText(),/동시 수신/);
  assert.equal(await page.locator('#double-next').isDisabled(),true);
  await page.getByRole('button',{name:'M1 각도 1도 증가'}).click();assert.equal(await page.locator('#double-angle-0').inputValue(),'1');
  await page.getByRole('button',{name:'M1 각도 1도 감소'}).click();assert.equal(await page.locator('#double-angle-0').inputValue(),'0');
  await page.locator('#double-preview').click();assert.equal(await page.locator('#double-preview').getAttribute('aria-pressed'),'true');
  for(const index of [0,3,11]){
   await page.locator('#double-stage').selectOption(String(index));
   for(const [i,val] of S[index].solution.angles.entries())await page.locator('#double-controls input').nth(i).fill(String(val));
   await page.locator('#double-fire').click();assert.match(await page.locator('#double-status').innerText(),/2 \/ 2 동시 수신 성공/);
   assert.equal(await page.locator('#double-next').isDisabled(),index===11);
   if(index===0){await page.locator('#double-next').click();assert.equal(await page.locator('#double-stage').inputValue(),'1')}
  }
  await page.reload();await page.waitForSelector('#double-fire');
  assert.match(await page.locator('#double-progress').innerText(),/완료 3 \/ 12/);
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('fw-optical-progress-v1'),localStorage.getItem('fw-optical-spectrum-split-v1')]),[null,null]);
  await page.getByRole('link',{name:'Chapter 5 · Spectrum Split'}).click();await page.waitForSelector('#spectrum-fire');
  await page.getByRole('link',{name:'Chapter 6 · Double Beam'}).click();await page.waitForSelector('#double-fire');
  await page.getByRole('link',{name:'Chapter 3 · Practice'}).click();assert.equal(await page.locator('#scene').count(),1);assert.equal(await page.locator('#fire').count(),1);
  assert.deepEqual(errors,[]);console.log('Double Beam + Spectrum + Practice regression passed at '+width);
  await page.close();
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
