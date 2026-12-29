'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname.replace(/^\/Formwheel\//,'');if(!p||p.includes('..'))return res.writeHead(404).end();try{res.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.css')?'text/css':'text/javascript; charset=utf-8');res.end(fs.readFileSync(path.join(root,p)))}catch{return res.writeHead(404).end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
try{for(const w of [320,390,1280]){
 const mobile=w<500,c=await browser.newContext({viewport:{width:w,height:844},isMobile:mobile,hasTouch:mobile});
 await c.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'parking-drift.html');
 await p.waitForURL('**/parking.html?mode=drift');await p.waitForFunction(()=>document.querySelector('#stageTitle').textContent);
 if(mobile)await p.locator('#mobileMenu').click();
 assert.equal(await p.locator('#driftStage option').count(),10);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 for(const i of (mobile?[0,9]:Array.from({length:10},(_,i)=>i))){await p.goto(base+'parking.html?mode=drift&stage='+(i+1));await p.waitForFunction(()=>document.querySelector('#stageTitle').textContent);assert.match(await p.locator('#stageSub').textContent(),new RegExp('DRIFT '+(i+1)+'/10'));assert.equal(await p.locator('#vehicle').inputValue(),'22');}
 assert.deepEqual(errors,[]);await c.close();console.log('PASS Drift legacy redirect and main deep links '+w+'px')
}}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
