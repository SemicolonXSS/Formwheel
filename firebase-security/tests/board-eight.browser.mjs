import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {get,ref,runTransaction,update,set} from 'firebase/database';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const {checkerSequence,ttt,connect4,territory}=require('../../tests/board-eight-replay.browser.cjs');
const {multiFlank}=require('../../tests/territory-v2.browser.cjs');
const env=await initializeTestEnvironment({projectId:'demo-formwheel',database:{host:'127.0.0.1',port:9000,rules:await readFile(new URL('../live-database.rules.json',import.meta.url),'utf8')}});
const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});
const signature=()=>Array.from(document.querySelectorAll('#board button'),b=>[b.getAttribute('aria-label'),b.textContent,b.style.color].join('|')).join(';');
async function client(uid,width){
 const db=env.authenticatedContext(uid,{firebase:{sign_in_provider:'anonymous'}}).database();
 const context=await browser.newContext({viewport:{width,height:900}});
 const page=await context.newPage();
 await page.exposeBinding('emulatorGet',async(_,path)=>(await get(ref(db,path))).val());
 await page.exposeBinding('emulatorUpdate',async(_,path,value)=>{await update(ref(db,path),value)});
 await page.exposeBinding('emulatorTransaction',async(_,path,previous,next)=>{
  const res=await runTransaction(ref(db,path),current=>JSON.stringify(current)===JSON.stringify(previous)?next:undefined,{applyLocally:false});
  return {committed:res.committed,value:res.snapshot.val()};
 });
 await context.route('**/*',async route=>{const url=new URL(route.request().url()),name=url.pathname.split('/').pop();let body=null,type='application/javascript';
  if(url.pathname==='/Formwheel/board/'){body=await readFile(new URL('../../board/index.html',import.meta.url),'utf8');type='text/html'}
  else if(url.pathname.startsWith('/Formwheel/board/')&&['board.js','online.js','board.css'].includes(name)){body=await readFile(new URL('../../board/'+name,import.meta.url),'utf8');if(name.endsWith('.css'))type='text/css'}
  else if(name==='firebase-app.js')body='export const initializeApp=()=>({}),getApps=()=>[]';
  else if(name==='firebase-auth.js')body=`const user={uid:${JSON.stringify(uid)},isAnonymous:true}, auth={currentUser:user,authStateReady:async()=>{}};export const getAuth=()=>auth,signInAnonymously=async()=>({user}),onAuthStateChanged=(a,cb)=>{cb(user);return()=>{}}`;
  else if(name==='firebase-database.js')body=`
   const snap=value=>({val:()=>value,exists:()=>value!==null});
   export const getDatabase=()=>({}),ref=(d,path)=>path,get=async path=>snap(await window.emulatorGet(path)),update=async(path,value)=>window.emulatorUpdate(path,value);
   export const runTransaction=async(path,fn)=>{const old=await window.emulatorGet(path);const next=fn(old);if(next===undefined)return {committed:false,snapshot:snap(old)};const tx=await window.emulatorTransaction(path,old,next);return {committed:tx.committed,snapshot:snap(tx.value)}};
   export const onValue=(path,cb,err)=>{let live=true,last,first=true;if(path==='.info/connected'){cb(snap(true));return()=>{}};async function poll(){if(!live)return;try{const value=await window.emulatorGet(path),key=JSON.stringify(value);if(first||key!==last){first=false;last=key;cb(snap(value))}}catch(e){err?.(e)}if(live)setTimeout(poll,90)}poll();return()=>{live=false}};
  `;
  if(body!==null)return route.fulfill({status:200,contentType:type,body,headers:{'Access-Control-Allow-Origin':'*'}});return route.abort();
 });
 await page.goto('https://semicolonxss.github.io/Formwheel/board/');
 return {page,context,db};
}
async function play(game,moves,finished,legacy=false){
 await env.clearDatabase();const h=await client('host',1280),g=await client('guest',390);
 try{
  await h.page.locator('[data-game="'+game+'"]').click();
  if(legacy){const now=Date.now(),code='ABCD2345';await set(ref(h.db,'boardRooms/'+code),{version:1,game:'territory',size:5,hostUid:'host',guestUid:'',status:'waiting',createdAt:now,updatedAt:now});await h.page.locator('#online-code').fill(code);await h.page.locator('#online-join').click();}
  else await h.page.locator('#online-create').click();
  await h.page.locator('#online-room').filter({hasText:'상대방 대기 중'}).waitFor();
  const code=(await h.page.locator('#online-room').textContent()).match(/[A-HJ-NP-Z2-9]{8}/)[0];
  await g.page.locator('#online-code').fill(code);await g.page.locator('#online-join').click();
  await Promise.all([h.page,g.page].map(p=>p.locator('#online-room').filter({hasText:'2명 참가'}).waitFor()));
  for(let n=0;n<moves.length;n++){
   const m=moves[n],actor=m.uid==='host'?h.page:g.page;
   await actor.locator('#online-status').filter({hasText:'내 차례'}).waitFor();
   const before=await actor.evaluate(signature);
   if(game==='checkers'){await actor.locator('#board button').nth(m.from).click();await actor.locator('#board button').nth(m.to).click();}
   else await actor.locator('#board button').nth(m.index).click();
   await Promise.all([h.page,g.page].map(p=>p.waitForFunction(({previous})=>Array.from(document.querySelectorAll('#board button'),b=>[b.getAttribute('aria-label'),b.textContent,b.style.color].join('|')).join(';')!==previous,{previous:before})));
   assert.equal(await h.page.evaluate(signature),await g.page.evaluate(signature),'synchronized board move '+n);
   const state=(await get(ref(h.db,'boardRooms/'+code))).val();assert.equal(Object.keys(state.actions).length,n+1);assert.equal(state.version,game==='territory'&&!legacy?2:1);
  }
  if(finished){assert.equal(await h.page.evaluate(()=>window.FormwheelBoardBridge.getStatus().done),true);assert.equal(await g.page.evaluate(()=>window.FormwheelBoardBridge.getStatus().done),true);}
  const saved=await h.page.evaluate(signature);await g.page.reload();await g.page.locator('#online-join').click();await g.page.locator('#online-room').filter({hasText:'2명 참가'}).waitFor();assert.equal(await g.page.evaluate(signature),saved);
  console.log('PASS two browser clients with emulator rules',game,moves.length,'moves + reload/rejoin');
 }finally{await Promise.all([h.context.close(),g.context.close()])}
}
try{const checker=checkerSequence();await play('checkers',checker.actions.slice(0,checker.chain.i+2),false);await play('ttt',ttt,true);await play('connect4',connect4,true);await play('territory',multiFlank,true);await play('territory',territory,true,true);}
finally{await browser.close();await env.cleanup()}
