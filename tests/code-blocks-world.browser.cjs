const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const width of [320,390,1280]){
 const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.route('**/*',async r=>{const url=new URL(r.request().url());if(url.origin!=='http://local.test'||!url.pathname.startsWith('/Formwheel/'))return r.abort();const f=path.resolve(__dirname,'..',url.pathname.slice(11));if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});const ext=path.extname(f);return r.fulfill({path:f,contentType:ext==='.html'?'text/html':/\.m?js$/.test(ext)?'text/javascript':ext==='.css'?'text/css':'application/octet-stream'});});
 await page.goto('http://local.test/Formwheel/code-blocks.html?utm_source=chatgpt');
 await page.locator('#examples').selectOption('world');await page.locator('#load-example').click();
 await page.locator('#world-editor select').nth(1).selectOption('1');await page.locator('[data-stack=signal]').click();assert.equal(await page.locator('[data-block-type=switchScene]').count(),1);
 await page.locator('#world-editor select').nth(1).selectOption('0');await page.locator('#run').click();
 await page.getByRole('button',{name:'보내는 친구'}).click();await page.getByRole('button',{name:'주인공'}).waitFor();assert.match(await page.locator('#position').innerText(),/장면 2/);await page.locator('#stop').click();
 await page.reload();assert.equal(await page.locator('#world-editor select').nth(1).locator('option').count(),2);
 await page.getByRole('button',{name:'＋ 오브젝트',exact:true}).click();assert.equal(await page.locator('#world-editor select').nth(1).locator('option').count(),3);
 await page.locator('#undo').click();assert.equal(await page.locator('#world-editor select').nth(1).locator('option').count(),2);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width);
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
