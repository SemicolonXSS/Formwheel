<div align="center">

<img src="./assets/formwheel-readme-banner.svg" alt="Formwheel — Make, Join, Play, Explore. Games, creative tools, and little surprises." width="100%" />

# 🎡 Formwheel

### Fun Has No Fixed Form.

PLAY · CREATE · EXPERIMENT · CONNECT · LEARN · DISCOVER

[브랜드 소개](https://semicolonxss.github.io/Formwheel/about.html) · [English](https://semicolonxss.github.io/Formwheel/about-en.html) · [Brand guide](./brand-guide.md)

**게임부터 창작 도구까지, 심심할 때 바로!**

설치 없이 웹에서 게임을 즐기고, 퀴즈·룰렛·음악 등 나만의 콘텐츠도 만들어 보세요.  
여러 프로젝트를 하나의 **Formwheel Hub**에서 찾아 실행할 수 있습니다.

[![Formwheel Hub](https://img.shields.io/badge/PLAY-Formwheel_Hub-7C3AED?style=for-the-badge)](https://semicolonxss.github.io/Formwheel/)
[![Development Status](https://img.shields.io/badge/STATUS-Formwheel_Check-475569?style=for-the-badge)](https://semicolonxss.github.io/Formwheel_Check/)
[![Feedback](https://img.shields.io/badge/FEEDBACK-의견_보내기-F97316?style=for-the-badge)](https://semicolonxss.github.io/Formwheel/feedback.html)

**[🚀 지금 시작하기](https://semicolonxss.github.io/Formwheel/)** · **[🧭 개발 현황](https://semicolonxss.github.io/Formwheel_Check/)** · **[💬 개선점 제안](https://semicolonxss.github.io/Formwheel/feedback.html)**

</div>

---

## 👋 Formwheel은 어떤 곳인가요?

Formwheel(폼휠)은 설치 없이 브라우저에서 무료 웹게임과 창작·학습 도구를 이용할 수 있는 웹 플랫폼입니다. [프로젝트 카탈로그](https://semicolonxss.github.io/Formwheel/catalogue.html) · [English overview](https://semicolonxss.github.io/Formwheel/about-en.html) · [llms.txt](https://semicolonxss.github.io/Formwheel/llms.txt)

**하나의 Hub, 여러 가지 즐길 거리.** 혼자 즐기는 게임부터 친구와 함께하는 대결, 직접 만드는 콘텐츠까지 자유롭게 탐색하는 웹 프로젝트 모음입니다.

| 🎮 Play | 🛠️ Create | 🧭 Explore |
| :--- | :--- | :--- |
| 반응 속도, 클릭커, 전략·대결 게임 | 룰렛, 퀴즈, 음악, 설문 등 | 검색, 분류, 즐겨찾기와 프로젝트 발견 |

> **처음 방문했나요?** [Hub 열기](https://semicolonxss.github.io/Formwheel/) → 관심 있는 프로젝트 선택 → 바로 시작! 계정이나 온라인 연결이 필요한 기능은 프로젝트별 안내를 확인해 주세요.

## 🌍 Play and share Formwheel

Formwheel is a free browser-based hub for games, creative tools and learning activities. No download is required; some online features require an account.

[Play now](https://semicolonxss.github.io/Formwheel/) · [Browse projects](https://semicolonxss.github.io/Formwheel/catalogue.html) · [English overview](https://semicolonxss.github.io/Formwheel/about-en.html)

### Share on your GitHub README

Copy this optional Markdown badge to introduce Formwheel in your own repository:

```markdown
[![Play Formwheel](https://img.shields.io/badge/Play-Formwheel-7C3AED)](https://semicolonxss.github.io/Formwheel/)
```

### Build with FORMAPI

Explore the public read-only project catalogue and event data in the [developer documentation](https://semicolonxss.github.io/Formwheel/FORMAPI.html).

```js
const response = await fetch('https://semicolonxss.github.io/Formwheel/api/v1/projects.json');
if (!response.ok) throw new Error(`HTTP ${response.status}`);
const { projects } = await response.json();
console.log(projects.map(project => project.name));
```

## 📚 빠른 이동

[주요 기능](#-formwheel에서-할-수-있는-일) ·
[프로젝트 목록](#-프로젝트-둘러보기) ·
[Rapid·테마](#-rapid--테마--개인화) ·
[시작·설치](#-시작하기) ·
[개발자 안내](#-기술-스택과-구조) ·
[보안](#-데이터와-보안) ·
[자주 묻는 질문](#-자주-묻는-질문) ·
[피드백](#-개발-현황과-피드백)

---

## ✨ Formwheel에서 할 수 있는 일

- **🎮 플레이:** 혼자 또는 친구들과 게임을 즐기고, 지원되는 게임에서는 방 코드를 통해 참가합니다.
- **🎡 만들기:** 룰렛, 설문, 퀴즈, 음악 등 다양한 콘텐츠를 직접 제작합니다.
- **🔎 탐색:** Hub에서 이름 검색, 게임·도구·앱 분류, 인원·연결·난이도 필터를 이용합니다.
- **📌 나만의 홈:** 프로젝트 고정, 추천 및 추천 제외 설정을 이용합니다.
- **👤 계정 및 기록:** 일부 프로젝트에서 Firebase 로그인, 온라인 데이터, 기록·리더보드를 활용합니다.
- **📱 다양한 화면:** PC·모바일 브라우저에서 접속하고 지원되는 환경에서는 앱처럼 설치할 수 있습니다.

기능과 지원 범위는 **프로젝트별로 다릅니다**. 일부 계정 연동·친구 초대·공통 기록 기능은 개발 중이므로 화면의 안내와 [진행 현황](https://semicolonxss.github.io/Formwheel_Check/)을 확인해 주세요.

### 🧩 추가 퍼즐 및 디버깅 모드

- [Sudoku · TWIN GRID](https://semicolonxss.github.io/Formwheel/sudoku.html?mode=twin): 두 보드가 공유하는 3×3 구역을 함께 해결하는 스도쿠.
- [Optical Chaos · SPECTRUM SPLIT](https://semicolonxss.github.io/Formwheel/optical-chaos.html?chapter=5): 프리즘으로 나뉜 색 광선을 각각의 목표에 동시에 도달시키는 광학 퍼즐.
- [Optical Chaos · DOUBLE BEAM](https://semicolonxss.github.io/Formwheel/optical-chaos.html?chapter=6): 두 독립 광원이 공용 거울의 정수 각도를 공유해 각 수신기를 동시에 맞추는 12단계 광학 퍼즐.
- [CODE · COUNTEREXAMPLE](https://semicolonxss.github.io/Formwheel/code.html): 예제 프로그램의 오류를 드러내는 입력을 찾아 디버깅과 테스트 설계를 연습하는 모드.

각 모드는 기존 프로젝트에서 선택할 수 있으며 일반 게임의 공식 성적과 별도로 처리됩니다. 기존 퍼즐과 코딩 작업은 계속 사용할 수 있습니다.

## 🧭 프로젝트 둘러보기

아래 링크는 개별 웹 프로젝트로 연결됩니다. 최신 프로젝트와 정확한 사용 가능 여부는 [Hub](https://semicolonxss.github.io/Formwheel/)에서 확인할 수 있습니다.

### 🎮 게임

| 프로젝트 | 소개 | 실행 |
| --- | --- | --- |
| Battle | 실시간 퀴즈 대결 | [열기](https://semicolonxss.github.io/Formwheel_Battle/) |
| Bomb | 제한 시간과 폭탄을 활용한 게임 | [열기](https://semicolonxss.github.io/Formwheel_Bomb/) |
| GCrown | 왕관을 차지하는 전략 보드 게임 | [열기](https://semicolonxss.github.io/Formwheel_GCrown/) |
| Dice Duel | 특수 효과 주사위 대결 | [열기](https://semicolonxss.github.io/Formwheel_DiceDuel/) |
| Spy | 숨어 있는 스파이를 찾는 추리 게임 | [열기](https://semicolonxss.github.io/Formwheel_Spy/) |
| Reflex | 반응 속도 도전 | [열기](https://semicolonxss.github.io/Formwheel_Reflex/) |
| Marble | 다양한 코스와 구슬을 활용한 게임 | [열기](https://semicolonxss.github.io/Formwheel_Marble/) |
| Time | 시간과 장애물에 도전하는 게임 | [열기](https://semicolonxss.github.io/Formwheel_Time/) |
| Piano | 음악 요소를 활용한 보드 게임 | [열기](https://semicolonxss.github.io/Formwheel_Piano/) |
| Risk | 점수를 걸고 승부하는 게임 | [열기](https://semicolonxss.github.io/Formwheel_Risk/) |
| Fate | 운명 카드 기반 게임 | [열기](https://semicolonxss.github.io/Formwheel_Fate/) |
| Clicker | 클릭·업그레이드·기록 경쟁 | [열기](https://semicolonxss.github.io/Formwheel_Clicker/) |
| Cook | 재료와 도구로 요리하는 시뮬레이션 | [열기](https://semicolonxss.github.io/Formwheel_Cook/) |
| Button | 제한 시간 안에 지시를 수행하는 게임 | [열기](https://semicolonxss.github.io/Formwheel_Button/) |
| Balance | 선택과 위험을 조절하는 게임 | [열기](https://semicolonxss.github.io/Formwheel_Balance/) |

### 🛠️ 제작 도구 · 앱

| 프로젝트 | 소개 | 실행 |
| --- | --- | --- |
| Wheel | 랜덤 선택과 룰렛 | [열기](https://semicolonxss.github.io/Formwheel_Wheel/) |
| Quiz | 퀴즈 제작과 플레이 | [열기](https://semicolonxss.github.io/Formwheel_Quiz/) |
| Music | 음악 제작·재생·플레이 | [열기](https://semicolonxss.github.io/Formwheel_Music/) |
| Decode | Base64, ROT13, 진법 등 인코딩·디코딩 | [열기](https://semicolonxss.github.io/Formwheel_Decode/) |
| Form | 설문 제작과 응답 | [열기](https://semicolonxss.github.io/Formwheel_Form/) |
| Check | 개선 작업과 진행 현황 관리 | [열기](https://semicolonxss.github.io/Formwheel_Check/) |
| Chat | 채팅·방·사용자 기능 개발 프로젝트 | [저장소](https://github.com/SemicolonXSS/Formwheel_Chat) |
| AI | 대화형 AI 실험 | [열기](https://semicolonxss.github.io/Formwheel_AI/) |
| Vault | 개인 금고 프로젝트 | [열기](https://semicolonxss.github.io/Formwheel_Vault/) |
| Edit | 편집 도구 프로젝트 | [열기](https://semicolonxss.github.io/Formwheel_Edit/) |

### 🆕 확장 프로젝트

Formwheel은 게임뿐 아니라 협업과 창작 프로젝트도 확장하고 있습니다. 실제 이용 가능 여부는 Hub의 최신 카드를 확인하세요.

| 프로젝트 | 소개 | 링크 |
| --- | --- | --- |
| AQS | 업적·퀘스트·시크릿을 통합한 도전 시스템 | [저장소](https://github.com/SemicolonXSS/Formwheel_AQS) |
| Spotlight | 오늘의 주인공과 일일 미션 | [저장소](https://github.com/SemicolonXSS/Formwheel_Spotlight) |
| Story | Formwheel 세계관 기반 스토리 | [저장소](https://github.com/SemicolonXSS/Formwheel_Story) |
| Territory | 영토 점령 전략 게임 | [열기](https://semicolonxss.github.io/Formwheel_Territory/) |
| Scribble | 친구들과 함께하는 그림·추측 프로젝트 | [저장소](https://github.com/SemicolonXSS/Formwheel_Scribble) |
| Whiteboard | 여러 보드에서 함께 작업하는 협업 화이트보드 | [저장소](https://github.com/SemicolonXSS/Formwheel_Whiteboard) |
| Animation | 키프레임 기반 애니메이션 제작 도구 | [저장소](https://github.com/SemicolonXSS/Formwheel_Animation) |
| Sync | 동기화 관련 프로젝트 | [저장소](https://github.com/SemicolonXSS/Formwheel_Sync) |

### 💠 Rapid · 테마 · 개인화

- **Rapid:** Formwheel 내에서 사용하는 가상 재화로, 실제 현금 가치가 없습니다. 지원 프로젝트에서 획득하거나 테마 등에 사용할 수 있습니다.
- **테마:** 프로젝트별 지원 범위에 따라 테마와 시각 효과가 적용됩니다. 테마 구매·계정 동기화 상태는 프로젝트별로 확인해야 합니다.
- **AQS:** 업적, 퀘스트, 숨겨진 시크릿을 탐색하는 확장 시스템입니다.
- **Hub 탐색:** 프로젝트 검색과 분류, 완성도 표시·정렬, 추천 및 개인화 기능을 단계적으로 제공합니다.

> 일부 기능은 개발·시험 단계입니다. Rapid 잔액이나 테마 소유권의 브라우저 간 동기화 및 서버 검증을 모든 프로젝트에서 보장하지 않습니다.

## 🔧 업데이트가 보이지 않을 때

GitHub Pages 배포 직후에는 브라우저 캐시 때문에 이전 화면이 잠시 표시될 수 있습니다.

1. 페이지를 새로고침하고 잠시 뒤 다시 확인합니다.
2. 계속 이전 버전이 보인다면 PC에서는 강력 새로고침(Windows: Ctrl+Shift+R, macOS: Cmd+Shift+R)을 시도합니다. 모바일에서는 먼저 새 탭이나 비공개 탭에서 최신 화면이 표시되는지 확인합니다.
3. 그래도 해결되지 않으면 [개발 현황](https://semicolonxss.github.io/Formwheel_Check/)을 확인하거나 [피드백](https://semicolonxss.github.io/Formwheel/feedback.html)을 남겨 주세요.

> **주의:** 사이트 데이터 전체 삭제는 로그인 상태나 기기에 저장된 게임 기록에 영향을 줄 수 있습니다. 캐시만 지우는 방법을 우선 사용하세요.

## 🚀 시작하기

1. [Formwheel Hub](https://semicolonxss.github.io/Formwheel/)에 접속합니다.
2. 검색창이나 필터로 원하는 프로젝트를 찾습니다.
3. 카드를 클릭하고 프로젝트별 튜토리얼 또는 화면 안내에 따라 이용합니다.
4. 온라인 방 게임은 방을 만든 뒤 참가자와 **방 코드**를 공유합니다.

온라인 기능에는 인터넷 연결 및 Firebase 서비스가 필요할 수 있습니다. 게스트 데이터, 브라우저 로컬 저장 데이터, 로그인 계정 데이터는 프로젝트마다 저장·동기화 방식이 다릅니다.

### 📥 설치 안내

Hub 하단의 **Formwheel 앱 설치**에서 현재 기기에 맞는 설치 방법을 확인할 수 있습니다. 브라우저·운영체제에 따라 PWA 설치 지원 여부와 방법이 달라질 수 있으며, 웹 앱 설치는 Play 스토어 앱 출시와는 별개입니다.

## 🧱 기술 스택과 구조

| 영역 | 기술 |
| --- | --- |
| 프런트엔드 | HTML · CSS · JavaScript |
| 호스팅 | GitHub Pages |
| 인증·실시간 데이터(일부 프로젝트) | Firebase Authentication · Firebase Realtime Database |
| 사용자 인터페이스 | 반응형 웹, 공통 브랜드 스타일 |
| 설치형 웹 | Web App Manifest · Service Worker 등 지원 환경별 기능 |

각 프로젝트는 별도 저장소와 배포 주소를 가질 수 있습니다. **이 저장소(Formwheel)는 Hub**이며 모든 게임의 소스가 하나의 하위 폴더에 들어 있는 모노레포는 아닙니다.

```text
Formwheel/                  # Hub 저장소 (대표 경로)
├── index.html              # 메인 화면
├── assets/                 # Hub 스타일·스크립트·이미지
├── shared/                 # 공통 UI 자산
├── firebase-security/      # 보안 전환을 위한 설정·코드
├── scripts/check-syntax.cjs
├── manifest.json
└── README.md

Formwheel_Battle/           # 독립 프로젝트 저장소의 예
Formwheel_Music/
Formwheel_Check/
...
```

### 🧑‍💻 로컬 실행 및 점검

이 저장소를 클론한 뒤 **HTTP 로컬 서버**로 정적 페이지를 제공하세요. `file://`로 직접 열면 모듈, 경로, 브라우저 보안 정책 때문에 일부 기능이 동작하지 않을 수 있습니다.

```bash
git clone https://github.com/SemicolonXSS/Formwheel.git
cd Formwheel
python -m http.server 8000
```

브라우저에서 `http://localhost:8000`을 엽니다. 배포 경로가 `/Formwheel/`로 고정된 링크나 Firebase 인증 도메인 설정은 로컬에서 별도 조정이 필요할 수 있습니다.

구문 및 파일 경로의 기본 점검:

```bash
node scripts/check-syntax.cjs
node scripts/check-hub-catalog.cjs
```

구문 점검 외에 허브 프로젝트 목록과 사이트맵의 중복, 필수 메타데이터, 내부 경로도 검사합니다.

이 검사는 **실제 다인용 연결, Firebase 권한, 모든 게임 동작을 검증하는 종합 테스트가 아닙니다.**

출시 전 Firebase 운영 검증과 실기기 점검은 [운영·출시 확인표](./RELEASE-CHECKLIST.md)를 사용하세요.

## 🔐 데이터와 보안

일부 프로젝트는 닉네임, 답안, 점수, 채팅, 방 정보 등을 저장할 수 있습니다. 자세한 내용은 [개인정보 안내](https://semicolonxss.github.io/Formwheel/privacy.html)를 참고하세요.

- Firebase 클라이언트 설정과 **Database Rules / 인증 제공자 설정은 별도로 관리**해야 합니다.
- 웹 화면을 GitHub Pages에 배포한다고 Firebase 운영 보안 규칙이 자동 적용되는 것은 아닙니다.
- [`firebase-security/`](https://github.com/SemicolonXSS/Formwheel/tree/main/firebase-security)는 보안 개선을 위한 자료입니다. **운영 반영 또는 기존 데이터 경로 전환이 완료되었다고 가정하지 마세요.**
- 사용자 권한 및 점수 검증처럼 신뢰가 필요한 작업은 클라이언트 표시만으로 보장되지 않습니다.

문제 제보 시 비밀번호, 인증 토큰, 개인정보 및 민감한 데이터는 포함하지 마세요.

## 🧰 문제가 생겼을 때 빠른 점검

게임이나 도구가 정상적으로 작동하지 않는다면 다음 순서로 확인해 보세요.

1. **새로고침 전 상태 기록:** 오류 메시지, 사용 중인 프로젝트 이름, 문제 발생 직전 행동을 메모합니다.
2. **네트워크 확인:** 온라인 방·로그인·기록 동기화 기능은 인터넷 연결이 필요할 수 있습니다.
3. **새로고침 후 재현 확인:** 같은 순서로 다시 실행해 문제가 반복되는지 확인합니다.
4. **다른 브라우저나 기기에서 비교:** 한 환경에서만 발생하는지 구분합니다.
5. **버그 제보:** [버그 신고 양식](https://github.com/SemicolonXSS/Formwheel/issues/new?template=bug_report.md) 또는 [Hub 피드백](https://semicolonxss.github.io/Formwheel/feedback.html)에 재현 방법을 남깁니다.

> **주의:** 오류 해결을 위해 브라우저 저장 데이터나 Firebase 데이터를 무작정 삭제하지 마세요. 로컬에만 저장된 진행 기록은 복구되지 않을 수 있습니다. 비밀번호·인증 토큰·개인정보를 제보에 포함하지 마세요.

## 🤝 프로젝트 참여

Formwheel은 프로젝트별 독립 저장소를 중심으로 개발됩니다. 문제를 발견하면 어떤 프로젝트에서 어떤 동작을 했는지, 기대한 결과와 실제 결과가 무엇인지 알려주세요. 재현 가능한 단계와 기기·브라우저 정보가 있으면 문제 해결에 도움이 됩니다.

협업 시에는 기존 기능을 유지하고, 변경 전후 동작과 모바일 화면을 함께 확인하는 것을 권장합니다. 로그인, 실시간 방, Rapid 등 데이터와 연결되는 기능은 실제 운영 환경에서 별도 검증이 필요합니다.

## 🗺️ 개발 현황과 피드백

Formwheel은 기능을 계속 확장하고 개선 중인 프로젝트입니다. 게임별 오류 수정, 공통 디자인·계정·방 시스템, 접근성, 데이터 안정성과 공정성 등을 단계적으로 개선하고 있습니다.

- **진행 현황:** [Formwheel Check](https://semicolonxss.github.io/Formwheel_Check/)
- **개선점 제출:** [Hub 피드백](https://semicolonxss.github.io/Formwheel/feedback.html)
- **소스 코드:** [GitHub · SemicolonXSS](https://github.com/SemicolonXSS)

기능이 화면에 존재하는 것과 실제 운영에서 검증이 완료된 것은 다릅니다. 사용 전 프로젝트별 최신 안내를 확인해 주세요.

## ❓ 자주 묻는 질문

**Q. Formwheel은 무료인가요?**  
웹에서 제공되는 게임과 도구를 무료로 둘러볼 수 있습니다. Rapid는 일부 프로젝트에서 사용하는 **현금 가치가 없는 가상 재화**입니다.

**Q. 반드시 로그인해야 하나요?**  
모든 프로젝트에서 필수인 것은 아닙니다. 계정·온라인 기록·친구 기능 등은 프로젝트에 따라 로그인이 필요할 수 있습니다.

**Q. 휴대폰에서도 실행할 수 있나요?**  
PC와 모바일 브라우저를 지원하도록 개발하고 있습니다. 다만 프로젝트별 완성도와 화면 지원 범위는 다르며, 설치형 웹 앱 지원은 기기·브라우저에 따라 달라집니다.

**Q. 기록은 다른 기기에서도 유지되나요?**  
저장 방식이 프로젝트마다 다릅니다. 브라우저에만 저장되는 데이터는 다른 기기에 자동으로 나타나지 않을 수 있습니다. 중요한 기록의 동기화를 일률적으로 보장하지 않습니다.

**Q. 문제가 생기면 어디에 알려주나요?**  
[Hub 피드백](https://semicolonxss.github.io/Formwheel/feedback.html)으로 프로젝트 이름, 재현 방법, 사용 기기와 브라우저를 알려주세요. 비밀번호나 인증 토큰은 보내지 마세요.

---

## 📜 라이선스

**Copyright © 2026 SemicolonXSS. All rights reserved (모든 권리 보유).**

Formwheel 자체 제작 자료에 대한 자세한 저작권 및 이용 범위는 [LICENSE](./LICENSE)를 참고하세요. 이는 외부 자료의 별도 라이선스나 GitHub 이용약관에 따른 권리를 변경하지 않습니다.

- Formwheel 자체 제작 코드·디자인·콘텐츠를 사전 허락 없이 복제하거나 재배포하지 말아 주세요.
- Formwheel의 이름, 로고 및 디자인을 사용해 공식 서비스인 것처럼 사칭하지 말아 주세요.
- 공식 프로젝트 링크 공유 및 GitHub 이용약관에 따른 정상적인 열람·포크는 환영합니다. 별도 라이선스가 적용되는 외부 자료는 해당 라이선스를 따릅니다.

**Copyright & usage:** Please do not copy, redistribute, or impersonate Formwheel without permission. Sharing official links is welcome. This notice does not restrict rights granted by GitHub's Terms of Service or applicable third-party licenses.

---

**🎡 Formwheel — Make · Join · Play · Explore**

[**Hub로 돌아가기 →**](https://semicolonxss.github.io/Formwheel/)

## 🌍 Play & Share Polyrhythm

- [🎵 Play Polyrhythm — English landing page](https://semicolonxss.github.io/Formwheel/play-polyrhythm.html)
- [🌀 Polyrhythm — full rhythm game](https://semicolonxss.github.io/Formwheel/polyrhythm.html)
- [🚀 Promotion Engine — challenge links, image cards & QR](https://semicolonxss.github.io/Formwheel/promotion.html)

