# FORM QUALITY 100 — Wave 1 (2026-12-21)

기준: 2026-12-21 비판적 평가 보고서. 공개 텍스트와 파일 목록에 기초한 6.49/10은 잠정 추정치이며 실제 결함 수나 출시 승인 결과가 아니다. 기존 FORM QUALITY 84의 수정과 중복되지 않는 범위에서 작업한다.

확인 기준 커밋: `08ac97860b87308e3a118f9480be15cca06b76b9`.

## 확인 및 수정한 항목

| 우선순위 | 관찰된 코드 동작 | 변경 |
| --- | --- | --- |
| P1 저장 안정성 | 최고 기록 JSON이 파싱되지 않으면 빈 객체로 간주해 새 기록으로 원본을 덮어쓸 수 있었다. | 읽기 실패 시 원본 유지, 명시적인 초기화 전까지 자동 덮어쓰기 금지. |
| P1 오류 복구 | 최고 기록 저장 및 삭제 예외를 무시하여 실패 이유를 표시하지 않았다. | 저장·삭제 실패를 화면에 명시. |
| P1 접근성 | 코드 입력에서 Tab은 들여쓰기로 소비되며 앞으로 이동하는 키보드 방법이 안내되지 않았다. | 기존 Tab 들여쓰기 유지, Esc 후 Tab으로 앞으로 이동, Shift+Tab과 함께 안내 및 접근성 설명 연결. |
| P2 탐색 | 예제 반복을 사용하면 다른 예제 버튼이 비활성화되었다. | 반복 설정은 유지하면서 다른 예제를 선택할 수 있게 개선. 예제 변경은 기존과 동일하게 새 연습을 시작한다. |

## 검증

- `node --test --test-name-pattern='Typing' tests/form-quality-wave1.test.cjs`: 수정 전 신규 재현 4개 실패, 기존 3개 통과.
- `node --test tests/form-quality-wave1.test.cjs`: 수정 후 총 14개 통과(신규 5개, 기존 9개). 정상 기록 추가 시 다른 기록 보존도 확인.
- 테스트는 Node.js 모의 DOM/시간/저장소 기반이며 실제 브라우저 동작을 보증하지 않는다.
- 저장 키와 데이터 구조 유지. Blitz, IWannaGetTheFlag, Firebase Rules 및 운영 데이터 변경 없음.

## 미검증 / 다음 단계

- P0: 보고서의 계정·서버 권한 관련 상태는 실제 결함으로 확인되지 않았다. 운영 계정 및 거래 무결성에 대한 테스트를 이 회차에서 실시하지 않았다.
- P1: 허브의 실제 모바일·PC 렌더링, 오프라인/저속망 대체 경로, 첫 방문 탐색 성공률, 프로젝트별 테스트 범위, 실사용 Core Web Vitals는 별도 검증 필요.
- P2: 기능명과 안내 문구에 대한 사용성 검증 필요.
- 소스 검증만으로 성능 향상, 운영 안전성, HUB 5.0 출시 승인 또는 점수 상승을 주장하지 않는다. 전체 품질 심사는 계속 보류한다.

## Wave 2 — Hub 설정 접근성·공개 집계·개인정보 보호 (2026-12-21)

기준 커밋: `9ab7a0f151bede37e707600ec57e948dc8dbbeec`.

| 우선순위 | 확인한 클라이언트 동작 | 수정 |
| --- | --- | --- |
| P0 개인정보 보호 | 계정 변경 시 메모리의 상세 레코드는 초기화했지만 통계 검사기 화면과 이름 캐시는 즉시 잠금·삭제하지 않았다. | 인증 변경 및 화면 닫기 시 상세 DOM, 입력값, 캐시 삭제 및 이전 비동기 조회 무효화. |
| P0 개인정보 보호 | 상세 구독 콜백과 이름 조회 완료 처리에 이전 인증/화면 세대 확인이 없었다. | 인증 세대 및 화면 세대 검사로 지연 응답의 재표시 방지. |
| P1 연결 오류 안내 | Firebase 연결이 끊기면 이미 확보한 접속 수까지 대기 상태로 표시했다. | 확보된 집계만 마지막 집계로 명시하고 미확인 숫자는 계속 대기 상태로 표시. |
| P1 접근성 | 설정 탭에 개별 탭 정지점 및 패널의 접근 가능한 이름이 없었다. | 선택 탭만 Tab 탐색 대상이 되게 하고 탭·패널 연결, Arrow/Home/End 동작 유지. |

### 검증
- 신규 모의 테스트 4개로 수정 전 실패 재현.
- `node --test tests/form-quality-100-wave2.test.cjs`: 9/9 통과. 이전 인증 콜백, 화면 닫기 이후 지연 조회, 공개 집계 응답 오류·타임아웃·경합, 저장소 차단, 설정 탭 이동 포함.
- `node --test --test-name-pattern='partial and malformed|a field save|storage changes' tests/settings-recovery.test.cjs`: 설정 관련 기존 3/3 통과.
- Hub 인라인 일반 스크립트 35개 구문 검사 및 live-presence 모듈 구문 검사 통과.
- 공개 집계 대체 경로 및 로컬 저장소 차단 대응은 기존 구현을 유지했다. 운영 DB 읽기·쓰기/권한 변경 없이 모의 환경에서 확인했다.
- 기존 Firebase 접근 권한 및 서버 보안 경계, 거래, 저장 형식, Blitz, IWannaGetTheFlag, Firebase Rules 변경 없음.

### 미확인 범위
- 실제 인증 제공자·운영 DB의 권한 및 거래 무결성 검증은 실시하지 않았다. 이번 개인정보 관련 개선은 클라이언트 화면과 캐시 보호이며 서버 보안 검증을 대체하지 않는다.
- 실제 시크릿 탭, 모바일 Safari/Chrome 렌더링, 스크린 리더, 저속·오프라인 전체 허브 목록 및 추천 로딩, PageSpeed와 배포 CI는 미검증. 시크릿 탭/저속 네트워크의 일부 조건만 모의 테스트했다.
- 전체 테스트 스위트는 실행하지 않았다. 이 회차 결과를 HUB 5.0 출시 승인으로 간주하지 않는다.

## Wave 3 — 학습·창작 작업의 저장과 복구 (2026-12-21)

기준 커밋: `5e5b9c30fafa4463f470834e1d756a1e52eb39a3`. 대상 CODE, ATOM, LOOP Studio.

| 우선순위 | 관찰된 소스 동작 | 수정 |
| --- | --- | --- |
| P1 CODE | 언어 변경 및 문제/자유 코딩 선택 시 저장에 실패해도 기존 편집 내용을 교체했다. | 기존 작업의 코드·입력을 원래 키에 저장한 뒤에만 전환하고 실패 시 선택 및 편집값 유지. EDU 연결 및 자동 다음 문제도 같은 경로 사용. |
| P1 CODE | 작업 읽기 오류를 빈 저장본처럼 처리해 새 코드로 기존 데이터를 덮어쓸 수 있었다. | 대상 코드 또는 표준 입력 읽기 실패 시 전환 중단. 최초 읽기 실패 시 자동 저장 및 초기화를 차단하고 기존 파일 내려받기를 안내. |
| P1 ATOM | 깨진 컬렉션 JSON을 기본 기록으로 대체하여 다음 학습 저장에서 원본을 덮어쓸 수 있었다. | 읽을 수 없는 원본 보존, 현재 탭 임시 기록과 저장 실패 명시. |
| P1 ATOM | 저장 재시도가 성공해도 오류 표시가 남고, 기존에 알 수 없는 추가 필드가 삭제되었다. | 성공 시 오류 플래그 해제 및 정상 객체의 추가 필드 보존. |
| P1 LOOP | 잘못된 편곡 또는 장면 목록 저장값을 기본값으로 읽은 뒤 저장하면 원본을 덮어쓸 수 있었다. | 편곡과 장면 목록 각각 읽기 실패 시 저장 보호, 공유 코드로 현재 편곡 보관 안내. |
| P1 LOOP | 유효하지 않은 장면 또는 확장 슬롯을 null/삭제 처리하여 다른 슬롯 저장 시 손실될 수 있었다. | 다른 슬롯의 원본 및 추가 슬롯 보존. 지원하지 않는 슬롯 직접 교체는 명시적 확인 필요. |

### 검증
- 신규 재현 7개는 수정 전 실패했다.
- `node --test tests/form-quality-100-wave3.test.cjs`: 11/11 통과 (읽기·쓰기 실패, 정상 전환, 표준 입력, 저장 재시도, 편곡/장면 독립성 및 원본 보존).
- `node --test --test-name-pattern='LOOP Studio' tests/form-quality-wave2.test.cjs`: 3/3 통과.
- `node --test --test-name-pattern='Studio preserves' tests/form-revival.test.cjs`: 1/1 통과.
- CODE·ATOM·LOOP의 일반 인라인 스크립트 총 7개 구문 검사 통과.
- 기존 저장 키와 저장 형식은 유지. 실제 이용자의 저장 데이터, Blitz, IWannaGetTheFlag, Firebase 운영 Rules 변경 없음.

### 미검증 및 제약
- Node 모의 저장소/DOM 테스트이며 실제 브라우저 저장소 할당량, iOS Safari, PC/모바일 조작, 다중 탭 동시 편집, 서버 코드 실행, 실제 오디오 및 배포 CI는 미검증이다. 전체 테스트 스위트를 실행하지 않았다.
- 읽을 수 없는 저장값은 자동 복구·삭제하지 않는다. CODE 이동은 저장 실패 시 보수적으로 중단하고 파일 내려받기를 안내한다. ATOM 임시 기록은 탭 종료 시 사라질 수 있으며, LOOP 보호 상태에서는 공유 코드를 이용할 수 있지만 해당 기존 저장값을 덮어쓸 수 없다.
- 기존 CODE 코드/표준 입력은 별도 키로 저장된다. 다중 키 쓰기 자체의 원자성이나 여러 탭 간 충돌 방지를 보장하지 않는다.
- 이번 작업은 HUB 5.0 출시 승인 또는 전체 품질 평가 점수의 상승을 입증하지 않는다.

## Wave 4 — VERIFICATION (2026-12-21)

기준 SHA: `ad41f51ae6099cbd74e21aab6f241996d2e32e69`. 첨부 독립 평가 V2(6.62/10, 추정치)의 출시 보류 기준을 유지한다.

| 우선순위 | 확인한 결함 및 변경 |
| --- | --- |
| P1 CODE 부분 쓰기 | 코드와 표준 입력을 각각 쓰면 두 번째 쓰기 실패 시 불일치가 발생할 수 있었다. 작업별 단일 버전 스냅샷을 사용해 코드·입력을 함께 쓰고, 기존 키는 읽기 전용 호환 데이터로 보존한다. 초기화도 단일 스냅샷으로 처리한다. 작업 위치는 별도 비필수 환경설정으로 저장하며 실패를 명시한다. |
| P1 CODE 다중 탭 | 뒤늦게 저장하는 탭이 더 최신 저장본을 덮어쓸 수 있었다. 저장 전 마지막 읽은 스냅샷과 현재 저장값을 비교하고 차이가 있으면 덮어쓰기를 중지한다. 편집창에 남은 코드를 내려받고 입력을 복사할 수 있도록 안내한다. |
| P1 CODE 접근성 | 편집기가 Tab과 Shift+Tab을 모두 소비했다. 일반 Tab 들여쓰기는 유지하고 Esc 후 Tab, Shift+Tab은 브라우저 기본 탐색에 맡긴다. 안내를 편집기에 연결한다. |

### 검증 결과
- 기준 SHA의 실제 GitHub Actions: [quality checks #2142](https://github.com/SemicolonXSS/Formwheel/actions/runs/50696322585) 실패. Hub catalog 검사는 PROMPT의 category 불일치에서 실패하고 이후 검사 일부가 skip. Chromium UI 검사에서 FormRank 팝업은 성공, browser-smoke는 production UI scripts 탐색 단언에서 실패. [Active social Rules emulator](https://github.com/SemicolonXSS/Formwheel/actions/runs/50696322585/job/156434823578)는 성공(격리된 기존 CI 결과이며 운영 권한 통과가 아님).
- 기준 SHA의 [Pages build and deployment #2299](https://github.com/SemicolonXSS/Formwheel/actions/runs/50696321276) dynamic 실행 및 build/deploy/report 작업 완료 성공. 공개 페이지의 실제 바이트나 현재 제공 SHA는 별도 확인하지 못함.
- 기준 Wave 3 테스트 11/11 통과. 변경 후 `node --test tests/form-quality-100-wave3.test.cjs` 17/17 통과(저장 실패/스냅샷 복원, stale tab, 손상 레코드, 위치 저장 실패, 원자적 초기화, 키보드 이동 포함).
- `node --test tests/form-quality-100-wave2.test.cjs` 9/9 통과(지연 응답, 타임아웃, 권한 변경 후 표시 차단, 설정 탭, 저장소 차단 포함). `node --test --test-name-pattern='Typing' tests/form-quality-wave1.test.cjs` 8/8 통과. CODE 일반 인라인 스크립트 3개 구문 검사 통과.
- 총 34개 Node 모의 테스트 통과; 실제 브라우저 레이아웃/기기 검증과 구분. 실행 환경 Chromium 바이너리 부재로 브라우저 실측 실패.

### 출시 게이트 — 보류
- 스냅샷의 단일 쓰기는 코드·입력에만 적용. 작업 선택 위치는 별도 설정이다. 비교 후 쓰기는 엄밀한 원자적 compare-and-swap이 아니므로 완전히 동시에 쓰는 경우, 오래된 버전의 열린 탭, 저장소 초기화/브라우저 차원의 데이터 소실까지 보장하지 않는다. 레거시 키를 삭제하지 않았으나 구버전으로 롤백할 때 신규 작업은 자동 반영되지 않는다.
- 거래 무결성 신규 테스트, 운영 Firebase 권한, 운영 데이터, 실제 저속/오프라인 전체 탐색, iOS/Android/PC 실기기, 스크린리더, CWV, 오디오 실측은 미검증. 기존 제한 유지.
- 보호 대상 Blitz, IWannaGetTheFlag 및 Firebase 운영 Rules 변경 없음. Catalog/브라우저 CI 실패는 미해결이며 품질 검사 전체 통과를 주장하지 않는다. 새 커밋 CI 및 배포 완료는 별도 확인 필요. 점수 및 HUB 5.0 승인 상태 변경 없음.
- 커밋 준비 중 HEAD가 `bd6161679547ad6c5604604581e3958b40265c08`로 전진했다. 비교 결과 변경은 REWIND 카운트다운 색상의 index.html 한 줄뿐으로 수정 대상 3파일과 무관했다. 최신 index.html로 Wave 2 9/9 재검증. 해당 SHA의 [품질 검사 #2144](https://github.com/SemicolonXSS/Formwheel/actions/runs/50697607481)도 실패, [Pages #2300](https://github.com/SemicolonXSS/Formwheel/actions/runs/50697606825) 성공.

## Wave 4 — VERIFICATION 보강 (2026-12-22)

검증 기준 SHA: `10efcfa96c057d4eb223357369f111509f9bbda0`. [Pages #2338](https://github.com/SemicolonXSS/Formwheel/actions/runs/50789925719) 성공, [품질 검사 #2182](https://github.com/SemicolonXSS/Formwheel/actions/runs/50789928495) 실패. 동일 SHA의 Active social Rules emulator 성공, FormRank 팝업 브라우저 단계 성공, 카탈로그 및 구형 브라우저 fixture 실패를 실제 Actions에서 확인했다.

| 확인된 결함 | 보강 |
| --- | --- |
| CODE 동시 쓰기 | 기존 값 비교와 쓰기 사이에 다른 탭이 끼어들 수 있다. 브라우저 Web Locks 지원 환경에서 작업별 배타 잠금으로 비교+쓰기를 함께 직렬화하고 탭 내부 저장도 큐에 넣는다. 저장 잠금이 거부되면 쓰지 않는다. 코드 및 입력을 한 스냅샷으로 유지하고 전환/초기화는 대기 중 편집을 막고 완료 후에만 수행한다. |
| CODE 저속망 | Python 스크립트 요청이 응답하지 않으면 계속 로딩 중이며 재실행을 막을 수 있었다. 15초 다운로드 타임아웃, 실패 연결 정리 및 재시도를 도입했다. 런타임 자체의 다운로드/초기화 시간까지 제한하는 것은 아니다. |
| CI 카탈로그 | 검사가 지원하는 분류가 이전 Hub와 불일치했고, 공개 사이트맵이 여러 같은 소유자 저장소를 포함하는 정책 및 실제 로컬 리디렉션을 반영하지 못했다. 현재 game/tool/create 분류와 같은 소유자 HTTPS URL에 맞춰 검사하고 local route 존재 검사를 유지한다. 사이트맵 누락 예외는 실제 메타 리디렉션과 존재하는 로컬 대상이 확인되는 경우로 한정한다. 형식·중복·경로 제약은 유지한다. 사이트맵/프로젝트 URL 자체는 변경하지 않았다. |
| CI 브라우저 | 제거된 compact view 스크립트 및 검색창 ID를 요구했던 smoke fixture를 현재 Hub의 검색 UI에 맞췄다. 기존 설정/키보드/차단 저장소 단언은 유지하고 CODE의 실제 Chromium 두 탭 잠금, 키보드 이동 및 차단 저장소/터치 viewport 검사를 추가했다. |

### 검증 결과
- 신규 CODE 5개 테스트는 이전 소스에서 0/5, 수정 후 통과. Wave 3 확장 22/22, Wave 2 11/11, Typing 8/8: 합계 41개 Node 테스트 통과. 인라인 일반 CODE 스크립트 3개 및 신규 browser script 구문 통과.
- 카탈로그 검사: 실제 고정 SHA의 완전한 Git tree(467 entries)의 파일 존재 정보, app.js, sitemap.xml 및 로컬 리디렉션 5개 원본을 이용한 로컬 모의 파일 시스템에서 84개 프로젝트 / 268개 사이트맵 URL 통과. 다른 저장소의 페이지 HTTP 상태는 확인하지 않았으며 실제 전체 checkout CI를 대체하지 않는다.
- 로컬 Chromium 바이너리가 여전히 없어 실제 브라우저 자동화는 실행 불가. GitHub Actions Chromium 단계에 별도 검사를 추가하고 그 실행 결과를 확인해야 한다.
- 이행 중 저장 위치는 비필수 설정이며 저장 키/레거시 원본은 그대로 유지한다. Web Locks 미지원 브라우저는 기존 stale 비교만 가능; 완전 동시 쓰기 보호를 보장하지 않는다. 구버전 탭은 잠금에 참여하지 않으며 잠금 실패/탭 강제 종료/브라우저 데이터 삭제도 별도 한계다. 저장 완료 후 탭 닫기 안내 추가.
- 운영 Firebase, 실제 거래 무결성(기존 제한 유지), 운영 권한/계정, 실기기 iOS/Android/PC, 스크린리더, 실제 네트워크 및 CWV, 실제 오디오 미검증. 이전 및 신규 emulator 통과는 격리된 테스트 범위만 의미한다. Blitz, IWannaGetTheFlag, Firebase 운영 Rules 수정 없음. 출시 승인 및 평가 점수 변경 없음.
- 커밋 준비 중 HEAD가 `d8bf573bf283c62f4e4f9115d2783863c6e17c30`로 전진했다. 신규 FormRank 회귀 CI 단계는 유지한 채 CODE 단계만 병합했다. 최신 index/app 및 완전한 tree(473 entries)로 Wave 2 + Wave 3 33/33, 카탈로그 84/268을 재검증했다. 최신 기준 [품질 검사](https://github.com/SemicolonXSS/Formwheel/actions/runs/50923710679)도 기존 두 단계 실패, [Pages](https://github.com/SemicolonXSS/Formwheel/actions/runs/50923707516)는 조회 당시 진행 중이었다.

### Wave 4 검증 후속 — 접근성 게이트
- 커밋 `de362f51420267db557b513a6cb861f0ef8c337c`의 [Pages #2344](https://github.com/SemicolonXSS/Formwheel/actions/runs/50924363696) 배포 성공. [quality #2188](https://github.com/SemicolonXSS/Formwheel/actions/runs/50924365310)에서 실제 카탈로그 검사와 Active social Rules emulator 통과. 다음 단계가 event-calendar.html에 별도 main/skip link를 요구하면서 실패했기 때문에 전체 CI 성공 아님.
- 현재 체크리스트 중 8개는 별도 본문이 없는 기존 리디렉션이다. 정확한 기존 목적지와 폴백 링크를 검사하고, 같은 저장소 목적지를 체크리스트에 포함한 상태로 유지한다(외부 Tool 목적지 2개 자체의 접근성 미검증).
- Hub에는 과거의 상시 보이는 본문 복귀 버튼을 재도입하지 않고, 키보드 포커스 때만 보이는 별도 건너뛰기 링크와 focus 가능한 main을 추가했다. 실제 fixture 브라우저 포커스 단언과 독립된 CODE·Hub 회귀 CI 단계도 추가했다.
- 48개 안전한 체크리스트 항목의 고정 원격 소스/수정된 Hub 정적 검사 통과(redirect 8개 포함); 나머지 2개 항목의 기존 검사는 건드리지 않았으며 전체 CI 결과는 후속 실행에서 확인해야 한다. Wave 2 11/11 재통과. Chromium 단계는 조회 시 설치 중이므로 실제 브라우저 검증 완료로 기록하지 않는다.

### Wave 4 검증 후속 — 이전 테스트 fixture 복구
- 커밋 `65edb74efe844039ef8cb2073eb2000d7d2bed19`의 [Pages #2345](https://github.com/SemicolonXSS/Formwheel/actions/runs/50925074593) 성공. [quality #2189](https://github.com/SemicolonXSS/Formwheel/actions/runs/50925077146)에서 CODE/Hub/Typing 회귀 단계, Hub catalog, keyboard skip navigation 50 항목 검사, Active social Rules emulator 실제 성공 확인.
- 전체 Node 회귀 검사에서는 설정 UI의 고대비 옵션 위치 이동으로 인한 오래된 인덱스 1개, 단축키/즐겨찾기 테스트가 관련 없는 후속 스크립트까지 평가해서 발생한 mock 오류 3개가 실패했다. 실패 4개를 현재 소스로 로컬 재현(9/13 통과), 기존 행동 단언 유지하며 실제 접근 가능 레이블과 필요한 생산 코드 구간으로 fixture 수정. 현재 검색 UI 단언 1개 추가. 수정 후 두 테스트 파일 14/14, Wave 2/3 33/33 및 Typing 8/8 (총 55/55 개별 Node 테스트) 통과.
- 실제 브라우저 fixture도 생산 단축키 구간만 실행하도록 고쳐 다른 서비스 코드가 테스트에 섞이지 않게 한다. 해당 Chromium 단계는 조회 당시 설치 대기 중. 전체 CI와 실기기 검증 및 거래 무결성은 미완료이며 출시 승인 보류.

## FWES BREAKTHROUGH 100 — 1차 검증 및 설정 복구 (2026-12-22 KST)

참조: 독립 평가 Formwheel_FWES_7.49.html / FWES v1.0. 7.49/10은 검증 배점 47%의 잠정 평가이며 새 점수는 산정하지 않는다.
기준 main: `92e3163295089901ac0f9414749c37d27c57cecb`.

- V3: [품질 검사 기준 실행](https://github.com/SemicolonXSS/Formwheel/actions/runs/50925548243) 실패. 실제 job 결과에서 소스/카탈로그/50개 키보드 정적 검사/Node 회귀/보안 핵심/FormRank 회귀/Rules JSON 검사 성공, 다국어 모의 환경의 navigator 누락 실패 및 후속 combined Rules 검사 skip 확인. 격리된 Active social Rules emulator 성공. Chromium CODE 다중 탭·키보드·차단 저장소 및 FormRank 팝업 단계 성공, Hub 설정 글자 크기 선택 단계 timeout 실패.
- V3: [Pages 배포](https://github.com/SemicolonXSS/Formwheel/actions/runs/50925545817) 기준 SHA 성공 및 [호환성 계약](https://github.com/SemicolonXSS/Formwheel/actions/runs/50925548297) 성공. 실제 제공 페이지 바이트/실기기 상태는 미확인.
- V2/P1 저장 위험: 정상 최신 설정과 손상된 구형 comfort 설정이 함께 존재하면 모든 최신 설정을 기본값으로 읽고 다음 저장에서 기존 값을 잃을 수 있었다. 최신 설정 자체가 손상되었을 때도 기본값으로 덮어썼다. 구형 설정 읽기를 분리하고, 최신 원본의 읽기 실패/비객체 값은 명시적 초기화 전까지 쓰지 않는다. 원래 키, 정상 데이터 및 알려지지 않은 필드를 유지한다.
- V2/P2 접근성: Hub 및 설정 페이지에서 select의 명시적 접근성 이름을 추가하고, 기존 보이는 레이블과 옵션을 유지했다. 설정 복구 모듈의 캐시 쿼리를 갱신했다.
- V2/P2 테스트: navigator 언어 모의값을 추가하고 자동 감지 단언을 유지/추가했다. Hub 브라우저 fixture에 실제 검색 단축키 스크립트를 삽입했다. 기존 select∙키보드∙터치 단언 삭제 없음.
- 로컬 고정 SHA의 관련 소스로 신규 저장 회귀 2개 실패 재현, 수정 후 `node --test tests/settings-recovery.test.cjs` 12/12 통과. `node tests/localization-theme-regression.cjs` 다국어 및 계정 테마 2개 PASS. 설정 모듈과 browser-smoke 구문 검사 통과.
- 직접 Git checkout은 TLS 인증서 오류로 실패하여 GitHub 연결로 고정 SHA의 관련 파일을 가져와 테스트했다. 전체 checkout 테스트는 수행하지 않았다. 로컬 Chromium 실행 파일이 없어 새 browser-smoke 실측은 실행 불가; 차기 CI로 검증 필요.
- WAVE 1: 기존 격리 emulator 결과 확인, 운영 권한/신규 거래 검증 N/V. WAVE 2: 기존 CODE 검증 증빙 및 설정 보존 회귀 확보, 전체 핵심 흐름/실시간 동기화 N/V. WAVE 3~4: 설정 접근성 개선 및 기존 Chromium 결과 확인, 신규 브라우저/모바일 실측/CWV N/V. WAVE 5: 생태계 연계 신규 변경 없음. WAVE 6~7: 설정 코드∙회귀 fixture 및 증빙 개선. WAVE 8: 제한된 회귀 및 기준 CI 확인; 전체 검증 미완료.
- Blitz, IWannaGetTheFlag, Firebase Rules, 운영 데이터 변경 없음. 공개 기능 제한은 변경하지 않았다. P0/P1 0건 또는 출시 승인으로 간주하지 않으며 평가 기준/점수/독립 평가 결과는 변경하지 않는다.

### FWES BREAKTHROUGH — 반영 후 실제 CI 증빙
- 변경 코드 SHA: `e80d266b161a6c1d536f05c39c87d39e930e3a7b`. [품질 검사](https://github.com/SemicolonXSS/Formwheel/actions/runs/50928518151) 전체 성공: source-checks, browser-smoke, isolated social-rules 세 작업 성공을 실제 조회했다.
- 소스 검사 로그: CODE/Hub 회귀 33/33, Typing 8/8, 전체 Node CJS 회귀 148/148, 다국어 및 테마 PASS. 중복 실행이 포함되어 합산한 고유 테스트 수로 표기하지 않는다. 카탈로그, 접근성 정적 검사 50페이지, 보안 핵심, FormRank, Rules JSON, combined Rules 검사 성공.
- 실제 격리 Chromium: CODE 경쟁 탭/키보드/터치 차단 저장소, FormRank 팝업, HUB 설정·단축키·터치 스크롤·차단 저장소 성공. 실제 사용자 기기 및 운영 인증 검증은 아님.
- [Pages 배포](https://github.com/SemicolonXSS/Formwheel/actions/runs/50928516154), [호환성 계약](https://github.com/SemicolonXSS/Formwheel/actions/runs/50928518174), [SEO audit](https://github.com/SemicolonXSS/Formwheel/actions/runs/50928518114), [FORM BUDGET](https://github.com/SemicolonXSS/Formwheel/actions/runs/50928518129) 성공.
- 운영 Firebase Rules/거래, 실기기 접근성/CWV, 전체 프로젝트 핵심 기능 및 연계 경험은 여전히 N/V. FWES 점수와 출시 승인 판단은 독립 평가에 남긴다. 이 기록 이후 문서만 수정한 커밋의 CI는 별도로 판단한다.

## 2026-12-22 — 품질 12항목 후속: 언어·테마 복구

검토 기준은 처음 `92e3163295089901ac0f9414749c37d27c57cecb`였으나, 검증 중 main이 `2af5160b62a8e9e38e0e483603dc9b3c48ce6b9d`까지 전진했다. 비교 결과 설정 레이블, 설정 데이터 보존, navigator fixture 및 Hub 검색 브라우저 fixture는 병행 작업에서 이미 해결되었다. 해당 수정은 되돌리거나 중복 적용하지 않았다. [선행 코드 SHA의 quality #2191](https://github.com/SemicolonXSS/Formwheel/actions/runs/50928518151)에서 세 작업(source-checks, browser-smoke, 격리 소셜 Rules emulator)이 실제 모두 성공함을 독립 재조회했다. 이후 현재 main을 기준으로 아래 두 신규 결함만 수정했다.

### 확인된 결함과 변경
| 우선순위 | 실제 재현 | 변경 파일 및 내용 |
| --- | --- | --- |
| P1 | 저장소 차단 상태에서 영어를 선택해도 getLanguage()가 자동 언어를 돌려주고 다음 DOM 변경에 선택이 유지되지 않았다. | `shared/formwheel-i18n.js`: 저장 불가 시 현재 페이지 내 선택 유지, 다른 탭 저장소 전체 초기화 처리. 기존 저장 키와 정상 저장 방식 유지. |
| P1 | 테마 저장 중 다른 항목 변경 후 최초 쓰기 실패 시 원래 변경이 pending에서 사라져 다음 실시간 응답에 이전 테마로 되돌아갔다. | `shared/account-theme-sync.js`: 실패한 변경과 최신 pending 병합(최신값 우선), online 이벤트에서 남은 변경 재전송. 인증 세대 검사 유지, 무한 재시도 없음. 기존 설정 경로/키 유지. |
| 검증 | 잘못된 기본 언어 복귀, 실패한 쓰기, 이후 편집 및 계정 변경 중 지연 실패 재현. | `tests/localization-theme-regression.cjs`, `tests/account-races.test.cjs`에 회귀 추가. `index.html`은 변경된 공용 JS 2개의 캐시 식별자만 갱신. |

### 12항목 점검 범위와 잔여 문제
| 번호 | 확인 범위 / 잔여 항목 |
| --- | --- |
| 1 | 선행 설정 UI 동작/레이블 일관성 개선 확인. 전체 프로젝트 디자인 및 이동 방식 실사용 비교 미완료. |
| 2 | 선행 Chromium CODE·FormRank·Hub 터치 검사 성공. 모든 프로젝트에서 320~430px 가로 넘침·실기기 버튼 겹침 확인은 미완료. |
| 3 | 테마 오류 상태를 유지하고 연결 복귀 재전송. 기존 Hub 공개 집계/오프라인 회귀 성공. 전체 프로젝트별 빈 결과·성공 상태 검증 미완료. |
| 4 | 선행 카탈로그·로컬 리소스 검사 성공. 외부 저장소와 모든 버튼의 실제 동작·미완성 기능은 별도 검증 필요. |
| 5 | 테마 쓰기 실패 중 변경 유실 재현 및 수정. 선행 CODE 다중 탭·설정 손상 보존 테스트 통과. 다른 저장 형식/실기기 새로고침 미검증. |
| 6 | 격리 Active social Rules emulator 및 Rules JSON/combined 검사 선행 성공. 운영 Rules·계정·데이터 미변경, 운영 사용자별 권한 전수 검증 미완료. |
| 7 | 선행 50페이지 키보드 정적 검사 및 Hub 설정 레이블 Chromium 성공; 중복 수정 없음. 스크린리더·명암 대비 측정 미완료. |
| 8 | 선행 리소스·구문 검사 성공. 측정 근거 없이 공통 리소스를 제거하지 않음. 전수 중복·성능 측정 미완료. |
| 9 | 공통 언어·계정 테마의 실패 처리 보완. 전체 별도 저장소 인증 설정 비교 미완료. |
| 10 | 신규 언어/계정 동기화 회귀 추가, 기존 테스트 유지. 최신 수정 SHA의 전체 원격 CI 확인 필요. |
| 11 | 실패 쓰기 및 연결 복귀 모의 검증. 브라우저 online 이벤트 없이 Firebase 단독 연결이 끊긴 경우 다음 편집/명시적 save가 필요할 수 있음. 저장소 사용 불가 언어는 새로고침 후 유지할 수 없음. |
| 12 | 선행 배포·전체 CI 성공 증빙과 이전 실패 구분, 새 수정은 별도 PR CI 검증 후 병합 예정. 실서비스/전수 출시 승인 보류. |

### 로컬 검증
- 두 신규 재현은 각각 이전 소스에서 실패하고 수정 후 통과했다. 변경된 main의 관련 소스와 기존 신규 테스트를 보존해 재검증했다.
- `node tests/localization-theme-regression.cjs`: 기존 번역/테마 및 신규 저장 차단/연결 실패 회복 4개 시나리오 통과.
- `node --test tests/account-races.test.cjs tests/settings-recovery.test.cjs tests/shortcuts-favorites.test.cjs tests/form-quality-100-wave2.test.cjs`: 32/32 통과. 수정된 두 JS 구문 검사 통과. 의도적으로 재현한 네트워크 실패 경고는 예상 결과이며 테스트 실패가 아니다.
- 로컬 Chromium은 래퍼만 있고 실제 바이너리가 없어 수정 SHA의 실측 불가. 기존 코드 SHA의 원격 Chromium 성공은 새 수정의 원격 결과를 대체하지 않는다.
- Blitz, IWannaGetTheFlag, Firebase 운영 Rules, 기존 사용자 데이터, 프로젝트 경로 및 디자인 변경 없음. 전수 검증·FWES 새 점수 또는 출시 승인을 의미하지 않는다.

### 반영 후 실제 CI 및 배포 증빙
- [PR #50](https://github.com/SemicolonXSS/Formwheel/pull/50) / 코드 커밋 `818d69e2c1cc2c65fafae72fc0097cee24f10d4c`의 [품질 CI](https://github.com/SemicolonXSS/Formwheel/actions/runs/50929248097) 전체 성공. 소스 검사, 실제 격리 Chromium, Active social Rules emulator 3/3 성공. 로그에서 Node 전체 149/149(별도 33/33, 8/8 단계와 중복 합산하지 않음), 신규 저장 차단 언어/테마 실패 회복 시나리오 성공 확인. [호환성](https://github.com/SemicolonXSS/Formwheel/actions/runs/50929248158), [SEO](https://github.com/SemicolonXSS/Formwheel/actions/runs/50929248331), [FORM BUDGET](https://github.com/SemicolonXSS/Formwheel/actions/runs/50929248233) 성공.
- main 병합 커밋 `e8074171a71e44e100315b8ad6f1d2bbe04349b7`의 [품질 CI](https://github.com/SemicolonXSS/Formwheel/actions/runs/50929425367) 및 [GitHub Pages 배포](https://github.com/SemicolonXSS/Formwheel/actions/runs/50929423993) 성공을 실제 조회. 병합 SHA와 PR SHA 간 파일 차이 0개 확인. main의 호환성·SEO·FORM BUDGET도 성공. 이 증빙을 추가하는 문서 전용 커밋은 별도 실행으로 판단한다.
- 새 CI·배포 성공은 모든 프로젝트의 전수 검사, 실제 운영 Firebase 권한, 실제 모바일 기기/스크린리더 또는 독립 FWES 출시 승인 결과가 아니다. 위의 미검증 사항을 유지한다.


## 2026-12-23 — 품질 12항목 후속: FORM PARKING 기록 보호 및 호환성

- 최초 확인 SHA `e3bdc3e026b48697804caa72dcac6ac139a5e25f`: [품질 CI](https://github.com/SemicolonXSS/Formwheel/actions/runs/50985253363) 세 작업 성공, [Pages](https://github.com/SemicolonXSS/Formwheel/actions/runs/50985252208) 성공. 그러나 [Compatibility Contract](https://github.com/SemicolonXSS/Formwheel/actions/runs/50985253364)에서 PARKING 후면 주차 완주 단언 실패(6/7). FormRank 등 선행 단계는 성공했다.
- 작업 중 신규 차량 16종 확장(`acc97b1a3fca1911072374fe0031794887061fed`)과 경운기·트랙터 18종 확장(`ca222bdc8d725faed3fa5cf230b0b234c98403ad`)이 main에 반영되어 최신 소스를 다시 검토했다. 기존 코스, 신규 차량/외형, 일일 챌린지 호환성, 다른 작업의 FormRank/Nexus 변경은 유지했다. 이전 언어·테마·설정 복구를 중복 수정하지 않았다.

| 우선순위 | 실제 재현 | 변경 파일 및 내용 |
| --- | --- | --- |
| P1 | 깨진 저장본에서 플레이 성공 후 기존 원본이 새 JSON으로 덮어써짐. 기존 생산 코드 VM 재현에서 원본 보존 단언 실패. | `shared/parking-core.mjs`, `assets/parking.mjs`: 손상·읽기 오류를 빈 데이터와 구별, 기존 데이터에 쓰지 않고 임시 기록과 실패 표시 유지. 이후 성공 기록에서 재시도. |
| P1 | 동일 기존 데이터를 연 두 탭의 서로 다른 기록을 순차 저장하면 첫 탭의 기록이 유실됨. 생산 코드 VM 재현에서 첫 탭 기록 누락 확인. | 위 두 파일: 잠금 안에서 최신 레코드와 새 결과를 병합, 더 좋은 기록 및 알 수 없는 기존 필드 보존. 지원되는 Web Locks 및 탭 내부 큐로 중복/동시 쓰기 직렬화. 기존 키·기록 형식, 60일 일일 기록 정책 유지. `parking.html`은 JS 캐시 식별자만 갱신. |
| P2 검증 결함 | 곡선으로 변경된 후면 주차에서 오래된 직진 전용 테스트가 충돌했고 미로/랜덤 차량 회귀가 Compatibility CI에 포함되지 않음. | `tests/parking.test.mjs`: 실제 물리로 곡선 후진 및 정차 완주 검증(4개 seed × 모든 차량 × 2코스), 기존 무충돌·별 점수 단언 보존. `tests/parking-records.test.mjs` 신규 6개, `.github/workflows/form-compatibility-contract.yml`에 기존 미로·랜덤·저장 회귀 연결. |
| 검증 보강 | 주차 프로젝트 좁은 화면/키보드·터치 자동 검증 부족. | `tests/parking.browser.cjs`, `.github/workflows/quality-checks.yml`: 격리된 실제 Chromium 320/390/1280px에서 가로 넘침, 버튼 겹침, 기어 접근, 손상 저장 상태를 점검하도록 연결. 외부 통신 및 운영 tracker 차단. |

### 12항목별 범위
1. Hub·PARKING 이동 및 기존 프로젝트 링크 소스 검사 유지; 전체 디자인 비교 미완료.
2. PARKING 좁은 화면/조작 브라우저 회귀 추가; 실제 사용자 iOS/Android 및 나머지 프로젝트 미검증.
3. 기록 읽기·쓰기 실패/재시도 상태 안내 개선; 전체 프로젝트 상태 전수 확인 미완료.
4. 기존 주차 시작/조향/정차, 경로 및 Hub·tracker·사이트맵 회귀 유지; 모든 개별 버튼/외부 사이트는 미검증.
5. 손상 원본/다중 탭 기록 유실 수정; 최신 기록과 알 수 없는 필드 유지.
6. 선행 격리 Active social Rules emulator 성공 확인. 운영 Firebase Rules·사용자 권한은 직접 검증/변경하지 않음.
7. 선행 50페이지 키보드 정적 검사 유지 및 PARKING 기어/포커스 자동화 추가; 명암 대비·스크린리더 실기기 미완료.
8. 기존 소스/로컬 리소스 검사 유지; 근거 없는 중복 제거 없음.
9. 공통 인증·설정의 이전 개선 유지; 신규 권한/공통 설정 변경 없음.
10. 실제 실패한 Compatibility Contract 회귀 수정 및 새 데이터 손실 테스트 추가.
11. 로컬 저장 접근 실패/복구 상황 개선; Firebase 네트워크 및 저속망 전수 검증 아님.
12. 고정 SHA CI·배포 확인, 새 PR의 전 단계 성공 확인 후 병합 예정.

### 수정 후 로컬 검증
- 최신 `ca222bdc8d725faed3fa5cf230b0b234c98403ad`의 36개 주차 코스·18종 차량·6종 미로·랜덤 차량 테스트 및 신규 6개 기록 테스트 포함 `node --test tests/parking*.test.mjs` **19/19 통과**. 실제 차량 시뮬레이션에서 전후면 정차·미로 경로 및 seed별 배치 확인. JS 구문 검사 성공.
- 저장 실패가 발생하면 이전 원본을 지우지 않으며 새 기록은 해당 탭 메모리에서만 유지될 수 있다. Web Locks 미지원/구버전 탭, 브라우저 강제 종료·저장소 삭제는 동시 쓰기 완전 보호를 보장하지 않는다. 운영 계정/데이터/Firebase Rules 변경 없음.
- 로컬 Chromium 래퍼에 바이너리가 없어 새 브라우저 회귀는 PR Actions로 검증한다. 기존 디자인·기능 및 Blitz/IWannaGetTheFlag 변경 없음. 전수 품질 승인 또는 FWES 점수 산정 아님.

### 동시 변경 보존 및 1차 PR 검증
- [PR #51 최초 품질 CI](https://github.com/SemicolonXSS/Formwheel/actions/runs/51197703788), [Compatibility Contract](https://github.com/SemicolonXSS/Formwheel/actions/runs/51197703751), SEO, FORM BUDGET 모두 성공. 실제 격리 Chromium 320/390/1280px의 신규 주차 레이아웃·기어·손상 레코드 경고 통과.
- PR 검증 중 main이 `7fe17c31cea2b4b3d34082feb23339338feec45b`로 다수 전진했고 GENESIS 보상 연동과 모바일 전체 화면·단일 기어 토글이 추가되었다. 해당 기존 작업을 보존하고 저장 수정만 다시 적용했다. 브라우저 회귀를 새 메뉴/단일 기어 UI에 맞춰 모바일 메뉴 이동·실제 표시 버튼만 검사하도록 갱신했다. 운영 tracker/world는 격리 fixture에서 실행하지 않는다.
- 최종 모바일 코드 위에서 기록 및 주차 기본 회귀 13/13 재통과. 최초 PR의 브라우저 통과는 새 모바일 레이아웃 통과를 대체하지 않으며 새 CI 확인이 필요하다.
- 후속 main `fc9a61130b5c28eee4d25f0cb252970657e3be44`의 iOS 터치 이벤트/핀치 대응 및 신규 `tests/parking-mobile.test.mjs`를 다시 보존하여 최신 코드 위에 기록 보호를 적용했다. 해당 모바일 회귀 4개도 Compatibility Contract에 포함했다. 전체 주차 Node 회귀 **23/23 통과**, 기존 사용자 디자인 변경 없음. 기존 PR은 최신 main과 겹치는 변경을 덮어쓰지 않도록 새 PR로 대체한다.
- [PR #52 품질 CI](https://github.com/SemicolonXSS/Formwheel/actions/runs/51198816320)에서 신규 Chromium 메뉴 전환 후 **320px 가로 넘침**을 실제 확인했다. 기존 CODE/Hub/FormRank 브라우저 단계 및 [Compatibility Contract](https://github.com/SemicolonXSS/Formwheel/actions/runs/51198816300)는 성공했다. 그 사이 main `d00bf062a4b50fc1545cfce31e2a59690f84611d`에 터치 선택/더블탭 방지 및 조작 배치 변경이 추가되어 모두 유지했다.
- `parking.html`: 작은 화면에서 설정 label의 고유 select 옵션 너비가 부모를 넘지 않게 grid/flex 최소 너비 및 select 최대 너비를 제한하고 버튼/기록 텍스트 줄바꿈을 허용한다. 플레이 화면이나 데스크톱 스타일은 변경하지 않는다. 브라우저 회귀에는 메뉴 너비·넘친 실제 요소 정보 및 선택 변경 후 너비 검사를 추가했다. 수정 전 실패를 숨기거나 단언 완화하지 않았다. 새로운 모바일 회귀까지 포함한 로컬 전체 **24/24** 통과.

### 최종 병합 및 검증 증빙 (2026-12-23 KST)
- [PR #53](https://github.com/SemicolonXSS/Formwheel/pull/53), 코드 SHA `e4934aac5ba06162b172500e27f74e35dcd2ba60`. [품질 CI](https://github.com/SemicolonXSS/Formwheel/actions/runs/51199384796)의 구문·리소스·보안 코어, 실제 Chromium, 격리 Active social Rules emulator 3/3 성공. Chromium 로그에서 320/390/1280px 각각 36코스·18종 차량·조작·손상 기록 경고 성공 확인. [호환성](https://github.com/SemicolonXSS/Formwheel/actions/runs/51199384845), [SEO](https://github.com/SemicolonXSS/Formwheel/actions/runs/51199384820), [FORM BUDGET](https://github.com/SemicolonXSS/Formwheel/actions/runs/51199384954)도 성공. 로컬 주차 Node 회귀 24/24 및 JS 구문 성공. 이전 #51·#52는 최신 main 변경 및 실패한 320px 테스트를 반영한 #53으로 대체하여 병합하지 않고 종료했다.
- main 병합 SHA `ebdabe0a251801bc11524b70f217a0f9958ed78b`. [품질 CI](https://github.com/SemicolonXSS/Formwheel/actions/runs/51199670720), [호환성](https://github.com/SemicolonXSS/Formwheel/actions/runs/51199670449), [SEO](https://github.com/SemicolonXSS/Formwheel/actions/runs/51199670872), [FORM BUDGET](https://github.com/SemicolonXSS/Formwheel/actions/runs/51199670455), [GitHub Pages 빌드·배포](https://github.com/SemicolonXSS/Formwheel/actions/runs/51199667817) **5/5 성공**을 실제 조회. PR SHA와 병합 SHA의 파일 차이 0개 확인. 이 증빙 장부 추가의 문서 전용 커밋은 별도 실행으로 판단한다.
- 변경 파일 9개: `assets/parking.mjs`, `shared/parking-core.mjs`, `parking.html`, `tests/parking.test.mjs`, `tests/parking-records.test.mjs`, `tests/parking.browser.cjs`, `.github/workflows/form-compatibility-contract.yml`, `.github/workflows/quality-checks.yml`, `docs/FORM-QUALITY-100.md`.
- 남은 제한: 실제 iOS Safari/Android 실기기·스크린리더·명암 대비 및 전체 프로젝트 전수 검증, 운영 Firebase Rules/사용자별 권한 직접 확인은 N/V. 모의 저장 실패를 검증했지만 운영 Firebase 저속망/연결 복구는 미검증. Web Locks 미지원 브라우저의 동시 쓰기 완전 원자성은 보장하지 않으며 저장 실패 중 탭 종료 시 임시 기록이 소실될 수 있다. 기존 데이터, 디자인, GENESIS 연동, 36코스·18종 차량 및 모바일 조작을 보존하고 Blitz, IWannaGetTheFlag, 운영 Rules 변경 없음. 배포 워크플로 성공이 전수 품질 승인 또는 장애 복구 훈련 성공을 의미하지 않는다.

## 2026-12-26 야간 품질 점검 — Maker, Quest, Random Lab, Afterbeat

기준: `e146f24cd2012f3059f33f5d376154068f92951d`. 로컬 HTML 115개 경로를 320/1280px에서 각각 열어 초기 렌더링과 로컬 리소스 오류를 점검했다(230회). 별도로 320px 저장소 차단 환경 115회 확인. 외부 네트워크는 차단했으며 리디렉션은 구분했다. 실제 기기/네트워크, 모든 게임 플레이 및 운영 Firebase 동작을 입증하는 검사는 아니다.

| 확인한 결함 | 조치 |
|---|---|
| Maker: 320px에서 이름 입력란이 화면 밖으로 넘침, 제작 중에도 이동 버튼 노출 | 좁은 화면의 폼 레이아웃과 hidden 상태 정상화 |
| Maker: 깨진 저장소를 빈 목록으로 간주해서 새 저장 시 기존 작품 덮어쓰기, null 작품 한 건으로 라이브러리 렌더 중단 | 읽기 오류 및 비정상 작품의 원본 보존, 정상 작품은 계속 표시/저장. 타 탭의 최신 작품 재조회 후 수정 |
| Maker: 플랫폼 도구 선택 후 미로로 전환하면 숨겨진 도구가 계속 활성화; 테스트 중 이름 입력에 게임 키가 개입; 상속된 객체 키의 잘못된 맵 가져오기 허용 | 장르 변경 시 유효 도구 선택, 입력 필드 키 보호 및 엄격한 맵 검증 |
| Quest: 저장소 금지·깨진 일일 기준/기록에서 미션 렌더 실패 | 기존 저장 원본 보존, 저장 오류 안내와 현재 탭 미션 표시 |
| Quest: Battle, Decode는 Hub에서 다른 프로젝트에 통합되어 독립 탐험이 불가능 | 각 위치를 실제 독립 프로젝트 Bomb, Tool로 대체 |
| Quest: A 계정 XP 조회/청구 응답이 B/C 계정 전환 이후 표시되는 경합 | 계정 세대 및 현재 UID 검증, 전환 시 즉시 이전 점수 초기화 |
| Random Lab: DAILY EXPERIMENTS 및 MINI ARCADE에서 손상된 저장 데이터를 덮어쓰거나 다른 탭의 최근 기록을 지움 | 저장 직전 기록 재조회, 손상 원본 보호와 저장 실패/임시 기록 표시 |
| Afterbeat: 손상되거나 개별 채보 기록이 잘못된 경우 덮어쓰기; 향후 확장 필드 손실 및 저장 실패 무시 | 기존 데이터 및 필드 보존, 실패 안내, 정상 최고점 갱신 유지 |

### 검증
- `tests/night-audit-20261226.browser.cjs`: 수정 전 0/15, 수정 후 15/15. 실제 Chromium 320/390/1280px, Maker 조작/가져오기, Quest 저장·계정 경합(모의 Firebase), Random Lab 실제 실험 완료/아케이드 시간 제어.
- `tests/night-audit-20261226.test.cjs`: 수정 전 0/5, 수정 후 5/5. Afterbeat 기록 함수의 실제 소스 및 Quest 후보 카탈로그 검사.
- 전체 Node 회귀 233/233, JavaScript 272개 구문/리소스 검사, Hub 84개 프로젝트·249개 사이트맵 URL 및 접근성 검사 통과.
- CODE sandbox 내 Navigator.serviceWorker 오류는 Playwright serviceWorkers 차단 모드에 의한 테스트 환경 경고로 분리했다. 실제 CODE 기능 결함으로 기록하지 않았다.
- 운영 Firebase Rules, 실제 계정/거래 데이터, Blitz 및 IWannaGetTheFlag 변경 없음. 음원/채보 변경 없음. 출시 승인이나 FWES 점수는 새로 산정하지 않았다.
