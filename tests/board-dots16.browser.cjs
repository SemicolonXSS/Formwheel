const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=__dirname+'/..';
(async()=>{const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:width!==1280});
  await page.route('**/*',async route=>{const url=new URL(route.request().url()),files={'/Formwheel/board/':['board/index.html','text/html'],'/Formwheel/board/board.css':['board/board.css','text/css'],'/Formwheel/board/board.js':['board/board.js','application/javascript']};const item=files[url.pathname];if(item)return route.fulfill({status:200,contentType:item[1],body:fs.readFileSync(root+'/'+item[0],'utf8')});return route.abort()});
  await page.goto('https://semicolonxss.github.io/Formwheel/board/');
  await page.locator('[data-game="dots16"]').click();await page.locator("#dots16-mode").selectOption("classic");const dot=i=>page.locator('[data-dot16="'+i+'"]');
  const hit=async i=>width===1280?dot(i).click():dot(i).tap();
  assert.equal(await page.locator('[data-dot16]').count(),16);
  await hit(1);await page.locator('#dots16-cross').click();assert.equal(await dot(1).isDisabled(),true);
  await hit(0);await hit(3);assert.match(await page.locator('#tip').textContent(),/아직 사용하지 않은 점/);assert.equal(await page.locator('[data-dot16]:disabled').count(),1);
  await page.locator('#dots16-cancel').click();await hit(4);await hit(9);assert.equal(await page.locator('[data-dot16]:disabled').count(),1);
  await page.locator('#dots16-cancel').click();
  const cdp=width!==1280?await page.context().newCDPSession(page):null;
  const center=async i=>{const a=await dot(i).boundingBox();return{x:a.x+a.width/2,y:a.y+a.height/2};};
  const begin=async p=>{if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});else{await page.mouse.move(p.x,p.y);await page.mouse.down();}};
  const move=async p=>{if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,id:1}]});else await page.mouse.move(p.x,p.y,{steps:5});};
  const end=async()=>{if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.mouse.up();};
  await page.locator('#board').evaluate(el=>el.scrollIntoView({block:'center'}));
  // Dragging across an occupied interior point must neither preview nor consume anything.
  await begin(await center(0));await move(await center(3));
  assert.equal(await page.locator('.dot16-preview-link').count(),0);
  assert.equal(await page.locator('.dot16-invalid').count(),1);
  await end();assert.equal(await page.locator('[data-dot16]:disabled').count(),1);
  // Diagonal release is invalid and leaves the current turn unchanged.
  await begin(await center(4));await move(await center(9));
  assert.equal(await page.locator('.dot16-invalid').count(),1);
  await end();assert.equal(await page.locator('[data-dot16]:disabled').count(),1);
  // A horizontal drag previews all three segments, then commits once.
  await begin(await center(4));await move(await center(7));
  assert.equal(await page.locator('.dot16-preview-link.right').count(),3);
  assert.equal(await page.locator('[data-dot16]:disabled').count(),1);
  await end();assert.equal(await page.locator('.dot16-preview-link').count(),0);
  assert.equal(await page.locator('[data-dot16]:disabled').count(),5);assert.equal(await page.locator('.dot16-link.right').count(),3);
  await page.locator('#undo').click();assert.equal(await page.locator('[data-dot16]:disabled').count(),1);
  // Reverse vertical drag uses engine's normalized endpoints.
  await begin(await center(15));await move(await center(3));
  assert.equal(await page.locator('.dot16-preview-link.down').count(),3);
  await end();assert.equal(await page.locator('.dot16-link.down').count(),3);
  await page.locator('#undo').click();assert.equal(await page.locator('[data-dot16]:disabled').count(),1);
  // Return to start after motion: cancel instead of an accidental X or tap.
  await begin(await center(4));await move(await center(7));await move(await center(4));await end();
  assert.equal(await page.locator('[data-dot16]:disabled').count(),1);
  assert.equal(await page.locator('.dot16-cell.selected').count(),0);
  // Keyboard selection remains available and indicates legal endpoints.
  await dot(4).focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator('.dot16-available').count(),6);
  await dot(7).focus();await page.keyboard.press('Space');
  assert.equal(await page.locator('.dot16-link.right').count(),3);
  await page.locator('#undo').click();
  await page.locator('#new-game').click();for(let i=0;i<16;i+=4){await hit(i);await hit(i+3);}
  assert.match(await page.locator('#turn').textContent(),/파랑 승리.*주황 패배/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator('#bot-difficulty').selectOption('hard');await page.locator('#bot-toggle').click();
  await hit(0);await hit(3);await page.waitForFunction(()=>document.querySelector('#turn').textContent.includes('파랑 차례'),{},{timeout:5000});
  assert.ok(await page.locator('[data-dot16]:disabled').count()>4);
  await page.locator('#bot-toggle').click();
  await page.locator('#dots16-mode').selectOption('fair');
  assert.match(await page.locator('#turn').textContent(),/파랑.*비밀 장애물/);
  await hit(0);await page.locator("#dots16-sign-0").click();assert.equal(await page.locator(".dot16-mark.blocked").count(),0);assert.match(await page.locator('#turn').textContent(),/주황.*비밀 장애물/);
  await hit(0);await page.locator("#dots16-sign-0").click();assert.equal(await page.locator('.dot16-mark.blocked').count(),1);
  assert.match(await page.locator('#turn').textContent(),/파랑 차례/);
  for(let i=1;i<16;i++){await hit(i);await hit(i);}
  assert.match(await page.locator('#turn').textContent(),/주황 승리.*파랑 패배/);
  await page.locator('#undo').click();assert.match(await page.locator('#turn').textContent(),/파랑 차례/);
  await page.locator('#bot-toggle').click();await hit(0);await page.locator('#dots16-sign-0').click();
  await page.waitForFunction(()=>document.querySelectorAll('.dot16-mark.blocked').length>=1,{},{timeout:10000});
  await page.locator('#bot-toggle').click();
  // Isolated online adapter: the real UI emits one native action, does not
  // optimistically mutate state, and cancels a drag on a newer room snapshot.
  await page.evaluate(()=>{
   window.testActions=[];window.testCanMove=true;
   window.FormwheelBoardOnline={isOnline:()=>true,canMove:()=>window.testCanMove,submit:a=>window.testActions.push(a)};
   window.FormwheelBoardBridge.load('dots16',4,[],'host','guest',true);
  });
  await page.locator('#board').evaluate(el=>el.scrollIntoView({block:'center'}));
  await begin(await center(4));await move(await center(7));await end();
  assert.deepEqual(await page.evaluate(()=>window.testActions),[{kind:'dots16',from:4,to:7}]);
  assert.equal(await page.locator('.dot16-link.right').count(),0);
  await begin(await center(8));await move(await center(11));
  await page.evaluate(()=>window.FormwheelBoardBridge.load('dots16',4,[{kind:'dots16',from:4,to:7,uid:'host',sequence:0}],'host','guest',true));
  await end();assert.equal(await page.evaluate(()=>window.testActions.length),1);
  assert.equal(await page.locator('.dot16-link.right').count(),3);
  await page.evaluate(()=>delete window.FormwheelBoardOnline);
  await page.locator('[data-game="chess"]').click();assert.equal(await page.locator('#board button').count(),64);
  console.log('PASS 16점 게임',width);await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
