const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=__dirname+'/..';
(async()=>{const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const width of [320,390,1280]){
 const page=await browser.newPage({viewport:{width,height:900}});
 await page.route('**/*',async route=>{const url=new URL(route.request().url()),files={'/Formwheel/board/':['board/index.html','text/html'],'/Formwheel/board/board.css':['board/board.css','text/css'],'/Formwheel/board/board.js':['board/board.js','application/javascript']};const item=files[url.pathname];return item?route.fulfill({status:200,contentType:item[1],body:fs.readFileSync(root+'/'+item[0],'utf8')}):route.abort()});
 await page.goto('https://semicolonxss.github.io/Formwheel/board/');
 const cell=i=>page.locator('[data-tactic-cell="'+i+'"]');
 await page.locator('#tactical-picker').selectOption('0');
 await page.locator('#tactical-hint').click();assert.match(await page.locator('#tactical-feedback').textContent(),/퀸/);
 await cell(3).click();await cell(71).click();assert.match(await page.locator('#tactical-feedback').textContent(),/정답/);
 await page.locator('#tactical-next').click();assert.match(await page.locator('#tactical-title').textContent(),/스칼라/);
 await page.locator('#tactical-picker').selectOption('3');await cell(3).click();assert.match(await page.locator('#tactical-feedback').textContent(),/다른 수/);await cell(2).click();assert.match(await page.locator('#tactical-feedback').textContent(),/정답/);
 await page.locator('#tactical-picker').selectOption('6');await cell(3).click();assert.match(await page.locator('#tactical-feedback').textContent(),/정답/);
 await page.locator('#tactical-picker').selectOption('9');await cell(0).click();await cell(1).click();assert.match(await page.locator('#tactical-feedback').textContent(),/정답/);
 assert.match(await page.locator('#tactical-progress').textContent(),/해결 4개/);
 assert.equal(await page.locator('#board button').count(),64);assert.match(await page.locator('#turn').textContent(),/백 차례/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.close();console.log('PASS tactics',width);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
