/* Fictional, local-only puzzle game. No real accounts, purchases or requests. */
(function (root) {
'use strict';
const option = (id, title, detail, price = 0) => ({id,title,detail,price});
const task = (title, clue, picks, options) => ({title,clue,picks,options});
const products = [
 option('m1','OLED 모니터','DISPLAY · 27인치 · M27',650000),option('m2','기계식 키보드','INPUT · 민트 · K35',350000),
 option('m3','미니 PC','DESKTOP · 16GB · P70',700000),option('m4','외장 SSD','STORAGE · 2TB · S30',300000),
 option('m5','무선 헤드셋','AUDIO · H55',550000),option('m6','USB 오디오 인터페이스','AUDIO · A45',450000),
 option('m7','그래픽 태블릿','CREATIVE · T80',800000),option('m8','디지털 펜','CREATIVE · E20',200000),
 option('m9','휴대용 프로젝터','DISPLAY · J75',750000),option('m10','스크린','DISPLAY · R25',250000)
];
const market = (title, clue, picks) => task(title, clue, picks, products);
const configs = {
 mintmarket:{name:'Mint Market',kind:'SHOP',theme:'market',lead:'주문 센터',desc:'상품 카탈로그와 고객의 가상 주문서를 맞춰 출고하세요. 정확한 주문만 매출로 등록됩니다.',action:'장바구니 결제 · 모의 출고',unit:'가상 원',goal:5000000,steps:[
 market('주문 MM-001','모델 M27과 K35. 합계 100만원인 디스플레이·입력 장치 세트를 준비하세요.',['m1','m2']),
 market('주문 MM-002','16GB 데스크톱과 2TB 저장장치. 상품 코드는 P70 + S30입니다.',['m3','m4']),
 market('주문 MM-003','오디오 장비 두 종류를 찾으세요. H55와 A45입니다.',['m5','m6']),
 market('주문 MM-004','CREATIVE 분류에서 태블릿과 펜 한 개씩을 담으세요.',['m7','m8']),
 market('주문 MM-005','휴대용 프로젝터와 스크린 세트. 정확한 합계는 100만원입니다.',['m9','m10'])]},
 libranote:{name:'LibraNote',kind:'LIBRARY',theme:'library',lead:'도서 검색 · 서가 퍼즐',desc:'도서관의 분실 자료를 목록의 분류 기호와 대조해 예약하세요.',action:'선택한 도서 예약',goal:3,steps:[
 task('분실 자료 01','과학 서가 S에서 연도가 2026인 도서를 찾으세요.',['a'],[option('b','별의 지도','S · 2024'),option('a','빛의 기록','S · 2026'),option('c','숫자 사전','M · 2026')]),
 task('분실 자료 02','역사 H 서가에서 판본 2와 판본 4를 함께 고르세요.',['a','c'],[option('a','도시의 연대기','H · 판본 2'),option('b','바다 생물','S · 판본 4'),option('c','지도와 길','H · 판본 4')]),
 task('특별 열람','앞선 자료와 같은 연구실의 보관함 L-27을 찾으세요.',['c'],[option('a','공개 열람함','L-17'),option('b','일반 대출함','L-72'),option('c','민트 연구 기록','L-27')])]},
 starboard:{name:'Starboard',kind:'COMMUNITY',theme:'community',lead:'게시판 · 단서 수집',desc:'가상 커뮤니티에서 공지와 게시물의 단서를 찾아 숨은 주제를 완성하세요.',action:'단서 제출',goal:3,steps:[
 task('오늘의 공지','고정 글 중 이벤트 코드 STAR가 있는 공지를 선택하세요.',['b'],[option('a','오늘의 점심','일반 · MOON'),option('b','별빛 축제 안내','고정 · STAR'),option('c','업데이트 의견','고정 · MINT')]),
 task('댓글 단서','작성 시각이 10:00 및 10:02인 두 댓글을 모으세요.',['a','c'],[option('a','첫 번째 조각','10:00 · O'),option('b','잡담','10:01 · Z'),option('c','두 번째 조각','10:02 · K')]),
 task('숨은 주제','모은 조각 O와 K를 순서대로 붙인 주제에 입장하세요.',['b'],[option('a','KO 라운지','일반 게시판'),option('b','OK 라운지','이벤트 퍼즐'),option('c','OZ 라운지','일반 게시판')])]},
 pocketdrive:{name:'PocketDrive',kind:'DRIVE',theme:'drive',lead:'내 파일 · 복원 작업',desc:'테스트용 파일과 백업의 이름·체크 번호를 대조해 잃어버린 프로젝트를 복원하세요.',action:'선택한 파일 복원',goal:3,steps:[
 task('프로젝트 복원','백업 메모의 체크 번호 42와 일치하는 프로젝트를 복원하세요.',['b'],[option('a','project-old.zip','체크 24'),option('b','project-backup.zip','체크 42'),option('c','project-copy.zip','체크 41')]),
 task('문서 묶음','프로젝트 버전 3에 속한 문서와 그림을 함께 선택하세요.',['a','c'],[option('a','notes.txt','v3 · 텍스트'),option('b','chart.png','v2 · 이미지'),option('c','cover.png','v3 · 이미지')]),
 task('최종 내보내기','완료 메모의 묶음 이름 MINT-03을 고르세요.',['c'],[option('a','MINT-02','이전 버전'),option('b','MINT-30','테스트 버전'),option('c','MINT-03','복원 대상')])]},
 mintpay:{name:'MintPay',kind:'LEDGER',theme:'pay',lead:'가상 포인트 기록',desc:'실제 금융 서비스가 아닌 가상 포인트 장부의 기록 오류를 찾아 정리하세요.',action:'장부 검산',goal:3,steps:[
 task('잔액 맞추기','시작 1,000P, +500P, -200P. 옳은 잔액을 선택하세요.',['b'],[option('a','1,500P','계산 후보'),option('b','1,300P','계산 후보'),option('c','700P','계산 후보')]),
 task('기록 대조','같은 이벤트 번호 E-02가 들어 있는 두 장부 행을 고르세요.',['a','c'],[option('a','기록 #02','E-02 · +100P'),option('b','기록 #03','E-03 · -100P'),option('c','기록 #04','E-02 · +100P')]),
 task('결산 확인','검산 완료 표식 CHECK-7이 붙은 보고서를 선택하세요.',['a'],[option('a','일일 결산','CHECK-7'),option('b','주간 결산','CHECK-6'),option('c','월간 결산','CHECK-8')])]},
 formmail:{name:'FormMail',kind:'MAIL',theme:'mail',lead:'받은 편지함 · 암호 조각',desc:'미리 만든 가상의 이메일 단서를 읽고 퍼즐 메시지를 해독하세요.',action:'메시지 단서 확인',goal:3,steps:[
 task('받은 편지함','제목이 [PUZZLE]이고 번호가 02인 편지를 선택하세요.',['b'],[option('a','[NEWS] 02','행사 소식'),option('b','[PUZZLE] 02','첫 단서: M'),option('c','[PUZZLE] 03','다음 주 단서')]),
 task('편지 조각','제목에 FRAGMENT가 있는 두 편지를 선택하세요.',['a','c'],[option('a','FRAGMENT 1','글자 I'),option('b','NEWS 1','글자 X'),option('c','FRAGMENT 2','글자 NT')]),
 task('메시지 복원','M, I, NT를 순서대로 붙인 메시지를 고르세요.',['b'],[option('a','MIN','해독 후보'),option('b','MINT','해독 후보'),option('c','MIXNT','해독 후보')])]},
 supportdesk:{name:'SupportDesk',kind:'HELP DESK',theme:'support',lead:'고객센터 · 사건 해결',desc:'가상 문의의 상태와 분류를 대조하여 정해진 작업 대상을 찾으세요.',action:'사건 처리 확인',goal:3,steps:[
 task('시급한 사건','미해결 상태이며 우선순위 P1인 문의를 선택하세요.',['b'],[option('a','T-11 · 기능 문의','완료 · P1'),option('b','T-12 · 자료 누락','미해결 · P1'),option('c','T-13 · UI 의견','미해결 · P3')]),
 task('관련 사건','T-12와 같은 주제 DOC인 문의 두 개를 선택하세요.',['a','c'],[option('a','T-21 · 문서 정리','DOC'),option('b','T-22 · 화면 제안','UI'),option('c','T-23 · 문서 확인','DOC')]),
 task('최종 보고','문서 복구 후 완료 상태의 보고서 R-12를 선택하세요.',['a'],[option('a','R-12','완료 · DOC'),option('b','R-11','검토 중 · DOC'),option('c','R-13','완료 · UI')])]}
};
// The old quiz and site-run records are intentionally not read or overwritten.
// Each mission owns its own monotonic progress key. Points are derived, not incremented.
const extras={
 mintmarket:[
  {title:'주문 정산 복구',goal:'가상 주문 2건을 정확히 복구',steps:[
   market('정산 MM-201','누락된 1,000,000원 주문은 STORAGE와 DESKTOP 상품 한 개씩입니다.',['m3','m4']),
   market('정산 MM-202','기록의 CREATIVE 분류 두 상품을 대조하고 출고하세요.',['m7','m8'])]},
  {title:'특별 주문 조합',goal:'가상 주문 3건을 완성',steps:[
   market('묶음 MM-301','AUDIO 제품 두 종류를 골라 100만원을 맞추세요.',['m5','m6']),
   market('묶음 MM-302','J75와 R25의 제품을 출고하세요.',['m9','m10']),
   market('묶음 MM-303','INPUT 및 DISPLAY 중 M27과 K35를 골라 결산하세요.',['m1','m2'])]}
 ]
};
const tiers=[{difficulty:'EASY',points:100},{difficulty:'NORMAL',points:200},{difficulty:'HARD',points:350}];
const sites=Object.entries(configs).map(([id,c])=>({id,name:c.name,kind:c.kind,theme:c.theme,lead:c.lead,desc:c.desc,action:c.action}));
const missions=sites.flatMap(site=>{
 const c=configs[site.id];
 const items=site.id==='mintmarket'?[{title:'매출 500만 원 달성',goal:'가상 매출 5,000,000원',steps:c.steps},...extras.mintmarket]:c.steps.map(t=>({title:t.title,goal:t.clue,steps:[t]}));
 return items.map((m,i)=>({...m,...tiers[i],id:site.id+'-'+(i+1),site:site.id,number:i+1}));
});
const getMission=id=>missions.find(m=>m.id===id);
const getSite=id=>sites.find(s=>s.id===id);
const key=id=>'fw-ctf-missions-v3:'+id;
function stageOf(storage,id){
 const mission=getMission(id);if(!mission)return 0;
 try{const raw=storage.getItem(key(id));if(raw===null)return 0;const n=JSON.parse(raw);return Number.isInteger(n)&&n>=0&&n<=mission.steps.length?n:0}catch{return 0}
}
function isSolved(storage,id){const m=getMission(id);return !!m&&stageOf(storage,id)===m.steps.length}
function summary(storage,site){
 const list=missions.filter(m=>!site||m.site===site),done=list.filter(m=>isSolved(storage,m.id));
 return {solved:done.length,total:list.length,points:done.reduce((a,m)=>a+m.points,0),maxPoints:list.reduce((a,m)=>a+m.points,0)};
}
function submit(storage,id,expected,selection){
 const m=getMission(id);if(!m)return {ok:false,reason:'invalid'};
 const stage=stageOf(storage,id);if(stage===m.steps.length)return {ok:false,reason:'complete',stage};
 if(stage!==expected)return {ok:false,reason:'stale',stage};
 const t=m.steps[stage];
 if(!Array.isArray(selection)||selection.length!==t.picks.length||new Set(selection).size!==selection.length||!t.picks.every(v=>selection.includes(v)))return {ok:false,reason:'wrong',stage};
 try{storage.setItem(key(id),JSON.stringify(stage+1));if(stageOf(storage,id)!==stage+1)return {ok:false,reason:'storage',stage};return {ok:true,stage:stage+1,complete:stage+1===m.steps.length}}catch{return {ok:false,reason:'storage',stage}}
}
function flag(storage,id){return isSolved(storage,id)?'FW{mission-'+id+'}':null}
function revenue(storage,id){const m=getMission(id);return !m?0:m.steps.slice(0,stageOf(storage,id)).reduce((a,t)=>a+t.options.filter(o=>t.picks.includes(o.id)).reduce((v,o)=>v+o.price,0),0)}
const api={sites,missions,getMission,getSite,key,stageOf,isSolved,summary,submit,flag,revenue};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FWCTFMissions=api;
})(typeof globalThis!=='undefined'?globalThis:this);
