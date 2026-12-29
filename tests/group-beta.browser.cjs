const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const checkouts=process.env.FORM_GROUP_CHECKOUTS||'/tmp';
const assert=require('node:assert/strict');
const root=__dirname+'/..';
const native=[
 ['Board','/Formwheel/board/',root+'/board/index.html','online-code','online-join','online-room','ABCDEFGH'],
 ['Piano','/Formwheel_Piano/',path.join(checkouts,'fw-group-Piano/index.html'),'joinCode','joinBtn','lobbyCode','1234'],
 ['GCrown','/Formwheel_GCrown/',path.join(checkouts,'fw-group-GCrown/index.html'),'joinCode',null,'roomCodeDisplay','1234'],
 ['Balance','/Formwheel_Balance/',path.join(checkouts,'fw-group-Balance/index.html'),'roomInput','joinConfirm','roomCode','1234'],
 ['Territory','/Formwheel_Territory/',path.join(checkouts,'fw-group-Territory/index.html'),'roomCode','joinRoom',null,'ABCDEF']
];
(async()=>{const executablePath=process.env.FORMWHEEL_CHROMIUM||chromium.executablePath();
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
 let count=0;
 try{for(const [game,url,path,input,join,display,room] of native)for(const side of ['host','guest']){
  const context=await browser.newContext({viewport:{width:side==='host'?1280:390,height:820}});
  await context.addInitScript(({input,join})=>{window._join=null;window.joinRoom=()=>{window._join=document.getElementById(input).value};window.showBattleSetup=()=>{};document.addEventListener('click',e=>{if(join&&e.target.id===join)window._join=document.getElementById(input).value},true)}, {input,join});
  await context.route('**/*',async route=>{const u=new URL(route.request().url());const base=u.pathname.split('/').pop();let content=null,type='application/javascript';
   if(route.request().isNavigationRequest()&&u.pathname===url){content=fs.readFileSync(path,'utf8');type='text/html'}
   else if(base==='group-beta.js'){content=fs.readFileSync(root+'/shared/group-beta.js','utf8')}
   else if(base==='firebase-app.js'){content='export const initializeApp=()=>({}),getApps=()=>[]'}
   else if(base==='firebase-auth.js'){content='export const getAuth=()=>({}),onAuthStateChanged=(a,cb)=>cb('+JSON.stringify({uid:side==='host'?'a':'b',isAnonymous:false})+')'}
   else if(base==='firebase-database.js'){content='export const getDatabase=()=>({}),ref=(d,p)=>p,get=async()=>({val:()=>null}),set=async()=>{},remove=async()=>{},update=async(p,v)=>{window._publish={p,v}},serverTimestamp=()=>1,onValue=(r,cb)=>{cb({val:()=>('+JSON.stringify({status:"accepted",game,room})+')});return()=>{}}'}
   if(content!==null)return route.fulfill({status:200,contentType:type,body:content,headers:{"Access-Control-Allow-Origin":"*"}});
   return route.abort();
  });
  const page=await context.newPage();await page.goto('https://semicolonxss.github.io'+url+'?fwGroupGuest=b&fwGroupHost=a&fwGroupSide='+side);
  const box=page.locator('aside').filter({hasText:'FORM GROUP · '+game}).first();await box.waitFor();
  if(side==='host'){
   if(display)await page.evaluate(({display,room})=>{document.getElementById(display).textContent=room},{display,room});else await page.evaluate(room=>{location.hash='room='+room},room);
   await box.getByRole('button',{name:'현재 방을 그룹에 공유'}).click();
   await page.waitForFunction(()=>window._publish);assert.equal(await page.evaluate(()=>window._publish.v.room),room);assert.equal(await page.evaluate(()=>window._publish.v.game),game);
  }else{
   await box.getByRole('button',{name:'친구 방 참가'}).click();await page.waitForFunction(()=>window._join);
   assert.equal(await page.evaluate(()=>window._join),room);
  }
  assert.equal(await box.getByText('그룹으로 돌아가기').getAttribute('href'),'/Formwheel/group.html');
  console.log('PASS',game,side);count++;await context.close()
 }}finally{await browser.close()}
 assert.equal(count,10);
})().catch(e=>{console.error(e);process.exitCode=1});
