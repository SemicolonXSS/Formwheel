'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{
 let file=decodeURIComponent(new URL(req.url,'http://localhost').pathname.replace(/^\/Formwheel\//,''))||'index.html';
 if(file.includes('..')||!/^[a-zA-Z0-9_/. -]+$/.test(file)){res.writeHead(404);res.end();return;}
 const f=path.join(root,file);
 if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');
 res.end(fs.readFileSync(f));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox']}:{})});
 try{
  const url='http://127.0.0.1:'+server.address().port+'/Formwheel/';
  const {rankCatalogEntries,marketQuoteForSnapshot}=await import("../scripts/pick-book.mjs");
  const registry=rankCatalogEntries();
  const now=Date.UTC(2026,11,27,8),day=Math.floor((now+9*3600000)/86400000);
  const fixture=(at,boost=false,day=Math.floor((at+9*3600000)/86400000))=>({
   schema:2,updatedAt:at,projects:{},league:{model:4,day,snapshotAt:at,projects:{...(boost?Object.fromEntries(registry.map(({id})=>[id,{catalogRegistered:true,bonuses:{}}])):{}),parking:{activityQualified:true,points:boost?{growth:6,weekUsers:60,todayUsers:9,live:18}:{growth:-2,weekUsers:6}},escape:{updatedAt:at-1000,activityQualified:true,points:{weekUsers:30,todayUsers:18,live:18}}},
    previous:{day:day-1,model:4,snapshotAt:at-86400000,projects:{parking:{activityQualified:true,points:{growth:2,weekUsers:6}},escape:{updatedAt:at-86401000}}}},
   picks:{day,ids:['parking','escape','atom','ai'],previous:{day:day-1,ids:['eokgga','pulse','grid','code']},totals:{parking:3,escape:2,atom:2,ai:1,eokgga:3,pulse:2,grid:2,code:1}}
  });
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:width<500?844:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
   await context.addInitScript(t=>{const Clock=Date;window.__predictClock=Number(sessionStorage.getItem("__predictTestClock"))||t;class FixedDate extends Clock{constructor(...args){super(...(args.length?args:[window.__predictClock]))}static now(){return window.__predictClock}};window.Date=FixedDate;},now);
   let writes=0,rankReads=0,boost=false,advance=0;
   await context.route('**/*',route=>{
    const request=route.request(),target=new URL(request.url());
    if(target.hostname==='127.0.0.1')return route.continue();
    if(target.origin==='https://semicolonxss.github.io'&&target.pathname==='/Formwheel/predict.html'&&request.isNavigationRequest())return route.fulfill({status:302,headers:{Location:url+'predict.html'+target.search},body:''});
    if(target.origin==='https://semicolonxss.github.io'&&target.pathname==='/Formwheel/parking.html'&&request.isNavigationRequest())return route.fulfill({status:200,contentType:'text/html',body:'<title>Isolated parking visit test</title>'});
    if(request.method()!=='GET')writes++;
    if(target.pathname.endsWith('/publicVisitorCounts/formRank.json')&&request.method()==='GET'){
     rankReads++;const packet=fixture(now+advance+(boost?31000:0),boost);packet.market=marketQuoteForSnapshot(packet);return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(packet)});
    }
    return route.abort();
   });
   const page=await context.newPage();
   await page.goto(url+'?rankMarket=1&utm_source=chatgpt');await page.waitForURL(url+'predict.html?utm_source=chatgpt');
   const dialog=page.locator('#fw-rank-market');
   await dialog.waitFor();await dialog.locator('.rm-list').locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/FORM PARKING$/})}).waitFor();
   await dialog.getByText(/거래 가능 2개/).waitFor();
   assert.match(await dialog.innerText(),/100 칩/);assert.match(await dialog.innerText(),/공식 집계/);
   assert.equal(await dialog.locator('.rm-project').count(),registry.length);
   assert.equal(await dialog.locator('.rm-list .rm-visit').count(),registry.length);
   assert.equal(await dialog.getByRole('region',{name:'오늘의 트렌딩'}).count(),1);
   assert.equal(await dialog.getByRole('region',{name:'새로운 발견'}).count(),1);
   const desc=marketQuoteForSnapshot(fixture(now)).rows.find(r=>r.name==='FORM PARKING').description;
   assert.ok(desc);
   const parkingCard=dialog.locator('.rm-project-row').filter({has:page.locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/FORM PARKING$/})})});
   assert.equal(await parkingCard.locator('.rm-project-desc').textContent(),desc);
   assert.equal(await parkingCard.getByRole('link').getAttribute('href'),'https://semicolonxss.github.io/Formwheel/parking.html');
   assert.equal(await parkingCard.getByRole('link').getAttribute('target'),'_blank');
   const popupPromise=page.waitForEvent('popup');await parkingCard.getByRole('link').click();const popup=await popupPromise;await popup.waitForURL('https://semicolonxss.github.io/Formwheel/parking.html');await popup.close();assert.ok(await dialog.isVisible());
   await dialog.getByRole('searchbox',{name:'프로젝트 검색'}).fill('holdem');
   const holdem=dialog.locator('.rm-list').getByRole('button',{name:/CHAOS HOLD.EM/}).first();
   // Search uses display name; its apostrophe can be included.
   if(await holdem.count()===0)await dialog.getByRole('searchbox',{name:'프로젝트 검색'}).fill("hold'em");
   await holdem.click();assert.equal(await dialog.getByRole('button',{name:'매수',exact:true}).isDisabled(),true);
   assert.match(await dialog.locator('.rm-selection').first().innerText(),/다음 공식 FormRank 집계/);
   assert.equal(await page.locator('dialog#fw-rank-market').count(),0);const d=await dialog.boundingBox();assert.ok(d.x>=0&&d.x+d.width<=width+1,'standalone page bounds '+width);
   const overflow=await dialog.evaluate(d=>({client:d.clientWidth,scroll:d.scrollWidth}));
   assert.ok(overflow.scroll<=overflow.client+1,'horizontal dialog overflow '+JSON.stringify(overflow));
   await dialog.getByRole('searchbox',{name:'프로젝트 검색'}).fill('parking');
   assert.equal(await dialog.locator('.rm-list .rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/FORM PARKING$/})}).count(),1); // Other relevant project descriptions may also match.
   await dialog.locator('.rm-list').locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/FORM PARKING$/})}).first().click();
   assert.equal(await dialog.locator('.rm-selection').first().locator('.rm-full-description').textContent(),desc);
   assert.equal(await dialog.locator('.rm-selection').first().getByRole('link').getAttribute('href'),'https://semicolonxss.github.io/Formwheel/parking.html');
   await dialog.getByRole('spinbutton',{name:'투자할 칩'}).fill('50');
   await dialog.getByRole('button',{name:'매수',exact:true}).click();
   await dialog.getByText('매수 완료!',{exact:false}).waitFor();
   assert.equal(await dialog.getByRole('button',{name:'추가 매수',exact:true}).isDisabled(),false);
   const position=await page.evaluate(()=>JSON.parse(localStorage.getItem('fw:predict:portfolio:v2'))[0]);
   assert.equal(position.stake,5000);assert.equal(position.status,'open');
   assert.equal(await parkingCard.getAttribute("data-owned"),"true");assert.match(await parkingCard.locator(".rm-owned").textContent(),/보유 중 · 50 칩/);
   await dialog.getByRole('searchbox',{name:'프로젝트 검색'}).fill('escape');
   await dialog.locator('.rm-list').locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/ESCAPE$/i})}).first().click();
   await dialog.getByRole('spinbutton',{name:'투자할 칩'}).fill('50');
   await dialog.getByRole('button',{name:'매수',exact:true}).click();
   await dialog.getByText('매수 완료!',{exact:false}).waitFor();
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('fw:predict:portfolio:v2')).length===2);
   assert.match(await dialog.locator('.rm-metrics').innerText(),/0 칩/);

   await page.reload();await dialog.locator('.rm-list').locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/FORM PARKING$/})}).first().waitFor();
   assert.match(await dialog.locator('.rm-metrics').innerText(),/0 칩/);
   assert.equal(await dialog.locator(".rm-project-row[data-owned=true]").count(),2);
   await dialog.locator('.rm-list').locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/FORM PARKING$/})}).first().click();
   boost=true;await page.evaluate(t=>{window.__predictClock=t;sessionStorage.setItem("__predictTestClock",String(t))},now+31000);await dialog.getByRole('button',{name:'↻ 최신 집계'}).click();
   await dialog.getByText('현재 확인 가능한 공식 집계를 표시했어요.').waitFor();
   assert.match(await dialog.locator('.rm-main > .rm-notice').last().innerText(),new RegExp('거래 가능 '+registry.length+'개'));
   assert.ok(await dialog.getByRole('region',{name:'새로운 발견'}).locator('.rm-feature-card').count()>0);
   for(const card of await dialog.getByRole('region',{name:'새로운 발견'}).locator('.rm-feature-card').all()){
    assert.match(await card.innerText(),/하위권 발견/);
    assert.ok((await card.getByRole('link').getAttribute('href')).startsWith('https://semicolonxss.github.io/'));
   }
   await dialog.getByRole('button',{name:'매도',exact:true}).first().click();
   await dialog.getByText('매도 완료!',{exact:false}).waitFor();
   const closed=await page.evaluate(()=>JSON.parse(localStorage.getItem('fw:predict:portfolio:v2'))[0]);
   console.log("rank trade",closed.entryRank,closed.exitRank,rankReads);assert.equal(closed.status,'sold');assert.ok(closed.exitRank<closed.entryRank,'fixture must raise actual Hub rank');
   assert.equal(closed.proceeds,5750);
   assert.equal(await parkingCard.locator('.rm-owned').count(),0);assert.equal(await parkingCard.getAttribute('data-owned'),null);
   assert.ok(closed.proceeds>5000);
   // PREDICT itself uses the exact public catalog row, not a synthetic price.
   const self=registry.find(p=>p.route==='/formwheel/predict.html');assert.ok(self);
   await dialog.getByRole('searchbox',{name:'프로젝트 검색'}).fill('PREDICT');
   const selfCard=dialog.locator('.rm-project-row').filter({has:page.locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/PREDICT$/})})});
   assert.equal(await selfCard.count(),1);
   await selfCard.getByRole('button').click();
   const previousCash=await dialog.locator('.rm-metrics').innerText();
   await dialog.getByRole('spinbutton',{name:'투자할 칩'}).fill('2.99');
   await dialog.getByRole('button',{name:'매수',exact:true}).click();
   await dialog.getByText('최소 매수는 3칩이에요.',{exact:false}).waitFor();
   await dialog.getByRole('spinbutton',{name:'투자할 칩'}).fill('3');
   await dialog.getByRole('button',{name:'매수',exact:true}).click();
   await dialog.getByText('매수 완료!',{exact:false}).waitFor();
   assert.equal(await selfCard.getAttribute('data-owned'),'true');
   assert.equal(await page.evaluate(id=>JSON.parse(localStorage.getItem('fw:predict:portfolio:v2')).find(p=>p.id===id&&p.status==='open').stake,self.id),300);
   await dialog.getByRole('button',{name:'추가 매수',exact:true}).click();
   await dialog.getByText('매수 완료!',{exact:false}).waitFor();
   await page.waitForFunction(id=>JSON.parse(localStorage.getItem('fw:predict:portfolio:v2')).filter(p=>p.id===id&&p.status==='open').length===2,self.id);
   assert.match(await selfCard.locator('.rm-owned').textContent(),/6 칩/);
   // Sell through the selected project; the other existing positions remain untouched.
   await dialog.locator('.rm-actions').getByRole('button',{name:'매도',exact:true}).click();
   await dialog.getByText('매도 완료!',{exact:false}).waitFor();
   assert.equal(await selfCard.getAttribute('data-owned'),null);
   assert.equal(await dialog.locator('.rm-metrics').innerText(),previousCash);
   await dialog.getByRole('searchbox',{name:'프로젝트 검색'}).fill('');

   await dialog.getByRole('searchbox',{name:'프로젝트 검색'}).fill('escape');
   await dialog.locator('.rm-list').locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/ESCAPE$/i})}).first().click();
   await dialog.locator('.rm-actions').getByRole('button',{name:'매도',exact:true}).click();
   await dialog.getByText('매도 완료!',{exact:false}).waitFor();
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('fw:predict:portfolio:v2'))[1]?.status==='sold');
   const loss=await page.evaluate(()=>JSON.parse(localStorage.getItem('fw:predict:portfolio:v2'))[1]);
   assert.equal(loss.status,'sold');assert.ok(loss.exitRank>loss.entryRank);
   assert.equal(loss.proceeds,Math.round(5000*Math.max(0,100+(loss.entryRank-loss.exitRank)*5)/100));
   assert.ok(loss.proceeds<5000);

   const loanInput=dialog.getByRole('spinbutton',{name:'대출 또는 상환할 칩'});
   await loanInput.fill('100');
   await dialog.getByRole('button',{name:'대출 받기'}).click();
   await dialog.getByText('대출 완료!',{exact:false}).waitFor();
   assert.match(await dialog.locator('.rm-metrics').innerText(),/105 칩/);
   assert.equal(await dialog.getByRole('button',{name:'대출 받기'}).isDisabled(),true);
   await page.reload();await dialog.locator('.rm-list').locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/FORM PARKING$/})}).first().waitFor();
   assert.match(await dialog.locator('.rm-metrics').innerText(),/105 칩/);
   await dialog.getByRole('spinbutton',{name:'대출 또는 상환할 칩'}).fill('25');
   await dialog.getByRole('button',{name:'상환하기'}).click();
   await dialog.getByText('상환 완료!',{exact:false}).waitFor();
   assert.match(await dialog.locator('.rm-metrics').innerText(),/80 칩/);
   await dialog.getByRole('button',{name:'전액 상환'}).click();
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('fw:predict:loan:v1')).repaid===10500);
   assert.match(await dialog.locator('.rm-metrics').innerText(),/100 칩/);
   await dialog.getByRole('link',{name:'Formwheel 허브 돌아가기'}).click();await page.waitForURL(url+'?utm_source=chatgpt');
   await dialog.waitFor({state:'detached'});
   await page.locator('#cards>.card[data-discovery-name="PREDICT"] a.fw-card-keywords').waitFor({state:'visible'});
   assert.equal(await page.locator('#fw-predict-feature,#fw-rank-market-link').count(),0);
   await page.locator('#cards>.card[data-discovery-name="PREDICT"] a.fw-card-keywords').click();await page.waitForURL(url+'predict.html?utm_source=chatgpt');
   await dialog.waitFor();await dialog.locator('.rm-list').locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/FORM PARKING$/})}).waitFor();
   await dialog.getByRole('spinbutton',{name:'대출 또는 상환할 칩'}).fill('100');
   await dialog.getByRole('button',{name:'대출 받기'}).click();
   await dialog.getByText('대출 완료!',{exact:false}).waitFor();
   advance=7*86400000; await page.evaluate(()=>{const l=JSON.parse(localStorage.getItem('fw:predict:loan:v1'));window.__predictClock=l.active.openedAt+7*86400000;sessionStorage.setItem("__predictTestClock",String(window.__predictClock));window.dispatchEvent(new Event('fw-picks-loaded'))});
   await dialog.getByRole('button',{name:'↻ 최신 집계'}).click();
   await dialog.getByText('현재 확인 가능한 공식 집계를 표시했어요.').waitFor();
   await dialog.getByText(/기한 경과 \/ 보너스 감소/).waitFor();
   assert.match(await dialog.locator('.rm-metrics').innerText(),/112 칩/);
   await dialog.locator('.rm-list').locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/FORM PARKING$/})}).first().click();
   assert.equal(await dialog.getByRole('button',{name:'매수',exact:true}).isDisabled(),false);
   assert.match(await dialog.innerText(),/일일 보너스 \+9칩/);
   await dialog.getByRole('button',{name:'전액 상환'}).click();
   await page.waitForFunction(()=>!JSON.parse(localStorage.getItem('fw:predict:loan:v1')).active);
   assert.match(await dialog.locator('.rm-metrics').innerText(),/88 칩/);
   await dialog.getByRole('link',{name:'Formwheel 허브 돌아가기'}).click();await page.waitForURL(url+'?utm_source=chatgpt');
   await page.locator('#cards>.card[data-discovery-name="PREDICT"] a.fw-card-keywords').waitFor({state:'visible'});
   assert.equal(await page.locator('#fw-predict-feature,#fw-rank-market-link').count(),0);
   await page.locator('#cards>.card[data-discovery-name="PREDICT"] a.fw-card-keywords').click();await page.waitForURL(url+'predict.html?utm_source=chatgpt');await dialog.getByText(/일일 보너스 \+9칩/).waitFor();
   await page.waitForFunction(()=>document.querySelector('#fw-rank-market .rm-metrics')?.innerText.includes('97 칩'));
   assert.match(await dialog.locator('.rm-metrics').innerText(),/97 칩/);
   // Isolated fixture simulates nine prior defaults, then verifies the tenth
   // actually disables new investment/borrowing in the Hub for exactly 1 hour.
   await page.evaluate(()=>{const k='fw:predict:loan:v1',l=JSON.parse(localStorage.getItem(k));l.penalties=9;localStorage.setItem(k,JSON.stringify(l));window.dispatchEvent(new Event('fw-picks-loaded'));});
   await dialog.getByText(/일일 보너스 \+1칩/).waitFor();
   await dialog.getByRole('spinbutton',{name:'대출 또는 상환할 칩'}).fill('1');
   await dialog.getByRole('button',{name:'대출 받기'}).click();
   await dialog.getByText('대출 완료!',{exact:false}).waitFor();
   advance=14*86400000;
   await page.evaluate(()=>{const l=JSON.parse(localStorage.getItem('fw:predict:loan:v1'));window.__predictClock=l.active.openedAt+7*86400000;sessionStorage.setItem("__predictTestClock",String(window.__predictClock));window.dispatchEvent(new Event('fw-picks-loaded'))});
   await dialog.getByRole('button',{name:'↻ 최신 집계'}).click();
   await dialog.getByText('현재 확인 가능한 공식 집계를 표시했어요.').waitFor();
   await dialog.getByText(/누적 연체 10회 · 신규 투자·대출 제한:/).waitFor();
   assert.equal(await dialog.getByRole('button',{name:'매수',exact:true}).isDisabled(),true);
   await dialog.getByRole('button',{name:'전액 상환'}).click();
   await page.waitForFunction(()=>!JSON.parse(localStorage.getItem('fw:predict:loan:v1')).active);
   assert.equal(await dialog.getByRole('button',{name:'대출 받기'}).isDisabled(),true);
   const cutoff=await page.evaluate(()=>JSON.parse(localStorage.getItem('fw:predict:loan:v1')).blockedUntil);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('fw:predict:loan:v1')).blockedUntil-window.__predictClock),3600000);
   advance+=3600000;await page.evaluate(t=>{window.__predictClock=t;sessionStorage.setItem("__predictTestClock",String(t));window.dispatchEvent(new Event('fw-picks-loaded'))},cutoff);
   await dialog.getByRole('button',{name:'↻ 최신 집계'}).click();
   await dialog.getByText('현재 확인 가능한 공식 집계를 표시했어요.').waitFor();
   await dialog.locator('.rm-list').locator('.rm-project').filter({has:page.locator('.rm-project-name').filter({hasText:/FORM PARKING$/})}).first().click();
   assert.equal(await dialog.getByRole('button',{name:'매수',exact:true}).isDisabled(),false);
   assert.equal(await dialog.getByRole('button',{name:'대출 받기'}).isDisabled(),false);
   // TOP 3: same-rank immediate sale returns principal, one full day earns the specified 15%.
   await dialog.getByRole('spinbutton',{name:'투자할 칩'}).fill('10');
   await dialog.getByRole('button',{name:'매수',exact:true}).click();
   await dialog.getByText('매수 완료!',{exact:false}).waitFor();
   await dialog.locator('.rm-actions').getByRole('button',{name:'매도',exact:true}).click();
   await dialog.getByText('매도 완료!',{exact:false}).waitFor();
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('fw:predict:portfolio:v2')).at(-1).proceeds),1000);
   await dialog.getByRole('button',{name:'매수',exact:true}).click();
   await dialog.getByText('매수 완료!',{exact:false}).waitFor();
   advance+=86400000;await page.evaluate(()=>{window.__predictClock+=86400000;sessionStorage.setItem("__predictTestClock",String(window.__predictClock));});
   await dialog.getByRole('button',{name:'↻ 최신 집계'}).click();
   await dialog.getByText('현재 확인 가능한 공식 집계를 표시했어요.').waitFor();
   await dialog.getByText('TOP 3 · 24시간 유지 보너스').waitFor();
   await dialog.locator('.rm-actions').getByRole('button',{name:'매도',exact:true}).click();
   await dialog.getByText('매도 완료!',{exact:false}).waitFor();
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('fw:predict:portfolio:v2')).at(-1).proceeds),1150);
   // Migrate isolated historical positions from the prior UI into standalone.
   await page.evaluate(()=>{const k='fw:predict:portfolio:v2',p=JSON.parse(localStorage.getItem(k)),t=window.__predictClock-1000;
    for(const [id,name] of [['button','Button'],['prompt','PROMPT']])p.push({id,name,entryRank:25,stake:1000,model:4,quoteAt:t,boughtAt:t,status:'open'});
    localStorage.setItem(k,JSON.stringify(p));window.dispatchEvent(new Event('fw-picks-loaded'));});
   await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('fw:predict:portfolio:v2'));return p.some(x=>x.id==='button'&&x.status==='retired'&&x.proceeds===950)&&p.some(x=>x.id==='prompt'&&x.status==='merged')&&p.some(x=>x.id==='ai'&&x.status==='open'&&x.stake===1000)});
   await dialog.getByText(/섭종 95% 반환/).waitFor();await dialog.getByText(/합병 → AI/).waitFor();
   assert.ok(await dialog.isVisible());
   await page.keyboard.press('Escape');assert.ok(await dialog.isVisible());
   await dialog.getByRole('link',{name:'Formwheel 허브 돌아가기'}).click();await page.waitForURL(url+'?utm_source=chatgpt');await dialog.waitFor({state:'detached'});
   assert.ok(rankReads>0);assert.equal(writes,0,'prediction reads only');
   console.log('PASS PREDICT '+width+'px: Hub feature entry, chip buy/sell, loan interest and deadline, repayment, persistence, no external writes');
   await context.close();
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>server.close());
