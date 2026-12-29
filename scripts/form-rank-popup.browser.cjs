// Optional browser regression: npm install --no-save playwright; npx playwright install chromium
// Set CHROMIUM_PATH to use an already installed Chromium. No network or Firebase requests.
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {chromium}=require("playwright");
const path=require("node:path");
const read=p=>readFileSync(path.resolve(__dirname,"..",p),"utf8");
const hub=read("assets/app.js"),index=read("index.html");
const catalog=hub.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/)[0];
const warning=hub.match(/const constructionWarnings = \{[\s\S]*?\n\};/)[0];
const maturity=hub.slice(hub.indexOf("const projectMaturity ="),hub.indexOf("const maturityLabel"));
const ranking=hub.slice(hub.indexOf("const formRankRoutes="),hub.indexOf("const autoOption"));
const daily=hub.slice(hub.indexOf("function dailyPick("),hub.indexOf("(()=>{",hub.indexOf("function kstDay(")));
const cardClick=index.match(/<script id="fw-card-click-20261025">([\s\S]*?)<\/script>/)[1];
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}:{})});
 try{
  const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,deviceScaleFactor:1,hasTouch:true});
  await page.route("**/*",route=>route.abort());
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main id="projects"><div id="cards"></div></main>');
  await page.addScriptTag({content:catalog+"\n"+warning+"\n"+maturity+"\n"+ranking+"\n"+daily+"\n"+`
  function escapeHTML(v){return String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
  const cardsElement=document.getElementById("cards");
  formRankView=formRankBuildView();
  const project=projects.find(p=>Number.isSafeInteger(projectFwesReview[p.name]));
  const pending=projects.find(p=>p.name==="FORM ECHO");
  cardsElement.innerHTML='<article class="card"><h3>'+escapeHTML(project.name)+'</h3>'+formRankCard(project)+'<a href="https://example.invalid/game">Open game</a></article>'+'<article class="card"><h3>'+escapeHTML(pending.name)+'</h3>'+formRankCard(pending)+'<a href="https://example.invalid/echo">Open game</a></article>';
  bindFormRankPopup(cardsElement);
  window.gameOpens=0;
  document.querySelectorAll(".card a").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();window.gameOpens++}));
  `+"\n"+cardClick});
  const trigger=page.locator("button.fw-rank-league").first(),dialog=page.locator("#fw-rank-dialog");
  assert.match(await trigger.innerText(),/^\d+점$/);
  await trigger.tap();
  await dialog.waitFor({state:"visible"});
  assert.equal(await page.evaluate(()=>window.gameOpens),0,"score click must never open project");
  assert.ok((await dialog.innerText()).includes("FWES 잠정 품질"));
  const bounds=await dialog.boundingBox();
  assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=361&&bounds.y+bounds.height<=741,"dialog fits mobile viewport");
  await dialog.getByRole("button",{name:"순위 상세 닫기"}).click();
  await dialog.waitFor({state:"detached"});
  assert.equal(await trigger.evaluate(el=>el===document.activeElement),true,"focus returns to score");
  await trigger.press("Enter");await dialog.waitFor({state:"visible"});
  await page.keyboard.press("Escape");await dialog.waitFor({state:"detached"});
  assert.equal(await page.evaluate(()=>window.gameOpens),0);
  await page.locator(".card h3").first().click();
  assert.equal(await page.evaluate(()=>window.gameOpens),1,"normal card navigation remains functional");
  await page.locator("button.fw-rank-league").nth(1).tap();await dialog.waitFor({state:"visible"});
  assert.ok((await dialog.innerText()).includes("FWES 품질 · 평가 대기"),"unreviewed new projects must remain pending");
  await page.keyboard.press("Escape");await dialog.waitFor({state:"detached"});
  assert.equal(await page.evaluate(()=>window.gameOpens),1);
  console.log("FORM RANK popup: mobile tap, keyboard, close, focus and card navigation passed");
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
