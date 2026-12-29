const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=__dirname+'/..',host='host',guest='guest';
const action=(kind,index,i)=>({kind,index,uid:i%2?guest:host,sequence:i});
function checkerSequence(){
 let seed=20261229;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 const initial=()=>{const b=Array(64).fill(0);for(let r=0;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2) b[r*8+c]=r<3?-1:r>4?1:0;return b;};
 const inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8,legal=(b,turn,forced)=>{const quiet=[],caps=[];for(let f=0;f<64;f++){let p=b[f];if(Math.sign(p)!==turn||(forced>=0&&f!==forced))continue;for(const dr of Math.abs(p)===2?[-1,1]:[-turn])for(const dc of [-1,1]){const r=(f>>3)+dr,c=f%8+dc;if(!inside(r,c))continue;const m=r*8+c;if(!b[m]&&forced<0)quiet.push({from:f,to:m,cap:-1});if(Math.sign(b[m])===-turn&&inside(r+dr,c+dc)&&!b[(r+dr)*8+c+dc])caps.push({from:f,to:(r+dr)*8+c+dc,cap:m})}}return caps.length?caps:quiet};
 for(let trial=0;trial<100;trial++){let b=initial(),turn=1,forced=-1,chain=null,promotion=-1;const actions=[];for(let i=0;i<180;i++){
  const moves=legal(b,turn,forced);if(!moves.length)break;const m=moves[Math.floor(rand()*moves.length)],p=b[m.from];
  actions.push({kind:'checkers',from:m.from,to:m.to,uid:turn===1?host:guest,sequence:i});
  b[m.from]=0;b[m.to]=p;if(m.cap>=0)b[m.cap]=0;
  const promote=Math.abs(p)===1&&((turn===1&&m.to<8)||(turn===-1&&m.to>=56));if(promote){b[m.to]=turn*2;if(promotion<0)promotion=i;}
  if(m.cap>=0&&!promote&&legal(b,turn,m.to).length){if(!chain)chain={i,piece:m.to,turn};forced=m.to;continue}
  forced=-1;turn=-turn;if(!legal(b,turn,-1).length){if(chain&&promotion>=0)return{actions,chain,promotion,winner:-turn};break}
 }}throw Error('could not generate checker fixture');
}
const ttt=[0,3,1,4,2].map((v,i)=>action('ttt',v,i));
const connect4=[0,1,0,1,0,1,0].map((v,i)=>action('connect4',v,i));
const territoryMoves=[[1,5],[-1,19],[1,1],[-1,14],[1,2],[-1,18],[1,7],[-1,9],[1,3],[-1,13],[1,4],[-1,8],[1,12],[-1,17],[1,6],[-1,16],[1,11],[-1,23],[1,10],[-1,21],[1,15],[-1,20],[-1,22]];
const territory=territoryMoves.map(([t,v],i)=>({kind:'territory',index:v,uid:t===1?host:guest,sequence:i}));
async function main(){const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const checker=checkerSequence();for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.route('**/*',async route=>{const url=new URL(route.request().url()),files={'/Formwheel/board/':['board/index.html','text/html'],'/Formwheel/board/board.css':['board/board.css','text/css'],'/Formwheel/board/board.js':['board/board.js','application/javascript']};const item=files[url.pathname];if(item)return route.fulfill({status:200,contentType:item[1],body:fs.readFileSync(root+'/'+item[0],'utf8')});return route.abort()});
  await page.goto('https://semicolonxss.github.io/Formwheel/board/');
  const load=async(game,size,actions)=>page.evaluate(({game,size,actions,host,guest})=>window.FormwheelBoardBridge.load(game,size,actions,host,guest),{game,size,actions,host,guest});
  assert.equal(await load('checkers',8,checker.actions.slice(0,checker.chain.i+1)),true);
  assert.equal(await page.evaluate(()=>window.FormwheelBoardBridge.getTurn()),checker.chain.turn);
  assert.equal(await page.locator('#board button').nth(checker.chain.piece).evaluate(e=>e.classList.contains('selected')),true);
  const wrong=checker.actions.slice(0,checker.chain.i+1);wrong.push({...checker.actions[checker.chain.i+1],uid:checker.chain.turn===1?guest:host});assert.equal(await load('checkers',8,wrong),false);
  assert.equal(await load('checkers',8,checker.actions.slice(0,checker.promotion+1)),true);assert.ok((await page.locator('#board .disk').allTextContents()).includes('★'));
  assert.equal(await load('checkers',8,checker.actions),true);assert.match(await page.locator('#turn').textContent(),/승리/);assert.equal(await page.evaluate(()=>window.FormwheelBoardBridge.getStatus().done),true);
  assert.equal(await load('checkers',8,[{kind:'checkers',from:40,to:32,uid:host}]),false);
  for(const [mode,size,moves,winner] of [['ttt',3,ttt,'X 승리'],['connect4',7,connect4,'빨강 승리'],['territory',5,territory,'주황 승리']]){
   assert.equal(await load(mode,size,moves),true);assert.match(await page.locator('#turn').textContent(),new RegExp(winner));assert.equal(await page.evaluate(()=>window.FormwheelBoardBridge.getStatus().done),true);
   assert.equal(await load(mode,size,[{...moves[0],index:99}]),false);
  }
  assert.equal(await load('ttt',3,[...ttt,{kind:'ttt',index:8,uid:guest}]),false);
  const dots=[0,4,8,12].map((from,i)=>({kind:'dots16',from,to:from+3,uid:i%2?guest:host,sequence:i}));
  assert.equal(await load('dots16',4,dots),true);
  assert.match(await page.locator('#turn').textContent(),/파랑 승리.*주황 패배/);
  assert.equal(await load('dots16',4,[dots[0],{...dots[1],from:0,to:12}]),false);
  assert.equal(await load('dots16',4,[{...dots[0],to:5}]),false);
  assert.equal(await load('dots16',4,[{...dots[0],uid:guest}]),false);
  assert.equal(await load('dots16',4,[...dots,{...dots[0],sequence:4}]),false);
  assert.equal(await load('dots16',5,[]),false);

  // New strategy room: explicit start action does not consume a turn.
  const startAction={kind:'territory',index:0,uid:host,sequence:0};
  const passMoves=[startAction];
  for(let leg=0;leg<2;leg++)for(let i=0;i<20;i++){
   const blue=(i%2===0)===(leg===0);
   passMoves.push({kind:'territory',index:blue?0:24,uid:blue?host:guest,sequence:passMoves.length});
  }
  assert.equal(await page.evaluate(({host,guest})=>window.FormwheelBoardBridge.load('territory',5,[],host,guest,true),{host,guest}),true);
  assert.match(await page.locator('#turn').textContent(),/전략전 시작/);
  assert.equal(await load('territory',5,[startAction]),true);
  assert.equal(await page.evaluate(()=>window.FormwheelBoardBridge.getTurn()),1);
  assert.equal(await load('territory',5,passMoves.slice(0,21)),true);
  assert.equal(await page.evaluate(()=>window.FormwheelBoardBridge.getTurn()),-1);
  assert.match(await page.locator('#turn').textContent(),/2전.*주황/);
  assert.equal(await load('territory',5,passMoves),true);
  assert.match(await page.locator('#turn').textContent(),/무승부/);
  assert.equal(await page.evaluate(()=>window.FormwheelBoardBridge.getStatus().done),true);
  assert.equal(await load('territory',5,[{...startAction,uid:guest}]),false);
  assert.equal(await load('territory',5,[startAction,{kind:'territory',index:12,uid:host}]),false);
  await page.locator('[data-game="territory"]').click();
  await page.locator('#board button').nth(1).click();await page.locator('#board button').nth(23).click();
  await page.locator('#board button').nth(1).click();
  assert.match(await page.locator('#board button').nth(1).textContent(),/⛨/);
  assert.match(await page.locator('#turn').textContent(),/주황 차례/);

  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator('[data-game="checkers"]').click();assert.equal(await page.locator('#board button').count(),64);
  await page.locator('#board button').nth(40).click();await page.locator('#board button').nth(33).click();assert.match(await page.locator('#turn').textContent(),/검정 차례/);
  console.log('PASS native replay, chain, king, win, forced pass, invalid move, local mode',width,'checker moves',checker.actions.length);await page.close();
 }
}finally{await browser.close()}}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={checkerSequence,ttt,connect4,territory};
