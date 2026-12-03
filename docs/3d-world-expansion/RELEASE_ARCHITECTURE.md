# 정식 공개 정리(Issue #11) — 구조

기준: Phase 10 `d7a131f` → 브랜치 `experiment/3d-release-polish`. 모든 변경은 **기존 엔진 판정을 바꾸지 않는 추가**이며, 저장 형식·지문·규칙 블록(`phase10-ops-v1`)은 그대로입니다. 엔진 스냅숏에는 필드만 더했습니다.

## 원칙

1. **엔진이 유일한 기준.** 화면은 시간·진행률·자원·점수를 만들지 않습니다. 자동 시간은 [+10분]과 같은 `advance_time 10`을 보내는 반복일 뿐입니다.
2. **조회 ≠ 변경.** 배정안 미리보기, 경로 모달, 복구 모식도, 랙 미리보기, 실패 회고는 행동을 보내지 않습니다.
3. **숨은 원인 비공개.** 사건 원인·Linux 관측 적격성은 플레이어가 진단하기 전 스냅숏에 없습니다. 복구 모식도도 원인 판단(`rec.cause`) 이후에만 그립니다. 스토리 네트워크 장애는 플레이어가 연 진단(`networkDiagnosis.kind`)이 있을 때만 경로 단절/대역폭으로 나눕니다.

## 기능별 구조

| 영역 | 파일 | 동작 |
| --- | --- | --- |
| P0 거절 후 배정 | `src/game-view.js` `planKey/plansFresh`, `world-main.js refreshPlans` | 배정안 캐시 키에 시각·단계·제안 상태·모드 합의·자원·서버 상태를 넣어, 고객 답변 뒤 반드시 다시 조회합니다. 엔진(`select_plan`)은 원래대로 거절된 대안·옛 조각을 거부합니다. |
| P0 실패 회고 | `engine/review.py`, `src/review-card.js`, `screens.js` | `outcome_of`(만료/거절/실패/지연) → `review()`가 지나간 조건·자원을 붙잡은 다른 작업(`_blockers`: 그 시각의 원장으로 배정 가능 여부 재계산)·다음에 볼 것을 기록에서 만듭니다. 수준은 코칭(`full`/`short`/`none`)을 따르며 `none`은 교대·장 결과 뒤에만 보입니다. |
| P1 모드 선택 | `world-main.js` menu-v2, `game.css` | 기본 3장 + 성장 과정 3장 + 경력 지도 + 하단 설명. 메뉴 그리드 행을 화면 높이에 묶어(`#menu{grid-template-rows:minmax(0,100%)}`) 저장 목록이 길어도 페이지가 스크롤되지 않습니다(카드 내부만 스크롤). 기존 `data-*` 훅을 모두 유지합니다. |
| P1 내 모니터 | `world-main.js` `desk-view`, `paneInbox`, `deadlineBar` | 데스크 화면 확대, 요청 목록/상세 2열, 접수→최종 접수→완료 기한 타임라인. |
| P1 경로 모달 | `src/network-data.js routeSegments`, `src/route-modal.js` | Natural Earth 육지 윤곽을 울산 중심 등장방형으로 그리고, 해당 요청 경로만 점등. 구간 상태는 엔진 `world.paths`. `<dialog>` 모달, Esc·바깥 클릭으로 닫고 원래 포커스 복귀. 열려 있는 동안 자동 시간 대기. |
| P1 배정 분할 | `src/rack-preview.js`, `game-view.js slotView/ownerColor`, `scene.js updateEngineSlots` | 왼쪽 조건·모드·배정안, 오른쪽 랙 A~D GPU 슬롯(예정 점멸·내 작업·다른 고객·장애)과 전력 전/후. 3D 서버동은 같은 `slotView`로 슬롯 판을 그리고 여러 랙 배정안을 동시에 윤곽 표시합니다. |
| P2 자동 시간 | `src/auto-time.js`, `game-view.js autoPauseReason/autoStartsIn` | 작업 시작·복구·이전·대응 성공 뒤 시작(초급 모드만; 사건·Linux·선임은 수동). 10분/3초(2×는 1.5초). 메뉴·대화·결과·경로 지도·입력 중·요청 대기 중에는 대기, 새 요청·장애·사건·종료에 정지. 저장하지 않으므로 새로고침·다른 저장에서는 꺼짐. `srs3d.autotime.v1='off'`로 끌 수 있습니다(QA 기본). |
| P3 복구 모식도 | `src/recovery-view.js`, 엔진 `recoveryKey/recoveryTotal`, 어댑터 `network.recoveredBy/rerouted` | 서버 복구·작업 이전·경로 우회·압축·대역폭·DNS·냉각·UPS·스토리지·서비스·GPU 메모리를 서로 다른 SVG로. 진행률은 `1 - 남은 분/전체 분`이며 '사후 확인 전'에는 막대를 보이지 않습니다(100% 표시 금지). |
| P4 시설 밀도 | `src/interiors.js` | 냉각: 예비 펌프 P-3(엔진이 ON일 때만 회전)·밸브·압력계·온도 센서·칠러·팽창 탱크·배관 지지대·케이블 트레이. 네트워크: 패치 패널·ODF·래더 트레이·스파인/보더 스위치(활동 LED는 고장 색을 쓰지 않음). 공유 지오메트리 + `InstancedMesh`. |
| P6 실행 | `run_game.py`, `.vscode/launch.json`·`tasks.json`·`extensions.json` | Python ≥3.10·Node 20.19+/22.12+·npm 확인 → 필요 시 `npm ci` → 빈 포트 선택 → 엔진·Vite → `/api/health`·Vite 응답 대기 → 브라우저. Windows Job Object(KILL_ON_JOB_CLOSE)로 자기 자식만 정리, `npm.cmd` 직접 실행. |

## 엔진·어댑터 추가 필드 (읽기 전용)

- 요청: `review`(종료·거절 요청의 회고), `network.recoveredBy`, `network.rerouted`.
- 사건 기록: `recoveryKey`(플레이어가 고른 복구 조치 키), `recoveryTotal`(그 조치의 계획 분).
- 저장 목록: `updated`(파일 수정 시각).
- 여정 기록: 자동 시간 행동에 `auto: true`.

## 테스트

- Python: `engine/tests/test_release_polish.py`(거절 회복·옛 조각 거부·실패 회고 내용과 수준).
- JS: `tests/game-view.test.mjs`(planKey·slotView·autoPauseReason), `tests/recovery-view.test.mjs`, `tests/route-segments.test.mjs`.
- 브라우저: `scripts/release-qa.mjs`(8803/5203, 7개 검사). 캡처 도구: `scripts/release-shots.mjs`(개발용), `scripts/readme-shots.mjs` + `scripts/make_gifs.py`(README 이미지).
