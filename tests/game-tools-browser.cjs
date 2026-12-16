'use strict';
// Real production pages, isolated from all remote services and production data.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');const f=path.resolve(root,decodeURIComponent(u.pathname.replace(/^\/Formwheel\//,'')));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png'})[path.extname(f)]||'text/html; charset=utf-8');res.end(fs.readFileSync(f));});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{})});try{
 const context=await browser.newContext();await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));const url=f=>'http://127.0.0.1:'+server.address().port+'/Formwheel/'+f;
 await page.goto(url('maker/index.html'));
 const payload=data=>({name:'game.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 const game={version:1,title:'Valid legacy game',genre:'maze',grid:Array(96).fill('empty'),events:[]};game.grid[0]='start';game.grid[95]='goal';
 await page.locator('#import').setInputFiles(payload({...game,title:'Invalid inherited tiles',grid:Array(96).fill('toString')}));
 await page.waitForFunction(()=>document.getElementById('message').textContent.includes('올바르지'));
 const {version,...legacy}=game;await page.locator('#import').setInputFiles(payload(legacy));await page.waitForFunction(()=>document.getElementById('title').value==='Valid legacy game');
 await page.locator('#import').setInputFiles(payload({...game,version:999,title:'Future version'}));await page.waitForFunction(()=>document.getElementById('message').textContent.includes('올바르지'));
 assert.equal(await page.locator('#title').inputValue(),'Valid legacy game');
 page.once('dialog',d=>d.accept('__proto__'));await page.locator('#save').click();assert.equal(await page.evaluate(()=>Object.hasOwn(JSON.parse(localStorage.getItem('formwheel.maker.games.v1')),'__proto__')),true);
 console.log('PASS browser: Maker rejects inherited tile names and future versions, preserves legacy games, and saves reserved-looking IDs');
 await page.goto(url('calendar.html'));await page.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='fw-calendar-v1')throw new DOMException('quota','QuotaExceededError');return original.call(this,key,value);};});
 await page.locator('#add').click();await page.locator('#title').fill('Unsaved appointment');await page.locator('#form button[type=submit]').click();assert.equal(await page.locator('#editor').evaluate(e=>e.open),true);assert.equal(await page.locator('#title').inputValue(),'Unsaved appointment');assert.match(await page.locator('#formError').textContent(),/유지/);
 console.log('PASS browser: failed Calendar storage keeps the draft open and intact');
 await page.goto(url('sudoku.html'));assert.equal(await page.locator('#board > [role=row]').count(),9);assert.equal(await page.locator('#board > [role=row] > [role=gridcell]').count(),81);await page.locator('[role=gridcell]').first().click();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#board .selected').count(),1);
 console.log('PASS browser: Sudoku row hierarchy preserves cell selection and keyboard movement');
 assert.deepEqual(errors,[]);await context.close();
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
