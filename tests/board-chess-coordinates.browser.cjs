const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const root=__dirname+'/..';
(async()=>{const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const width of [320,390,1280]){
 const page=await browser.newPage({viewport:{width,height:900}});
 await page.route('**/*',async route=>{const url=new URL(route.request().url());const files={'/Formwheel/board/':['board/index.html','text/html'],'/Formwheel/board/board.css':['board/board.css','text/css'],'/Formwheel/board/board.js':['board/board.js','application/javascript']};const item=files[url.pathname];if(item)return route.fulfill({status:200,contentType:item[1],body:fs.readFileSync(root+'/'+item[0],'utf8')});return route.abort()});
 await page.goto('https://semicolonxss.github.io/Formwheel/board/');
 const labels=await page.evaluate(()=>{const b=document.getElementById('board'),r=document.getElementById('chess-ranks'),f=document.getElementById('chess-files'),rect=x=>x.getBoundingClientRect();return {r:r.textContent,f:f.textContent,count:b.children.length,rankBefore:rect(r).right<=rect(b).left+.1,fileAfter:rect(f).top>=rect(b).bottom-.1,noOverflow:document.documentElement.scrollWidth<=innerWidth,first:b.children[0]?.getAttribute('aria-label'),last:b.children[63]?.getAttribute('aria-label'),aligned:[...r.children].every((el,i)=>Math.abs((rect(el).y+rect(el).height/2)-(rect(b.children[i*8]).y+rect(b.children[i*8]).height/2))<2)&&[...f.children].every((el,i)=>Math.abs((rect(el).x+rect(el).width/2)-(rect(b.children[i]).x+rect(b.children[i]).width/2))<2)}});
 assert.equal(labels.r,'87654321');assert.equal(labels.f,'abcdefgh');assert.equal(labels.count,64);assert.ok(labels.rankBefore&&labels.fileAfter&&labels.noOverflow&&labels.aligned);assert.match(labels.first,/^a8 /);assert.match(labels.last,/^h1 /);
 await page.getByRole('button',{name:/^e2 /}).click();await page.getByRole('button',{name:/^e4 /}).click();assert.match(await page.locator('#board button').filter({has:page.locator('span.piece-white')}).count().then(String),/^16$/);
 assert.match(await page.getByRole('button',{name:/^e4 /}).getAttribute('aria-label'),/^e4 P$/);
 await page.locator('[data-game="omok"]').click();assert.equal(await page.locator('#chess-files').isVisible(),false);assert.equal(await page.locator('#chess-ranks').isVisible(),false);assert.equal(await page.locator('#board button').count(),225);
 await page.locator('[data-game="chess"]').click();assert.equal(await page.locator('#chess-files').isVisible(),true);
 console.log('PASS coordinate labels and native chess click',width);await page.close()
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
