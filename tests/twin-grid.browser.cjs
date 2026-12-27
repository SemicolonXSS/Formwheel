const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/sudoku.html'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fs.readFileSync(path.join(__dirname,'../sudoku.html')));return}
 if(pathname.startsWith('/shared/')){res.setHeader('Content-Type','text/javascript');res.end('');return}
 res.writeHead(404);res.end();
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.FORMWHEEL_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const width of [320,390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:900}});
  await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.missions=[];window.FormWorldMission={record:(x)=>window.missions.push(x)};});
  await page.goto(base+'/sudoku.html?utm_source=chatgpt');
  await page.locator('#board .cell').first().waitFor();
  // Note-only gameplay is real progress: the new-puzzle button must ask
  // before discarding it, and cancelling must preserve the exact saved notes.
  const protectNotes=async(key,board,notesButton,numbers,newButton,cellIndex)=>{
   const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
   const initial=await read(),i=cellIndex(initial);
   assert.equal(initial.puzzle[i],0);
   const cell=page.locator(board+' .cell').nth(i);
   await cell.click();await page.locator(notesButton).click();
   await page.locator(numbers+' button').nth(initial.solution[i]-1).click();
   const before=await read();assert.deepEqual(before.values,before.puzzle);
   assert.deepEqual(before.notes[i],[initial.solution[i]]);
   await page.reload();await page.locator(board+' .cell').first().waitFor();
   let prompts=0;page.once('dialog',async d=>{prompts++;assert.equal(d.type(),'confirm');await d.dismiss()});
   await page.locator(newButton).click();
   assert.equal(prompts,1,'note-only progress must require confirmation');
   const after=await read();assert.deepEqual(after.puzzle,before.puzzle);assert.deepEqual(after.notes,before.notes);assert.deepEqual(after.history,before.history);
   assert.equal(await cell.locator('.notes').textContent(),String(initial.solution[i]));
   // Confirming the same action intentionally clears progress.
   let accepted=0;page.once('dialog',async d=>{accepted++;await d.accept()});
   await page.locator(newButton).click();assert.equal(accepted,1);
   const replaced=await read();assert.ok(replaced.notes.every(n=>n.length===0));assert.equal(replaced.history.length,0);
  };
  await protectNotes('formwheel-sudoku-v1','#board','#notes','#numbers','#new',s=>s.puzzle.indexOf(0));
  const classic=await page.evaluate(()=>JSON.parse(localStorage.getItem('formwheel-sudoku-v1')).puzzle);
  await page.locator('#twin-link').click();
  await page.locator('#twin-board-0 .cell').first().waitFor();
  assert.ok(page.url().includes('utm_source=chatgpt'));assert.ok(await page.locator('#classic-mode').isHidden());
  await protectNotes('formwheel-sudoku-twin-v1','#twin-board-0','#twin-notes','#twin-numbers','#twin-new',s=>[30,31,32,39,40,41,48,49,50].find(i=>!s.puzzle[i]));
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('formwheel-sudoku-twin-v1')));
  const index=[30,31,32,39,40,41,48,49,50].find(i=>!state.puzzle[i]);assert.notEqual(index,undefined);
  const cell=(b,i)=>page.locator('#twin-board-'+b+' [data-twin-cell="'+i+'"]');
  await cell(0,index).click(); await page.locator('#twin-numbers button').nth(state.solution[index]-1).click();
  if(width<761)await page.locator('#twin-tab-1').click();
  assert.equal(await cell(1,index).textContent(),String(state.solution[index]));
  await page.reload(); if(width<761)assert.ok(await page.locator('#twin-panel-1').isVisible());
  assert.equal(await cell(1,index).textContent(),String(state.solution[index]));
  await page.locator('#twin-undo').click();assert.equal(await cell(1,index).textContent(),'');
  await cell(1,index).click();await page.keyboard.press(String(state.solution[index]));assert.equal(await cell(1,index).textContent(),String(state.solution[index]));
  assert.equal(await cell(0,index).textContent(),String(state.solution[index]));
  const dimensions=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);assert.ok(dimensions[0]<=dimensions[1]);
  // Complete through the actual UI, including both boards, and verify no ordinary award.
  for(let b=0;b<2;b++){
   if(width<761)await page.locator('#twin-tab-'+b).click();
   const map=await page.evaluate(b=>FormTwinGrid.maps[b],b);
   for(let i=0;i<81;i++){
    const j=map[i];if(!state.puzzle[j]&&(!await cell(b,i).textContent())){await cell(b,i).click();await page.keyboard.press(String(state.solution[j]))}
   }
  }
  assert.match(await page.locator('#twin-status').textContent(),/완료/);
  assert.deepEqual(await page.evaluate(()=>window.missions),[]);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('formwheel-sudoku-v1')).puzzle),classic);
  await page.locator('#classic-link').click();await page.locator('#board .cell').first().waitFor();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('formwheel-sudoku-v1')).puzzle),classic);
  assert.deepEqual(errors,[]);await ctx.close();console.log(width+'px passed');
 }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});
