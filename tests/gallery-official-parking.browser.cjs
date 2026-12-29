'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const files=['parking.html','workshop/gallery.html','workshop/gallery.js','shared/parking-editor-core.mjs','shared/parking-core.mjs'];
const server=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.replace(/^\/Formwheel\//,'');
 if(!files.includes(file))return res.writeHead(404).end();
 res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8');res.end(fs.readFileSync(path.join(root,file)));
});
(async()=>{
 const {parkingMapLink}=await import('../shared/parking-editor-core.mjs');
 const raw={version:1,name:'Community Map',vehicle:0,start:[400,420,-90],target:[400,340,-90],walls:[]};
 const item={title:'Community Map',description:'Playable map',author:'Alias',type:'Parking',url:parkingMapLink(raw),createdAt:1,approved:true};
 const another={...item,title:'Other Parking',createdAt:2};
 const nonParking={...item,title:'Maze',type:'Maze',url:'https://example.com/maze'};
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/Formwheel/',url=base+'workshop/gallery.html?category=Parking';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 try{
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:844}});
   await context.route('**/*',route=>{
    const u=new URL(route.request().url());if(u.hostname==='127.0.0.1')return route.continue();if(u.hostname!=='www.gstatic.com')return route.abort();
    let source;
    if(u.pathname.endsWith('/firebase-app.js'))source='export const initializeApp=()=>({}),getApps=()=>[];';
    else if(u.pathname.endsWith('/firebase-auth.js'))source=`
      const auth={currentUser:null};let cb;
      const user=claims=>({uid:'operator',getIdTokenResult:async()=>({claims})});
      window.switchRole=claims=>{sessionStorage.setItem('role',JSON.stringify(claims));auth.currentUser=claims?user(claims):null;cb(auth.currentUser)};
      export const getAuth=()=>auth,onAuthStateChanged=(a,f)=>{cb=f;window.switchRole(JSON.parse(sessionStorage.getItem('role')||'null'))},GoogleAuthProvider=class{},signInWithPopup=()=>{},signInWithRedirect=()=>{},signOut=()=>window.switchRole(null);`;
    else if(u.pathname.endsWith('/firebase-database.js'))source=`
      const initial={workshopGallery:{submissions:{},published:{first:${JSON.stringify(item)},second:${JSON.stringify(another)},third:${JSON.stringify(nonParking)}}}};
      const data=JSON.parse(sessionStorage.getItem('database')||JSON.stringify(initial));window.writes=[];
      const read=p=>p.split('/').reduce((o,k)=>o?.[k],data)??null;
      export const getDatabase=()=>({}),ref=(d,p)=>p,push=p=>p+'/new',set=async()=>{},query=(p)=>p,orderByChild=x=>x,limitToLast=x=>x;
      export const get=async p=>({val:()=>read(p)});
      const listeners=new Set();export const onValue=(p,cb)=>{const listener=()=>cb({val:()=>read(p)});listeners.add(listener);queueMicrotask(listener);return ()=>listeners.delete(listener)};window.emitPublished=()=>{for(const cb of listeners)cb()};
      window.addPublic=(key,item)=>{data.workshopGallery.published[key]=item;window.emitPublished()};
      export const runTransaction=async(p,fn)=>{const old=read(p),next=fn(old);if(next===undefined)return {committed:false};data.workshopGallery.published[p.split('/').at(-1)]=next;sessionStorage.setItem('database',JSON.stringify(data));window.writes.push({p,next});return {committed:true}};`;
    else return route.abort();
    return route.fulfill({contentType:'text/javascript',body:source});
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   // The entry point is a real link in the main Parking game.
   await page.goto(base+'parking.html');assert.match(await page.locator('#parkingOfficialLink').getAttribute('href'),/official=1/);
   await page.goto(url);await page.locator('#works article').first().waitFor();
   assert.equal(await page.locator('#works article').count(),2);
   assert.equal(await page.getByRole('button',{name:'🏆 최고의 맵으로 선정'}).count(),0);
   await page.evaluate(()=>window.switchRole({email:'not404spam@gmail.com',email_verified:false}));
   assert.equal(await page.getByRole('button',{name:'🏆 최고의 맵으로 선정'}).count(),0);
   await page.evaluate(()=>window.switchRole({email:'not404spam@gmail.com',email_verified:true}));
   const card=page.locator('#works article').filter({has:page.getByRole('heading',{name:'Community Map',exact:true})});
   await card.getByRole('button',{name:'🏆 최고의 맵으로 선정'}).click();
   await page.waitForFunction(()=>document.querySelector('#officialAdminStatus').textContent.includes('선정 완료'));
   const writes=await page.evaluate(()=>window.writes);assert.equal(writes.length,1);assert.match(writes[0].p,/published\/first$/);
   assert.equal(writes[0].next.official,true);for(const [k,v] of Object.entries(item))assert.equal(writes[0].next[k],v);
   await page.locator('#officialGalleryLink').click();await page.waitForURL(/official=1/);
   await page.locator('#works article').waitFor();assert.equal(await page.locator('#works article').count(),1);
   assert.match(await page.locator('#galleryHeading').textContent(),/공식 커뮤니티 스테이지/);
   assert.equal(await page.getByRole('link',{name:'이 맵 플레이 ↗'}).getAttribute('href'),item.url);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await page.evaluate(()=>window.switchRole(null));assert.equal(await page.getByRole('button',{name:'공식 선정 해제'}).count(),0);
   await page.evaluate(()=>window.switchRole({admin:true}));
   await page.getByRole('button',{name:'공식 선정 해제'}).click();
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('선정된 공식 맵이 아직 없어요'));
   await page.locator('#allGalleryLink').click();await page.locator('#works article').first().waitFor();
   assert.equal(await page.locator('#works article').count(),2);
   assert.deepEqual(errors,[]);console.log('PASS official promotion, public official listing, revocation, '+width+'px');await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
