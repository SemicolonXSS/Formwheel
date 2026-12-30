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
  if(width===1280){await dot(4).scrollIntoViewIfNeeded();const a=await dot(4).boundingBox(),b=await dot(7).boundingBox();await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:8});await page.mouse.up();}
  else{await hit(4);await hit(7);}
  assert.equal(await page.locator('[data-dot16]:disabled').count(),5);assert.equal(await page.locator('.dot16-link.right').count(),3);
  await page.locator('#undo').click();assert.equal(await page.locator('[data-dot16]:disabled').count(),1);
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
  await page.locator('#bot-toggle').click();await page.locator('[data-game="chess"]').click();assert.equal(await page.locator('#board button').count(),64);
  console.log('PASS 16점 게임',width);await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
