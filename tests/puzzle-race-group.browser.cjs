'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base='https://semicolonxss.github.io',root=path.resolve(__dirname,'..');
const data={};const clone=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
const stamp=v=>v&&typeof v==='object'?v['.sv']==='timestamp'?Date.now():Object.fromEntries(Object.entries(v).map(([k,x])=>[k,stamp(x)])):v;
function get(p){if(p.replace(/^\//,'')==='.info/serverTimeOffset')return 0;return p.split('/').filter(Boolean).reduce((v,k)=>v?.[k],data)??null;}
function put(p,value){const a=p.split('/').filter(Boolean),k=a.pop();let node=data;for(const x of a)node=node[x]??={};if(value===null)delete node[k];else node[k]=stamp(clone(value));}
function update(p,value){put(p,{...(get(p)||{}),...value});}
const games={Grid:['/Formwheel/grid.html',30],Maze:['/Formwheel_Maze/',16],OpticalChaos:['/Formwheel/optical-chaos.html',12],ECHO:['/Formwheel/echo.html',12],LAW:['/Formwheel/law.html',32]};
const lawOrder=[0,10,1,2,11,3,4,12,5,6,13,7,8,14,9,15,...Array.from({length:16},(_,i)=>i+16)];
function nativeStub(stageCount,isLaw){return '<!doctype html><html><head><meta charset="utf-8"></head><body><button id="move">Move</button><button id="finish">Finish</button><script>let stage=0,moves=0,revisions=0,won=false,locked=true;const emit=()=>window.dispatchEvent(new Event("formwheel-puzzle-progress"));window.FormwheelPuzzleRace={stageCount:'+stageCount+ (isLaw?',stageOrder:'+JSON.stringify(lawOrder)+',stageLabels:'+JSON.stringify(Array.from({length:32},(_,i)=>'스테이지 '+(lawOrder.indexOf(i)+1))):'') + ',ready:()=>true,getProgress:()=>({stage,moves,revisions,won}),setStage(i){stage=i;moves=revisions=0;won=false;emit();return true},setLocked(v){locked=v;document.querySelector("#move").disabled=v;document.querySelector("#finish").disabled=v;return true}};document.querySelector("#move").onclick=()=>{if(!locked){moves++;emit()}};document.querySelector("#finish").onclick=()=>{if(!locked){won=true;emit()}};window.__locked=()=>locked;</script><script type="module" src="/Formwheel/shared/puzzle-race-group.mjs"></script><script type="module" src="/Formwheel/shared/group-beta.js"></script></body></html>';}
(async()=>{const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});try{
 async function client(uid,direct=false){
  const context=await browser.newContext({viewport:{width:uid==='a'||uid==='direct-a'?1280:390,height:844},isMobile:uid==='b'||uid==='direct-b',hasTouch:uid==='b'||uid==='direct-b',serviceWorkers:'block'});
  await context.exposeFunction('raceRead',get);await context.exposeFunction('raceWrite',put);await context.exposeFunction('raceUpdate',update);
  await context.route('**/*',async request=>{const u=new URL(request.request().url()),name=u.pathname.split('/').pop();let body,type='text/javascript';
   if(u.pathname==='/Formwheel/group.html'){body=fs.readFileSync(root+'/group.html','utf8');type='text/html';}
   else if(direct&&u.pathname==='/Formwheel/law.html'){body=fs.readFileSync(root+'/law.html','utf8');type='text/html';}
   else if(direct&&u.pathname.startsWith('/Formwheel/assets/law-')||direct&&u.pathname==='/Formwheel/assets/law.css'){body=fs.readFileSync(root+'/assets/'+name,'utf8');type=name.endsWith('.css')?'text/css':'text/javascript';}
   else if(direct&&name==='form-rank-tracker.mjs')body='export {};';
   else if(Object.values(games).some(([p])=>p===u.pathname)){const [,stageCount]=Object.values(games).find(([p])=>p===u.pathname);body=nativeStub(stageCount,u.pathname===games.LAW[0]);type='text/html';}
   else if(name==='group-beta.js'||name==='puzzle-race-group.mjs'||name==='law-duel-result.mjs')body=fs.readFileSync(root+'/shared/'+name,'utf8');
   else if(name==='firebase-app.js')body='const app={name:"[DEFAULT]"};export const initializeApp=()=>app,getApps=()=>[app]';
   else if(name==='firebase-auth.js')body=`const user={uid:'${uid}',isAnonymous:true}; const auth={currentUser:user,authStateReady:async()=>{}};export const getAuth=()=>auth,onAuthStateChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return()=>{}},signInAnonymously=async()=>({user});`;
   else if(name==='firebase-database.js')body=`const s=v=>({val:()=>v,exists:()=>v!==null});export const getDatabase=()=>({}),ref=(d,p)=>p,get=async p=>s(await window.raceRead(p)),set=(p,v)=>window.raceWrite(p,v),update=(p,v)=>window.raceUpdate(p,v),remove=p=>window.raceWrite(p,null),serverTimestamp=()=>({".sv":"timestamp"}),runTransaction=async(p,fn)=>{const v=fn(await window.raceRead(p));if(v===undefined)return {committed:false};await window.raceWrite(p,v);return{committed:true}},onValue=(p,cb)=>{let active=true,old='';(async function poll(){if(!active)return;const v=await window.raceRead(p),x=JSON.stringify(v);if(x!==old){old=x;cb(s(v));}if(active)setTimeout(poll,35)})();return()=>{active=false}};`;
   else if(name==='online-modes.json'){body='[{"id":"chess","label":"Chess"}]';type='application/json';}
   if(body!==undefined)return request.fulfill({status:200,contentType:type+'; charset=utf-8',body,headers:{'Access-Control-Allow-Origin':'*'}});return request.abort();
  });
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+(direct?'/Formwheel/law.html':'/Formwheel/group.html'));return{context,page,errors};
 }
 const a=await client('a'),b=await client('b'),host=a.page,guest=b.page;
 await host.locator('#code-create').click();await host.locator('#code-group h3').waitFor();const code=(await host.locator('#code-group h3').textContent()).match(/\d{4}/)[0];
 await guest.locator('#code-input').fill(code);await guest.locator('#code-join').click();
 const picker=host.getByRole('combobox',{name:'그룹 게임 선택'});await picker.waitFor();
 for(const game of ['Parking',...Object.keys(games)])assert.equal(await picker.locator('option[value="'+game+'"]').count(),1,game);
 for(const [game,[route,n]] of Object.entries(games)){
  await picker.selectOption(game);await host.getByRole('button',{name:'게임으로 이동'}).click();
  await host.waitForURL(u=>u.pathname===route);await guest.waitForURL(u=>u.pathname===route);
  await Promise.all([host,guest].map(p=>p.locator('#fw-puzzle-race').waitFor({state:'visible'})));
  await host.getByRole('button',{name:'두 명 준비 후 시작'}).waitFor();await host.waitForFunction(()=>!Array.from(document.querySelectorAll('#fw-puzzle-race button')).find(b=>b.textContent==='두 명 준비 후 시작').disabled);
  const room=get('formwheelV2/groupCodeBeta/'+code).room,path='formwheelV2/puzzleRaceRoomsV1/'+room;
  assert.match(room,/^[A-HJ-NP-Z2-9]{6}$/);assert.equal(get(path).game,game);assert.equal(get(path).round.phase,'waiting');assert.deepEqual(Object.keys(get(path).players).sort(),['a','b']);
  assert(await host.locator('#move').isDisabled());assert(await guest.locator('#move').isDisabled());
  if(game==='LAW')assert.deepEqual(await host.getByRole('combobox',{name:'그룹 스테이지'}).locator('option').evaluateAll(o=>o.map(x=>Number(x.value))),lawOrder);
  // Select a later native stage and require both clients to acknowledge that round.
  await host.getByRole('combobox',{name:'그룹 스테이지'}).selectOption(String(n-1));await host.getByRole('button',{name:'새 라운드 준비'}).click();
  await Promise.all([host,guest].map(p=>p.waitForFunction(stage=>window.FormwheelPuzzleRace.getProgress().stage===stage,n-1)));
  await host.waitForFunction(()=>!Array.from(document.querySelectorAll('#fw-puzzle-race button')).find(b=>b.textContent==='두 명 준비 후 시작').disabled);
  await host.getByRole('button',{name:'두 명 준비 후 시작'}).click();
  await host.waitForFunction(()=>document.querySelector('#fw-puzzle-race-status').textContent.includes('초 후 시작'));
  assert(await host.locator('#move').isDisabled());assert(await guest.locator('#move').isDisabled());
  await Promise.all([host,guest].map(p=>p.waitForFunction(()=>!document.querySelector('#move').disabled)));
  await guest.locator('#move').click();await guest.locator('#finish').click();
  if(game==='LAW'){await host.getByText('상대방 클리어를 기다리는 중…',{exact:true}).waitFor({state:'visible'});await host.locator('#move').click();await host.locator('#move').click();await host.locator('#finish').click();await host.getByText('조원 승리!',{exact:true}).waitFor({state:'visible'});}else await host.getByText('조원 승리!',{exact:true}).waitFor({state:'visible'});
  assert.equal(get(path).players.b.won,true);assert.equal(get(path).players.a.won,game==='LAW');await guest.waitForFunction(()=>document.querySelector('#move').disabled);
  assert.deepEqual(a.errors,[]);assert.deepEqual(b.errors,[]);
  console.log('PASS same-group automatic race, native stage '+n+', readiness, countdown, independent finish:',game);
  await host.getByRole('link',{name:'그룹으로 돌아가기'}).click();await host.waitForURL(u=>u.pathname==='/Formwheel/group.html');await picker.waitFor();
 }
 // Explicit group exit cleans up current race and group; old race rooms removed while changing game.
 const last=get('formwheelV2/groupCodeBeta/'+code).room;
 await host.getByRole('button',{name:'그룹 나가기'}).click();await host.getByText('그룹을 종료했어요.').waitFor();
 assert.equal(get('formwheelV2/groupCodeBeta/'+code),null);assert.equal(get('formwheelV2/puzzleRaceRoomsV1/'+last),null);
 assert.equal(Object.keys(get('formwheelV2/puzzleRaceRoomsV1')||{}).length,0);
 await Promise.all([a.context.close(),b.context.close()]);
 // Direct LAW entry using both real game pages, real controls and independent clients.
 const da=await client('direct-a',true),db=await client('direct-b',true),h=da.page,g=db.page;
 await h.locator('#code-create').click();await h.locator('#code-group h3').waitFor();const directCode=(await h.locator('#code-group h3').textContent()).match(/\d{4}/)[0];
 await g.locator('#code-input').fill(directCode);await g.locator('#code-join').click();
 await h.getByRole('button',{name:'LAW 대결 열기'}).click();
 await Promise.all([h,g].map(p=>p.locator('#fw-puzzle-race').waitFor({state:'visible'})));
 const start=h.getByRole('button',{name:'두 명 준비 후 시작'}),prepare=h.getByRole('button',{name:'새 라운드 준비'});
 await h.waitForFunction(()=>!Array.from(document.querySelectorAll('#fw-puzzle-race button')).find(b=>b.textContent==='두 명 준비 후 시작').disabled);
 await Promise.all([h,g].map(async p=>{assert.ok(await p.locator('#law-direct-lobby').isHidden());assert.ok(await p.locator('[data-dir=right]').isDisabled());assert.match(await p.locator('#fw-puzzle-race h2').textContent(),new RegExp(directCode));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}));
 const play=async p=>{await p.locator('[data-word=p0a]').click();await p.locator('[data-word=p0z]').click();await p.locator('#law-apply').click();for(let i=0;i<6;i++)await p.locator('[data-dir=right]').click();await p.locator('#status.win').waitFor();};
 await start.click();await Promise.all([h,g].map(p=>p.waitForFunction(()=>!document.querySelector('[data-dir=right]').disabled)));
 assert.ok(await prepare.isDisabled());
 await play(g);await h.getByText('상대방 클리어를 기다리는 중…').waitFor();
 assert.equal(await h.locator('#move-count').textContent(),'0');assert.ok(await prepare.isDisabled());
 await play(h);await h.getByText('조원 승리!',{exact:true}).waitFor();await g.getByText('조원 (나) 승리!',{exact:true}).waitFor();
 assert.equal(await h.locator('#move-count').textContent(),'6');assert.equal(await h.locator('#revision-count').textContent(),'1');
 assert.equal(await h.evaluate(()=>localStorage.getItem('formwheel-law-official-v1')),null);
 await h.getByRole('combobox',{name:'그룹 스테이지'}).selectOption('31');await prepare.click();await h.waitForFunction(()=>document.querySelector('#move-count').textContent==='0');await Promise.all([h,g].map(p=>p.waitForFunction(()=>window.FormwheelPuzzleRace.getProgress().stage===31)));
 assert.ok(await h.locator('[data-dir=right]').isDisabled());
 await h.getByRole('link',{name:'LAW 방으로 돌아가기'}).click();
 await h.getByRole('button',{name:'그룹 나가기'}).click();
 await h.getByText('그룹을 종료했어요.').waitFor();
 assert.equal(get('formwheelV2/groupCodeBeta/'+directCode),null);
 assert.deepEqual(da.errors,[]);assert.deepEqual(db.errors,[]);
 await Promise.all([da.context.close(),db.context.close()]);console.log('PASS direct LAW 4-digit lobby, real PC and mobile stage play, countdown, both-clear finish order, new stage replay and exit');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
