// Local browser smoke tests; run with Playwright installed: node --test tests/form-revival-browser.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
async function setup(t,file){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:375,height:812}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.hostname!=='revival.test')return route.abort();
  const local=path.join(root,u.pathname.slice(1));
  if(!local.startsWith(root+path.sep)||!fs.existsSync(local)||!fs.statSync(local).isFile())return route.abort();
  await route.fulfill({body:fs.readFileSync(local),contentType:local.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8'});
 });
 await page.goto('http://revival.test/'+file);return {page,errors};
}
test('Random Lab: all eight experiments and daily full run',async t=>{
 const {page,errors}=await setup(t,'random-lab.html');
 const start=page.locator('#de-start'),stop=page.locator('#de-stop');
 for(const mode of ['color','reverse','number','gravity','memory','fake','pattern','rule']){
  await page.selectOption('#de-mode',mode);await start.click();
  await page.locator('#de-options button').first().waitFor({timeout:6000});
  assert.ok(await page.locator('#de-options button').count()>=3);
  await page.locator('#de-options button').first().click();await stop.click();
 }
 await page.selectOption('#de-mode','daily');await start.click();
 const cue=await page.locator('#de-cue').innerText();await stop.click();await start.click();assert.equal(await page.locator('#de-cue').innerText(),cue);
 for(let i=0;i<5;i++){await page.locator('#de-options button:not([disabled])').first().click({timeout:6000})}
 await page.waitForFunction(()=>document.querySelector('#de-cue').textContent.includes('실험 완료'));
 assert.ok(await page.locator('#de-share').isEnabled());assert.equal(await page.locator('#de-history li').count(),1);
 await page.reload();assert.equal(await page.locator('#de-history li').count(),1);assert.deepEqual(errors,[]);
});
test('LOOP: Studio editing, validation, scene save/load, legacy isolation',async t=>{
 const {page,errors}=await setup(t,'loop.html');
 await page.evaluate(()=>localStorage.setItem('formwheel-loop-v2',JSON.stringify({enabled:Array(16).fill(true),bpm:90})));
 await page.reload();assert.equal(await page.locator('#bpm').inputValue(),'90');
 await page.selectOption('#ls-length','32');const track=page.locator('#ls-tracks article').first();
 await track.locator('input[type=number]').first().fill('32');await track.locator('input[type=number]').first().dispatchEvent('change');
 const b=page.locator('#ls-tracks article').first().locator('button.step').nth(20);
 await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true');
 await page.locator('#ls-store-scene').click();await page.locator('#ls-clear').click();assert.equal(await b.getAttribute('aria-pressed'),'false');
 await page.locator('#ls-load-scene').click();assert.equal(await b.getAttribute('aria-pressed'),'true');
 await page.locator('#ls-save').click();await page.locator('#loop-studio summary').click();await page.locator('#ls-export').click();
 const share=await page.locator('#ls-code').inputValue();assert.equal(JSON.parse(share).length,32);
 await page.locator('#ls-code').fill('{}');await page.locator('#ls-import').click();assert.match(await page.locator('#ls-status').innerText(),/지원하지 않는/);
 await page.reload();assert.equal(await b.getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#bpm').inputValue(),'90');
 await page.locator('#ls-play').click();await page.waitForFunction(()=>document.querySelector('#ls-play').textContent.includes('정지'));await page.locator('#ls-play').click();
 assert.deepEqual(errors,[]);
});
test('PARTY: local team tournament, voting, scores, persistence',async t=>{
 const {page,errors}=await setup(t,'party.html');
 await page.selectOption('#arena-format','team');await page.locator('#arena-create').click();
 for(let i=0;i<4;i++)await page.locator('#arena-players button').nth(i).click();
 await page.getByRole('button',{name:'투표 시작'}).click();
 for(let round=0;round<3;round++){
  for(let i=0;i<4;i++)await page.locator('#arena-votes select').nth(i).selectOption(String(round));
  await page.getByRole('button',{name:'투표 확정'}).click();
  await page.getByRole('button',{name:'경기 종료 · 결과 입력'}).click();
  for(let i=0;i<4;i++)await page.locator('#arena-results input').nth(i).fill(String(70+i));
  await page.getByRole('button',{name:'결과 확정'}).click();
 }
 assert.match(await page.locator('#arena-phase').innerText(),/대회 완료/);
 assert.match(await page.locator('#arena-results').innerText(),/TEAM B 216/);
 await page.reload();assert.match(await page.locator('#arena-phase').innerText(),/대회 완료/);assert.equal(await page.locator('#arena-history p').count(),1);
 assert.deepEqual(errors,[]);
});
