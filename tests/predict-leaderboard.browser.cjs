'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base='https://semicolonxss.github.io/Formwheel/',mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const now=Date.UTC(2026,11,27,10),day=Math.floor((now+9*3600000)/86400000),alias='P-ABCDEF123456';
const fixture={schema:2,updatedAt:now,projects:{},league:{model:4,day,snapshotAt:now,projects:{grid:{},escape:{}}},picks:{day},market:{at:now,day,model:4,rows:[{id:'grid',name:'Grid',icon:'🧩',description:'Grid challenge',url:base+'grid.html',score:30,rank:10,serverKnown:true,activityKnown:true,parts:[]},{id:'escape',name:'Escape',icon:'🏁',description:'Escape challenge',url:base+'escape.html',score:45,rank:1,serverKnown:true,activityKnown:true,parts:[]}]}};
const adapter=`export async function createRankedClient({onIdentity,onAccount,onError,onModeration}){
 let a=null;onIdentity(false);
 window.__rankedIntents=[];
 window.__pretendMigrated=()=>{a={...a,ledger:{...a.ledger,cash:2475,legacyMigration:{rev:18},positions:[{id:'grid',name:'Grid',entryRank:10,stake:500,model:4,quoteAt:1798365600000,boughtAt:1798365600000,status:'open'}]}};onAccount(a)};
 window.__officialAck=(kind)=>{const old=a?.ledger;let ledger=old;
 if(kind==='join')ledger={alias:'${alias}',active:true,cash:10000,claimDay:${day},positions:[]};
 if(kind==='buy')ledger={...old,cash:old.cash-a.request.stake,positions:[...(old.positions||[]),{id:a.request.projectId,name:'Grid',stake:a.request.stake,status:'open'}]};
 if(kind==='rename'){ledger={...old};if(a.request.nickname)ledger.nickname=a.request.nickname;else delete ledger.nickname;}
 if(kind==='sell')ledger={...old,cash:11000,positions:[]};
 if(kind==='auction')ledger={...old,cash:old.cash-a.request.stake,auctionBids:{[a.request.projectId]:{cents:a.request.stake,at:Date.now()}}};
 if(kind==='auction-cancel')ledger={...old,auctionBids:{}};
 if(kind==='leave')ledger={...old,active:false};
 a={seq:a.request.seq,ledger,receipt:{seq:a.request.seq,code:({join:'joined',buy:'bought',sell:'sold',leave:'left',rename:'renamed',auction:'auction-bid','auction-cancel':'auction-cancelled'})[kind],processedAt:Date.now()}};onAccount(a)};
 return {async signIn(){onIdentity(true,window.__testAdmin);onAccount(a);onModeration?.(null)},async submit(kind,projectId,stake,nickname){const request={seq:(a?.seq||0)+1,kind,projectId,stake,...(kind==='rename'?{nickname}:{})};window.__rankedIntents.push(request);a={...a,request};onAccount(a)},async moderate(kind,alias,projectId,nickname){window.__moderateIntent={kind,alias,projectId,nickname};onModeration?.({request:{kind}})},disconnect(){}}
}`;
(async()=>{
 const {auctionCatalogEntries}=await import('../scripts/pick-book.mjs');
 const sourceCatalog=auctionCatalogEntries(),world=sourceCatalog.find(r=>r.name==='FORM WORLD'),rewind=sourceCatalog.find(r=>r.name==='FORM REWIND');
 assert(world&&rewind);
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox']}:{})});
 try{
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:width<500?844:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
   await context.addInitScript(t=>{const Native=Date;class FixedDate extends Native{constructor(...a){super(...(a.length?a:[t]))}static now(){return t}}window.Date=FixedDate;localStorage.setItem('fw:predict:portfolio:v2','[]');window.__testAdmin=innerWidth===1280},now);
   let online=true,board={schema:1,season:'2026-27-v1',updatedAt:now,quoteAt:now,status:'ready',activeCount:1,rankedCount:1,excludedCount:0,auctionVersion:1,auctionOwners:{grid:{alias:'P-000000000001',nickname:'MintPlayer',cents:5000,url:base+'grid.html'}},rows:[{alias:'P-000000000001',netCents:23000,rank:1}]};
   let writes=0;
   await context.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()!=='GET'){writes++;return route.abort()}
    if(url.pathname.endsWith('/publicVisitorCounts/formRank.json'))return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(fixture)});
    if(url.pathname.endsWith('/predictRankedV1/publicLeaderboard.json'))return route.fulfill({status:online?200:401,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(online?board:{error:'permission denied'})});
    if(!url.href.startsWith(base))return route.abort();
    const rel=decodeURIComponent(url.pathname.slice('/Formwheel/'.length))||'predict.html',file=path.resolve(root,rel);
    if(rel==='assets/predict-ranked-client.mjs')return route.fulfill({status:200,contentType:'text/javascript',body:adapter});
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
    return route.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.goto(base+'predict.html?utm_source=chatgpt',{waitUntil:'domcontentloaded'});
   const ranked=page.locator('#predict-leaderboard');await ranked.getByText('P-000000000001').waitFor();
   // See real server rows, then opt in. Login alone does not register.
   await ranked.getByRole('button',{name:'Google 계정 연결'}).click();
   await ranked.getByRole('button',{name:'공식 시즌 참가'}).waitFor();
   assert.equal(await page.evaluate(()=>window.__rankedIntents.length),0);
   await ranked.getByRole('button',{name:'공식 시즌 참가'}).click();assert.equal(await ranked.getByRole('button',{name:'공식 시즌 참가'}).isDisabled(),true);
   assert.match(await ranked.locator('.pl-confirmed').innerText(),/—/);
   await page.evaluate(()=>window.__officialAck('join'));assert.match(await ranked.locator('.pl-confirmed').innerText(),/100 칩/);
   await ranked.getByRole('combobox',{name:'공식 시즌 프로젝트'}).selectOption('grid');
   await ranked.getByRole('spinbutton',{name:'공식 매수 칩'}).fill('2.99');
   await ranked.getByRole('button',{name:'공식 매수',exact:true}).click();
   await ranked.getByText('최소 매수는 3칩이에요.',{exact:false}).waitFor();
   assert.equal(await page.evaluate(()=>window.__rankedIntents.length),1);
   await ranked.getByRole('spinbutton',{name:'공식 매수 칩'}).fill('50');
   await ranked.getByRole('button',{name:'공식 매수',exact:true}).click();assert.equal(await ranked.getByRole('button',{name:'공식 매수',exact:true}).isDisabled(),true);
   assert.match(await ranked.locator('.pl-confirmed').innerText(),/100 칩/); // no optimistic balance
   await page.evaluate(()=>window.__officialAck('buy'));assert.match(await ranked.locator('.pl-confirmed').innerText(),/50 칩/);
   await ranked.getByRole('spinbutton',{name:'공식 매수 칩'}).fill('10');
   await ranked.getByRole('button',{name:'공식 추가 매수',exact:true}).click();
   await page.evaluate(()=>window.__officialAck('buy'));assert.match(await ranked.locator('.pl-confirmed').innerText(),/40 칩/);
   assert.match(await ranked.locator('.pl-confirmed').innerText()+await ranked.innerText(),/Grid 60 칩/);
   await ranked.getByRole('textbox',{name:'공개 닉네임'}).fill('Sem;Colon');
   await ranked.getByRole('button',{name:'닉네임 변경',exact:true}).click();
   assert.equal(await ranked.getByRole('button',{name:'닉네임 변경',exact:true}).isDisabled(),true);
   assert.match(await ranked.locator('.pl-confirmed').innerText(),/40 칩/);
   await page.evaluate(()=>window.__officialAck('rename'));
   assert.match(await ranked.locator('.pl-confirmed').innerText(),/Sem;Colon/);
   assert.match(await ranked.locator('.pl-confirmed').innerText(),/40 칩/);
   await ranked.getByRole('button',{name:'공식 매도',exact:true}).click();
   await page.evaluate(()=>window.__officialAck('sell'));assert.match(await ranked.locator('.pl-confirmed').innerText(),/110 칩/);
   board={...board,activeCount:2,rankedCount:2,rows:[...board.rows,{alias,nickname:'Sem;Colon',netCents:11000,rank:2}]};
   await ranked.getByRole('button',{name:'↻ 순위 새로고침'}).click();await ranked.locator('.pl-me').waitFor();assert.match(await ranked.locator('.pl-me').innerText(),/2위/);assert.match(await ranked.locator('.pl-me').innerText(),/Sem;Colon/);
   assert.equal(await page.evaluate(()=>localStorage.getItem('fw:predict:portfolio:v2')),'[]');
   const intents=await page.evaluate(()=>window.__rankedIntents);assert.deepEqual(intents.map(x=>Object.keys(x).sort()),[['kind','projectId','seq','stake'],['kind','projectId','seq','stake'],['kind','projectId','seq','stake'],['kind','nickname','projectId','seq','stake'],['kind','projectId','seq','stake']]);assert.equal(intents[3].nickname,'Sem;Colon');
   await ranked.getByRole('button',{name:'기본 별칭으로'}).click();await page.evaluate(()=>window.__officialAck('rename'));
   assert.doesNotMatch(await ranked.locator('.pl-confirmed').innerText(),/Sem;Colon/);
   assert.match(await ranked.locator('.pl-confirmed').innerText(),/110 칩/);
   assert.equal(await ranked.locator('#predict-auction').isVisible(),false);
   await page.getByRole('button',{name:'🏷 프로젝트 경매',exact:true}).click();
   assert.equal(await ranked.getByRole('button',{name:'공식 매수',exact:true}).isVisible(),false);
   assert.equal(await page.getByRole('heading',{name:'프로젝트 마켓',exact:true}).isVisible(),false);
   assert.match(page.url(),/view=auction/);
   await ranked.getByRole('combobox',{name:'경매 프로젝트',exact:true}).selectOption('grid');
   assert.match(await ranked.locator('#predict-auction').innerText(),/소유주: MintPlayer/);
   await ranked.getByRole('spinbutton',{name:'경매 구매 칩'}).fill('51');
   await ranked.getByRole('button',{name:'프로젝트 구매',exact:true}).click();
   assert.equal(await ranked.getByRole('button',{name:'프로젝트 구매',exact:true}).isDisabled(),true);
   assert.match(await ranked.locator('.pl-confirmed').innerText(),/110 칩/);
   await page.evaluate(()=>window.__officialAck('auction'));
   assert.match(await ranked.locator('.pl-confirmed').innerText(),/59 칩/);
   assert.match(await ranked.locator('#predict-auction').innerText(),/내 누적 51 칩/);
   board={...board,auctionOwners:{grid:{alias,cents:5100,url:base+'grid.html'}}};
   await ranked.getByRole('button',{name:'↻ 순위 새로고침'}).click();
   await ranked.locator('#predict-auction').getByText(/소유주: P-ABCDEF123456/).waitFor();
   await ranked.getByRole('button',{name:'내 경매 취소'}).click();await page.evaluate(()=>window.__officialAck('auction-cancel'));
   assert.match(await ranked.locator('.pl-confirmed').innerText(),/59 칩/);
   const mod=ranked.getByRole('heading',{name:'관리자 · 경매 운영'});
   if(width===1280){await mod.waitFor();await ranked.getByLabel('관리 대상 프로젝트').selectOption('grid');await ranked.getByLabel('관리 대상 고유 별칭').fill(alias);await ranked.getByRole('button',{name:'대상 경매 취소'}).click();assert.equal(await page.evaluate(()=>window.__moderateIntent.kind),'cancel');}
   else assert.equal(await mod.isVisible(),false);
   await page.getByRole('button',{name:'📈 주식 투자',exact:true}).click();
   assert.equal(await ranked.locator('#predict-auction').isVisible(),false);
   assert.equal(await ranked.getByRole('button',{name:'공식 매수',exact:true}).isVisible(),true);
   assert.match(await ranked.locator('.pl-confirmed').innerText(),/59 칩/);
   await page.evaluate(()=>window.__pretendMigrated());assert.equal(await page.locator('#fw-rank-market').getAttribute('data-wallet'),'unified');
   assert.match(await ranked.locator('.pl-confirmed').innerText(),/24.75 칩/);
   assert.match(await ranked.locator('.pl-total').innerText(),/총 평가 칩/);
   assert.equal(await page.getByRole('heading',{name:'프로젝트 마켓',exact:true}).isVisible(),false);
   assert.equal(await ranked.getByRole('button',{name:'추가 매수',exact:true}).isVisible(),true);
   assert.match(await ranked.locator('.pl-section.rm-investment-only').last().textContent(),/Grid · 원금 5 칩/);
   await page.getByRole('button',{name:'🏷 프로젝트 경매',exact:true}).click();assert.match(await ranked.locator('.pl-confirmed').innerText(),/24.75 칩/);
   // A newly registered project appears in the auction before any stock quote exists.
   const fresh={id:'fresh-hub-project',name:'Fresh Hub Project',url:base+'new-fresh.html'};
   board={...board,status:'quote-unavailable',rankedCount:0,excludedCount:1,rows:[],auctionCatalogVersion:1,auctionCatalog:[...sourceCatalog,fresh]};
   await ranked.getByRole('button',{name:'↻ 순위 새로고침'}).click();
   await ranked.getByText('허브 원본 자동 등록 · '+(sourceCatalog.length+1)+'개 프로젝트 · 주식 순위와 별도',{exact:true}).waitFor();
   assert.equal(await ranked.getByLabel('경매 프로젝트',{exact:true}).locator('option').count(),sourceCatalog.length+1);
   for(const name of ['FORM WORLD','FORM REWIND','FORMAPI','FORM AWARDS','PROMOTION ENGINE'])assert.equal(await ranked.getByLabel('경매 프로젝트',{exact:true}).locator('option').filter({hasText:name}).count(),1,name);
   await ranked.getByLabel('경매 프로젝트',{exact:true}).selectOption(fresh.id);
   assert.equal(await ranked.getByRole('button',{name:'프로젝트 구매',exact:true}).isEnabled(),true);
   await ranked.getByRole('spinbutton',{name:'경매 구매 칩'}).fill('1.23');await ranked.getByRole('button',{name:'프로젝트 구매',exact:true}).click();
   assert.deepEqual(await page.evaluate(()=>{const {kind,projectId,stake}=window.__rankedIntents.at(-1);return {kind,projectId,stake}}),{kind:'auction',projectId:fresh.id,stake:123});
   await page.evaluate(()=>window.__officialAck('auction'));assert.match(await ranked.locator('.pl-confirmed').innerText(),/23.52 칩/);
   await page.getByRole('button',{name:'📈 주식 투자',exact:true}).click();
   assert.equal(await ranked.getByLabel('주식 프로젝트',{exact:true}).locator('option[value="fresh-hub-project"]').count(),0);
   assert.equal(await ranked.getByLabel('주식 프로젝트',{exact:true}).isDisabled(),true);
   await ranked.getByRole('button',{name:'리더보드 참가 종료'}).click();await page.evaluate(()=>window.__officialAck('leave'));await ranked.getByRole('button',{name:'공식 시즌 참가'}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   online=false;await ranked.getByRole('button',{name:'↻ 순위 새로고침'}).click();await ranked.getByText(/마지막 성공 데이터/).waitFor();assert.equal(await ranked.getByRole('button',{name:'공식 시즌 참가'}).isDisabled(),true);
   assert.deepEqual(errors,[]);
   online=true;board={...board,auctionOwners:{grid:{alias,nickname:'MintPlayer',cents:5100,url:base+'grid.html'},[world.id]:{alias,nickname:'MintPlayer',cents:123,url:world.url},[rewind.id]:{alias,nickname:'MintPlayer',cents:456,url:rewind.url}}};
   await page.goto(base+'index.html?utm_source=chatgpt',{waitUntil:'load'});
   const card=page.locator('#cards .card[data-discovery-name="Grid"]'),badge=card.locator('.fw-auction-owner');
   await badge.waitFor({state:'visible'});assert.equal(await badge.textContent(),'소유주: MintPlayer');
   assert.equal(await badge.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
   assert.equal(await badge.evaluate(e=>e.parentElement.lastElementChild===e),true);
   assert.equal(await page.locator('#cards .fw-auction-owner').count(),1);
   const knownNames=new Set(sourceCatalog.map(r=>r.name));
   const names=()=>page.locator('#cards>.card').evaluateAll(cards=>cards.map(c=>c.dataset.discoveryName));
   assert((await names()).length>0);
   for(const name of await names())assert(knownNames.has(name),'Missing real Hub card '+name);
   for(const view of ['game','create','tool','home']){
    await page.locator('#fw-horizon-nav [data-horizon-view="'+view+'"]').click();
    for(const name of await names())assert(knownNames.has(name),'Missing Hub '+view+' card '+name);
   }
   const worldLink=page.locator('a[data-fw-project-entry="FORM WORLD"]'),worldBadge=worldLink.locator('.fw-auction-owner-entry');
   await worldBadge.waitFor({state:'attached'});assert.equal(await worldBadge.textContent(),'소유주: MintPlayer');
   assert.equal(await worldLink.getAttribute('href'),'./world.html');
   assert.equal(await worldBadge.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
   assert.equal(await page.locator('a[data-fw-project-entry="FORM REWIND"] .fw-auction-owner-entry').count(),await page.locator('a[data-fw-project-entry="FORM REWIND"]').count());
   assert.equal(await page.locator('a[data-fw-project-entry="FORMAPI"] .fw-auction-owner-entry').count(),0);
   assert.equal(writes,0);
   await context.close();console.log('PASS '+width+'px: opt-in, pending/ack, verified balance, rank, opt-out and blocked server; practice untouched');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
