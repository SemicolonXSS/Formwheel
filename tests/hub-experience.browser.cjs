'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const actual=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert.match(actual,/assets\/hub-experience\.mjs/);
const pageHtml='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><html data-fw-hub-palette="pastel" style="--hp-ink:#000000;--hp-panel:#ffffff;--hp-bg:#fff5fa;--hp-mint:#b7b0ef;--hp-muted:#444444;--hp-accent:#111111;--hp-accent-on:#ffffff"><body><article id="cards"><div class="card" data-discovery-name="Grid"><div class="cardBottom"></div></div><div class="card" data-discovery-name="FORM PARKING"><div class="cardBottom"></div></div></article><p id="fw-hub-palette-feedback">Feedback</p><div id="fw-a21"></div><script type="module" src="/assets/hub-experience.mjs"></script></body></html>';
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/'){res.setHeader('Content-Type','text/html');return res.end(pageHtml)}const f=path.resolve(root,'.'+u.pathname);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});try{
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:800}});
  await page.addInitScript(()=>{localStorage.setItem('fw-grid-selected-stage-v1','1');localStorage.setItem('fw-grid-expedition-v1','{"0":6}');localStorage.setItem('fw:hub:resume:parking:v1','{"mode":"shift","stage":34}')});
  await page.route('https://formwheel-default-rtdb.firebaseio.com/**',route=>route.fulfill({json:{schema:1,total:100,returning:20,gameEntry:{schema:1,recorded:80,engaged:45,denominator:100},updatedAt:Date.now()},headers:{'Access-Control-Allow-Origin':'*'}}));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.getByText('GRID 2단계 이어하기',{exact:true}).waitFor();assert.equal(await page.getByText('SHIFT 34단계 이어하기',{exact:true}).getAttribute('href'),'./parking.html?mode=shift&stage=34');
  await page.locator('#fw-theme-contrast-audit summary').click();await page.getByText('✓ 팔레트 글자 대비 4.5:1 이상',{exact:true}).waitFor();
  await page.locator('#fw-a21-behavior summary').click();await page.getByText('80명 (80.0%)',{exact:true}).waitFor();assert.match(await page.locator('#fw-a21-behavior').innerText(),/실제 게임 시작 버튼 클릭.*아닙니다/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),true);
  console.log('PASS Hub experience '+width);await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
