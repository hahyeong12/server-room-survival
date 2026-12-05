# 오프닝 흐름 수정 QA 보고서 (Issue #12)

- 브랜치: `experiment/pre-submission-visual-polish`, 수정 전 기준 커밋 `4afe3db`
- 범위: 3D 화면의 오프닝 재생 시점·상태 제어만 수정. Python 엔진·점수·SQL·자원 배정·저장 형식은 변경하지 않음
- 검증 환경: Windows 11, Chrome 158.0.8127.108(설치본, headless, 실제 GPU 인자), Node.js 26.13.1, Python 3.14.6(Anaconda). 모든 검사는 OS 임시 저장 폴더를 사용

## 1. 원인

| 항목 | 수정 전 동작(`4afe3db`) |
| --- | --- |
| 재생 조건 | 게임 생성과 무관하게 **브라우저 첫 방문 기록** `srs3d.opening.seen.v1`이 없을 때 페이지를 열자마자 재생(게임 없음) |
| 이후 새 게임 | 한 번 재생·건너뛰기·QA 실행으로 기록이 생기면 어떤 모드의 [새로 시작]에서도 오프닝 없이 선배 브리핑이 바로 나타남 |
| 다시 보기 버튼 | 본 적이 없어도 항상 표시 |
| 복귀 위치 | 끝나면 항상 내 자리(desk)로 강제 이동 |

수정 전 커밋을 별도 임시 worktree에서 실행해 재현했습니다(`qa/opening/before-fix-4afe3db/`, 재현 스크립트 포함).

| 재현 상황 | 오프닝 | 선배 대화 | 메뉴 | 다시 보기 |
| --- | --- | --- | --- | --- |
| 깨끗한 프로필, 페이지 열기(게임 없음) | 재생 | – | 숨김 | 표시 |
| 위에서 Esc 뒤 튜토리얼 [새로 시작] | **없음** | 바로 표시 | – | 표시 |
| `seen.v1=1` 프로필, 페이지 열기 | 없음 | – | 표시 | **표시(본 적 없음)** |
| `seen.v1=1` 프로필, 스토리 [새로 시작] | **없음** | 바로 표시 | – | 표시 |

## 2. 수정한 흐름

모드 선택 → 엔진이 새 게임 생성(`POST /games` 성공) → 오프닝(세계 → 대한민국·울산 → 산단 → 캠퍼스 → 내 자리) → 해당 모드의 선배/근무 브리핑 → 실제 업무

- `world-main.js` `newGame()` 성공 뒤에만 `startOpening('new-game')`. 튜토리얼·스토리·자유·장 연습·사건 연습·Linux 연습·글로벌 자유 등 [새로 시작]으로 새 세션을 만드는 모든 경로에 같은 함수가 쓰입니다.
- 재생하지 않는 경우: 이어하기, 새로고침(세션 복원), 장 재도전(`retryChapter`), 장 체크포인트(`startCheckpoint`), 생성 실패(기존 게임 유지).
- 재생 중: 선배 대화·튜토리얼 코치·메뉴·결과 창을 띄우지 않고 자동 시간은 '오프닝' 사유로 멈춥니다. 엔진 행동을 보내지 않으며, 3D 지도는 게임이 없는 중립 상태(점등 없음)로 그립니다.
- 끝(완료·Esc·[건너뛰기]): 재생 직전의 위치(경로·관제실 보기·방·시설)와 카메라로 돌아갑니다. 새 게임이면 여정에 기록된 위치(내 자리)입니다.
- [오프닝 다시 보기]: `srs3d.opening.played.v2`(실제 재생 시작 시 기록, 건너뛰기 포함)가 있을 때만 표시. 상태를 바꾸지 않고 같은 위치로 돌아옵니다.
- 기존 `srs3d.opening.seen.v1`은 지우지 않으며 더 이상 오프닝을 막지 않습니다.
- 기존 회귀 QA 20개 스크립트는 별도 키 `srs3d.qa.skip-opening=1`로만 오프닝을 생략합니다. 오프닝 전용 검사는 이 키와 `seen.v1` 생략을 쓰지 않습니다(B는 기존 사용자 재현 목적으로 `seen.v1`만 설정).

## 3. 오프닝 전용 검사 `scripts/opening-qa.mjs --tag=claude-final` — 5/5

페이지 안에서 매 프레임(requestAnimationFrame) 오프닝·대화·코치·메뉴·결과 창의 실제 표시 여부를 기록해 겹침과 순서를 판정합니다.

| 검사 | 결과 | 핵심 확인 |
| --- | --- | --- |
| A 처음 설치한 플레이어(깨끗한 프로필) → 튜토리얼 | PASS | 메뉴에서 오프닝·다시 보기 없음 → 새로 시작 → 실제 3D(그리기 호출 50회 초과, 세계→캠퍼스) → 5개 단계 문구 모두 표시 → 끝난 뒤 브리핑. 첫 오프닝 프레임 25, 첫 대화 프레임 2812, 겹침 0. 오프닝 동안 엔진 게임 상태(시각·요청·점수) 동일, 엔진 행동 0건. 내 자리 카메라 = `DESK_POSE`. 이후 실제 배정안 선택 |
| B 기존 브라우저(`seen.v1=1`) → 스토리 | PASS | 오프닝 재생(프레임 17) 뒤 스토리 브리핑(프레임 2899), 겹침 0, 엔진 불변, `seen.v1` 보존 |
| C 저장 → 새로고침 → 이어하기 | PASS | 서버동에서 새로고침: 오프닝 0프레임, 같은 게임·요청·시각·위치 복원. 메뉴 [이어하기]도 재생 없음 |
| D Esc 건너뛰기와 다시 보기 | PASS | Esc → 브리핑, 건너뛴 뒤 다시 보기 표시. 서버동에서 다시 보기 → 끝까지 재생 → 같은 위치·카메라(오차 0.05 이내), 엔진 불변. [건너뛰기] 버튼도 동작 |
| E 다른 모드 | PASS | 자유 운영·장 연습(제2장)·사건 연습·Linux 연습·글로벌 자유 운영 모두 오프닝 먼저(겹침 0, 엔진 불변). 생성 거부 응답에서는 오프닝 없음·기존 게임 유지 |

잠긴 정규 모드(글로벌 교대·장애 대응 근무·Linux 연수·선임 평가)는 해금 우회 없이 접근 가능한 모드만 검사했습니다. 같은 `newGame()` 경로를 사용합니다.
D 다시 보기의 프레임 기록은 4,000프레임 상한에서 멈춰 단계 문구가 4개로 기록됐습니다. 완료 여부는 엔진 스냅숏의 `how='completed'`로 별도 확인했습니다.

### 전후 화면

| 수정 전 (`before-fix-4afe3db`) | 수정 후 (`claude-final`) |
| --- | --- |
| ![게임 없이 페이지 로드 때 재생](qa/opening/before-fix-4afe3db/before-1-clean-load-opening-without-game.png) | ![새로 시작 뒤 실제 3D 오프닝](qa/opening/claude-final/A-02-opening-world.png) |
| ![튜토리얼 새로 시작에 오프닝 없이 대화](qa/opening/before-fix-4afe3db/before-2-clean-new-tutorial-no-opening.png) | ![오프닝 뒤 선배 브리핑](qa/opening/claude-final/A-04-briefing-after-opening.png) |
| ![기존 사용자 스토리 새로 시작에 오프닝 없음](qa/opening/before-fix-4afe3db/before-3-seen-story-briefing-without-opening.png) | ![기존 사용자도 오프닝 재생](qa/opening/claude-final/B-01-opening-story.png) |

다시 보기 후 서버동 복귀: `qa/opening/claude-final/D-03-after-replay.png`, 이어하기: `C-01-reload-resumed.png`·`C-02-menu-continue.png`.

## 4. 회귀

| 검사 | 결과 | 기록 |
| --- | --- | --- |
| 튜토리얼·중립 오프닝 `phase4-qa.mjs`(오프닝 검사를 새 흐름으로 갱신) | 13/13 | `qa/opening/phase4-claude-final/` |
| 직렬 회귀 `visual-regression.mjs --tag=claude-opening-final` | 10/10 | `qa/visual-polish/claude-opening-final/results.json` |
| ├ 제출 UX(튜토리얼) | 4/4 | `qa/submission-ux/claude-opening-final-tutorial/` |
| ├ 정식 공개(release) | 7/7, 콘솔 오류 0 | |
| ├ Linux(phase8, 연습) | 10/10 | |
| ├ 스토리 제1~5장(phase5) | 9/9 | |
| ├ Phase 10 | 6/6 | |
| ├ 글로벌·선임(phase9) | 9/9 | |
| ├ Python headless | 1,005개 OK | |
| ├ 어댑터 | 70개 OK | |
| ├ JS 단위 | 64개, 실패 0 | |
| └ Vite 빌드 | 성공(three 청크 500kB 경고는 기존과 동일) | |

phase4/phase5는 기본 포트 8775를 쓰는데, 검증 중 사용자가 VS Code F5로 실행한 게임이 8775를 사용하고 있었습니다. 실행 중인 게임은 종료하지 않고 `qa-lib.mjs`에 `SRS_QA_DEFAULT_ENGINE_PORT`/`SRS_QA_DEFAULT_VITE_PORT`(기본 8775/5175 유지, 사용 중 포트는 여전히 거부)를 추가해 8830/5230에서 실행했습니다. 검사 기준은 바꾸지 않았습니다.

## 5. 저장 보호

| 검사 | 대상 | 결과 |
| --- | --- | --- |
| `protect_visual.py check` | 3,176개 | 불변 |
| `protect_submission.py check` | 2,698개 | 불변 |
| `protect_art_direction.py check` | 3,892개 | 1개 표시: `saves/aidc_story_slot_004.db.lock` |

`aidc_story_slot_004.db.lock`은 기준선을 만들 때 실행 중인 게임이 잠그고 있어 해시 대신 크기·시각만 기록된 항목입니다(아트디렉션 보고서에 기록된 같은 사례). 지금도 크기 1바이트·수정 시각 12:37:38로 그대로이며 DB 본체 `aidc_story_slot_004.db`는 해시 불변입니다. 실제 손상이 아니라 잠금 파일 비교 방식의 차이입니다.

## 6. 한계

- 오프닝 재생 여부는 엔진 저장이 아니라 화면 흐름(새 게임 생성 직후)으로 정합니다. 새로 시작 직후 오프닝 도중 브라우저를 새로고침하면 이어하기로 복원되어 오프닝은 다시 나오지 않습니다(의도: 새로고침에는 재생하지 않음).
- `srs3d.qa.skip-opening`은 자동 회귀 전용 키이며 플레이어 화면에는 노출되지 않습니다.
- 잠긴 정규 모드는 해금 우회 없이 직접 확인하지 않았습니다(같은 `newGame()` 경로).
