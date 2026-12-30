const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const base='https://semicolonxss.github.io',html=fs.readFileSync(__dirname+'/../party.html','utf8'),rooms={};
const clone=x=>x===undefined?null:JSON.parse(JSON.stringify(x));
function get(path){return path.split('/').filter(Boolean).reduce((v,k)=>v?.[k],rooms)??null}
function put(path,value){const a=path.split('/').filter(Boolean),k=a.pop();let node=rooms;for(const x of a)node=node[x]??={};if(value===null)delete node[k];else node[k]=clone(value);}
(async()=>{const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});try{
 async function page(uid,group=true){
  const c=await browser.newContext();await c.exposeFunction('readNative',get);await c.exposeFunction('writeNative',put);
  await c.route('**/*',async route=>{const u=new URL(route.request().url()),n=u.pathname.split('/').pop();let body,type='application/javascript';
   if(n==='party.html'){body=html;type='text/html';}
   else if(n==='firebase-app.js')body='export const initializeApp=()=>({}),getApps=()=>[],getApp=()=>({})';
   else if(n==='firebase-auth.js')body=`const user={uid:'${uid}'};export const getAuth=()=>({currentUser:user}),onAuthStateChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return()=>{}},signInAnonymously=async()=>({user});`;
   else if(n==='firebase-database.js')body=`const s=v=>({val:()=>v,exists:()=>v!==null});export const getDatabase=()=>({}),ref=(d,p)=>p,get=async p=>s(await window.readNative(p)),set=(p,v)=>window.writeNative(p,v),remove=p=>window.writeNative(p,null),runTransaction=async(p,fn)=>{const v=fn(await window.readNative(p));if(v===undefined)return {committed:false};await window.writeNative(p,v);return{committed:true}},onValue=(p,cb)=>{let active=true,old='';(async function poll(){if(!active)return;const v=await window.readNative(p),x=JSON.stringify(v);if(x!==old){old=x;cb(s(v));}if(active)setTimeout(poll,50)})();return()=>{active=false}};`;
   else if(n==='group-beta.js'||n==='form-rank-tracker.mjs')body='export {}';
   if(body!==undefined)return route.fulfill({status:200,contentType:type+'; charset=utf-8',body,headers:{'Access-Control-Allow-Origin':'*'}});return route.abort();
  });
  const p=await c.newPage();await p.goto(base+'/Formwheel/party.html'+(group?'?fwGroupGuest=code&fwGroupSide='+(uid==='a'?'host':'guest')+'&fwGroupAuto=1':''));return {p,c};
 }
 const a=await page('a'),b=await page('b');for(const u of [a,b])await u.p.waitForFunction(()=>window.FormwheelPartyGroup?.ready());
 await a.p.evaluate(()=>window.FormwheelPartyGroup.createRoom());await a.p.waitForFunction(()=>window.FormwheelPartyGroup.activeCode());
 const code=await a.p.evaluate(()=>window.FormwheelPartyGroup.activeCode());assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/);
 assert.equal(get('formwheelParty/v1/rooms/'+code).host,'a');
 await b.p.evaluate(c=>window.FormwheelPartyGroup.joinRoom(c),code);await b.p.waitForFunction(c=>window.FormwheelPartyGroup.activeCode()===c,code);
 await a.p.getByText('2명',{exact:true}).waitFor();assert.equal(get('formwheelParty/v1/rooms/'+code).members.b.uid,'b');
 for(const u of [a,b]){const url=new URL(u.p.url());assert.equal(url.searchParams.get('party'),code);assert.equal(url.searchParams.get('fwGroupGuest'),'code');assert.equal(url.searchParams.get('fwGroupAuto'),'1');}
 // Native direct entry stays unchanged, joins the same group-created room.
 const d=await page('c',false);await d.p.locator('#name').fill('Native');await d.p.locator('#code').fill(code);await d.p.locator('#join').click();await d.p.getByText('3명',{exact:true}).waitFor();
 assert.equal(await d.p.evaluate(()=>typeof window.FormwheelPartyGroup),'undefined');assert.equal(new URL(d.p.url()).searchParams.get('fwGroupGuest'),null);
 await b.p.reload();await b.p.waitForFunction(c=>window.FormwheelPartyGroup?.activeCode()===c,code);
 await b.p.evaluate(()=>window.FormwheelPartyGroup.leaveRoom());await b.p.waitForFunction(()=>window.FormwheelPartyGroup?.ready()&&!window.FormwheelPartyGroup.activeCode());
 assert.equal(get('formwheelParty/v1/rooms/'+code).members.b,undefined);
 assert.equal(new URL(b.p.url()).searchParams.get('fwGroupGuest'),'code');
 assert.equal(new URL(b.p.url()).searchParams.get('party'),null);
 await a.p.getByText('2명',{exact:true}).waitFor();
 await Promise.all([a.c.close(),b.c.close(),d.c.close()]);console.log('PASS Party group-native browser create/join, direct third participant, reload, leave, retained group arguments');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
