'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{const {STAGES,solveLevel}=await import('../assets/echo-core.mjs');await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{}),args:['--no-sandbox']});
 try{for(const width of [320,390,1280]){
 const context=await browser.newContext({viewport:{width,height:850},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block'});const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'echo.html');await page.locator('#stage-name').waitFor();assert.equal(await page.locator('#stage-name').textContent(),STAGES[0].name);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const proof=solveLevel(STAGES[0]),keyMap={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',wait:'q'};
 const doMove=async a=>width<700?await page.locator('[data-move="'+a+'"]').click():await page.keyboard.press(keyMap[a]);
 for(const a of proof.loops[0])await doMove(a);assert.equal(await page.locator('#clock').textContent(),'6.0');await page.locator('#rewind').click();assert.equal(await page.locator('#echo-count').textContent(),'1 / 1');
 await page.locator('#retry').click();assert.equal(await page.locator('#echo-count').textContent(),'1 / 1');
 for(const a of proof.finish)await doMove(a);assert.ok(await page.locator('#next').isVisible());assert.equal(await page.locator('#progress').textContent(),'1 / 12');
 await page.locator('#next').click();assert.equal(await page.locator('#stage-name').textContent(),STAGES[1].name);await page.reload();assert.equal(await page.locator('#stage-name').textContent(),STAGES[1].name);assert.equal(await page.locator('#progress').textContent(),'1 / 12');
 assert.deepEqual(errors,[]);console.log('PASS ECHO real browser gameplay and progress',width);await context.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
