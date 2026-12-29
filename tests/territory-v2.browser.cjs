const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=__dirname+'/..',host='host',guest='guest';
const sequence=arr=>arr.map(([t,index],sequence)=>({kind:'territory',index,uid:t===1?host:guest,sequence,ruleVersion:2}));
const tieBlue=sequence([[1,5],[-1,23],[1,6],[-1,22],[1,11],[-1,17],[1,16],[-1,21],[1,1],[-1,18],[1,15],[-1,19],[1,2],[-1,20],[1,10],[-1,14],[1,7],[-1,13],[1,12],[-1,9],[1,3],[-1,8],[1,4]]);
const tieOrange=sequence([[1,5],[-1,23],[1,6],[-1,22],[1,1],[-1,18],[1,2],[-1,17],[1,3],[-1,21],[1,7],[-1,12],[1,11],[-1,16],[1,4],[-1,19],[1,8],[-1,13],[1,9],[-1,14],[1,10],[-1,20],[1,15]]);
const longFlank=sequence([[1,1],[-1,23],[1,2],[-1,22],[1,6],[-1,18],[1,5],[-1,13],[1,3],[-1,12],[1,11],[-1,19],[1,10],[-1,21],[1,7],[-1,16],[1,8],[-1,15],[1,4],[-1,17],[1,9],[-1,20],[1,14]]);
const multiFlank=sequence([[1,1],[-1,19],[1,5],[-1,14],[1,10],[-1,23],[1,6],[-1,22],[1,11],[-1,9],[1,7],[-1,4],[1,8],[-1,3],[1,2],[-1,21],[1,12],[-1,16],[1,13],[-1,20],[1,17],[-1,18],[1,15]]);
async function main(){const browser=await chromium.launch({executablePath:process.env.FORMWHEEL_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const width of [320,390,1280]){
 const page=await browser.newPage({viewport:{width,height:900}});
 await page.route('**/*',async route=>{const url=new URL(route.request().url()),files={'/Formwheel/board/':['board/index.html','text/html'],'/Formwheel/board/board.css':['board/board.css','text/css'],'/Formwheel/board/board.js':['board/board.js','application/javascript']};const item=files[url.pathname];if(item)return route.fulfill({status:200,contentType:item[1],body:fs.readFileSync(root+'/'+item[0],'utf8')});return route.abort()});
 await page.goto('https://semicolonxss.github.io/Formwheel/board/');
 const load=async(moves,version=2)=>page.evaluate(({moves,host,guest,version})=>window.FormwheelBoardBridge.load('territory',5,moves,host,guest,version),{moves:version===1?moves.map(({ruleVersion,...rest})=>rest):moves,host,guest,version});
 const tile=i=>page.locator('#board button').nth(i),score=()=>page.locator('#score').textContent(),winner=()=>page.locator('#turn').textContent();
 assert.equal(await load(tieBlue),true);assert.match(await score(),/파랑 13점/);assert.match(await score(),/주황 13점/);assert.match(await winner(),/파랑 승리.*중앙 칸 결승/);
 assert.equal(await load(tieOrange),true);assert.match(await score(),/주황 13점/);assert.match(await winner(),/주황 승리.*중앙 칸 결승/);
 assert.equal(await load(tieOrange,1),true);assert.match(await winner(),/파랑 승리/);assert.match(await score(),/기존 규칙 v1/);
 assert.equal(await load(longFlank.slice(0,-1)),true);assert.match(await tile(13).getAttribute('aria-label'),/주황/);assert.match(await tile(12).getAttribute('aria-label'),/주황/);
 assert.equal(await load(longFlank),true);for(const i of [13,12])assert.match(await tile(i).getAttribute('aria-label'),/파랑/);assert.match(await tile(19).getAttribute('aria-label'),/주황/);assert.match(await score(),/파랑 15점/);
 assert.equal(await load(multiFlank.slice(0,21)),true);for(const i of [13,8,17])assert.match(await tile(i).getAttribute('aria-label'),/파랑/);
 assert.equal(await load(multiFlank.slice(0,22)),true);for(const i of [13,8,17])assert.match(await tile(i).getAttribute('aria-label'),/주황/);
 assert.equal(await load(multiFlank),true);assert.match(await score(),/주황 16점/);assert.match(await winner(),/주황 승리/);
 assert.equal(await load([{kind:'territory',index:12,uid:host,ruleVersion:2}]),false,'must claim adjacent vacant tile, not remote');assert.equal(await load([{kind:'territory',index:1,uid:host}]),false,'stale unversioned action rejected');
 await page.locator('[data-game="territory"]').click();await page.locator('#new-game').click();assert.match(await page.locator('#rule-note').textContent(),/포위 점령/);assert.match(await score(),/종료 시 주황 \+1점/);
 await tile(1).click();assert.match(await tile(1).getAttribute('aria-label'),/파랑/);
 await page.locator('#bot-toggle').click();await tile(1).click();await page.waitForFunction(()=>document.querySelector('#score').textContent.includes('주황 2칸'));assert.match(await score(),/주황 2칸/);await page.locator('#bot-toggle').click();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 console.log('PASS Territory v2 flank/long/multidirectional, unbracketed, tie center both colors, legacy, local/bot',width);await page.close()
}}finally{await browser.close()}}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={tieBlue,tieOrange,longFlank,multiFlank};
