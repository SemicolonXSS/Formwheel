# Formwheel 수정 및 검증 — 2026-12-16

기준 커밋: `69b8146` (`main`). 변경은 제품 코드, 공개 카탈로그, 회귀 검사에 적용했다.

## 수정 건수의 기준

실제 브라우저에서 중복 리다이렉트를 제외한 **82페이지를 검사해 529개 접근성 위반 표시가 0개로 감소**했다. 집계 단위는 **페이지 × 검사 규칙 × DOM 요소**다. 공통 CSS 또는 게임판 구조 한 곳의 수정으로 해결한 반복 요소가 포함된다. 독립적인 기능 변경 수는 아래 영역별로 설명한다. 집계에는 실제 검사 전후의 차이를 사용했다.

재현할 수 있는 전후 수치, 검사 규칙, 529개 요소의 선택자와 이전 오류는 [accessibility.json](accessibility.json)에 기록했다. 검사 환경은 axe-core 4.10.3, Chromium, 1280×900 기본 데스크톱 화면이며 외부 요청을 차단했다. Instagram·Threads·X·YouTube 경유 주소가 다시 연 동일한 Hub 결과는 제외했다.

## 실제 동작 수정

- **FW 실행기:** AND/OR·비교 연산 우선순위와 단락 평가, 중첩 블록의 `end` 전파, 반복문 내부 if/else 파싱을 고쳤다. 정수 나눗셈, 0 나누기·비유한 계산 오류, 실행 단계·출력 크기 제한을 일관되게 처리한다. 출력 문자열 속 URL·세미콜론·중괄호도 보존한다. 브라우저와 Node가 같은 `shared/fw-runtime.js`를 실행한다.
- **Maker:** 상속 속성을 타일로 받아들이지 않는다. 형식 버전 1과 기존 버전 미표기 작품을 허용하고 알 수 없는 미래 버전은 거절한다. `__proto__` 같은 ID도 자신의 저장 항목으로 보존한다. 20개 뒤의 저장 작품을 목록에 표시하고 삭제 저장 실패를 처리한다. 플랫폼 이동 이벤트는 프레임 수 대신 칸 이동을 세며, 입력칸의 키를 게임 조작이 가로채지 않는다. 종료 후 추가 이벤트 실행을 막았다.
- **캘린더:** 추가·수정·삭제·가져오기 저장 실패를 기존 목록에 되돌린다. 편집 저장이 실패하면 입력창과 초안을 유지한다.
- **계정과 제출:** 피드백·챌린지·테스터 지원은 기존 인증 복원을 기다린다. Gallery는 익명 사용자에게 Google 로그인·제출 가능 상태를 잘못 표시하지 않으며, 제출 시각에 서버 타임스탬프를 사용한다. 로그아웃·대체 로그인 오류를 표시한다.
- **Rapid:** 거래 성공 응답을 현재 계정의 지갑과 화면 상태에 즉시 반영한다. 서버 성공 후 로컬 pending 정리 실패를 거래 실패로 처리하지 않는다.
- **Prompt:** 앞뒤 공백이 중요한 입력 원문을 보존한다. 입력이 있는 초기화에는 확인을 받는다.
- **Escape:** 포커스 손실 시 키와 터치 포인터 상태를 함께 비운다.
- **FORMAPI:** 따옴표가 있는 JSON 스타일 프로젝트도 빠짐없이 읽어 49개에서 실제 81개로 복구했다. 생성기와 CI에서 최신 스냅샷을 검사한다.

## 화면과 접근성 수정

허브의 카테고리·인원·연결·난이도·NEW 표시와 푸터 등 작은 글자의 대비를 높였다. 캘린더의 다른 달 날짜, EDU·Board·Maker·Workshop·Sports·Tycoon·SECOL LAB 등에서 실제로 발견된 대비 오류도 수정했다.

스도쿠에 실제 9개 ARIA 행을 추가해 81개 칸의 부모 구조를 복구했다. 본문 바로가기와 포커스 대상을 복구하고, 화면 밖 콘텐츠·브랜드 링크에 적합한 랜드마크를 제공했다. 훈련·레벨 선택의 이름, QR·색상 표시의 역할, 제목 계층과 중복 내비게이션 이름도 수정했다. 본문 바로가기는 키보드 포커스를 받을 때 나타난다.

## 검사 복구와 결과

카탈로그 검사의 현행 `create` 분류, 사이트 전체 사이트맵의 형제 저장소 URL, 색인 대상에서 제외한 이동 페이지를 검사 정책에 반영했다. 접근성 검사는 즉시 이동 페이지와 실제 콘텐츠 페이지를 구분한다. 회귀 검사는 단축키 뒤의 관련 없는 전역 코드를 실행하거나 설정 자식 순서를 고정 가정하지 않는다. 번역 VM에는 브라우저 언어 환경을 제공한다. 브라우저 검사는 현재 카드형 Hub를 대상으로 한다.

다음 명령은 통과했다.

```bash
node scripts/check-syntax.cjs
node scripts/check-hub-catalog.cjs
node scripts/check-hub-accessibility.cjs
node scripts/formapi-sync.mjs --check
node --test tests/*.test.cjs
node tests/localization-theme-regression.cjs
node firebase-security/tests/core.test.cjs
node scripts/check-combined-rules.cjs
node rapid-server/wallet.test.mjs
node --test tests/migration-guard.cjs
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tests/browser-smoke.cjs
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tests/game-tools-browser.cjs
git diff --check
```

Node 검사는 v24.22.3에서 실행했다. CI의 Node 22 결과는 GitHub Checks에서 별도로 확인한다. 새 브라우저 회귀 검사는 Maker의 잘못된 타일·미래 버전 거절, 기존 파일 호환, 특수 ID 저장, 캘린더 초안 보존, 스도쿠 클릭·방향키 조작을 실제 제품 페이지에서 확인한다. 브라우저 검사에 사용하는 데이터는 로컬 합성 데이터다.

82페이지 기본 화면의 선택된 자동 규칙 결과는 모든 테마·팝업·실기기·로그인·다인 게임 상태의 접근성 완료를 뜻하지 않는다. Firebase 운영 Rules와 실제 Google 로그인·온라인 데이터 쓰기는 이 검증에 포함하지 않았다.

## 되돌리기

이 수정 커밋을 되돌린다. 기존 저장 키와 사용자 지갑·기록을 삭제하거나 운영 데이터를 이전하지 않았다. 새 FW 실행기는 문법·연산 회귀 검사를 함께 유지한다.
