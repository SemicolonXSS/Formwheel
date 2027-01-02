'use strict';
const {hubVisibleCount}=require('./fixtures/catalog-expectations.cjs');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
function localFile(url){const pathname=new URL(url).pathname;if(!pathname.startsWith('/Formwheel/'))return null;let file=path.resolve(root,decodeURIComponent(pathname.slice('/Formwheel/'.length)));if(!file.startsWith(root+path.sep)&&file!==root)return null;if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;}
const server=http.createServer((req,res)=>{const file=localFile(new URL(req.url,'http://localhost'));if(!file){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});
 try{
 for(const [width,height,theme] of [[1440,900,'collection-cotton-candy'],[390,844,'collection-cotton-candy'],[1280,844,'collection-semicolon'],[1280,844,null],[1640,874,'collection-semicolon'],[1280,844,'level2-astral-bloom'],[390,844,'collection-semicolon'],[320,740,'collection-semicolon'],[768,1024,null],[844,390,null],[1440,900,null]]){
  const mobile=width<700||width===844,context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
  if(theme)await context.addInitScript(theme=>localStorage.setItem('formwheel_rapid_shop_beta_v1',JSON.stringify({purchases:[{theme,refunded:false}],equipped:theme})),theme);
  await context.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();if(url.startsWith('https://semicolonxss.github.io/Formwheel/')){const file=localFile(url);if(file)return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});}return route.abort()});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'index.html?utm_source=chatgpt'+(theme?'&fwTheme='+theme:''),{waitUntil:'load'});
  if(theme)await page.waitForFunction(theme=>document.body.dataset.fwGlobalTheme===theme,theme);
  // Polish regression: the three stats and their connection notes must remain visible.
  const presence=await page.evaluate(()=>{
   const root=document.getElementById('fw-live-presence'),nav=document.getElementById('fw-horizon-nav');
   return {notes:['fw-live-note','fw-total-visitor-note'].map(id=>{const el=document.getElementById(id),style=getComputedStyle(el);return {display:style.display,font:parseFloat(style.fontSize),height:el.getBoundingClientRect().height}}),navHeight:nav.getBoundingClientRect().height,clearance:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fw-hub-nav-clearance')),statsWidth:root.getBoundingClientRect().width,statsScrollWidth:root.scrollWidth};
  });
  for(const note of presence.notes){assert.notEqual(note.display,'none');assert.ok(note.font>=12&&note.height>0,JSON.stringify(note));}
  assert.ok(presence.clearance>=presence.navHeight,JSON.stringify(presence));
  assert.ok(presence.statsScrollWidth<=presence.statsWidth+2,JSON.stringify(presence));
  const read=()=>page.evaluate(()=>{const header=document.querySelector('body > header'),nav=document.getElementById('fw-horizon-nav'),h=header.getBoundingClientRect(),n=nav.getBoundingClientRect(),last=nav.lastElementChild.getBoundingClientRect();return {scroll:scrollY,headerPosition:getComputedStyle(header).position,headerTop:h.top,headerBottom:h.bottom,navTop:n.top,navBottom:n.bottom,navPosition:getComputedStyle(nav).position,navRight:n.right,navLeft:n.left,lastRight:last.right,mainLeft:document.getElementById("fw-main-content").getBoundingClientRect().left,innerHeight,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth}});

  const measure=()=>page.evaluate(()=>Object.fromEntries(['#fw-presence-slot','#fw-live-presence','#fw4-featured','#fw-daily-pick','[data-daily-list]','#fw-playfirst-events','#cards'].map(k=>{let e=document.querySelector(k),r=e.getBoundingClientRect();return[k,[r.top,r.height,r.width]]})));
  await page.waitForTimeout(400);const before=await measure();
  await page.evaluate(()=>{const $=id=>document.getElementById(id);$('fw-live-count').textContent='12명';$('fw-live-peak').textContent='12명';$('fw-total-visitor-count').textContent='1,248명';$('fw-live-note').textContent='모든 게임 포함 · 연결됨';$('fw-total-visitor-note').textContent='공개 집계 · 17:10 KST';const host=$('fw-live-presence');const button=document.createElement('button');button.textContent='확인';host.append(button);const notice=document.createElement('div');notice.id='fw-country-notice';notice.style.cssText='font:10px/1.4 system-ui;color:inherit;background:transparent;padding:0;margin:2px 0 6px;max-width:100%;text-align:center;overflow-wrap:anywhere';notice.append('국가 통계 자동 집계 · ipapi.co IP 기반 국가 확인 · ');const a=document.createElement('a');a.href='./privacy.html';a.textContent='개인정보 안내';const b=document.createElement('button');b.textContent='자동 집계 끄기';notice.append(a,b);host.insertAdjacentElement('afterend',notice);});
  await page.waitForTimeout(150);const after=await measure();
  for(const key of ['#fw4-featured','#fw-daily-pick','#fw-playfirst-events','#cards'])assert.ok(Math.abs(after[key][0]-before[key][0])<=1,'delayed presence must not move '+key+' '+JSON.stringify({width,before,after}));
  const strip=page.locator('#fw-presence-slot');
  const shape=await strip.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,innerBackground:getComputedStyle(el.querySelector('#fw-live-presence')).backgroundColor}));
  assert.ok(shape.width<=900.1&&shape.height<=(width<=700?170:115),JSON.stringify({width,theme,shape}));
  assert.equal(shape.innerBackground,'rgba(0, 0, 0, 0)');
  if(process.env.FW_STATS_SCREENSHOT&&theme==='collection-cotton-candy')await strip.screenshot({path:'/tmp/fw-compact-'+width+'.png'});
  const rapid=page.locator('#fw-nav-rapid');
  assert.equal(await rapid.getAttribute('href'),'https://semicolonxss.github.io/Formwheel_Clicker/rapid-shop.html');
  assert.equal(await rapid.isVisible(),true);
  assert.equal(await page.locator('#fw-country-info-placeholder').isVisible(),false);
  assert.equal(await page.locator('#fw-country-notice').isVisible(),true);
  assert.equal(await page.locator('#cards>.card').count(),hubVisibleCount);
  console.log('PASS delayed presence layout and Rapid link',width,theme||'default');
  assert.deepEqual(errors,[]);
  await context.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
