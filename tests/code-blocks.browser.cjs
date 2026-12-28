'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{try{const pathname=new URL(req.url,'http://localhost').pathname;if(!pathname.startsWith('/Formwheel/'))throw Error();const f=path.resolve(root,decodeURIComponent(pathname.slice(11)));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/Formwheel/';const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const width of [320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width<700,hasTouch:width<700,acceptDownloads:true});
  await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.addInitScript(()=>{Math.random=()=>.01;});
  await page.goto(base+'code.html?utm_source=chatgpt');
  assert.equal(await page.locator('#problemTitle').innerText(),'자유 코딩');assert.equal(await page.locator('#resumeProblem').isHidden(),true);
  await page.evaluate(()=>{localStorage.setItem('fw-code-workspace-v1',JSON.stringify({language:'c',current:0}));localStorage.setItem('fw-code-snapshot-v1-c--1',JSON.stringify({v:1,code:'saved free C',stdin:'free input'}));localStorage.setItem('fw-code-snapshot-v1-c-0',JSON.stringify({v:1,code:'saved problem C',stdin:'problem input'}));});
  await page.reload();assert.equal(await page.locator('#problemTitle').innerText(),'자유 코딩');assert.equal(await page.locator('#language').inputValue(),'c');assert.equal(await page.locator('#editor').inputValue(),'saved free C');assert.equal(await page.locator('#stdin').inputValue(),'free input');assert.ok(await page.locator('#resumeProblem').isVisible());
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('fw-code-snapshot-v1-c-0')).code),'saved problem C');
  await page.locator('#resumeProblem').click();await page.waitForFunction(()=>document.querySelector('#problemTitle').textContent!=='자유 코딩');assert.equal(await page.locator('#editor').inputValue(),'saved problem C');assert.equal(await page.locator('#stdin').inputValue(),'problem input');
  await page.reload();assert.equal(await page.locator('#problemTitle').innerText(),'자유 코딩');assert.equal(await page.locator('#editor').inputValue(),'saved free C');assert.ok(await page.locator('#resumeProblem').isVisible());
  await page.goto(base+'code.html?utm_source=chatgpt&problem=0&lang=c');await page.waitForFunction(()=>document.querySelector('#problemTitle').textContent!=='자유 코딩');assert.equal(await page.locator('#editor').inputValue(),'saved problem C');await page.locator('#freeMode').click();await page.waitForFunction(()=>document.querySelector('#problemTitle').textContent==='자유 코딩');assert.equal(await page.locator('#editor').inputValue(),'saved free C');
  console.log('PASS '+width+'px: default free coding, saved free/problem drafts, explicit resume and EDU deep link');
  const link=page.getByRole('link',{name:'🧩 블록 코딩'});assert.ok(await link.isVisible());await link.click();
  await page.locator('#categories [data-category=전체]').click();await page.locator('#palette button[data-type=print]').waitFor();assert.ok(page.url().includes('code-blocks.html'));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);assert.equal(await page.locator('#workspace [data-block-id]').count(),0);
  await page.locator('#examples').selectOption('hello');await page.locator('#load-example').click();await page.locator('#run').click();await page.waitForFunction(()=>document.querySelector('#runtime-state').textContent==='실행 완료');assert.equal(await page.locator('#output li').count(),3);
  await page.locator('#new').click();await page.locator('#palette button[data-type=repeat]').click();
  const repeat=page.locator('[data-block-type=repeat]');assert.equal(await repeat.count(),1);
  await repeat.locator('.branch .drop').first().click();
  await page.locator('#palette button[data-type=print]').click();assert.equal(await repeat.locator('[data-block-type=print]').count(),1);
  await repeat.locator('[data-field=value]').first().fill('2');await repeat.locator('[data-field=value]').first().press('Tab');
  const val=repeat.locator('[data-block-type=print] [data-field=value]');await val.fill('반복 테스트');await val.press('Tab');
  await page.locator('#run').click();await page.waitForFunction(()=>document.querySelector('#runtime-state').textContent==='실행 완료');assert.deepEqual(await page.locator('#output li').allTextContents(),['반복 테스트','반복 테스트']);
  // Desktop drag and drop to root; touch users can select the target and tap.
  const bottom=page.locator('#workspace > .stack > .drop').last();
  if(width>=700)await page.locator('#palette button[data-type=say]').dragTo(bottom);else{await bottom.click();await page.locator('#palette button[data-type=say]').click();}
  assert.equal(await page.locator('#workspace > .stack > [data-block-type=say]').count(),1);
  await page.locator('#undo').click();assert.equal(await page.locator('[data-block-type=say]').count(),0);
  await page.reload();assert.equal(await page.locator('[data-block-type=repeat] [data-block-type=print]').count(),1);assert.equal(await page.locator('[data-block-type=print] [data-field=value]').inputValue(),'반복 테스트');
  // Durable export and safe import, preserving current program on bad data.
  const downloadPromise=page.waitForEvent('download');await page.locator('#download').click();const dl=await downloadPromise;assert.match(dl.suggestedFilename(),/\.fwblocks$/);const file=await dl.path();const saved=JSON.parse(fs.readFileSync(file,'utf8'));assert.equal(saved.start[0].body[0].fields.value,'반복 테스트');
  await page.locator('#import-file').setInputFiles({name:'bad.fwblocks',mimeType:'application/json',buffer:Buffer.from('{"version":1,"start":[{"type":"eval"}],"click":[]}')});await page.waitForFunction(()=>document.querySelector('#save-state').textContent.includes('불러오기 실패'));assert.equal(await page.locator('[data-block-type=repeat]').count(),1);
  await page.locator('#new').click();await page.locator('#import-file').setInputFiles({name:'good.fwblocks',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))});await page.locator('[data-block-type=repeat]').waitFor();
  // Real five reaction rounds, actual clock must never return zero at delayed click.
  await page.locator('#examples').selectOption('reflex');await page.locator('#load-example').click();await page.locator('#run').click();
  for(let i=0;i<5;i++){
   await page.locator('#sprite').waitFor({state:'visible',timeout:6000});await page.waitForTimeout(95);await page.locator('#sprite').click();await page.locator('#sprite').waitFor({state:'hidden'});
  }
  await page.waitForFunction(()=>document.querySelector('#runtime-state').textContent==='실행 완료',{timeout:6000});
  const out=await page.locator('#output li').allTextContents();assert.equal(out.length,9);for(const value of [...out.slice(0,5),out[6],out[8]])assert.ok(Number(value)>0,'timer should not be zero: '+JSON.stringify(out));
  assert.ok(Number(out[8])<=Number(out[6]));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);assert.deepEqual(errors,[]);
  console.log('PASS '+width+'px: CODE navigation, nested edits, repeat, add/drag, undo, import/export, reload, 5 actual reaction rounds '+out.slice(0,5).join(', ')+' ms');
  // Category filtering, explicit variables/lists, drag-style reference insertion and rename.
  await page.locator('#new').click();await page.locator('#categories [data-category=변수]').click();
  assert.ok(await page.locator('#data-editor').isVisible());assert.equal(await page.locator('#palette [data-type=move]').count(),0);
  await page.locator('#data-name').fill('점수');await page.locator('#data-initial').fill('7');await page.getByRole('button',{name:'＋ 변수 만들기'}).click();
  await page.locator('#categories [data-category=리스트]').click();await page.locator('#data-name').fill('과일');await page.locator('#data-initial').fill('사과\n바나나');await page.getByRole('button',{name:'＋ 리스트 만들기'}).click();
  assert.equal(await page.locator('#palette [data-type=set]').count(),0);
  await page.locator('#palette [data-type=listAdd]').click();await page.locator('[data-block-type=listAdd] [data-field=value]').fill('배');
  await page.locator('#palette [data-type=listLength]').click();
  assert.equal(await page.locator('[data-block-type=listLength] [data-field=name]').inputValue(),'점수');
  await page.locator('#categories [data-category=출력]').click();await page.locator('#palette [data-type=print]').click();
  await page.locator('[data-block-type=print] [data-field=value]').click();await page.locator('#categories [data-category=변수]').click();
  await page.locator('#data-editor .data-card summary').click();await page.locator('#data-editor .data-chip').click();
  assert.equal(await page.locator('[data-block-type=print] [data-field=value]').inputValue(),'@점수');
  await page.locator('#data-editor .data-card summary').click();await page.locator('#data-editor .data-card input').first().fill('점수2');await page.locator('#data-editor .data-card').getByRole('button',{name:'적용'}).click();
  assert.equal(await page.locator('[data-block-type=print] [data-field=value]').inputValue(),'@점수2');
  assert.equal(await page.locator('[data-block-type=listLength] [data-field=name]').inputValue(),'점수2');
  await page.locator('#categories [data-category=리스트]').click();await page.locator('#data-editor .data-card summary').click();await page.locator('#data-editor .data-card input').first().fill('과일 목록');await page.locator('#data-editor .data-card').getByRole('button',{name:'적용'}).click();
  assert.equal(await page.locator('[data-block-type=listAdd] [data-field=list]').inputValue(),'과일 목록');
  await page.locator('#data-editor .data-card summary').click();await page.locator('#data-editor .data-card').getByRole('button',{name:'삭제'}).click();assert.match(await page.locator('#save-state').innerText(),/사용 중/);
  await page.locator('#run').click();await page.waitForFunction(()=>document.querySelector('#runtime-state').textContent==='실행 완료');assert.deepEqual(await page.locator('#output li').allTextContents(),['3']);assert.deepEqual(await page.locator('#runtime-lists li').allTextContents(),['사과','바나나','배']);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  await page.reload();await page.locator('#categories [data-category=리스트]').click();assert.match(await page.locator('#data-editor .data-card summary').innerText(),/과일 목록/);await page.locator('#categories [data-category=변수]').click();assert.match(await page.locator('#data-editor .data-card summary').innerText(),/점수2/);
  // Real question form and key event.
  await page.locator('#examples').selectOption('ask');await page.locator('#load-example').click();await page.locator('#run').click();await page.locator('#answer').waitFor();await page.locator('#answer').fill('민트');await page.locator('#answer-form button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('#runtime-state').textContent==='실행 완료');assert.deepEqual(await page.locator('#output li').allTextContents(),['민트']);
  await page.locator('#examples').selectOption('keyboard');await page.locator('#load-example').click();await page.locator('[data-stack=key]').click();assert.equal(await page.locator('#event-key').inputValue(),'Space');await page.locator('#run').click();await page.locator('#stage').click({position:{x:25,y:25}});await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelector('#position').textContent.includes('X 20'));await page.locator('#stop').click();
  assert.deepEqual(errors,[]);console.log('PASS '+width+'px: categories, variables/lists create/rename/reference/monitor, reload, interactive input and keyboard events');
  // Reverse conversion uses the existing block engine, and unsupported JS is rejected atomically.
  await page.locator('.code-panel summary').click();
  await page.locator('#js-source').fill('let score=0; const fruit=["apple","pear"]; score += 2; fruit.push(score); console.log(score);');
  await page.locator('#js-to-blocks').click();assert.match(await page.locator('#js-import-state').innerText(),/변환했습니다/);
  await page.locator('[data-stack=start]').click();assert.equal(await page.locator('[data-block-type=change]').count(),1);
  await page.locator('#run').click();await page.waitForFunction(()=>document.querySelector('#runtime-state').textContent==='실행 완료');
  assert.deepEqual(await page.locator('#output li').allTextContents(),['2']);
  assert.deepEqual(await page.locator('#runtime-lists li').allTextContents(),['apple','pear','2']);
  assert.equal(await page.locator('#variables dd').getAttribute('title'),'숫자');
  await page.locator('#inspect-search').fill('fruit');assert.match(await page.locator('#variables').innerText(),/조건에 맞는 변수 없음/);assert.equal(await page.locator('#runtime-lists li').count(),3);
  await page.locator('#inspect-search').fill('score');assert.equal(await page.locator('#variables dd').innerText(),'2');assert.equal(await page.locator('#runtime-lists li').count(),0);
  await page.locator('#inspect-search').fill('');
  let persisted=await page.evaluate(()=>localStorage.getItem('fw-code-blocks-v1'));
  await page.locator('#js-source').fill('fetch("https://example.invalid");');await page.locator('#js-to-blocks').click();assert.match(await page.locator('#js-import-state').innerText(),/변환하지 않았어요/);assert.equal(await page.evaluate(()=>localStorage.getItem('fw-code-blocks-v1')),persisted);
  await page.locator('#edit-js').click();assert.match(await page.locator('#js-source').inputValue(),/const initialVars/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  console.log('PASS '+width+'px: JavaScript reverse conversion, invalid source rejection, typed searchable live data');
  await page.locator('.code-panel summary').click();
  // Storage conflict: a second tab writes a newer project; original must not overwrite.
  const page2=await context.newPage();page2.on('dialog',d=>d.accept());await page2.goto(base+'code-blocks.html?utm_source=chatgpt');await page2.locator('#new').click();await page2.locator('#categories [data-category=전체]').click();await page2.locator('#palette button[data-type=print]').click();
  const newer=await page2.evaluate(()=>localStorage.getItem('fw-code-blocks-v1'));await page.locator('#categories [data-category=전체]').click();await page.locator('#palette button[data-type=print]').click();assert.equal(await page2.evaluate(()=>localStorage.getItem('fw-code-blocks-v1')),newer);assert.match(await page.locator('#save-state').innerText(),/다른 탭/);
  await context.close();
 }
 const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const pg=await ctx.newPage();await pg.addInitScript(()=>{Storage.prototype.getItem=()=>{throw Error('blocked')};Storage.prototype.setItem=()=>{throw Error('blocked')}});await pg.goto(base+'code-blocks.html?utm_source=chatgpt');await pg.locator('#categories [data-category=전체]').click();await pg.locator('#palette button[data-type=print]').click();assert.match(await pg.locator('#save-state').innerText(),/저장 실패/);await pg.locator('#run').click();await pg.waitForFunction(()=>document.querySelector('#runtime-state').textContent==='실행 완료');assert.equal(await pg.locator('#output li').count(),1);await ctx.close();console.log('PASS blocked storage and blocked external network keep block coding usable');
 }finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
