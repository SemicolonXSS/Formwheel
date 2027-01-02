'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),vm=require('node:vm'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const evidence=JSON.parse(fs.readFileSync(path.join(root,'docs/FWES-SOURCE-AUDIT-2026-12-27.json'),'utf8')).filter(x=>!x.error);
const source=fs.readFileSync(path.join(root,'assets/app.js'),'utf8');
const catalog=vm.runInNewContext(source.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/)[1]);
const legacy=vm.runInNewContext('('+source.match(/const projectFwesLegacyReview = Object.freeze\((\{[\s\S]*?\n\})\);/)[1]+')');
const hidden=['DAILY CHALLENGE','Game Festival','PLAY PASSPORT','TIME CAPSULE'];
const merged=['ALARM','Animation','Atom','Battle','Decode','FORK LAB','IMPACT MAP','LOOP','PROJECT RUSH','PROMPT','Spotlight','Vote','Whiteboard'];
const visible=Array.from(catalog.filter(p=>!p.mergedInto&&!p.retired&&!p.hubHidden&&!p.hubCommon),p=>p.name).sort();
assert.equal(catalog.length,92);
assert.deepEqual(Array.from(catalog.filter(p=>p.hubHidden),p=>p.name).sort(),hidden);
assert.deepEqual(Array.from(catalog.filter(p=>p.mergedInto),p=>p.name).sort(),merged);
assert.equal(visible.length,74);
const expectedScores=new Map(evidence.map(e=>[e.name,{score:e.scoreHundredths,date:e.reviewDate||'2026-12-27'}]));
for(const [name,score] of Object.entries(legacy)){assert.ok(!expectedScores.has(name),name);expectedScores.set(name,{score,date:'2026-12-23'});}
assert.equal(expectedScores.size,77);
assert.deepEqual(expectedScores.get("FORM GROUP"),{score:914,date:"2026-12-31"});
for(const name of hidden)assert.ok(expectedScores.has(name),'Hidden project evidence must be preserved: '+name);
assert.equal(visible.filter(n=>expectedScores.has(n)).length,70);

function localFile(url){const pathname=new URL(url).pathname;if(!pathname.startsWith('/Formwheel/'))return null;let file=path.resolve(root,decodeURIComponent(pathname.slice('/Formwheel/'.length)));if(!file.startsWith(root+path.sep)&&file!==root)return null;if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;}
const server=http.createServer((req,res)=>{const file=localFile(new URL(req.url,'http://localhost'));if(!file){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{}),args:['--no-sandbox']});
 try{
 for(const width of [320,390,1280]){
  const mobile=width<700,context=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
  await context.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();if(url.startsWith('https://semicolonxss.github.io/Formwheel/')){const file=localFile(url);if(file)return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});}return route.abort()});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'index.html?utm_source=chatgpt',{waitUntil:'load'});
  await page.locator('#cards>.card').first().waitFor({state:'visible'});
  const group=page.locator('#cards>.card[data-hub-common]');assert.equal(await group.count(),1);assert.equal(await group.locator('.fw-maturity,.fw-rank-league').count(),2);const groupReview=expectedScores.get("FORM GROUP");assert.ok((await group.locator('.fw-maturity-caption').textContent()).includes((groupReview.score/100).toFixed(2)));assert.ok((await group.locator('.fw-maturity').getAttribute("title")).includes(groupReview.date));assert.equal(await group.locator('.fw-playfirst-pin').count(),1);
  const rows=await page.locator('#cards>.card:not([data-hub-common])').evaluateAll(cards=>cards.map(c=>({name:c.dataset.discoveryName,caption:c.querySelector('.fw-maturity-caption')?.textContent||'',detail:c.querySelector('.fw-maturity')?.textContent||'',value:c.querySelector('.fw-maturity [role=progressbar]')?.getAttribute('aria-valuenow'),title:c.querySelector('.fw-maturity')?.title||''})));
  assert.equal(rows.length,74);
  assert.deepEqual(rows.map(r=>r.name).sort(),visible);
  for(const name of hidden.concat(merged))assert.ok(!rows.some(r=>r.name===name),'Integrated card must be hidden: '+name);
  for(const row of rows){
   const e=expectedScores.get(row.name);
   if(!e){assert.ok(['FORM STACK','FORM SLIDE','FORM LAW','FORM ECHO'].includes(row.name));assert.equal(row.value,null);continue;}
   assert.ok(row.caption.includes((e.score/100).toFixed(2)+'/10'),row.name);
   assert.ok(row.detail.includes('정적 부분평가 14% · 실행 미검증'),row.name);
   assert.equal(Number(row.value),e.score/10,row.name);
   assert.ok(row.title.includes(e.date),row.name);
  }
  assert.deepEqual(rows.filter(r=>r.detail.includes('점수 없음')).map(r=>r.name).sort(),['FORM ECHO','FORM LAW','FORM SLIDE','FORM STACK']);
  assert.ok(rows.find(r=>r.name==='Grid').detail.includes('정적 부분평가 14%'));
  assert.match(rows.find(r=>r.name==='Reflex').title,/2026-12-23/);
  assert.deepEqual(errors,[]);
  console.log('PASS actual Hub 70 provisional scores + four pending STACK/SLIDE/LAW/ECHO; 17 integrated cards absent',width);
  await context.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
