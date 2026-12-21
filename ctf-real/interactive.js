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
const initially = () => ({stage:0});
const valid = (id, state) => ({stage:Number.isInteger(state?.stage)&&state.stage>=0&&state.stage<=configs[id].steps.length ? state.stage : 0});
const points = (id,state) => id==='mintmarket' ? configs[id].steps.slice(0,state.stage).reduce((total,t)=>total+t.options.filter(o=>t.picks.includes(o.id)).reduce((a,o)=>a+o.price,0),0) : state.stage;
const flag = (id,state) => state.stage===configs[id].steps.length ? 'FW{real2-'+id+'-complete}' : null;
function submit(id, state, selection) {
 const s=valid(id,state), t=configs[id].steps[s.stage];
 if(!t || !Array.isArray(selection) || selection.length!==t.picks.length || new Set(selection).size!==selection.length || !t.picks.every(v=>selection.includes(v)))return {ok:false,state:s};
 return {ok:true,state:{stage:s.stage+1}};
}
const api={configs,initially,valid,points,flag,submit};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
const id=document.body.dataset.site,config=configs[id];
if(!config)return;
const key='fw-ctf-real-interactive-v1:'+id;
let state=initially(), selected=new Set(), notice='', storageError=false;
try{state=valid(id,JSON.parse(localStorage.getItem(key)||'null'))}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));storageError=false}catch{storageError=true}};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const money=n=>n.toLocaleString('ko-KR')+' 가상 원';
const host=el('section','interactive-lab theme-'+config.theme);
host.setAttribute('aria-label',config.name+' 상호작용 미션');
document.getElementById('legacy-heading').before(host);
let view='mission';
function draw(){
 host.replaceChildren();
 const top=el('div','ix-top'), identity=el('div','ix-identity'), nav=el('div','ix-nav');
 identity.append(el('span','ix-brand',config.name),el('small','ix-sub',config.kind+' · INTERACTIVE'));
 for(const [value,label] of [['mission',id==='mintmarket'?'쇼핑몰':'미션 화면'],['record','내 기록']]){
  const button=el('button','ix-tab',label);button.type='button';button.setAttribute('aria-pressed',String(view===value));button.onclick=()=>{view=value;draw()};nav.append(button);
 }
 top.append(identity,nav);host.append(top);
 const stats=el('div','ix-stats');const value=points(id,state);
 const metric=el('div','ix-metric');metric.append(el('small','',id==='mintmarket'?'나의 가상 매출':'진행 현황'),el('strong','',id==='mintmarket'?money(value):state.stage+' / '+config.steps.length));
 const progress=el('progress','ix-progress');progress.max=config.goal;progress.value=value;progress.setAttribute('aria-label','미션 진행률');
 metric.append(progress);stats.append(metric,el('div','ix-goal',id==='mintmarket'?'목표 '+money(config.goal):'목표 '+config.goal+'개 완료'));host.append(stats);
 const won=flag(id,state);
 if(won){
  const done=el('div','ix-done');done.append(el('h2','','미션 성공!'),el('p','','가상 미션을 모두 완료했습니다.'),el('code','ix-flag',won));host.append(done);
 }else if(view==='mission'){
  const t=config.steps[state.stage];
  const order=el('div','ix-order');order.append(el('small','ix-sub',config.lead+' · '+(state.stage+1)+' / '+config.steps.length),el('h2','',t.title),el('p','',t.clue));host.append(order);
  const grid=el('div','ix-grid');
  for(const o of t.options){
   const card=el('button','ix-option');card.type='button';card.setAttribute('aria-pressed',String(selected.has(o.id)));
   card.append(el('span','ix-option-mark',selected.has(o.id)?'✓':'+'),el('strong','',o.title),el('small','',o.detail));
   if(o.price)card.append(el('span','ix-price',money(o.price)));
   card.onclick=()=>{if(selected.has(o.id))selected.delete(o.id);else selected.add(o.id);notice='';draw();const next=host.querySelectorAll('.ix-option');next[t.options.indexOf(o)]?.focus()};
   grid.append(card);
  }
  host.append(grid);
  const checkout=el('div','ix-checkout'), summary=el('div','ix-summary');
  summary.append(el('strong','',id==='mintmarket'?'장바구니 '+selected.size+'개':'선택 '+selected.size+'개'),el('small','',id==='mintmarket'?money(t.options.filter(o=>selected.has(o.id)).reduce((a,o)=>a+o.price,0)):'선택 자료를 확인하세요.'));
  const btn=el('button','ix-primary',config.action);btn.type='button';btn.disabled=!selected.size;
  btn.onclick=()=>{const result=submit(id,state,[...selected]);if(result.ok){state=result.state;selected.clear();notice='정확합니다! 기록이 반영되었습니다.';save()}else notice='주문서 또는 미션 단서와 선택 내용을 다시 비교해 보세요.';draw()};
  checkout.append(summary,btn);host.append(checkout);
 }else{
  const report=el('div','ix-order');report.append(el('h2','','내 기록'));
  config.steps.forEach((t,i)=>report.append(el('p','ix-record',(i<state.stage?'✓ 완료':'○ 대기')+' · '+t.title)));
  host.append(report);
 }
 const message=el('p','ix-message',notice+(storageError?' · 진행 상황을 저장하지 못했습니다.':''));message.setAttribute('role','status');host.append(message);
 const foot=el('div','ix-foot');foot.append(el('small','',config.desc+' 실제 돈, 결제, 계정 또는 서버와 연결되지 않습니다. 이 미션의 FLAG는 별도 로컬 게임 기록입니다.'));
 const reset=el('button','ix-reset','미션 초기화');reset.type='button';reset.onclick=()=>{if(!confirm('이 사이트의 상호작용 미션 기록만 초기화할까요? 기존 CTF 문제 기록은 유지됩니다.'))return;state=initially();selected.clear();view='mission';notice='';save();draw()};foot.append(reset);host.append(foot);
}
draw();
})(typeof globalThis!=='undefined'?globalThis:this);
