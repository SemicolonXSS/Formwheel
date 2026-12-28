'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const fragment=html.match(/<section id="fw-movers-entry"[\s\S]*?<\/script>/)?.[0];assert.ok(fragment,'Actual Hub button and dialog');
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;if(pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body><footer>'+fragment+'</footer>')};const f=path.resolve(root,'.'+pathname);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});res.end(fs.readFileSync(f));});
(async()=>{
 const {dayKey}=await import('../shared/rank-market-core.mjs'),{kstMinute,kstDate}=await import('../shared/rank-timeline-core.mjs');
 const at=Date.now()-60000,older=at-300000,oldDate=older-86400000;
 const rollover=Date.parse(kstDate(oldDate-86400000)+'T00:01:00+09:00'),beforeMidnight=rollover-240000;
 const rows=[{id:'a',name:'Alpha',rank:1,score:110},{id:'b',name:'Beta',rank:2,score:109},{id:'c',name:'Charlie',rank:2,score:109}].map(r=>({...r,serverKnown:true}));
 const quotes=[{at,day:dayKey(at),model:4,rows:rows.map(r=>[r.id,r.rank,r.score,r.name])},{at:older,day:dayKey(older),model:4,rows:[['a',2,108,'Alpha'],['b',1,110,'Beta']]},{at:oldDate,day:dayKey(oldDate),model:4,rows:[['c',1,112,'Charlie']]},{at:beforeMidnight,day:dayKey(beforeMidnight),model:4,rows:[['a',1,101,'Alpha']]}];
 const live={market:{at,day:dayKey(at),model:4,rows}};
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});
 try{for(const width of [320,390,1280]){
 const page=await browser.newPage({viewport:{width,height:800}});let requests=0,broken=false;
 await page.route('https://formwheel-default-rtdb.firebaseio.com/**',route=>{
 requests++;const u=new URL(route.request().url());const headers={'Access-Control-Allow-Origin':'*'};
 if(broken)return route.fulfill({status:503,body:'{}',headers});
 if(u.pathname.endsWith('/meta.json'))return route.fulfill({json:{schema:1,firstAt:beforeMidnight,lastAt:at},headers});
 if(u.pathname.includes('/days/')){assert.equal(u.searchParams.get('limitToLast'),'1');assert.equal(u.searchParams.get('orderBy'),'"$key"');const end=Number(JSON.parse(u.searchParams.get('endAt')));const q=quotes.filter(q=>q.at<=end&&kstDate(q.at)===u.pathname.split('/').at(-1).replace('.json','')).sort((a,b)=>b.at-a.at)[0];return route.fulfill({json:q?{[q.at]:q}:null,headers});}
 return route.fulfill({json:live,headers});
 });
 await page.goto('http://127.0.0.1:'+server.address().port);assert.equal(requests,0);
 await page.locator('#fw-movers-open').click();await page.getByText('Charlie',{exact:true}).waitFor();
 assert.match(await page.locator('#fw-movers-status').innerText(),/실제 집계/);assert.equal(await page.locator('tbody tr').count(),3);
 await page.locator('#fw-timeline-at').fill(kstMinute(older));await page.locator('#fw-movers-refresh').click();await page.getByText('108점',{exact:true}).waitFor();assert.equal(await page.locator('tbody tr').count(),2);
 await page.locator('#fw-timeline-at').fill(kstMinute(oldDate));await page.locator('#fw-movers-refresh').click();await page.getByText('112점',{exact:true}).waitFor();
 await page.locator('#fw-timeline-at').fill(kstMinute(rollover));await page.locator('#fw-movers-refresh').click();await page.getByText('101점',{exact:true}).waitFor();assert.match(await page.locator('#fw-movers-status').innerText(),/전날 마지막 실제 기록/);
 await page.locator('#fw-timeline-at').fill(kstMinute(beforeMidnight-86400000));await page.locator('#fw-movers-refresh').click();await page.getByText('선택한 날짜와 전날에 해당 시각 이전의 저장 순위가 없어요.',{exact:false}).waitFor();
 const overflow=await page.locator('#fw-movers-dialog').evaluate(el=>el.scrollWidth>el.clientWidth+1);assert.equal(overflow,false);
 broken=true;await page.locator('#fw-timeline-latest').click();await page.getByText('순위 기록을 불러오지 못했어요.',{exact:false}).waitFor();
 await page.getByRole('button',{name:'닫기 ✕'}).click();assert.equal(await page.locator('#fw-movers-dialog').evaluate(el=>el.open),false);await page.close();console.log('PASS rank timeline '+width);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
