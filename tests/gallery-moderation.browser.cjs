'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.replace(/^\/Formwheel\//,'');
 if(!['workshop/gallery.html','workshop/gallery.js','shared/parking-editor-core.mjs','shared/parking-core.mjs','shared/parking-solver.mjs'].includes(file))return res.writeHead(404).end();
 res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8');res.end(fs.readFileSync(path.join(root,file)));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/Formwheel/workshop/gallery.html';
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 try {
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:844}});
   await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.hostname==='127.0.0.1')return route.continue();
    if(u.hostname!=='www.gstatic.com')return route.abort();
    let source;
    if(u.pathname.endsWith('/firebase-app.js')) source='export const initializeApp=()=>({}),getApps=()=>[];';
    else if(u.pathname.endsWith('/firebase-auth.js')) source=`
      const auth={currentUser:null};let cb;
      const user=claims=>({uid:'operator',isAnonymous:!!claims.anonymous,getIdTokenResult:async()=>({claims})});
      window.switchRole=claims=>{auth.currentUser=claims?user(claims):null;cb(auth.currentUser)};
      export const getAuth=()=>auth,onAuthStateChanged=(a,f)=>{cb=f;window.switchRole({email:'guest@example.com',email_verified:true})},GoogleAuthProvider=class{},signInWithPopup=()=>{},signInWithRedirect=()=>{},signOut=()=>window.switchRole(null);`;
    else if(u.pathname.endsWith('/firebase-database.js')) source=`
      const item={title:'테스트 맵',description:'검토용 작품',author:'작성자',type:'Maze',url:'https://example.com/map',createdAt:1};
      const data={workshopGallery:{submissions:{privateUid:{privateId:item}},published:{}}};window.reads=[];window.writes=[];
      const read=p=>p.split('/').reduce((o,k)=>o?.[k],data)??null;
      export const getDatabase=()=>({}),ref=(d,p)=>p,push=p=>p+'/new',set=async(p,v)=>{const parts=p.split('/');let parent=data;for(const k of parts.slice(0,-1))parent=parent[k]??={};parent[parts.at(-1)]=v},query=(p)=>p,orderByChild=x=>x,limitToLast=x=>x;
      export const get=async p=>{window.reads.push(p);return {val:()=>read(p)}};
      const listeners=new Set();export const onValue=(p,cb)=>{const listener=()=>cb({val:()=>read(p)});listeners.add(listener);queueMicrotask(listener);return ()=>listeners.delete(listener)};window.emitPublished=()=>{for(const cb of listeners)cb()};
      window.addPublic=(key,item)=>{data.workshopGallery.published[key]=item;window.emitPublished()};
      export const runTransaction=async(p,fn)=>{const old=read(p),next=fn(old);if(next===undefined)return {committed:false};data.workshopGallery.published[p.split('/').at(-1)]=next;window.writes.push({p,next});return {committed:true}};`;
    else return route.abort();
    return route.fulfill({contentType:'text/javascript',body:source});
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.goto(url);await page.waitForFunction(()=>typeof window.switchRole==='function');
   assert.ok(await page.locator('#moderation').isHidden());
   assert.ok(!(await page.evaluate(()=>window.reads)).includes('workshopGallery/submissions'));
   assert.ok(await page.locator('#moderationLogin').isVisible());
   await page.evaluate(()=>window.switchRole({anonymous:true}));
   assert.ok(await page.locator('#login').isVisible());
   assert.match(await page.locator('#moderationAccess').textContent(),/게스트 접속/);
   assert.ok(await page.locator('#moderationJump').isHidden());
   assert.ok(!(await page.evaluate(()=>window.reads)).includes('workshopGallery/submissions'));
   // Matching address alone is insufficient.
   await page.evaluate(()=>window.switchRole({email:'not404spam@gmail.com',email_verified:false}));
   assert.ok(await page.locator('#moderation').isHidden());
   await page.evaluate(()=>window.switchRole({admin:true}));
   await page.locator('#pendingWorks article').waitFor();
   assert.match(await page.locator('#moderationStatus').textContent(),/1개/);
   assert.match(await page.locator('#moderationJump').textContent(),/1/);
   assert.ok(await page.locator('#moderationLogin').isHidden());
   assert.match(await page.locator('#authStatus').textContent(),/관리자 로그인/);
   await page.locator('#moderationJump').click();assert.match(page.url(),/#moderation$/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await page.getByRole('button',{name:'승인하여 공개'}).click();
   await page.waitForFunction(()=>document.querySelector('#moderationStatus').textContent.includes('공개 승인 완료'));
   const writes=await page.evaluate(()=>window.writes);
   assert.equal(writes.length,1);assert.match(writes[0].p,/review_[a-f0-9]{64}$/);
   assert.deepEqual(Object.keys(writes[0].next).sort(),['approved','author','createdAt','description','title','type','url']);
   assert.equal(writes[0].next.approved,true);assert.equal(await page.locator('#works article').count(),1);
   await page.locator('#refreshModeration').click();await page.waitForFunction(()=>document.querySelector('#moderationStatus').textContent.includes('승인할 작품이 없어요'));
   assert.equal(await page.locator('#pendingWorks article').count(),0);assert.match(await page.locator('#moderationJump').textContent(),/0/);
   await page.locator('[name="title"]').fill('새 작품');await page.locator('[name="type"]').selectOption('Maze');
   await page.locator('textarea[name="description"]').fill('새 맵 설명');await page.locator('[name="url"]').fill('https://example.com/new');await page.locator('[name="author"]').fill('작성자');
   await page.locator('#send').click();await page.locator('#pendingWorks article').waitFor();
   assert.match(await page.locator('#pendingWorks article').textContent(),/새 작품/);assert.match(await page.locator('#moderationJump').textContent(),/1/);
   assert.equal(await page.locator('#works article').count(),1,"new entry remains private pending approval");
   await page.evaluate(()=>window.addPublic('other',{title:'실시간 공개 맵',description:'업데이트',author:'작성자',type:'Maze',url:'https://example.com/live',createdAt:2,approved:true}));
   await page.getByRole('heading',{name:'실시간 공개 맵'}).waitFor();assert.equal(await page.locator('#works article').count(),2);
   await page.evaluate(()=>window.switchRole(null));assert.ok(await page.locator('#moderation').isHidden());
   await page.evaluate(()=>window.addPublic('another',{title:'로그아웃 공개 맵',description:'업데이트',author:'작성자',type:'Maze',url:'https://example.com/guest',createdAt:3,approved:true}));
   await page.getByRole('heading',{name:'로그아웃 공개 맵'}).waitFor();
   await page.evaluate(()=>window.switchRole(null));
   assert.ok(await page.locator('#moderation').isHidden());assert.equal(await page.locator('#pendingWorks article').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS gallery owner/moderation/privacy/publication '+width+'px');await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
