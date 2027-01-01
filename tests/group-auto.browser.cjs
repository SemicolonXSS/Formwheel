const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=__dirname+'/..',code='0042',base='https://semicolonxss.github.io',now=Date.now();
const games={Board:'/Formwheel/board/',Piano:'/Formwheel_Piano/',GCrown:'/Formwheel_GCrown/',Balance:'/Formwheel_Balance/',Territory:'/Formwheel_Territory/',Spy:'/Formwheel_Spy/',SYNC:'/Formwheel_Sync/privacy-v2.html',Bomb:'/Formwheel_Bomb/',Party:'/Formwheel/party.html'};
const rooms={Board:'ABCDEFGH',Piano:'1234',GCrown:'2345',Balance:'3456',Territory:'ABCDEF',Spy:'GHJKLM',SYNC:'NPQRST',Bomb:'UVWXYZ',Party:'234567'};
function fixture(game){
 const c=rooms[game],head='<html><head><meta charset="utf-8"></head><body>';
 let body='',boot='';
 if(game==='Board'){
  body='<div id="online-room"></div><input id="online-code"><button id="online-join">join</button>';
  boot=`let info=null;const make=(host,code)=>info={code,game:new URLSearchParams(location.search).get('fwBoardMode')||'chess',status:'waiting',isHost:host,canShare:host};window.FormwheelBoardOnline={getRoomInfo:()=>info,getShareRoom:()=>info?.isHost?info:null,createRoom:async()=>{window.__creates++;return make(true,'${c}')},joinRoom:async code=>{window.__joins++;return make(false,code)}};`;
 }else if(game==='Piano'){
  body='<input id="myName"><button id="createBtn">create</button><input id="joinCode"><button id="joinBtn">join</button><div id="lobby" hidden><span id="lobbyCode">----</span></div>';
  boot=`const show=code=>{document.querySelector('#lobby').hidden=false;document.querySelector('#lobbyCode').textContent=code};window.createRoom=()=>{window.__creates++;show('${c}')};window.joinRoom=()=>{window.__joins++;show(document.querySelector('#joinCode').value)};document.querySelector('#createBtn').onclick=window.createRoom;document.querySelector('#joinBtn').onclick=window.joinRoom;`;
 }else if(game==='GCrown'){
  body='<div id="connectionStatus">🟢 Firebase 연결됨</div><input id="battleName"><input id="joinCode"><div id="lobbyScreen"><span id="roomCodeDisplay">----</span></div><div id="menuScreen" class="active"></div>';
  boot=`const show=code=>{document.querySelector('#lobbyScreen').classList.add('active');document.querySelector('#roomCodeDisplay').textContent=code};window.showBattleSetup=()=>{};window.createRoom=async()=>{window.__creates++;show('${c}')};window.joinRoom=async()=>{window.__joins++;show(document.querySelector('#joinCode').value)};`;
 }else if(game==='Balance'){
  body='<input id="nickname"><button id="createBtn">create</button><button id="joinBtn">join</button><div id="joinArea" style="display:none"><input id="roomInput"><button id="joinConfirm">join</button></div><div id="roomInfo" hidden><span id="roomCode">----</span></div>';
  boot=`const show=code=>{document.querySelector('#roomInfo').hidden=false;document.querySelector('#roomCode').textContent=code};document.querySelector('#createBtn').onclick=()=>{window.__creates++;show('${c}')};document.querySelector('#joinBtn').onclick=()=>document.querySelector('#joinArea').style.display='block';document.querySelector('#joinConfirm').onclick=()=>{window.__joins++;show(document.querySelector('#roomInput').value)};`;
 }else if(['Spy','SYNC','Bomb','Party'].includes(game)){
  body='<div>native bridge</div>';
  const nativeName={Spy:'FormwheelSpyGroup',SYNC:'FormwheelSyncGroup',Bomb:'FormwheelBombGroup',Party:'FormwheelPartyGroup'}[game];
  boot=`let code=null;window.${nativeName}={ready:()=>true,isReady:()=>true,activeCode:()=>code,getRoomCode:()=>code,createRoom:async()=>{window.__creates++;code='${c}'},joinRoom:async room=>{window.__joins++;code=room},leaveRoom:async()=>{code=null}};`;
 }else{
  body='<button data-mode="online2">online</button><button id="createRoom">create</button><input id="roomCode"><button id="joinRoom">join</button><p id="roomDetail"></p>';
  boot=`const show=code=>{document.querySelector('#roomDetail').textContent='방 코드: '+code+' / 대기 중';location.hash='room='+code};document.querySelector('#createRoom').onclick=()=>{window.__creates++;show('${c}')};document.querySelector('#joinRoom').onclick=()=>{window.__joins++;show(document.querySelector('#roomCode').value)};`;
 }
 return head+body+'<script>window.__creates=0;window.__joins=0;'+boot+'</script><script type="module" src="/Formwheel/shared/group-beta.js"></script></body></html>';
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});
let record={hostUid:'a',guestUid:'b',game:'none',room:'-',createdAt:now,updatedAt:now},updates=0,failNextUpdate=true;
try{
 async function client(uid,width){
  const context=await browser.newContext({viewport:{width,height:900}});
  await context.addInitScript(({uid,code})=>localStorage.setItem('fw:group-code:v1:'+uid,code),{uid,code});
  await context.exposeFunction('__groupRead',()=>record);
  await context.exposeFunction('__groupUpdate',v=>{assert.equal(uid,'a');assert.ok(rooms[v.game]===v.room);if(failNextUpdate){failNextUpdate=false;throw Error('network error during group room publication')}record={...record,...v,updatedAt:Date.now()};updates++;return true});
  await context.route('**/*',async route=>{const u=new URL(route.request().url()),name=u.pathname.split('/').pop();let content=null,type='application/javascript';
   if(u.pathname==='/Formwheel/group.html'){content=fs.readFileSync(root+'/group.html','utf8');type='text/html';}
   else if(Object.values(games).includes(u.pathname)){content=fixture(Object.keys(games).find(k=>games[k]===u.pathname));type='text/html';}
   else if(name==='online-modes.json'){content=fs.readFileSync(root+'/board/online-modes.json','utf8');type='application/json';}
   else if(name==='group-beta.js')content=fs.readFileSync(root+'/shared/group-beta.js','utf8');
   else if(name==='firebase-app.js')content='export const initializeApp=()=>({}),getApps=()=>[]';
   else if(name==='firebase-auth.js')content=`const user={uid:'${uid}',isAnonymous:true};export const getAuth=()=>({currentUser:user,authStateReady:async()=>{}}),onAuthStateChanged=(a,cb)=>{cb(user);return ()=>{}},signInAnonymously=async()=>({user});`;
   else if(name==='firebase-database.js')content=`const snap=v=>({val:()=>v});export const getDatabase=()=>({}),ref=(d,p)=>p,get=async()=>snap(await window.__groupRead()),set=async()=>{},remove=async()=>{},update=async(p,v)=>window.__groupUpdate(v),serverTimestamp=()=>Date.now(),onValue=(p,cb)=>{let live=true,last='';async function poll(){if(!live)return;const data=await window.__groupRead(),s=JSON.stringify(data);if(last!==s){last=s;cb(snap(data));}if(live)setTimeout(poll,100);}poll();return()=>{live=false}};`;
   if(content!==null)return route.fulfill({status:200,contentType:type+"; charset=utf-8",body:content,headers:{'Access-Control-Allow-Origin':'*'}});return route.abort();
  });
  const page=await context.newPage();await page.goto(base+'/Formwheel/group.html');return {context,page};
 }
 const h=await client('a',1280),g=await client('b',390);
 for(const game of Object.keys(games)){
  if(game!=='Board')await h.page.goto(base+'/Formwheel/group.html');
  await h.page.getByLabel('그룹 게임 선택',{exact:true}).selectOption(game);
  if(game==='Board')await h.page.getByLabel('Board 종목 선택').selectOption('ultra-free');
  await h.page.getByRole('button',{name:'게임으로 이동',exact:true}).click();
  if(game==='Board'){
   await h.page.getByText(/자동 방 연결 실패/).waitFor();
   assert.equal(await h.page.evaluate(()=>window.__creates),1);
   assert.equal(updates,0);
   await h.page.getByRole('button',{name:'자동 연결 다시 시도',exact:true}).click();
   await h.page.getByText('방을 공유했어요. 조원이 자동으로 참가합니다.').waitFor({timeout:5000});
   assert.equal(await h.page.evaluate(()=>window.__creates),1,'Retry must reuse the room created before a failed group write');
   console.log('PASS group publication retry reuses the same Board room');
  }
  try{await Promise.all([h.page,g.page].map(p=>p.waitForURL(url=>url.pathname===games[game],{timeout:30000})));}catch(e){console.log("DEBUG",game,record,"host",h.page.url(),await h.page.locator("body").innerText(),"guest",g.page.url(),await g.page.locator("body").innerText());throw e;}
  await h.page.getByText('방을 공유했어요. 조원이 자동으로 참가합니다.').waitFor();
  await g.page.getByText('친구와 같은 방에 연결됐어요.').waitFor();
  assert.equal(await h.page.evaluate(()=>window.__creates),1);assert.equal(await g.page.evaluate(()=>window.__joins),1);
  assert.equal(new URL(g.page.url()).searchParams.get('fwGroupRoom'),rooms[game]);assert.equal(record.game,game);
  if(game==='Board'){
   assert.equal(new URL(h.page.url()).searchParams.get('fwBoardMode'),'ultra-free');
   await h.page.reload();
   await h.page.getByText('공유한 방에 다시 연결됐어요.').waitFor();
   assert.equal(await h.page.evaluate(()=>window.__creates),0);
   assert.equal(await h.page.evaluate(()=>window.__joins),1);
   await g.page.reload();
   await g.page.getByText('친구와 같은 방에 연결됐어요.').waitFor();
   assert.equal(await g.page.evaluate(()=>window.__joins),1);
   assert.equal(updates,1);
   console.log('PASS host and guest reconnect after refreshing without creating or publishing another room');
  }
  if(game==='Piano'){await g.page.getByRole('link',{name:'그룹으로 돌아가기'}).click();await g.page.waitForURL('**/group.html');await g.page.getByRole('button',{name:'Piano 참가'}).waitFor();assert.equal(new URL(g.page.url()).pathname,'/Formwheel/group.html');}
  console.log('PASS group auto room',game);
 }
 assert.equal(updates,9);
 // A failed publication must not override a newer room from another host tab.
 await h.page.goto(base+'/Formwheel/group.html');
 await h.page.getByLabel('그룹 게임 선택',{exact:true}).selectOption('Board');
 failNextUpdate=true;
 await h.page.getByRole('button',{name:'게임으로 이동',exact:true}).click();
 await h.page.getByText(/자동 방 연결 실패/).waitFor();
 const priorRetry=await h.page.getByRole('button',{name:'자동 연결 다시 시도',exact:true}).elementHandle();
 record={...record,game:'Piano',room:rooms.Piano,updatedAt:Date.now()};
 // The listener rebuilds the action buttons when the changed record arrives.
 await h.page.waitForFunction(button=>!button.isConnected,priorRetry);
 await h.page.getByRole('button',{name:'자동 연결 다시 시도',exact:true}).click();
 await h.page.getByText(/다른 게임방이 공유되었습니다/).waitFor();
 assert.equal(updates,9);assert.equal(record.game,'Piano');
 assert.equal(await h.page.evaluate(()=>window.__creates),1);
 console.log('PASS stale retry does not overwrite a new host-tab room');
 await Promise.all([h.context.close(),g.context.close()]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
