# 정식 공개 정리 QA — Issue #11

작성: 2026-12-04. 기준 Phase 10 `d7a131f`, 브랜치 `experiment/3d-release-polish`.
- 구조: [RELEASE_ARCHITECTURE.md](RELEASE_ARCHITECTURE.md) · 리뷰: [REVIEW_RELEASE.md](REVIEW_RELEASE.md) · 경과: [WORK_LOG_RELEASE.md](WORK_LOG_RELEASE.md)

**아래 1절만 현재 코드의 PASS 판정입니다.** 중간 실행과 실패는 4절에 따로 적었습니다.

## 1. 최종 결과

마지막 게임 코드 커밋은 `fea9022`(전체 회귀가 잡은 Linux 터미널 높이 수정, CSS만)이고, 그 전 엔진·스크립트 수정은 `2117d21`(독립 리뷰 13건)입니다. 그 뒤 커밋은 README 이미지·문서·QA 스크립트만 바꿨습니다.

최종 직렬 회귀 `phase10-regression.mjs --tag=release-final`: 2026-12-03 19:08Z ~ 21:19Z(약 2시간 12분), **14/14 PASS**. 모든 브라우저 검사는 headless(`SRS_QA_HEADLESS=1`, 설치된 Chrome, Playwright 임시 프로필)이며, 자동 시간은 Phase 4~10 QA 모두 꺼진 상태로 시작합니다.

| 회귀 항목 | 결과 | 증거 (`qa/phase10/`) |
| --- | --- | --- |
| Phase 10 실제 UI | **6/6 PASS**, page/console 오류 0 | `release-final-phase10/` |
| Phase 9 주 흐름(경력 지도 → 자유 → seed → 제1~5장 → 글로벌 3 → 사건 3 → Linux 5 → 선임 2) | **9/9 PASS**, 오류 0 | `release-final-phase9/` |
| Phase 9 seed 보완 · UX 보완 | **4/4 · 9/9 PASS** | `release-final-phase9-seed/`, `release-final-phase9-ux/` |
| Phase 8 / 7 / 6 / 5 / 4 | **13/13 · 12/12 · 16/16 · 9/9 · 13/13 PASS** | `release-final-phaseN/` |
| lab.html | **15/15 PASS** | `release-final-lab/browser-qa.json` |
| Python 비GUI · 어댑터 · JS · build | **1005 OK · 67 OK · 64/64 · 성공** | `release-final-*.log` |
| 전체 | **14/14 PASS** | [release-final-results.json](qa/phase10/release-final-results.json) |


| 항목 | 결과 | 증거 |
| --- | --- | --- |
| 릴리스 실제 UI (7개 검사) | **7/7 PASS**, page/console 오류 0 | [qa/release/final-3/release-qa.json](qa/release/final-3/release-qa.json), 스크린샷 12장 |
| Python 비GUI 전체 (`python -m tests.run_headless`) | **1005/1005 OK** | `qa/phase10/release-final-python-headless.log` |
| 3D 어댑터 (`engine/tests`) | **67/67 OK** (Phase 10의 62 + 릴리스 5) | `qa/phase10/release-final-python-adapter.log` |
| JS 단위 (`node --test tests/*.test.mjs`) | **64/64 PASS** (Phase 10의 53 + 릴리스 11) | `qa/phase10/release-final-javascript.log` |
| 빌드 (`npm.cmd run build`) | 성공(청크 크기 경고만) | `qa/phase10/release-final-build.log` |
| 사용자 저장·과거 QA 보호 | **1,794개 변경 0**, 루트 DB 55개 포함 | [qa/release/protection-result.json](qa/release/protection-result.json) |
| Tk GUI 311개 | **미실행**(AGENTS 지침). PASS 수에 포함하지 않음 | — |

## 2. 릴리스 실제 UI 검사 (`scripts/release-qa.mjs`, 포트 8803/5203)

게임 상태 변화는 모두 실제 클릭·선택·키 입력으로 만들었습니다. `window.worldQA`와 엔진 스냅숏은 확인에만 썼고, 저장은 OS 임시 폴더만 사용했습니다. headless Chrome(설치본, Playwright 임시 프로필), 자동 시간은 검사 4를 빼고 `srs3d.autotime.v1='off'`.

| # | 검사 | 확인한 것 |
| --- | --- | --- |
| 1 | 대안 거절 뒤 원래 조건 배정 | 제2장 연습 Sakura Robotics: 대안 제안 → 고객 거절 → 화면이 배정안을 다시 조회해 원래 고성능 배정안이 선택·시작됨. 시작 뒤 3D 랙 슬롯 판이 엔진 원장과 일치(A-01 슬롯 0~2, B-01 슬롯 0 점등, 랙별 점등 수 = 원장 점유 수) |
| 2 | 실패 회고 | 만료 요청의 결과 탭에 엔진 회고(초급 수준: 지나간 조건·영향·다음에 볼 것) |
| 3 | 배정안 분할 화면 | 배정안끼리 서로 다르고, 랙 미리보기의 예정 슬롯·선택 결과가 엔진 배정안과 같음 |
| 4 | 자동 시간 | 작업 시작 뒤 시작, 메뉴·경로 지도 동안 대기, 새 요청에 정지, 새로고침 뒤 꺼짐, 시작 버튼 두 번 눌러도 한 번만 예약 |
| 5 | 경로 지도 모달 | 해당 요청 구간만 점등, Esc로 닫힘, 열고 닫는 동안 행동·시각 변화 없음 |
| 6 | 복구 모식도 | 냉각 사건 연습에서 진행률이 엔진의 남은 분을 따름, 사후 확인 전 100% 표시 없음 |
| 7 | 화면 배치 | 저장 목록이 있는 상태에서 1920×1080·1366×768·1280×720@1.5 모두 메뉴·내 모니터 페이지 스크롤 없음 |

## 3. 실행기(`run_game.py`)·VS Code F5

| 시나리오 | 결과 |
| --- | --- |
| 새 복제본 첫 실행(`node_modules` 없음) | `npm ci` 설치 → 엔진·Vite 준비 → `/api/health`·페이지 응답 확인 |
| 두 번째 실행 | 설치 생략, 0.7초에 준비 |
| 8765·5173 사용 중 | 두 번째 실행기가 8775/5183으로 시작, 첫 실행은 그대로 유지(다른 서버를 재사용·종료하지 않음) |
| 실행기 강제 종료 | Job Object로 자기 자식(엔진·Vite·손자)만 정리, 8765·5173·8775·5183 모두 닫힘(리뷰 수정 뒤 재확인) |
| Node 버전 검사 | 20.19+/22.12+만 허용(Vite 7 요구), 버전 문자열 9종 단위 확인 |

**VS Code F5 구성 확인(2026-12-04):** VS Code 화면에서 F5 키를 누르는 것은 자동화할 수 없어, 첫 실행 구성(`서버실 생존기 3D 실행`)이 하는 일을 같은 방식으로 재현했습니다. `python -m debugpy --listen 127.0.0.1:5679 --configure-subProcess False run_game.py --no-browser`(구성의 `subProcess:false`와 같음)로 실행 → "준비 완료" 출력, `/api/health` `ok:true`, Vite 200. 디버그 중지와 같은 실행기 프로세스 강제 종료 뒤 8765·5173 포트와 엔진·Vite 프로세스가 모두 사라졌습니다. 기본값(`subProcess` 켜짐)으로도 같은 결과였습니다. 확인 뒤 보호 해시 1,794개 변경 0.


## 4. 중간 실행과 실패 (현재 판정 아님)

- `qa/release/dev-qa-1`: 6/7. 검사 7에서 1366×768 메뉴가 저장 목록 때문에 62px 넘침 → 메뉴 그리드 행을 화면 높이에 묶어 수정(`3614f3e`). `dev-qa-2`는 검사 7만 재실행해 1/1.
- `qa/release/final`: 리뷰 수정 뒤 7/7. 다만 검사 1이 3D 슬롯 상태를 기록만 하고 단정하지 않아(`visual:null`) 검사를 강화하고 `final-2`에서 다시 통과시켰습니다.
- 첫 전체 직렬 회귀 시도: Phase 4~10 QA에 자동 시간 끄기를 넣으면서 Phase 8·9·10 스크립트 5개에 `addInitScript(()=>a(), b())` 형태의 실수가 있어, 두 번째 `setItem`이 Node 쪽에서 실행되어 페이지를 열기 전에 실패했습니다(게임 코드 문제 아님). 실행을 멈추고 수정(`ea1fbb1`)한 뒤 처음부터 다시 실행했습니다. 실패한 실행의 산출물은 증거 폴더에 남기지 않았습니다.
- 두 번째 전체 직렬 회귀 시도: Phase 10·9·9-seed·9-UX는 통과했지만 **Phase 8 "터미널 확대" 검사가 실제 결함을 잡았습니다.** 릴리스의 '내 모니터' 확대 스타일(큰 탭·넓은 여백)이 Linux 창과 확대 터미널에도 적용되고, 운영 모드(글로벌·사건·Linux)의 짧은 화면용 압축 규칙을 덮어써 확대 터미널이 Phase 10보다 작아졌습니다(1366×768 확대 225→196px, 911×512@1.5 기본 121→89.5px). 규칙에 따라 실행을 멈추고 수정(`fea9022`: Linux 창은 데스크 여백 제외, 확대 시·짧은 화면의 운영 모드는 Phase 10의 압축 탭·여백 유지)한 뒤 Phase 8 연습 검사 10/10을 확인하고 회귀를 처음부터 다시 돌렸습니다. Phase 8 검사의 기준값은 바꾸지 않았습니다.

  | 화면 | 기본 크기 (Phase 10 → 최종) | 확대 (Phase 10 → 최종) |
  | --- | --- | --- |
  | 1366×768 | 79 → 170px | 225 → 234px |
  | 1920×1080 | 289 → 398px | 465 → 465px |
  | 1280×720@1.5 | 44 → 122px | 177 → 186px |
  | 911×512@1.5 | 121 → 125px | 142 → 142px |

- 이 수정으로 Linux 화면 모양이 바뀌어 README 이미지를 최종 코드로 다시 캡처했습니다(`3837336`, Linux 캡처에서 알림 문구가 해석 선택지를 가리지 않도록 캡처 스크립트만 대기 추가). 릴리스 QA도 최종 코드로 다시 실행했습니다(`qa/release/final-3`, 7/7).

## 5. README 이미지

모두 `scripts/readme-shots.mjs`(8805/5205, 1600×900)로 현재 코드의 실제 화면을 캡처했고, GIF는 같은 실행의 실제 프레임을 `scripts/make_gifs.py`(Pillow)로 묶었습니다. 외부·AI 생성 이미지는 없습니다.

- 정지 화면: `docs/images/readme/01-mode-select.jpg`, `02-monitor.jpg`, `03-route-map.jpg`, `04-gpu-plan.jpg`, `05-server-hall.jpg`, `06-recovery.jpg`, `07-cooling-plant.jpg`, `08-linux.jpg`
- GIF: `docs/images/readme/route.gif`, `allocation.gif`, `recovery.gif`

## 6. 한계

- **P5 새 장애 원인은 추가하지 않았습니다.** 기존 사건 10종과 스토리 장애가 교육 흐름(관측→판단→조치→검증)을 이미 다루고, 회귀 위험 대비 이득이 작다고 판단했습니다.
- **Tk GUI 테스트 311개는 실행하지 않았습니다**(AGENTS 지침). 2D 코드는 바꾸지 않았고 비GUI 1005개로만 확인했습니다.
- **VS Code에서 F5 버튼을 직접 누르는 검사는 자동화하지 못했습니다.** 3절의 debugpy 실행은 같은 구성을 재현한 것이며, 실제 VS Code에서의 첫 F5는 사용자가 확인해 주셔야 합니다.
- 서버동(Hall) 자체의 장식은 늘리지 않았습니다(냉각·네트워크실 밀도만 추가).
- 동영상은 만들지 않았습니다. 직접 녹화한다면 좋은 장면: ① 모드 선택 → 튜토리얼 첫 배정과 3D 슬롯 점등, ② 대안 거절 뒤 원래 조건으로 다시 배정, ③ 경로 지도 모달, ④ 냉각 사건의 관측 → 원인 판단 → 복구 모식도 → 사후 확인, ⑤ Linux 탭의 명령 조립과 직접 입력.
- 모든 검사는 한 대의 Windows 11 PC(Chrome 158, Python 3.14.6, Node 26.13.1)에서만 했습니다. macOS·Linux·다른 GPU·저사양 PC는 확인하지 않았습니다. README의 권장 사양은 추정입니다.
- `npm ci` 때 npm 11이 esbuild 설치 스크립트 관련 경고를 출력할 수 있습니다. 설치·실행에는 영향이 없었습니다.
- 빌드의 청크 크기 경고는 기존과 같습니다(동작 영향 없음).
