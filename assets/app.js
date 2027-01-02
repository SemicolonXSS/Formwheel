/*
=========================================================
FORMWHEEL PROJECT DATABASE
=========================================================

category:
  game = 게임
  tool = 도구
  create = 창작

mode:
  solo
  multi
  both

connection:
  online
  offline

difficulty:
  easy
  normal
  hard

recent:
  true = 최근 추가 표시

IMPORTANT:
링크는 이 배열에서만 관리하면 됩니다.
프로젝트 주소가 바뀌면 여기만 수정하세요.
=========================================================
*/


const projects = [
  {"name":"FORM STACK","keywords":"stack 스택 테트리스 블록 낙하 떨어지는 블록 줄 제거 퍼즐","icon":"▦","className":"green","category":"game","mode":"solo","connection":"offline","difficulty":"보통","description":"9열 판에 다양한 낙하 블록을 쌓아 줄을 완성하세요. 연속 제거 보너스와 레벨별 속도 상승에 도전할 수 있습니다.","url":"https://semicolonxss.github.io/Formwheel/stack.html","addedAt":"2027-01-02","recent":true},
  {"name":"FORM SLIDE","keywords":"slide 슬라이드 미끄러짐 열쇠 출구 미로 경로 퍼즐","icon":"◆","className":"green","category":"game","mode":"solo","connection":"offline","difficulty":"어려움","description":"원본 PDF 80단계 슬라이드 퍼즐. 열쇠·브레이크·함정을 이용해 탈출하세요. 모든 원본 열쇠를 모아 출구로 이동하세요.","url":"https://semicolonxss.github.io/Formwheel/slide.html","addedAt":"2027-01-01","recent":true},
  {"name":"FORM LAW","keywords":"law 로 법칙 물리 단어 블록 주어 서술어 재배열 토큰 작동 개정 공간 경로 퍼즐","icon":"≡","className":"blue","category":"game","mode":"both","connection":"online","offlineSupported":true,"difficulty":"보통","description":"단어와 만일 조건 블록으로 법칙을 조립하는 공식 32단계 퍼즐입니다. 혼자 풀거나 4자리 방 코드로 개정·이동·클리어 기록을 경쟁하세요.","url":"https://semicolonxss.github.io/Formwheel/law.html","addedAt":"2026-12-30","recent":true},
  {"name":"FORM ECHO","keywords":"echo 에코 메아리 시간 되감기 협력 퍼즐 스위치","icon":"◉","className":"purple","category":"game","mode":"both","connection":"online","offlineSupported":true,"difficulty":"어려움","description":"실시간 8초를 되감아 과거의 나와 협력하는 12단계 고난도 퍼즐. 혼자 풀거나 FORM GROUP에서 같은 스테이지로 경쟁하세요.","url":"https://semicolonxss.github.io/Formwheel/echo.html","addedAt":"2026-12-29","recent":true},
  {"name":"PREDICT","keywords":"predict 프레딕트 예측 FormRank 폼랭크 가상 칩 모의 투자 순위 시뮬레이션","icon":"📈","className":"green","category":"game","mode":"solo","connection":"online","difficulty":"보통","description":"실제 FormRank 순위로 가상 칩을 투자하거나 프로젝트 경매에 참여하세요. 일일 보너스와 계정 연동을 지원하며 실제 돈은 사용하지 않습니다.","url":"https://semicolonxss.github.io/Formwheel/predict.html","addedAt":"2026-12-28","recent":true,"pickExcluded":true},
  {"name":"FORM GENESIS","keywords":"genesis 제네시스 연계 도전 Optical Chaos Polyrhythm 광학 리듬","icon":"🔗","className":"purple","category":"game","mode":"solo","connection":"offline","difficulty":"보통","description":"2~5개 게임을 연속으로 도전하세요. 앞 게임의 성과로 다음 게임의 목숨이나 난이도가 달라지는 연계 도전입니다.","url":"https://semicolonxss.github.io/Formwheel/genesis.html","addedAt":"2026-12-27","recent":true,"pickExcluded":true},
  {"name":"FORM PARKING","keywords":"주차 평행주차 후진 차량 자동차 parking 주차게임","icon":"🚗","className":"green","category":"game","mode":"both","connection":"online","offlineSupported":true,"difficulty":"보통","description":"23종 차량으로 일반 주차 55개, SHIFT 38개, 드리프트 10개에 도전하세요. 무한 트랙·자유 주차·커스텀 맵·실시간 멀티플레이도 지원합니다.","url":"https://semicolonxss.github.io/Formwheel/parking.html","addedAt":"2026-12-20T02:00:00Z","recent":true},
  {"name":"FORM NEXUS","keywords":"nexus 통합 에너지 코어 합성 퀘스트 개인 세계 FormRank","icon":"✦","className":"green","category":"game","mode":"solo","connection":"online","difficulty":"쉬움","description":"게임·학습 성과로 8종 에너지를 모으고 코어를 합성해 나만의 세계와 8개 구역을 성장시키세요. 개인 기록 기반이며 공개 순위는 베타입니다.","url":"https://semicolonxss.github.io/Formwheel/nexus.html","addedAt":"2026-12-19T10:15:00Z","recent":true},
  {"name":"FORMWHEEL CTF","keywords":"ctf capture the flag 보안 교육 암호 비트 논리 기록 분석 디지털 안전 EDU Code 퍼즐","icon":"🔐","className":"green","category":"tool","mode":"solo","connection":"offline","difficulty":"보통","description":"실제 서비스와 연결되지 않는 가상 웹사이트 7곳에서 21개 교육용 미션을 해결하고 FLAG와 CTF 포인트를 획득하세요.","url":"https://semicolonxss.github.io/Formwheel/CTF.html","addedAt":"2026-12-19T06:00:00Z","recent":true},
  {"name":"억까 맞추기.io","keywords":"억까 맞추기 퀴즈 반전 상식 함정 넌센스 eokgga quiz","icon":"🤯","className":"purple","category":"game","mode":"solo","connection":"offline","difficulty":"어려움","description":"사진·시계·도형·말장난 등 140개의 주관식 문제에서 상식적인 답 대신 출제자가 고른 황당한 답을 찾아보세요.","url":"https://semicolonxss.github.io/Formwheel/eokgga.html","addedAt":"2026-12-18T04:00:00Z","recent":true},
  {"name":"Escape","keywords":"이스케이프 탈출 이상현상 관찰 VEXOL LAND escape anomaly","icon":"🧭","className":"purple","category":"game","mode":"solo","connection":"offline","difficulty":"보통","description":"반복되는 3D 공간을 자세히 살펴 달라진 점을 찾고 올바른 길을 선택하는 비공포 탈출 게임입니다.","url":"https://semicolonxss.github.io/Formwheel/escape.html","addedAt":"2026-12-15T01:21:00Z","recent":true},
  {"name":"PROMPT","mergedInto":"AI","keywords":"프롬프트 최적화 명령어 AI GPT prompt optimizer","icon":"✨","className":"purple","category":"create","mode":"solo","connection":"offline","difficulty":"쉬움","description":"문장을 브라우저에서 직접 다듬거나 외부 AI에 붙여넣을 최적화 요청을 생성하는 도구입니다.","url":"https://semicolonxss.github.io/Formwheel/Prompt.html","addedAt":"2026-12-09T00:00:00Z","recent":true},
  {"name":"TWO","keywords":"투 투투 twotwo two 두글자 두 글자 채팅 대화 턴 로컬","icon":"💬","className":"purple","category":"tool","mode":"multi","connection":"online","difficulty":"쉬움","description":"정확히 두 글자씩 번갈아 대화하는 게임. 한 기기에서 역할을 바꾸거나 온라인 방 코드로 친구와 협동 미션을 즐기세요.","url":"https://semicolonxss.github.io/Formwheel/two.html","addedAt":"2026-12-05T00:00:00Z","recent":true},
  {"name":"DUAL ORBIT","keywords":"얼불춤 두 행성 회전 리듬게임 dual orbit 듀얼오빗 박자 타이밍","icon":"🪐","className":"purple","category":"game","mode":"both","connection":"online","offlineSupported":true,"difficulty":"어려움","description":"두 행성을 회전시키며 박자에 맞춰 타일을 밟는 리듬 게임. 다양한 레벨·연습 모드와 온라인 레이스를 지원합니다.","url":"https://semicolonxss.github.io/Formwheel/dual-orbit.html","addedAt":"2026-12-03T00:00:00Z","recent":true},
  // Newly indexed public projects (existing links and cards remain unchanged).
  {"name":"LOOP","mergedInto":"Music","keywords":"순환 음악 32개 리듬 네모 반복 루프 샌드박스 비트 작곡","icon":"🔁","className":"purple","category":"create","mode":"solo","connection":"offline","difficulty":"쉬움","description":"서로 다른 박자의 32개 리듬 박스를 켜고 끄며 반복 음악을 만들고 독립 트랙·스텝 편곡으로 확장하세요.","url":"https://semicolonxss.github.io/Formwheel/loop.html","addedAt":"2026-11-21T00:00:00Z","recent":true},
  {"name":"Polyrhythm","keywords":"폴리리듬 회전 타일 리듬 역방향 정방향 맵 박자 타이밍","icon":"🌀","className":"purple","category":"game","mode":"solo","connection":"offline","difficulty":"어려움","description":"회전하는 아이콘이 목표 타일에 닿는 순간 입력하는 리듬 게임. 랜덤·공식 맵·맵 제작을 지원합니다.","url":"https://semicolonxss.github.io/Formwheel/polyrhythm.html","addedAt":"2026-11-21T00:00:00Z","recent":true},
  {"name":"Pulse","keywords":"펄스 지오메트리 대시 리듬 플랫포머 점프 가시 맵 제작 2인 온라인 지메 geometry dash 장애물","icon":"⚡","className":"purple","category":"game","mode":"both","connection":"online","offlineSupported":true,"difficulty":"어려움","description":"자동으로 전진하는 캐릭터를 점프시켜 장애물을 넘으세요. 공식 레벨 12개·연습·로컬 2인·맵 제작과 온라인 베타를 지원합니다.","url":"https://semicolonxss.github.io/Formwheel/pulse.html","addedAt":"2026-12-02T00:00:00Z","recent":true},
  {"name":"TIME CAPSULE","hubHidden":true,"keywords":"타임캡슐 메시지 봉인 미래 공개 편지 예약","icon":"⏳","className":"purple","category":"tool","mode":"solo","connection":"offline","difficulty":"쉬움","description":"미래에 열어볼 메시지를 작성하고 개봉 시간을 정해 보관하는 타임캡슐입니다.","url":"https://semicolonxss.github.io/Formwheel/time-capsule.html","addedAt":"2026-11-21T00:00:00Z","recent":true},
  {"name":"FORK LAB","mergedInto":"Check","keywords":"포크랩 A/B 테스트 비교 실험 선택 비교분석","icon":"🧪","className":"purple","category":"tool","mode":"solo","connection":"offline","difficulty":"보통","description":"두 가지 개선 아이디어를 A/B 실험으로 비교해 결과를 살피는 실험 도구입니다.","url":"https://semicolonxss.github.io/Formwheel/fork-lab.html","addedAt":"2026-11-21T00:00:00Z","recent":true},
  {"name":"IMPACT MAP","mergedInto":"Check","keywords":"임팩트맵 영향도 시각화 연결 프로젝트 관계도","icon":"🗺️","className":"purple","category":"tool","mode":"solo","connection":"offline","difficulty":"보통","description":"프로젝트·파일 사이의 연관성과 변경 영향을 지도로 살펴보는 분석 도구입니다.","url":"https://semicolonxss.github.io/Formwheel/impact-map.html","addedAt":"2026-11-21T00:00:00Z","recent":true},
  {"name":"PROJECT RUSH","mergedInto":"AQS","keywords":"프로젝트 러시 탐험 미션 비밀 퀴즈 프로젝트러시 탐색","icon":"🚀","className":"purple","category":"game","mode":"solo","connection":"online","difficulty":"보통","description":"폼휠 곳곳을 방문하며 15개 탐험 미션과 비밀 퀴즈를 해결하는 연계 모험입니다.","url":"https://semicolonxss.github.io/Formwheel/project-rush.html","addedAt":"2026-11-21T00:00:00Z","recent":true},
  {"name":"UNITE FINALE","keywords":"유나이트 피날레 스토리 이벤트 행사","icon":"✨","className":"purple","category":"tool","mode":"solo","connection":"online","difficulty":"쉬움","description":"시즌 2를 마무리하며 다섯 서비스를 탐험하는 이벤트. 진행과 기념 완주증은 이 브라우저에만 저장됩니다.","url":"https://semicolonxss.github.io/Formwheel/unite.html","addedAt":"2026-11-21T00:00:00Z","recent":true},
  {"name":"SECOL LAB","keywords":"세콜 랩 실험실 기능 세콜랩 테스트","icon":"🔬","className":"purple","category":"tool","mode":"solo","connection":"offline","difficulty":"보통","description":"일곱 가지 랜덤 현상, 차원 탐험, 암호 퍼즐과 시간 정지 등 기기 내부에서 진행되는 비밀 연구소입니다.","url":"https://semicolonxss.github.io/Formwheel/secol-lab.html","addedAt":"2026-11-21T00:00:00Z","recent":true},
  {"name":"PLAY PASSPORT","hubHidden":true,"keywords":"플레이 패스포트 여권 도장 활동 플레이패스포트 수집","icon":"🛂","className":"purple","category":"tool","mode":"solo","connection":"offline","difficulty":"쉬움","description":"프로필을 꾸미고 대표 업적·배지와 탐험 기록을 모으는 공간입니다. 로그인 시 프로필 동기화를 지원합니다.","url":"https://semicolonxss.github.io/Formwheel/passport.html","addedAt":"2026-11-21T00:00:00Z","recent":true},
  {"name":"명예의 전당","keywords":"명예의전당 기록 업적 랭킹 순위","icon":"🏆","className":"purple","category":"tool","mode":"solo","connection":"online","difficulty":"쉬움","description":"폼휠의 기록 보유자·개척자·공헌자 및 FORM AWARDS 수상 기록을 찾아보는 공식 기록 보관소입니다.","url":"https://semicolonxss.github.io/Formwheel/hall-of-fame.html","addedAt":"2026-11-21T00:00:00Z","recent":true},
  {"name":"AFTERBEAT","keywords":"Afterbeat 애프터비트 에프터비트 리듬게임 음악 건반 탭 홀드 플릭 rhythm 박자 타이밍","icon":"🎵","className":"purple","category":"game","mode":"solo","connection":"offline","difficulty":"어려움","description":"4레인에서 탭·홀드·플릭·슬라이드로 곡을 연주하고 난이도를 선택해 도전하는 리듬 게임입니다.","url":"https://semicolonxss.github.io/Formwheel/afterbeat.html","addedAt":"2026-11-20T00:00:00Z","recent":true},
  {name:"Workshop",keywords:"작품 만들기 창작 워크숍 공유 제작 메이커 Maker Studio 메이커 스튜디오 workshop 워크샵",icon:"🎨",className:"orange",category:"create",mode:"solo",connection:"online",difficulty:"쉬움",description:"미로·음악·퍼즐 등 창작 도구를 모은 작업실. Maker Studio에서 작품을 만들고 Creator Gallery에서 다른 작품을 탐색하세요.",url:"https://semicolonxss.github.io/Formwheel/workshop/",addedAt:"2026-11-19T00:00:00Z",recent:true},
  {"name":"Typing Lab","keywords":"타자연습 한글 영어 타수 정확도 타이핑 연습 typing speed CPM keyboard 키보드","icon":"⌨️","className":"purple","category":"tool","mode":"solo","connection":"offline","difficulty":"쉬움","description":"한글·영어 문장, 속담, URL, 여러 프로그래밍 코드와 직접 입력한 글로 타수와 정확도를 연습하세요.","url":"https://semicolonxss.github.io/Formwheel/typing.html","addedAt":"2026-11-18T00:00:00Z","recent":true},
  {"name":"CITY TYCOON","keywords":"Formwheel tycoon city 도시 타이쿤 경영 건설 자동수익 업그레이드 오프라인 시티타이쿤 도시경영","icon":"🏙️","className":"purple","category":"game","mode":"solo","connection":"offline","difficulty":"쉬움","description":"빈 땅에 사업장을 배치하고 인접 업종·업그레이드·부지 확장으로 도시 수익을 키우는 경영 게임입니다.","url":"https://semicolonxss.github.io/Formwheel/tycoon/","addedAt":"2026-11-17T03:51:00Z","recent":true},
  {"name":"RULETORY","keywords":"Formwheel Ruletory 룰토리 공장 자동화 규칙 변경 컨베이어 물류 저장고 샌드박스 생산","icon":"🏭","className":"purple","category":"game","mode":"solo","connection":"offline","difficulty":"보통","description":"채굴기·제련기·발전기·컨베이어를 배치해 자원을 생산하고 운송하는 공장 자동화 시뮬레이터입니다.","url":"https://semicolonxss.github.io/Formwheel_Ruletory/","addedAt":"2026-11-17T00:00:00Z","recent":true},

  {"name":"Grid","keywords":"Formwheel Grid SIGNAL RUN 격자 전략 미로 몬스터 센티널 추격 레이저 타이밍 포션 열쇠 탈출 퍼즐","icon":"🧩","className":"purple","category":"game","mode":"both","connection":"online","offlineSupported":true,"difficulty":"어려움","description":"턴마다 이동하며 센티널과 레이저를 피해 탈출하세요. 캠페인 30개·보스 3개·신호 유인 6개·맵 제작과 FORM GROUP 퍼즐 경쟁을 지원합니다.","url":"https://semicolonxss.github.io/Formwheel/grid.html","addedAt":"2026-11-16T00:00:00Z","recent":true},
  {"name":"PIXEL WAR","keywords":"픽셀 전쟁 r/place 그림 협동 멀티 실시간 픽셀워 픽셀아트","icon":"🎨","className":"purple","category":"game","mode":"multi","connection":"online","difficulty":"쉬움","description":"30초마다 한 픽셀씩 배치해 여러 이용자와 거대한 그림을 함께 만드는 온라인 캔버스입니다.","url":"https://semicolonxss.github.io/Formwheel/pixel-war.html","addedAt":"2026-11-15T00:00:00Z","recent":true},
  {"name":"Atom","mergedInto":"EDU","keywords":"원소 주기율표 원자번호 주기 자연원소 인공원소 발견자 원소비교 혼합물 화합물 합금 화학 atom periodic table 아톰 과학","icon":"⚛️","className":"purple","category":"tool","mode":"solo","connection":"online","difficulty":"쉬움","description":"118개 원소의 주기율표와 전자껍질 모형을 살피고 원소 비교·퀴즈·복습으로 과학을 학습하세요.","url":"https://semicolonxss.github.io/Formwheel/atom.html","addedAt":"2026-11-14T00:00:00Z","recent":true},

  {"name":"Optical Chaos","keywords":"광학 빛 거울 반사 굴절 프리즘 레이저 퍼즐 optical chaos 옵티컬카오스 광학퍼즐","icon":"🌈","className":"purple","category":"game","mode":"both","connection":"online","offlineSupported":true,"difficulty":"보통","description":"거울·프리즘 등 광학 장치를 조절해 빛을 목표에 보내세요. 혼자 풀거나 FORM GROUP에서 같은 퍼즐로 경쟁할 수 있습니다.","url":"https://semicolonxss.github.io/Formwheel/optical-chaos-v4.html","addedAt":"2026-11-09T00:00:00Z","recent":true},
  {"name":"ALARM","mergedInto":"Tool","keywords":"알람 시계 시간 알람시계 알림 alarm","icon":"⏰","className":"purple","category":"tool","mode":"solo","connection":"offline","difficulty":"보통","description":"알람과 함께 게임 미션을 설정하고 체험하세요. 페이지가 열린 상태에서 작동하며 백그라운드 알람은 보장되지 않습니다.","url":"https://semicolonxss.github.io/Formwheel/alarm.html","indexedAt":"2026-12-02T05:06:13Z","addedAt":"2026-12-02T05:06:13Z","recent":false},
  {"name":"Random Lab","keywords":"랜덤 무작위 실험 랜덤랩 확률 random","icon":"🎲","className":"purple","category":"game","mode":"solo","connection":"offline","difficulty":"보통","description":"날짜별 8종 규칙 미니게임·5문제 믹스와 DAILY CHALLENGE의 일일 추천 및 탐험 미션을 즐기세요.","url":"https://semicolonxss.github.io/Formwheel/random-lab.html","indexedAt":"2026-12-02T05:06:13Z","addedAt":"2026-12-02T05:06:13Z","recent":false},
  {"name":"CODE","keywords":"코드 프로그래밍 코딩 개발 FW 언어 coding","icon":"💻","className":"purple","category":"create","mode":"solo","connection":"offline","difficulty":"보통","description":"자유 코딩·기초 문제·블록 코딩으로 HTML·JavaScript·Python·C·C++·Java 등을 작성하고 실행하세요. 일부 언어는 서버 연결이 필요합니다.","url":"https://semicolonxss.github.io/Formwheel/code.html","indexedAt":"2026-12-02T05:06:13Z","addedAt":"2026-12-02T05:06:13Z","recent":false},
  {"name":"DAILY CHALLENGE","hubHidden":true,"keywords":"일일 도전 데일리챌린지 매일 미션","icon":"📅","className":"purple","category":"game","mode":"solo","connection":"offline","difficulty":"보통","description":"한국 시간 기준 매일 추천 프로젝트와 탐험 미션을 확인하는 Random Lab의 일일 도전 공간입니다. 자동 완료·보상은 미연동입니다.","url":"https://semicolonxss.github.io/Formwheel/daily-challenge.html","indexedAt":"2026-12-02T05:06:13Z","addedAt":"2026-12-02T05:06:13Z","recent":false},
  {"name":"Formwheel SNS","keywords":"SNS 소셜 글쓰기 게시글 피드 좋아요 커뮤니티 소셜네트워크 게시판","icon":"💬","className":"purple","category":"tool","mode":"solo","connection":"offline","difficulty":"쉬움","description":"글 작성·검색·좋아요 기능을 체험하는 소셜 피드입니다. 게시물은 다른 사람에게 전송되지 않고 이 브라우저에만 저장됩니다.","url":"https://semicolonxss.github.io/Formwheel/sns.html","addedAt":"2026-11-11T00:00:00Z","recent":true},
  {"name":"BETA LAB","keywords":"베타 실험실 기능 테스트 개발 실험 beta lab 베타랩","icon":"🧪","className":"purple","category":"tool","mode":"solo","connection":"online","difficulty":"보통","description":"기본적으로 꺼져 있는 8개의 실험 모듈을 선택적으로 체험하는 연구실입니다. 연결되지 않은 기능은 실제 서비스에 영향을 주지 않습니다.","url":"https://semicolonxss.github.io/Formwheel/beta-lab.html","addedAt":"2026-11-10T00:00:00Z","recent":true},
  {"name":"Rapid 2.0","keywords":"래피드 경제 재화 계획 목표 상점 rapid","icon":"🪙","className":"purple","category":"tool","mode":"solo","connection":"online","difficulty":"보통","description":"목표로 삼을 꾸미기 상품을 찜하고 가상 재화 Rapid의 달성도를 확인하세요. 실제 구매는 기존 Rapid 상점에서 진행합니다.","url":"https://semicolonxss.github.io/Formwheel/rapid-2.html","addedAt":"2026-11-08T00:00:00Z","recent":true},
  {"name":"Game Festival","hubHidden":true,"keywords":"페스티벌 게임 이벤트 축제 festival 게임페스티벌","icon":"🎮","className":"purple","category":"game","mode":"solo","connection":"online","difficulty":"쉬움","description":"Party의 연속 게임 도전 모드에서 여러 게임을 차례로 즐기고 진행 결과를 관리하세요.","url":"https://semicolonxss.github.io/Formwheel/festival.html","addedAt":"2026-11-08T00:00:00Z","recent":true},
  {"name":"Party","keywords":"파티 친구 모임 함께 플레이 party","icon":"👥","className":"purple","category":"tool","mode":"multi","connection":"online","difficulty":"쉬움","description":"온라인 파티, FORM ARENA 종목 투표·팀전과 GAME FESTIVAL 연속 게임 도전을 한곳에서 즐기세요.","url":"https://semicolonxss.github.io/Formwheel/party.html","addedAt":"2026-11-08T00:00:00Z","recent":true},
  {name:"Sudoku",keywords:"스도쿠 숫자 퍼즐 두뇌 논리 sudoku 논리퍼즐",icon:"🧩",className:"purple",category:"game",mode:"solo",connection:"offline",difficulty:"보통",description:"일반 9×9 스도쿠와 두 판을 연결하는 TWIN GRID에 도전하세요. 난이도·메모·힌트·타이머·자동 저장을 지원합니다.",url:"https://semicolonxss.github.io/Formwheel/sudoku.html",addedAt:"2026-11-04T03:50:00Z",recent:true},
  {name:"Calendar",keywords:"캘린더 달력 일정 관리 공유 코드 이벤트 스케줄 일정표",icon:"📅",className:"orange",category:"tool",mode:"solo",connection:"offline",difficulty:"쉬움",description:"일정과 기념일을 달력에 기록하고 공유 코드로 전달하며 폼휠 이벤트를 확인하세요.",url:"https://semicolonxss.github.io/Formwheel/calendar.html",addedAt:"2026-10-31T00:00:00Z",recent:true},
  {name:"EDU",keywords:"공부 학습 초중고 수학 과학 코딩 보안 Atom 아톰 원소 주기율표 전자껍질 화학",icon:"🎓",className:"orange",category:"tool",mode:"solo",connection:"offline",difficulty:"보통",description:"초·중·고 수학·과학·코딩·보안을 학습하고 Atom의 118개 원소 학습실을 탐색하세요.",url:"https://semicolonxss.github.io/Formwheel/edu.html",addedAt:"2026-10-30T00:00:00Z",recent:true},
  {name:"Sports",keywords:"운동 축구 농구 공 슛 스포츠 풋볼 basketball",icon:"⚽",className:"green",category:"game",mode:"both",connection:"offline",difficulty:"쉬움",description:"축구와 농구에서 슛·킥·점프를 조작해 CPU 또는 같은 기기의 친구와 대결하세요.",url:"https://semicolonxss.github.io/Formwheel/sports/",addedAt:"2026-10-24T06:45:00Z",recent:true},
  {name:"Board",keywords:"체스 바둑 오목 오델로 보드게임 보드",icon:"♟️",className:"purple",category:"game",mode:"both",connection:"online",difficulty:"보통",description:"체스·바둑·오목·오델로·16점 게임·울트라 틱택토 등 11가지 모드를 로컬, AI 봇 또는 온라인 방에서 즐기세요.",url:"https://semicolonxss.github.io/Formwheel/board/",addedAt:"2026-10-24T05:30:00Z",recent:true},
  {name:"SYNC",keywords:"텔레파시 같은답 파티 싱크 같은 답",icon:"🧠",className:"purple",category:"game",mode:"both",connection:"online",difficulty:"쉬움",description:"친구와 같은 답을 고르는 6라운드 텔레파시 파티 게임. 한 기기 또는 온라인 방 코드로 참여하세요.",url:"https://semicolonxss.github.io/Formwheel_Sync/",addedAt:"2026-10-22T06:00:00Z",recent:true},
  {name:"Scribble",keywords:"그림 릴레이 낙서 전달 스크리블",icon:"🎨",className:"purple",category:"game",mode:"both",connection:"online",difficulty:"쉬움",description:"혼자 낙서를 연습하거나 문장과 그림을 번갈아 전달하는 2~8인 온라인 릴레이에 참여하세요.",url:"https://semicolonxss.github.io/Formwheel_Scribble/",addedAt:"2026-10-22T04:00:00Z",recent:true},
  {name:"Whiteboard",mergedInto:"Paint",keywords:"화이트보드 협업 그림 공유 칠판 공동작업",icon:"🖌️",className:"purple",category:"create",mode:"multi",connection:"online",difficulty:"쉬움",description:"친구와 공동 캔버스에 그림을 그리는 협업 도구입니다. 방 코드·초대 링크 및 그림 저장을 제공합니다.",url:"https://semicolonxss.github.io/Formwheel_Whiteboard/",addedAt:"2026-10-22T06:00:00Z",recent:true},
  {name:"Paint",keywords:"그림판 드로잉 페인트 그림 그리기 브러시 Whiteboard 화이트보드 협업 공동작업 Animation 애니메이션 GIF WebM 프레임",icon:"🎨",className:"purple",category:"create",mode:"both",connection:"online",difficulty:"쉬움",description:"혼자 그림을 그리거나 Whiteboard로 협업하고 Animation 프레임을 제작하세요. PNG·GIF·WebM 내보내기를 지원합니다.",url:"https://semicolonxss.github.io/Formwheel_Paint/",addedAt:"2026-10-21T04:26:00Z",recent:true},
  {name:"Animation",mergedInto:"Paint",keywords:"애니메이션 움직이는그림 GIF 움짤 프레임",icon:"🎬",className:"purple",category:"create",mode:"solo",connection:"offline",difficulty:"보통",description:"프레임과 타임라인에 그림을 배치해 움직이는 작품을 만들고 GIF나 WebM으로 내보내세요.",url:"https://semicolonxss.github.io/Formwheel_Animation/",addedAt:"2026-10-21T04:15:00Z",recent:true},

  {name:"Mix",keywords:"랜덤 추천 연속 게임 믹스 랜덤게임",icon:"🎲",className:"purple",category:"game",mode:"solo",connection:"offline",difficulty:"쉬움",description:"장르를 고르고 중복 없이 뽑힌 5·10·20개 게임을 연속으로 체험하세요. 완주 기록은 AQS와 연계됩니다.",url:"https://semicolonxss.github.io/Formwheel_Mix/",addedAt:"2026-10-21T00:30:00Z",recent:true},

  {
    name:"Glitch",keywords:"생존 장애물 회피 글리치", icon:"⚡", className:"purple", category:"game", mode:"solo",
    connection:"offline", difficulty:"보통",
    description:"120초 동안 변하는 규칙과 장애물을 피해 에너지 조각을 모으세요. SIGNAL HACK 기억 퍼즐도 지원합니다.",
    url:"https://semicolonxss.github.io/Formwheel_Glitch/",
    addedAt:"2026-10-21T00:00:00Z", recent:true
  },

  {
    name:"Maze",keywords:"미로 탈출 길찾기 메이즈 미로찾기", icon:"🌀", className:"purple", category:"game", mode:"both",
    connection:"online","offlineSupported":true, difficulty:"어려움",
    description:"함정과 방해 봇을 피해 미로에서 탈출하세요. 한 기기 2인 대전과 FORM GROUP 미로 레이스도 지원합니다.",
    url:"https://semicolonxss.github.io/Formwheel_Maze/",
    addedAt:"2026-10-19T04:40:00Z", recent:true
  },



  /* =====================
     SERVICES / TOOLS
  ===================== */

  {
    name:"Form",keywords:"폼 돌림판 QR 생성 설문조사 응답 양식 Vote 보트 투표 실시간 voting",
    icon:"📝",
    className:"blue",
    category:"create",
    mode:"multi",
    connection:"online",
    difficulty:"쉬움",
    description:"설문 질문을 만들고 게시해 링크로 응답을 수집·확인하세요. 응답 돌림판 제작과 실시간 Vote도 지원합니다.",
    url:"https://semicolonxss.github.io/Formwheel_Form/",
    addedAt:"2026-09-07T10:49:23Z",
    recent:false
  },


  {
    name:"Wheel",keywords:"돌림판 룰렛 추첨 랜덤 휠 뽑기 랜덤빵",
    icon:"🎡",
    className:"blue",
    category:"tool",
    mode:"both",
    connection:"online",
    difficulty:"쉬움",
    description:"항목을 입력하고 돌림판을 회전시켜 무작위로 추첨하세요. 당첨 기록·링크 공유와 Wheel Battle 대결 모드를 지원합니다.",
    url:"https://semicolonxss.github.io/Formwheel_Wheel/?v=20261008-logo2",
    addedAt:"2026-09-06T07:44:57Z",
    recent:false
  },


  {
    name:"Quiz",keywords:"퀴즈 문제 정답 문제제작 Battle 배틀 실시간 대결 1대1 팀전",
    icon:"🧠",
    className:"purple",
    category:"create",
    mode:"both",
    connection:"online",
    difficulty:"보통",
    description:"퀴즈를 제작하거나 직접 풀고, 8문제 대결과 클래식 Battle의 1대1·팀전으로 친구와 경쟁하세요.",
    url:"https://semicolonxss.github.io/Formwheel_Quiz/",
    addedAt:"2026-09-08T05:27:28Z",
    recent:false
  },


  {
    name:"Decode",mergedInto:"Tool",keywords:"암호 해독 인코딩 변환 디코드 암호변환 base64",
    icon:"🔐",
    className:"gray",
    category:"tool",
    mode:"solo",
    connection:"offline",
    difficulty:"보통",
    description:"ROT13·Base64·HTML·진법 등 여러 형식으로 문자열을 변환하고 원래 표현으로 복원하세요.",
    url:"https://semicolonxss.github.io/Formwheel_Decode/",
    addedAt:"2026-10-02T01:52:01Z",
    recent:false
  },


  {
    name:"Edit",keywords:"에디트 편집 텍스트 스티커 editor",
    icon:"✏️",
    className:"blue",
    category:"create",
    mode:"solo",
    connection:"offline",
    difficulty:"보통",
    description:"영상과 사진·텍스트·스티커를 편집하고 음악·전환·효과를 적용하세요. 썸네일과 포스터 제작도 지원합니다.",
    url:"https://semicolonxss.github.io/Formwheel_Edit/",
    addedAt:"2026-09-24T08:11:08Z",
    recent:false
  },


  {
    name:"Tool",keywords:"툴 도구 계산기 인수분해 팩터랩 자리배치 텍스트 정렬 ALARM 알람 미션 Decode 디코드 인코딩 진법 Base64",
    icon:"🛠️",
    className:"indigo",
    category:"tool",
    mode:"solo",
    connection:"offline",
    difficulty:"쉬움",
    description:"계산기·타이머·인수분해·텍스트 정렬·자리 배치와 Decode·미션 ALARM을 한곳에서 이용하세요.",
    url:"https://semicolonxss.github.io/Formwheel_Tool/?v=20261008-logo2",
    addedAt:"2026-09-30T00:12:47Z",
    recent:false
  },


  {
    name:"Vote",mergedInto:"Form",keywords:"보트 투표 설문 선택 voting",
    icon:"🗳️",
    className:"blue",
    category:"tool",
    mode:"multi",
    connection:"online",
    difficulty:"쉬움",
    description:"투표방을 만들고 친구와 투표하며 실시간 결과를 확인하는 Form의 투표 기능입니다.",
    url:"https://semicolonxss.github.io/Formwheel_Vote/",
    addedAt:"2026-09-14T01:20:55Z",
    recent:false
  },


  {
    name:"Check",keywords:"체크 확인 검사 체크리스트 진행률 IMPACT MAP 임팩트맵 영향도 FORK LAB 포크랩 A/B 실험 비교",
    thumbnail:"./assets/check-thumbnail.svg",
    icon:"✅",
    className:"green",
    category:"tool",
    mode:"both",
    connection:"online",
    difficulty:"쉬움",
    description:"개선 작업을 개인·공유 체크리스트로 관리하고 IMPACT MAP으로 변경 영향을 살피며 FORK LAB에서 A/B 실험을 비교하세요.",
    url:"https://semicolonxss.github.io/Formwheel_Check/",
    addedAt:"2026-10-04T05:19:59Z",
    recent:false
  },


  {
    name:"Note",keywords:"메모 노트 기록 일기 기분",
    icon:"📔",
    className:"purple",
    category:"create",
    mode:"solo",
    connection:"offline",
    difficulty:"쉬움",
    description:"날짜별로 일기와 기분을 기록하고 검색·백업하는 개인 기록 공간입니다.",
    url:"https://semicolonxss.github.io/Formwheel_Note/",
    addedAt:"2026-10-18T07:30:00Z",
    recent:true
  },

  /* =====================
     APPS
  ===================== */

  {
    name:"Chat",keywords:"채팅 대화 메시지 챗 채팅방 메신저",
    icon:"💬",
    className:"cyan",
    category:"tool",
    mode:"multi",
    connection:"online",
    difficulty:"보통",
    description:"초대 코드로 친구와 비공개 실시간 대화를 나누세요. 기존 공개 채팅·관리자 기능은 점검 중입니다.",
    url:"https://semicolonxss.github.io/Formwheel_Chat/",
    addedAt:"2026-09-28T01:14:36Z",
    recent:false
  },


  {
    name:"AI",keywords:"인공지능 챗봇 대화 기억 artificial intelligence PROMPT 프롬프트 최적화 optimizer",
    icon:"🤖",
    className:"indigo",
    category:"tool",
    mode:"solo",
    connection:"online",
    difficulty:"어려움",
    description:"대화·기억 기능을 실험하고 PROMPT로 브라우저에서 문장을 개선하거나 외부 AI용 요청을 만들어 보세요.",
    url:"https://semicolonxss.github.io/Formwheel_AI/",
    addedAt:"2026-10-02T02:27:02Z",
    recent:false
  },


  {
    name:"Wiki",keywords:"위키 문서 정보 백과사전 공략 도움말",
    icon:"📚",
    className:"blue",
    category:"tool",
    mode:"both",
    connection:"online",
    difficulty:"보통",
    description:"폼휠 관련 정보를 문서로 탐색하고 편집 요청을 제출할 수 있는 공식 위키입니다.",
    url:"https://semicolonxss.github.io/Formwheel_Wiki/",
    addedAt:"2026-10-17T00:00:00Z",
    recent:true
  },

  {
    name:"AQS",keywords:"업적 퀘스트 비밀 achievement quest Quest 퀘스트 일일 탐험 미션 Spotlight 스포트라이트 추천 PROJECT RUSH 프로젝트러시 프로젝트 러시 탐험 미션",
    icon:"🏆",
    className:"purple",
    category:"tool",
    mode:"solo",
    connection:"online",
    difficulty:"보통",
    description:"업적과 퀘스트·시크릿을 발견하고 주간 탐험, Spotlight 추천과 PROJECT RUSH의 15개 미션에 도전하세요.",
    url:"https://semicolonxss.github.io/Formwheel_AQS/",
    addedAt:"2026-10-17T00:00:00Z",
    recent:true
  },

  {
    name:"Spotlight",mergedInto:"AQS",keywords:"스포트라이트 오늘의 추천 미션",
    icon:"🌟",
    className:"purple",
    category:"tool",
    mode:"solo",
    connection:"online",
    difficulty:"쉬움",
    description:"폼휠의 오늘 추천 프로젝트와 함께 도전할 일일 미션을 발견하는 공간입니다.",
    url:"https://semicolonxss.github.io/Formwheel_Spotlight/",
    addedAt:"2026-10-17T00:00:00Z",
    recent:true
  },

  {
    name:"Story",keywords:"스토리 이야기 세계관",
    icon:"📖",
    className:"indigo",
    category:"game",
    mode:"solo",
    connection:"offline",
    difficulty:"보통",
    description:"폼휠 세계관에 등장하는 이야기를 따라 진행하는 스토리 게임입니다.",
    url:"https://semicolonxss.github.io/Formwheel_Story/",
    addedAt:"2026-10-17T00:00:00Z",
    recent:true
  },

  /* =====================
     GAMES
  ===================== */

  {
    name:"PVP",keywords:"대전 멀티플레이 피브이피 보스 레이드 아레나 액션",
    icon:"⚔️",
    className:"purple",
    category:"game",
    mode:"both",
    connection:"online",
    difficulty:"보통",
    description:"솔로 AI 연습 또는 친구 초대 온라인 1대1 아레나에서 특수 능력을 활용해 대결하는 베타 게임입니다.",
    url:"https://semicolonxss.github.io/Formwheel_PVP/",
    addedAt:"2026-10-17T11:30:00Z",
    recent:true
  },



  {
    name:"Territory",keywords:"영토 땅 점령 테리토리 영토전 전략",
    icon:"🗺️",
    className:"blue",
    category:"game",
    mode:"both",
    connection:"online","offlineSupported":true,
    difficulty:"보통",
    description:"각자 비밀리에 명령을 선택한 뒤 동시에 결과를 처리하는 영토 점령 전략 게임. AI·2인·4인 로컬 및 온라인 모드를 제공합니다.",
    url:"https://semicolonxss.github.io/Formwheel_Territory/",
    addedAt:"2026-10-11T04:20:00Z",
    recent:true
  },



  {
    name:"Cook",keywords:"요리 음식 레시피 재료 쿡 시뮬레이션",
    icon:"🍳",
    className:"orange",
    category:"game",
    mode:"solo",
    connection:"offline",
    difficulty:"보통",
    description:"재료를 손질하고 섞고 가열하는 자유 요리와 DINNER RUSH 주문 조리, 요리 배틀을 즐길 수 있는 시뮬레이터입니다.",
    url:"https://semicolonxss.github.io/Formwheel_Cook/",
    addedAt:"2026-10-07T02:19:49Z",
    recent:false
  },






  {
    name:"Battle",mergedInto:"Quiz",keywords:"퀴즈 대결 문제 배틀 퀴즈대전",
    icon:"⚔️",
    className:"orange",
    category:"game",
    mode:"multi",
    connection:"online",
    difficulty:"보통",
    description:"친구와 같은 퀴즈를 풀며 점수를 겨루는 Quiz의 실시간 대결 기능입니다.",
    url:"https://semicolonxss.github.io/Formwheel_Battle/",
    addedAt:"2026-09-08T11:38:29Z",
    recent:false
  },


  {
    name:"Bomb",keywords:"폭탄 타이머 제한시간 돌리기 파티게임",
    icon:"💣",
    className:"red",
    category:"game",
    mode:"multi",
    connection:"online",
    difficulty:"보통",
    description:"10~30초의 보이지 않는 제한 시간 안에 폭탄을 친구에게 넘기며 살아남는 실시간 멀티플레이 게임입니다.",
    url:"https://semicolonxss.github.io/Formwheel_Bomb/",
    addedAt:"2026-09-10T00:28:18Z",
    recent:false
  },


  {
    name:"Wheel Battle",keywords:"휠배틀 돌림판대전 룰렛",
    icon:"⚔️",
    className:"orange",
    category:"game",
    mode:"multi",
    connection:"online",
    difficulty:"보통",
    description:"돌림판 시스템으로 다른 플레이어와 결과를 겨루는 대결 게임입니다.",
    url:"https://semicolonxss.github.io/Formwheel_WheelB/",
    addedAt:"2026-09-10T00:41:31Z",
    recent:false
  },


  {
    name:"Reflex",keywords:"반응속도 순발력 클릭 리플렉스 반응시간 고스트레이스 ghost race reaction",
    icon:"⚡",
    className:"blue",
    category:"game",
    mode:"both",
    connection:"online",
    difficulty:"쉬움",
    description:"GO 신호에 화면을 눌러 반응속도를 측정하세요. 솔로 3·5·10라운드와 온라인 5라운드 대결을 지원합니다.",
    url:"https://semicolonxss.github.io/Formwheel_Reflex/",
    addedAt:"2026-09-10T11:26:35Z",
    recent:false
  },


  {
    name:"Spy",keywords:"스파이 추리 단어 파티",
    icon:"🕵️",
    className:"purple",
    category:"game",
    mode:"multi",
    connection:"online",
    difficulty:"보통",
    description:"단어와 질문을 추리하며 숨은 스파이를 찾아내세요. 온라인 방과 3~10인 한 기기 파티 모드를 지원합니다.",
    url:"https://semicolonxss.github.io/Formwheel_Spy/",
    addedAt:"2026-09-10T11:18:07Z",
    recent:false
  },


  {
    name:"Clicker",keywords:"클리커 업그레이드 성장 클릭 방치형",
    icon:"🖱️",
    className:"cyan",
    category:"game",
    mode:"solo",
    connection:"offline",
    difficulty:"쉬움",
    description:"시즌 2에서 직접 클릭하고 클릭 파워·자동 생산을 강화해 점수를 쌓으세요. 이전 시즌 기록도 확인할 수 있습니다.",
    url:"https://semicolonxss.github.io/Formwheel_Clicker/",
    addedAt:"2026-09-15T12:00:53Z",
    recent:false
  },


  {
    name:"Dice Duel",keywords:"다이스듀얼 주사위 대결 dice",
    icon:"🎲",
    className:"blue",
    category:"game",
    mode:"both",
    connection:"online",
    difficulty:"보통",
    description:"10가지 속성 주사위로 최대 5라운드 대결을 즐기고 별도의 공간 도형 논리 퍼즐 12개에 도전하세요.",
    url:"https://semicolonxss.github.io/Formwheel_DiceDuel/",
    addedAt:"2026-09-13T05:53:08Z",
    recent:false
  },


  {
    name:"Marble",keywords:"구슬 레이스 경주 마블 구슬경주",
    icon:"🎱",
    className:"purple",
    category:"game",
    mode:"multi",
    connection:"offline",
    difficulty:"보통",
    description:"여러 구슬이 코스를 달리는 오프라인 레이스. 참가자 그룹을 설정하고 커스텀 맵도 이용하세요.",
    url:"https://semicolonxss.github.io/Formwheel_Marble/",
    addedAt:"2026-09-14T02:03:31Z",
    recent:false
  },


  {
    name:"GCrown",keywords:"왕관 전략 보드 지크라운 보드게임",
    icon:"👑",
    className:"orange",
    category:"game",
    mode:"both",
    connection:"online",
    difficulty:"어려움",
    description:"격자 보드에서 이동해 왕관을 획득·탈취하세요. 점수 모드와 최종 왕관 보유자가 승리하는 탈취 모드를 제공합니다.",
    url:"https://semicolonxss.github.io/Formwheel_GCrown/",
    addedAt:"2026-09-22T02:36:07Z",
    recent:false
  },


  {
    name:"Fate",keywords:"카드 운명 전략 페이트 선택",
    icon:"🎡",
    className:"purple",
    category:"game",
    mode:"both",
    connection:"online","offlineSupported":true,
    difficulty:"보통",
    description:"최대 6명의 선택이 다음 돌림판에 영향을 미치는 6라운드 운명 게임. 오프라인 연습이 가능하며 공식 순위는 갱신하지 않습니다.",
    url:"https://semicolonxss.github.io/Formwheel_Fate/",
    addedAt:"2026-09-17T00:37:08Z",
    recent:false
  },


  {
    name:"Time",keywords:"시간 타이머 타임 생존 콤보",
    icon:"⏱️",
    className:"red",
    category:"game",
    mode:"both",
    connection:"online",
    difficulty:"보통",
    description:"장애물을 피하고 모래시계를 모아 남은 시간을 늘리세요. 솔로 생존과 실시간 배틀을 지원합니다.",
    url:"https://semicolonxss.github.io/Formwheel_Time/?v=20261008-logo2",
    addedAt:"2026-09-22T01:28:52Z",
    recent:false
  },


  {
    name:"Music",keywords:"음악 리듬 악기 뮤직 작곡 연주 LOOP 루프 32박스 스텝 편곡 스튜디오",
    icon:"🎵",
    className:"pink",
    category:"game",
    mode:"solo",
    connection:"online",
    difficulty:"어려움",
    description:"음악을 만들고 재생·연주하며 LOOP STUDIO의 32개 리듬 박스와 스텝 편곡으로 곡을 완성하세요.",
    url:"https://semicolonxss.github.io/Formwheel_Music/",
    addedAt:"2026-09-26T09:38:35Z",
    recent:false
  },


  {
    name:"Piano",keywords:"피아노 건반 연주 음계 카드게임",
    icon:"🎹",
    className:"pink",
    category:"game",
    mode:"both",
    connection:"online",
    difficulty:"보통",
    description:"음계 카드로 전략을 겨루는 보드게임입니다. AI 솔로, 음계 퀴즈와 음높이 청음 연습도 지원합니다.",
    url:"https://semicolonxss.github.io/Formwheel_Piano/",
    addedAt:"2026-09-21T01:16:37Z",
    recent:false
  },


  {
    name:"Balance",keywords:"밸런스 선택 질문 전략",
    icon:"⚖️",
    className:"green",
    category:"game",
    mode:"both",
    connection:"online","offlineSupported":true,
    difficulty:"어려움",
    description:"점수와 위험도를 조절하는 라운드제 전략 게임. 친구와 대결하거나 오프라인에서 10라운드 전략을 연습하세요.",
    url:"https://semicolonxss.github.io/Formwheel_Balance/",
    addedAt:"2026-09-20T08:29:49Z",
    recent:false
  },


  {
    name:"Vault",keywords:"금고 보관 볼트 보물 열쇠",
    icon:"🔒",
    className:"gray",
    category:"game",
    mode:"both",
    connection:"online",
    difficulty:"보통",
    description:"공용 금고에서 열쇠와 보물을 모아 개인 금고를 성장시키세요. 별도의 세 자리 숫자 추리 퍼즐 10개도 제공합니다.",
    url:"https://semicolonxss.github.io/Formwheel_Vault/",
    addedAt:"2026-09-21T05:21:53Z",
    recent:false
  },


  {
    name:"Risk",keywords:"위험 점수 베팅 리스크 전략",
    icon:"🎲",
    className:"green",
    category:"game",
    mode:"both",
    connection:"online",
    difficulty:"어려움",
    description:"7라운드 동안 방 안의 가상 점수로 위험과 보상을 겨루거나 경로 전략 퍼즐을 풀어 보세요. 실제 돈과 환전 기능은 없습니다.",
    url:"https://semicolonxss.github.io/Formwheel_Risk/",
    addedAt:"2026-09-10T04:38:03Z",
    recent:false
  },

  // Restored standalone public pages; no new ranked/DAILY PICK or Awards eligibility.
  {"name":"CHAOS HOLD'EM","keywords":"Holdem 홀덤 카드 족보 연습 텍사스 홀덤","icon":"🃏","className":"purple","category":"game","mode":"solo","connection":"offline","difficulty":"보통","description":"가상의 봇과 일반·변형·혼돈 카드 규칙을 체험하는 무료 1대1 시뮬레이션. 실제 돈이나 구매 기능 없이 연습용 칩만 사용합니다.","url":"https://semicolonxss.github.io/Formwheel/holdem.html","addedAt":"2026-12-27T03:42:37Z","recent":true,"pickExcluded":true},

  {name:"FORM GROUP",hubCommon:true,keywords:"그룹 폼그룹 폼 그룹 친구 그룹 플레이 멀티플레이 방 코드 group formgroup",icon:"👥",className:"blue",category:"tool",mode:"multi",connection:"online",difficulty:"쉬움",description:"숫자 4자리 그룹 코드로 친구 1명과 연결해 15개 지원 프로젝트를 플레이하세요. 그룹을 열어 둔 조원은 방장이 게임으로 이동하면 자동 참가합니다. 로그인 친구 초대도 지원하는 베타 기능입니다.",url:"https://semicolonxss.github.io/Formwheel/group.html",recent:false,addedAt:"2026-12-31T05:29:00Z",pickExcluded:true},
];


// Common features remain separate from the independent project roster, but may have rank records.
const hubDisplayProjects = projects;
window.FormwheelHubProjects = projects.filter(p=>!p.hubCommon);
/* Development maturity: editorial estimates, not test pass rates.
   2026-11-30: catalogue and score coverage audited (75 entries).
   Future reassessment rubric: core features 30%, reliability 25%, UI/UX 20%,
   content completeness 15%, mobile and performance 10%.
   Existing estimates are retained until evidence supports reassessment.
   Runtime verification is separate; no full runtime audit is recorded. */
const projectMaturity = {
  // 2026-11-29: partial commit-based reassessment; runtime not verified.
  Sports: 70,
  Board: 70,
  SYNC: 71,
  Scribble: 70,
  Whiteboard: 70,
  Paint: 74,
  Animation: 70,
  Mix: 72,
  Glitch: 70,
  Maze: 72,
  Form: 80,
  Wheel: 84,
  Quiz: 77,
  Decode: 83,
  Edit: 70,
  Tool: 75,
  Vote: 72,
  Check: 75,
  Note: 78,
  Chat: 70,
  AI: 70,
  Wiki: 78,
  AQS: 72,
  Spotlight: 73,
  Story: 70,
  PVP: 72,
  Territory: 70,
  Cook: 79,
  Battle: 73,
  Bomb: 75,
  "Wheel Battle": 70,
  Reflex: 84,
  Spy: 70,
  Clicker: 72,
  "Dice Duel": 70,
  Marble: 70,
  GCrown: 70,
  Fate: 73,
  Time: 77,
  Music: 75,
  Piano: 70,
  Balance: 70,
  Vault: 75,
  Risk: 70,
  EDU: 70,
  // Provisional catalogue/source review, 2026-11-24; runtime not verified.
  "LOOP": 76,
  "Polyrhythm": 72,
  "TIME CAPSULE": 74,
  "FORK LAB": 70,
  "IMPACT MAP": 70,
  "PROJECT RUSH": 72,
  "UNITE FINALE": 75,
  "SECOL LAB": 70,
  "PLAY PASSPORT": 77,
  "명예의 전당": 70,
  "AFTERBEAT": 75,
  "Workshop": 70,
  "Typing Lab": 77,
  "CITY TYCOON": 72,
  "RULETORY": 70,
  "Grid": 72,
  "PIXEL WAR": 70,
  "Atom": 75,
  "Optical Chaos": 70,
  "Formwheel SNS": 75,
  "BETA LAB": 78,
  "Rapid 2.0": 70,
  "Game Festival": 72,
  "Party": 74,
  "Factor Lab": 72,
  "Sudoku": 78,
  "Calendar": 74,
  // 2026-12-02: provisional source review of newly indexed cards; runtime unverified.
  "TWO": 40,
  "Pulse": 65,
  "DUAL ORBIT": 55,
  "ALARM": 67,
  "Text Sorter": 70,
  "Random Lab": 60,
  "Random Mission": 60,
  "CODE": 68,
  "BOSS WORKSHOP": 45,
  "GHOST RACE": 65,
  "DAILY CHALLENGE": 60,
  "COMFORT MODE": 55,
  "COMMUNITY PULSE": 50,
  "FEATURE DNA": 60,
  "MICRO PATCH": 45,
  "MOOD ROUTER": 65,
  "PERFORMANCE DNA": 60,
  "REPLAY TRACE": 58,
  "SAVE VAULT": 62,
  "SEED LINK": 65,
  "SIGNAL BOARD": 62,
  "SKILL ATLAS": 50,
  "TIME TRAVEL": 45,
};
const maturityScore = name => {
  const score = Object.hasOwn(projectMaturity, name) ? projectMaturity[name] : null;
  return Number.isFinite(score) && score >= 0 && score <= 100 ? score : null;
};
/* FWES v1.0 provisional source-only review, 2026-12-23.
   Integer hundredths of a /10 score. Six criteria (14% of FWES weight):
   UI hierarchy/status, UX onboarding, feature scope, integration navigation,
   accessibility structure. Unverified criteria excluded.
   Separate from projectMaturity (FormRank, daily pick, maturity sort). */
const projectFwesLegacyReview = Object.freeze({
  "CODE": 893,
  "Reflex": 893,
  "Note": 893,
  "Board": 893,
  "Mix": 893,
  "FORM NEXUS": 857,
  "EDU": 857,
  "LOOP": 857,
  "Form": 857,
  "Party": 857,
  "Escape": 857,
  "Polyrhythm": 857,
  "Pulse": 857,
  "FORM PARKING": 850,
  "DUAL ORBIT": 850,
  "Cook": 814,
  "Paint": 814,
  "Clicker": 793,
  "Sudoku": 786,
  "AFTERBEAT": 786,
  "Sports": 786,
  "Optical Chaos": 750,
  "PVP": 750,
  "Music": 750,
  "Tool": 750,
  // 2026-12-23: same six-criterion FWES subset; source UI only.
  // CTF: dashboard hierarchy, progress/status, instructions, scope, links, landmarks.
  "FORMWHEEL CTF": 829,
  // Quiz: example/rules, round modes, answer/results feedback, labels and hub link.
  "억까 맞추기.io": 893,
  // Prompt: engine guidance, form labels, result status, limitations and hub link.
  "PROMPT": 893
});
// FWES v1.0 source indicators audited against exact project source revisions on 2026-12-27.
// The 14% subset and its evidence are documented in docs/FWES-SOURCE-AUDIT-2026-12-27.md.
// Retain earlier reviews separately; new entries cannot overwrite a previously reviewed project.
const projectFwesSourceReview = Object.freeze({
  "FORM GROUP": 914,
  "PREDICT": 943,
  "FORM GENESIS": 806,
  "TWO": 834,
  "TIME CAPSULE": 731,
  "UNITE FINALE": 971,
  "SECOL LAB": 920,
  "PLAY PASSPORT": 791,
  "명예의 전당": 849,
  "Workshop": 929,
  "Typing Lab": 891,
  "CITY TYCOON": 891,
  "RULETORY": 971,
  "Grid": 920,
  "PIXEL WAR": 840,
  "Random Lab": 920,
  "DAILY CHALLENGE": 783,
  "Formwheel SNS": 929,
  "BETA LAB": 817,
  "Rapid 2.0": 971,
  "Game Festival": 863,
  "Calendar": 986,
  "SYNC": 766,
  "Scribble": 957,
  "Glitch": 891,
  "Maze": 869,
  "Wheel": 703,
  "Quiz": 783,
  "Edit": 943,
  "Check": 1000,
  "Chat": 929,
  "AI": 957,
  "Wiki": 891,
  "AQS": 869,
  "Story": 826,
  "Territory": 920,
  "Bomb": 886,
  "Wheel Battle": 886,
  "Spy": 943,
  "Dice Duel": 971,
  "Marble": 986,
  "GCrown": 957,
  "Fate": 957,
  "Time": 971,
  "Piano": 943,
  "Balance": 971,
  "Vault": 957,
  "Risk": 914,
  "CHAOS HOLD'EM": 891
});
const projectFwesReview = Object.freeze({...projectFwesSourceReview,...projectFwesLegacyReview});
const maturityLabel = score => score == null ? '평가 대기' : score >= 85 ? '안정화' : score >= 70 ? '개발 중' : score >= 50 ? '베타' : '초기 개발';
function projectProgressCard(name){
  const reviewed = Object.hasOwn(projectFwesReview,name) ? projectFwesReview[name] : null;
  if(reviewed != null){
    const percent = reviewed / 10;
    const score = (reviewed / 100).toFixed(2);
    const reviewDate=name==="FORM GROUP"?"2026-12-31":name==="PREDICT"?"2026-12-28":Object.hasOwn(projectFwesLegacyReview,name)?"2026-12-23":"2026-12-27";
    return `<div class="fw-maturity" data-band="${maturityBand(percent)}" title="${reviewDate} FWES v1.0 정적 소스 평가 · 평가 배점 14% · 전체 품질 확정 점수 아님">
      <div class="fw-maturity-caption"><span>FWES 품질 <small>(자체 점검 · 잠정)</small></span><strong>${score}/10</strong></div>
      <div class="fw-maturity-track" role="progressbar" aria-label="${escapeHTML(name)} FWES 잠정 품질" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-valuetext="${score}/10 · 검증 배점 14%"><div class="fw-maturity-fill" style="width:${percent}%"></div></div>
      <div style="font-size:11px;opacity:.8;margin-top:4px">정적 부분평가 14% · 실행 미검증</div>
    </div>`;
  }
  return `<div class="fw-maturity" data-band="pending" title="FWES v1.0 평가 대기 · 검증된 점수 없음">
    <div class="fw-maturity-caption"><span>FWES 품질 <small>(자체 점검 · 평가 대기)</small></span><strong>점수 없음</strong></div>
    <div class="fw-maturity-track" role="progressbar" aria-label="${escapeHTML(name)} FWES 품질" aria-valuemin="0" aria-valuemax="100" aria-valuetext="평가 대기 · 점수 없음"><div class="fw-maturity-fill" style="width:0%"></div></div>
    <div style="font-size:11px;opacity:.8;margin-top:4px">검증 배점 미확정 · 전체 실행 미검증</div>
  </div>`;
}



/* ======================================================
   ELEMENTS
====================================================== */

const cardsElement =
  document.getElementById("cards");

const searchElement =
  document.getElementById("search");

const countElement =
  document.getElementById("count");

const emptyElement =
  document.getElementById("empty");

const sortElement =
  document.getElementById("sort");
const sortDirectionButton = document.getElementById("sortDirection");
// FORM RANK: default automatic recommendation; unknown metrics stay neutral.
const formRankRoutes={"/formwheel/stack.html":"stack","/formwheel/slide.html":"slide","/formwheel/group.html":"group","/formwheel/law.html":"law","/formwheel/echo.html":"echo","/formwheel/parking.html":"parking","/formwheel/ctf.html":"ctf","/formwheel/eokgga.html":"eokgga","/formwheel/escape.html":"escape","/formwheel/prompt.html":"prompt","/formwheel/two.html":"two","/formwheel/dual-orbit.html":"dual-orbit","/formwheel/loop.html":"loop","/formwheel/polyrhythm.html":"polyrhythm","/formwheel/pulse.html":"pulse","/formwheel/fork-lab.html":"fork-lab","/formwheel/impact-map.html":"impact-map","/formwheel/project-rush.html":"project-rush","/formwheel/unite.html":"unite","/formwheel/secol-lab.html":"secol-lab","/formwheel/afterbeat.html":"afterbeat","/formwheel/workshop":"workshop","/formwheel/typing.html":"typing","/formwheel/tycoon":"tycoon","/formwheel_ruletory":"ruletory","/formwheel/grid.html":"grid","/formwheel/pixel-war.html":"pixel-war","/formwheel/atom.html":"atom","/formwheel/optical-chaos-v4.html":"optical-chaos-v4","/formwheel/alarm.html":"alarm","/formwheel/random-lab.html":"random-lab","/formwheel/code.html":"code","/formwheel/daily-challenge.html":"daily-challenge","/formwheel/beta-lab.html":"beta-lab","/formwheel/festival.html":"festival","/formwheel/party.html":"party","/formwheel/sudoku.html":"sudoku","/formwheel/calendar.html":"calendar","/formwheel/edu.html":"edu","/formwheel/sports":"sports","/formwheel/board":"board","/formwheel_sync":"sync","/formwheel_scribble":"scribble","/formwheel_whiteboard":"whiteboard","/formwheel_paint":"paint","/formwheel_animation":"animation","/formwheel_mix":"mix","/formwheel_glitch":"glitch","/formwheel_maze":"maze","/formwheel_wheel":"wheel","/formwheel_quiz":"quiz","/formwheel_decode":"decode","/formwheel_edit":"edit","/formwheel_tool":"tool","/formwheel_vote":"vote","/formwheel_check":"check","/formwheel_ai":"ai","/formwheel_wiki":"wiki","/formwheel_aqs":"aqs","/formwheel_spotlight":"spotlight","/formwheel_story":"story","/formwheel_pvp":"pvp","/formwheel_territory":"territory","/formwheel_cook":"cook","/formwheel_battle":"battle","/formwheel_bomb":"bomb","/formwheel_reflex":"reflex","/formwheel_spy":"spy","/formwheel_clicker":"clicker","/formwheel_marble":"marble","/formwheel_gcrown":"gcrown","/formwheel_time":"time","/formwheel_music":"music","/formwheel_piano":"piano","/formwheel_balance":"balance","/formwheel_vault":"vault","/formwheel/optical-chaos.html":"optical-chaos-v4","/formwheel/optical-chaos-v2.html":"optical-chaos-v4","/formwheel/optical-chaos-v3.html":"optical-chaos-v4"};
// Score weights must exist before the first guest/default FormRank render.
const pickWeights=[3,2,2,1];
let formRankSnapshot=null;
let formRankView=new Map();
function formRankCatalogRoute(project){
  try{
    const url=new URL(project.url);
    if(url.origin!=="https://semicolonxss.github.io")return null;
    const route=url.pathname.toLowerCase().replace(/\/index\.html$/,"").replace(/\/$/,"");
    return /^(?:\/formwheel\/[a-z0-9][a-z0-9_.-]*(?:\/[a-z0-9][a-z0-9_.-]*)*|\/formwheel_[a-z0-9][a-z0-9_-]*(?:\/[a-z0-9][a-z0-9_.-]*)*)$/.test(route)?route:null;
  }catch{return null}
}
function formRankKey(project){
  const route=formRankCatalogRoute(project);
  if(!route)return null;
  if(Object.hasOwn(formRankRoutes,route))return formRankRoutes[route];
  // Stable ID for new catalog pages. Keep legacy tracked IDs unchanged.
  let hash=2166136261;for(const ch of route){hash^=ch.charCodeAt(0);hash=Math.imul(hash,16777619)}
  const slug=route.slice(1).replace(/[^a-z0-9]+/g,"-").slice(0,60).replace(/-+$/,"");
  return "auto-"+slug+"-"+(hash>>>0).toString(36);
}
function formRankCatalogEntries(list=projects){
  const entries=[],ids=new Set(),routes=new Set();
  for(const project of list){
    if(project.mergedInto||project.retired)continue;
    const route=formRankCatalogRoute(project),id=formRankKey(project);
    if(!id||ids.has(id)||routes.has(route))throw Error("Invalid or duplicate rank catalog route: "+project.name);
    ids.add(id);routes.add(route);entries.push({id,route});
  }
  return entries;
}
// Owner-confirmed retirement markers. Future entries may also use retired:true
// in the canonical catalog; disappearance alone never creates a retirement.
const formRankRetiredIds=["button",formRankKey({url:"https://semicolonxss.github.io/Formwheel/duck.html"})];
function formRankCatalogLifecycle(list=projects){
 const byName=new Map(list.map(p=>[p.name,p])),active=new Set(formRankCatalogEntries(list).map(p=>p.id)),result={};
 for(const id of formRankRetiredIds)if(id&&!active.has(id))result[id]={kind:"retired"};
 for(const p of list){
  const id=formRankKey(p);if(!id||active.has(id))continue;
  if(p.retired){result[id]={kind:"retired"};continue;}
  if(p.mergedInto){
   const target=byName.get(p.mergedInto),targetId=target&&formRankKey(target);
   if(!targetId||targetId===id)throw Error("Invalid project merger: "+p.name);
   result[id]={kind:"merged",targetId};
  }
 }
 return result;
}
function dailyPickHash(value,day){
  // Deterministic daily recommendation seed; independent of FormRank ordering.
  let h=2166136261;
  for(const c of String(day)+":"+value){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
  return h>>>0;
}
function formRankMaturityPoints(value){
  if(value==null||!Number.isFinite(value)||value<0||value>100)return -1;
  return value>=50?Math.min(5,Math.floor((value-50)/10)+1):-Math.min(5,Math.ceil((50-value)/10));
}
function formRankFwesPoints(reviewed){
  // FWES is a provisional /10 static review covering 14% of the standard, not a full runtime rating.
  // Reuse the existing bounded -5..+5 score bands; no score means no adjustment.
  return Number.isSafeInteger(reviewed)&&reviewed>=0&&reviewed<=1000?formRankMaturityPoints(reviewed/10):0;
}
const reviewStages={
  test:{label:"실전 테스트",points:-2,bg:"#e6f8f4",ink:"#075c51",border:"#70c3b3"},
  yellow:{label:"노랑 · 검증 중",points:-7,bg:"#fff8dc",ink:"#694600",border:"#dbb440"},
  red:{label:"빨강 · 수정 필요",points:-15,bg:"#fff0f0",ink:"#962332",border:"#e88f98"}
};
function reviewStage(name){
  if(!Object.hasOwn(constructionWarnings,name))return "clear";
  // 2026-12-28: remaining Firebase test notices cleared after production smoke tests.
  // Spy is a trusted-host friendly game; Chat public moderation and competitive rankings are not restored.
  return "yellow";
}
function matchesReview(name,filter){
  const stage=reviewStage(name);
  return filter==="all" || (filter==="review" ? stage!=="clear" : stage===filter);
}
function formRankEvaluate(project,at,picks,signals,model=4,qualityMode="fwes"){
  const parts=[];
  const add=(label,points)=>parts.push({label,points});
  const bonus=picks.get?.(project.url);
  if(bonus?.past)add("4 PICK 누적 · 어제까지",bonus.past);
  if(bonus?.today)add("오늘의 4 PICK",bonus.today);
  if(qualityMode==="legacy-maturity"){
    // Keep the independent DAILY PICK selection inputs unchanged.
    const maturity=maturityScore(project.name);
    add(maturity==null?"개발 진행률 평가 대기":"개발 진행률 추정 · "+maturity+"%",formRankMaturityPoints(maturity));
  }else{
    const reviewed=Object.hasOwn(projectFwesReview,project.name)?projectFwesReview[project.name]:null;
    const known=Number.isSafeInteger(reviewed)&&reviewed>=0&&reviewed<=1000;
    add(known?"FWES 잠정 품질 · "+(reviewed/100).toFixed(2)+"/10":"FWES 품질 · 평가 대기",formRankFwesPoints(reviewed));
  }
  // The existing Hub Firebase review notice is a status penalty, not a measured outage.
  const review=reviewStages[reviewStage(project.name)];
  if(review)add("Firebase 점검 공지 · "+review.label,review.points);
  const age=at-Date.parse(project.addedAt);
  if(!project.indexedAt&&Number.isFinite(age)&&age>=0){
    if(age<7*86400000)add("최근 허브 등록",5);
    else if(age<14*86400000)add("14일 내 허브 등록",2);
  }
  const key=formRankKey(project),row=key?signals?.[key]:null;
  const updateAge=at-row?.updatedAt;
  if(Number.isFinite(updateAge)&&updateAge>=0){
    if(updateAge<86400000)add("24시간 내 업데이트",4);
    else if(updateAge<3*86400000)add("3일 내 업데이트",3);
    else if(updateAge<7*86400000)add("7일 내 업데이트",2);
    else if(updateAge<14*86400000)add("14일 내 업데이트",1);
    else if(updateAge>=90*86400000)add("90일 이상 미업데이트",-8);
    else if(updateAge>=60*86400000)add("60일 이상 미업데이트",-6);
    else if(updateAge>=30*86400000)add("30일 이상 미업데이트",-3);
    else if(updateAge>=21*86400000)add("21일 이상 미업데이트",-1);
  }
  // Older aggregates remain readable during the transition to model 4.
  if(![2,3,4].includes(model)){
    const b=row?.bonuses;
    if([3,5].includes(b?.weekly))add(b.weekly===5?"주간 활동 TOP 10%":"주간 활동 TOP 30%",b.weekly===5?8:5);
    if(b?.growth===4)add("주간 활동 50% 이상 상승",4);
    if(b?.streak===3)add("COMBO · 3일 연속 성장",3);
    if([3,5].includes(b?.live))add("최근 5분 접속 보너스",b.live===5?12:8);
  }else{
    const b=row?.points;
    const band=(key,label,allowed)=>{if(allowed.includes(b?.[key]))add(label,b[key])};
    const visitorBand=(key,label,allowed)=>{
      const value=b?.[key],top=allowed[allowed.length-1];
      const maxBonus=Math.floor(4*Math.log2(Number.MAX_SAFE_INTEGER/50));
      const decimalMax=Math.round((top+4*Math.log2(Number.MAX_SAFE_INTEGER/40))*100)/100;
      const validDecimal=model===4&&Number.isFinite(value)&&value>top&&value<=decimalMax&&Math.round(value*100)/100===value;
      if(allowed.includes(value)||(model===3&&Number.isSafeInteger(value)&&value>top&&value<=top+maxBonus)||validDecimal)add(label,value);
    };
    visitorBand("weekUsers","최근 7일 이용자",[6,10,14,18]);
    visitorBand("todayUsers","오늘 이용자",[3,6,9]);
    band("returning","최근 30일 재방문율",[6,10,14,18]);
    band("live","최근 5분 실시간 접속",[8,12,18]);
    if([5,8].includes(b?.weekly))add(b.weekly===8?"주간 활동 TOP 10%":"주간 활동 TOP 30%",b.weekly);
    band("lifetime","누적 이용자",[2,3,4,5]);
    band("monthUsers","최근 30일 이용자",[1,2,3]);
    band("sessions","최근 30일 세션 수",[1,2,3]);
    band("engagement","최근 30일 참여 활동",[1,2,3]);
    band("consistency","최근 7일 이용 꾸준함",[1,2,3]);
    if([2,4,6,-2].includes(b?.growth))add(b.growth<0?"주간 활동 감소":"주간 활동 증가",b.growth);
    if([1,2,3].includes(b?.streak))add("COMBO · "+b.streak+"일 연속 성장",b.streak);
  }
  return {score:Math.round((100+parts.reduce((sum,p)=>sum+p.points,0))*100)/100,parts};
}
// Score parts, excluding the base 100, are the only tie-break inputs.
function formRankTieMetrics(parts){
  return {
    penalty:Math.round(parts.reduce((sum,p)=>sum+Math.max(0,-p.points),0)*100)/100,
    positiveCount:parts.filter(p=>p.points>0).length
  };
}
function formRankCompare(a,b){
  return b.score-a.score||a.penalty-b.penalty||a.positiveCount-b.positiveCount;
}
// Random display order is assigned once per page load, and never decides the rank.
const formRankDisplayKeys=new Map();
function formRankDisplayKey(url){
  if(!formRankDisplayKeys.has(url))formRankDisplayKeys.set(url,Math.random());
  return formRankDisplayKeys.get(url);
}
function formRankAssignRanks(rows){
  const sorted=rows.map(row=>({...row,...formRankTieMetrics(row.parts),
    displayKey:formRankDisplayKey(row.project?.url??row.url)
  })).sort((a,b)=>formRankCompare(a,b)||a.displayKey-b.displayKey);
  let rank=0;
  return sorted.map((row,i)=>{
    if(i===0||formRankCompare(sorted[i-1],row)!==0)rank=i+1;
    const tied=(i>0&&formRankCompare(sorted[i-1],row)===0)||
      (i+1<sorted.length&&formRankCompare(row,sorted[i+1])===0);
    return {...row,rank,tied,displayOrder:i};
  });
}
function formRankBuildView(at=Date.now()){
  const day=kstDay(at);
  const picks=pickScores(day);
  const fresh=formRankSnapshot&&at-formRankSnapshot.updatedAt<=3600000&&formRankSnapshot.league?.day===day;
  const league=fresh?formRankSnapshot.league:null;
  const previous=[2,3,4].includes(league?.model)&&league.previous?.model===league.model&&league.previous.day===day-1?league.previous:null;
  const makeRows=(time,pickSet,signals,history=false,model=4)=>projects.filter(project=>!project.mergedInto&&!project.retired&&(!history||!Number.isFinite(Date.parse(project.addedAt))||Date.parse(project.addedAt)<=time)).map(project=>({
    project,...formRankEvaluate(project,time,pickSet,signals,model)
  }));
  const assignRanks=rows=>new Map(formRankAssignRanks(rows).map(row=>[row.project.url,row]));
  const current=assignRanks(makeRows(at,picks,league?.projects,false,league?.model||1));
  let prior=null;
  if(previous){
    const end=(day*86400000)-9*3600000-1;
    const priorAt=Number.isFinite(previous.snapshotAt)&&kstDay(previous.snapshotAt)===day-1?previous.snapshotAt:end;
    const priorPicks=pickScores(day-1);
    prior=assignRanks(makeRows(priorAt,priorPicks,previous.projects,true,previous.model));
  }
  const book=formRankSnapshot?.picks;
  const priorPickKnown=book?.day!==day||book.previous?.day===day-1||
    !Array.from(pickScores(day-1).values()).some(b=>b.past>0);
  for(const [key,row] of current){
    const old=prior?.get(key);
    // Do not claim day-over-day change for a project not yet in the Hub yesterday.
    const existed=Date.parse(row.project.addedAt)<day*86400000-9*3600000;
    row.delta=old&&existed?Math.round((row.score-old.score)*100)/100:null;
    // A legacy pick book has no previous-day slot breakdown. Wait for a verified
    // breakdown before claiming movement that depends on the positive-item count.
    row.rankDelta=old&&existed&&priorPickKnown?old.rank-row.rank:null;
    row.serverKnown=!!(league&&formRankKey(row.project)&&league.projects?.[formRankKey(row.project)]);
    row.activityKnown=league?.projects?.[formRankKey(row.project)]?.activityQualified===true;
    const metrics=fresh?formRankSnapshot.projects?.[formRankKey(row.project)]:null;
    row.visitorCounts=row.activityKnown&&Number.isSafeInteger(metrics?.unique)&&metrics.unique>=5&&Number.isSafeInteger(metrics?.visits)&&metrics.visits>=metrics.unique?{unique:metrics.unique,visits:metrics.visits}:null;
  }
  return current;
}
// Market quotes are the exact Hub score/rank formula evaluated at the
// trusted public snapshot timestamp. Never turn fallback 100 into a quote.
function formRankMarketCatalog(){
  return projects.filter(p=>!p.mergedInto&&!p.retired&&formRankKey(p)).map(p=>({id:formRankKey(p),name:p.name,icon:p.icon,description:p.description,url:p.url,serverKnown:false}));
}
function formRankMarketSnapshot(at=Date.now()){
  const snapshot=formRankSnapshot,league=snapshot?.league,day=kstDay(at);
  const quoteAt=league?.snapshotAt;
  if(snapshot?.schema!==2||!Number.isSafeInteger(snapshot.updatedAt)||snapshot.updatedAt>at+60000||at-snapshot.updatedAt>3600000||
     !Number.isSafeInteger(quoteAt)||quoteAt>at+60000||at-quoteAt>3600000||kstDay(quoteAt)!==day||league.day!==day||
     ![2,3,4].includes(league.model)||snapshot.picks?.day!==day)return null;
  const view=[...formRankBuildView(quoteAt).values()];
  const rows=view.filter(r=>formRankKey(r.project)).map(r=>({
    id:formRankKey(r.project),name:r.project.name,icon:r.project.icon,description:r.project.description,url:r.project.url,score:r.score,rank:r.rank,tied:r.tied,
    delta:r.delta,rankDelta:r.rankDelta,serverKnown:r.serverKnown,activityKnown:r.activityKnown,
    parts:r.parts.map(p=>({label:p.label,points:p.points}))
  }));
  const old=league.previous;
  const prior=old?.day===day-1&&old.model===league.model&&Number.isSafeInteger(old.snapshotAt)&&
    kstDay(old.snapshotAt)===day-1&&snapshot.picks?.previous?.day===day-1?{
      day:old.day,at:old.snapshotAt,model:old.model,
      rows:rows.filter(r=>old.projects?.[r.id]&&Number.isFinite(r.delta)).map(r=>({
        id:r.id,serverKnown:true,score:Math.round((r.score-r.delta)*100)/100,
        rank:Number.isSafeInteger(r.rankDelta)?r.rank+r.rankDelta:null
      }))
    }:null;
  return {day,at:quoteAt,model:league.model,rows,prior};
}
function formRankScore(project){return formRankView.get(project.url)?.score??100}
function formRankCard(project){
  const row=formRankView.get(project.url);if(!row)return "";
  return `<button type="button" class="fw-rank-league" data-rank-url="${escapeHTML(project.url)}" aria-haspopup="dialog" aria-label="FormRank ${row.score}점 · 상세 내역" style="display:block;margin-top:4px;padding:4px 0;min-height:36px;width:fit-content;max-width:100%;border:0;border-radius:6px;background:transparent;color:inherit;font:800 16px/1.4 system-ui,sans-serif;cursor:pointer;text-align:left">${row.score}점</button>`;
}
function formRankPopupContent(row){
  const signed=n=>n>0?"+"+n:String(n);
  const delta=row.delta==null?"":` <small title="전날 마지막 집계 기준 · 현재 카탈로그로 재계산">(${signed(row.delta)})</small>`;
  const movement=row.rankDelta==null?"":` · ${row.rankDelta===0?"순위 유지":row.rankDelta>0?"▲ "+row.rankDelta:"▼ "+Math.abs(row.rankDelta)}`;
  return `<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
    <div style="min-width:0"><div style="font-size:12px;font-weight:700;color:#606780">FORM RANK</div>
      <h2 id="fw-rank-dialog-title" style="margin:4px 0;font-size:20px;line-height:1.3;overflow-wrap:anywhere">${escapeHTML(row.project.name)}</h2>
      <strong style="font-size:32px;font-variant-numeric:tabular-nums">${row.score}점</strong>${delta}
      <div style="font-size:13px;margin:2px 0 8px">${row.tied?"공동 ":""}${row.rank}위${movement}</div>
    </div>
    <button type="button" data-rank-close aria-label="순위 상세 닫기" autofocus style="flex:none;width:44px;height:44px;padding:0;border:1px solid #d9dce8;border-radius:12px;background:#f3f5fa;color:#202438;font-size:25px;line-height:1;cursor:pointer">×</button>
  </div>
  <div style="font-size:12px;margin-bottom:8px;color:#606780">동점 기준 · 감점 합계 −${row.penalty}점 · 가산점 ${row.positiveCount}개</div>
  <div style="border-top:1px solid #d9dce8;border-bottom:1px solid #d9dce8;padding:10px 0;display:grid;gap:7px;font-size:14px">
    <div style="display:flex;justify-content:space-between;gap:12px"><span>기본 점수</span><strong>100</strong></div>
    ${row.parts.map(p=>`<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span style="overflow-wrap:anywhere">${escapeHTML(p.label)}</span><strong style="border-radius:5px;padding:1px 6px;background:${p.points>0?"#e5f7e9":p.points<0?"#fce8e6":"#eef1f4"};color:${p.points>0?"#155724":p.points<0?"#922525":"#596273"};white-space:nowrap;font-variant-numeric:tabular-nums">${signed(p.points)}</strong></div>`).join("")}
  </div>
  <div style="margin-top:10px;font-size:12px;line-height:1.6;color:#606780">
    ${row.visitorCounts?'<div>누적 고유 방문자 '+row.visitorCounts.unique.toLocaleString("ko-KR")+'명 · 누적 방문 '+row.visitorCounts.visits.toLocaleString("ko-KR")+'회</div>':""}
    ${!row.serverKnown?'<div>서버 지표 집계 대기 · 해당 지표만 제외</div>':!row.activityKnown?'<div>활동 데이터 부족 · 고유 방문자 5명 미만 또는 미수집 · 활동 지표 제외</div>':""}
    ${row.parts.some(p=>p.label.startsWith("Firebase 점검 공지"))?'<div>Firebase: 기존 점검 공지 기준 · 실시간 장애 감지 아님</div>':""}
    <div>FWES는 정적 소스 부분평가(배점 14%)의 잠정 점수입니다. 나머지 86% 및 실제 실행은 미검증입니다. 점수 없는 프로젝트는 0점 가감입니다.</div>
  </div>`;
}
function openFormRankPopup(trigger){
  const row=formRankView.get(trigger.dataset.rankUrl);if(!row)return;
  const old=document.getElementById("fw-rank-dialog");if(old)return;
  const dialog=document.createElement("dialog");
  dialog.id="fw-rank-dialog";dialog.setAttribute("aria-labelledby","fw-rank-dialog-title");
  dialog.style.cssText="position:fixed;inset:0;margin:auto;width:min(92vw,420px);max-width:calc(100vw - 24px);max-height:85vh;max-height:85dvh;overflow:auto;box-sizing:border-box;padding:20px;border:1px solid #d9dce8;border-radius:18px;background:#fff;color:#202438;box-shadow:0 16px 60px #1115;font:14px/1.5 system-ui,sans-serif;z-index:2147483646";
  dialog.innerHTML=formRankPopupContent(row);
  document.body.append(dialog);
  const cleanup=()=>{
    dialog.remove();
    if(trigger.isConnected)trigger.focus({preventScroll:true});
    else [...cardsElement.querySelectorAll(".fw-rank-league")].find(el=>el.dataset.rankUrl===trigger.dataset.rankUrl)?.focus({preventScroll:true});
  };
  const close=()=>{if(typeof dialog.close==="function"&&dialog.open)dialog.close();else cleanup()};
  dialog.querySelector("[data-rank-close]").addEventListener("click",close);
  dialog.addEventListener("close",cleanup,{once:true});
  dialog.addEventListener("click",e=>{if(e.target===dialog)close()});
  dialog.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();close()}});
  if(typeof dialog.showModal==="function")dialog.showModal();
  else {dialog.setAttribute("open","");dialog.setAttribute("role","dialog");dialog.setAttribute("aria-modal","true");dialog.querySelector("[data-rank-close]").focus()}
}
function bindFormRankPopup(container){
  container.addEventListener("click",event=>{
    const trigger=event.target.closest("button.fw-rank-league");
    if(!trigger||!container.contains(trigger))return;
    event.preventDefault();
    event.stopPropagation();
    openFormRankPopup(trigger);
  });
}
const autoOption = document.createElement("option");
autoOption.value = "formrank";
autoOption.textContent = "FORM RANK · 기본 100점";
sortElement.prepend(autoOption);
sortElement.value = "formrank";
let sortAscending = false;
function updateSortDirectionButton(){
  if (!sortDirectionButton) return;
  sortDirectionButton.textContent = sortAscending ? "↑" : "↓";
  sortDirectionButton.title = sortAscending ? "오름차순 · 클릭하면 내림차순" : "내림차순 · 클릭하면 오름차순";
  sortDirectionButton.setAttribute("aria-label", sortDirectionButton.title);
  sortDirectionButton.setAttribute("aria-pressed", String(sortAscending));
}
sortDirectionButton?.addEventListener("click",()=>{sortAscending=!sortAscending;updateSortDirectionButton();render();});
updateSortDirectionButton();

const filterButtons =
  [...document.querySelectorAll(".categoryButtons .filterButton[data-filter]")];


/* ======================================================
   STATE
====================================================== */

let currentFilter = "all";
const favoriteStorageKey = "formwheel-hub-pinned-games-v1";
function sanitizePinnedGames(value){
 const valid=new Set(projects.filter(p=>p.category==='game'||p.hubCommon).map(p=>p.name));
 return [...new Set((Array.isArray(value)?value:[]).filter(name=>typeof name==='string'&&valid.has(name)))];
}
function readPinnedGames(){try{return sanitizePinnedGames(JSON.parse(localStorage.getItem(favoriteStorageKey)||'[]'));}catch{return [];}}
let pinnedGames=readPinnedGames();
const favoriteToggle = document.getElementById("fw-favorites-toggle");
const favoritePanel = document.getElementById("fw-favorites-panel");
const favoriteOptions = document.getElementById("fw-favorites-options");
const favoriteCount = document.getElementById("fw-favorites-count");
function savePinnedGames(){
  try { localStorage.setItem(favoriteStorageKey, JSON.stringify(pinnedGames)); } catch (_) {}
  updateFavoriteControls();
  render();
}
function updateFavoriteControls(){
  favoriteCount.textContent = pinnedGames.length ? "(" + pinnedGames.length + ")" : "";
  favoriteOptions.querySelectorAll('input[type="checkbox"]').forEach(input => {
    input.checked = pinnedGames.includes(input.value);
  });
}
if (favoriteToggle && favoritePanel && favoriteOptions) {
  favoriteOptions.innerHTML = projects.filter(p => (p.category === "game" || p.hubCommon) && !p.mergedInto && !p.hubHidden && !p.retired)
    .sort((a,b) => a.name.localeCompare(b.name,"ko"))
    .map(p => '<label><input type="checkbox" value="' + escapeHTML(p.name) + '"><span>' + escapeHTML(p.icon || "🎮") + ' ' + escapeHTML(p.name) + '</span></label>').join("");
  favoriteOptions.addEventListener("change", e => {
    if (!e.target.matches('input[type="checkbox"]')) return;
    const name = e.target.value;
    pinnedGames = pinnedGames.filter(item => item !== name);
    if (e.target.checked) pinnedGames.push(name);
    savePinnedGames();
  });
  favoriteToggle.addEventListener("click", () => {
    favoritePanel.hidden = !favoritePanel.hidden;
    favoriteToggle.setAttribute("aria-expanded", String(!favoritePanel.hidden));
  });
  document.getElementById("fw-favorites-clear")?.addEventListener("click", () => {
    pinnedGames = [];
    savePinnedGames();
  });
  updateFavoriteControls();
}
// Maintenance notices are advisory: never block otherwise working offline gameplay.
const constructionWarnings = {
};

const modeFilter = document.getElementById("modeFilter");
const firebaseFilter = document.createElement("select");
firebaseFilter.id = "firebaseFilter";
firebaseFilter.setAttribute("aria-label", "Firebase 연동 상태");
for (const [value,label] of [["all","전체 Firebase 상태"],["review","전체 점검 대상"],["test","실전 테스트 (-2점)"],["yellow","노랑 · 검증 중 (-7점)"],["red","빨강 · 수정 필요 (-15점)"],["clear","공사 중 표시 없음"]]) { const option = document.createElement("option"); option.value = value; option.textContent = label; firebaseFilter.append(option); }
const firebaseLabel = document.createElement("label"); firebaseLabel.append("Firebase ", firebaseFilter); document.getElementById("difficultyFilter").closest("label").after(firebaseLabel);

const connectionFilter = document.getElementById("connectionFilter");
const difficultyFilter = document.getElementById("difficultyFilter");
const resetFilters = document.getElementById("resetFilters");


/* ======================================================
   LABELS
====================================================== */

const categoryLabel = {

  game:"게임",

  tool:"도구",

  create:"창작"

};


const modeLabel = {

  solo:"1인",

  multi:"다인",

  both:"1인 · 다인"

};


const connectionLabel = {

  online:"온라인",

  offline:"오프라인"

};


/* ======================================================
   RENDER
====================================================== */

// BEGIN HUB DISCOVERY 1A — local catalogue hints, no telemetry or rank changes.
const hubDurationGroups = {
  quick: ["Clicker","Reflex","Random Lab","DAILY CHALLENGE","PIXEL WAR","억까 맞추기.io","PREDICT"],
  short: ["FORM STACK","FORM SLIDE","FORM LAW","FORM ECHO","FORM PARKING","Grid","Optical Chaos","DUAL ORBIT","Polyrhythm","Pulse","AFTERBEAT","Glitch","Sports","Maze","Time","Dice Duel","Piano","Cook","Marble","Bomb","Wheel Battle","Fate","GCrown","Territory","Balance","Vault"],
  long: ["FORM GENESIS","FORM NEXUS","Escape","CITY TYCOON","RULETORY","Sudoku","Board","SYNC","Scribble","Mix","PVP","Spy","Risk","CHAOS HOLD'EM","Story","Music"],
};
const hubDurationLabels = {quick:"약 1분 체험",short:"약 5분 체험",long:"10분+ 여유롭게",free:"자유 이용",unknown:"시간 미분류"};
// Confirmed by play controls/markup in the named project's current source. Unlisted is
// explicitly unknown rather than assuming touchscreen or keyboard support.
const hubControlHints = {
  "Board":["키보드","터치","마우스"],
  "Escape":["키보드","터치"],
  "DUAL ORBIT":["키보드","터치"],
  "Pulse":["키보드","터치"],
  "Sports":["키보드","터치"],
  "Glitch":["키보드","터치"],
  "Time":["키보드","터치"],
  "Optical Chaos":["마우스","터치"],
  "CITY TYCOON":["마우스","터치"],
  "RULETORY":["마우스","터치"],
  "PIXEL WAR":["마우스","터치"],
  "억까 맞추기.io":["키보드","터치","마우스"],
  "TWO":["키보드","터치","마우스"],
  "Territory":["터치","마우스"],
  "Spy":["터치","마우스"],
  "Bomb":["터치","마우스"],
  "Dice Duel":["터치","마우스"],
  "GCrown":["터치","마우스"],
  "Fate":["터치","마우스"],
  "Piano":["터치","마우스"],
  "Balance":["터치","마우스"],
  "Vault":["터치","마우스"],
  "Risk":["터치","마우스"],
  "CHAOS HOLD'EM":["터치","마우스"],
  "Party":["터치","마우스"],
  "Marble":["터치","마우스"],
  "Mix":["터치","마우스"],
  "Cook":["터치","마우스"],
  "FORM GENESIS":["터치","마우스"],
  "FORM NEXUS":["터치","마우스"],
  "FORM PARKING":["키보드","터치"],
  "Grid":["키보드","터치","마우스"],
  "FORM LAW":["키보드","터치","마우스"],
  "FORM STACK":["키보드","터치"],
  "FORM SLIDE":["키보드","터치"],
  "FORM ECHO":["키보드","터치","마우스"],
  "Reflex":["터치","마우스"],
  "Clicker":["터치","마우스"],
  "Random Lab":["터치","마우스"],
  "DAILY CHALLENGE":["터치","마우스"],
  "AFTERBEAT":["키보드","터치"],
  "Polyrhythm":["키보드","터치","마우스"],
  "Sudoku":["키보드","터치","마우스"],
  "Paint":["터치","마우스"],
  "Typing Lab":["키보드"],
  "CODE":["키보드","마우스"],
};
function hubDuration(project){
 if(project.category!=="game")return "free";
 return Object.keys(hubDurationGroups).find(key=>hubDurationGroups[key].includes(project.name))||"unknown";
}
function hubNormalize(value){return String(value??"").normalize("NFKC").toLocaleLowerCase("ko-KR").trim()}
function hubTokens(query){return [...new Set(hubNormalize(query).split(/\s+/).filter(Boolean))].slice(0,20)}
// Online support does not negate an existing local/solo play mode. Offline describes gameplay after the page loads, not installation-free caching.
function hubConnectionLabel(project){return project.connection==="online"&&project.offlineSupported===true?"온라인 · 오프라인":connectionLabel[project.connection]}
function hubConnectionMatches(project,filter){return filter==="all"||project.connection===filter||(filter==="offline"&&project.offlineSupported===true)}
function hubSearchText(project){return hubNormalize([project.name,typeof window!=="undefined"?window.FormwheelI18n?.koreanName(project.name):"",project.description,project.keywords,categoryLabel[project.category],modeLabel[project.mode],hubConnectionLabel(project),project.difficulty,...(hubControlHints[project.name]||[])].filter(Boolean).join(" "))}
function hubSearchMatches(project,tokens){const haystack=hubSearchText(project);return tokens.every(token=>haystack.includes(token))}
// Exact shortcuts use the same normalization and bilingual names as search.
function hubExactName(project,query){
 const normalized=hubNormalize(query);
 if(!normalized)return false;
 const names=[project.name,typeof window!=="undefined"?window.FormwheelI18n?.koreanName(project.name):""];
 return names.some(name=>name&&hubNormalize(name).replace(/\s+/g," ")===normalized.replace(/\s+/g," "));
}
const hubCommonSearchLinks=[
 {name:"PLAY PASSPORT",aliases:["플레이 여권","플레이 패스포트","플레이패스포트"],label:"프로필에서 플레이 여권 열기",href:"./profile.html#play-passport"},
 {name:"TIME CAPSULE",aliases:["타임캡슐","타임 캡슐"],label:"소개 화면에서 타임캡슐 열기",href:"./about.html#time-capsule"}
];
function renderCommonSearch(query){
 const host=document.getElementById("fw-hub-common-search");if(!host)return false;
 const normalized=hubNormalize(query).replace(/\s+/g," ");
 const match=hubCommonSearchLinks.find(item=>[item.name,...item.aliases].some(name=>hubNormalize(name)===normalized));
 host.replaceChildren();host.hidden=!match;
 if(!match)return false;
 const link=document.createElement("a");link.href=match.href;link.textContent=match.label;link.dataset.fwCommonShortcut=match.name;
 host.append(link);
 return true;
}

const durationFilter=document.createElement("select");
durationFilter.id="durationFilter";durationFilter.setAttribute("aria-label","첫 체험 예상 시간");
for(const [key,label] of Object.entries({all:"전체 예상 시간",...hubDurationLabels})){
 const option=document.createElement("option");option.value=key;option.textContent=label;durationFilter.append(option);
}
const hubDurationLabel=document.createElement("label");hubDurationLabel.append("시간(추정) ",durationFilter);
hubDurationLabel.title="첫 체험 예상 시간이며 실제 플레이 시간이나 클리어 보장은 아닙니다.";
difficultyFilter.closest("label").after(hubDurationLabel);
// END HUB DISCOVERY 1A

// BEGIN HUB DISCOVERY 1B
function hubEditDistance(a,b){
 if(a.length>32||b.length>32)return 99;
 const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
 for(let i=0;i<=a.length;i++)d[i][0]=i;
 for(let j=0;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
  d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+Number(a[i-1]!==b[j-1]));
  if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
 }
 return d[a.length][b.length];
}
function hubSuggestionScore(project,tokens){
 const name=hubNormalize(project.name),haystack=hubSearchText(project);
 const words=hubTokens([name,project.keywords||""].join(" "));
 let score=0;
 for(const token of tokens){
  if(name.includes(token))score+=8;
  else if(haystack.includes(token))score+=3;
  else if(token.length>=3&&words.some(w=>w.length>=3&&hubEditDistance(w,token)===1))score+=2;
 }
 return score;
}
function hubSuggestProjects(catalog,tokens,view,limit=3){
 const eligible=catalog.filter(p=>!p.mergedInto&&!p.retired&&!p.hubHidden&&(!["game","create","tool"].includes(view)||p.category===view));
 const matched=eligible.map(p=>({p,score:hubSuggestionScore(p,tokens)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.p.name.localeCompare(b.p.name,"ko"));
 if(matched.length)return {kind:"similar",projects:matched.slice(0,limit).map(x=>x.p)};
 const defaults=["FORM PARKING","Grid","Reflex","CODE","Paint","Tool","Calendar","Note"];
 const fallback=eligible.filter(p=>defaults.includes(p.name)).sort((a,b)=>defaults.indexOf(a.name)-defaults.indexOf(b.name));
 return {kind:"other",projects:[...fallback,...eligible.filter(p=>!fallback.includes(p))].slice(0,limit)};
}
function renderEmptySuggestions(tokens,empty){
 const host=document.getElementById("fw-empty-suggestions");if(!host)return;
 host.replaceChildren();host.hidden=!empty;if(!empty)return;
 const {kind,projects:matches}=hubSuggestProjects(projects,tokens,document.body.dataset.horizonView);
 if(!matches.length){host.hidden=true;return;}
 const title=document.createElement("p");title.textContent=kind==="similar"?"비슷한 프로젝트 · 현재 필터 밖에서도 확인":"다른 프로젝트도 둘러보세요";
 const list=document.createElement("div");list.className="fw-discovery-links";
 for(const project of matches){
  const link=document.createElement("a");link.href=project.url;link.dataset.fwProject=project.name;link.textContent=(project.icon||"✦")+" "+project.name;link.title=project.description||project.name;list.append(link);
 }
 host.append(title,list);
}
const hubTrialNames=["Reflex","Random Lab","Clicker"];
const hubFeaturedNames=["FORM PARKING","Grid","Clicker","Sudoku"];
function hubRediscoveryHash(value,day){
 let hash=2166136261;for(const c of value+"@"+day){hash=Math.imul(hash^c.charCodeAt(0),16777619)}return (hash>>>0);
}
function hubRediscoveryProjects(catalog,day,excluded,exposure,previous=[],limit=3){
 const at=day*86400000-9*3600000;
 const candidates=catalog.filter(p=>{
  const created=Date.parse(p.addedAt);
  return !p.mergedInto&&!p.retired&&!p.hubHidden&&!p.maintenance&&!p.underConstruction&&!Object.hasOwn(constructionWarnings,p.name)&&!excluded.includes(p.name)&&Number.isFinite(created)&&at-created>=30*86400000&&["game","create","tool"].includes(p.category);
 }).sort((a,b)=>Number(previous.includes(a.name))-Number(previous.includes(b.name))||Math.min(100,exposure(a.name)||0)-Math.min(100,exposure(b.name)||0)||hubRediscoveryHash(a.name,day)-hubRediscoveryHash(b.name,day)||a.name.localeCompare(b.name,"ko"));
 const balanced=["game","create","tool"].map(category=>candidates.find(p=>p.category===category)).filter(Boolean);
 return [...balanced,...candidates.filter(p=>!balanced.includes(p))].slice(0,limit);
}
const rediscoverKey="fw-hub-rediscovery-v1";
function renderRediscovery(picks,day){
 const host=document.getElementById("fw-rediscover"),list=document.getElementById("fw-rediscover-list");if(!host||!list)return;
 const excluded=[...hubTrialNames,...hubFeaturedNames,...picks.map(p=>p.name)];
 let saved=null;try{saved=JSON.parse(localStorage.getItem(rediscoverKey)||"null")}catch{}
 const valid=hubRediscoveryProjects(projects,day,excluded,discoveryCount,[],projects.length);
 const byName=new Map(valid.map(p=>[p.name,p]));
 const savedNames=Array.isArray(saved?.names)&&saved.names.every(n=>typeof n==="string")?saved.names:[];
 let chosen=saved?.day===day&&savedNames.length===3&&new Set(savedNames).size===3&&savedNames.every(n=>byName.has(n))?savedNames.map(n=>byName.get(n)):hubRediscoveryProjects(projects,day,excluded,discoveryCount,saved?.day===day-1?savedNames:[]);
 try{localStorage.setItem(rediscoverKey,JSON.stringify({day,names:chosen.map(p=>p.name)}))}catch{}
 list.replaceChildren();host.hidden=!chosen.length;
 for(const p of chosen){const a=document.createElement("a");a.href=p.url;a.dataset.fwProject=p.name;a.textContent=(p.icon||"✦")+" "+p.name;a.title=p.description||p.name;list.append(a);}
}
// END HUB DISCOVERY 1B

// Verified guest-screen captures. Newly registered projects have a truthful pending state until captured.
function generatedThumbnail(project){
  const colors = {
    AQS:["#241b58","#8065f6"], Spotlight:["#3d237b","#e49b39"],
    Story:["#172c64","#6178db"], Wiki:["#16476a","#38b6a5"]
  };
  const palette = {
    blue:["#123c72","#3687d5"], purple:["#382067","#9764da"],
    indigo:["#202956","#6679d9"], orange:["#753313","#e99b3d"],
    cyan:["#104e63","#42b8cf"], green:["#155443","#4bb88f"],
    red:["#741e35","#df5975"], gray:["#313a50","#8795aa"]
  };
  // Consistent thumbnail backgrounds by project category.
  // Keep individual icons, names and decorative shapes unchanged.
  const categoryColors = {
    game:["#234B9B","#518BE8"],  // 게임: blue
    tool:["#176858","#45AF9B"],  // 도구: teal
    create:["#6A3A98","#A177D4"]    // 창작: violet
  };
  const [start,end] = categoryColors[project.category] || colors[project.name] || palette[project.className] || ["#263158","#717db0"];
  const name = escapeHTML(project.name);
  const icon = escapeHTML(project.icon || "✦");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient></defs>
    <rect width="1200" height="630" rx="38" fill="url(#g)"/>
    <circle cx="1050" cy="100" r="250" fill="#ffffff" opacity=".07"/>
    <circle cx="120" cy="600" r="290" fill="#ffffff" opacity=".06"/>
    <text x="72" y="108" fill="#ffffff" opacity=".8" font-size="34" font-family="Arial,sans-serif" font-weight="bold">FORMWHEEL PROJECT</text>
    <text x="600" y="315" font-size="142" text-anchor="middle" font-family="Apple Color Emoji,Segoe UI Emoji,sans-serif">${icon}</text>
    <text x="600" y="475" fill="#ffffff" font-size="100" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold">${name}</text>
    <rect x="72" y="554" width="1056" height="3" rx="2" fill="#ffffff" opacity=".4"/>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
const hubGamePreviews=Object.freeze({
  "FORM SLIDE": "slide",
  "FORM LAW": "p02-form-law",
  "FORM ECHO": "p03-form-echo",
  "PREDICT": "p04-predict",
  "FORM GENESIS": "p05-form-genesis",
  "FORM PARKING": "parking",
  "FORM NEXUS": "p07-form-nexus",
  "FORMWHEEL CTF": "p08-formwheel-ctf",
  "억까 맞추기.io": "p09-io",
  "Escape": "p10-escape",
  "TWO": "p11-two",
  "DUAL ORBIT": "p12-dual-orbit",
  "Polyrhythm": "p13-polyrhythm",
  "Pulse": "p14-pulse",
  "UNITE FINALE": "p15-unite-finale",
  "SECOL LAB": "p16-secol-lab",
  "명예의 전당": "p17-",
  "AFTERBEAT": "p18-afterbeat",
  "Workshop": "p19-workshop",
  "Typing Lab": "p20-typing-lab",
  "CITY TYCOON": "p21-city-tycoon",
  "RULETORY": "p22-ruletory",
  "Grid": "grid",
  "PIXEL WAR": "p24-pixel-war",
  "Optical Chaos": "p25-optical-chaos",
  "Random Lab": "p26-random-lab",
  "CODE": "p27-code",
  "Formwheel SNS": "p28-formwheel-sns",
  "BETA LAB": "p29-beta-lab",
  "Rapid 2.0": "p30-rapid-2-0",
  "Party": "p31-party",
  "Sudoku": "p32-sudoku",
  "Calendar": "p33-calendar",
  "EDU": "p34-edu",
  "Sports": "p35-sports",
  "Board": "board",
  "SYNC": "p37-sync",
  "Scribble": "p38-scribble",
  "Paint": "p39-paint",
  "Mix": "p40-mix",
  "Glitch": "p41-glitch",
  "Maze": "p42-maze",
  "Form": "p43-form",
  "Wheel": "p44-wheel",
  "Quiz": "p45-quiz",
  "Edit": "p46-edit",
  "Tool": "p47-tool",
  "Check": "p48-check",
  "Note": "p49-note",
  "Chat": "p50-chat",
  "AI": "p51-ai",
  "Wiki": "p52-wiki",
  "AQS": "p53-aqs",
  "Story": "p54-story",
  "PVP": "p55-pvp",
  "Territory": "p56-territory",
  "Cook": "p57-cook",
  "Bomb": "p58-bomb",
  "Wheel Battle": "p59-wheel-battle",
  "Reflex": "p60-reflex",
  "Spy": "p61-spy",
  "Clicker": "p62-clicker",
  "Dice Duel": "p63-dice-duel",
  "Marble": "p64-marble",
  "GCrown": "p65-gcrown",
  "Fate": "p66-fate",
  "Time": "p67-time",
  "Music": "p68-music",
  "Piano": "p69-piano",
  "Balance": "p70-balance",
  "Vault": "p71-vault",
  "Risk": "p72-risk",
  "CHAOS HOLD'EM": "p73-chaos-hold-em",
  "FORM GROUP": "p74-form-group"
});
const hubPreviewGenres={"FORM PARKING":"주차 퍼즐","Grid":"전략 미로","Board":"보드·턴 전략","FORM SLIDE":"공간 퍼즐","FORM STACK":"낙하 블록 퍼즐"};
function thumbnailURL(project){const preview=Object.hasOwn(hubGamePreviews,project.name)?hubGamePreviews[project.name]:null;return preview?"./assets/game-previews/"+preview+".webp":null;}
const thumbnailSelect=document.getElementById("fw-hub-thumbnail-style");
function readThumbnailStyle(){return window.FormwheelSettings?.read?.().hubThumbnailStyle==="classic"?"classic":"actual";}
let thumbnailStyle=readThumbnailStyle();
function thumbnailMarkup(project){if(thumbnailStyle==="classic")return `<div class="fw-card-thumbnail"><img src="${generatedThumbnail(project)}" alt="" loading="lazy" decoding="async" width="1200" height="630"></div>`;const url=thumbnailURL(project);return url?`<div class="fw-card-thumbnail fw-preview-box" data-preview-status="loading"><span class="fw-preview-status" aria-hidden="true">실제 화면 불러오는 중…</span><img data-fw-preview="${escapeHTML(url)}" alt="" loading="lazy" decoding="async" width="1200" height="630"></div>`:`<div class="fw-card-thumbnail fw-preview-box" data-preview-status="pending"><span class="fw-preview-status">썸네일 사진을 준비 중입니다.</span></div>`;}
// Load only on proximity to the viewport; keep exact card geometry and never disguise missing assets.
const previewLoaded=new Set();
function activatePreview(img){if(!img?.dataset?.fwPreview||img.getAttribute('src'))return;img.src=img.dataset.fwPreview;}
const previewObserver=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){previewObserver.unobserve(entry.target);activatePreview(entry.target)}},{rootMargin:"120px",threshold:0}):null;
function observePreviews(){previewObserver?.disconnect();if(thumbnailStyle==="classic")return;for(const img of document.querySelectorAll('img[data-fw-preview]:not([src])')){if(!previewObserver||previewLoaded.has(img.dataset.fwPreview))activatePreview(img);else previewObserver.observe(img);}}
document.addEventListener('load',event=>{const img=event.target;if(img?.tagName==='IMG'&&img.dataset.fwPreview){previewLoaded.add(img.dataset.fwPreview);img.closest('.fw-preview-box')?.setAttribute('data-preview-status','ready');}},true);
document.addEventListener('error',event=>{const img=event.target;if(img?.tagName==='IMG'&&img.dataset.fwPreview){const box=img.closest('.fw-preview-box');if(!box)return;previewLoaded.delete(img.dataset.fwPreview);img.removeAttribute('data-fw-preview');img.removeAttribute('src');box.dataset.previewStatus='pending';const label=box.querySelector('.fw-preview-status');if(label){label.textContent='썸네일 사진을 준비 중입니다.';label.removeAttribute('aria-hidden');}}},true);

const featuredPreviews=[...document.querySelectorAll("#fw4-featured .fw-preview-box")].map(box=>({box,actual:box.innerHTML,classic:box.querySelector("template.fw-classic-preview")?.innerHTML||""}));
if(thumbnailSelect)thumbnailSelect.value=thumbnailStyle;
if(thumbnailStyle==="classic")for(const {box,classic} of featuredPreviews){if(classic){box.innerHTML=classic;box.dataset.previewStatus="ready";}}
function syncThumbnailStyle(value=readThumbnailStyle(),force=false){
 if(thumbnailSelect)thumbnailSelect.value=value;
 if(!force&&thumbnailStyle===value)return;
 thumbnailStyle=value;
 for(const {box,actual,classic} of featuredPreviews){
  box.innerHTML=value==="classic"&&classic?classic:actual;
  box.dataset.previewStatus=value==="classic"?"ready":"loading";
 }
 render();
 // Featured previews change even when the current filter has no cards.
 observePreviews();
}
thumbnailSelect?.addEventListener("change",()=>{
 const value=thumbnailSelect.value==="classic"?"classic":"actual";
 const result=window.FormwheelSettings?.write?.({hubThumbnailStyle:value});
 syncThumbnailStyle(value);
 document.getElementById("fw-hub-thumbnail-status").textContent=result?.ok?"이 기기에 썸네일 방식 저장 완료":"저장할 수 없어 이번 방문에만 적용됩니다.";
});
window.addEventListener("fw-settings-v2-changed",()=>syncThumbnailStyle());
function isRecent(project,now=Date.now()){const age=now-Date.parse(project.indexedAt||project.addedAt);return Number.isFinite(age)&&age>=0&&age<14*86400000;}
function maturityBand(score){return score==null?"pending":score>=85?"stable":score>=70?"developing":score>=50?"beta":"early";}
// Exploration belongs to this browser history entry, never the next fresh visit.
const hubHistoryKey = "fwHubView";
function captureHubView(){return {category:currentFilter,search:searchElement.value,mode:modeFilter.value,connection:connectionFilter.value,difficulty:difficultyFilter.value,duration:durationFilter.value,firebase:firebaseFilter.value,sort:sortElement.value,ascending:sortAscending};}
function readHubView(){try{const state=history.state?.[hubHistoryKey];return state&&typeof state==="object"&&!Array.isArray(state)?state:null}catch(_){return null}}
function saveHubView(){try{const value=captureHubView();if(JSON.stringify(readHubView())!==JSON.stringify(value))history.replaceState({...history.state,[hubHistoryKey]:value},"");}catch(_){}}
function restoreHubView(state=readHubView()){
  if(!state||typeof state!=="object"||Array.isArray(state))return;
  for(const [el,value] of [[modeFilter,state.mode],[connectionFilter,state.connection],[difficultyFilter,state.difficulty],[durationFilter,state.duration],[firebaseFilter,state.firebase],[sortElement,state.sort]]){
    if(typeof value==="string"&&[...el.options].some(option=>option.value===value))el.value=value;
  }
  if(typeof state.search==="string")searchElement.value=state.search.slice(0,200);
  if(typeof state.ascending==="boolean")sortAscending=state.ascending;
  if(filterButtons.some(b=>b.dataset.filter===state.category))currentFilter=state.category;
  filterButtons.forEach(b=>{const active=b.dataset.filter===currentFilter;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));});
  updateSortDirectionButton();
}
const initialHubView=readHubView();
window.FormwheelHubView={capture:captureHubView,read:readHubView,apply:restoreHubView,initial:initialHubView};
// DISCOVERY BALANCE: local, rolling seven-day qualified card impressions.
const discoveryKey="fw-discovery-impressions-v1",discoveryDay=Math.floor(Date.now()/86400000);
let discoveryHistory={};try{const v=JSON.parse(localStorage.getItem(discoveryKey)||"{}");if(v&&typeof v==="object"&&!Array.isArray(v))discoveryHistory=v}catch{}
const discoverySeen=new Set(),discoveryTimers=new Map();
function discoveryCount(name){const day=Math.floor(Date.now()/86400000);return Object.entries(discoveryHistory).filter(([k])=>Number(k)<=day&&Number(k)>day-7).reduce((n,[,v])=>n+Math.max(0,Math.min(100,Number(v?.[name])||0)),0)}
function discoveryRecord(name){if(discoverySeen.has(name))return;discoverySeen.add(name);const day=Math.floor(Date.now()/86400000);for(const k of Object.keys(discoveryHistory))if(Number(k)<=day-7||Number(k)>day)delete discoveryHistory[k];const bucket=discoveryHistory[day]??={};bucket[name]=Math.min(100,(Number(bucket[name])||0)+1);try{localStorage.setItem(discoveryKey,JSON.stringify(discoveryHistory))}catch{}}
const discoveryObserver=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{for(const e of entries){clearTimeout(discoveryTimers.get(e.target));discoveryTimers.delete(e.target);if(e.isIntersecting&&e.intersectionRatio>=.5&&!document.hidden){const name=e.target.dataset.discoveryName;discoveryTimers.set(e.target,setTimeout(()=>{discoveryTimers.delete(e.target);if(e.target.isConnected&&!document.hidden)discoveryRecord(name)},1000))}}},{threshold:.5}):null;
function discoveryObserve(){discoveryObserver?.disconnect();for(const timer of discoveryTimers.values())clearTimeout(timer);discoveryTimers.clear();if(sortElement.value!=="formrank")return;for(const card of cardsElement.querySelectorAll("[data-discovery-name]:not([data-hub-common])"))discoveryObserver?.observe(card)}
// FORM CHOICE TRAY: use the same card facts and local-only selection.
// No ranking, recommendation, account or Firebase writes.
const hubChoice = (() => {
 const tray=document.getElementById('fw-choice-tray'), dialog=document.getElementById('fw-choice-dialog');
 const count=document.getElementById('fw-choice-count'), list=document.getElementById('fw-choice-selected');
 const open=document.getElementById('fw-choice-open'), clear=document.getElementById('fw-choice-clear');
 const close=document.getElementById('fw-choice-close'), tableHost=document.getElementById('fw-choice-table'), status=document.getElementById('fw-choice-status');
 const ready=Boolean(tray&&dialog&&count&&list&&open&&clear&&close&&tableHost&&status);
 if(!ready)return {ready:false,syncCards(){}};
 const key='fw-hub-choice-v1', max=3;
 const catalog=new Map(hubDisplayProjects.filter(p=>!p.mergedInto&&!p.retired&&!p.hubHidden).map(p=>[p.name,p]));
 let names=[];
 try{const saved=JSON.parse(sessionStorage.getItem(key)||'[]');if(Array.isArray(saved))names=[...new Set(saved.filter(n=>typeof n==='string'&&catalog.has(n)))].slice(0,max);}catch{}
 let returnFocus=null;
 const t=value=>window.FormwheelI18n?.t(value)||value;
 const displayName=name=>window.FormwheelI18n?.fullKorean?.()?window.FormwheelI18n.koreanName(name):name;
 const node=(tag,txt)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;return el;};
 function localize(el,label){el.setAttribute('data-fw-i18n',label);const translated=t(label);if(el.textContent!==translated)el.textContent=translated;}
 function persist(){try{sessionStorage.setItem(key,JSON.stringify(names));}catch{}}
 function syncCards(){
  for(const button of cardsElement.querySelectorAll('[data-fw-choice]')){
   const name=button.dataset.fwChoice, selected=names.includes(name);
   if(button.getAttribute('aria-pressed')!==String(selected))button.setAttribute('aria-pressed',String(selected));
   const limited=!selected&&names.length===max;
   button.disabled=limited;
   localize(button,selected?'✓ 선택됨':limited?'최대 3개':'비교');
   button.setAttribute('aria-label',displayName(name)+' · '+t(selected?'비교 선택 해제':limited?'최대 3개까지 선택할 수 있습니다.':'비교 선택'));
   const view=button.parentElement.querySelector('[data-fw-choice-open]');
   if(view)view.hidden=!selected||names.length<2;
  }
 }
 function syncTray(){
  tray.dataset.empty=String(!names.length);
  count.textContent=names.length+'/'+max;open.disabled=names.length<2;clear.disabled=!names.length;
  list.hidden=!names.length;
  list.replaceChildren(...names.map(name=>{
   const li=node('li'), button=node('button',displayName(name)+' ×');
   button.type='button';button.dataset.fwChoiceRemove=name;button.setAttribute('aria-label',displayName(name)+' · '+t('비교 선택 해제'));
   li.append(button);return li;
  }));
 }
 function info(project){
  return [
   project.hubCommon?'공통 기능 · 베타':categoryLabel[project.category]||'미분류',
   modeLabel[project.mode]||'미분류',
   hubConnectionLabel(project)||'미분류',
   project.difficulty||'미분류',
   hubDurationLabels[hubDuration(project)]||'시간 미분류',
   project.hubCommon?['4자리 그룹 코드']:(hubControlHints[project.name]||['조작 미확인'])
  ];
 }
 function buildTable(){
  const selected=names.map(n=>catalog.get(n));
  const table=node('table');table.className='fw-choice-table';
  const head=node('thead'), row=node('tr');
  selected.forEach((project,i)=>{
   const th=node('th',displayName(project.name));th.id='fw-choice-col-'+i;th.scope='col';row.append(th);
  });
  head.append(row);table.append(head);
  const values=selected.map(info);
  ['종류','인원','연결','난이도','예상 시간','조작'].forEach((field,r)=>{
   const body=node('tbody'), labelrow=node('tr'), th=node('th',t(field));
   th.id='fw-choice-field-'+r;th.colSpan=selected.length;th.scope='rowgroup';labelrow.append(th);body.append(labelrow);
   const valueRow=node('tr');
   selected.forEach((_,i)=>{
    const td=node('td');
    td.setAttribute('headers',th.id+' fw-choice-col-'+i);
    const value=values[i][r];
    td.textContent=Array.isArray(value)?value.map(t).join(' · '):t(value);
    valueRow.append(td);
   });
   body.append(valueRow);table.append(body);
  });
  const foot=node('tfoot'), actions=node('tr');
  selected.forEach((project,i)=>{
   const td=node('td');td.setAttribute('headers','fw-choice-col-'+i);
   const a=node('a',t(project.category==='game'?'게임 시작 →':'열기 →'));
   a.href=project.url;a.dataset.fwProject=project.name;a.setAttribute('aria-label',displayName(project.name)+' · '+t('열기 →'));
   a.rel='noopener noreferrer';td.append(a);actions.append(td);
  });
  foot.append(actions);table.append(foot);tableHost.replaceChildren(table);
 }
 function announce(label){status.textContent='';status.textContent=t(label);}
 function changed(){persist();syncCards();syncTray();announce(names.length===max?'최대 3개 선택됨':'비교 목록 변경됨');}
 function toggle(name){if(!catalog.has(name))return;if(names.includes(name))names=names.filter(n=>n!==name);else if(names.length<max)names.push(name);else{announce('최대 3개까지 선택할 수 있습니다.');return;}changed();}
 function show(trigger){
  if(names.length<2)return;
  returnFocus=trigger;buildTable();
  if(typeof dialog.showModal==='function'){if(!dialog.open)dialog.showModal();}
  else dialog.setAttribute('open','');
  close.focus({preventScroll:true});
 }
 function emptyTrayFocus(){
  const title=document.getElementById('fw-choice-title');
  const target=title?.getClientRects().length?title:(cardsElement.querySelector('[data-fw-choice]:not(:disabled)')||document.getElementById('search'));
  target?.focus({preventScroll:true});
 }
 function restoreFocus(){const target=returnFocus?.isConnected&&!returnFocus.hidden&&!returnFocus.disabled?returnFocus:(!open.disabled?open:document.getElementById('fw-choice-title'));target?.focus({preventScroll:true});returnFocus=null;}
 function hide(){if(typeof dialog.close==='function')dialog.close();else{dialog.removeAttribute('open');restoreFocus();}}
 dialog.addEventListener('close',restoreFocus);
 dialog.addEventListener('click',e=>{if(e.target===dialog)hide();});
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape'&&typeof dialog.showModal!=='function'){e.preventDefault();hide();}});
 close.addEventListener('click',hide);
 open.addEventListener('click',()=>show(open));
 clear.addEventListener('click',()=>{names=[];changed();emptyTrayFocus();});
 list.addEventListener('click',e=>{const button=e.target.closest('[data-fw-choice-remove]');if(!button)return;const i=names.indexOf(button.dataset.fwChoiceRemove);toggle(button.dataset.fwChoiceRemove);const next=list.children[Math.min(i,names.length-1)]?.querySelector('button');if(next)next.focus({preventScroll:true});else emptyTrayFocus();});
 cardsElement.addEventListener('click',e=>{
  const select=e.target.closest('[data-fw-choice]');
  if(select){e.preventDefault();toggle(select.dataset.fwChoice);return;}
  const compare=e.target.closest('[data-fw-choice-open]');
  if(compare){e.preventDefault();show(compare);}
 });
 window.addEventListener('formwheel:languagechange',()=>{syncCards();syncTray();if(dialog.open)buildTable();});
 syncTray();
 return {ready:true,syncCards};
})();

let lastCatalogMarkup=null;
function render(){
  if(sortElement.value==="formrank"){
    try{formRankView=formRankBuildView();}
    catch(error){
      // Rank data is optional; retain the bundled catalogue.
      console.warn("FormRank fallback",error);
      formRankView=new Map();
      autoOption.textContent="FORM RANK · 기본 목록";
    }
  }
  saveHubView();
  const appliedCount = [modeFilter, connectionFilter, difficultyFilter, durationFilter, firebaseFilter]
    .filter(select => select.value !== "all").length;
  const filterCount = document.getElementById("fw-filter-count");
  if (filterCount) filterCount.textContent = appliedCount ? appliedCount + "개 적용" : "";



  // MERGER W1: merged modes retain legacy routes and data; one visible card per suite.
  let list =
    hubDisplayProjects.filter(project => !project.mergedInto&&!project.retired&&!project.hubHidden);


  /* SEARCH */

  const keyword =
    searchElement.value
      .trim()
      .toLowerCase();


  const searchTokens=hubTokens(keyword);
  if(searchTokens.length)list=list.filter(project=>hubSearchMatches(project,searchTokens));


  /* FILTER */

  if(currentFilter !== "all"){

    if(currentFilter === "recent"){

      list =
        list.filter(project => isRecent(project));

    }

    else{

      list =
        list.filter(project =>
          project.category === currentFilter
        );

    }

  }


  list = list.filter(project =>
    (modeFilter.value === "all" || project.mode === modeFilter.value || (project.mode === "both" && modeFilter.value !== "both")) &&
    hubConnectionMatches(project,connectionFilter.value) &&
    (difficultyFilter.value === "all" || project.difficulty === difficultyFilter.value) &&
    (durationFilter.value === "all" || hubDuration(project) === durationFilter.value) &&
    matchesReview(project.name,firebaseFilter.value)
  );

  if (sortElement.value === "formrank") {
    list.sort((a,b)=>(formRankView.get(a.url)?.displayOrder??Infinity)-(formRankView.get(b.url)?.displayOrder??Infinity));
  }

  /* SORT: creator-managed list with fallback for new projects. */
  if (sortElement.value === 'creator') {
    const order = window.FormwheelCreatorSort?.order || [];
    list.sort((a,b) => {
      const ai=order.indexOf(a.name), bi=order.indexOf(b.name);
      return (ai<0?Number.MAX_SAFE_INTEGER:ai)-(bi<0?Number.MAX_SAFE_INTEGER:bi);
    });
  }

  /* SORT: personalized popularity based on recorded Hub openings. */

  if(sortElement.value === "popular"){
    const visits = window.FormwheelHubHome?.read?.().visits || {};
    const count = project => Math.max(0, Number(visits[project.name.toLowerCase()]?.count) || 0);
    list.sort((a,b) => count(b)-count(a) || Date.parse(b.addedAt||0)-Date.parse(a.addedAt||0) || a.name.localeCompare(b.name,"ko"));
  }

  if(sortElement.value === "name"){

    list.sort((a,b) =>
      a.name.localeCompare(
        b.name,
        "ko"
      )
    );

  }


  if(sortElement.value === "recent"){

    list.sort((a,b) =>
      Date.parse(b.addedAt||0) -
      Date.parse(a.addedAt||0)
    );

  }


  if(sortElement.value === "maturity"){
    list.sort((a,b) => (maturityScore(b.name) ?? -1) - (maturityScore(a.name) ?? -1) || a.name.localeCompare(b.name,"ko"));
  }
  // Reverse the active order while keeping pinned cards at the top.
  if(sortAscending) list.reverse();

  /* Keep pinned games above other visible cards, regardless of sort. */
  list.sort((a,b) => {
    const ai = pinnedGames.indexOf(a.name);
    const bi = pinnedGames.indexOf(b.name);
    if (ai === -1 && bi === -1) return 0;
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  if (typeof window.FormwheelHorizonFilter === "function") list = list.filter(window.FormwheelHorizonFilter);

  /* COUNT */

  countElement.textContent =
    list.length;


  /* EMPTY */

  emptyElement.classList.toggle(
    "show",
    list.length === 0
  );
  const commonMatch=renderCommonSearch(keyword);
  emptyElement.hidden=commonMatch;
  renderEmptySuggestions(searchTokens,list.length===0&&!commonMatch);


  /* HTML */

  const collapsedCategories = (() => { try { return JSON.parse(localStorage.getItem('fw-hub-collapsed-categories') || '{}') || {}; } catch { return {}; } })();
  // Group the visible cards by category without changing their filters or order within each group.
  const categoryOrder = ['game','create','tool'];
  const visibleCategories = categoryOrder.filter(category => list.some(project => project.category === category));
  const groupedList = sortElement.value==="formrank"||["game","create","tool"].includes(document.body.dataset.horizonView) ? list : visibleCategories.flatMap(category => [
    {sectionCategory:category,sectionCount:list.filter(project => project.category === category).length},
    ...(!keyword && collapsedCategories[category] ? [] : list.filter(project => project.category === category))
  ]);
  const catalogMarkup =
    groupedList.map(project => {
      if(project.sectionCategory){
        const emoji = {game:'🎮',tool:'🛠️',create:'🎨'}[project.sectionCategory] || '📁';
        const expanded=!collapsedCategories[project.sectionCategory];
        const heading=`<span>${emoji} ${escapeHTML(categoryLabel[project.sectionCategory]||project.sectionCategory)} <small style="font-size:13px;opacity:.7">(${project.sectionCount}개)</small></span>`;
        // Results are always expanded. A static heading avoids a misleading toggle.
        return `<h3 class="fw-category-heading" style="grid-column:1/-1;margin:18px 0 0;padding:10px 12px;border-bottom:2px solid #dcdcf3;font-size:18px;color:inherit">${keyword?heading:`<button type="button" class="fw-category-toggle" data-category="${project.sectionCategory}" aria-expanded="${expanded}" style="display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:3px 0">${heading}<span>${expanded?"접기 ▲":"펴기 ▼"}</span></button>`}</h3>`;
      }

      const difficultyStars =
        project.difficulty === "쉬움"
          ? "⭐"
          : project.difficulty === "보통"
            ? "⭐⭐"
            : "⭐⭐⭐";


      const review=reviewStages[reviewStage(project.name)];
      const constructionNotice = constructionWarnings[project.name] || "";

      const newBadge =
        isRecent(project)
          ? `<span class="newBadge" title="허브 등록일 또는 저장소 생성일 기준 최근 14일">NEW</span>`
          : "";


      return `

        <article
          class="card ${project.className} ${pinnedGames.includes(project.name) ? "fw-pinned" : ""}" data-discovery-name="${escapeHTML(project.name)}" ${project.hubCommon ? "data-hub-common" : ""}
        >

          ${newBadge}
          ${pinnedGames.includes(project.name) ? '<span class="fw-pin-mark">📌 고정됨</span>' : ""}

          ${thumbnailMarkup(project)}
          <div class="cardTop">

            <div class="icon">
              ${project.icon}
            </div>


            <div class="cardTitle">

              <h3>
                ${escapeHTML(project.name)}
              </h3>

              <div class="cardCategory">
                ${project.hubCommon?"공통 기능 · 베타":categoryLabel[project.category]+(hubPreviewGenres[project.name]?" · "+hubPreviewGenres[project.name]:"")}
              </div>
              ${sortElement.value==="formrank"?formRankCard(project):""}
              ${review ? `<div role="note" title="${escapeHTML(constructionNotice)}" style="margin-top:5px;display:inline-flex;align-items:center;max-width:100%;padding:3px 7px;border-radius:7px;border:1px solid ${review.border};background:${review.bg};color:${review.ink};font-size:11px;line-height:1.4;white-space:normal">${review.label} · ${review.points}점</div><div style="font-size:11px;line-height:1.4;margin-top:4px;overflow-wrap:anywhere;opacity:.85">${escapeHTML(constructionNotice)}</div>` : ""}

            </div>

          </div>





          <div class="fw-thumbnail-description">${escapeHTML(project.description)}</div>
          <div class="info">

            <span class="tag">
              ${modeLabel[project.mode]}
            </span>

            <span
              class="tag ${project.connection}" title="오프라인은 페이지를 연 뒤 로컬 게임을 플레이할 수 있다는 뜻입니다."
            >
              ${hubConnectionLabel(project)}
            </span>

            <span class="tag difficulty">
              ${difficultyStars}
              ${project.difficulty}
            </span>
            <span class="tag" title="첫 체험 예상 시간 · 실제 측정 아님">⏱ ${hubDurationLabels[hubDuration(project)]}</span>
            <span class="tag" title="확인된 조작 장치">⌨ ${project.hubCommon?"4자리 그룹 코드":hubControlHints[project.name]?.join(" · ")||"조작 미확인"}</span>

          </div>



          ${projectProgressCard(project.name)}
          ${(project.category === "game" || project.hubCommon) ? `<button class="fw-playfirst-pin" type="button" data-fw-pin="${escapeHTML(project.name)}" aria-pressed="${pinnedGames.includes(project.name)}" aria-label="${escapeHTML(project.name)} 즐겨찾기">${pinnedGames.includes(project.name)?"★":"☆"}</button>` : ""}

          <div class="cardBottom">
            <a class="fw-card-keywords" href="${escapeHTML(project.url)}" data-fw-project="${escapeHTML(project.name)}" rel="noopener noreferrer" aria-label="${escapeHTML(project.name)} 열기" title="${escapeHTML(project.keywords || "")}" style="display:flex;flex-wrap:wrap;gap:5px;text-decoration:none;color:inherit;align-items:center">
              ${project.hubCommon?'<strong class="fw-card-start">그룹 열기 →</strong>':project.category==="game"?'<strong class="fw-card-start">게임 시작 →</strong>':'<strong class="fw-card-start">열기 →</strong>'}
              ${(project.keywords || "").split(/\s+/).filter(Boolean).slice(0,5).map(word => `<span style="font-size:11px;line-height:1.4;padding:3px 7px;border:1px solid currentColor;border-radius:999px;opacity:.8;overflow-wrap:anywhere;max-width:100%">#${escapeHTML(word)}</span>`).join("")}
            </a>
            ${hubChoice.ready?`<div class="fw-choice-card-actions"><button type="button" data-fw-choice="${escapeHTML(project.name)}" aria-pressed="false" aria-label="${escapeHTML(project.name)} · 비교 선택">비교</button><button type="button" data-fw-choice-open hidden data-fw-i18n="비교 열기">비교 열기</button></div>`:""}
          </div>

        </article>

      `;

    }).join("");
  // Rank/view updates may compute identical output. Retain existing nodes,
  // decoded previews, observer state, and focus instead of rebuilding the grid.
  if(catalogMarkup!==lastCatalogMarkup){
    cardsElement.innerHTML=catalogMarkup;
    lastCatalogMarkup=catalogMarkup;
    hubChoice.syncCards();
    discoveryObserve();
    observePreviews();
  }

}


bindFormRankPopup(cardsElement);
cardsElement.addEventListener('click',event => {
  const pin=event.target.closest('[data-fw-pin]');
  if(pin){const name=pin.dataset.fwPin;if(!projects.some(p=>(p.category==='game'||p.hubCommon)&&p.name===name))return;event.preventDefault();event.stopPropagation();pinnedGames=pinnedGames.includes(name)?pinnedGames.filter(n=>n!==name):[...pinnedGames,name];savePinnedGames();[...cardsElement.querySelectorAll('[data-fw-pin]')].find(b=>b.dataset.fwPin===name)?.focus({preventScroll:true});return;}
  const button=event.target.closest('.fw-category-toggle');
  if(!button||hubNormalize(searchElement.value))return;
  const category=button.dataset.category;
  if(!category)return;
  let saved={};
  try{saved=JSON.parse(localStorage.getItem('fw-hub-collapsed-categories')||'{}')||{}}catch{}
  saved[category]=!saved[category];
  try{localStorage.setItem('fw-hub-collapsed-categories',JSON.stringify(saved))}catch{}
  render();
  [...cardsElement.querySelectorAll('.fw-category-toggle')].find(toggle=>toggle.dataset.category===category)?.focus({preventScroll:true});
});

/* ======================================================
   ESCAPE
====================================================== */

function escapeHTML(value){

  return String(value)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");

}


/* ======================================================
   SEARCH
====================================================== */

/* Zero-interruption shortcut: pressing Enter on an exact project name opens it.
   No popups, tracking, subscriptions, or additional saved state. */
searchElement.addEventListener("keydown", event => {
  if (event.key !== "Enter" || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
  const query = hubNormalize(searchElement.value);
  if (!query) return;
  const cardLinks=[...cardsElement.querySelectorAll(".card a[data-fw-project][href]")];
  const matches=hubDisplayProjects.filter(project=>!project.mergedInto&&!project.retired&&!project.hubHidden&&hubExactName(project,query));
  const visible=cardLinks.filter(link=>matches.some(project=>project.name===link.dataset.fwProject));
  // A card can contain more than one link; choose only one link per visible exact project.
  const unique=new Map(visible.map(link=>[link.dataset.fwProject,link]));
  const common=document.querySelector("#fw-hub-common-search:not([hidden]) a[data-fw-common-shortcut]");
  if(unique.size+(common?1:0)!==1)return;
  event.preventDefault();
  (common||unique.values().next().value).click(); // Reuse existing navigation/visit tracking.
});

searchElement.addEventListener(
  "input",
  render
);


/* ======================================================
   FILTER
====================================================== */

filterButtons.forEach(button => {

  button.addEventListener(
    "click",
    () => {

      filterButtons.forEach(
        item =>
          item.classList.remove("active")
      );


      button.classList.add("active");
      filterButtons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));


      currentFilter =
        button.dataset.filter;


      render();

    }
  );

});


/* ======================================================
   SORT
====================================================== */

sortElement.addEventListener(
  "change",
  render
);


/* ======================================================
   START
====================================================== */

[modeFilter, connectionFilter, difficultyFilter, durationFilter, firebaseFilter].forEach(select => select.addEventListener("change", render));
filterButtons.forEach(button => button.setAttribute("aria-pressed", String(button.classList.contains("active"))));
resetFilters.addEventListener("click", () => {
  searchElement.value = "";
  window.dispatchEvent(new Event("fw-hub-search-reset"));
  currentFilter = "all";
  [modeFilter, connectionFilter, difficultyFilter, durationFilter, firebaseFilter].forEach(select => select.value = "all");
  sortElement.value = "formrank";
  sortAscending = false;
  updateSortDirectionButton();
  filterButtons.forEach(button => {
    const active = button.dataset.filter === "all";
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  render();
});

window.addEventListener('formwheel-creator-sort-updated', render);
window.addEventListener("formwheel:languagechange",()=>{if(hubNormalize(searchElement.value))render()});

window.FormwheelHubProjects=projects.filter(p=>!p.hubCommon);
window.FormwheelHubResetFilters=()=>resetFilters.click();
restoreHubView();

render();
// Refresh only while the catalogue is not being interacted with.
let rankLastInteraction = 0;
for (const event of ["pointerdown","keydown","scroll","pointermove"]) {
  window.addEventListener(event, () => { rankLastInteraction = Date.now(); }, {passive:true});
}
function refreshFormRank() {
  if (sortElement.value !== "formrank" || document.hidden || document.getElementById("fw-rank-dialog") || document.getElementById("fw-choice-dialog")?.open ||
      Date.now() - rankLastInteraction < 15000 ||
      cardsElement.contains(document.activeElement)) return;
  render();
}
let formRankRequestAt=0;
async function loadFormRank(){
  if(document.hidden||Date.now()-formRankRequestAt<30000)return;
  formRankRequestAt=Date.now();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
    const response=await fetch("https://formwheel-default-rtdb.firebaseio.com/formwheelV2/publicVisitorCounts/formRank.json",{signal:controller.signal,cache:"no-store",credentials:"omit"});
    if(!response.ok)throw Error("rank unavailable");
    const data=await response.json();
    if(!data||data.schema!==2||!Number.isFinite(data.updatedAt)||data.updatedAt>Date.now()+60000)throw Error("rank pending");
    if(data.picks!=null&&(!Number.isSafeInteger(data.picks.day)||!Array.isArray(data.picks.ids)||data.picks.ids.length!==4||new Set(data.picks.ids).size!==4||data.picks.ids.some(id=>typeof id!=="string")))throw Error("invalid pick snapshot");
    formRankSnapshot=data;
    window.dispatchEvent(new Event("fw-picks-loaded"));
    autoOption.textContent=Date.now()-data.updatedAt>3600000||data.league?.day!==kstDay(Date.now())?"FORM RANK · 기본 점수":"FORM RANK · SCORE LEAGUE";
    refreshFormRank();
  }catch{autoOption.textContent="FORM RANK · 자동 집계 대기";}
  finally{clearTimeout(timer);}
}
void loadFormRank();
setInterval(loadFormRank,300000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)void loadFormRank()});
setInterval(refreshFormRank, 60000);
window.addEventListener("formwheel-rank-metrics-updated", refreshFormRank);

// The compact Hub does not load home.js; filter controls belong to the catalogue.
(() => {
  const toggle = document.getElementById("fw-filter-toggle");
  const panel = document.getElementById("fw-filter-panel");
  if (!toggle || !panel) return;
  const mobile = window.matchMedia("(max-width:700px)");
  const preferenceKey = "formwheel-hub-detail-filter-expanded-v1";
  let chosen = null;
  try { const saved=localStorage.getItem(preferenceKey);if(saved==="true"||saved==="false")chosen=saved==="true"; } catch {}
  const sync = () => {
    // Desktop has no expansion control, so always show the panel there.
    panel.hidden = mobile.matches ? !(chosen ?? false) : false;
    toggle.setAttribute("aria-expanded", String(!panel.hidden));
  };
  toggle.addEventListener("click", () => {
    if(!mobile.matches)return;
    chosen=panel.hidden;
    try { localStorage.setItem(preferenceKey,String(chosen)); } catch {}
    sync();
  });
  mobile.addEventListener?.("change", sync);
  sync();
})();

window.addEventListener('storage',event=>{if(event.key===favoriteStorageKey||event.key===null){pinnedGames=readPinnedGames();updateFavoriteControls();render();}});

/* DAILY PICK: independent recommendation score, shared by the Hub and trusted sync. */
function dailyPick(projects,warnings,day,book=formRankSnapshot?.picks,signals=formRankSnapshot?.league?.day===day?formRankSnapshot.league.projects:null,at=day*86400000-32400000){
 const seen=new Set(),eligible=[],last=pickLastDays(book);
 for(const p of projects){
  const id=formRankKey(p);
  if(!id||!Object.hasOwn(formRankRoutes,formRankCatalogRoute(p)||"")||seen.has(id)||p.mergedInto||p.retired||p.rankExcluded||p.pickExcluded||Object.hasOwn(warnings,p.name)||p.name==="Rapid 2.0"||p.underConstruction||p.maintenance)continue;
  if(!["game","create","tool"].includes(p.category))continue;
  seen.add(id);
  const count=Number.isSafeInteger(book?.counts?.[id])?Math.max(0,book.counts[id]):0;
  const age=Number.isSafeInteger(last[id])&&last[id]<day?day-last[id]:Infinity;
  const base=formRankEvaluate(p,at,new Map(),signals,4,"legacy-maturity").score;
  const metadata=formRankEvaluate(p,at,new Map(),{[id]:{updatedAt:signals?.[id]?.updatedAt}},4,"legacy-maturity").score;
  const maturity=maturityScore(p.name);
  eligible.push({p,id,count,age,base,activity:base-metadata,maturity,random:pickRandom(id,day)});
 }
 if(book?.day===day){
  const published=(Array.isArray(book.ids)?book.ids:[]).map(id=>eligible.find(x=>x.id===id)?.p).filter(Boolean);
  if(published.length===4&&new Set(published).size===4)return published;
 }
 const maxCount=Math.max(0,...eligible.map(x=>x.count));
 for(const x of eligible){
  const rank=pickClamp((x.base-75)/130);
  const activity=pickClamp(x.activity/97);
  const stability=x.maturity==null ? .5 : pickClamp(x.maturity/100);
  const rotation=.6*pickClamp(x.age/14)+.4*(maxCount?1-x.count/maxCount:1);
  x.score=35*rank+25*activity+20*stability+15*rotation+5*x.random;
 }
 // Prefer projects not picked in the previous 3 KST days. Relax only to fill slots.
 eligible.sort((a,b)=>Number(a.age<=3)-Number(b.age<=3)||b.score-a.score||b.random-a.random||a.id.localeCompare(b.id));
 const fresh=eligible.filter(x=>x.age>3);
 const take=(category,n)=>fresh.filter(x=>x.p.category===category).slice(0,n);
 const selected=[...take("game",2),...take("tool",1),...take("create",1)];
 return [...selected,...fresh.filter(x=>!selected.includes(x)),...eligible.filter(x=>x.age<=3)].slice(0,4).map(x=>x.p);
}
function pickClamp(n){return Math.max(0,Math.min(1,n))}
function pickLastDays(book){
 const last={...book?.lastPicked};
 // Migrate old books without rewriting earned totals. Only the last published day is known.
 if(Number.isSafeInteger(book?.day)&&Array.isArray(book.ids)){
  for(const id of book.ids)last[id]=Math.max(last[id]||0,book.day);
 }
 return last;
}
function pickRandom(id,day){
 // Avalanche the existing deterministic hash so adjacent dates/IDs do not cluster.
 let h=dailyPickHash(id,day);
 h=Math.imul(h^(h>>>16),0x7feb352d);
 h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
function nextPickBook(old,at,signals){
 const day=kstDay(at);
 if(old?.day>=day)return old;
 const ids=dailyPick(projects,constructionWarnings,day,old,signals,at).map(formRankKey);
 const totals={...old?.totals},counts={...old?.counts},lastPicked=pickLastDays(old);
 ids.forEach((id,i)=>{
  totals[id]=(totals[id]||0)+pickWeights[i];
  counts[id]=(counts[id]||0)+1;
  lastPicked[id]=day;
 });
 const previous=old?.day===day-1&&Array.isArray(old.ids)?{day:old.day,ids:old.ids}:null;
 return {day,ids,totals,counts,lastPicked,...(previous?{previous}:{})};
}
function pickScores(day){
 const book=formRankSnapshot?.picks;
 // A local suggestion is not an earned award; only the trusted published book counts.
 const ids=book?.day===day&&Array.isArray(book.ids)?book.ids:
   book?.previous?.day===day&&Array.isArray(book.previous.ids)?book.previous.ids:[];
 return new Map(projects.map(p=>{
  const id=formRankKey(p),total=book?.totals?.[id]||0;
  const today=pickWeights[ids.indexOf(id)]||0;
  const later=book?.day>day?pickWeights[book.ids?.indexOf(id)]||0:0;
  return [p.url,{past:total-later-today,today}];
 }));
}
function kstDay(ms){return Math.floor((ms+9*3600000)/86400000);}
(()=>{
 const root=document.getElementById("fw-daily-pick");if(!root)return;
 const list=root.querySelector("[data-daily-list]"),date=root.querySelector("[data-daily-date]");let last=null,timer;
 function refresh(){
  clearTimeout(timer);const now=Date.now(),day=kstDay(now);
  const picks=dailyPick(projects,constructionWarnings,day);
  const serverBook=formRankSnapshot?.picks;
  const published=serverBook?.day===day&&Array.isArray(serverBook.ids)&&picks.map(formRankKey).join(",")===serverBook.ids.join(",");
  const key=day+":"+picks.map(formRankKey).join(",")+":"+published;
  renderRediscovery(picks,day);
  if(key!==last){
   last=key;list.replaceChildren();
   for(const p of picks){const a=document.createElement("a"),icon=document.createElement("span"),name=document.createElement("strong");a.href=p.url;a.title=p.description||p.name;icon.textContent=p.icon||"✦";icon.setAttribute("aria-hidden","true");const slot=picks.indexOf(p);name.textContent=(slot+1)+"픽 · "+p.name+" (+"+pickWeights[slot]+(published?")":" 예정)");icon.className="fw-daily-icon";const body=document.createElement("span"),desc=document.createElement("span");body.className="fw-daily-copy";desc.className="fw-daily-description";desc.textContent=p.description||"";body.append(name,desc);a.append(icon,body);list.append(a);}
   date.textContent=new Date(day*86400000).toISOString().slice(0,10)+" · 매일 00:00 KST"+(published?"":" · 로컬 추천 · 가산점 확정 대기");
   if(sortElement.value==="formrank")refreshFormRank();
  }
  timer=setTimeout(refresh,Math.max(50,(day+1)*86400000-9*3600000-Date.now()+50));
 }
 window.addEventListener("fw-picks-loaded",refresh);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});window.addEventListener("pageshow",refresh);refresh();
})();


(()=>{const section=document.getElementById("fw-first-trials");if(!section)return;const key="fw-hub-first-trials-open-v1",summary=section.querySelector("summary");
 const persist=()=>{try{localStorage.setItem(key,String(section.open))}catch{}};
 try{if(localStorage.getItem(key)==="false")section.open=false}catch{}
 // Native toggle is asynchronous; persist synchronously before a quick reload or navigation.
 summary?.addEventListener("click",event=>{if(event.defaultPrevented)return;event.preventDefault();section.open=!section.open;persist()});
 section.addEventListener("toggle",persist);
})();

// FORM RANK LAB #092 — pure read-only comparison of the same published score parts.
function formRankLabGroup(label){
 if(/^(4 PICK|오늘의 4 PICK)/.test(label))return "pick";
 if(label.startsWith("Firebase 점검 공지"))return "firebase";
 if(label.includes("재방문율"))return "returning";
 if(label.includes("참여 활동"))return "engagement";
 if(/이용자|세션 수|실시간 접속|5분 접속|주간 활동 TOP/.test(label))return "visitors";
 return "other";
}
function formRankLabSimulate(rows,weights){
 const scaled=rows.map(row=>{
  const parts=row.parts.map(p=>({...p,points:Math.round(p.points*(weights[formRankLabGroup(p.label)]??100))/100}));
  return {name:row.project.name,url:row.project.url,oldRank:row.rank,oldScore:row.score,known:row.serverKnown,activity:row.activityKnown,parts,
   score:Math.round((100+parts.reduce((sum,p)=>sum+p.points,0))*100)/100};
 });
 return formRankAssignRanks(scaled).map(r=>({...r,delta:r.oldRank-r.rank}));
}
window.FormwheelOpenRankLab=function(root){
 if(!root)return;
 root.replaceChildren();
 const groups={visitors:"방문자 · 실시간",returning:"재방문율",engagement:"참여 활동 (체류 시간 대리지표)",other:"기타 · 성장 · 개발 상태",firebase:"Firebase 점검 감점",pick:"4 PICK 보너스"};
 const weights=Object.fromEntries(Object.keys(groups).map(k=>[k,100]));
 const el=(tag,value)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;return n;};
 const title=el("h3","FORM RANK LAB · 순위 실험");
 const note=el("p","현재 공개 집계의 점수 항목에 배율을 적용합니다. 100%는 운영 기준과 동일하며, 미집계 지표는 만들지 않습니다. 실제 점수·가중치·4픽·Firebase에는 저장하지 않습니다.");
 const stamp=el("p"), form=el("div"), results=el("div");results.style.cssText="overflow:auto;max-height:420px"; 
 const controls={};let rows=[];
 function refresh(){rows=[...formRankBuildView().values()];stamp.textContent="기준: "+new Date().toLocaleString("ko-KR")+" · "+rows.filter(r=>r.activityKnown).length+"/"+rows.length+"개 활동 집계 확인 · 집계 대기는 기존 기본 점수 유지";draw();}
 function draw(){
  const simulated=formRankLabSimulate(rows,weights);const table=el("table");table.style.cssText="border-collapse:collapse;width:100%;font-size:12px;text-align:left";
  const head=el("tr");for(const s of ["프로젝트","현재","예상","변동","예상 점수"])head.append(el("th",s));table.append(head);
  for(const r of simulated){const tr=el("tr");for(const s of [r.name,String(r.oldRank),(r.tied?"공동 ":"")+r.rank,r.delta>0?"+"+r.delta:String(r.delta),String(r.score)]){const td=el("td",s);td.style.cssText="padding:7px 4px;border-bottom:1px solid #9994;overflow-wrap:anywhere";tr.append(td)}table.append(tr);}
  results.replaceChildren(table);
 }
 for(const [key,label] of Object.entries(groups)){
  const line=el("label");line.style.cssText="display:grid;gap:4px;margin:10px 0";const val=el("strong",label+" · 100%"),slider=el("input");slider.type="range";slider.min="0";slider.max="200";slider.step="5";slider.value="100";slider.setAttribute("aria-label",label+" 배율");controls[key]={slider,val,label};
  slider.oninput=()=>{weights[key]=Number(slider.value);val.textContent=label+" · "+weights[key]+"%";draw();};line.append(val,slider);form.append(line);
 }
 const reset=el("button","배율 초기화");reset.type="button";reset.onclick=()=>{for(const [key,c] of Object.entries(controls)){weights[key]=100;c.slider.value="100";c.val.textContent=c.label+" · 100%";}draw()};
 const update=el("button","현재 집계 다시 읽기");update.type="button";update.onclick=refresh;
 const bar=el("div");bar.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0";bar.append(reset,update);root.append(title,note,stamp,form,bar,results);refresh();
};

// PREDICT is a normal catalog card. Preserve explicit acquisition/theme
// parameters only on navigation so canonical links remain usable and indexed.
document.addEventListener("click",event=>{
 const a=event.target.closest?.('a[data-fw-project="PREDICT"]');
 if(!a)return;
 const params=new URL(location.href).searchParams,target=new URL(a.href);
 for(const key of ["utm_source","fwTheme"])if(params.has(key))target.searchParams.set(key,params.get(key));
 a.href=target.href;
});
