'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname.replace(/^\/Formwheel\//,'');if(!p||p.includes('..'))return res.writeHead(404).end();try{res.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.css')?'text/css':'text/javascript; charset=utf-8');res.end(fs.readFileSync(path.join(root,p)))}catch{return res.writeHead(404).end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});try{
for(const width of [320,390,1280]){
 const mobile=width<500,c=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile});await c.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'parking.html');await p.waitForFunction(()=>document.querySelector('#stageTitle').textContent);
 assert.equal(await p.locator('#stage option').count(),55);
 assert.ok(await p.evaluate(()=>Boolean(document.querySelector('#gamePanel').compareDocumentPosition(document.querySelector('#parkingOfficialMaps'))&Node.DOCUMENT_POSITION_FOLLOWING)));
 assert.ok(await p.evaluate(()=>Boolean(document.querySelector('#modeHelp').compareDocumentPosition(document.querySelector('#map'))&Node.DOCUMENT_POSITION_FOLLOWING)));
 if(!mobile){const map=await p.locator('#map').boundingBox(),help=await p.locator('#modeHelp').boundingBox();assert.ok(help.y+help.height<=map.y);assert.ok(map.y+map.height<=844,'initial playfield should fit the desktop viewport: '+JSON.stringify(map));}

 if(mobile)await p.locator('#mobileMenu').click();
 await p.locator('#mode').selectOption('drift');assert.equal(await p.locator('#driftStage option').count(),10);assert.equal(await p.locator('#vehicle').inputValue(),'22');assert.ok(await p.locator('#vehicle').isDisabled());assert.match(await p.locator('#stageSub').textContent(),/DRIFT 1\/10/);
 for(let i=0;i<10;i++){await p.locator('#driftStage').selectOption(String(i));assert.match(await p.locator('#stageSub').textContent(),new RegExp('DRIFT '+(i+1)+'/10'))}
 if(mobile)await p.locator('#mobileOpen').click();
 await p.locator('#aiDemo').click();await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('AI 성공'),{},{timeout:15000});await p.locator('#aiDemo').click();
 if(mobile)await p.locator('#mobileMenu').click();
 await p.locator('#mode').selectOption('free');assert.match(await p.locator('#hitsLabel').textContent(),/주차/);assert.ok(await p.locator('#vehicle').isEnabled());await p.locator('#vehicle').selectOption('20');assert.ok(await p.locator('#parkingSpecial').isVisible() || mobile);
 await p.locator('#mode').selectOption('track');assert.match(await p.locator('#hitsLabel').textContent(),/랩/);assert.ok(await p.locator('#parkingSpecial').isHidden());await p.locator('#vehicle').selectOption('22');await p.locator('#keyboardLayout').selectOption('wasd');if(mobile)await p.locator('#mobileOpen').click();
 if(mobile){const b=p.locator('[data-input=gas]');const box=await b.boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.waitForTimeout(650);await p.mouse.up()}else{await p.keyboard.down('w');await p.waitForTimeout(650);await p.keyboard.up('w')}
 assert.ok(Number(await p.locator('#speed').textContent())>0);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(mobile)await p.locator('#mobileMenu').click();await p.locator('#parkingRespawn').click();assert.equal(await p.locator('#speed').textContent(),'0');await p.locator('#mode').selectOption('stage');assert.ok(await p.locator('#driftSetting').isHidden());assert.match(await p.locator('#stageSub').textContent(),/1 \/ 55/);assert.equal(new URL(p.url()).pathname,'/Formwheel/parking.html');
 assert.deepEqual(errors,[]);console.log('PASS main drift, free & track '+width+'px');await c.close();
}
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
