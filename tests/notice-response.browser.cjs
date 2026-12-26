'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),file=path.resolve(root,u.pathname.replace(/^\/Formwheel\//,''));
 if(u.pathname.endsWith('/notice-mock.mjs')){
  res.setHeader('Content-Type','text/javascript');
  return res.end(`
   const mock=window.__noticeMock; export const getApps=()=>[{name:'[DEFAULT]'}];const auth={currentUser:mock.user};export const getAuth=()=>auth;export const onIdTokenChanged=(a,fn)=>{queueMicrotask(()=>fn(mock.user));return()=>{}};export const getDatabase=()=>({});export const ref=(d,p)=>p;export const query=p=>p;export const orderByChild=()=>null;export const limitToLast=()=>null;export const serverTimestamp=()=>Date.now();
   const data={...mock.data}; const snap=p=>({val:()=>data[p]||null});const listeners=new Map();export const onValue=(p,fn,err)=>{if(!listeners.has(p))listeners.set(p,[]);listeners.get(p).push(fn);queueMicrotask(()=>mock.denied&&p.includes('noticeResponseV1/notices')?err({code:'PERMISSION_DENIED'}):fn(snap(p)));return()=>{}};
   export const get=async p=>snap(p);export const push=()=>({key:'-0123456789012345678'});export const remove=async p=>set(p,null);export const update=async(p,row)=>{mock.writes.push([p,row]);for(const [k,v] of Object.entries(row))data[p+'/'+k]=v;};
   export const set=async(p,value)=>{mock.writes.push([p,value]);data[p]=value;const base=p.slice(0,p.lastIndexOf('/'));data[base]={...data[base],[p.split('/').pop()]:value};for(const fn of listeners.get(base)||[])fn(snap(base));};
  `);
 }
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
 if(['notice-response.mjs','live-broadcast.js'].includes(path.basename(file)))return res.end(fs.readFileSync(file,'utf8').replaceAll(/https:\/\/www\.gstatic\.com\/firebasejs\/10\.14\.1\/firebase-(?:app|auth|database)\.js/g,'./notice-mock.mjs'));
 res.end(fs.readFileSync(file));
});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM}:{})});
 try{for(const [width,mode] of [[320,'guest'],[390,'denied'],[1280,'participant'],[390,'admin']]){
  const ctx=await browser.newContext({viewport:{width,height:844},isMobile:width<700,hasTouch:width<700}); await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await ctx.addInitScript(mode=>{const p='formwheelV2/noticeResponseV1/',h='formwheelV2/liveBroadcast/history/',id='notice1',record={message:'테스트 공지',type:'notice',duration:10000,createdAt:Date.now()-1000,open:true};const user=mode==='guest'?null:{uid:mode,isAnonymous:false,getIdTokenResult:async()=>({claims:mode==='admin'?{admin:true}:{}})};window.__noticeMock={user,denied:mode==='denied',writes:[],data:{'.info/serverTimeOffset':0,[p+'notices']:{[id]:record},[h+'older']:record,[h.slice(0,-1)]:{older:record}}};},mode);
  const page=await ctx.newPage();await page.goto(base+'index.html?utm_source=chatgpt',{waitUntil:'load'});const panel=page.locator('#fw-notice-response');assert.equal(await panel.isVisible(),true);await panel.locator('summary').click();
  if(mode==='guest'){await panel.getByText('허브에서 Google 로그인 후 댓글을 읽고 작성할 수 있습니다.').waitFor();assert.equal(await panel.locator('textarea').count(),0);}
  else if(mode==='denied'){await panel.getByText('권한이 없거나 아직 운영 규칙이 활성화되지 않았습니다.').waitFor();assert.equal(await panel.getByRole('button',{name:'다시 불러오기',exact:true}).isVisible(),true);assert.equal(await panel.locator('textarea').count(),0);}
  else{await panel.getByText('테스트 공지',{exact:true}).last().waitFor();await panel.getByText('아직 댓글이 없습니다. 첫 댓글을 남겨 보세요.').waitFor();await panel.getByLabel('공지 댓글',{exact:true}).fill('내 댓글 테스트');await panel.getByRole('button',{name:'등록',exact:true}).click();await panel.getByText('내 댓글 테스트',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.__noticeMock.writes.length),1);
   if(mode==='admin'){await panel.getByRole('button',{name:'최근 방송 불러오기'}).click();await panel.getByLabel('기존 방송',{exact:true}).selectOption('older');page.once('dialog',d=>d.accept());await panel.getByRole('button',{name:'선택 공지 공개'}).click();await page.waitForFunction(()=>window.__noticeMock.writes.length===2); const admin=page.locator('#fw-broadcast-admin');await admin.locator('summary').click();assert.equal(await admin.getByRole('checkbox').isChecked(),true);await admin.getByLabel('방송 메시지').fill('실제 데이터 없는 모의 방송');page.once('dialog',d=>d.accept());await admin.getByRole('button',{name:'방송 보내기'}).click();await admin.getByText('방송 및 댓글 공지 공개 완료').waitFor();}
  }
  await page.locator('#fw-horizon-nav [data-horizon-view="events"]').click();assert.equal(await page.locator('#fw-horizon-event-content #fw-notice-response').count(),1);assert.equal(await panel.isVisible(),true);await page.locator('#fw-horizon-nav [data-horizon-view="game"]').click();assert.equal(await panel.isVisible(),false);await page.locator('#fw-horizon-nav [data-horizon-view="home"]').click();assert.equal(await panel.isVisible(),true);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));await ctx.close();console.log('PASS notice comments browser',width,mode);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
