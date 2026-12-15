# Formwheel 문제·위험·개선 300항목 분석

기준: [`5353c06e7201`](https://github.com/SemicolonXSS/Formwheel/commit/5353c06e72019376f345ca3791cde8b4b6db9058) · 2026-12-15 UTC

**총 300항목: 실행으로 재현한 오류 11개, 소스에서 확인한 위험 53개, 개선 제안 236개. 300개 모두가 확정 버그라는 뜻은 아니다.** 원인·영향·권장 변경을 각각 기록했고, 원문 위치는 변경되지 않는 기준 커밋에 연결했다.

분석 범위는 이 Hub 저장소다. 현재 진입 화면과 공통 모듈, 게임·제작 도구, 보관 중인 이전 홈 구현, 서버 준비 코드를 포함한다. `assets/home.js` 12항목은 현재 index.html에서 직접 로드하지 않는 보관 코드에 대한 과제다. 소셜 서버 항목도 운영 배포 여부를 뜻하지 않는다. 별도 Formwheel_* 저장소의 내부 코드와 운영 Firebase 상태는 분석 범위 밖이다.

이번 변경은 분석 자료와 로컬 재현 자료를 추가한다. 제품 코드 수정·데이터 이전·운영 Rules 변경은 포함하지 않는다. 초기 점검 문서의 추정은 이 기준에서 다시 검토했다.

## 먼저 처리할 과제

- FW-001, FW-273~276, FW-288: 실패하는 출시·회귀 검사 복구. 테스트 실패와 제품 동작 오류를 구별한다.
- FW-181, FW-182, FW-185: FW 해석기의 논리 연산·종료 전파·중첩 블록 파싱 수정.
- FW-229: Maker 가져오기에 상속 속성이 타일로 통과하는 검증 수정.
- FW-037, FW-052, FW-097: 기기 간 홈 덮어쓰기, 초기 동기화 중 변경 유실, 거래 한도와 환불의 충돌 검토.
- FW-265: 전체라고 표시한 공개 API와 현재 카탈로그의 차이 수정. 81개 중 49개만 포함하고 32개가 빠져 있다.

## 읽는 방법

- **실행오류**: 명령 또는 격리 실행으로 증상을 확인했다. 운영 장애를 확인했다는 뜻은 아니다.
- **소스위험**: 특정 코드 경로에서 발생 가능한 상태·경합을 분석했다. 실제 동시 클라이언트·네트워크 장애 재현 전이다.
- **개선**: 현행 정책·구조·사용성의 한계에 대한 제안이다. 구현이 잘못됐다고 단정하지 않는다.
- **P1**: 데이터 신뢰성·핵심 실행·검증 차단 우선 과제. **P2**: 재현 조건을 확인해 처리할 위험. **P3**: 제품 우선순위에 따라 선택할 개선.

## 검증 결과

Node.js v24.22.3에서 아래 검사를 실행했다. CI는 Node 22를 지정하므로 해당 환경의 결과와 같다고 단정하지 않는다. 자세한 출력은 [evidence.json](evidence.json)에 있다.

| 검사 | 결과 |
| --- | --- |
| `node scripts/check-syntax.cjs` | 통과 |
| `node scripts/check-hub-catalog.cjs` | 실패 |
| `node scripts/check-hub-accessibility.cjs` | 실패 |
| `node --test tests/*.test.cjs` | 실패 |
| `node tests/localization-theme-regression.cjs` | 실패 |
| `node tests/browser-smoke.cjs` | 실패 |
| `node firebase-security/tests/core.test.cjs` | 통과 |
| `node scripts/check-combined-rules.cjs` | 통과 |
| `node rapid-server/wallet.test.mjs` | 통과 |
| `node --test tests/migration-guard.cjs` | 통과 |

카탈로그 검사는 `create` 미허용, 접근성 검사는 이동 페이지의 skip link 가정, 설정·단축키·번역 검사는 테스트 환경/구조 불일치로 실패했다. 브라우저 스모크는 fixture 추출 단계에서 멈췄다. 보안 핵심 로직·제안 Rules 구조·Rapid 지갑 로직·새 마이그레이션 검사는 통과했다. 이 결과로 Firebase 운영 보안을 확인했다고 말할 수는 없다.

격리 실행은 운영 연결 없이 현재 소스의 함수를 읽어 FW 연산 우선순위, 중첩 end, while 안의 if/else, Maker 상속 속성 허용을 재현했다. [reproduce.cjs](reproduce.cjs)는 기준 커밋의 **결함 증상 확인용**이며 제품의 정상 동작을 승인하는 테스트가 아니다. 기준 코드에서 다음과 같이 실행할 수 있다.

```bash
node docs/audits/2026-12-15/reproduce.cjs
```

## 전체 분석

기계적으로 읽을 수 있는 원문은 [findings.json](findings.json)에 있으며 각 항목에 소스 조각·SHA-256·확인 방법을 함께 보관했다.

### 출시 검사와 유지보수

#### FW-001 · 카탈로그 분류와 검사 스키마 불일치

**실행오류 · P1** · [scripts/check-hub-catalog.cjs:19](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L19)

create 분류가 첫 항목에서 거절되어 나머지 카탈로그 검증도 중단된다. **개선:** 현행 game/tool/create 스키마를 공통으로 사용한다.
#### FW-002 · 첫 오류 뒤 나머지 결함이 가려지는 검사

**개선 · P3** · [scripts/check-hub-catalog.cjs:33](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L33)

assert 즉시 종료 방식은 전체 수정 범위를 알기 어렵게 한다. **개선:** 오류를 모아 파일별로 한 번에 출력한다.
#### FW-003 · 대소문자가 다른 이름의 중복을 허용

**개선 · P3** · [scripts/check-hub-catalog.cjs:36](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L36)

중복 검사는 원문 이름을 쓰지만 홈 키는 소문자를 써 식별 기준이 다르다. **개선:** 공통 projectId를 도입하고 정규화한 ID도 검사한다.
#### FW-004 · 버전 쿼리만 다른 동일 프로젝트가 별개로 취급

**개선 · P3** · [scripts/check-hub-catalog.cjs:50](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L50)

URL 원문 비교여서 같은 경로에 다른 v 값이 붙으면 중복을 놓친다. **개선:** 쿼리를 제외한 정규 경로도 비교한다.
#### FW-005 · 부분 온라인 기능을 표현할 수 없는 연결 스키마

**개선 · P3** · [scripts/check-hub-catalog.cjs:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L21)

online/offline 두 값만으로 기본 오프라인과 선택적 온라인 기능을 구분하지 못한다. **개선:** 핵심 실행 조건과 선택적 연결 기능을 분리한다.
#### FW-006 · 다른 저장소 프로젝트의 배포 주소를 검증하지 않음

**개선 · P3** · [scripts/check-hub-catalog.cjs:24](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L24)

외부 Formwheel_* URL은 파일 확인 대상에서 빠진다. **개선:** 별도 저빈도 배포 상태 검사와 확인 시각을 기록한다.
#### FW-007 · 미래 등록일도 유효한 날짜로 통과

**개선 · P3** · [scripts/check-hub-catalog.cjs:43](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L43)

날짜 파싱만으로 등록일을 검사해 실수한 미래 값이 최신 정렬을 지배할 수 있다. **개선:** 허용 시간 범위와 예약 공개 여부를 구분한다.
#### FW-008 · 사이트맵 날짜와 canonical 일치 검사 부족

**개선 · P3** · [scripts/check-hub-catalog.cjs:57](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L57)

loc 존재만 확인하므로 각 문서의 대표 URL·갱신일과 엇갈릴 수 있다. **개선:** 색인 문서의 canonical과 lastmod 일관성을 검사한다.
#### FW-009 · 설명 속 기능 약속은 검사 범위 밖

**개선 · P3** · [scripts/check-hub-catalog.cjs:42](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L42)

비어 있지 않은지만 확인해 인원·지원 기능과 실제 구현 차이는 남는다. **개선:** 기능 메타데이터와 사용자 시나리오 검토를 연결한다.
#### FW-010 · 정규식으로 JavaScript 배열을 추출

**개선 · P3** · [scripts/check-hub-catalog.cjs:11](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L11)

줄바꿈이나 선언 형식 변경이 데이터 변경 없이 검사 실패를 낼 수 있다. **개선:** 카탈로그를 독립 JSON 또는 명시적인 모듈로 내보낸다.
#### FW-011 · 세부 인원수를 표현하지 못하는 모드

**개선 · P3** · [scripts/check-hub-catalog.cjs:20](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L20)

solo/multi/both만 있어 정확한 최소·최대 인원을 검사할 수 없다. **개선:** minPlayers/maxPlayers를 명시하고 화면과 검사에 사용한다.
#### FW-012 · 링크 조각을 금지해 유효한 진입 상태를 표현하기 어려움

**개선 · P3** · [scripts/check-hub-catalog.cjs:18](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-catalog.cjs#L18)

모든 hash를 금지하므로 특정 모드나 튜토리얼 진입점을 카탈로그로 관리하기 어렵다. **개선:** 허용된 프로젝트별 진입 매개변수를 스키마로 관리한다.

### 허브 탐색과 정렬

#### FW-013 · 여러 단어 검색이 연속 부분 문자열에만 의존

**개선 · P3** · [assets/app.js:1030](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L1030)

키워드 순서가 바뀌거나 중간 문구가 다르면 관련 프로젝트가 누락된다. **개선:** 토큰별 검색과 제목 우선 순위를 제공한다.
#### FW-014 · 유지보수 상태가 이름 문자열에 종속

**개선 · P3** · [assets/app.js:846](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L846)

표시 이름 변경 시 경고가 조용히 사라질 수 있다. **개선:** 안정적인 ID와 상태 메타데이터를 사용한다.
#### FW-015 · 경고 부재와 검증 완료를 구별하기 어려움

**개선 · P3** · [assets/app.js:877](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L877)

경고 목록에 없다는 필터는 실제 운영 정상 여부를 증명하지 않는다. **개선:** 미확인·검증 완료·문제 확인 상태를 별도로 표시한다.
#### FW-016 · 고정 게임 우선 정렬이 카테고리 재그룹화로 달라짐

**소스위험 · P2** · [assets/app.js:1094](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L1094)

뒤의 카테고리 그룹화가 앞서 계산한 전체 정렬 순서를 다시 나눈다. **개선:** 정렬의 적용 범위를 안내하고 전체 순서 유지 모드를 제공한다.
#### FW-017 · 집계 지표가 없을 때 기본 점수로 순위가 만들어짐

**개선 · P3** · [assets/app.js:1070](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L1070)

여러 지표가 50 기본값이어서 실제 인기도 측정과 다른 점수가 된다. **개선:** 사용한 지표와 데이터 유무를 정렬 설명에 보여준다.
#### FW-018 · 순위 가중치가 코드 내부에 고정

**개선 · P3** · [assets/app.js:1081](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L1081)

인기도·재방문율·최신성의 비중을 사용자가 이해하기 어렵다. **개선:** 순위 기준 설명과 알고리즘 버전을 제공한다.
#### FW-019 · 카드 노출에 따라 순위가 달라지는 기준이 숨겨짐

**개선 · P3** · [assets/app.js:1086](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L1086)

같은 방문 기록에도 노출 횟수에 따라 정렬이 바뀐다. **개선:** 탐색 보정 사용 여부를 설명하고 끌 수 있게 한다.
#### FW-020 · 게임 외 프로젝트는 즐겨찾기 선택에서 제외

**개선 · P3** · [assets/app.js:825](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L825)

도구와 창작 프로젝트를 자주 쓰는 사용자는 같은 고정 기능을 쓸 수 없다. **개선:** 안정적인 ID로 모든 카테고리의 즐겨찾기를 지원한다.
#### FW-021 · 정렬 방향 반전이 이름까지 함께 뒤집음

**개선 · P3** · [assets/app.js:1134](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L1134)

동률 프로젝트의 이름 순서도 바뀌어 순위 변경의 의미가 불명확하다. **개선:** 주 정렬값의 방향과 동률 기준을 따로 적용한다.
#### FW-022 · 카테고리 추가 시 별도 순서 배열 갱신 필요

**개선 · P3** · [assets/app.js:1166](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L1166)

분류·라벨·색·그룹 목록이 분리돼 새 분류를 빠뜨리기 쉽다. **개선:** 카테고리 정의를 한곳에서 관리한다.
#### FW-023 · 모든 카드가 생성 그림에 의존

**개선 · P3** · [assets/app.js:924](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L924)

실제 플레이 화면을 보기 전 프로젝트를 비교하기 어렵다. **개선:** 대표 화면과 콘텐츠 유형을 보여줄 선택적 미리보기를 제공한다.
#### FW-024 · 인원 필터의 both와 solo 의미가 혼재

**개선 · P3** · [assets/app.js:967](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/app.js#L967)

both는 solo/multi 검색에 포함되지만 반대 선택 의미는 별도로 설명되지 않는다. **개선:** 실제 플레이 가능 인원 기준으로 필터 문구를 정리한다.

### 개인화 홈

#### FW-025 · 홈 초기화가 저장된 pinned를 버림

**소스위험 · P2** · [assets/home.js:15](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L15)

저장된 홈 데이터의 pinned를 빈 배열로 재구성한다. **개선:** 기존 값을 보존하거나 명시적인 무손실 변환을 제공한다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.
#### FW-026 · 방문 기록의 미래 시각을 제한하지 않음

**소스위험 · P2** · [assets/home.js:12](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L12)

이전 홈의 cleanVisits가 미래 last 값을 그대로 보존해 친숙한 게임 순위를 왜곡할 수 있다. **개선:** 허용 가능한 미래 오차 범위를 제한한다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.
#### FW-027 · 저장소 갱신 조회가 첫 100개에 한정

**소스위험 · P2** · [assets/home.js:30](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L30)

페이지네이션 없이 조회해 뒤쪽 저장소의 최근 변경을 놓칠 수 있다. **개선:** 대상 저장소만 조회하거나 페이지네이션한다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.
#### FW-028 · 허브의 모든 하위 페이지가 같은 저장소 갱신일을 공유

**개선 · P3** · [assets/home.js:42](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L42)

한 페이지 수정으로 다른 허브 프로젝트도 최근 업데이트처럼 보인다. **개선:** 프로젝트별 변경 시각을 관리한다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.
#### FW-029 · 추천 캐시 지문이 갱신 시각 내용을 포함하지 않음

**소스위험 · P2** · [assets/home.js:45](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L45)

저장소 수가 같으면 갱신 날짜 변화가 지문에서 드러나지 않는다. **개선:** 관련 갱신 값의 해시를 지문에 포함한다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.
#### FW-030 · 추천이 결정적 상위 항목 선택에 집중

**개선 · P3** · [assets/home.js:50](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L50)

같은 조건에서 비슷한 프로젝트만 반복 추천돼 다양성이 낮다. **개선:** 선호와 카테고리 다양성을 함께 고려한다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.
#### FW-031 · 친숙한 추천이 방문 횟수 우선으로 고착

**개선 · P3** · [assets/home.js:56](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L56)

오래전에 많이 연 게임이 최근 관심 프로젝트를 계속 앞설 수 있다. **개선:** 최근성 감쇠와 추천 초기화 기능을 제공한다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.
#### FW-032 · 저장 실패 뒤에도 메모리 상태 변경은 유지

**소스위험 · P2** · [assets/home.js:13](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L13)

화면은 바뀌지만 새로고침 뒤 설정이 사라질 수 있다. **개선:** 메모리 적용과 영구 저장 상태를 분리해 표시한다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.
#### FW-033 · 최신 추천에 유지보수 경고가 고려되지 않음

**개선 · P3** · [assets/home.js:54](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L54)

추천 후보는 제외 목록만 적용해 검증 필요 프로젝트도 최상단에 올 수 있다. **개선:** 추천 카드에 연결 조건과 현재 상태를 함께 표시한다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.
#### FW-034 · 추천 제외를 바로 되돌릴 동작이 없음

**개선 · P3** · [assets/home.js:68](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L68)

제외 후 별도 목록을 열어 복원해야 한다. **개선:** 상태 메시지에 실행 취소를 붙인다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.
#### FW-035 · 다른 탭의 저장소 전체 삭제를 처리하지 않음

**소스위험 · P2** · [assets/home.js:101](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L101)

storage 이벤트 key가 null인 초기화는 상태에 반영되지 않는다. **개선:** 삭제와 전체 초기화도 동일한 기본 상태를 적용한다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.
#### FW-036 · 제외 목록 열림 상태가 보조기술에 충분히 전달되지 않음

**개선 · P3** · [assets/home.js:90](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/home.js#L90)

클릭은 hidden만 뒤집어 확장 상태를 별도로 관리하지 않는다. **개선:** aria-expanded와 제어 대상 연결을 유지한다.

적용 범위: 이전 홈 구현: 현재 index.html의 직접 로드 대상은 아님; 보관 코드 유지보수·재사용 시 적용.

### 인증과 계정 홈

#### FW-037 · 홈 전체 스냅샷 저장이 기기 간 변경을 덮어씀

**소스위험 · P1** · [assets/id-core.js:64](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L64)

한 기기 내부 직렬화만으로 동시 기기의 다른 필드 변경을 보호하지 못한다. **개선:** 필드별 갱신이나 트랜잭션 병합을 적용한다.
#### FW-038 · 새 계정 홈에 게스트 설정이 자동으로 업로드

**개선 · P3** · [assets/id-core.js:46](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L46)

원격 홈이 없는 계정은 로컬 제외 항목과 방문 기록을 초기값으로 사용한다. **개선:** 가져올 항목 미리보기와 선택을 제공한다.
#### FW-039 · 클라우드 초기 생성이 트랜잭션이 아님

**개선 · P3** · [assets/id-core.js:50](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L50)

동시 첫 로그인 기기 두 대가 각각 초기 상태를 저장할 수 있다. **개선:** 미존재 조건부 생성 트랜잭션을 사용한다.
#### FW-040 · 원격 홈 삭제가 현재 화면에 반영되지 않음

**소스위험 · P1** · [assets/id-core.js:54](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L54)

null 스냅샷을 무시해 삭제된 설정을 계속 보여준다. **개선:** 원격 삭제를 빈 상태 적용으로 처리한다.
#### FW-041 · 영구 저장 실패가 로그인 시도 자체를 막음

**개선 · P3** · [assets/id-core.js:149](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L149)

동일 Promise를 기다리므로 실패 후 사용자가 로그인 버튼을 다시 눌러도 실패한다. **개선:** 세션 인증 대안과 재시도 경로를 제공한다.
#### FW-042 · 로그인 취소에도 팝업 허용 안내를 함께 표시

**개선 · P3** · [assets/id-core.js:143](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L143)

사용자 취소와 실제 차단을 같은 복구 문구로 처리한다. **개선:** 오류별로 필요한 조치만 안내한다.
#### FW-043 · 인증 도메인 오류가 일반 사용자에게 관리자 설정을 요구

**개선 · P3** · [assets/id-core.js:158](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L158)

방문자가 직접 해결할 수 없는 작업을 보여준다. **개선:** 운영자 오류와 사용자 복구 안내를 분리한다.
#### FW-044 · 사용하지 않는 병합 함수가 남아 정책을 오해하기 쉬움

**개선 · P3** · [assets/id-core.js:32](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L32)

실제 connect는 계정 우선이고 merge 함수는 호출되지 않는다. **개선:** 실제 정책에 맞춰 제거하거나 검증된 병합 흐름에 연결한다.
#### FW-045 · 실시간 수신 때마다 전체 상태를 직렬화해 비교

**개선 · P3** · [assets/id-core.js:19](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L19)

방문 기록이 커질수록 불필요한 비교 비용이 늘어난다. **개선:** 필드별 비교 또는 버전 기반 비교를 사용한다.
#### FW-046 · 아바타 테두리 선택은 로컬 UID 키에만 의존

**개선 · P3** · [assets/id-core.js:68](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L68)

다른 기기 로그인에서 같은 테두리 설정이 유지되지 않는다. **개선:** 계정 프로필의 비민감 선호값으로 동기화한다.
#### FW-047 · AQS 읽기 실패가 계정과 무관한 로컬 대표 배지로 대체

**소스위험 · P2** · [assets/id-core.js:108](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L108)

공용 로컬 기록이 다른 계정의 표시와 섞일 수 있다. **개선:** UID 범위의 캐시만 사용하고 실패 상태를 알린다.
#### FW-048 · 로그인 완료 표시와 홈 동기화 상태의 경합

**개선 · P3** · [assets/id-core.js:152](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-core.js#L152)

popup 완료 핸들러와 auth 콜백이 같은 상태 문구를 덮어쓸 수 있다. **개선:** 인증·설정 동기화 상태를 독립적으로 렌더링한다.

### 테마 동기화

#### FW-049 · 로그아웃 때 게스트 테마 복원이 없음

**소스위험 · P2** · [shared/account-theme-sync.js:55](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L55)

계정 테마가 브라우저 공용 설정에 계속 남는다. **개선:** 게스트 스냅샷을 보존하고 로그아웃 때 복원한다.
#### FW-050 · 새 계정 초기 테마가 이전 계정 로컬 설정에서 유래

**소스위험 · P2** · [shared/account-theme-sync.js:62](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L62)

클라우드 데이터가 없는 계정에 타 계정의 선택이 복제될 수 있다. **개선:** 계정별 초기화 정책을 명시한다.
#### FW-051 · 테마 저장 실패 뒤 자동 재시도 예약을 건너뜀

**소스위험 · P2** · [shared/account-theme-sync.js:43](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L43)

pending은 남지만 새 사용자 변경 없이는 재전송되지 않을 수 있다. **개선:** 일시 오류 재시도와 수동 재시도를 제공한다.
#### FW-052 · 초기 원격 조회 중 바꾼 로컬 테마가 pending에 쌓이지 않음

**소스위험 · P1** · [shared/account-theme-sync.js:47](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L47)

loading 동안 schedule이 무시되어 뒤의 apply가 사용자 변경을 덮을 수 있다. **개선:** 초기 로딩 중 변경도 기록해 병합한다.
#### FW-053 · 전역 Storage 메서드를 바꿔 테마 변경을 감지

**개선 · P3** · [shared/account-theme-sync.js:48](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L48)

다른 스크립트의 저장소 동작과 결합돼 디버깅과 호환성이 어렵다. **개선:** 명시적 테마 저장 API와 이벤트를 사용한다.
#### FW-054 · 테마 허용 목록이 UI·상점과 독립적으로 하드코딩

**개선 · P3** · [shared/account-theme-sync.js:10](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L10)

새 테마 출시 때 목록 누락으로 저장이나 동기화가 달라질 수 있다. **개선:** 공통 테마 카탈로그를 사용한다.
#### FW-055 · 250개를 넘는 프로젝트 테마가 조용히 잘림

**소스위험 · P2** · [shared/account-theme-sync.js:11](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L11)

정리 과정이 초과 항목을 보고하지 않는다. **개선:** 한도를 표시하고 초과 데이터 보존 정책을 둔다.
#### FW-056 · 다른 탭의 storage 이벤트를 구독하지 않음

**개선 · P3** · [shared/account-theme-sync.js:48](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L48)

테마를 다른 탭에서 바꿔도 이 탭의 pending 계산에 바로 반영되지 않는다. **개선:** storage 이벤트와 원격 수신의 충돌 규칙을 정의한다.
#### FW-057 · 종료 직전 변경을 보장하는 저장 흐름이 없음

**개선 · P3** · [shared/account-theme-sync.js:45](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L45)

500ms 지연 중 닫으면 로컬 테마만 바뀌고 계정 저장은 누락될 수 있다. **개선:** 저장 중 표시와 명시적 완료 상태를 제공한다.
#### FW-058 · 인코딩·디코딩을 수작업으로 관리하는 경로 키

**개선 · P3** · [shared/account-theme-sync.js:14](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L14)

정상 키와 이미 인코딩된 키의 정책이 문서화되지 않아 상호운용이 어렵다. **개선:** projectId 기반 스키마로 정리하고 호환 변환을 검증한다.
#### FW-059 · 원격 적용 중 localStorage 예외를 UI에 구체적으로 전달하지 않음

**개선 · P3** · [shared/account-theme-sync.js:19](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L19)

브라우저 저장 제한이 계정 동기화 오류처럼 보인다. **개선:** 기기 저장 실패와 네트워크 권한 실패를 구분한다.
#### FW-060 · 동기화 상태 API에 미저장 변경 여부가 없음

**개선 · P3** · [shared/account-theme-sync.js:51](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-theme-sync.js#L51)

소비 화면이 pending이나 실패 원인을 확인하기 어렵다. **개선:** dirty·saving·lastSavedAt·error를 노출한다.

### 프로필과 배지

#### FW-061 · 배지 기본 목록이 획득 여부와 무관한 카탈로그 앞부분

**개선 · P3** · [assets/profile.js:34](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L34)

사용자가 얻은 배지가 접힌 영역으로 밀릴 수 있다. **개선:** 획득·최근 획득 우선 보기와 전체 탐색을 제공한다.
#### FW-062 · 미획득 배지 카드에 구체적인 획득 조건이 없음

**개선 · P3** · [assets/profile.js:40](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L40)

카테고리만 표시해 다음 행동을 결정하기 어렵다. **개선:** 검증 가능한 조건과 진행도를 표시한다.
#### FW-063 · 획득 배지가 많아지면 대표 배지 선택 목록이 길어짐

**개선 · P3** · [assets/profile.js:47](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L47)

모든 획득 배지를 하나의 select에 나열해 원하는 항목을 찾기 어렵다. **개선:** 이름 검색과 카테고리별 선택을 제공한다.
#### FW-064 · 테두리 저장 실패를 숨김

**개선 · P3** · [assets/profile.js:67](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L67)

선택 변경 이벤트는 나가지만 영구 저장 성공 여부를 사용자에게 알리지 않는다. **개선:** 저장 실패 시 선택을 복원하고 상태를 표시한다.
#### FW-065 · 프로필 전체 교체가 확장 필드를 지울 수 있음

**개선 · P3** · [assets/profile.js:106](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L106)

nickname/icon/color 외 서버 필드를 추가하면 기존 set이 덮어쓴다. **개선:** 스키마 범위 내 필드 업데이트를 사용한다.
#### FW-066 · 프로필 저장 중 중복 제출을 막지 않음

**개선 · P3** · [assets/profile.js:99](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L99)

빠르게 다른 내용을 제출하면 저장 순서와 사용자 기대가 어긋날 수 있다. **개선:** 저장 요청 버전과 진행 상태를 관리한다.
#### FW-067 · 계정 전환이 미저장 프로필 입력을 즉시 버림

**소스위험 · P2** · [assets/profile.js:81](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L81)

auth 콜백이 draft를 리셋하며 별도 보존이나 경고가 없다. **개선:** 계정별 초안을 임시 보존하고 전환 결과를 알린다.
#### FW-068 · 친구 검색 입력 후 공개 배지 상태 문구가 남을 수 있음

**개선 · P3** · [assets/profile.js:114](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L114)

입력 이벤트는 결과 컨테이너만 지운다. **개선:** 검색 상태와 결과 설명을 함께 초기화한다.
#### FW-069 · 공개 배지는 수동 스냅샷이라 새 획득분이 자동 반영되지 않음

**개선 · P3** · [assets/profile.js:134](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L134)

재게시 전에는 공개 목록과 현재 보유 목록이 다르다. **개선:** 스냅샷 시각과 재게시 필요 여부를 표시한다.
#### FW-070 · 공개 배지 현재 공개 여부를 읽어 표시하는 흐름이 없음

**개선 · P3** · [assets/profile.js:139](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L139)

버튼 클릭 전에는 사용자가 현재 노출 상태를 확인하기 어렵다. **개선:** 현재 공개 범위와 마지막 변경 시각을 보여준다.
#### FW-071 · 배지 수와 테두리 기준이 프로필 스크립트 안에 고정

**개선 · P3** · [assets/profile.js:54](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L54)

다른 화면의 테두리 표기와 기준을 따로 맞춰야 한다. **개선:** 공통 혜택 정책을 분리한다.
#### FW-072 · 테두리 진행도가 시각적 너비로만 표현

**개선 · P3** · [assets/profile.js:60](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/profile.js#L60)

보조기술이 퍼센트를 직접 읽을 의미가 부족하다. **개선:** progress 요소 또는 ARIA 진행도 속성을 사용한다.

### 친구와 초대 UI

#### FW-073 · 초대 만료 시각이 발신 기기의 시계에 의존

**개선 · P3** · [assets/id-social.js:76](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L76)

기기 시계 오차가 유효 시간 표시와 실제 판단을 어긋나게 할 수 있다. **개선:** 서버 시각 기준으로 생성·표시한다.
#### FW-074 · 초대 알림이 8초 뒤 자동으로 사라짐

**개선 · P3** · [assets/id-social.js:49](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L49)

읽기나 조작이 느린 사용자에게 충분한 시간이 아닐 수 있다. **개선:** 포커스·호버 중 멈추고 지속 목록으로 안내한다.
#### FW-075 · 동시에 온 초대는 한 개 토스트만 표시

**개선 · P3** · [assets/id-social.js:39](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L39)

추가 초대가 도착했음을 즉시 파악하기 어렵다. **개선:** 대기 초대 수와 알림 큐를 제공한다.
#### FW-076 · 친구 이름 캐시에 실패 결과까지 계속 남음

**개선 · P3** · [assets/id-social.js:23](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L23)

일시 조회 오류로 이름 없는 사용자가 되면 수동 새로고침 전까지 유지될 수 있다. **개선:** 실패 캐시 TTL과 재시도를 둔다.
#### FW-077 · 모든 친구 이름 조회 완료를 기다려 목록을 렌더

**개선 · P3** · [assets/id-social.js:64](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L64)

한 조회 지연이 전체 친구 화면 표시를 늦춘다. **개선:** UID 기반 기본 목록을 먼저 표시하고 이름을 점진 반영한다.
#### FW-078 · 보낸 친구 요청 수만큼 개별 실시간 구독이 생김

**개선 · P3** · [assets/id-social.js:92](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L92)

대기 요청이 많아지면 연결과 처리 비용이 늘어난다. **개선:** 조회 구조를 정리하고 구독 수를 제한한다.
#### FW-079 · 초대 재시도에 안정적인 요청 ID가 없음

**개선 · P3** · [assets/id-social.js:76](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L76)

응답 유실 후 반복 클릭으로 같은 초대가 여러 개 생길 수 있다. **개선:** 전송 요청 ID와 최근 중복 방지를 적용한다.
#### FW-080 · 초대에 실제 방 코드가 포함되지 않음

**개선 · P3** · [assets/id-social.js:77](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L77)

수락 후 다시 다른 채널로 코드를 전달해야 해 초대 흐름이 끊긴다. **개선:** 지원 게임의 방 링크를 초대 데이터에 연결한다.
#### FW-081 · 새로고침 버튼이 원격 데이터 재조회는 하지 않음

**개선 · P3** · [assets/id-social.js:134](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L134)

이름 캐시와 화면만 다시 그려 연결 오류 회복을 기대한 사용자와 차이가 난다. **개선:** 기능명을 바꾸거나 실패한 구독을 다시 연결한다.
#### FW-082 · 구독 오류에도 준비 완료로 처리

**소스위험 · P2** · [assets/id-social.js:113](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L113)

부분 데이터를 빈 목록처럼 그릴 수 있다. **개선:** 실제 빈 목록과 로딩 실패를 구분한다.
#### FW-083 · 차단 목록의 이름 조회가 일괄 실행됨

**개선 · P3** · [assets/id-social.js:63](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L63)

차단한 상대 수가 많으면 불필요한 사용자 조회가 커진다. **개선:** 페이지별 요청과 최소 표기를 사용한다.
#### FW-084 · 만료 라벨은 최대 30초 늦게 바뀜

**개선 · P3** · [assets/id-social.js:136](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/id-social.js#L136)

만료 직전 화면에서 수락 버튼이 남았다가 클릭 실패할 수 있다. **개선:** 가장 가까운 만료 시각을 기준으로 갱신한다.

### 랜덤 매칭과 게임 연결

#### FW-085 · 매칭 검색의 비동기 폴링이 겹칠 수 있음

**소스위험 · P2** · [assets/random-match.js:98](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L98)

2.5초보다 오래 걸린 요청과 다음 검색이 동시에 진행될 수 있다. **개선:** 실행 중 가드와 완료 후 예약을 사용한다.
#### FW-086 · 취소 후 끝난 검색이 오래된 결과를 처리할 여지

**소스위험 · P2** · [assets/random-match.js:101](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L101)

await 이후 active·세대 확인이 없어 이전 작업이 계속될 수 있다. **개선:** 매칭 시도 세대와 취소 토큰을 검사한다.
#### FW-087 · 공개 대기열 전체를 반복 다운로드

**개선 · P3** · [assets/random-match.js:81](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L81)

대기실이 누적될수록 매 사용자 2.5초 조회 비용이 증가한다. **개선:** 인덱스가 있는 유효 대기실 쿼리나 서버 매칭을 사용한다.
#### FW-088 · 만료된 친구 코드가 재사용되지 않음

**개선 · P3** · [assets/random-match.js:126](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L126)

기존 데이터가 남으면 발급 후보를 계속 버린다. **개선:** 서버 TTL 정리와 안전한 코드 재발급 규칙을 둔다.
#### FW-089 · 매칭 중에는 disconnect 삭제를 등록하지 않음

**개선 · P3** · [assets/random-match.js:37](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L37)

닫힌 탭의 대기실은 시간 필터로만 제외되어 저장소에 남는다. **개선:** 접속 종료 표시와 정기 만료 정리를 결합한다.
#### FW-090 · 랜덤 게임 후보가 두 개로 제한

**개선 · P3** · [assets/random-match.js:11](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L11)

표시용 GAMES 목록과 실제 선택 범위가 다르다. **개선:** 지원 후보와 베타 상태를 시작 전에 보여준다.
#### FW-091 · 매칭 성공 직후 자동 이동

**개선 · P3** · [assets/random-match.js:42](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L42)

상대·게임을 확인하거나 접근성을 준비할 시간이 없다. **개선:** 짧은 확인 단계와 취소·수동 열기를 제공한다.
#### FW-092 · 게임 참가·완료 전 매칭 배지를 기록

**개선 · P3** · [assets/random-match.js:42](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L42)

화면 이동 실패나 방 생성 실패도 성공 경험처럼 기록될 수 있다. **개선:** 매칭 성공과 실제 플레이 완료의 보상을 구분한다.
#### FW-093 · 코드 복사 실패 처리가 없음

**개선 · P3** · [assets/random-match.js:157](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L157)

권한 거절 시 사용자에게 결과가 표시되지 않는다. **개선:** 직접 선택 복사 대안을 제공한다.
#### FW-094 · 같은 UID의 다른 기기와 매칭 불가 이유가 불명확

**개선 · P3** · [assets/random-match.js:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L21)

탭 ID가 달라도 동일 계정을 제외해 사용자 테스트가 실패할 수 있다. **개선:** 동일 계정 제한을 안내한다.
#### FW-095 · 코드 유효 시간을 화면에 구체적으로 보여주지 않음

**개선 · P3** · [assets/random-match.js:10](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L10)

10분 제한과 갱신 여부를 사용자가 예측하기 어렵다. **개선:** 남은 시간과 만료 후 재발급을 제공한다.
#### FW-096 · 대기 취소 실패가 콘솔 경고에만 남음

**개선 · P3** · [assets/random-match.js:62](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/random-match.js#L62)

사용자는 화면이 닫혀 취소가 서버에도 끝난 것으로 볼 수 있다. **개선:** 서버 취소 실패와 잔존 방 만료 정책을 표시한다.

### Rapid 거래와 계정 잔액

#### FW-097 · 거래 기록 한도가 환불까지 막음

**소스위험 · P1** · [rapid-server/wallet.mjs:60](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/rapid-server/wallet.mjs#L60)

5,000건 이후 모든 신규 작업이 차단되어 환불 기한 내 요청도 실패한다. **개선:** 멱등성을 보존하는 원장 분리와 운영 복구 절차를 마련한다.
#### FW-098 · 전체 구매 이력을 매번 지갑 조회에 포함

**개선 · P3** · [rapid-server/wallet.mjs:30](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/rapid-server/wallet.mjs#L30)

이력이 커질수록 조회 응답과 화면 처리량이 증가한다. **개선:** 활성 소유권과 페이지 단위 거래 이력을 분리한다.
#### FW-099 · 상품 카탈로그 변경 이력이 영수증에 남지 않음

**개선 · P3** · [rapid-server/wallet.mjs:1](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/rapid-server/wallet.mjs#L1)

가격 스냅샷은 있지만 정책 버전은 기록하지 않아 사후 설명이 어렵다. **개선:** 거래에 상품·정책 버전을 기록한다.
#### FW-100 · 환전 비율이 고정 상수이며 적용 버전이 없음

**개선 · P3** · [rapid-server/wallet.mjs:7](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/rapid-server/wallet.mjs#L7)

비율 변경 시 과거 교환의 기준을 확인하기 어렵다. **개선:** 환전 비율과 적용 시각을 영수증에 남긴다.
#### FW-101 · 최대 길이 잔액에 덧셈하면 저장 형식 제한을 넘을 수 있음

**소스위험 · P2** · [rapid-server/wallet.mjs:87](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/rapid-server/wallet.mjs#L87)

500자리 허용 입력이 연산 후 501자리가 되면 포괄적 잔액 오류가 난다. **개선:** 연산 전 한도 안내와 일관된 서버 오류 코드를 제공한다.
#### FW-102 · 모든 업무 검증 실패가 같은 HTTP 상태로 반환

**개선 · P3** · [rapid-server/http.mjs:9](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/rapid-server/http.mjs#L9)

잔액 부족·잘못된 형식·거래 한도를 클라이언트가 구분하기 어렵다. **개선:** 안정적인 오류 코드와 적절한 상태값을 사용한다.
#### FW-103 · 모든 거래의 토큰 검증에 요청 속도 제한이 없음

**개선 · P3** · [rapid-server/http.mjs:28](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/rapid-server/http.mjs#L28)

인증 사용자도 반복 검증·트랜잭션 비용을 크게 만들 수 있다. **개선:** UID·IP별 제한과 과부하 관찰 지표를 둔다.
#### FW-104 · 요청 크기만 제한하고 읽기 시간은 제한하지 않음

**개선 · P3** · [rapid-server/http.mjs:9](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/rapid-server/http.mjs#L9)

느린 스트림을 기다리는 동안 연결 자원이 점유될 수 있다. **개선:** 서버의 본문 수신·요청 타임아웃을 명시한다.
#### FW-105 · 상태 확인이 Firebase 의존 서비스 장애를 반영하지 않음

**개선 · P3** · [rapid-server/http.mjs:24](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/rapid-server/http.mjs#L24)

프로세스가 살아 있으면 DB나 인증 연결 장애에도 ok를 반환한다. **개선:** liveness와 readiness를 구분한다.
#### FW-106 · 거래 성공 응답이 모듈 내부 지갑 상태에 반영되지 않음

**소스위험 · P2** · [shared/account-rapid-sync.js:73](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-rapid-sync.js#L73)

별도 RTDB 구독 지연 시 이전 잔액이 남을 수 있다. **개선:** 세대 확인 후 응답을 적용하고 상태 이벤트를 보낸다.
#### FW-107 · 성공 후 로컬 pending 정리 실패가 거래 실패처럼 전달

**소스위험 · P1** · [shared/account-rapid-sync.js:71](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/account-rapid-sync.js#L71)

서버 처리는 끝나도 저장소 예외가 catch로 흐른다. **개선:** 서버 성공과 로컬 정리 실패를 별도로 처리한다.
#### FW-108 · 저장소의 Rapid 서버 연결 설정이 비어 있음

**개선 · P3** · [shared/rapid-server-config.json:1](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/rapid-server-config.json#L1)

현재 설정만으로는 계정 거래 엔드포인트를 사용할 수 없다. **개선:** 배포 확인 뒤 검증된 주소를 설정하고 연결 상태를 표시한다.

### 소셜 서버의 동시성

#### FW-109 · 공개 ID 정방향·역방향 등록이 원자적이지 않음

**소스위험 · P1** · [functions/index.js:13](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L13)

같은 UID의 동시 요청이 서로 다른 handle을 예약한 뒤 마지막 역방향 값만 남길 수 있다. **개선:** UID와 handle 제약을 함께 보장한다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.
#### FW-110 · 친구 검색 함수가 handle 문법을 다시 검증하지 않음

**개선 · P3** · [functions/index.js:17](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L17)

등록 때와 달리 잘못된 경로 문자열이 DB 접근 오류로 이어질 수 있다. **개선:** 검색에도 동일 정규화·문법 검증을 적용한다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.
#### FW-111 · 차단 확인과 친구 관계 저장이 서로 다른 작업

**소스위험 · P1** · [functions/index.js:23](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L23)

차단과 수락이 겹치면 확인 이후 상태가 바뀔 수 있다. **개선:** 관계 상태의 조건부 원자적 전이를 적용한다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.
#### FW-112 · 보낸 요청과 받은 편지함의 저장이 분리

**소스위험 · P1** · [functions/index.js:22](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L22)

첫 쓰기 뒤 실패하면 한쪽 목록에만 요청이 남을 수 있다. **개선:** 멀티 경로 원자 갱신 또는 보정 작업을 사용한다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.
#### FW-113 · 소셜 callable에 명시적인 사용자별 속도 제한이 없음

**개선 · P3** · [functions/index.js:18](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L18)

정식 계정의 반복 요청으로 비용과 알림 소음이 커질 수 있다. **개선:** 작업별 요청 제한과 중복 요청 억제를 둔다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.
#### FW-114 · 초대 거절이 예약 자리를 즉시 해제하지 않음

**소스위험 · P2** · [functions/index.js:41](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L41)

방의 reservations가 만료 또는 다음 작업까지 남는다. **개선:** 해당 inviteId의 예약을 함께 취소한다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.
#### FW-115 · 방 참가와 초대 완료 상태가 별도 저장

**소스위험 · P1** · [functions/index.js:51](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L51)

참가는 성공했지만 응답 저장이 실패하면 pending 초대가 남는다. **개선:** 재시도 가능한 전이 또는 원자적 완료를 사용한다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.
#### FW-116 · 예약 만료가 선택한 초대 만료 시간과 다름

**개선 · P3** · [functions/index.js:38](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L38)

5~30분 초대라도 자리 예약은 2분이라 기대가 엇갈릴 수 있다. **개선:** 두 유효 시간을 별도로 표시한다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.
#### FW-117 · 초대 대기실 종료·퇴장 수명주기가 이 API 묶음에 없음

**개선 · P3** · [functions/index.js:30](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L30)

만든 대기실과 참가자가 언제 정리되는지 불명확하다. **개선:** 방 닫기·퇴장·만료 정리 계약을 추가한다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.
#### FW-118 · 친구 프로필을 순차 조회

**개선 · P3** · [functions/index.js:59](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L59)

친구 수에 비례해 응답 지연이 누적된다. **개선:** 제한된 병렬 조회나 공개 프로필 색인을 사용한다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.
#### FW-119 · 업적 발급 API가 항상 미연동 오류를 반환

**개선 · P3** · [functions/index.js:52](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L52)

사용 가능한 API처럼 노출되면 연동자가 완료된 기능으로 오해할 수 있다. **개선:** 기능 준비 상태를 명시적으로 제공한다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.
#### FW-120 · 서버 소셜과 화면 socialFree가 별도 데이터 모델

**개선 · P3** · [functions/index.js:6](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L6)

친구·공개 ID의 경로와 상태 표현이 달라 통합·이전 비용이 커진다. **개선:** 실제 사용 모델과 향후 전환 계약을 문서화한다.

적용 범위: functions/index.js 등록 코드; 운영 배포·호출 여부는 확인하지 않음.

### 오프라인과 캐시

#### FW-121 · 핵심 파일 하나의 실패가 서비스 워커 설치 전체를 막음

**소스위험 · P2** · [sw.js:33](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L33)

프로필처럼 첫 오프라인 화면에 불필요한 파일도 필수 묶음에 있다. **개선:** 최소 필수 셸과 선택 캐시를 나눈다.
#### FW-122 · 업데이트가 열린 문서와 다른 버전 자산을 섞을 수 있음

**개선 · P3** · [sw.js:38](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L38)

즉시 활성화와 clients.claim이 진행 중인 화면을 새 캐시에 연결한다. **개선:** 안전한 갱신 안내와 버전 호환 전략을 둔다.
#### FW-123 · 이전 캐시를 즉시 삭제해 열린 구버전 문서의 fallback이 사라짐

**개선 · P3** · [sw.js:42](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L42)

새 워커 활성화 중 구문서의 미요청 자산이 없어질 수 있다. **개선:** 활성 클라이언트를 고려한 캐시 보존 정책을 둔다.
#### FW-124 · URL별 탐색·자산 캐시의 용량 상한이 없음

**소스위험 · P2** · [sw.js:59](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L59)

쿼리 변형과 방문 페이지가 계속 누적될 수 있다. **개선:** 항목 수·용량·보관 시간 제한을 적용한다.
#### FW-125 · 네트워크 5xx가 캐시 fallback으로 처리되지 않음

**개선 · P3** · [sw.js:61](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L61)

fetch는 응답을 받았으므로 저장된 정상 화면 대신 오류 응답을 보여준다. **개선:** 재시도 가능한 서버 오류에 캐시 정책을 정의한다.
#### FW-126 · 쿼리 없는 fallback이 일부 필수 자산으로만 제한

**개선 · P3** · [sw.js:64](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L64)

버전 쿼리의 자산이 캐시에 없으면 동일 경로 구버전도 사용하지 못한다. **개선:** 검증된 버전 범위에 한해 자산 fallback 정책을 정한다.
#### FW-127 · 모듈의 외부 Firebase 의존성을 오프라인 셸에 포함하지 않음

**개선 · P3** · [sw.js:15](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L15)

JS 파일이 캐시돼도 인증·프로필 모듈 전체가 오프라인 실행되는 것은 아니다. **개선:** 오프라인 지원 기능을 분리해 명확히 안내한다.
#### FW-128 · 오프라인 게임 목록과 chooser·카탈로그가 별도 관리

**개선 · P3** · [sw.js:20](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L20)

게임 추가·이동 때 다운로드 대상과 표시 목록이 엇갈릴 수 있다. **개선:** 오프라인 지원 매니페스트를 단일 관리한다.
#### FW-129 · 선택 게임 사전 저장 실패가 콘솔에만 남음

**개선 · P3** · [sw.js:35](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L35)

사용자는 저장된 줄 알고 오프라인에서 게임을 열 수 있다. **개선:** 각 게임의 저장 완료 여부를 chooser에 표시한다.
#### FW-130 · 서비스 워커 경로가 배포 접두어에 고정

**개선 · P3** · [sw.js:49](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L49)

로컬·미리보기·다른 저장소 경로에서 동작이 달라진다. **개선:** scope 기준으로 경로를 계산한다.
#### FW-131 · 없는 페이지도 같은 오프라인 chooser로 대체

**개선 · P3** · [sw.js:92](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L92)

원래 요청한 경로와 대체 페이지의 관계를 사용자가 놓칠 수 있다. **개선:** 요청 페이지 미저장 사실과 대체 선택지를 함께 보여준다.
#### FW-132 · 정적 자산 확장자 목록이 제한적

**개선 · P3** · [sw.js:52](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/sw.js#L52)

향후 mp3·ogg·json·wasm 의존 게임은 자동 캐시 대상이 아니다. **개선:** 프로젝트별 실제 의존 자산 목록을 검사한다.

### 방문·체류 분석의 정확성과 비용

#### FW-133 · 허브 내부 게임의 기본 프로젝트 ID가 모두 Formwheel로 합쳐짐

**소스위험 · P2** · [shared/project-analytics.js:10](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/project-analytics.js#L10)

첫 경로만 쓰므로 하위 HTML 게임별 체류를 구분하지 못한다. **개선:** 카탈로그 projectId를 명시적으로 전달한다.
#### FW-134 · 장시간 지연된 표본을 45초로 잘라 집계

**개선 · P3** · [shared/project-analytics.js:16](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/project-analytics.js#L16)

정상 가시 상태여도 타이머가 늦으면 실제 체류가 누락될 수 있다. **개선:** 집계 방식과 제한을 지표 설명에 명시한다.
#### FW-135 · 전송 실패 누적 시간을 5분까지만 보관

**개선 · P3** · [shared/project-analytics.js:20](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/project-analytics.js#L20)

긴 일시 장애 동안 체류 기록 일부가 버려진다. **개선:** 오프라인 버퍼 정책과 손실량을 관찰한다.
#### FW-136 · 페이지 종료 때 비동기 트랜잭션 완료를 보장하지 못함

**소스위험 · P2** · [shared/project-analytics.js:54](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/project-analytics.js#L54)

마지막 표본이 페이지 종료와 함께 유실될 수 있다. **개선:** 주기적 확정과 잔여 표본 보관을 조합한다.
#### FW-137 · 계정 유형을 최초 기록에서 고정

**개선 · P3** · [shared/project-analytics.js:38](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/project-analytics.js#L38)

게스트가 정식 계정에 연결돼도 분류가 갱신되지 않을 수 있다. **개선:** 최초 유입 유형과 현재 계정 유형을 분리한다.
#### FW-138 · 방문 여부를 마지막 활동 시각과 30분 차이로 정의

**개선 · P3** · [shared/project-analytics.js:28](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/project-analytics.js#L28)

사람·방문·세션 수의 의미가 혼동될 수 있다. **개선:** 지표 정의와 세션 경계 정책을 공개한다.
#### FW-139 · claim 후 빠르게 계정을 왕복 전환하면 같은 UID만으로 구분 부족

**소스위험 · P2** · [shared/project-analytics.js:19](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/project-analytics.js#L19)

이전 세대의 비동기 작업을 UID 비교만으로 완전히 구별하지 못한다. **개선:** generation을 flush 전체에서 검사한다.
#### FW-140 · 분석 모듈이 방문자 추적을 위해 자동 익명 인증

**개선 · P3** · [shared/project-analytics.js:50](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/project-analytics.js#L50)

단순 콘텐츠 탐색에도 계정 상태와 네트워크 의존성을 추가한다. **개선:** 추적 선택과 실패 시 독립 실행을 명확히 설계한다.
#### FW-141 · 신규 방문마다 전체 방문 기록을 스캔

**개선 · P3** · [functions/index.js:141](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L141)

사용자 수가 늘면 매번 O(N) 읽기가 반복된다. **개선:** 멱등적인 증분 집계와 드문 재조정을 사용한다.
#### FW-142 · 최고 동접 갱신이 전체 증인 데이터를 같은 트랜잭션에 포함

**개선 · P3** · [functions/index.js:122](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L122)

누적 수상자 데이터가 커질수록 재시도·전송 비용이 증가한다. **개선:** 기록 확정과 수상 이벤트 배포를 확장 가능한 구조로 설계한다.
#### FW-143 · 분 단위 재조정이 방문자·세션 전체를 반복 읽음

**개선 · P3** · [functions/index.js:166](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/functions/index.js#L166)

실시간 트리거와 함께 읽기 비용이 중복된다. **개선:** 읽기량 측정 후 재조정 빈도와 범위를 줄인다.
#### FW-144 · 계정 전환 시 진행 중 등록이 새 UID 등록을 건너뛸 수 있음

**소스위험 · P2** · [shared/direct-visitor.js:14](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/direct-visitor.js#L14)

전역 processing이 다른 계정의 auth 이벤트까지 막는다. **개선:** UID별 작업 또는 세대별 후속 재등록을 사용한다.

### 캘린더 일정 관리

#### FW-145 · 일정 저장 실패여도 편집창을 닫고 성공처럼 화면 반영

**소스위험 · P2** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

저장 결과를 확인하지 않아 새로고침 후 일정이 사라질 수 있다. **개선:** 저장 성공 때만 편집을 확정하고 실패 초안을 유지한다.
#### FW-146 · 일정 삭제 실패에도 목록에서 제거

**소스위험 · P2** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

기기 저장이 거절돼도 화면만 삭제 상태가 된다. **개선:** 삭제를 원자적으로 저장하고 실패 시 복원한다.
#### FW-147 · 가져오기 한도만 있고 합친 전체 일정 수 한도가 없음

**개선 · P3** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

여러 번 가져오면 렌더와 저장 부담이 계속 늘어난다. **개선:** 전체 일정 한도와 대용량 처리 정책을 둔다.
#### FW-148 · 동일 ID의 수정된 일정은 가져오기에서 무조건 건너뜀

**개선 · P3** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

다른 기기에서 편집한 공유 코드를 반영하기 어렵다. **개선:** 충돌 미리보기와 선택적 갱신을 제공한다.
#### FW-149 · 공유 코드에 모든 개인 일정이 한꺼번에 들어감

**개선 · P3** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

특정 일정만 전달하려는 사용자가 불필요한 메모까지 공유할 수 있다. **개선:** 선택 일정 내보내기와 포함 정보 미리보기를 제공한다.
#### FW-150 · 월말 반복이 없는 날짜의 달에서는 생략

**개선 · P3** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

31일 일정이 2월·4월에 나타나지 않는 정책이 사용자에게 드러나지 않는다. **개선:** 말일 보정 또는 건너뛰기 정책을 선택하게 한다.
#### FW-151 · 윤일 반복은 평년에서 발생하지 않음

**개선 · P3** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

2월 29일 기념일의 기대 동작을 설정할 수 없다. **개선:** 평년 반복 정책을 안내하고 선택하게 한다.
#### FW-152 · 날짜마다 전체 일정 배열을 다시 필터

**개선 · P3** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

항목이 많아지면 월 렌더에 반복 계산이 커진다. **개선:** 월 단위 발생 일정을 한 번 계산해 색인한다.
#### FW-153 · 날짜 버튼 접근성 이름에 일정 수가 빠짐

**개선 · P3** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

시각 표시의 일정 존재 여부를 보조기술로 빠르게 탐색하기 어렵다. **개선:** 일정 수와 선택·오늘 상태를 이름에 포함한다.
#### FW-154 · 반복 일정에서 이번 회차만 수정·삭제할 수 없음

**개선 · P3** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

모든 회차를 바꾸는 동작만 있어 일정 관리가 거칠다. **개선:** 회차 예외와 전체 시리즈 수정을 구분한다.
#### FW-155 · 화면 이동 상태와 보기 필터의 보존이 부분적

**개선 · P3** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

지역만 저장되고 보기·선택 월은 돌아오면 초기화된다. **개선:** 개인정보를 추가 수집하지 않고 보기 상태를 일관되게 보존한다.
#### FW-156 · 공식 이벤트 목록이 화면 소스에 고정

**개선 · P3** · [calendar.html:21](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/calendar.html#L21)

API 이벤트 목록과 별개로 갱신해야 해 일정 차이가 생기기 쉽다. **개선:** 버전 있는 공식 일정 데이터에서 렌더한다.

### FORK LAB 실험 해석

#### FW-157 · 반복 자기 실험과 외부 참가를 같은 비율로 합산

**개선 · P1** · [fork-lab.html:77](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab.html#L77)

같은 사람 반복 선택이 결과 비중을 바꿔도 분리해 볼 수 없다. **개선:** 수집 경로별 집계와 필터를 제공한다.
#### FW-158 · 표본 수 안내만으로 불확실성 크기를 비교하기 어려움

**개선 · P1** · [fork-lab.html:81](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab.html#L81)

선택률 차이의 범위나 오차가 표시되지 않는다. **개선:** 교육 목적의 신뢰구간과 해석 한계를 제공한다.
#### FW-159 · 동시에 관리할 수 있는 실험이 하나뿐

**개선 · P3** · [fork-lab.html:62](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab.html#L62)

다른 실험을 만들 때 기존 기록을 초기화해야 한다. **개선:** 실험별 ID 목록과 보관함을 제공한다.
#### FW-160 · 참가 기록 1,000개 한도 후 추가를 포괄적으로 거절

**소스위험 · P2** · [fork-lab.html:152](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab.html#L152)

중복·형식 오류와 한도 도달을 같은 건너뜀으로 집계한다. **개선:** 거절 이유별 수와 한도 상태를 표시한다.
#### FW-161 · 코드 합치기가 버전·실험 ID만 검증

**개선 · P1** · [fork-lab.html:153](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab.html#L153)

위조 결과 코드를 만들 수 있는 한계를 결과 해석에도 반영할 필요가 있다. **개선:** 검증되지 않은 수동 응답이라는 표식을 유지한다.
#### FW-162 · 텍스트 디코딩에 엄격한 UTF-8 검증이 없음

**개선 · P3** · [fork-lab.html:138](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab.html#L138)

손상된 코드가 대체 문자로 해석될 수 있다. **개선:** fatal 디코더와 구체적인 가져오기 오류를 사용한다.
#### FW-163 · 가져오기 전에 A/B별 변화를 미리 보여주지 않음

**개선 · P3** · [fork-lab.html:157](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab.html#L157)

다수 코드를 합칠 때 결과가 어떻게 바뀌는지 확인하기 어렵다. **개선:** 검증 결과와 증분 통계 미리보기를 제공한다.
#### FW-164 · JSON 결과를 내려받지만 같은 JSON을 복원하는 입력이 없음

**개선 · P3** · [fork-lab.html:122](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab.html#L122)

내보내기만으로 다른 기기에서 실험을 이어가기 어렵다. **개선:** 검증된 전체 실험 복원 기능을 제공한다.
#### FW-165 · 결과 초기화가 참가 링크도 동시에 무효화

**개선 · P1** · [fork-lab.html:66](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab.html#L66)

통계만 다시 시작하려는 사용자에게 범위가 크다. **개선:** 새 실험 생성과 동일 실험 집계 구간 초기화를 구분한다.
#### FW-166 · 참가 중복 방지가 브라우저 로컬에 한정

**개선 · P3** · [fork-lab-participate.html:60](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab-participate.html#L60)

다른 브라우저·기기에서는 같은 사람이 반복 참여할 수 있다. **개선:** 고유 사용자 통계로 해석하지 않도록 결과 단위를 명시한다.
#### FW-167 · 참가안 배정이 완료 전 새로고침마다 바뀜

**개선 · P3** · [fork-lab-participate.html:70](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab-participate.html#L70)

반복 접속으로 선호안을 고를 수 있어 무작위 배정이 약해진다. **개선:** 첫 노출 배정을 실험별로 보존한다.
#### FW-168 · 완료 뒤 응답 취소·수정 경로가 없음

**개선 · P3** · [fork-lab-participate.html:79](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/fork-lab-participate.html#L79)

실수한 참가자가 보낸 코드의 처리 방법을 알기 어렵다. **개선:** 제출 전 확인과 무효화 요청 안내를 제공한다.

### Code 실행·학습 환경

#### FW-169 · Python이 페이지 메인 스레드에서 실행

**소스위험 · P2** · [code.html:243](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L243)

무한 루프·과도한 연산이 UI와 중지 동작을 멈출 수 있다. **개선:** Worker 격리와 강제 종료를 제공한다.
#### FW-170 · Python 동시 실행에 대한 실행 중 가드가 없음

**소스위험 · P2** · [code.html:243](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L243)

중첩 요청이 stdout 콜백과 실행 상태를 공유한다. **개선:** 단일 실행 큐와 실행 ID를 사용한다.
#### FW-171 · 동일 Pyodide 전역 환경을 계속 재사용

**소스위험 · P2** · [code.html:243](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L243)

이전 코드 변수·모듈 상태가 다음 실행 결과에 영향을 줄 수 있다. **개선:** 실행별 네임스페이스와 초기화 정책을 제공한다.
#### FW-172 · 사용자 컴파일 서버만 사용하는 선택지가 없음

**개선 · P3** · [code.html:124](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L124)

공개 서버 대체 전송 안내는 있으나 사용자 지정 서버 실패 시 공개 서버 사용을 끌 수 없다. **개선:** 사용자 서버 전용 모드를 선택하게 한다.
#### FW-173 · 백엔드별 시간 제한이 누적돼 한 실행이 길어짐

**개선 · P3** · [code.html:182](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L182)

복수 서버와 간이 해석기를 거치며 전체 대기 시간이 커질 수 있다. **개선:** 전체 실행 제한과 남은 대기 시간을 표시한다.
#### FW-174 · JSCPP 간이 실행도 동기 메인 스레드 작업

**소스위험 · P2** · [code.html:167](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L167)

실행 동안 페이지 제어가 응답하지 않을 수 있다. **개선:** Worker에서 실행하고 중지 버튼을 연결한다.
#### FW-175 · HTML 미리보기에 네트워크 차단 정책을 별도로 두지 않음

**개선 · P3** · [code.html:242](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L242)

사용자가 붙인 외부 자원 요청이 실행될 수 있다. **개선:** 미리보기의 네트워크 동작과 격리 범위를 안내한다.
#### FW-176 · 매 키 입력마다 전체 코드·작업 상태 저장

**개선 · P3** · [code.html:205](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L205)

큰 파일에서 하이라이트와 동기 localStorage 작업이 입력 지연을 늘린다. **개선:** 디바운스와 변경 단위 처리를 적용한다.
#### FW-177 · 저장 실패를 확인하지 않고 다른 문제로 이동

**소스위험 · P2** · [code.html:240](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L240)

이전 코드가 저장되지 않아도 load가 편집기를 바꾼다. **개선:** 실패 시 이동을 중단하거나 초안을 보존한다.
#### FW-178 · 예제 검사가 단일 기대 출력만 비교

**개선 · P3** · [code.html:274](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L274)

하드코딩된 정답도 통과할 수 있어 학습 진도 의미가 제한된다. **개선:** 예제 통과와 문제 해결을 구분하고 복수 입력을 제공한다.
#### FW-179 · 다중 테스트 입력과 기대 출력이 저장되지 않음

**개선 · P3** · [code.html:279](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L279)

재방문하면 작성한 테스트 케이스를 잃는다. **개선:** 언어·문제별 테스트 초안의 내보내기·복원을 지원한다.
#### FW-180 · 전체 테스트 실행 도중 일반 실행 버튼과의 공용 제어 부족

**소스위험 · P2** · [code.html:282](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L282)

테스트 간 순간에 다른 실행이 시작될 수 있다. **개선:** 모든 실행 경로가 공통 실행 잠금을 사용한다.

### FW 해석기와 디버거

#### FW-181 · AND와 OR를 동일 우선순위로 계산

**실행오류 · P1** · [code.html:253](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L253)

1 || 0 && 0 같은 식의 결과가 C 스타일 설명과 달라진다. **개선:** && 우선순위와 단락 평가를 구현하거나 차이를 명시한다.
#### FW-182 · 중첩 블록의 end가 main 전체를 끝내지 않음

**실행오류 · P1** · [code.html:261](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L261)

블록 함수의 return만 발생해 바깥 문장이 계속 실행될 수 있다. **개선:** 실행 종료 신호를 모든 블록 밖으로 전파한다.
#### FW-183 · int 연산에서 나눗셈이 JavaScript 실수가 됨

**개선 · P3** · [code.html:250](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L250)

int 선언을 사용해도 5/2가 2.5로 처리된다. **개선:** 정수 의미를 구현하거나 숫자형 규칙을 안내한다.
#### FW-184 · 0으로 나누기와 무한대 결과를 차단하지 않음

**개선 · P3** · [code.html:251](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L251)

계산 결과가 Infinity나 NaN으로 다음 식에 전파된다. **개선:** 산술 오류와 비유한 값을 명시적으로 처리한다.
#### FW-185 · 닫는 중괄호 탐색과 else 결합 형태의 상호작용이 취약

**실행오류 · P1** · [code.html:258](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L258)

while 탐색은 } else 형태를 단순 괄호 개수로 처리하지 못한다. **개선:** 정규식 줄 처리 대신 토큰·블록 구문 트리를 사용한다.
#### FW-186 · 중괄호 범위와 변수 선언을 구분하지 않음

**개선 · P3** · [code.html:259](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L259)

블록 안 int도 공용 vars에 남고 선언 없이 대입도 가능하다. **개선:** 언어의 범위·선언 정책을 명시하고 검사한다.
#### FW-187 · 논리 리터럴·문자열·함수 호출을 지원하지 않는 표현식

**개선 · P3** · [code.html:248](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L248)

가이드의 C 스타일 설명만으로 지원 범위를 알기 어렵다. **개선:** 지원 문법 표와 입력 시 진단을 제공한다.
#### FW-188 · 입력이 동기 prompt라 표준 입력 칸을 사용하지 않음

**개선 · P3** · [code.html:264](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L264)

FW와 다른 언어의 입력 경험이 다르고 자동 테스트가 어렵다. **개선:** 표준 입력 큐 기반 ask를 제공한다.
#### FW-189 · 출력 길이가 실행 단계 제한과 별도로 제한되지 않음

**개선 · P3** · [code.html:265](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L265)

큰 문자열 반복 출력으로 메모리 사용이 급증할 수 있다. **개선:** 누적 출력 바이트 제한을 둔다.
#### FW-190 · 디버그 기록 한도에 도달하면 프로그램 자체를 중단

**개선 · P3** · [code.html:286](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L286)

기록 수집 제한이 정상 실행 결과와 달라진다. **개선:** 기록 중지와 프로그램 중지를 구별한다.
#### FW-191 · 코드가 바뀐 실행 기록도 브레이크포인트 번호로 계속 탐색

**개선 · P3** · [code.html:285](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L285)

현재 코드 행과 이전 기록 행의 의미가 어긋난다. **개선:** 실행 스냅샷을 명시하고 재실행을 안내한다.
#### FW-192 · 브레이크포인트 입력의 잘못된 행을 조용히 무시

**개선 · P3** · [code.html:284](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/code.html#L284)

문자·범위 밖 숫자 입력의 원인을 알 수 없다. **개선:** 행 범위 검증과 유효한 지점 표시를 제공한다.

### 프롬프트 최적화 도구

#### FW-193 · 보호 대상 검사 전에 원문의 앞뒤 공백을 제거

**소스위험 · P2** · [Prompt.html:83](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L83)

들여쓰기나 마지막 개행이 중요한 입력도 submit 단계에서 바뀐다. **개선:** 원문을 보존하고 빈 입력 판정에만 trim을 사용한다.
#### FW-194 · 단어 포함만으로 전체 줄을 조건으로 분류

**개선 · P3** · [Prompt.html:30](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L30)

조건을 설명하는 목표 문장도 제약으로 오인할 수 있다. **개선:** 추정 결과를 편집하고 확정하는 단계를 제공한다.
#### FW-195 · GitHub 단어가 다른 작업 의도보다 우선

**개선 · P3** · [Prompt.html:33](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L33)

GitHub 코드를 설명해 달라는 입력도 반영 작업으로 분류될 수 있다. **개선:** 작업 동사와 목적어를 함께 고려하고 단정하지 않는다.
#### FW-196 · 창의성·실용성 모드가 구체적인 서로 다른 평가를 하지 않음

**개선 · P3** · [Prompt.html:49](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L49)

두 모드가 같은 정규화·접미문 중심 흐름을 사용한다. **개선:** 모드별 차이를 설명하고 실제 변환 규칙을 구분한다.
#### FW-197 · 반복 횟수 선택이 품질 개선 횟수를 보장하지 않음

**개선 · P3** · [Prompt.html:55](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L55)

변경 없음 회차가 많아 숫자만으로 결과 수준을 비교하기 어렵다. **개선:** 실제 변환 수와 종료 이유를 우선 표시한다.
#### FW-198 · 따옴표나 URL 한 개가 문서 전체 변환을 막음

**개선 · P3** · [Prompt.html:57](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L57)

일부 보호 구간 때문에 나머지 안전한 문장도 개선되지 않는다. **개선:** 보호 구간을 나눠 처리하고 제외 범위를 보여준다.
#### FW-199 · 동일한 목록 줄을 문맥과 무관하게 제거

**개선 · P3** · [Prompt.html:62](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L62)

다른 절의 같은 지시가 의도된 반복이어도 사라질 수 있다. **개선:** 문맥별 제안으로 제시하고 사용자가 선택하게 한다.
#### FW-200 · 로컬 변경이 기본적으로 적용된 상태

**개선 · P3** · [Prompt.html:82](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L82)

의미가 달라질 수 있는 규칙 확장도 검토 전 결과에 포함된다. **개선:** 의미 추가 변경은 명시적인 적용 선택을 받는다.
#### FW-201 · 차이 화면이 전체 전후 문장을 병렬 나열

**개선 · P3** · [Prompt.html:82](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L82)

긴 입력의 실제 변경 위치를 찾기 어렵다. **개선:** 줄·단어별 추가 삭제 강조를 제공한다.
#### FW-202 · HYBRID에서 로컬 수정과 AI 요청 래퍼를 따로 복사하기 어려움

**개선 · P3** · [Prompt.html:82](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L82)

최종 출력만 있어 중간 결과를 재사용하기 번거롭다. **개선:** 원문·로컬 결과·AI 요청을 각각 내보내게 한다.
#### FW-203 · 입력 크기의 실용적 상한과 처리 안내가 없음

**개선 · P3** · [Prompt.html:24](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L24)

대량 텍스트가 동기 변환과 diff 렌더를 오래 점유할 수 있다. **개선:** 입력 한도와 처리 취소를 제공한다.
#### FW-204 · 초기화가 입력·결과를 확인 없이 지움

**개선 · P3** · [Prompt.html:89](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/Prompt.html#L89)

긴 프롬프트 편집 내용을 되돌릴 방법이 없다. **개선:** 내용이 있을 때 확인 또는 실행 취소를 제공한다.

### LOOP 작곡과 오디오

#### FW-205 · 음향 발생 시각이 requestAnimationFrame에 묶임

**개선 · P3** · [loop.html:47](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L47)

렌더 부하가 음악 타이밍 흔들림으로 이어질 수 있다. **개선:** AudioContext 시각 기반 사전 스케줄러를 사용한다.
#### FW-206 · 긴 프레임 지연을 120ms로 잘라 박자 시간이 느려짐

**개선 · P3** · [loop.html:47](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L47)

실제 시간과 음악의 진행 위치가 벌어질 수 있다. **개선:** 오디오 시계 기준으로 위치를 계산한다.
#### FW-207 · 느린 프레임에서 여러 주기를 지나도 네모 소리를 한 번만 냄

**개선 · P3** · [loop.html:45](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L45)

주기 통과 횟수와 실제 소리 수가 달라질 수 있다. **개선:** 누락 표본 처리와 재동기화 규칙을 정한다.
#### FW-208 · 리듬 따라잡기에 임의의 12회 상한

**개선 · P3** · [loop.html:47](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L47)

타이밍 누락·몰아 연주 정책이 사용자에게 보이지 않는다. **개선:** 초과 시 재동기화하고 오디오 과부하를 알린다.
#### FW-209 · 다수 패턴 동시 활성화 시 합성 음량 제어가 약함

**개선 · P3** · [loop.html:43](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L43)

개별 게인이 합산돼 클리핑이 날 수 있다. **개선:** 마스터 제한기와 헤드룸을 적용한다.
#### FW-210 · 모든 리듬 성부가 현재 시각에서 즉시 발음

**개선 · P3** · [loop.html:44](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L44)

음악적 위상이 프레임 시점에 종속된다. **개선:** 예정된 정확한 박자 시각으로 발음한다.
#### FW-211 · 예약 상태를 현재 눌림 상태로 표현

**개선 · P3** · [loop.html:45](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L45)

다음 마디 적용 전에도 aria-pressed가 미래 값이라 실제 소리와 다를 수 있다. **개선:** 현재 활성과 예약 상태를 별도로 전달한다.
#### FW-212 · 주 편곡 저장 슬롯이 하나뿐

**개선 · P3** · [loop.html:53](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L53)

여러 곡과 세션을 구분해 관리하기 어렵다. **개선:** 이름 있는 프로젝트 목록과 내보내기를 제공한다.
#### FW-213 · 편곡 초기화에 확인·실행 취소가 없음

**개선 · P3** · [loop.html:54](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L54)

저장 전 작업을 클릭 한 번으로 잃을 수 있다. **개선:** 미저장 상태 표시와 복구를 제공한다.
#### FW-214 · A/B 편곡이 로컬 JSON에만 묶임

**개선 · P3** · [loop.html:61](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L61)

다른 기기로 비교 구성을 전달하기 어렵다. **개선:** 테이크 내보내기·가져오기를 지원한다.
#### FW-215 · 화면 전환 후 자동 재생이 아닌 수동 재개라는 상태가 지속

**개선 · P3** · [loop.html:68](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L68)

연주 도중 탭 이동으로 멈춘 이유를 나중에 놓칠 수 있다. **개선:** 일시정지 이유와 재개 동작을 계속 표시한다.
#### FW-216 · 리듬 성부의 음색·음높이가 고정

**개선 · P3** · [loop.html:45](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/loop.html#L45)

복합 패턴을 만들 때 성부를 구별하거나 조정하기 어렵다. **개선:** 성부별 음량·음색과 음소거를 제공한다.

### Typing Lab 측정과 연습

#### FW-217 · 완료 기록에 측정 날짜와 소요 시간이 없음

**개선 · P3** · [typing.html:153](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L153)

최고 CPM과 정확도만 저장해 언제 어떤 길이의 연습에서 나온 기록인지 확인하기 어렵다. **개선:** 측정 시각·소요 시간·문자수와 함께 기록한다.
#### FW-218 · 문자 단위가 grapheme이 아닌 Unicode code point

**개선 · P3** · [typing.html:121](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L121)

결합 문자와 복합 이모지에서 사용자가 보는 글자 수와 다르다. **개선:** Intl.Segmenter와 정규화 정책을 사용한다.
#### FW-219 · 오타 후 지운 입력이 정확도 누적에 남지 않음

**개선 · P3** · [typing.html:147](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L147)

현재 문자열만으로 정확도를 계산해 교정 노력과 오타율을 구분하지 못한다. **개선:** 최종 일치율과 실제 입력 오류율을 별도 제공한다.
#### FW-220 · 붙여넣기를 타이핑과 동일하게 계산

**개선 · P3** · [typing.html:163](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L163)

빠른 붙여넣기가 최고 기록을 크게 왜곡할 수 있다. **개선:** 연습 입력과 측정 기록 정책을 구분한다.
#### FW-221 · 첫 입력 완료 뒤에 타이머를 시작

**개선 · P3** · [typing.html:162](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L162)

첫 글자를 입력하는 데 걸린 시간은 분모에서 빠진다. **개선:** 첫 키 입력 또는 명시적 시작 시각 기준을 정한다.
#### FW-222 · 아주 짧은 입력의 분당 환산값이 과도해짐

**개선 · P3** · [typing.html:147](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L147)

최소 시간·문자수 없이 최고 기록으로 저장될 수 있다. **개선:** 측정 최소량과 참고 기록 표시를 도입한다.
#### FW-223 · 최고 기록 저장 실패를 숨김

**개선 · P3** · [typing.html:153](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L153)

화면은 완료돼도 재방문 기록이 없어 사용자가 이유를 모른다. **개선:** 결과와 저장 성공 여부를 따로 알린다.
#### FW-224 · 반복 여부가 최고 기록 분류 키에 포함되지 않음

**개선 · P3** · [typing.html:124](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L124)

단일 문장과 반복 세션의 수치가 같은 조건에서 경쟁한다. **개선:** 연습 형식별 기록을 나눈다.
#### FW-225 · 다른 문장 선택이 현재 연습을 즉시 초기화

**개선 · P3** · [typing.html:165](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L165)

진행 중 수치와 입력을 복원하기 어렵다. **개선:** 진행 중 전환 확인 또는 임시 결과 보존을 제공한다.
#### FW-226 · 직접 연습 문장을 수정할 때마다 세션을 초기화

**개선 · P3** · [typing.html:169](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L169)

연습 중 원문 오타 하나를 고쳐도 기록이 사라진다. **개선:** 편집 모드와 연습 모드를 분리한다.
#### FW-227 · 남은 시간을 실제 활성 연습 시간과 구분하지 않음

**개선 · P3** · [typing.html:162](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L162)

화면을 숨겨도 세션 시간이 계속 흐른다. **개선:** 시험형 지속 타이머와 연습형 일시정지를 선택하게 한다.
#### FW-228 · 최고 기록 삭제가 모든 설정 범위에 일괄 적용

**개선 · P3** · [typing.html:173](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/typing.html#L173)

현재 연습의 기록 하나만 지울 수 없다. **개선:** 현재 조건 삭제와 전체 삭제를 나눈다.

### Maker 제작 데이터와 플레이

#### FW-229 · 가져오기 타일 검증이 프로토타입 속성도 허용

**실행오류 · P1** · [maker/index.html:8](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L8)

toString 같은 객체 상속 이름도 유효 타일로 통과할 수 있다. **개선:** Object.hasOwn과 타일 문자열 타입을 검사한다.
#### FW-230 · 가져온 작품의 version을 검사하지 않음

**개선 · P3** · [maker/index.html:8](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L8)

미래 형식을 현재 구조로 잘못 해석할 수 있다. **개선:** 명시적 버전 검사와 호환 변환을 제공한다.
#### FW-231 · 플랫폼의 이동 횟수가 프레임 수에 좌우

**소스위험 · P2** · [maker/index.html:30](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L30)

같은 이동도 프레임률에 따라 steps 이벤트 발동 시점이 달라진다. **개선:** 거리나 입력 행동 기준의 논리 단계를 사용한다.
#### FW-232 · 별이 없는 맵에서 별 전부 이벤트가 즉시 발동

**개선 · P3** · [maker/index.html:8](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L8)

시작과 동시에 승리나 문 열림이 생길 수 있다. **개선:** 0개 조건 정책을 설명하고 제작 검증에서 경고한다.
#### FW-233 · 이벤트 승리 후에도 다른 이벤트를 계속 평가

**소스위험 · P2** · [maker/index.html:8](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L8)

승리 메시지·상태가 뒤 이벤트로 덮일 수 있다. **개선:** 종료 상태 전이 이후 이벤트 처리를 중단한다.
#### FW-234 · 라이브러리는 앞 20개만 보여주지만 저장 수 제한이 없음

**개선 · P3** · [maker/index.html:39](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L39)

나중에 저장한 작품이 목록에서 보이지 않을 수 있다. **개선:** 정렬·페이지네이션과 전체 작품 수를 제공한다.
#### FW-235 · 라이브러리 삭제에 예외 처리와 되돌리기가 없음

**소스위험 · P2** · [maker/index.html:39](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L39)

저장소 오류가 처리되지 않고 삭제 결과도 불명확하다. **개선:** 확인·예외 처리·실행 취소를 제공한다.
#### FW-236 · 다른 작품 열기가 미저장 맵을 즉시 교체

**개선 · P3** · [maker/index.html:39](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L39)

작성 중 작업을 저장하지 않고 잃을 수 있다. **개선:** dirty 상태와 전환 확인을 제공한다.
#### FW-237 · 가져오기 역시 기존 미저장 맵을 바로 교체

**개선 · P3** · [maker/index.html:39](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L39)

파일 검증 성공만으로 현재 작업이 대체된다. **개선:** 가져오기 미리보기와 기존 작업 보관을 제공한다.
#### FW-238 · 제작 편집에 실행 취소·다시 실행 기록이 없음

**개선 · P3** · [maker/index.html:8](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L8)

한 칸 실수나 시작점 이동을 수작업으로 복원해야 한다. **개선:** 블록·이벤트 편집 이력을 관리한다.
#### FW-239 · 플랫폼 키 처리가 입력칸 포커스 검사보다 먼저 실행

**소스위험 · P1** · [maker/index.html:39](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L39)

테스트 중 제목이나 폼을 편집하면 이동 키가 가로채질 수 있다. **개선:** 입력 요소·IME·수정키를 먼저 제외한다.
#### FW-240 · PVP가 실제 다른 사용자 대신 단순 추적 봇

**개선 · P3** · [maker/index.html:8](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/maker/index.html#L8)

제작자가 다인용 규칙을 검증했다고 오해할 수 있다. **개선:** 로컬 봇 테스트임을 명확히 표시하고 모드를 구분한다.

### Escape 3D 관찰 게임

#### FW-241 · 3D 라이브러리 다운로드 실패 시 화면 복구 경로가 없음

**소스위험 · P2** · [escape.html:4](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L4)

모듈 import 실패는 WebGL 생성 try보다 먼저 일어나 시작 화면만 남을 수 있다. **개선:** 모듈 로딩 실패 UI와 재시도를 제공한다.
#### FW-242 · WebGL 미지원 안내 뒤 대체 경험이 없음

**개선 · P3** · [escape.html:6](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L6)

사용자는 같은 화면에서 게임을 시작할 방법이 없다. **개선:** 호환성 안내와 다른 게임 선택을 제공한다.
#### FW-243 · 메뉴·대기 화면에서도 3D 장면을 계속 렌더링

**개선 · P3** · [escape.html:189](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L189)

visible 상태에서는 게임을 시작하지 않아도 매 프레임 장면을 그린다. **개선:** 장면 변화가 없는 메뉴에서는 렌더 빈도를 낮춘다.
#### FW-244 · Void의 시점 흔들림을 끄는 옵션이 없음

**개선 · P3** · [escape.html:189](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L189)

움직임에 민감한 사용자가 부담을 줄이기 어렵다. **개선:** 카메라 흔들림·감도·회전 보간을 조절하게 한다.
#### FW-245 · 색상 위주의 이상현상을 제외할 수 없음

**개선 · P3** · [escape.html:84](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L84)

색 구분이 어려운 사용자는 관찰 난이도가 크게 달라진다. **개선:** 비색상 변화만 사용하는 접근성 모드를 제공한다.
#### FW-246 · 드래그 감도가 고정이며 반전 옵션이 없음

**개선 · P3** · [escape.html:188](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L188)

화면 크기·입력기 선호에 따라 조작이 과하거나 불편할 수 있다. **개선:** 감도·상하 반전 설정을 제공한다.
#### FW-247 · 전체 화면 고정 배치가 확대·작은 높이에 취약

**개선 · P3** · [escape.html:3](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L3)

확대 시 메뉴와 설명을 스크롤해 찾을 수 없다. **개선:** 짧은 화면에서 스크롤 가능한 메뉴 배치를 제공한다.
#### FW-248 · 게임 밖 설명까지 텍스트 선택을 막음

**개선 · P3** · [escape.html:3](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L3)

조작 안내 복사·번역 등 브라우저의 기본 기능을 쓰기 어렵다. **개선:** 조작 영역에만 선택 방지를 제한한다.
#### FW-249 · 플레이 중 메뉴 복귀·중간 재시작 동작이 없음

**개선 · P3** · [escape.html:183](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L183)

목표 달성까지 설정을 바꾸거나 안전하게 나가기 어렵다. **개선:** 일시정지 메뉴와 진행 재시작을 제공한다.
#### FW-250 · 최고 기록만 저장하고 진행 구역은 저장하지 않음

**개선 · P3** · [escape.html:181](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L181)

긴 ENDLESS 세션이 새로고침으로 끝난다. **개선:** 선택적인 세션 이어하기와 초기화 정책을 제공한다.
#### FW-251 · 이상현상 등장과 종류를 재현하는 seed가 없음

**개선 · P3** · [escape.html:180](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L180)

발견하기 어려운 오판 상황을 보고하거나 연습하기 어렵다. **개선:** 시드·라운드 식별자를 제공한다.
#### FW-252 · clearMove가 터치 포인터 추적 Map은 비우지 않음

**소스위험 · P2** · [escape.html:187](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/escape.html#L187)

포커스 손실과 포인터 취소 순서에 따라 입력 상태가 엇갈릴 여지가 있다. **개선:** 키·포인터 상태를 같은 초기화 함수에서 정리한다.

### Workshop 작품 관리와 갤러리

#### FW-253 · 익명 Firebase 사용자도 제출 가능 UI가 됨

**소스위험 · P2** · [workshop/gallery.js:11](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/gallery.js#L11)

화면 안내는 Google 로그인 필요지만 조건은 user 존재만 확인한다. **개선:** 정식 계정 여부와 서버 제출 권한을 맞춘다.
#### FW-254 · 제출 시각을 클라이언트에서 정함

**개선 · P3** · [workshop/gallery.js:14](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/gallery.js#L14)

기기 시계가 잘못되면 검토 순서와 정렬이 어긋날 수 있다. **개선:** 서버 타임스탬프를 사용한다.
#### FW-255 · 최신 100개 밖의 공개 작품을 탐색할 수 없음

**개선 · P3** · [workshop/gallery.js:9](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/gallery.js#L9)

검색도 이미 받은 100개 안에서만 동작한다. **개선:** 전체 검색 범위 안내와 페이지네이션을 제공한다.
#### FW-256 · 작품 링크의 목적지 호스트가 카드에서 보이지 않음

**개선 · P3** · [workshop/gallery.js:8](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/gallery.js#L8)

사용자가 외부 사이트 이동 여부를 판단하기 어렵다. **개선:** 도메인과 외부 링크 표식을 보여준다.
#### FW-257 · 제출 후 자신의 검토 상태를 조회하는 흐름이 없음

**개선 · P3** · [workshop/gallery.js:14](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/gallery.js#L14)

승인 대기인지 오류인지 재제출해야 하는지 알기 어렵다. **개선:** 내 제출 목록과 검토 상태를 제공한다.
#### FW-258 · 갤러리 작품에 신고·문의 경로가 없음

**개선 · P3** · [workshop/gallery.js:8](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/gallery.js#L8)

잘못된 링크나 부적절한 게시물을 발견해도 해당 작품과 연결해 제보하기 어렵다. **개선:** 작품 ID가 포함된 신고·문의 동작을 제공한다.
#### FW-259 · 팝업 차단 시 redirect 대체 로그인 실패를 별도로 처리하지 않음

**소스위험 · P2** · [workshop/gallery.js:2](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/gallery.js#L2)

리다이렉트 실패 Promise가 같은 catch 안에서 처리되지 않는다. **개선:** 대체 로그인도 try/catch로 감싸 안내한다.
#### FW-260 · 로그아웃 실패 처리가 없음

**개선 · P3** · [workshop/gallery.js:13](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/gallery.js#L13)

버튼을 눌러도 상태가 남는 원인을 알기 어렵다. **개선:** 오류 메시지와 재시도를 제공한다.
#### FW-261 · 같은 작품 주소의 중복 바로가기를 허용

**개선 · P3** · [workshop/index.html:26](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/index.html#L26)

중복 항목이 50개 제한을 빠르게 소모할 수 있다. **개선:** 정규 URL 중복을 안내하고 기존 항목 편집을 제안한다.
#### FW-262 · 바로가기 삭제에 실행 취소가 없음

**개선 · P3** · [workshop/index.html:26](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/index.html#L26)

클릭 실수로 작품 주소를 복구하기 어렵다. **개선:** 짧은 복원 기회나 휴지통을 제공한다.
#### FW-263 · 백업 가져오기가 전체 교체만 지원

**개선 · P3** · [workshop/index.html:26](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/index.html#L26)

다른 기기의 새 항목과 현재 목록을 합치기 어렵다. **개선:** 충돌 미리보기와 병합 가져오기를 지원한다.
#### FW-264 · 개인 바로가기는 HTTP도 허용하지만 갤러리는 HTTPS만 허용

**개선 · P3** · [workshop/index.html:26](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/workshop/index.html#L26)

개인 목록에서 만든 항목을 공개 제출할 때 기준이 달라진다. **개선:** 주소 기준과 보안 상태를 일관되게 안내한다.

### API 계약과 품질 자동화

#### FW-265 · 전체라고 표시한 프로젝트 API에서 32개 누락

**실행오류 · P2** · [api/v1/projects.json:4](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/api/v1/projects.json#L4)

기준 소스 81개와 정적 스냅샷 49개가 다르다. **개선:** 동일 카탈로그에서 생성하고 이름·URL 집합의 동등성을 검사한다.
#### FW-266 · API 항목에 안정적인 프로젝트 ID가 없음

**개선 · P3** · [api/v1/openapi.json:42](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/api/v1/openapi.json#L42)

이름 변경을 항목 추가·삭제와 구별하기 어렵다. **개선:** 불변 ID와 표시 이름을 분리한다.
#### FW-267 · API 카테고리 스키마가 자유 문자열

**개선 · P3** · [api/v1/openapi.json:45](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/api/v1/openapi.json#L45)

소비자가 알 수 없는 분류를 받아도 계약 검증이 통과한다. **개선:** 분류 enum과 버전 정책을 제공한다.
#### FW-268 · API에 검색·필터용 인원·연결 메타데이터가 빠짐

**개선 · P3** · [api/v1/openapi.json:37](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/api/v1/openapi.json#L37)

클라이언트가 Hub와 같은 탐색 기능을 구현하기 어렵다. **개선:** 공개 가능한 필터 필드와 설명을 추가한다.
#### FW-269 · 스냅샷 생성 시각이 계약에 없음

**개선 · P3** · [api/v1/openapi.json:5](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/api/v1/openapi.json#L5)

소비자가 데이터가 얼마나 오래됐는지 판단하기 어렵다. **개선:** generatedAt과 sourceCommit을 제공한다.
#### FW-270 · 이벤트 종료일을 date 형식으로 검증하지 않음

**개선 · P3** · [api/v1/openapi.json:98](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/api/v1/openapi.json#L98)

잘못된 날짜나 빈 문자열 정책을 계약이 설명하지 못한다. **개선:** date 또는 null 스키마를 명시한다.
#### FW-271 · 이벤트 반복 규칙이 임의 문자열

**개선 · P3** · [api/v1/openapi.json:107](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/api/v1/openapi.json#L107)

지원하는 반복값을 클라이언트가 추측해야 한다. **개선:** enum과 날짜·타임존 의미를 문서화한다.
#### FW-272 · 방문 집계 updatedAt의 단위가 스키마에 없음

**개선 · P3** · [api/v1/openapi.json:162](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/api/v1/openapi.json#L162)

초와 밀리초를 혼동하면 갱신 상태를 잘못 표시할 수 있다. **개선:** epoch millisecond 단위와 예시를 제공한다.
#### FW-273 · 접근성 검사에 즉시 이동 문서가 일반 페이지로 남음

**실행오류 · P1** · [scripts/check-hub-accessibility.cjs:18](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/scripts/check-hub-accessibility.cjs#L18)

skip link 검사가 이 페이지에서 중단된다. **개선:** 이동 페이지와 도착 콘텐츠의 검증 조건을 구분한다.
#### FW-274 · 설정 테스트가 DOM 자식 순서를 고정 가정

**실행오류 · P1** · [tests/settings-recovery.test.cjs:63](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/tests/settings-recovery.test.cjs#L63)

현재 index 구조에서 undefined.children으로 실패한다. **개선:** 명시적 컨트롤 식별자와 사용자 행동으로 검증한다.
#### FW-275 · 단축키 테스트가 뒤에 추가된 전역 코드까지 실행

**실행오류 · P1** · [tests/shortcuts-favorites.test.cjs:20](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/tests/shortcuts-favorites.test.cjs#L20)

VM의 location/document 누락으로 기능 assertion 전에 실패한다. **개선:** 대상 모듈 범위를 명시하고 브라우저 환경을 준비한다.
#### FW-276 · 브라우저 스모크 fixture 추출이 최신 HTML에서 실패

**실행오류 · P1** · [tests/browser-smoke.cjs:12](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/tests/browser-smoke.cjs#L12)

브라우저를 띄우기도 전에 assertion으로 중단된다. **개선:** 실제 문서 기반 검증과 안정적인 초기화 경계를 사용한다.

### 공통 UI·번역·단축키

#### FW-277 · 일반 방향키를 카드 끝으로 이동하는 전역 단축키로 사용

**개선 · P3** · [shared/formwheel-ui.js:937](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/formwheel-ui.js#L937)

기본 페이지 스크롤을 기대한 사용자의 탐색 방식과 다르다. **개선:** 대체 키 또는 사용자 선택 옵션을 제공한다.
#### FW-278 · 단일 문자 단축키 전체를 끄는 설정이 없음

**개선 · P3** · [shared/formwheel-ui.js:941](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/formwheel-ui.js#L941)

음성 입력·보조기술 사용자가 의도치 않은 기능을 실행할 수 있다. **개선:** 문자 단축키 비활성화·재매핑 설정을 제공한다.
#### FW-279 · 여러 팝업이 각각 전역 키 이벤트를 처리

**개선 · P3** · [shared/formwheel-ui.js:885](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/formwheel-ui.js#L885)

모달이 겹치면 Escape와 포커스 복귀 정책이 충돌할 수 있다. **개선:** 공통 오버레이 관리자를 사용한다.
#### FW-280 · 빠른 실행 결과를 24개로 조용히 자름

**개선 · P3** · [assets/hub-command-palette.js:87](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/hub-command-palette.js#L87)

검색 결과가 더 있어도 추가 탐색 방법을 알 수 없다. **개선:** 총 결과 수와 더 보기·검색 좁히기를 제공한다.
#### FW-281 · 빠른 실행에 오타·약어 대응이 없음

**개선 · P3** · [assets/hub-command-palette.js:87](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/hub-command-palette.js#L87)

입력 실수 한 글자만으로 결과가 없어질 수 있다. **개선:** 제목 우선 근접 검색과 별칭을 제공한다.
#### FW-282 · 튜토리얼 카테고리 설명이 현행 창작 분류와 다름

**개선 · P3** · [assets/hub-tour.js:11](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/hub-tour.js#L11)

사용자가 화면에서 안내된 앱 분류를 찾기 어렵다. **개선:** 카탈로그 분류 정의에서 튜토리얼 문구를 만든다.
#### FW-283 · 없는 대상 단계도 일반 설명으로 계속 진행

**개선 · P3** · [assets/hub-tour.js:38](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/hub-tour.js#L38)

간편 화면에서 실제 버튼을 찾지 못한 채 안내가 끝날 수 있다. **개선:** 현재 화면의 대응 요소를 찾거나 단계를 건너뛴다.
#### FW-284 · 터치 단축키 패널이 열릴 때 포커스를 이동하지 않음

**개선 · P3** · [assets/formwheel-virtual-keyboard.js:23](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/formwheel-virtual-keyboard.js#L23)

키보드·스위치 입력 사용자가 열린 패널을 찾기 어렵다. **개선:** 초기 포커스와 닫은 뒤 복귀를 관리한다.
#### FW-285 · 언어 저장 실패 뒤 현재 적용과 조회값이 달라질 수 있음

**소스위험 · P2** · [shared/formwheel-i18n.js:141](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/formwheel-i18n.js#L141)

화면은 바뀌어도 getLanguage는 저장된 옛 설정을 읽는다. **개선:** 메모리 선호값을 유지하고 저장 실패를 알린다.
#### FW-286 · 플레이스홀더 번역이 영어만 별도 처리

**개선 · P3** · [shared/formwheel-i18n.js:124](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/formwheel-i18n.js#L124)

다른 지원 언어 선택에서 입력 안내는 한국어로 남을 수 있다. **개선:** 언어별 플레이스홀더 사전을 사용한다.
#### FW-287 · 부분 번역에도 문서 전체 언어를 바꿈

**개선 · P3** · [shared/formwheel-i18n.js:136](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/shared/formwheel-i18n.js#L136)

남아 있는 한국어 문구가 다른 언어 발음으로 읽힐 수 있다. **개선:** 미번역 구간 언어 태그와 번역 범위를 관리한다.
#### FW-288 · 번역 회귀 테스트의 navigator 환경이 빠짐

**실행오류 · P1** · [tests/localization-theme-regression.cjs:6](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/tests/localization-theme-regression.cjs#L6)

자동 언어 감지에서 ReferenceError가 나 테마 검증까지 중단된다. **개선:** 지원 브라우저 환경 fixture를 준비한다.

### BETA LAB 실험 체험

#### FW-289 · 실험 선택을 바꿀 때마다 iframe 전체를 다시 로드

**개선 · P3** · [assets/beta-lab.js:42](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L42)

스위치 값이 바뀌면 src의 hash를 갱신해 체험 중 상태가 재설정될 수 있다. **개선:** 메시지로 설정을 갱신하고 필요한 모듈만 바꾼다.
#### FW-290 · 5초 응답 제한이 느린 연결과 영구 실패를 구분하지 않음

**개선 · P3** · [assets/beta-lab.js:46](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L46)

늦게 준비되는 정상 미리보기도 오류처럼 보일 수 있다. **개선:** 재시도 횟수·준비 상태·로드 오류를 구분한다.
#### FW-291 · 미리보기 load마다 변경 revision과 타이머를 다시 생성

**개선 · P3** · [assets/beta-lab.js:57](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L57)

준비 핸드셰이크와 로드 상태의 상호작용을 추적하기 어렵다. **개선:** 로드와 설정 적용의 상태 기계를 분리한다.
#### FW-292 · 실험 변경 이력이 현재 메모리에만 있음

**개선 · P3** · [assets/beta-lab.js:26](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L26)

새로고침 후 변경을 되돌릴 수 없다. **개선:** 기간 제한의 로컬 이력 보관 여부를 선택하게 한다.
#### FW-293 · 이력에 변경 시각·동작 이유가 없음

**개선 · P3** · [assets/beta-lab.js:69](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L69)

여러 번 변경 뒤 원하는 상태를 찾기 어렵다. **개선:** 타임스탬프와 변경된 실험명을 기록한다.
#### FW-294 · 실험별 준비 상태·지원 환경 메타데이터가 없음

**개선 · P3** · [assets/beta-lab.js:29](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L29)

활성화 버튼만으로 사용 가능한 기능의 범위를 판단하기 어렵다. **개선:** 적용 범위·지원 조건·예상 동작을 표시한다.
#### FW-295 · 필터 상태에서 토글한 카드가 즉시 목록에서 사라짐

**개선 · P3** · [assets/beta-lab.js:61](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L61)

현재 포커스가 사라져 이어서 탐색하기 어렵다. **개선:** 안정적인 다음 포커스와 변경 요약을 제공한다.
#### FW-296 · 설정 가져오기가 기존 활성값 전체 교체

**개선 · P3** · [assets/beta-lab.js:59](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L59)

가져온 항목만 추가하고 싶은 사용자가 나머지 설정을 잃는다. **개선:** 병합·교체를 선택하게 한다.
#### FW-297 · 내보낸 설정에 기능 카탈로그 버전이 없음

**개선 · P3** · [assets/beta-lab.js:73](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L73)

향후 기능 삭제·이름 변경 때 복원 실패 이유를 알기 어렵다. **개선:** featureSchemaVersion과 호환 안내를 제공한다.
#### FW-298 · 복제 탭이 같은 previewChannel을 물려받을 수 있음

**개선 · P3** · [assets/beta-lab.js:20](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L20)

다른 탭의 실험 선택이 같은 방송 채널에 섞일 수 있다. **개선:** 탭 인스턴스별 채널과 명시적 연결을 사용한다.
#### FW-299 · 인증 다운로드 실패 후 인증 재시도 버튼이 없음

**개선 · P3** · [assets/beta-lab.js:64](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L64)

미리보기 다시 연결은 인증 init 자체를 재실행하지 않는다. **개선:** 인증 재연결과 미리보기 재연결을 나눈다.
#### FW-300 · 익명 사용자도 로그인 계정별 저장으로 표시

**개선 · P3** · [assets/beta-lab.js:64](https://github.com/SemicolonXSS/Formwheel/blob/5353c06e72019376f345ca3791cde8b4b6db9058/assets/beta-lab.js#L64)

정식 계정과 임시 게스트의 보존 범위를 혼동할 수 있다. **개선:** isAnonymous에 맞는 저장 범위 안내를 제공한다.

## 후속 작업 원칙

실행 오류부터 별도 수정 묶음으로 처리하고, 소스 위험은 실패·동시성 시나리오를 재현한 뒤 수정한다. 개선 제안은 사용자 흐름과 운영 비용을 기준으로 우선순위를 정한다. 운영 보안이나 사용자 기록을 건드리는 변경은 기존 경로·권한·데이터 보존을 검증하는 작업과 함께 진행한다.
