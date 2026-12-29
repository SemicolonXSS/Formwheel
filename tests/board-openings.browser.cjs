const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../board');
(async()=>{const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}});let catalogRequests=0,errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());if(!url.pathname.startsWith('/Formwheel/board/'))return route.abort();
   const f=url.pathname.slice('/Formwheel/board/'.length)||'index.html',file=path.resolve(root,f);
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()||f==='online.js')return route.abort();
   if(f.startsWith('opening'))catalogRequests++;
   const mime=f.endsWith('.json')?'application/json':f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':'text/css';
   return route.fulfill({status:200,contentType:mime,body:fs.readFileSync(file)});
  });
  await page.goto('https://semicolonxss.github.io/Formwheel/board/');
  assert.equal(catalogRequests,0);
  await page.locator('#opening-panel summary').click();
  await page.locator('#opening-status').filter({hasText:'개 오프닝 수순'}).waitFor();
  assert.equal(catalogRequests,13);
  const move=async(a,b)=>{await page.locator('#board button[aria-label^="'+a+' "]').click();await page.locator('#board button[aria-label^="'+b+' "]').click()};
  await move('e2','e4');await move('e7','e5');await move('g1','f3');await move('b8','c6');await move('f1','b5');
  assert.match(await page.locator('#opening-name').textContent(),/루이 로페츠/);
  assert.match(await page.locator('#opening-moves').textContent(),/e2e4.*b8c6.*f1b5/);
  assert.ok(await page.locator('#opening-next li').count()>0);
  await page.locator('#undo').click();await move('f1','c4');
  assert.match(await page.locator('#opening-name').textContent(),/이탈리안/);
  await page.evaluate(()=>{window.FormwheelBoardOnline={isOnline:()=>true,canMove:()=>true};window.FormwheelBoardBridge.render()});
  assert.match(await page.locator('#opening-tip').textContent(),/온라인 대국 중/);
  assert.equal(await page.locator('#opening-next li').count(),0);
  await page.evaluate(()=>{delete window.FormwheelBoardOnline;window.FormwheelBoardBridge.render()});
  await page.locator('[data-game="dots16"]').click();assert.equal(await page.locator('#opening-panel').isVisible(),false);
  await page.locator('[data-game="chess"]').click();assert.equal(await page.locator('#opening-panel').isVisible(),true);assert.match(await page.locator('#opening-name').textContent(),/시작 위치/);
  assert.equal(catalogRequests,13);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);
  console.log('PASS opening catalog, legal variations, Ruy Lopez, Italian, no online hints, undo and no extra fetch',width);await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
