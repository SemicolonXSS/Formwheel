/* Local Hub settings finder: navigation only, never changes settings. */
(()=>{
'use strict';
const panel=document.getElementById('fw-settings-panel');
const input=document.getElementById('fw-settings-find'),list=document.getElementById('fw-settings-find-results'),status=document.getElementById('fw-settings-find-status'),clear=document.getElementById('fw-settings-find-clear');
if(!panel||!input||!list||!status||!clear)return;
const key=k=>'[data-fw-setting-key="'+k+'"]';
const items=[
 ['언어','Language','일반','#fw-settings-language select','한국어 영어 한글 번역 완전 한국어 모드 language korean english'],
 ['프로젝트 보기 방식','Project layout','화면','#fw-playfirst-layout','그리드 카드 리스트 목록 grid list layout'],
 ['프로젝트 썸네일','Project thumbnail','화면','#fw-hub-thumbnail-style','사진 이미지 실제 화면 기존 디자인 screenshot thumbnail classic'],
 ['메뉴 바 방향','Navigation direction','화면','#fw-playfirst-nav-layout','세로 가로 하단 왼쪽 내비 navigation menu sidebar'],
 ['허브 테마','Hub theme','화면','#fw-hub-palette button','색깔 색상 색 1 색 2 배경 포인트 민트 파스텔 밤 다크 theme color palette dark'],
 ['색각 보조 모드','Color vision assistance','화면','#fw-color-vision','색맹 색약 적록 청황 흑백 명암 colorblind color blindness monochrome'],
 ['애니메이션 강도','Animation','화면',key('animation'),'효과 움직임 animation motion'],
 ['효과음','Sound effects','화면',key('sound'),'음량 소리 사운드 sound volume audio'],
 ['화면 밀도','Screen density','화면',key('density'),'간격 촘촘 넓게 compact spacing density'],
 ['글자 크기','Text size','화면',key('font'),'폰트 글씨 가독성 확대 font text size'],
 ['움직임 줄이기','Reduce motion','화면',key('reducedMotion'),'모션 애니메이션 움직임 reduced motion'],
 ['고대비 모드','High contrast','화면',key('highContrast'),'명암 색맹 접근성 contrast accessibility'],
 ['큰 버튼과 조작 영역','Larger controls','화면',key('largeControls'),'터치 버튼 확대 조작 touch controls'],
 ['설정 적용 범위','Settings Lens','화면','#settings-lens > summary','settings lens 프로젝트 지원 호환 적용'],
 ['시작 화면','Start screen','편의',key('start'),'첫 화면 최근 플레이 즐겨찾기 start home favorite recent'],
 ['스마트 복귀','Smart return','편의','#fw-resume-enabled','이어서 이어하기 마지막 게임 복귀 resume'],
 ['프로젝트 종료 후 추천','Recommendations','편의',key('recommend'),'추천 끄기 recommend'],
 ['업적 알림','Achievement notifications','편의',key('notifications.achievement'),'배지 업적 알림 achievement notification'],
 ['보상 알림','Reward notifications','편의',key('notifications.reward'),'보상 알림 reward notification'],
 ['업데이트 알림','Update notifications','편의',key('notifications.update'),'업데이트 알림 update notification'],
 ['이벤트 알림','Event notifications','편의',key('notifications.event'),'이벤트 알림 event notification'],
 ['활동 데이터 내보내기','Export activity data','데이터','#fw21-export','활동 데이터 다운로드 json export'],
 ['데이터 백업 및 복원','Save Vault','데이터','#save-vault > summary','백업 복원 설정 파일 backup restore save vault'],
 ['내 활동 통계','Activity statistics','데이터','#fw21-activity','통계 플레이 열기 activity statistics'],
 ['로그아웃','Sign out','데이터','#fw21-logout','계정 로그아웃 logout sign out'],
 ['성능 모드','Performance mode','지원·고급',key('performance'),'절전 고성능 배터리 performance battery'],
 ['오류 진단','Diagnostics','지원·고급','#fw21-diagnostics','저장소 문제 오류 진단 diagnostics'],
 ['설정 초기화','Reset settings','지원·고급','#fw21-reset','리셋 기본값 초기화 reset default'],
 ['다국어 품질 검사','Locale Guard','지원·고급','#locale-guard > summary','번역 검사 언어 locale guard'],
 ['기기 기능 호환성','Device compatibility','지원·고급','#form-capability > summary','터치 오디오 브라우저 capability compatibility'],
 ['성능 진단','Performance DNA','지원·고급','#performance-dna > summary','성능 측정 performance dna'],
 ['연결 상태 검사','Signal Board','지원·고급','#signal-board > summary','네트워크 연결 signal board'],
 ['재현 기록','Replay Trace','지원·고급','#replay-trace > summary','오류 기록 replay trace'],
 ['업데이트 기록','Micro Patch','지원·고급','#micro-patch > summary','패치 업데이트 micro patch']
];
const norm=s=>String(s).normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,' ').trim();
let matches=[];
function show(){
 const q=norm(input.value);
 list.replaceChildren();matches=[];clear.hidden=!q;
 if(!q){status.textContent='';list.hidden=true;return;}
 for(const [ko,en,group,selector,aliases] of items){
  if(!panel.querySelector(selector))continue;
  const name=norm(ko+' '+en),words=norm(ko+' '+en+' '+group+' '+aliases);
  if(q.split(' ').every(w=>words.includes(w)||words.replace(/ /g,'').includes(w))){
   const exact=norm(ko)===q||norm(en)===q, rank=exact?0:name.includes(q)?1:2;
   matches.push({ko,en,group,selector,rank});
  }
 }
 matches.sort((a,b)=>a.rank-b.rank);
 status.textContent=matches.length?matches.length+'개 설정 찾음':'검색 결과가 없어요. 다른 단어로 찾아보세요.';
 list.hidden=matches.length===0;
 for(const item of matches){
  const button=document.createElement('button');button.type='button';
  const title=document.createElement('span');title.textContent=item.ko;
  const where=document.createElement('small');where.textContent=item.group+' · '+item.en;
  button.append(title,where);button.addEventListener('click',e=>{e.stopPropagation();jump(item)});list.append(button);
 }
}
function jump(item){
 const target=panel.querySelector(item.selector),section=target?.closest('.fw21-view');
 if(!section)return;
 const tab=panel.querySelector('[aria-controls="'+section.id+'"]');if(!tab)return;
 tab.click();for(let parent=target.parentElement;parent&&parent!==section;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
 // Search only navigates; even reset/sign-out buttons are not activated.
 if(!target.matches('button,input,select,a[href],summary,[tabindex]'))target.tabIndex=-1;
 input.value='';show();target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',inline:'nearest'});
}
input.addEventListener('input',show);
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&matches.length){e.preventDefault();jump(matches[0]);}});
clear.addEventListener('click',()=>{input.value='';show();input.focus();});
})();
