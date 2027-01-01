const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const root=__dirname+'/..',code='ABCDEFGH23456789';
(async()=>{const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const side of ['host','guest','legacy','recovery']){
 const uid=side==='host'?'a':'b', context=await browser.newContext({viewport:{width:side==='host'?1280:390,height:820}});
 await context.route('**/*',async route=>{const u=new URL(route.request().url()),base=u.pathname.split('/').pop();let content=null,type='application/javascript';
 if(u.pathname==='/Formwheel/board/'){content='<html><body>Board</body></html>';type='text/html'}
 else if(base==='group.html'){content=fs.readFileSync(root+'/group.html','utf8');type='text/html'}
 else if(base==='online-modes.json'){content=fs.readFileSync(root+'/board/online-modes.json','utf8');type='application/json'}
 else if(base==='group-beta.js')content=fs.readFileSync(root+'/shared/group-beta.js','utf8');
 else if(base==='firebase-app.js')content='export const initializeApp=()=>({}),getApps=()=>[]';
 else if(base==='firebase-auth.js')content=`
 const auth={currentUser:null,authStateReady:async()=>{}},listeners=[];
 export const getAuth=()=>auth,onAuthStateChanged=(a,cb)=>{listeners.push(cb);cb(a.currentUser)},signInAnonymously=async()=>{window._signIns=(window._signIns||0)+1;auth.currentUser={uid:'${uid}',isAnonymous:true};listeners.forEach(cb=>cb(auth.currentUser));return {user:auth.currentUser}}`;
 else if(base==='firebase-database.js')content=`
 const uid='${uid}',code='${code}',snap=x=>({val:()=>x}),record={status:'accepted',hostUid:'a',guestUid:'b',game:'Board',room:'ABCDEFGH'};let failed=false,writes=0;
 export const getDatabase=()=>({}),ref=(d,p)=>p,get=async p=>{if('${side}'==='recovery'&&failed)return snap(record);throw Error('permission_denied')},
 set=async(p,v)=>{window._set={p,v};window._writes=++writes},remove=async()=>{},update=async()=>{},serverTimestamp=()=>1,onValue=(p,f,error)=>{if('${side}'==='recovery'&&!failed){failed=true;queueMicrotask(()=>error({code:'PERMISSION_DENIED'}));}else f(snap(record));return()=>{}};
 `;
 if(content!==null)return route.fulfill({status:200,contentType:type,body:content,headers:{'Access-Control-Allow-Origin':'*'}});return route.abort();});
 const page=await context.newPage();await page.goto('https://semicolonxss.github.io/Formwheel/group.html');
 await page.getByText('로그인 없이 그룹을 만들거나 참가할 수 있어요.').waitFor();
 assert.equal(await page.evaluate(()=>window._signIns||0),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 if(side==='host'){
  await page.getByRole('button',{name:'새 그룹 만들기'}).click();
  await page.getByRole('button',{name:'게임으로 이동'}).waitFor();
  const saved=await page.evaluate(()=>JSON.parse(JSON.stringify(window._set)));assert.match(saved.p,/^formwheelV2\/groupCodeBeta\/[0-9]{4}$/);assert.equal(saved.v.hostUid,'a');assert.equal(await page.evaluate(()=>window._signIns),1);
  await page.getByRole('button',{name:'게임으로 이동'}).click();
 }else{
  await page.getByLabel('그룹 코드',{exact:true}).fill(side==='legacy'?'abcd-efgh-2345-6789':'0042');
  await page.getByRole('button',{name:'코드로 참가'}).click();
  if(side==='recovery'){
   await page.getByText(/그룹을 열 수 없어요: PERMISSION_DENIED/).waitFor();
   assert.equal(await page.getByLabel('그룹 코드',{exact:true}).inputValue(),'0042');
   await page.getByRole('button',{name:'코드로 참가'}).click();
   assert.equal(await page.evaluate(()=>window._writes),1,'Reconnect a member without a second guest write');
  }
  await page.getByRole('button',{name:'Board 참가'}).waitFor();
  const saved=await page.evaluate(()=>window._set);assert.equal(saved.p,'formwheelV2/groupCodeBeta/'+(side==='legacy'?code:'0042')+'/guestUid');assert.equal(saved.v,'b');assert.equal(await page.evaluate(()=>window._signIns),1);
  await page.getByRole('button',{name:'Board 참가'}).click();
 }
 await page.waitForURL('**/Formwheel/board/**');assert.equal(new URL(page.url()).searchParams.get('fwGroupGuest'),'code');assert.ok(!page.url().includes(code));
 const launch=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fw:group-code-launch:v1')));assert.equal(launch.side,side==='host'?'host':'guest');assert.match(launch.code,side==='legacy'?/^[A-HJ-NP-Z2-9]{16}$/:/^[0-9]{4}$/);
 console.log('PASS code lobby',side);await context.close()
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
