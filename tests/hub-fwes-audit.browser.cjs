'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const evidence=JSON.parse(fs.readFileSync(path.join(root,'docs/FWES-SOURCE-AUDIT-2026-12-27.json'),'utf8')).filter(x=>!x.error);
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
  const rows=await page.locator('#cards>.card').evaluateAll(cards=>cards.map(c=>({name:c.dataset.discoveryName,caption:c.querySelector('.fw-maturity-caption')?.textContent||'',detail:c.querySelector('.fw-maturity')?.textContent||'',value:c.querySelector('.fw-maturity [role=progressbar]')?.getAttribute('aria-valuenow'),title:c.querySelector('.fw-maturity')?.title||''})));
  assert.equal(rows.length,71);
  for(const e of evidence){
   const row=rows.find(r=>r.name===e.name);
   assert.ok(row,e.name);
   assert.ok(row.caption.includes((e.scoreHundredths/100).toFixed(2)+'/10'),e.name);
   assert.ok(row.detail.includes('정적 부분평가 14% · 실행 미검증'),e.name);
   assert.equal(Number(row.value),e.scoreHundredths/10);
   assert.ok(row.title.includes(e.reviewDate||'2026-12-27'));
  }
  assert.deepEqual(rows.filter(r=>r.detail.includes('점수 없음')).map(r=>r.name),['FORM ECHO']);
  assert.ok(rows.find(r=>r.name==='Grid').detail.includes('정적 부분평가 14%'));
  assert.match(rows.find(r=>r.name==='Reflex').title,/2026-12-23/);
  assert.deepEqual(errors,[]);
  console.log('PASS actual Hub 74 existing provisional scores + one pending ECHO',width);
  await context.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
