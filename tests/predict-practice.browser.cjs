'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base='https://semicolonxss.github.io/Formwheel/',now=Date.UTC(2026,11,28,0),day=Math.floor((now+9*3600000)/86400000);
const fixture={schema:2,updatedAt:now,projects:{},league:{model:4,day,snapshotAt:now,projects:{grid:{}}},picks:{day},market:{at:now,day,model:4,rows:[{id:'grid',name:'Grid',icon:'🧩',description:'Grid challenge',url:base+'grid.html',score:30,rank:10,serverKnown:true,activityKnown:true,parts:[]}]}};
const adapter=`export async function createPracticeClient({onIdentity,onRecord,onError}){
 let uid=window.__uid,on=false;const subscribe=async()=>{onIdentity(uid);if(uid)onRecord(uid,await window.__read(uid))};await subscribe();
 window.__switch=async next=>{uid=next;await subscribe()};
 return {async signIn(){uid='alpha';await subscribe()},async save(expectedUid,rev,payload){if(uid!==expectedUid)throw Error('account changed');const next=await window.__write(uid,rev,payload);if(!next)throw Error('conflict');onRecord(uid,next);return next},disconnect(){}}
}`;
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 try{for(const width of [320,390,1280]){
  const db=new Map(),pages=[];
  async function open(uid){
   const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
   await ctx.addInitScript(({uid,now})=>{window.__uid=uid;const D=Date;window.Date=class extends D{constructor(...x){super(...(x.length?x:[now]))}static now(){return now}}},{uid,now});
   await ctx.exposeFunction('__read',uid=>db.get(uid)||null);
   await ctx.exposeFunction('__write',(uid,rev,payload)=>{const prev=db.get(uid);if((prev?.rev||0)!==rev)return null;const next={rev:rev+1,payload,updatedAt:now};db.set(uid,next);return next});
   await ctx.route('**/*',route=>{const u=new URL(route.request().url());
    if(u.pathname.endsWith('/publicVisitorCounts/formRank.json'))return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},json:fixture});
    if(u.pathname.endsWith('/predictRankedV1/publicLeaderboard.json'))return route.fulfill({status:401,headers:{'Access-Control-Allow-Origin':'*'},json:{error:'denied'}});
    if(!u.href.startsWith(base))return route.abort();
    const rel=decodeURIComponent(u.pathname.slice('/Formwheel/'.length)),p=path.resolve(root,rel);
    if(rel==='assets/predict-practice-client.mjs')return route.fulfill({status:200,contentType:'text/javascript',body:adapter});
    if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return route.fulfill({status:404,body:''});
    return route.fulfill({status:200,contentType:rel.endsWith('.html')?'text/html':rel.endsWith('.mjs')||rel.endsWith('.js')?'text/javascript':'application/octet-stream',body:fs.readFileSync(p)});
   });
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());await page.goto(base+'predict.html?utm_source=chatgpt');pages.push({ctx,page,errors});return page;
  }
  const a=await open(null);
  await a.getByRole('button',{name:'Google 로그인 / 계정 연결'}).click();
  await a.getByRole('button',{name:'이 계정에 기기 기록 연결'}).click();
  await a.getByText('계정 연동 완료 · 모든 기기에서 같은 연습 기록').waitFor();
  await a.getByRole('button',{name:'매수',exact:true}).click();
  await a.getByText(/매수 완료!/).waitFor();await a.getByText('계정 연동 완료 · 모든 기기에서 같은 연습 기록').waitFor();
  const first=JSON.parse(db.get('alpha').payload);assert.ok(JSON.parse(first['fw:predict:portfolio:v2']).some(p=>p.id==='grid'&&p.status==='open'));
  await a.getByRole('button',{name:'추가 매수',exact:true}).click();
  await a.getByText(/매수 완료!/).waitFor();await a.getByText('계정 연동 완료 · 모든 기기에서 같은 연습 기록').waitFor();
  assert.equal(JSON.parse(JSON.parse(db.get('alpha').payload)['fw:predict:portfolio:v2']).filter(p=>p.id==='grid'&&p.status==='open').length,2);
  await a.getByRole('button',{name:'대출 받기'}).click();await a.getByText('계정 연동 완료 · 모든 기기에서 같은 연습 기록').waitFor();
  const b=await open('alpha');await b.getByText('계정 연동 완료 · 모든 기기에서 같은 연습 기록').waitFor();
  assert.ok(await b.getByText(/✓ 보유 중 · 20 칩/).count()>0);assert.match(await b.locator('.rm-metric').filter({hasText:'남은 빚'}).innerText(),/52.5/);
  await b.reload();await b.getByText('계정 연동 완료 · 모든 기기에서 같은 연습 기록').waitFor();
  assert.ok(await b.getByText(/✓ 보유 중/).count()>0);
  await b.evaluate(()=>window.__switch('beta'));await b.getByRole('button',{name:'이 계정에 기기 기록 연결'}).waitFor();
  assert.equal(await b.getByText(/✓ 보유 중/).count(),0);
  assert.equal(await a.evaluate(()=>JSON.parse(localStorage.getItem('fw:predict:portfolio:v2')||'[]').length),0);
  for(const {ctx,errors} of pages){assert.deepEqual(errors,[]);await ctx.close()}
  console.log('PASS '+width+'px: connected private practice, cross-device holdings and debt, refresh, account isolation');
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
