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
  const now=Date.UTC(2026,11,27,8),day=Math.floor((now+9*3600000)/86400000);
  const fixture=at=>({
   schema:2,updatedAt:at,projects:{},league:{model:4,day,snapshotAt:at,projects:{parking:{activityQualified:true,points:{growth:6,weekUsers:18}},escape:{updatedAt:at-1000}},
    previous:{day:day-1,model:4,snapshotAt:at-86400000,projects:{parking:{activityQualified:true,points:{growth:2,weekUsers:6}},escape:{updatedAt:at-86401000}}}},
   picks:{day,ids:['parking','escape','atom','ai'],previous:{day:day-1,ids:['eokgga','pulse','grid','code']},totals:{parking:3,escape:2,atom:2,ai:1,eokgga:3,pulse:2,grid:2,code:1}}
  });
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:width<500?844:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
   await context.addInitScript(t=>{const Clock=Date;class FixedDate extends Clock{constructor(...args){super(...(args.length?args:[t]))}static now(){return t}};window.Date=FixedDate;},now);
   let writes=0,rankReads=0;
   await context.route('**/*',route=>{
    const request=route.request(),target=new URL(request.url());
    if(target.hostname==='127.0.0.1')return route.continue();
    if(request.method()!=='GET')writes++;
    if(target.pathname.endsWith('/publicVisitorCounts/formRank.json')&&request.method()==='GET'){
     rankReads++;return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(fixture(now))});
    }
    return route.abort();
   });
   const page=await context.newPage();
   await page.goto(url+'?rankMarket=1&utm_source=chatgpt');
   const dialog=page.locator('#fw-rank-market');
   await dialog.waitFor();await dialog.getByRole('button',{name:/FORM PARKING/}).waitFor();
   assert.match(await dialog.innerText(),/100 P/);assert.match(await dialog.innerText(),/공식 집계/);
   const d=await dialog.boundingBox();assert.ok(d.x>=0&&d.x+d.width<=width+1&&d.y>=0&&d.y+d.height<=901,'dialog bounds '+width);
   const overflow=await dialog.evaluate(d=>({client:d.clientWidth,scroll:d.scrollWidth}));
   assert.ok(overflow.scroll<=overflow.client+1,'horizontal dialog overflow '+JSON.stringify(overflow));
   await dialog.getByRole('searchbox',{name:'프로젝트 검색'}).fill('parking');
   assert.equal(await dialog.locator('.rm-project').count(),1);
   await dialog.getByRole('button',{name:/FORM PARKING/}).click();
   await dialog.getByRole('button',{name:'▲ 점수 상승'}).click();
   await dialog.getByText('예측 완료!',{exact:false}).waitFor();
   assert.equal(await dialog.getByRole('button',{name:'▲ 점수 상승'}).isDisabled(),true);
   assert.match(await dialog.innerText(),/4 \/ 5/);
   await page.reload();await dialog.getByRole('button',{name:/FORM PARKING/}).waitFor();
   assert.match(await dialog.innerText(),/100 P/);assert.match(await dialog.innerText(),/FORM PARKING · 점수 ▲ 상승/);
   assert.match(await dialog.innerText(),/4 \/ 5/);
   await dialog.getByRole('button',{name:'순위 예측 닫기'}).click();
   await dialog.waitFor({state:'detached'});
   await page.locator('#fw-rank-market-link').click();
   await dialog.waitFor();await dialog.getByRole('button',{name:/FORM PARKING/}).waitFor();
   if(width>=500){await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});}
   else await dialog.getByRole('button',{name:'순위 예측 닫기'}).click();
   assert.ok(rankReads>0);assert.equal(writes,0,'prediction reads only');
   console.log('PASS PREDICT '+width+'px: actual Hub entry, snapshot, forecast, persistence, close/reopen, no external writes');
   await context.close();
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>server.close());
