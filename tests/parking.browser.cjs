'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const files=new Set(['parking.html','assets/parking.mjs','assets/parking-drift-maps.mjs','assets/parking-free.mjs','assets/parking-solver-worker.mjs','shared/parking-core.mjs','shared/parking-shift.mjs','shared/form-playback.js','shared/parking-solver.mjs','shared/form-checkpoint.mjs','parking-editor.html','assets/parking-editor.mjs','shared/parking-editor-core.mjs','shared/parking-player-proof.mjs','assets/stage-challenge.mjs','shared/form-genesis.js','assets/form-result-card.mjs','workshop/gallery.html','workshop/gallery.js']);
const server=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.replace(/^\/Formwheel\//,'');
 if(file==='shared/form-rank-tracker.mjs'||file==='shared/form-world.js'){res.setHeader('Content-Type','text/javascript');res.end('');return;}
 if(!files.has(file)){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8');
 res.end(fs.readFileSync(path.join(root,file)));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const {VEHICLES,STAGES,TIMING_START}=await import('../shared/parking-core.mjs');
 const browser=await chromium.launch({headless:true,...(process.env.FORMWHEEL_CHROMIUM?{executablePath:process.env.FORMWHEEL_CHROMIUM,args:["--no-sandbox"]}:{})});
 try{
  const url='http://127.0.0.1:'+server.address().port+'/Formwheel/parking.html';
  for(const width of [320,390,1280]){
   const mobile=width<500,context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile});
   await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
   await context.addInitScript(()=>localStorage.setItem('fw:parking:records:v1','{broken'));
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto(url);await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.length>0);
   assert.match(await page.locator('#storageInfo').textContent(),/읽을 수 없/);
   assert.equal(await page.evaluate(()=>localStorage.getItem('fw:parking:records:v1')),'{broken');
   assert.equal(await page.locator('#stage option').count(),STAGES.length);
   assert.equal(await page.locator('#vehicle option').count(),VEHICLES.length+1);
   if(mobile){
    await page.locator('#mobileMenu').tap();
    assert.equal(await page.locator('#gamePanel').isVisible(),false);
    const menu=await page.evaluate(()=>{
     const viewport=document.documentElement.clientWidth;
     return {viewport,content:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('main *')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().right>viewport+1).map(e=>({id:e.id,tag:e.tagName,right:e.getBoundingClientRect().right})).slice(0,12)};
    });
    assert.ok(menu.content<=menu.viewport+1,'menu overflow at '+width+': '+JSON.stringify(menu));
    assert.deepEqual(menu.overflow,[],'menu controls overflow at '+width);
   }
   await page.locator('#stage').selectOption(String(TIMING_START-1));
   assert.match(await page.locator('#stageTitle').textContent(),/후진 미로/);
   await page.locator('#vehicle').selectOption(String(VEHICLES.length-1));
   if(mobile){
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'selected menu overflow at '+width);
    await page.locator('#mobileOpen').tap();assert.equal(await page.locator('#gamePanel').isVisible(),true);
   }
   const layout=await page.evaluate(()=>{
    const controls=[...document.querySelectorAll('.controls button')].filter(b=>b.getClientRects().length>0).map(b=>{const r=b.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}});
    return {viewport:document.documentElement.clientWidth,content:document.documentElement.scrollWidth,controls};
   });
   assert.ok(layout.content<=layout.viewport+1,'horizontal overflow at '+width+': '+JSON.stringify(layout));
   for(const [i,a] of layout.controls.entries()){
    assert.ok(a.left>=-1&&a.right<=layout.viewport+1,'clipped button at '+width);
    for(const b of layout.controls.slice(i+1))assert.ok(a.right<=b.left+.5||b.right<=a.left+.5||a.bottom<=b.top+.5||b.bottom<=a.top+.5,'overlapping controls at '+width);
   }
   if(mobile){await page.locator('#gearToggle').tap();assert.equal(await page.locator('#gearValue').textContent(),'R');await page.locator('#gearToggle').tap();}
   else{
    await page.locator('h1').click();await page.keyboard.press('r');assert.equal(await page.locator('#gearValue').textContent(),'R');
    await page.keyboard.press('d');
    await page.keyboard.press('Tab');assert.notEqual(await page.evaluate(()=>document.activeElement.tagName),'BODY');
   }
   assert.equal(await page.locator('#gearValue').textContent(),'D');
   if(mobile)await page.locator('#mobileMenu').tap();
   await page.locator('#mode').selectOption('shift');
   assert.equal(await page.locator('#shiftStage option').count(),38);
   assert.equal(await page.locator('#stageSetting').isVisible(),false);
   assert.equal(await page.locator('#shiftSetting').isVisible(),true);
   const shiftSettings=await page.evaluate(()=>[...document.querySelectorAll('.settings :is(select,button)')].filter(b=>b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect();return {id:b.id,left:r.left,right:r.right,top:r.top,bottom:r.bottom}}));
   for(const [i,a] of shiftSettings.entries())for(const b of shiftSettings.slice(i+1))assert.ok(a.right<=b.left+.5||b.right<=a.left+.5||a.bottom<=b.top+.5||b.bottom<=a.top+.5,'overlapping SHIFT settings at '+width+': '+a.id+' '+b.id);
   assert.equal(await page.locator('.settings button[aria-label="체크포인트"]').isVisible(),false);

   assert.match(await page.locator('#mode option[value=shift]').textContent(),/38/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await page.locator('#shiftStage').selectOption('29');
   assert.match(await page.locator('#stageTitle').textContent(),/30\/38/);
   assert.match(await page.locator('#stageSub').textContent(),/0\/5 주차/);
   await page.locator('#shiftStage').selectOption('2');
   if(mobile)await page.locator('#mobileOpen').tap();
   assert.match(await page.locator('#stageSub').textContent(),/배송 트럭/);
   if(mobile)await page.locator('#shiftSwitch').tap();else await page.keyboard.press('v');
   assert.match(await page.locator('#stageSub').textContent(),/SUV/);
   assert.ok(await page.locator('#shiftSwitch').isVisible());
   assert.equal(await page.locator('#vehicle').inputValue(),'2');
   assert.equal(await page.locator('.stagebar button[aria-label="체크포인트"]').isVisible(),false);
   const shiftButtons=await page.evaluate(()=>[...document.querySelectorAll('#gamePanel :is(.stagebar,.controls) button')].filter(b=>b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}}));
   for(const [i,a] of shiftButtons.entries()){assert.ok(a.left>=-1&&a.right<=width+1);for(const b of shiftButtons.slice(i+1))assert.ok(a.right<=b.left+.5||b.right<=a.left+.5||a.bottom<=b.top+.5||b.bottom<=a.top+.5,'overlapping SHIFT controls at '+width);}

   assert.equal(await page.locator('#aiDemo').isVisible(),false);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   if(mobile)await page.locator('#mobileMenu').tap();
   await page.locator('#mode').selectOption('stage');
   if(mobile)await page.locator('#mobileOpen').tap();
   assert.equal(await page.locator('#shiftSwitch').isVisible(),false);
   assert.equal(await page.locator('#aiDemo').isVisible(),true);
   await page.goto(url+'?mode=shift&stage=31');await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.includes('31/38'));
   assert.match(await page.locator('#status').textContent(),/픽시로 A 스위치 밟기/);
   const gatePixel=await page.locator('#map').evaluate(canvas=>Array.from(canvas.getContext('2d').getImageData(575,320,1,1).data));
   assert.ok(gatePixel[0]>gatePixel[1],'closed gate drawn in amber/red');
   if(mobile)await page.locator('#shiftSwitch').tap();else await page.keyboard.press('v');
   assert.match(await page.locator('#stageSub').textContent(),/SUV/);
   if(mobile)await page.locator('#mobileMenu').tap();
   await page.locator('#shiftStage').selectOption('32');
   if(mobile)await page.locator('#mobileOpen').tap();
   assert.match(await page.locator('#status').textContent(),/픽시로 A 스위치 밟기 · 자전거로 B 스위치 밟기/);
   assert.match(await page.locator('#stageTitle').textContent(),/33\/38/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await page.goto(url+'?mode=shift&stage=34');await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.includes('34/38'));
   assert.match(await page.locator('#status').textContent(),/일방통행 3곳.*화살표 방향만 통과/);
   const arrowGate=await page.locator('#map').evaluate(canvas=>Array.from(canvas.getContext('2d').getImageData(450,220,1,1).data));
   assert.ok(arrowGate[2]>arrowGate[0],'one-way gate is blue');
   if(mobile)await page.locator('#shiftSwitch').tap();else await page.keyboard.press('v');
   assert.match(await page.locator('#stageSub').textContent(),/픽시/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await page.goto(url+'?mode=stage&stage=37');await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.includes('이동 셔터'));
   assert.ok(await page.locator('#aiDemo').isVisible());
   assert.equal(await page.locator('#shiftSwitch').isVisible(),false);
   assert.match(await page.locator('#status').textContent(),/문 1 (닫힘|열리는 중|열림)/);
   await page.waitForFunction(()=>document.getElementById('status').textContent.includes('문 1 열림'),{},{timeout:9000});
   if(width===1280){
    await page.locator('#aiDemo').click();
    await page.waitForFunction(()=>document.getElementById('status').textContent.includes('AI 성공'),{},{timeout:20000});
    assert.equal(await page.evaluate(()=>localStorage.getItem('fw:parking:records:v1')),'{broken');
    await page.locator('#aiDemo').click();
   }
   await page.goto(url+'?mode=stage&stage=40');await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.includes('2초 동시 개방'));
   assert.match(await page.locator('#status').textContent(),/동시에 열릴 때 통과 · 2초|동시 개방/);
   if(width===1280){
    await page.locator('#aiDemo').click();
    await page.waitForFunction(()=>document.getElementById('status').textContent.includes('AI 성공'),{},{timeout:25000});
    assert.equal(await page.evaluate(()=>localStorage.getItem('fw:parking:records:v1')),'{broken');
   }
   await page.goto(url+'?mode=stage&stage=48');await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.includes('FINAL 스네이크 4코너'));
   assert.match(await page.locator('#stageSub').textContent(),/48 \/ 55/);
   await page.goto(url+'?mode=stage&stage=50');await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.includes('2초 맞물림'));
   assert.match(await page.locator('#status').textContent(),/TRAFFIC FLOW.*(양보|통과)/);
   await page.goto(url+'?mode=stage&stage=52');await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.includes('FINAL 교통 러시'));
   assert.match(await page.locator('#stageSub').textContent(),/52 \/ 55/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await page.goto(url+'?mode=stage&stage=53');await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.includes('회전 벽'));
   assert.match(await page.locator('#status').textContent(),/문 1|셔터/);
   await page.goto(url+'?mode=stage&stage=54');await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.includes('엘리베이터'));
   assert.match(await page.locator('#status').textContent(),/엘리베이터 1층/);
   await page.goto(url+'?mode=stage&stage=55');await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.includes('좁은 교차로'));
   assert.match(await page.locator('#status').textContent(),/TRAFFIC FLOW/);
   assert.deepEqual(await page.evaluate(()=>{const o=JSON.parse(localStorage.getItem('fw:hub:resume:parking:v1'));return [o.mode,o.stage]}),['stage',55]);
   await page.goto(url+'?mode=shift&stage=38');await page.waitForFunction(()=>document.getElementById('stageTitle').textContent.includes('전용 출입증'));
   assert.match(await page.locator('#status').textContent(),/전용 출입증 픽시/);
   if(mobile)await page.locator('#mobileMenu').tap();
   await page.locator('#parkingEditorLink').click();
   await page.waitForFunction(()=>document.getElementById('mapInfo').textContent.includes('벽 4'));
   const editorLayout=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth,overflow:[...document.querySelectorAll('main *')].map(e=>({id:e.id,tag:e.tagName,right:e.getBoundingClientRect().right})).filter(r=>r.right>document.documentElement.clientWidth+1).slice(0,12)}));assert.ok(editorLayout.scroll<=editorLayout.viewport+1,'editor overflow '+width+' '+JSON.stringify(editorLayout));
   await page.locator('#export').click();
   const exported=await page.locator('#json').inputValue();assert.equal(JSON.parse(exported).walls.length,4);
   // Limit the actual worker to one new node per slice to exercise the pause-and-resume path deterministically.
   const workerRoute=/\/assets\/parking-solver-worker\.mjs(?:\?.*)?$/;
   const workerSource=fs.readFileSync(path.join(root,'assets/parking-solver-worker.mjs'),'utf8').replace('maxNodes:24000','maxNodes:1');
   await context.route(workerRoute,route=>route.fulfill({contentType:'text/javascript',body:workerSource}));
   await page.locator('#validate').click();
   await page.waitForFunction(()=>document.getElementById('status').textContent.includes('1차 · 누적 1개 상태.')&&!document.getElementById('validate').disabled);
   assert.match(await page.locator('#validate').textContent(),/이어/);
   await page.locator('#validate').click();
   await page.waitForFunction(()=>document.getElementById('status').textContent.includes('2차 · 누적 2개 상태.')&&!document.getElementById('validate').disabled);
   assert.match(await page.locator('#validate').textContent(),/이어/);
   await context.unroute(workerRoute);
   await page.locator('#json').fill(exported);await page.locator('#import').click(); // cancel old frontier when a map is replaced
   assert.equal(await page.locator('#validate').textContent(),'AI 클리어 검증');
   await page.locator('#validate').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('실제 주행 검증 통과'),{},{timeout:20000});
   await page.locator('#demo').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('주차 성공'),{},{timeout:20000});
   assert.equal(await page.evaluate(()=>localStorage.getItem('fw:parking:records:v1')),'{broken');
   await page.locator('#edit').click();await page.locator('#json').fill('{"version":1,"evil":true}');await page.locator('#import').click();
   assert.match(await page.locator('#status').textContent(),/지원하지 않는/);
   await page.locator('#json').fill(exported);await page.locator('#import').click();
   assert.match(await page.locator('#status').textContent(),/가져오기 완료/);
   assert.ok(await page.locator('#demo').isDisabled());
   await page.locator('#name').fill('친구의 테스트 맵');await page.locator('#name').press('Tab');
   await page.locator('#shareMap').click();
   const share=await page.locator('#shareUrl').inputValue();assert.match(share,/^https:\/\/semicolonxss\.github\.io\/Formwheel\/parking-editor\.html#map=v1\./);
   const sharedHash=new URL(share).hash;
   const editorUrl=new URL('./parking-editor.html',url).href;
   await page.goto(editorUrl+sharedHash);
   await page.locator('#playControls').waitFor({state:'visible'});
   assert.match(await page.locator('#status').textContent(),/직접 주행/);
   assert.equal(await page.locator('#name').inputValue(),'친구의 테스트 맵');
   await page.reload();await page.locator('#playControls').waitFor({state:'visible'});
   assert.equal(await page.locator('#name').inputValue(),'친구의 테스트 맵');
   assert.equal(await page.evaluate(()=>localStorage.getItem('fw:parking:records:v1')),'{broken');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await page.locator('#edit').click();
   await page.locator('#validate').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('실제 주행 검증 통과'),{},{timeout:20000});
   await page.locator('#demo').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('주차 성공'),{},{timeout:20000});
   assert.equal(await page.evaluate(()=>localStorage.getItem('fw:parking:records:v1')),'{broken');
   await page.locator('#edit').click();
   // Existing Workshop review workflow: intercept Firebase modules, never write live data.
   const mapWork={title:'친구의 테스트 맵',description:'커스텀 맵',author:'테스트',type:'Parking',url:share,approved:true,createdAt:1};
   const fixtures={approved:mapWork,invalid:{...mapWork,title:'invalid',url:'https://example.invalid/map'},other:{...mapWork,title:'다른 종류',type:'Maze',url:'https://example.invalid/maze'},unapproved:{...mapWork,title:'미승인',approved:false}};
   await context.route('https://www.gstatic.com/firebasejs/10.12.5/firebase-*.js',route=>{
    let source;const target=new URL(route.request().url()).pathname;
    if(target.endsWith('firebase-app.js'))source='export const initializeApp=()=>({}),getApps=()=>[];';
    else if(target.endsWith('firebase-auth.js'))source='const auth={currentUser:{uid:"test-user"}};export const getAuth=()=>auth,onAuthStateChanged=(a,cb)=>cb(auth.currentUser),GoogleAuthProvider=class{},signInWithPopup=async()=>{},signInWithRedirect=async()=>{},signOut=async()=>{};';
    else source='export const getDatabase=()=>({}),ref=(d,p)=>p,push=p=>p+"/mock-id",set=async(p,data)=>{window.__mockSubmission={p,data}},query=(...a)=>a,orderByChild=x=>x,limitToLast=x=>x,runTransaction=async()=>({committed:false}),get=async()=>({val:()=>('+JSON.stringify(fixtures)+')});export const onValue=(p,cb)=>{let active=true;get(p).then(s=>{if(active)cb(s)});return ()=>{active=false}};';
    return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:source});
   });
   await page.locator('#publishMap').click();
   await page.waitForURL(/\/workshop\/gallery\.html\?category=Parking#parking=v1\./);
   await page.getByText('맵 연결 완료', {exact:false}).waitFor(); // async Firebase module and form initialization
   assert.equal(await page.locator('#submission input[name=title]').inputValue(),'친구의 테스트 맵');
   assert.equal(await page.locator('#category').inputValue(),'Parking');
   await page.locator('#works .work').waitFor();
   assert.equal(await page.locator('#works .work').count(),1);
   assert.equal(await page.locator('#works .work a').getAttribute('href'),share);
   await page.locator('#submission input[name=author]').fill('테스트');
   await page.locator('#send').click();await page.getByText('검토 요청 완료!',{exact:false}).waitFor();
   assert.equal(await page.evaluate(()=>window.__mockSubmission.p),'workshopGallery/submissions/test-user/mock-id');
   assert.equal(await page.evaluate(()=>window.__mockSubmission.data.url),share);
   assert.equal(await page.evaluate(()=>window.__mockSubmission.data.type),'Parking');
   await page.goto(editorUrl+'#map=v1.invalid');
   await page.getByText('공유 맵을 열 수 없어요.',{exact:false}).waitFor();
   assert.equal(await page.locator('#playControls').isVisible(),false);
   assert.deepEqual(errors,[]);
   console.log('PASS Parking real Chromium: '+width+'px, '+STAGES.length+' stages, '+VEHICLES.length+' vehicles, controls, damaged record warning');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
