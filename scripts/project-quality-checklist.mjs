// Combine actual link + browser evidence into a compact per-project checklist.
import fs from 'node:fs';
import path from 'node:path';
const dir=process.argv[2]||'quality-report';
const links=JSON.parse(fs.readFileSync(path.join(dir,'links.json'),'utf8'));
const browser=fs.existsSync(path.join(dir,'browser.json'))?JSON.parse(fs.readFileSync(path.join(dir,'browser.json'),'utf8')):null;
const esc=v=>String(v??'미검증').replace(/[|\n\r]/g,' ');
const byUrl=new Map((browser?.rows||[]).map(x=>[x.url,x]));
const header=['# Formwheel 프로젝트 품질 점검표','',`확인 시각: ${links.checkedAt} · 활성 카탈로그: ${links.catalogCount}개`,'','링크: HTTP HEAD/GET. 모바일/PC: 공개 화면 최소 로드 및 문서 폭. 기능/저장 PASS는 해당 시나리오만 통과했음을 뜻합니다. 나머지는 미검증이며 전체 기능·보안 보증이 아닙니다. 온라인·외부 통신을 차단한 격리 브라우저 결과는 실제 운영 장애 확정이 아닙니다.','',`링크 상태: ${Object.entries(links.counts||{}).map(([k,v])=>k+': '+v).join(' / ')}`,'','| 프로젝트 | 링크 | PC 로드 | 모바일 로드 | 모바일 문서 폭 | 기능 PC/모바일 | 저장 PC/모바일 |','|---|---|---|---|---|---|---|'];
for(const x of links.rows){const b=byUrl.get(x.url),pc=b?.viewports?.find(v=>v.viewport==='PC'),m=b?.viewports?.find(v=>v.viewport==='모바일');
 header.push('| '+[x.name,x.status+' '+(x.code??''),pc?.load?.status,m?.load?.status,m?.mobile?.status,(pc?.function?.status||'미검증')+' / '+(m?.function?.status||'미검증'),(pc?.save?.status||'미검증')+' / '+(m?.save?.status||'미검증')].map(esc).join(' | ')+' |');
}
header.push('','상세 응답 코드, 차단 횟수, 페이지 오류, 기능별 증거는 links.json과 browser.json을 참고하세요.','');
const result=header.join('\n');fs.writeFileSync(path.join(dir,'quality-checklist.md'),result);
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,result);
console.log('Saved checklist '+links.rows.length+' projects');
const views=(browser?.rows||[]).flatMap(r=>r.viewports||[]);
const count=(xs,key)=>xs.reduce((m,x)=>{const k=x[key]?.status||'unverified';m[k]=(m[k]||0)+1;return m},{});
console.log(JSON.stringify({catalog:links.rows.length,links:links.counts||{},browserAttempts:views.length,loads:count(views,'load'),mobileDocumentWidth:count(views.filter(x=>x.viewport==='모바일'),'mobile'),functions:count(views,'function'),saves:count(views,'save')}));
