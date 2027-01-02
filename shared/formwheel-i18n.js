/* Formwheel shared localization v1.0 — use on other projects via the same script URL. */
(()=>{
"use strict";
const KEY="formwheel.language";
const supported=["ko","en","es","fr","de","pt"];
const KOREAN_MODE_KEY="formwheel.fullKorean";
const koreanNames=Object.freeze({
 "FORM STACK":"낙하 블록 퍼즐","FORM GROUP":"친구 그룹 플레이","FORM LAW":"물리 법칙 퍼즐","FORM SLIDE":"슬라이드 퍼즐","FORM ECHO":"시간 되감기 퍼즐","PREDICT":"순위 예측 게임","FORM GENESIS":"연계 게임 도전","FORM PARKING":"주차 퍼즐","FORM NEXUS":"나만의 세계 성장","FORMWHEEL CTF":"정보 보안 도전","억까 맞추기.io":"억까 맞추기","Escape":"이상현상 탈출","PROMPT":"명령문 만들기","TWO":"두 글자 대화","DUAL ORBIT":"두 행성 리듬 게임","LOOP":"반복 음악 제작","Polyrhythm":"다중 리듬 게임","Pulse":"리듬 장애물 달리기","TIME CAPSULE":"타임캡슐","FORK LAB":"비교 실험실","IMPACT MAP":"영향 관계 지도","PROJECT RUSH":"프로젝트 탐험","UNITE FINALE":"통합 마무리 행사","SECOL LAB":"세콜 실험실","PLAY PASSPORT":"플레이 여권","명예의 전당":"명예의 전당","AFTERBEAT":"박자 건반 게임","Workshop":"창작 작업실","Typing Lab":"타자 연습","CITY TYCOON":"도시 경영","RULETORY":"공장 자동화","Grid":"격자 전략 미로","PIXEL WAR":"픽셀 전쟁","Atom":"원소 실험실","Optical Chaos":"빛 반사 퍼즐","ALARM":"알람 시계","Random Lab":"무작위 게임 실험실","CODE":"코딩 학습","DAILY CHALLENGE":"오늘의 도전","Formwheel SNS":"폼휠 소셜 게시판","BETA LAB":"시험 기능 실험실","Rapid 2.0":"가상 경제 상점","Game Festival":"게임 축제","Party":"친구 모임","Sudoku":"숫자 퍼즐","Calendar":"일정 달력","EDU":"학습 교실","Sports":"스포츠 대전","Board":"보드게임 모음","SYNC":"텔레파시 게임","Scribble":"그림 전달 릴레이","Whiteboard":"공동 그림판","Paint":"그림판","Animation":"움직이는 그림 제작","Mix":"연속 게임 도전","Glitch":"오류 장애물 생존","Maze":"미로 탈출","Form":"설문 제작","Wheel":"돌림판 추첨","Quiz":"퀴즈 만들기","Decode":"암호 변환","Edit":"콘텐츠 편집","Tool":"생활 도구","Vote":"실시간 투표","Check":"개선 점검표","Note":"일기와 메모","Chat":"실시간 채팅","AI":"인공지능 대화","Wiki":"공식 백과사전","AQS":"업적 도전","Spotlight":"오늘의 추천","Story":"이야기 게임","PVP":"플레이어 대전","Territory":"영토 쟁탈전","Cook":"요리 체험","Battle":"퀴즈 대결","Bomb":"폭탄 돌리기","Wheel Battle":"돌림판 대결","Reflex":"반응속도 테스트","Spy":"스파이 찾기","Clicker":"클릭 성장 게임","Dice Duel":"주사위 대결","Marble":"구슬 경주","GCrown":"왕관 쟁탈전","Fate":"운명 선택","Time":"시간 생존 게임","Music":"음악 제작","Piano":"음계 카드 게임","Balance":"균형 선택 게임","Vault":"보물 금고 탐험","Risk":"위험 선택 게임","CHAOS HOLD'EM":"홀덤 카드 연습"
});
let volatileKorean=null;
function fullKorean(){if(!document.getElementById("fw-settings-language"))return false;if(volatileKorean!==null)return volatileKorean;try{return localStorage.getItem(KOREAN_MODE_KEY)==="1"}catch{return false}}
function koreanName(name){return koreanNames[name]||name}
const koUI={"NEW":"신규","Games":"게임","Tools":"도구","Create":"창작","Home":"홈","Events":"이벤트","All":"전체","Solo":"1인","Multiplayer":"다인","Solo & multiplayer":"1인·다인","Online":"온라인","Offline":"오프라인","All players":"전체 인원","Any connection":"전체 연결","All difficulties":"전체 난이도","Any estimated duration":"전체 예상 시간","Reset filters":"필터 초기화","Recently added":"최근 추가","FORM RANK · SCORE LEAGUE":"폼휠 순위 · 점수 리그","☰ 더보기":"☰ 더보기","⚔️ Quick Match":"⚔️ 빠른 대전","🎲 Random Play":"🎲 무작위 플레이","⚙️ Settings":"⚙️ 설정"};
function localizedHubText(text,node){
 if(!fullKorean())return text;
 if(Object.hasOwn(koUI,text))return koUI[text];
 const parent=node.parentElement;
 if(!parent)return text;
 // Only project labels, not arbitrary user input or internal IDs.
 if(parent.closest(".cardTitle h3,#fw4-featured,#fw-first-trials,#fw-rediscover,#fw-daily-pick,#fw-horizon-library,#fw-command-open,#fw-command-dialog,#fw-spotlight,#fw-discovery")){
  if(Object.hasOwn(koreanNames,text))return koreanName(text);
  for(const name of Object.keys(koreanNames).sort((a,b)=>b.length-a.length)){
   if(text.endsWith(" "+name)||text.startsWith(name+" ")||text.includes(" · "+name+" ("))return text.replace(name,koreanName(name));
  }
 }
 return text;
}

const lex={
 "프로젝트 썸네일":"Project thumbnails","실제 화면 (기본)":"Actual screenshots (default)","기존 디자인":"Classic design","선택한 썸네일 방식은 이 기기에 저장됩니다.":"Your thumbnail preference is saved on this device.","이 기기에 썸네일 방식 저장 완료":"Thumbnail preference saved on this device.","실제 화면 불러오는 중…":"Loading real screenshot…","썸네일 사진을 준비 중입니다.":"Thumbnail is being prepared.",
 "게임 둘러보기 →":"Browse games →","게임 · 주차 퍼즐":"Game · Parking puzzle","게임 · 전략 미로":"Game · Strategy maze","게임 · 보드·턴 전략":"Game · Turn-based board","게임 · 공간 퍼즐":"Game · Spatial puzzle","(자체 점검 · 잠정)":"(Self-assessed · provisional)","(자체 점검 · 평가 대기)":"(Self-assessment pending)","모든 게임 포함 · 실시간 연결 중":"All games · Connecting live data","🎲 랜덤 게임":"🎲 Random game","게임 시작 →":"Play →","열기 →":"Open →","🪙 Rapid 상점":"🪙 Rapid Shop","검색 중":"Searching","🎉 무작위 추천 게임":"🎉 Random game suggestion","무작위로 선택된 게임 · 혼자 플레이 가능.":"Randomly selected · Solo play available.","게임을 시작하거나 다시 뽑을 수 있어요.":"Play this game or draw another.","검색 지우기":"Clear search",

 '9열 판에 다양한 낙하 블록을 쌓아 줄을 완성하세요. 연속 제거 보너스와 레벨별 속도 상승에 도전할 수 있습니다.':"Stack falling blocks on a nine-column board, clear full rows and chase combos as speed increases.",
 '원본 PDF 80단계 슬라이드 퍼즐. 열쇠·브레이크·함정을 이용해 탈출하세요. 모든 원본 열쇠를 모아 출구로 이동하세요.':"80 original PDF sliding puzzles. Escape using keys, brakes and traps; collect every key and reach the exit.",
 "숫자 4자리 그룹 코드로 친구와 연결하고 15개 지원 프로젝트를 함께 플레이하세요. 방장이 게임을 선택하면 조원은 같은 방에 자동 참가합니다. 친구 초대는 로그인으로도 가능하며 베타 기능입니다.": "Connect with friends using a four-digit group code and play 15 supported projects together. When the host selects a game, members automatically join the same room. Signed-in users can also invite friends. This is a beta feature.",
 "⚔️ 빠른 대전":"⚔️ Quick Match","🎲 랜덤 플레이":"🎲 Random Play","공식 용어집":"Official Glossary",
 "오늘은 뭘 플레이할까?":"What will you play today?","편집":"Edit","순서 저장":"Save order","취소":"Cancel",
 "✨ 오늘의 추천":"✨ Today's Picks","최근 업데이트 · 새로운 게임 · 친숙한 게임":"Recently updated · New games · Familiar games",
 "추천할 프로젝트가 없어요. 추천 제외 설정을 확인해 주세요.":"No recommendations available. Check your exclusions.",
 "추천 제외 관리":"Manage exclusions","전체":"All","게임":"Games","도구":"Tools","앱":"Apps","최근 추가":"Recently added",
 "전체 인원":"All players","1인 가능":"Solo","다인 가능":"Multiplayer","1인·다인 모두":"Solo & multiplayer",
 "전체 연결":"Any connection","온라인":"Online","오프라인":"Offline","온라인 · 오프라인":"Online & offline","오프라인은 페이지를 연 뒤 로컬 게임을 플레이할 수 있다는 뜻입니다.":"Offline means local play after the page has loaded.","전체 난이도":"All difficulties",
 "쉬움":"Easy","보통":"Normal","어려움":"Hard","필터 초기화":"Reset filters",
 "기본순":"Default order","이름순":"Name","최근 추가순":"Newest",
 "Google 로그인":"Sign in with Google","로그아웃":"Sign out","계정 연결 확인 중…":"Checking account…",
 "📥 Formwheel 앱 설치":"📥 Install Formwheel","설치 방법 확인":"Installation guide","다른 기기 보기 ▾":"Other devices ▾",
 "💻 PC에서 다운로드":"💻 Install on PC","🤖 Android에서 다운로드":"🤖 Install on Android","🍎 iPhone에서 추가":"🍎 Add to iPhone",
 "코드 참가":"Join by code","복사":"Copy","선택된 게임 열기 →":"Open selected game →","나가기 / 매칭 취소":"Leave / Cancel match",
 "📚 Wiki":"📚 Wiki","ID 센터 열기 →":"Open ID Center →",
 "고정한 프로젝트":"Pinned projects",
 "위아래 버튼으로 순서를 변경하세요.":"Use the up and down buttons to reorder.",
 "이벤트 참여하기 →":"Join event →"
};
Object.assign(lex,{
 "일정을 기록하고 코드로 공유하는 나만의 캘린더. Formwheel 이벤트도 함께 확인!": "Your personal calendar: record plans, share by code, and check Formwheel events.",
 "합성함수·역함수를 개념부터 응용까지 배우는 고등수학 학습 로드맵. 단계를 자유롭게 건너뛸 수 있는 베타.": "Learn composite and inverse functions, from concepts to applications. Skip freely through this beta course.",
 "축구·농구 2종목! CPU 대전과 한 기기 2인 대전, 슛·킥·점프가 가능한 스포츠 게임.": "Play soccer and basketball against the CPU or a friend on one device. Shoot, kick, and jump!",
 "체스·바둑·오목·오델로 4종! 규칙을 읽고 로컬 2인 대전 또는 방 코드로 친구와 온라인 플레이.": "Chess, Go, Gomoku, and Othello. Read the rules and play locally or online with a room code.",
 "친구들과 텔레파시가 통할까? 같은 답을 고르는 6라운드 싱크 파티 게임! 한 기기 파티와 온라인 방 코드.": "Think alike in this six-round party game! Play on one device or join an online room.",
 "친구와 문장·그림을 번갈아 전달하는 낙서 릴레이! 2~8인 방 코드, 실시간 턴 진행과 앨범 공개.": "Pass sentences and drawings between 2–8 friends, with room codes, live turns, and a shared album.",
 "친구와 같은 캔버스에서 실시간으로 함께 그리는 협업 화이트보드! 방 코드와 초대 링크, 그림 저장 지원.": "Draw together on a shared canvas in real time. Room codes, invite links, and image export supported.",
 "펜·도형·페인트통으로 자유롭게 그리는 그림판! PNG 저장, 이미지 불러오기, 자동 임시 저장 지원.": "Draw with pens, shapes, and a paint bucket. Import images, export PNGs, and save drafts automatically.",
 "프레임별 그림과 타임라인으로 애니메이션 제작! 어니언 스킨, GIF·WebM 내보내기 지원.": "Create frame-by-frame animations on a timeline, with onion skinning and GIF or WebM export.",
 "랜덤 게임 5개를 중복 없이 뽑아 연속 도전! 진행도 저장과 재추첨 지원.": "Try five different randomly selected games in a row. Save progress or draw a new set.",
 "5~10초마다 글리치가 누적되는 120초 생존 게임! 장애물을 피하고 에너지 조각을 모아봐.": "Survive for 120 seconds as glitches stack every 5–10 seconds. Dodge obstacles and collect energy.",
 "방해 봇과 함정을 피해 탈출! 미로를 직접 조작하는 2인 로컬 배틀도 즐겨봐.": "Escape bots and traps, or control the maze yourself in a local two-player battle.",
 "질문을 추가해 설문을 만들고 링크로 공유하며 응답을 확인하는 도구.": "Create surveys, share them by link, and review responses.",
 "항목을 입력하고 돌림판을 돌려 무작위로 하나를 선택하는 추첨 도구.": "Enter choices and spin the wheel to pick one at random.",
 "문제를 직접 만들고 다른 사람과 공유해 풀 수 있는 퀴즈 도구.": "Create quizzes and share them for others to solve.",
 "ROT13, Base64, HTML, 진법 등을 인코딩하고 디코딩하는 도구.": "Encode and decode ROT13, Base64, HTML, number bases, and more.",
 "텍스트와 스티커를 배치하고 이동·삭제하며 콘텐츠를 편집하는 도구.": "Create content by placing, moving, and deleting text and stickers.",
 "계산기·타이머와 성별 패턴·저장·CSV를 지원하는 자리 배치 등 생활 도구 모음.": "Everyday tools including a calculator, timer, and seating planner with gender patterns, saving, and CSV support.",
 "투표방을 만들고 친구들과 투표하며 실시간 결과를 확인하는 도구.": "Create a voting room, invite friends, and see results in real time.",
 "Formwheel 프로젝트의 개선 항목을 체크하고 진행률을 확인하는 관리 도구.": "Track improvements and check development progress across Formwheel projects.",
 "날짜별 일기와 기분을 기록하고 검색·백업할 수 있는 개인 기록 앱.": "Keep a diary and mood history, with search and backup.",
 "채팅방에서 닉네임을 사용해 친구들과 실시간으로 메시지를 주고받는 앱.": "Chat with friends in real time using nicknames.",
 "대화와 기억 기능을 시험해 볼 수 있는 Formwheel AI 실험 프로젝트.": "An experimental Formwheel AI project for testing conversation and memory.",
 "Formwheel의 문서를 읽고 편집 요청을 제출하는 공식 위키.": "Read Formwheel documentation and submit edit requests in the official wiki.",
 "업적·퀘스트·비밀 요소를 확인하고 도전하는 통합 공간.": "Explore achievements, quests, and secrets in one place.",
 "오늘의 추천 프로젝트와 도전 미션을 확인하는 공간.": "Discover today's recommended projects and challenges.",
 "Formwheel 세계관의 이야기를 진행하는 스토리 게임.": "Play through stories set in the Formwheel universe.",
 "솔로 AI 연습과 친구 초대 온라인 1대1 아레나. 특수 능력과 무기 밸런스를 갖춘 PvP 베타.": "Practice against AI or invite a friend to an online 1v1 arena. A PvP beta with special abilities and balanced weapons.",
 "솔로 AI, 2인·4인 한 기기 대전! 동시 명령으로 영토를 점령하는 전략 게임.": "Conquer territory with simultaneous commands. Play against AI or with 2–4 players on one device.",
 "재료를 손질하고 섞고 가열해 음식을 완성하는 자유 요리 시뮬레이터.": "Prepare, mix, and heat ingredients in a free-form cooking simulator.",
 "화면의 지시에 맞춰 버튼을 누르는 솔로·멀티플레이 게임.": "Follow on-screen instructions and press buttons in solo or multiplayer games.",
 "가상 코인 미니게임과 UID 지갑·거래 내역·배경/이름 장식 상점을 제공하는 프로젝트.": "Virtual-coin minigames with a UID wallet, transaction history, and background and name decorations.",
 "친구와 같은 퀴즈 문제를 풀고 점수를 겨루는 실시간 대결 게임.": "Answer the same quiz questions as your friends and compete for points in real time.",
 "폭탄을 넘기며 제한 시간 안에 살아남는 멀티 게임.": "Pass the bomb and survive before time runs out in this multiplayer game.",
 "Wheel 시스템을 이용해 다른 플레이어와 대결하는 게임.": "Compete with other players using the Wheel system.",
 "혼자 반응속도를 측정하거나 5라운드 실시간 대결에 참여하는 게임.": "Test your reaction time alone or compete in a five-round live match.",
 "플레이어 중 스파이를 찾아내는 추리형 파티 게임.": "Find the spy among the players in this deduction party game.",
 "직접 클릭하거나 자동 생산을 업그레이드해 점수를 모으는 게임.": "Earn points by clicking and upgrading automatic production.",
 "주사위와 다양한 효과를 이용해 대결하는 게임.": "Compete using dice and a variety of effects.",
 "한 기기에서 여러 구슬을 굴려 순위를 겨루는 오프라인 레이스.": "Race multiple marbles on one device in an offline competition.",
 "보드 위에서 왕관을 차지하기 위해 경쟁하는 전략 게임.": "Compete to claim the crown on the board.",
 "최대 6명이 매 라운드 운명을 선택하고, 이전 행동에 따라 룰렛이 바뀌는 대전 게임.": "Up to six players choose their fate each round, with a wheel that changes based on earlier actions.",
 "장애물을 피하며 시간을 모으고 점수·콤보·이벤트·공격으로 겨루는 생존 게임.": "Dodge obstacles, collect time, and compete with scores, combos, events, and attacks.",
 "음악을 만들고 재생하고 직접 연주하는 프로젝트. 음악 플레이와 배틀 모드도 지원.": "Create, play, and perform music. Music play and battle modes are also available.",
 "음계 카드 보드게임을 튜토리얼로 배우고 AI 솔로 또는 실시간 방에서 플레이.": "Learn this musical-scale card game through a tutorial, then play against AI or in a live room.",
 "친구와 방 코드로 만나 라운드마다 행동을 선택하고 위험도와 점수를 조절하는 게임.": "Join friends by room code, choose actions each round, and manage risk and points.",
 "공용 금고를 탐험해 열쇠와 보물을 모으고, 나만의 금고를 성장시키는 게임.": "Explore a shared vault, collect keys and treasure, and grow your own vault.",
 "친구들과 점수를 걸고 7라운드 동안 운과 배짱을 겨루는 온라인 게임.": "Wager points with friends in a seven-round online game of luck and nerve.",
 "열기 →": "Open →",
 "1인": "Solo",
 "다인": "Multiplayer",
 "1인 · 다인": "Solo & multiplayer",
 "접기 ▲": "Collapse ▲",
 "펴기 ▼": "Expand ▼",
 "개발 상태": "Development status",
 "(추정)": "(estimate)",
 "🚧 일부 기능 공사중": "🚧 Some features under maintenance",
 "📌 고정됨": "📌 Pinned",
 "지갑·카드 거래의 Firebase 저장 기능 점검 중": "Wallet and card transaction saving is under maintenance",
 "리더보드 점수 등록·Rapid 서버 지갑 점검 중": "Leaderboard submissions and Rapid server wallet are under maintenance",
 "온라인 방·매칭 권한 점검 중": "Online room and matchmaking permissions are under maintenance",
 "일부 온라인 대전 연결 권한 점검 중": "Some online match connection permissions are under maintenance",
 "· 다른 기능은 이용할 수 있어요.": "· Other features remain available."
});
// Hub catalog English coverage, matched to current Korean descriptions.
Object.assign(lex,{
  "실제 FormRank 순위 변동을 가상 칩으로 예측하는 모의 투자 게임. 계정 연동·공식 리더보드 지원, 실제 돈과 무관합니다.": "A virtual-chip simulation based on actual FormRank changes, with account sync and an official leaderboard. No real money.",
  "Optical Chaos → Polyrhythm. 도움 없이 빠르게 풀면 다음 게임에서 목숨을 최대 2개 더 얻습니다.": "Optical Chaos → Polyrhythm. Solve quickly without hints to receive up to two extra lives in the next game.",
  "20종 차량으로 전면·후면·평행·사선 주차, 미로·타이밍·교통 장애물과 PARKING SHIFT 퍼즐에 도전하세요.": "Choose from 20 vehicles and tackle front, reverse, parallel and angled parking, mazes, timed traffic and PARKING SHIFT puzzles.",
  "23종 차량, 주차 55개, SHIFT 퍼즐 38개, 드리프트 10개, 자유 주차·무한 트랙과 커스텀 맵에 도전하세요.": "Choose from 23 vehicles and tackle 55 parking stages, 38 SHIFT puzzles, 10 drift courses, free parking, endless track driving and custom maps.",
  "실제 게임·학습 기록으로 8종 에너지와 개인 세계를 성장시키고 코어를 합성하세요. 공개 참여 순위는 서버 연동 베타.": "Grow your personal world and combine eight kinds of energy from game and learning records. A server-connected participation leaderboard is in beta.",
  "가상 서비스 7종에서 각 3개 독립 미션에 도전하고 FLAG와 CTF 포인트를 획득하세요. 총 21개 미션.": "Solve three independent missions in each of seven simulated services to earn flags and CTF points, 21 missions in all.",
  "여러 그럴듯한 답 중 출제자가 고른 가장 황당한 답을 맞히는 140문제 고난도 주관식 퀴즈.": "Guess the most absurd answer among plausible choices in 140 difficult free-response questions.",
  "반복되는 3D 공간의 이상현상을 찾아 탈출하는 비공포 관찰 게임.": "Find anomalies in a repeating 3D space in this non-horror observation game.",
  "두 글자씩 번갈아 대화하는 로컬·온라인 체험. 로컬 협동 미션 6종과 3인 참여 진행률을 지원합니다.": "Take turns exchanging two-character messages locally or online. Six local cooperation missions and three-player progress tracking.",
  "두 행성을 회전시키며 박자에 맞춰 착지하는 리듬게임. 6개 레벨과 연습 모드.": "Rotate two planets and land on the beat across six levels and a practice mode.",
  "회전하는 리듬과 타일을 타이밍에 맞춰 연주하는 리듬게임.": "Play a rhythm game using rotating beats and precisely timed tiles.",
  "자동 전진 리듬 플랫포머. 공식 12레벨, 연습 모드, 로컬 2인 플레이, 맵 에디터와 온라인 베타.": "An auto-scrolling rhythm platformer with 12 official levels, practice, local two-player play, a map editor and online beta.",
  "메시지를 시간에 맞춰 봉인하고 나중에 열어보는 타임캡슐.": "Seal a message and open it later at the chosen time.",
  "Formwheel UNITE FINALE 이벤트 페이지.": "The Formwheel UNITE FINALE event page.",
  "SECOL LAB에서 실험적인 기능을 만나보세요.": "Explore experimental features in SECOL LAB.",
  "플레이 기록과 탐험의 흔적을 모으는 패스포트.": "Collect play records and traces of your explorations in a passport.",
  "Formwheel의 기록과 영예를 살펴보는 명예의 전당.": "Explore Formwheel achievements and noteworthy records in the Hall of Fame.",
  "4레인에서 탭·홀드·플릭으로 연주하는 리듬게임. 오리지널 12곡과 EASY부터 IMPOSSIBLE까지 6단계 난이도를 즐겨보세요.": "Tap, hold and flick across four lanes, with 12 original tracks and six difficulties from EASY to IMPOSSIBLE.",
  "미로·음악·퀴즈 등 브라우저에서 나만의 작품을 만들고 Workshop의 창작 도구를 탐색하세요.": "Create mazes, music and quizzes in your browser and explore Workshop’s creation tools.",
  "한국어·영어 타자연습과 URL·Python·HTML·Java 코드 반복 입력! 직접 쓴 문장, 타수·정확도·최고 기록도 지원.": "Practice Korean, English, URLs and Python, HTML or Java code. Enter your own text and track speed, accuracy and records.",
  "노점에서 시작해 카페·공장·스카이 타워까지 키우는 도시 경영 게임! 자동 수익·광고·오프라인 수익·자동 저장 지원.": "Grow from a stall to cafés, factories and a city tower, with automatic income, ads, offline income and autosaving.",
  "규칙을 바꾸며 공장을 건설하고 컨베이어로 물품을 저장고까지 운반하는 자동화 샌드박스.": "Build factories and change rules to transport goods by conveyor in an automation sandbox.",
  "8초의 기억을 되감아 최대 네 개의 메아리와 스위치를 동시에 누르고 탈출하는 12스테이지 시간 퍼즐.": "Rewind eight seconds and cooperate with up to four echoes to solve 12 time puzzles.",
  "턴 기반 몬스터 추격과 예고 레이저를 피해 열쇠를 모아 탈출하는 30스테이지 전략 미로.": "A 30-stage turn-based tactical maze with chasing monsters, timed lasers, keys and exits.",
  "턴 기반 몬스터 추격·레이저를 피하는 30개 전략 미로, 보스 3개, 신호 유인 6개와 커스텀 맵 제작.": "Evade chasing monsters and lasers in 30 turn-based tactical mazes, 3 boss stages and 6 signal-decoy challenges, or create custom maps.",
  "30초마다 픽셀 한 칸! 모두가 함께 그리는 확장형 실시간 캔버스.": "Place one pixel every 30 seconds on a shared real-time canvas.",
  "Optical Chaos Chapter 4부터 거울과 광학 장치를 사용해 빛의 경로를 만드는 퍼즐에 도전하세요.": "Starting with Optical Chaos Chapter 4, use mirrors and optical devices to solve light-path puzzles.",
  "DAILY EXPERIMENTS: 날짜별 시드로 8종 규칙 미니게임과 5문제 믹스에 도전.": "DAILY EXPERIMENTS: eight rule-based minigames and five-question mixes from daily seeds.",
  "자유 코딩·기초 문제·블록 코딩으로 HTML, JavaScript, Python, C·C++·Java 등을 작성하고 실행 결과를 확인하세요. C·C++·Java 실행은 서버 상태에 따라 달라집니다.": "Write HTML, JavaScript, Python, C, C++ and Java in free coding, exercises and block coding. C, C++ and Java execution depends on server availability.",
  "Random Lab의 한국 시간 기준 오늘의 추천 게임과 탐험 미션을 확인하세요. 자동 완료·보상 지급은 아직 연결되지 않았어요.": "See Random Lab’s daily recommendations and exploration missions in Korean time. Automatic completion and reward distribution are not connected yet.",
  "글을 쓰고 검색하고 좋아요를 누르는 로컬 SNS 미리보기. 게시글은 이 브라우저에만 저장돼요.": "A local social-feed preview for writing, searching and liking posts. Posts stay in this browser.",
  "Formwheel의 실험 기능을 선택적으로 시험하는 BETA LAB.": "Try experimental Formwheel features selectively in BETA LAB.",
  "Rapid 2.0 경제 목표와 진행 계획을 확인하는 도구.": "Review Rapid 2.0 economic goals and progress plans.",
  "Party의 GAME FESTIVAL에서 모임 이벤트와 대회 진행 기능을 확인하세요.": "Find event and tournament management features in Party’s GAME FESTIVAL.",
  "온라인 파티 및 FORM ARENA 로컬 대회: 준비·종목 투표·팀전·라운드 결과.": "Online parties and local FORM ARENA tournaments: ready checks, event voting, team matches and round results.",
  "9×9 숫자 퍼즐에 도전! 난이도를 고르고 메모·힌트·타이머를 활용해 풀어보세요. 진행 상황은 자동 저장됩니다.": "Enjoy 9×9 Sudoku with difficulty selection, notes, hints, a timer and automatic progress saving.",
  "초·중·고 수학·과학·코딩·보안 학습과 Atom 118개 원소 학습실을 한곳에서.": "Elementary through high-school mathematics, science, coding and security learning, plus Atom’s 118-element lab.",
  "개인 그림·Whiteboard 협업·Animation 프레임 제작을 한곳에서. PNG·GIF·WebM 내보내기 지원.": "Personal drawing, Whiteboard collaboration and Animation frames in one place. Export PNG, GIF or WebM.",
  "5·10·20게임을 장르별로 중복 없이 뽑아 연속 도전! 완주 기록과 AQS 탐험 업적 연계.": "Draw 5, 10 or 20 distinct games by genre and complete consecutive challenges linked to AQS achievements.",
  "120초 동안 장애물을 피하며 살아남으세요! 5~10초마다 새로운 글리치가 등장하고 에너지 조각을 모을 수 있어요.": "Survive 120 seconds while avoiding obstacles, with new glitches every 5–10 seconds and collectible energy pieces.",
  "설문 제작·응답 확인·링크 공유와 Vote 실시간 투표 모드를 한곳에서.": "Create surveys, view responses, share links and use Vote’s live voting mode.",
  "퀴즈 제작·일반 플레이·8문제 배틀·클래식 Battle(1대1·팀전)을 한곳에서.": "Create and play quizzes, eight-question battles, and classic solo or team battles.",
  "계산기·타이머·인수분해·텍스트 정렬·자리 배치와 미션 ALARM·Decode까지 생활 도구 통합.": "Everyday tools including calculators, timers, factorization, text sorting, seating, ALARM and Decode.",
  "개선 체크리스트·IMPACT MAP 파일 영향도 확인·FORK LAB 로컬 A/B 실험을 한곳에서.": "Improvement checklists, IMPACT MAP for file impact, and local A/B experiments with FORK LAB.",
  "초대 코드를 공유해 친구들과 비공개 실시간 채팅. 기존 공개 채팅·관리자 기능은 점검 중입니다.": "Invite friends to private real-time chat by code. Existing public chat and admin features remain under review.",
  "AI 대화·기억 실험 및 PROMPT의 브라우저 규칙 기반 프롬프트 개선과 요청 생성.": "AI conversation and memory experiments, plus browser-rule-based PROMPT improvement and request creation.",
  "업적·퀘스트·시크릿·주간 탐험과 Spotlight 일일 추천·PROJECT RUSH 15개 탐험 미션 통합.": "Achievements, quests, secrets, weekly exploration, Spotlight daily discovery and 15 PROJECT RUSH missions.",
  "친구와 온라인으로 단어를 추리하고 스파이를 찾는 친선 파티 게임.": "An online friendly party game where friends infer the word and identify the spy.",
  "주사위 속성 대결과 별개로 정육면체·공간 도형 학습 퍼즐 12문제를 제공합니다.": "Alongside dice battles, solve 12 cube and spatial-geometry learning puzzles.",
  "여러 구슬의 오프라인 레이스. 참가자 그룹 미리보기, 입력 제한 안내, 커스텀 맵을 지원합니다.": "Offline marble races with group previews, input-limit guidance and custom maps.",
  "최대 6명이 운명을 선택하는 친선 룰렛 대전. 오프라인 연습도 가능하며 공식 순위는 갱신하지 않습니다.": "A friendly roulette game for up to six players, with offline practice and no official ranking updates.",
  "음악 제작·재생·플레이·배틀과 LOOP STUDIO의 32개 리듬 박스·스텝 편곡을 한곳에서.": "Create, play, perform and battle with music, and arrange 32 rhythm boxes and steps in LOOP STUDIO.",
  "음계 카드 보드게임과 AI 솔로, 음계 퀴즈 및 두 음의 높낮이를 비교하는 청음 연습.": "Note-card board games, AI solo play, music-note quizzes and ear training comparing two pitches.",
  "친구와 라운드마다 행동을 선택하는 전략 게임. 오프라인 연습에서 행동별 예상 결과를 비교할 수 있습니다.": "Choose actions with friends each round. Offline practice compares possible outcomes.",
  "공용 금고 탐험 및 성장과 별개로 단서 기반 오프라인 논리 퍼즐 10문제를 제공합니다.": "Shared vault exploration and progression, plus 10 independent offline deduction puzzles.",
  "봇과 카드 족보를 연습하는 무료 카드 시뮬레이션. 실제 돈이나 구매 기능 없이 연습용 포인트만 사용합니다.": "Practice card hand rankings with bots in a free card simulation. Only practice points, no purchases or real money.",
  "약 1분 체험": "About 1 min",
  "약 5분 체험": "About 5 min",
  "10분+ 여유롭게": "10+ min",
  "자유 이용": "Flexible",
  "시간 미분류": "Time not classified",
  "전체 예상 시간": "Any estimated duration",
  "글자 대비 자동 확인": "Automatic text contrast check",
  "📊 A21 방문 행동 분석": "📊 A21 visitor activity"
});
Object.assign(lex,{"Optical Chaos와 Polyrhythm부터 GRID·DUAL ORBIT·FORM PARKING까지 2~5게임 연계 도전. 이전 게임 성과로 다음 코스 난이도를 낮춥니다.":"Chain 2–5 games, from Optical Chaos and Polyrhythm to GRID, DUAL ORBIT, and FORM PARKING. Better performance makes the next course easier."});
// Current catalog descriptions: exact Korean-to-English text pairs.
Object.assign(lex, {
  "숫자 4자리 그룹 코드로 친구 1명과 연결해 15개 지원 프로젝트를 플레이하세요. 그룹을 열어 둔 조원은 방장이 게임으로 이동하면 자동 참가합니다. 로그인 친구 초대도 지원하는 베타 기능입니다.": "Use a 4-digit group code to connect with one friend and play 15 supported projects. A member who keeps the group open automatically joins when the host enters a game. Signed-in friend invitations are also supported in beta.",
  "단어와 만일 조건 블록으로 법칙을 조립하는 공식 32단계 퍼즐입니다. 혼자 풀거나 4자리 방 코드로 개정·이동·클리어 기록을 경쟁하세요.": "Build laws in 32 official word and conditional-block puzzles. Play solo or compete by revisions, moves, and finish order with a four-digit room code.",
  "단어와 만일 조건 블록으로 법칙을 조립하는 공식 16단계 퍼즐입니다. 혼자 풀거나 FORM GROUP에서 같은 퍼즐로 경쟁하세요.": "Build laws with word and conditional blocks in 16 official puzzles. Solve them solo or race on the same puzzle in FORM GROUP.",
  "단어와 만일 조건 블록으로 법칙을 조립하는 공식 16단계 퍼즐입니다. 개정 횟수 안에서 위험한 법칙을 피해 보세요.": "Build laws with word and conditional blocks throughout sixteen official puzzles. Avoid harmful rules within a limited number of revisions.",
  "8초를 되감아 과거의 나와 협력하는 12단계 퍼즐. 메아리로 스위치를 누르고 문을 열어 탈출하세요.": "Rewind eight seconds and cooperate with your past selves in 12 puzzles. Use echoes to press switches and open the exit.",
  "실시간 8초를 되감아 과거의 나와 협력하는 12단계 고난도 퍼즐. 혼자 풀거나 FORM GROUP에서 같은 스테이지로 경쟁하세요.": "Rewind eight real-time seconds and cooperate with past selves in 12 difficult puzzles. Play solo or race on the same stage in FORM GROUP.",
  "실시간 8초를 되감아 과거의 나와 협력하는 12단계 고난도 퍼즐. 레이저·발판·시간의 문을 돌파하세요.": "Rewind eight real-time seconds and cooperate with your past selves in 12 difficult puzzles. Master lasers, moving floors and timed gates.",
  "실제 FormRank 순위로 가상 칩을 투자하거나 프로젝트 경매에 참여하세요. 일일 보너스와 계정 연동을 지원하며 실제 돈은 사용하지 않습니다.": "Invest virtual chips using actual FormRank rankings or join project auctions. Daily bonuses and account sync are supported; no real money.",
  "실제 FormRank 순위를 이용해 가상 칩으로 모의 투자하세요. 보유 종목·대출·일일 보너스와 계정 연동을 지원하며 실제 돈은 사용하지 않습니다.": "Simulate investing virtual chips using actual FormRank rankings. Track holdings, loans and daily bonuses with account sync; no real money.",
  "2~5개 게임을 연속으로 도전하세요. 앞 게임의 성과로 다음 게임의 목숨이나 난이도가 달라지는 연계 도전입니다.": "Link two to five games in a challenge where performance changes the lives or difficulty of the next game.",
  "23종 차량으로 일반 주차 55개, SHIFT 38개, 드리프트 10개에 도전하세요. 무한 트랙·자유 주차·커스텀 맵·실시간 멀티플레이도 지원합니다.": "Drive 23 vehicles in 55 parking stages, 38 SHIFT puzzles and 10 drift courses, plus endless track, free parking, custom maps and real-time multiplayer.",
  "23종 차량으로 일반 주차 55개, SHIFT 38개, 드리프트 10개를 도전하세요. 무한 트랙·자유 주차·커스텀 맵도 즐길 수 있습니다.": "Drive 23 vehicles through 55 parking stages, 38 SHIFT puzzles and 10 drift courses, plus endless track, free parking and custom maps.",
  "게임·학습 성과로 8종 에너지를 모으고 코어를 합성해 나만의 세계와 8개 구역을 성장시키세요. 개인 기록 기반이며 공개 순위는 베타입니다.": "Collect eight energies from games and learning, combine cores, and grow your world and its eight areas. Personal records drive progress; public rankings are in beta.",
  "실제 서비스와 연결되지 않는 가상 웹사이트 7곳에서 21개 교육용 미션을 해결하고 FLAG와 CTF 포인트를 획득하세요.": "Solve 21 educational missions across seven simulated websites to earn flags and CTF points, without accessing real services.",
  "사진·시계·도형·말장난 등 140개의 주관식 문제에서 상식적인 답 대신 출제자가 고른 황당한 답을 찾아보세요.": "Find the creator's absurd answer instead of the obvious one in 140 free-response questions involving photos, clocks, shapes and wordplay.",
  "반복되는 3D 공간을 자세히 살펴 달라진 점을 찾고 올바른 길을 선택하는 비공포 탈출 게임입니다.": "Observe repeating 3D spaces, spot anomalies and choose the right path in a non-horror escape game.",
  "문장을 브라우저에서 직접 다듬거나 외부 AI에 붙여넣을 최적화 요청을 생성하는 도구입니다.": "Refine prompts locally in your browser or generate optimization requests to paste into an external AI.",
  "정확히 두 글자씩 번갈아 대화하는 게임. 한 기기에서 역할을 바꾸거나 온라인 방 코드로 친구와 협동 미션을 즐기세요.": "Take turns speaking exactly two characters. Switch roles locally or use an online room code for cooperative missions with friends.",
  "두 행성을 회전시키며 박자에 맞춰 타일을 밟는 리듬 게임. 다양한 레벨·연습 모드와 온라인 레이스를 지원합니다.": "Rotate two planets and land on the beat. Play different levels, practice modes and online races.",
  "두 행성을 회전시키며 음악의 박자에 맞춰 타일을 밟는 리듬 게임. 다양한 레벨과 연습 모드에 도전하세요.": "Rotate two planets and step onto tiles in time with the music across a range of levels and practice modes.",
  "서로 다른 박자의 32개 리듬 박스를 켜고 끄며 반복 음악을 만들고 독립 트랙·스텝 편곡으로 확장하세요.": "Switch 32 rhythmic boxes on and off to build repeating music, then arrange independent tracks and steps.",
  "회전하는 아이콘이 목표 타일에 닿는 순간 입력하는 리듬 게임. 랜덤·공식 맵·맵 제작을 지원합니다.": "Time your input as the rotating icon reaches the target tile, with random mode, official maps and custom map creation.",
  "자동으로 전진하는 캐릭터를 점프시켜 장애물을 넘으세요. 공식 레벨 12개·연습·로컬 2인·맵 제작과 온라인 베타를 지원합니다.": "Jump obstacles as the character runs automatically. Includes 12 official levels, practice, local two-player, map editing and online beta.",
  "자동으로 전진하는 캐릭터를 점프시켜 장애물을 넘으세요. 공식 레벨·연습·로컬 2인·맵 제작과 온라인 베타를 지원합니다.": "Jump over obstacles in an auto-scrolling platformer, with official levels, practice, local two-player play, a map editor and online beta.",
  "미래에 열어볼 메시지를 작성하고 개봉 시간을 정해 보관하는 타임캡슐입니다.": "Write a message, choose an opening time and seal it for your future self.",
  "두 가지 개선 아이디어를 A/B 실험으로 비교해 결과를 살피는 실험 도구입니다.": "Compare two improvement ideas in an A/B experiment and review the results.",
  "프로젝트·파일 사이의 연관성과 변경 영향을 지도로 살펴보는 분석 도구입니다.": "Explore project and file relationships and the effects of changes in a visual map.",
  "폼휠 곳곳을 방문하며 15개 탐험 미션과 비밀 퀴즈를 해결하는 연계 모험입니다.": "Explore Formwheel through 15 missions and secret quizzes.",
  "시즌 2를 마무리하며 다섯 서비스를 탐험하는 이벤트. 진행과 기념 완주증은 이 브라우저에만 저장됩니다.": "Explore five services in the season two finale. Progress and the commemorative certificate stay in this browser.",
  "일곱 가지 랜덤 현상, 차원 탐험, 암호 퍼즐과 시간 정지 등 기기 내부에서 진행되는 비밀 연구소입니다.": "A secret lab with seven random phenomena, dimension exploration, code puzzles and time-stop experiments that run locally.",
  "프로필을 꾸미고 대표 업적·배지와 탐험 기록을 모으는 공간입니다. 로그인 시 프로필 동기화를 지원합니다.": "Customize your profile and collect featured achievements, badges and exploration records. Sign in to sync your profile.",
  "폼휠의 기록 보유자·개척자·공헌자 및 FORM AWARDS 수상 기록을 찾아보는 공식 기록 보관소입니다.": "Browse Formwheel record holders, pioneers, contributors and FORM AWARDS winners.",
  "4레인에서 탭·홀드·플릭·슬라이드로 곡을 연주하고 난이도를 선택해 도전하는 리듬 게임입니다.": "Perform songs across four lanes using taps, holds, flicks and slides, with selectable difficulty.",
  "미로·음악·퍼즐 등 창작 도구를 모은 작업실. Maker Studio에서 작품을 만들고 Creator Gallery에서 다른 작품을 탐색하세요.": "A workshop of creative tools for mazes, music and puzzles. Build in Maker Studio and discover creations in Creator Gallery.",
  "한글·영어 문장, 속담, URL, 여러 프로그래밍 코드와 직접 입력한 글로 타수와 정확도를 연습하세요.": "Practice speed and accuracy with Korean and English sentences, proverbs, URLs, programming code and your own text.",
  "빈 땅에 사업장을 배치하고 인접 업종·업그레이드·부지 확장으로 도시 수익을 키우는 경영 게임입니다.": "Build a city economy by placing businesses, exploiting adjacency, upgrading facilities and expanding land.",
  "채굴기·제련기·발전기·컨베이어를 배치해 자원을 생산하고 운송하는 공장 자동화 시뮬레이터입니다.": "Place miners, smelters, power generators and conveyors to automate factory production and resource transport.",
  "턴마다 이동하며 센티널과 레이저를 피해 탈출하세요. 캠페인 30개·보스 3개·신호 유인 6개·맵 제작과 FORM GROUP 퍼즐 경쟁을 지원합니다.": "Move turn by turn to evade sentinels and lasers. Includes 30 campaign, 3 boss and 6 decoy challenges, map creation and FORM GROUP puzzle racing.",
  "턴마다 이동하며 센티널과 레이저를 피해 열쇠와 게이트를 공략하세요. 캠페인 30개·보스 3개·신호 유인 6개와 맵 제작을 지원합니다.": "Move turn by turn to evade sentinels and lasers and unlock gates. Includes 30 campaign, 3 boss and 6 decoy challenges, plus map editing.",
  "30초마다 한 픽셀씩 배치해 여러 이용자와 거대한 그림을 함께 만드는 온라인 캔버스입니다.": "Place one pixel every 30 seconds to build a large shared image on an online canvas.",
  "118개 원소의 주기율표와 전자껍질 모형을 살피고 원소 비교·퀴즈·복습으로 과학을 학습하세요.": "Explore 118 elements and electron-shell models, compare elements, take quizzes and review science concepts.",
  "거울·프리즘 등 광학 장치를 조절해 빛을 목표에 보내세요. 혼자 풀거나 FORM GROUP에서 같은 퍼즐로 경쟁할 수 있습니다.": "Adjust optical devices such as mirrors and prisms to guide light to its target. Solve solo or race on the same puzzle in FORM GROUP.",
  "거울·프리즘 등 광학 장치의 각도를 조절해 빛을 목표 지점에 보내는 퍼즐입니다.": "Adjust mirrors, prisms and other optical devices to guide light to its target in a puzzle.",
  "알람과 함께 게임 미션을 설정하고 체험하세요. 페이지가 열린 상태에서 작동하며 백그라운드 알람은 보장되지 않습니다.": "Set an alarm with a game mission and try it out. Works while the page is open; background alarms are not guaranteed.",
  "날짜별 8종 규칙 미니게임·5문제 믹스와 DAILY CHALLENGE의 일일 추천 및 탐험 미션을 즐기세요.": "Enjoy eight daily seeded minigames, five-question mixes, and DAILY CHALLENGE recommendations and exploration missions.",
  "자유 코딩·기초 문제·블록 코딩으로 HTML·JavaScript·Python·C·C++·Java 등을 작성하고 실행하세요. 일부 언어는 서버 연결이 필요합니다.": "Write and run HTML, JavaScript, Python, C, C++ and Java in free coding, exercises and block coding. Some languages require a server connection.",
  "한국 시간 기준 매일 추천 프로젝트와 탐험 미션을 확인하는 Random Lab의 일일 도전 공간입니다. 자동 완료·보상은 미연동입니다.": "Random Lab's daily challenges feature recommendations and exploration missions based on Korean time. Automatic completion and rewards are not connected.",
  "글 작성·검색·좋아요 기능을 체험하는 소셜 피드입니다. 게시물은 다른 사람에게 전송되지 않고 이 브라우저에만 저장됩니다.": "A social-feed preview for writing, searching and liking posts. Posts stay in this browser and are not sent to others.",
  "기본적으로 꺼져 있는 8개의 실험 모듈을 선택적으로 체험하는 연구실입니다. 연결되지 않은 기능은 실제 서비스에 영향을 주지 않습니다.": "Try eight experimental modules that are off by default. Unconnected features do not affect the live service.",
  "목표로 삼을 꾸미기 상품을 찜하고 가상 재화 Rapid의 달성도를 확인하세요. 실제 구매는 기존 Rapid 상점에서 진행합니다.": "Save cosmetic items as goals and track progress in Rapid virtual currency. Purchases take place in the existing Rapid shop.",
  "Party의 연속 게임 도전 모드에서 여러 게임을 차례로 즐기고 진행 결과를 관리하세요.": "Play a series of games and track your progress in Party’s Game Festival mode.",
  "온라인 파티, FORM ARENA 종목 투표·팀전과 GAME FESTIVAL 연속 게임 도전을 한곳에서 즐기세요.": "Enjoy online parties, FORM ARENA event voting and team matches, and GAME FESTIVAL consecutive challenges in one place.",
  "일반 9×9 스도쿠와 두 판을 연결하는 TWIN GRID에 도전하세요. 난이도·메모·힌트·타이머·자동 저장을 지원합니다.": "Try regular 9×9 Sudoku or the connected two-board TWIN GRID, with difficulty, notes, hints, a timer and autosaving.",
  "일정과 기념일을 달력에 기록하고 공유 코드로 전달하며 폼휠 이벤트를 확인하세요.": "Record dates and anniversaries in a calendar, share them by code and browse Formwheel events.",
  "초·중·고 수학·과학·코딩·보안을 학습하고 Atom의 118개 원소 학습실을 탐색하세요.": "Study school-level math, science, coding and security, and explore Atom's 118-element lab.",
  "축구와 농구에서 슛·킥·점프를 조작해 CPU 또는 같은 기기의 친구와 대결하세요.": "Shoot, kick and jump in soccer and basketball against a CPU or a friend on the same device.",
  "체스·바둑·오목·오델로·16점 게임·울트라 틱택토 등 11가지 모드를 로컬, AI 봇 또는 온라인 방에서 즐기세요.": "Play 11 modes including chess, Go, Gomoku, Othello, 16 Dots and Ultra Tic-Tac-Toe locally, against AI or in online rooms.",
  "친구와 같은 답을 고르는 6라운드 텔레파시 파티 게임. 한 기기 또는 온라인 방 코드로 참여하세요.": "Choose matching answers with friends in a six-round telepathy party game, locally or via an online room code.",
  "혼자 낙서를 연습하거나 문장과 그림을 번갈아 전달하는 2~8인 온라인 릴레이에 참여하세요.": "Practice drawing solo or join a 2–8 player online relay alternating sentences and pictures.",
  "문장과 그림을 번갈아 전달하고 완성된 앨범을 확인하는 낙서 릴레이. 2~8인 방 코드를 지원합니다.": "Pass drawings and sentences in a relay and reveal the finished album. Supports room codes for two to eight players.",
  "친구와 공동 캔버스에 그림을 그리는 협업 도구입니다. 방 코드·초대 링크 및 그림 저장을 제공합니다.": "Draw together on a shared canvas using room codes and invite links, with saving support.",
  "혼자 그림을 그리거나 Whiteboard로 협업하고 Animation 프레임을 제작하세요. PNG·GIF·WebM 내보내기를 지원합니다.": "Draw on your own, collaborate in Whiteboard or create Animation frames, with PNG, GIF and WebM export.",
  "프레임과 타임라인에 그림을 배치해 움직이는 작품을 만들고 GIF나 WebM으로 내보내세요.": "Arrange drawings on frames and a timeline to create animations and export GIF or WebM.",
  "장르를 고르고 중복 없이 뽑힌 5·10·20개 게임을 연속으로 체험하세요. 완주 기록은 AQS와 연계됩니다.": "Choose a genre and play five, ten or twenty distinct random games consecutively, with completion records linked to AQS.",
  "120초 동안 변하는 규칙과 장애물을 피해 에너지 조각을 모으세요. SIGNAL HACK 기억 퍼즐도 지원합니다.": "Survive 120 seconds of changing rules and obstacles while collecting energy fragments, or try the SIGNAL HACK memory puzzle.",
  "함정과 방해 봇을 피해 미로에서 탈출하세요. 한 기기 2인 대전과 FORM GROUP 미로 레이스도 지원합니다.": "Escape mazes while dodging traps and bots, play local two-player battles, or race in FORM GROUP.",
  "함정과 방해 봇을 피해 미로에서 탈출하세요. 한 기기에서 미로를 조작하는 2인 대전도 가능합니다.": "Escape mazes while dodging traps and disruptive bots, or play local two-player maze battles.",
  "설문 질문을 만들고 게시해 링크로 응답을 수집·확인하세요. 응답 돌림판 제작과 실시간 Vote도 지원합니다.": "Create and publish surveys, collect responses by link, and use response wheels and live Vote.",
  "항목을 입력하고 돌림판을 회전시켜 무작위로 추첨하세요. 당첨 기록·링크 공유와 Wheel Battle 대결 모드를 지원합니다.": "Enter options and spin the wheel for a random draw, with winner history, link sharing and Wheel Battle mode.",
  "퀴즈를 제작하거나 직접 풀고, 8문제 대결과 클래식 Battle의 1대1·팀전으로 친구와 경쟁하세요.": "Create or answer quizzes, then challenge friends in eight-question matches or classic Battle solo and team contests.",
  "ROT13·Base64·HTML·진법 등 여러 형식으로 문자열을 변환하고 원래 표현으로 복원하세요.": "Convert text to and from ROT13, Base64, HTML and number bases.",
  "영상과 사진·텍스트·스티커를 편집하고 음악·전환·효과를 적용하세요. 썸네일과 포스터 제작도 지원합니다.": "Edit videos, photos, text and stickers, add music, transitions and effects, or create thumbnails and posters.",
  "계산기·타이머·인수분해·텍스트 정렬·자리 배치와 Decode·미션 ALARM을 한곳에서 이용하세요.": "Use calculators, timers, factorization, text sorting, seating, Decode and mission ALARM in one place.",
  "투표방을 만들고 친구와 투표하며 실시간 결과를 확인하는 Form의 투표 기능입니다.": "Create voting rooms, vote with friends and view live results in Form's voting feature.",
  "개선 작업을 개인·공유 체크리스트로 관리하고 IMPACT MAP으로 변경 영향을 살피며 FORK LAB에서 A/B 실험을 비교하세요.": "Manage improvements in personal or shared checklists, explore change impact in IMPACT MAP, and compare A/B experiments in FORK LAB.",
  "개선 작업을 체크리스트로 관리하고 IMPACT MAP으로 변경 영향을 살피며 FORK LAB에서 A/B 실험을 비교하세요.": "Manage improvement checklists, inspect change impact using IMPACT MAP and compare A/B experiments in FORK LAB.",
  "날짜별로 일기와 기분을 기록하고 검색·백업하는 개인 기록 공간입니다.": "Keep a dated journal with mood tracking, search and backup.",
  "초대 코드로 친구와 비공개 실시간 대화를 나누세요. 기존 공개 채팅·관리자 기능은 점검 중입니다.": "Chat privately in real time with friends by invite code. Existing public chat and administration features are under review.",
  "대화·기억 기능을 실험하고 PROMPT로 브라우저에서 문장을 개선하거나 외부 AI용 요청을 만들어 보세요.": "Experiment with conversation and memory, then use PROMPT to refine text locally or create external AI requests.",
  "폼휠 관련 정보를 문서로 탐색하고 편집 요청을 제출할 수 있는 공식 위키입니다.": "Browse Formwheel documentation and submit editing requests in the official wiki.",
  "업적과 퀘스트·시크릿을 발견하고 주간 탐험, Spotlight 추천과 PROJECT RUSH의 15개 미션에 도전하세요.": "Discover achievements, quests and secrets, with weekly exploration, Spotlight recommendations and 15 PROJECT RUSH missions.",
  "폼휠의 오늘 추천 프로젝트와 함께 도전할 일일 미션을 발견하는 공간입니다.": "Discover today's recommended Formwheel projects and daily missions.",
  "폼휠 세계관에 등장하는 이야기를 따라 진행하는 스토리 게임입니다.": "Follow stories set in the Formwheel universe.",
  "솔로 AI 연습 또는 친구 초대 온라인 1대1 아레나에서 특수 능력을 활용해 대결하는 베타 게임입니다.": "Battle in solo AI practice or invited online one-on-one arena matches using special abilities in this beta game.",
  "각자 비밀리에 명령을 선택한 뒤 동시에 결과를 처리하는 영토 점령 전략 게임. AI·2인·4인 로컬 및 온라인 모드를 제공합니다.": "Choose secret commands that resolve simultaneously in a territory strategy game, with AI and two- or four-player local and online modes.",
  "재료를 손질하고 섞고 가열하는 자유 요리와 DINNER RUSH 주문 조리, 요리 배틀을 즐길 수 있는 시뮬레이터입니다.": "A cooking simulator with free-form preparation, DINNER RUSH order service and cooking battles.",
  "친구와 같은 퀴즈를 풀며 점수를 겨루는 Quiz의 실시간 대결 기능입니다.": "Compete with friends by answering the same questions in Quiz's real-time battle feature.",
  "10~30초의 보이지 않는 제한 시간 안에 폭탄을 친구에게 넘기며 살아남는 실시간 멀티플레이 게임입니다.": "Pass a bomb among friends and survive an unseen 10–30-second timer in a real-time multiplayer game.",
  "돌림판 시스템으로 다른 플레이어와 결과를 겨루는 대결 게임입니다.": "Compete with other players using a spinning-wheel system.",
  "GO 신호에 화면을 눌러 반응속도를 측정하세요. 솔로 3·5·10라운드와 온라인 5라운드 대결을 지원합니다.": "Tap when GO appears to measure reaction time. Includes 3, 5 or 10 solo rounds and online 5-round battles.",
  "GO 신호가 나타나면 최대한 빠르게 화면을 눌러 반응속도를 측정하세요. 여러 라운드의 개인 도전과 대결 모드를 지원합니다.": "React as quickly as possible to the GO signal to measure reaction time, in multi-round solo challenges or battle mode.",
  "단어와 질문을 추리하며 숨은 스파이를 찾아내세요. 온라인 방과 3~10인 한 기기 파티 모드를 지원합니다.": "Deduce the hidden spy using words and questions, in online rooms or local parties of three to ten players.",
  "시즌 2에서 직접 클릭하고 클릭 파워·자동 생산을 강화해 점수를 쌓으세요. 이전 시즌 기록도 확인할 수 있습니다.": "Click and upgrade power and automatic production in Season 2, with access to previous season records.",
  "10가지 속성 주사위로 최대 5라운드 대결을 즐기고 별도의 공간 도형 논리 퍼즐 12개에 도전하세요.": "Battle for up to five rounds with ten elemental dice types, or solve 12 separate spatial logic puzzles.",
  "여러 구슬이 코스를 달리는 오프라인 레이스. 참가자 그룹을 설정하고 커스텀 맵도 이용하세요.": "Watch multiple marbles race offline. Set up participant groups and use custom maps.",
  "격자 보드에서 이동해 왕관을 획득·탈취하세요. 점수 모드와 최종 왕관 보유자가 승리하는 탈취 모드를 제공합니다.": "Move across a grid to claim or steal the crown, in score mode or a mode where the final crown holder wins.",
  "최대 6명의 선택이 다음 돌림판에 영향을 미치는 6라운드 운명 게임. 오프라인 연습이 가능하며 공식 순위는 갱신하지 않습니다.": "A six-round fate game for up to six players, where choices affect the next wheel. Offline practice is available; official rankings are unchanged.",
  "장애물을 피하고 모래시계를 모아 남은 시간을 늘리세요. 솔로 생존과 실시간 배틀을 지원합니다.": "Dodge obstacles and collect hourglasses to extend your time in solo survival or real-time battle.",
  "음악을 만들고 재생·연주하며 LOOP STUDIO의 32개 리듬 박스와 스텝 편곡으로 곡을 완성하세요.": "Create, play and perform music, then arrange tracks with LOOP STUDIO's 32 rhythm boxes and step editor.",
  "음계 카드로 전략을 겨루는 보드게임입니다. AI 솔로, 음계 퀴즈와 음높이 청음 연습도 지원합니다.": "A strategic note-card board game, with AI solo play, note quizzes and pitch-comparison ear training.",
  "점수와 위험도를 조절하는 라운드제 전략 게임. 친구와 대결하거나 오프라인에서 10라운드 전략을 연습하세요.": "Manage score and risk in a round-based strategy game. Compete with friends or practice ten rounds offline.",
  "공용 금고에서 열쇠와 보물을 모아 개인 금고를 성장시키세요. 별도의 세 자리 숫자 추리 퍼즐 10개도 제공합니다.": "Explore a shared vault for keys and treasure to grow your own vault, or solve ten separate three-digit deduction puzzles.",
  "7라운드 동안 방 안의 가상 점수로 위험과 보상을 겨루거나 경로 전략 퍼즐을 풀어 보세요. 실제 돈과 환전 기능은 없습니다.": "Compete for risk and rewards with virtual points across seven rounds or solve route strategy puzzles. No real money or cash-out.",
  "7라운드 동안 방 안의 가상 점수로 위험과 보상 사이의 선택을 겨루는 친선 게임입니다. 실제 돈과 환전 기능은 없습니다.": "Compete in seven rounds of risk-and-reward choices using room-only virtual points. No real money or cash-out.",
  "가상의 봇과 일반·변형·혼돈 카드 규칙을 체험하는 무료 1대1 시뮬레이션. 실제 돈이나 구매 기능 없이 연습용 칩만 사용합니다.": "Try standard, variant and chaos card rules against fictional bots in a free one-on-one simulation. Practice chips only, no purchases or real money."
});
const extra={"설정":["Settings","Ajustes","Paramètres","Einstellungen","Configurações"],"⚙️ 설정":["⚙️ Settings","⚙️ Ajustes","⚙️ Paramètres","⚙️ Einstellungen","⚙️ Configurações"],"일반":["General","General","Général","Allgemein","Geral"],"화면":["Display","Pantalla","Affichage","Anzeige","Tela"],"편의":["Preferences","Preferencias","Préférences","Komfort","Preferências"],"데이터":["Data","Datos","Données","Daten","Dados"],"고급":["Advanced","Avanzado","Avancé","Erweitert","Avançado"],"🌐 언어":["🌐 Language","🌐 Idioma","🌐 Langue","🌐 Sprache","🌐 Idioma"],"홈":["Home","Inicio","Accueil","Startseite","Início"],"게임":["Games","Juegos","Jeux","Spiele","Jogos"],"창작":["Create","Crear","Créer","Kreativ","Criar"],"도구":["Tools","Herramientas","Outils","Werkzeuge","Ferramentas"],"이벤트":["Events","Eventos","Événements","Events","Eventos"],"전체":["All","Todo","Tout","Alle","Todos"],"설치 없는 무료 게임과 창작":["Free games and creation without installation","Juegos gratis y creación sin instalación","Jeux gratuits et création sans installation","Kostenlose Spiele und Kreativität ohne Installation","Jogos grátis e criação sem instalação"],"열기 →":["Open →","Abrir →","Ouvrir →","Öffnen →","Abrir →"],"온라인":["Online","En línea","En ligne","Online","Online"],"오프라인":["Offline","Sin conexión","Hors ligne","Offline","Offline"],"쉬움":["Easy","Fácil","Facile","Einfach","Fácil"],"보통":["Normal","Normal","Normal","Normal","Normal"],"어려움":["Hard","Difícil","Difficile","Schwer","Difícil"],"취소":["Cancel","Cancelar","Annuler","Abbrechen","Cancelar"],"로그아웃":["Sign out","Cerrar sesión","Déconnexion","Abmelden","Sair"]};
// FORM CHOICE TRAY uses the same human-readable catalogue fields.
Object.assign(extra,{
 "프로젝트 비교":["Compare projects","Comparar proyectos","Comparer les projets","Projekte vergleichen","Comparar projetos"],
 "카드에서 2~3개를 선택해 비교하세요.":["Select 2–3 project cards to compare.","Selecciona 2–3 tarjetas para comparar.","Sélectionnez 2 à 3 cartes à comparer.","Wähle 2–3 Projektkarten zum Vergleichen.","Selecione 2–3 cartões para comparar."],
 "비교 열기":["Open comparison","Ver comparación","Voir la comparaison","Vergleich öffnen","Abrir comparação"],
 "비교":["Compare","Comparar","Comparer","Vergleichen","Comparar"],
 "✓ 선택됨":["✓ Selected","✓ Seleccionado","✓ Sélectionné","✓ Ausgewählt","✓ Selecionado"],
 "비교 선택":["Select for comparison","Seleccionar para comparar","Sélectionner pour comparer","Zum Vergleich wählen","Selecionar para comparar"],
 "비교 선택 해제":["Remove from comparison","Quitar de la comparación","Retirer de la comparaison","Aus Vergleich entfernen","Remover da comparação"],
 "전체 해제":["Clear all","Quitar todo","Tout effacer","Alle entfernen","Limpar tudo"],
 "최대 3개":["Max 3","Máx. 3","Max. 3","Max. 3","Máx. 3"],
 "최대 3개까지 선택할 수 있습니다.":["Select up to 3 projects.","Selecciona hasta 3 proyectos.","Sélectionnez jusqu’à 3 projets.","Wähle bis zu 3 Projekte.","Selecione até 3 projetos."],
 "최대 3개 선택됨":["3 projects selected","3 proyectos seleccionados","3 projets sélectionnés","3 Projekte ausgewählt","3 projetos selecionados"],
 "비교 목록 변경됨":["Comparison selection updated","Selección actualizada","Sélection mise à jour","Auswahl aktualisiert","Seleção atualizada"],
 "닫기":["Close","Cerrar","Fermer","Schließen","Fechar"],
 "종류":["Category","Categoría","Catégorie","Kategorie","Categoria"],
 "인원":["Players","Jugadores","Joueurs","Spieler","Jogadores"],
 "연결":["Connection","Conexión","Connexion","Verbindung","Conexão"],
 "난이도":["Difficulty","Dificultad","Difficulté","Schwierigkeit","Dificuldade"],
 "예상 시간":["Estimated time","Tiempo estimado","Durée estimée","Geschätzte Zeit","Tempo estimado"],
 "조작":["Controls","Controles","Commandes","Steuerung","Controles"],
 "미분류":["Not classified","Sin clasificar","Non classé","Nicht klassifiziert","Não classificado"],
 "공통 기능 · 베타":["Common feature · Beta","Función común · Beta","Fonction commune · Bêta","Gemeinsame Funktion · Beta","Função comum · Beta"],
 "1인":["Solo","Individual","Solo","Einzelspieler","Solo"],
 "다인":["Multiplayer","Multijugador","Multijoueur","Mehrspieler","Multijogador"],
 "1인 · 다인":["Solo & multiplayer","Individual y multijugador","Solo et multijoueur","Einzel- und Mehrspieler","Solo e multijogador"],
 "온라인 · 오프라인":["Online & offline","En línea y sin conexión","En ligne et hors ligne","Online und offline","Online e offline"],
 "약 1분 체험":["About 1 min","Aprox. 1 min","Environ 1 min","Ca. 1 Min.","Cerca de 1 min"],
 "약 5분 체험":["About 5 min","Aprox. 5 min","Environ 5 min","Ca. 5 Min.","Cerca de 5 min"],
 "10분+ 여유롭게":["10+ min","10+ min","10+ min","10+ Min.","10+ min"],
 "자유 이용":["Flexible","Flexible","Flexible","Flexibel","Flexível"],
 "시간 미분류":["Time not classified","Duración sin clasificar","Durée non classée","Zeit nicht klassifiziert","Tempo não classificado"],
 "키보드":["Keyboard","Teclado","Clavier","Tastatur","Teclado"],
 "터치":["Touch","Táctil","Tactile","Touch","Toque"],
 "마우스":["Mouse","Ratón","Souris","Maus","Rato"],
 "4자리 그룹 코드":["4-digit group code","Código de grupo de 4 dígitos","Code de groupe à 4 chiffres","4-stelliger Gruppencode","Código de grupo de 4 dígitos"],
 "조작 미확인":["Controls not verified","Controles sin verificar","Commandes non vérifiées","Steuerung nicht geprüft","Controles não verificados"],
 "게임 시작 →":["Play →","Jugar →","Jouer →","Spielen →","Jogar →"],
 "시간은 첫 체험 예상이며 실제 측정이 아닙니다. 오프라인은 페이지를 연 뒤 로컬 플레이를 뜻합니다.":["Time is an estimate for a first try, not measured. Offline means local play after loading the page.","El tiempo es una estimación inicial, no una medición. Sin conexión significa jugar localmente después de cargar la página.","La durée est estimée pour un premier essai, non mesurée. Hors ligne signifie jouer localement après le chargement.","Die Zeit ist eine Schätzung für den ersten Versuch, keine Messung. Offline bedeutet lokales Spielen nach dem Laden der Seite.","O tempo é uma estimativa inicial, não uma medição. Offline significa jogar localmente após carregar a página."]
});
const translate=(key,lang)=>extra[key]?.[supported.indexOf(lang)-1]||(lang==="en"?lex[key]:null)||key;
const placeholders={"🔎 프로젝트 검색...":"🔎 Search projects...","친구 코드 6자리":"6-digit friend code"};
const dynamicOriginals=new WeakMap();
let pending=false,observer=null,volatilePreference=null;
const changedRoots=new Set();
const observerOptions={subtree:true,childList:true,characterData:true};
function translateDynamic(lang,root=document.body){
 if(!root)return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 let node=root.nodeType===3?root:walker.nextNode();
 for(;node;node=walker.nextNode()){
  if(node.parentElement?.closest("script,style,textarea,code,pre,[contenteditable]"))continue;
  const current=node.textContent;
  const previous=dynamicOriginals.get(node);
  const source=previous&&previous.output===current?previous.source:current;
  const trimmed=source.trim();
  if(!trimmed)continue;
  const output=source.replace(trimmed,localizedHubText(translate(trimmed,lang),node));
  dynamicOriginals.set(node,{source,output});
  if(current!==output)node.textContent=output;
 }
}
function preference(){if(volatilePreference!==null)return volatilePreference;let value;try{value=localStorage.getItem(KEY)}catch{}return supported.includes(value)?value:"auto"}
function detectLanguage(languages){for(const tag of languages){const base=String(tag).toLowerCase().split(/[-_]/)[0];if(supported.includes(base))return base}return "en"}
function language(){if(fullKorean())return "ko";const value=preference();return value==="auto"?detectLanguage(navigator.languages?.length?navigator.languages:[navigator.language]):value}
function translateRoot(root,lang){
 if(!root?.isConnected)return;
 const select=selector=>[...(root.nodeType===1&&root.matches(selector)?[root]:[]),...(root.querySelectorAll?.(selector)||[])];
 select("[data-fw-i18n]").forEach(el=>{
   const key=el.getAttribute("data-fw-i18n");const value=translate(key,lang);if(el.textContent!==value)el.textContent=value;
 });
 select("input[placeholder]").forEach(el=>{
  const original=el.dataset.fwOriginalPlaceholder||(el.dataset.fwOriginalPlaceholder=el.placeholder);
  el.placeholder=lang==="en"?(placeholders[original]||original):original;
 });
 select("a[data-fw-project][aria-label],button[data-fw-pin][aria-label]").forEach(el=>{
  const name=el.dataset.fwProject||el.dataset.fwPin;
  if(!Object.hasOwn(koreanNames,name))return;
  const suffix=el.dataset.fwPin?" 즐겨찾기":" 열기";
  const value=(fullKorean()?koreanName(name):name)+suffix;
  if(el.getAttribute("aria-label")!==value)el.setAttribute("aria-label",value);
 });
 translateDynamic(lang,root);
}
function withoutObservation(action){
 // Flush changes queued before disconnecting so unrelated updates are not lost.
 const records=observer?.takeRecords()||[];
 observer?.disconnect();
 for(const record of records)translateRoot(record.target,language());
 try{action()}finally{if(observer)observer.observe(document.body,observerOptions)}
}
function apply(lang){
 document.documentElement.lang=lang;
 withoutObservation(()=>translateRoot(document.body,lang));
 const picker=document.getElementById("fw-language");if(picker){picker.value=preference();picker.disabled=fullKorean();}const mode=document.getElementById("fw-full-korean-mode");if(mode)mode.checked=fullKorean();
 window.dispatchEvent(new CustomEvent("formwheel:languagechange",{detail:{language:lang}}));
}
function setLanguage(lang){if(lang!=="auto"&&!supported.includes(lang))return;try{localStorage.setItem(KEY,lang);volatilePreference=null}catch{volatilePreference=lang}apply(language())}
function auditDictionary(){const keys=[...new Set([...Object.keys(lex),...Object.keys(extra)])];return supported.filter(l=>l!=="ko").map(lang=>{const missing=keys.filter(k=>!(extra[k]?.[supported.indexOf(lang)-1]||(lang==="en"?lex[k]:null)));return {language:lang,total:keys.length,translated:keys.length-missing.length,missing}})}
window.FormwheelI18n={getLanguage:language,setLanguage,t:(k)=>translate(k,language()),auditDictionary,koreanName,fullKorean};
function mount(){
 if(!document.getElementById("fw-language")){
  const slot=document.getElementById("fw-settings-language");
  const target=slot||document.querySelector("header .fw-profile-trigger")||document.querySelector("header");
  if(target){
   const wrap=document.createElement("label");wrap.className="fw-language-control";
   wrap.innerHTML='<span aria-hidden="true">🌐</span><span class="fw-language-sr">Language / 언어</span><select id="fw-language" aria-label="Language / 언어"><option value="auto">Auto / 자동</option><option value="ko">한국어</option><option value="en">English</option><option value="es">Español</option><option value="fr">Français</option><option value="de">Deutsch</option><option value="pt">Português</option></select>';
   if(slot){slot.replaceChildren(wrap);const mode=document.createElement("label");mode.style.cssText="display:flex;align-items:center;gap:7px;margin-top:8px;white-space:normal";mode.innerHTML='<input type="checkbox" id="fw-full-korean-mode"><span>완전 한국어 모드</span>';const input=mode.querySelector("input");input.checked=fullKorean();input.addEventListener("change",()=>{try{localStorage.setItem(KOREAN_MODE_KEY,input.checked?"1":"0");volatileKorean=null}catch{volatileKorean=input.checked}apply(language())});slot.append(mode);const note=document.createElement("small");note.textContent="켜면 프로젝트 이름도 한국어로 표시합니다. 끄면 기존 언어 설정으로 돌아갑니다.";slot.append(note);}else target.before(wrap);
   wrap.querySelector("select").addEventListener("change",e=>setLanguage(e.target.value));
  }
 }
 apply(language());
 observer=new MutationObserver(records=>{
  for(const record of records)changedRoots.add(record.target);
  if(pending)return;
  pending=true;
  setTimeout(()=>{
   pending=false;
   const roots=[...changedRoots];changedRoots.clear();
   withoutObservation(()=>{
    const lang=language();
    for(const root of roots){
     if(!roots.some(other=>other!==root&&other.contains(root)))translateRoot(root,lang);
    }
   });
  },0);
 });
 observer.observe(document.body,observerOptions);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
window.addEventListener("languagechange",()=>{if(preference()==="auto")apply(language())});
window.addEventListener("storage",e=>{if(e.key===KEY||e.key===KOREAN_MODE_KEY||e.key===null){volatilePreference=null;volatileKorean=null;apply(language())}});
})();

