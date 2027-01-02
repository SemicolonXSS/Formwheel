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
 for(const [width,height,theme] of [[1280,844,'collection-semicolon'],[390,844,'collection-semicolon']]){
  const mobile=width<700,context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
  if(theme)await context.addInitScript(theme=>localStorage.setItem('formwheel_rapid_shop_beta_v1',JSON.stringify({purchases:[{theme,refunded:false}],equipped:theme})),theme);
  await context.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();if(url.startsWith('https://semicolonxss.github.io/Formwheel/')){const file=localFile(url);if(file)return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});}return route.abort()});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'index.html?utm_source=chatgpt'+(theme?'&fwTheme='+theme:''),{waitUntil:'load'});
  if(theme)await page.waitForFunction(theme=>document.body.dataset.fwGlobalTheme===theme,theme);

  await page.locator('#cards>.card').first().waitFor({state:'visible'});
  const read=()=>page.locator('#cards>.card:visible').evaluateAll(cards=>cards.map(c=>({name:c.dataset.discoveryName,notice:c.querySelector('[role=note]')?.textContent||''})));
  let rows=await read();
  assert.equal(rows.length,hubVisibleCount);
  const red=[];
  const teal=[];
  const verified=['Time','Dice Duel','Quiz','Wheel Battle','Piano','Risk','GCrown','Vault','Chat','Fate','Spy','PVP','Scribble','Music'];
  for(const name of verified)assert.equal(rows.find(a=>a.name===name)?.notice,'',name+' should have no maintenance badge');
  for(const name of red)assert.ok(rows.find(a=>a.name===name)?.notice.includes('수정 필요'),name);
  for(const name of teal)assert.ok(rows.find(a=>a.name===name)?.notice.includes('실전 테스트'),name);
  assert.equal(rows.find(a=>a.name==='Marble').notice,'');assert.equal(rows.filter(a=>a.notice).length,red.length+teal.length);
  const filter=page.locator('#firebaseFilter');
  if(!await filter.isVisible())await page.locator('#fw-filter-toggle').click();
  await filter.selectOption('red');rows=await read();assert.deepEqual(rows.map(x=>x.name).sort(),red.sort());
  await filter.selectOption('test');rows=await read();assert.deepEqual(rows.map(x=>x.name).sort(),teal.sort());
  await filter.selectOption('clear');rows=await read();assert.ok(rows.some(x=>x.name==='Marble'));assert.equal(rows.length,hubVisibleCount);
  await filter.selectOption('all');assert.equal((await read()).length,hubVisibleCount);
  const restored=[["Holdem","CHAOS HOLD'EM","holdem.html","game"],["predict","PREDICT","predict.html","game"]];
  const search=page.locator('#search');
  for(const [query,name,route,category] of restored){
   await page.locator('#fw-horizon-nav [data-horizon-view="'+category+'"]').click();
   const card=page.locator('#cards>.card').filter({has:page.getByRole('heading',{name,exact:true})});
   await card.waitFor({state:'visible'});
   await search.fill(query);
   await card.waitFor({state:'visible'});
   assert.equal(await card.locator('a.fw-card-keywords').getAttribute('href'),'https://semicolonxss.github.io/Formwheel/'+route);
   await search.fill('');
  }
  // Quick launcher must discover the restored game by its plain-text spelling.
  await page.locator('#fw-command-open').click();
  await page.locator('.fw-command-search').fill('Holdem');
  assert.equal(await page.locator('.fw-command-result').filter({hasText:"CHAOS HOLD'EM"}).count(),1);
  await page.locator('.fw-command-search').fill('FORM WORLD');
  assert.equal(await page.locator('.fw-command-result').filter({hasText:'FORM WORLD'}).count(),1);
  await page.locator('.fw-command-search').fill('Maker Studio');
  assert.equal(await page.locator('.fw-command-result strong').filter({hasText:/^Maker Studio$/}).count(),1);
  await page.keyboard.press('Escape');
  console.log('PASS restored catalog search, categories, links, quick launcher',width);
  console.log('PASS status badges and filters',width);assert.deepEqual(errors,[]);await context.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
