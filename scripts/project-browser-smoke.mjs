// Isolated public browser smoke: no auth, database, analytics or write requests.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {catalog,mapLimited,isSafeBrowserRequest} from './project-health.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=process.argv[2]||path.join(root,'quality-report','browser.json');
const projects=catalog();
const markedUrl=url=>{const u=new URL(url);u.searchParams.set('utm_source','chatgpt');return u.href};
const permitted=req=>isSafeBrowserRequest({url:req.url(),method:req.method(),navigation:req.isNavigationRequest()},projects);
const widths=[{name:'PC',width:1280,height:800},{name:'모바일',width:390,height:844}];
let browser;
function untested(reason='전용 검증 시나리오 없음; 미검증'){return {status:'not-tested',evidence:reason}}
async function smokeOne(project,viewport){
 const ctx=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},isMobile:viewport.name==='모바일',hasTouch:viewport.name==='모바일',serviceWorkers:'block'});
 let blocked=0,errors=[],result={viewport:viewport.name,load:{status:'unverified'},mobile:{status:'not-applicable'},function:untested(),save:untested()};
 try{
  // Require capability rather than silently allowing realtime websocket handshakes.
  if(typeof ctx.routeWebSocket!=='function')throw Error('Playwright websocket blocking unavailable');
  await ctx.routeWebSocket('**/*',ws=>{blocked++;ws.close()});
  await ctx.route('**/*',r=>{if(permitted(r.request()))return r.continue();blocked++;return r.abort('blockedbyclient')});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e.message).slice(0,180)));
  const response=await page.goto(markedUrl(project.url),{waitUntil:'domcontentloaded',timeout:15000});await page.locator('body').waitFor({state:'visible',timeout:5000});
  const metrics=await page.evaluate(()=>({title:document.title,text:String(document.body?.innerText||'').trim().length,visible:document.body?.getBoundingClientRect().height>0,scroll:Math.max(document.documentElement.scrollWidth,document.body?.scrollWidth||0),width:window.innerWidth}));
  const http=response?.status()??null;
  const okay=http!==null&&http>=200&&http<300&&metrics.visible&&metrics.text>=1;
  result.load={status:okay?'ok':'needs-review',http,title:metrics.title,textLength:metrics.text};
  if(viewport.name==='모바일')result.mobile={status:metrics.scroll<=metrics.width+2?'no-document-overflow':'observed-horizontal-overflow',width:metrics.width,scrollWidth:metrics.scroll,evidence:'문서 폭만 측정; 버튼 배치·접근성 전체 검증 아님'};
  // Only adapters with explicit user-facing behavior and validated result get a pass.
  if(project.name==='Grid'&&okay){
   try{await page.locator('#board .tile').first().waitFor({state:'visible',timeout:5000});const before=await page.locator('#turns').innerText();
    await page.locator('[data-action="wait"]').click({timeout:4000});const after=await page.locator('#turns').innerText();
    if(before===after)throw Error('대기 턴 수 변경 없음');
    await page.locator('#reset').click({timeout:4000});if(await page.locator('#turns').innerText()!==before)throw Error('재시작 턴 수 불일치');
    result.function={status:'pass',evidence:'대기 1턴 및 재시작 후 턴 원복'};
    const selected=await page.locator('#stage-select').inputValue();const stored=await page.evaluate(()=>localStorage.getItem('fw-grid-selected-stage-v1'));
    await page.reload({waitUntil:'domcontentloaded',timeout:15000});await page.locator('#board .tile').first().waitFor({state:'visible',timeout:5000});
    result.save=stored===selected&&await page.locator('#stage-select').inputValue()===selected?{status:'pass',evidence:'선택 스테이지 로컬 저장 및 새로고침 복원 (격리 컨텍스트)'}:{status:'needs-review',evidence:'선택 스테이지 새로고침 복원 불일치'};
   }catch(e){if(result.function.status!=='pass')result.function={status:'needs-review',evidence:String(e.message).slice(0,200)};else result.save={status:'needs-review',evidence:String(e.message).slice(0,200)}}
  }else if(project.name==='FORM PARKING'&&okay){
   try{await page.locator('#stage option').first().waitFor({state:'attached',timeout:5000});await page.locator('#restart').click({timeout:4000});const status=await page.locator('#status').innerText();if(!status.trim())throw Error('재시작 상태 없음');result.function={status:'pass',evidence:'스테이지 선택 초기화와 재시작 클릭 후 상태 표시'};}
   catch(e){result.function={status:'needs-review',evidence:String(e.message).slice(0,200)}}
  }
 }catch(e){result.load={status:'unverified',evidence:String(e.message).slice(0,200)}}finally{result.blockedRequests=blocked;result.pageErrors=errors.slice(0,5);await ctx.close()}
 return result;
}
try{
 browser=await chromium.launch({headless:true});
 const rows=await mapLimited(projects,3,async p=>({...p,viewports:await Promise.all(widths.map(v=>smokeOne(p,v)))}));
 const report={checkedAt:new Date().toISOString(),catalogCount:rows.length,policy:'공개 페이지 GET/HEAD, UTM 제외, 새 격리 컨텍스트, Auth·Firebase·analytics·WebSocket 차단. 온라인 기능 및 저장은 전용 검증에서만 PASS. 차단에 따른 오류는 장애 확정 아님.',rows};
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log('Catalog '+rows.length+' projects, '+rows.reduce((n,r)=>n+r.viewports.length,0)+' viewport attempts');
}finally{await browser?.close()}
