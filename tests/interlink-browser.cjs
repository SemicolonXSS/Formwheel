// Run against a local static server; no live Firebase requests.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.INTERLINK_URL||'http://127.0.0.1:8765';
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 try {
  for(const width of [375,1280]){
   const context=await browser.newContext({viewport:{width,height:900}});
   await context.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
   const page=await context.newPage();
   await page.goto(base+'/nexus.html#interlink');
   const root=page.locator('#interlink');
   await root.getByRole('button',{name:'CREATE',exact:true}).click();
   assert.equal(await root.getByRole('button',{name:'연결 시작',exact:true}).count(),5);
   await root.locator('article').filter({hasText:'만든 리듬으로 연습'}).getByRole('button',{name:'연결 시작'}).click();
   await page.waitForURL('**/loop.html');
   // Seed the same local shape LOOP's actual save button writes.
   await page.evaluate(()=>localStorage.setItem('formwheel-loop-v2',JSON.stringify({enabled:Array.from({length:16},(_,i)=>i%4===0),bpm:128})));
   const panel=page.locator('#fw-interlink-context');
   await panel.getByRole('textbox').fill('4 step accents');
   await panel.getByRole('button',{name:'기록 전달하고 다음 단계'}).click();
   await page.waitForURL('**/polyrhythm.html');
   await panel.getByText('메모: 4 step accents').waitFor();
   assert.match(await panel.innerText(),/BPM: 128.*스텝 수: 4/);
   await page.evaluate(()=>localStorage.setItem('fw-polyrhythm-best','420'));
   await panel.getByRole('textbox').fill('rhythm observation');
   await panel.getByRole('button',{name:'기록 정리하고 NEXUS로'}).click();
   await page.waitForURL('**/nexus.html#interlink');
   await root.getByText('메모: rhythm observation').waitFor();
   assert.match(await root.innerText(),/최고 점수: 420/);
   await page.reload();
   await root.getByText('메모: rhythm observation').waitFor();
   await root.getByRole('button',{name:'연결 기록 지우기'}).click();
   await root.getByRole('button',{name:'PLAY',exact:true}).click();
   const reverse=root.locator('article').filter({hasText:'만든 리듬으로 연습'});
   assert.match(await reverse.innerText(),/PLAY → CREATE/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.goto(base+'/loop.html');
   assert.equal(await page.locator('#fw-interlink-context').count(),0);
   await context.close();
   console.log(width+'px: two-step record transfer, reload, clear, reverse, normal page unchanged');
  }
  const context=await browser.newContext();
  await context.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw new Error('blocked')}}));
  await context.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  const page=await context.newPage();await page.goto(base+'/nexus.html#interlink');
  const root=page.locator('#interlink');
  await root.getByRole('button',{name:'연결 시작'}).first().click();
  await root.getByRole('status').filter({hasText:'이 탭에 연결 기록을 저장할 수 없습니다.'}).waitFor();
  assert.equal(await root.getByRole('link',{name:'LOOP',exact:true}).count(),1);
  await context.close();
  console.log('blocked session storage: message and direct navigation fallback');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
