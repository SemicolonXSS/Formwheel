// Optional smoke test: start a static server on NEXUS_URL before running.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
 for(const width of [375,768,1280]){
  const page=await browser.newPage({viewport:{width,height:800}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://formwheel-default-rtdb.firebaseio.com/**',route=>route.fulfill({json:{schema:2,updatedAt:Date.now(),league:{day:Math.floor((Date.now()+32400000)/86400000),model:2,projects:{reflex:{activityQualified:true,points:{weekUsers:6}}}}},headers:{'access-control-allow-origin':'*'}}));
  await page.addInitScript(()=>{localStorage.setItem('fw-polyrhythm-best','60');localStorage.setItem('fw_reflex_solo_history_v1','[{"rounds":3,"success":3,"avg":200}]')});
  await page.goto(process.env.NEXUS_URL||'http://127.0.0.1:8765/nexus.html');
  await page.waitForFunction(()=>document.getElementById('energies').children.length===8&&!document.querySelector('#recipes button').disabled);
  await page.locator('#recipes button').first().click();
  await page.waitForFunction(()=>document.getElementById('cores').textContent==='1');
  await page.reload();
  await page.waitForFunction(()=>document.getElementById('cores').textContent==='1');
  await page.waitForFunction(()=>document.getElementById('community-status').textContent.includes('1/8'));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);
  console.log(width+'px: 8 energies, fusion, reload, community, no overflow');
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
