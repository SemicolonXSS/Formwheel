const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:800}});
  await page.route('**/*',async r=>{
   const url=new URL(r.request().url());
   if(url.origin!=='http://127.0.0.1:8765')return r.abort();
   const file=path.resolve(__dirname,'..','.'+url.pathname);
   if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404,body:''});
   const ext=path.extname(file),type=ext==='.html'?'text/html':/\.m?js$/.test(ext)?'text/javascript':ext==='.css'?'text/css':'application/octet-stream';
   return r.fulfill({path:file,contentType:type});
  });
  await page.goto('http://127.0.0.1:8765/code.html?utm_source=chatgpt');
  await page.locator('#ce-open').click();
  await page.locator('#ce-dialog').waitFor({state:'visible'});
  const initial=await page.locator('#editor').inputValue();
  await page.locator('#ce-input').fill('1 2');await page.getByRole('button',{name:'반례 검사'}).click();
  assert.match(await page.locator('#ce-result').innerText(),/같은 결과/);
  await page.locator('#ce-hint').click();assert.match(await page.locator('#ce-hint-text').innerText(),/0보다 작다면/);
  await page.locator('#ce-input').fill('-3 -5');await page.getByRole('button',{name:'반례 검사'}).click();
  assert.match(await page.locator('#ce-result').innerText(),/반례 발견/);
  assert.match(await page.locator('#ce-progress').innerText(),/1 \/ 9/);
  assert.equal(await page.locator('#editor').inputValue(),initial);
  const fit=await page.locator('#ce-dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.getBoundingClientRect().right<=innerWidth+1);
  assert.equal(fit,true,'dialog fits '+width);
  await page.locator('#ce-next').click();assert.match(await page.locator('#ce-prompt').innerText(),/홀수/);
  await page.locator('#ce-close').click();await page.reload();
  await page.locator('#ce-open').click();assert.match(await page.locator('#ce-progress').innerText(),/1 \/ 9/);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#ce-dialog').isVisible(),false);
  assert.equal(await page.locator('#test-case-studio').count(),1);
  await page.close();console.log('PASS '+width);
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
