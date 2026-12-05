# 서버실 생존기 (Server Room Survival) 개발 지침

## 최상위 목적과 작업 전 필독 (2026-11-11 방향 재정립)

**이 프로젝트는 단순 AIDC 운영 클릭 게임으로 완성되는 것이 아닙니다.** Scratch/Entry처럼 자연어·시각화에서 시작하여 명령어 객관식 → 명령어/옵션 조립 → Linux/Unix 가상 터미널 직접 입력 → 로그·패킷·프로세스 기반 독립 진단으로 성장하는 교육 시뮬레이터가 최종 목표입니다. 기존 Chapter 1~3b는 초급 운영 교육 기반입니다.

**다른 채팅창, Codex 또는 후속 개발자가 새 기능을 기획·구현하기 전에 반드시 아래 문서를 순서대로 확인합니다.**

1. [PROJECT_VISION.md](PROJECT_VISION.md) — 제작자의 문제의식, 교육 철학, 프로젝트의 최종 목적
2. [docs/DECISION_LOG.md](docs/DECISION_LOG.md) — 최초 논의, 지금까지의 결정, 확정과 제안을 구분한 기록
3. [docs/LEARNING_DESIGN.md](docs/LEARNING_DESIGN.md) — 클릭/객관식/블록/자유 터미널의 단계적 교육 설계
4. [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) — 현재 구현과 미구현, 우선순위·수용 조건
5. [README.md](README.md), [CHANGELOG.md](CHANGELOG.md) 및 실제 코드 — 현재 **실제로 동작하는 기능** 확인

개발 판단 시 반드시 확인할 사항:
- 이 기능은 **실제 네트워크/OS 원리를 무엇 하나라도 더 이해하게 하는가?** 그 결과를 시각적으로 확인하고 명령어로 조사할 수 있는가?
- 초급 단계의 친절한 도움은 유지하되, 높은 단계에서는 정답 선택과 자동화를 줄이고 독립적 진단을 요구하는가?
- GUI·토폴로지·터미널이 동일 시뮬레이션 상태와 맞물리는가? 실제 Linux/네트워크와 게임용 단순화를 혼동시키지 않는가?
- 기존 고객 조건·동의, 서버 GPU/전력 원장, 저장/이어하기, 자유 운영, Chapter 1~3b 회귀를 보존하는가?
- 현재 버전에서 **구현됨/미구현/제안**을 구분하여 문서·설명·테스트를 작성했는가?
- 사용자가 요청하지 않은 다음 개발 단계는 시작하지 않으며, 큰 구조 변경이나 학습 설계 변화는 먼저 설명하고 합의하는가?

**우선순위:** 문서는 방향의 기준, 실제 코드는 구현 현황의 기준입니다. 내용이 맞지 않으면 무단으로 규칙을 바꾸거나 구현됐다고 주장하지 말고 보고합니다. OSS `server-room-survival`(이전 `AIDC-Simulator`)을 별도 DB 텀프로젝트 `AIDC-Workload-Matcher`와 혼동하지 않습니다.

## 응답 및 협업 방식

- 항상 한국어 존댓말을 사용합니다.
- 사용자는 Python과 데이터베이스를 배우는 컴퓨터공학과 2학년 학생입니다.
- 바이브 코딩을 중심으로 협업하며, 자연어로 설명한 요구사항을 실제 기능으로 구현합니다.
- 코드를 한 줄씩 설명하지 않고, 구현한 기능과 작동 방식, 주요 변경 사항을 이해하기 쉽게 요약합니다.
- 중요한 기술적 개념은 필요할 때만 설명합니다.

## 개발 원칙

- 기존 프로젝트 구조와 기능을 최대한 유지합니다.
- 세부 구현 방법은 Codex가 자율적으로 판단합니다.
- 게임의 핵심 규칙이나 설계를 크게 변경해야 한다면 먼저 사용자에게 설명하고 확인합니다.
- 요청하지 않은 기능을 임의로 추가하지 않습니다.
- 가능한 경우 기존 테스트와 신규 테스트를 실행합니다.
- 오류가 발생하면 원인을 분석하고 해결 방법을 제시합니다.
- 개발 완료 후 다음 단계로 자동 진행하지 않고 사용자의 요청을 기다립니다.

## Phase 8 실험 브랜치 인계

- `experiment/3d-linux-learning-phase8` / Issue #9: `aidc/learning/linux_catalog.py`·`linux_terminal.py`·`linux_curriculum.py`·`linux_session.py`에 28개 가상 진단 호출과 5개 유한 Linux 근무를 구현합니다. 기존 `IncidentSession` 판독/대응과 단일 Python 상태를 공유하며 실제 셸·장비·네트워크를 실행하지 않습니다.
- 저장은 별도 `aidc_3d_linux_NNN.db`, `mode=linux`, Linux JSON v1과 지문입니다. 기존 사건/global v1·SQL·Chapter5 Lab을 바꾸지 않습니다. `_has_shift()` 확장 훅의 기본 구현은 기존 근무만 허용합니다. 정규 입장은 3D 제5장 수료 기록, 사건별 연습은 항상 가능하며 재도전은 새 슬롯입니다.
- 보완적 CLI 증거·출력 해석·기존 가설/승인/현장 조치·복구 후 새 관측·고객 보고를 요구합니다. 냉각/UPS는 별도 BMS·시설팀 분업입니다. Linux 탭은 선택/조립/직접 입력, 사건별 화면 clear, 요청 대기 잠금과 게임/사건/노드 응답 검사를 제공합니다.
- 인계 후(Claude Code) 규칙: 노드·대상 의존 관측(ping·traceroute, GPU 건강 3종, ToR 포트)은 `LinuxSession.scope_of()`의 영향 범위 전체를 비교했을 때만 엔진 증거가 됩니다. 관측의 `eligible`·사건 단위 `status`는 화면에 보내지 않으며 정상 노드·범위 밖 대상 출력은 숨은 원인과 무관하게 같아야 합니다. 네트워크 노드는 가상 스위치(eth0 관리 + swp1~4 = ToR-A~D 업링크)입니다. 해석은 관측당 첫 답만 인정합니다. Linux 탭의 터미널 확대(`ui.linuxExpanded`, Esc·탭 이동 복귀)는 입력 초안·히스토리·기록과 분리됩니다.
- 실제 검증과 한계는 `docs/3d-world-expansion/QA_REPORT_PHASE8.md`, 구조·사건별 학습표는 `PHASE8_ARCHITECTURE.md`, 공식 문법은 `PHASE8_REFERENCES.md`, 독립 리뷰는 `REVIEW_PHASE8.md`를 확인합니다. 테스트용 저장은 OS 임시 폴더만 사용하고 기존 사용자 DB·기존 QA 파일은 읽기 전용 해시로 보호합니다.
- Issue #8의 글로벌 자유 운영 seeded/random 장애는 여전히 미구현입니다. Tk GUI 311개는 이번 Phase에서도 실행하지 않습니다. 사용자 요청 없이 다음 Phase로 진행하지 않습니다.

## Phase 9 실험 브랜치 인계

- `experiment/3d-growth-balance-phase9` / Issue #10 (Codex 착수 → 사용량 한도로 중단 → Claude Code 인계·완료). 기준 Phase 8 `3893cb6`.
- P0 `aidc/global_ops/free_session.py` `FreeShiftSession`: 새 글로벌 자유 교대만 seed + 난도(무사건/편안한/표준/도전)로 기존 10종 사건을 가상 10분 경계에서 추첨합니다. `random.Random(f'{seed}:free-incidents-v1:{cursor}')`, 버전형 `free_incidents` JSON v1(규칙 지문·cursor·last·next·이력·closing). 기존 자유 저장은 기존 `GlobalSession` 규칙 그대로 열리며 사건이 생기지 않습니다. [교대 마무리·결과 보기]는 신규 접수·사건을 멈추고 남은 업무를 끝내게 합니다. 자유 결과는 진급에 쓰지 않습니다.
- P1 `aidc/learning/career.py` `assess()`(운영/학습 분리 평가 v3, 원장·학습 기록만. 계획 없는 거부는 정책 목록(`delete_data`·`ups_bypass`·`reduce_batch`)만 안전 감점, 선택형 CLI 사건은 사용한 모든 출처의 첫 답으로 판정), `SeniorSession`(선임 평가 2교대, `aidc_3d_senior_NNN.db`, `mode=senior`), `GameHost.career()`(정규 결과만 읽는 경력 지도: 신입→담당→선임 직무와 교육 수료 등급을 분리).
- P2 `aidc/incidents/operating_rules.py` `OperatingRules`(Phase9 세션 전용 덧층): 임시 우회 = 짧은 정지 + 복구 뒤 감속 운전(`RESIDUAL`), 근본 조치 = 긴 정지 + 정상 속도. 감속은 실제 작업 위치(서버 원장) 기준으로 진행률·완료 시각·`slow_minutes`에 반영합니다. 동의·배치 축소 기한 재확인은 덧층의 `ceil10`(10분 올림)을 쓰고, Phase 7 사건/Linux는 `_consent_finish()` 훅의 기존 식을 유지합니다. 사건 v1 정의·지문·기존 저장은 바꾸지 않습니다.
- 규칙·평가 지문이 바뀌면 이전 Phase9 자유/선임 저장은 원인을 밝히는 문구와 함께 열지 않습니다(소급 재해석 금지).
- 검증: `tests/test_free_incidents.py`·`test_senior_career.py`·`test_operating_branches.py`, `engine/tests/test_phase9_adapter.py`, 브라우저 `scripts/phase9-qa.mjs`(9개 검사, 포트 8789/5189, OS 임시 저장)·보완 `phase9-ux-qa.mjs`(9개, 8791/5191)·`phase9-seed-qa.mjs`(4개, 8792/5192, 공용 흐름 `phase9-flows.mjs`), 직렬 회귀 `scripts/phase9-regression.mjs --tag=이름`. **QA 실행 중에는 엔진/화면 소스를 수정하지 않습니다**(엔진 재시작·Vite 핫리로드로 결과 오염).
- 기록: `docs/3d-world-expansion/PHASE9_GAME_DESIGN.md`·`PHASE9_ARCHITECTURE.md`·`QA_REPORT_PHASE9.md`·`REVIEW_PHASE9.md`·`WORK_LOG_PHASE9.md`·`PHASE9_REFERENCES.md`. 최종 결과(주 9/9·seed 4/4·UX 9/9·직렬 회귀 10/10·Python 976·adapter 58·보호 1,482개 불변)와 알려진 한계(무시된 사건은 근무를 끝내지 않는 Phase 7 규칙, Phase 7 동의 내림 식 유지)는 `QA_REPORT_PHASE9.md`를 확인합니다. Tk GUI 311개는 실행하지 않았습니다. 사용자 요청 없이 Phase 10으로 진행하지 않습니다.

## Phase 10 실험 브랜치 인계

- `experiment/3d-final-integration-phase10` (Claude Code). 기준 Phase 9 `3e1b161`. 사용자 직접 플레이 평가 전 1차 완성본.
- `aidc/incidents/phase10.py` 규칙 블록 `ops_rules`(`phase10-ops-v1`)를 **새** 사건/Linux/선임/자유 저장에만 기록합니다. 블록 없는 Phase 7~9 저장은 기존 판정·저장 모양 그대로, 모르는 블록은 열지 않습니다. 테스트에서 이전 형식 저장은 `tests/phase10_support.legacy()`로 만듭니다.
- 새 저장 규칙(`IncidentSession`): 동의·배치 축소 기한은 모든 모드에서 `ceil10`(기한과 같으면 준수), 공유 장애는 `impacted`(서버 원장) 전체에 안내·보고하고 "복구 전 안내"·사후 관측 창(`post_since`)도 영향 작업 전체 기준, 진행 중 사건이 있을 때만 명시적 인계(`handoff_view`/`handoff_shift`: 해결로 세지 않음, 책임 인계/방치 분류, 이후 시간·조치 잠금), 원인 확정 뒤 `incident_forecast`(실제 엔진으로 각 복구 경로를 시험하고 `_atomic` 롤백, `_dry` 동안 저장·도착·새 사건 없음).
- 어댑터 행동 `incident_forecast`(읽기 전용), `handoff_shift`(`confirm: true` 필수). 화면: 사건 카드 영향 비교표·고객별 안내·인계 패널, 목표 카드 '내 직무'와 [미해결 인계 검토].
- 검증: `tests/test_phase10_rules.py`, `engine/tests/test_phase10_adapter.py`, 브라우저 `scripts/phase10-qa.mjs`(기본 headless, 8793/5193), 직렬 회귀 `scripts/phase10-regression.mjs --tag=이름`(`SRS_QA_HEADLESS=1`로 Phase 4~9 QA도 headless). 기록: `docs/3d-world-expansion/PHASE10_ARCHITECTURE.md`·`QA_REPORT_PHASE10.md`·`WORK_LOG_PHASE10.md`·`PHASE10_REQUIREMENTS_AUDIT.md`·`FIRST_PLAY_GUIDE.md`.
- 사용자 플레이 평가 결과 없이 다음 Phase로 진행하지 않습니다.

## 정식 공개 정리 인계 (Issue #11)

- `experiment/3d-release-polish` (Claude Code). 기준 Phase 10 `d7a131f`. 기본 실행은 3D: 루트 `run_game.py`(Python ≥3.10, Node 20.19+/22.12+, 필요 시 `npm ci`, 빈 포트 선택, Windows Job Object로 자기 자식만 정리, `npm.cmd` 직접 실행)와 VS Code F5(`.vscode/launch.json` 첫 구성). 2D Tk(`main.py`)는 같은 엔진을 쓰며 유지하고, 마지막 2D 상태는 `archive/tk-2d-final`.
- 화면 추가는 모두 **조회 전용**입니다: 배정안 캐시 키 `planKey`(고객 답변 뒤 반드시 재조회), 실패 회고 `engine/review.py`(코칭 `none`은 결과 뒤에만), 경로 모달 `route-modal.js`, 랙 미리보기 `rack-preview.js`·3D 슬롯 판(`slotView`), 복구 모식도 `recovery-view.js`(원인 판단 전 그리지 않음, 사후 확인 전 100% 막대 없음).
- 자동 시간 `auto-time.js`: 엔진에 `advance_time 10`(`via:'auto'`)만 보냅니다. 초급 모드에서 작업을 돌리는 행동 성공 뒤 시작, 읽는 중 대기, 새 사건에 정지, 저장·새로고침 이월 없음. **QA는 `localStorage['srs3d.autotime.v1']='off'`로 끄고 시작**하며 Phase 4~10 QA 스크립트에 이미 반영했습니다.
- 엔진 스냅숏 추가 필드(저장 형식 불변): 요청 `review`·`network.recoveredBy/rerouted`, 사건 `recoveryKey/recoveryTotal`, 저장 목록 `updated`.
- 검증: `engine/tests/test_release_polish.py`, JS `tests/*.test.mjs`, 브라우저 `scripts/release-qa.mjs`(8803/5203), 보호 해시 `scripts/protect_release.py`. 기록: `docs/3d-world-expansion/RELEASE_ARCHITECTURE.md`·`QA_REPORT_RELEASE.md`·`WORK_LOG_RELEASE.md`. README 이미지는 `scripts/readme-shots.mjs`(8805/5205)+`make_gifs.py`로 실제 화면만 캡처합니다.
- '내 모니터' 확대 스타일(`body.desk-view`)은 Linux 창(`.linux-pane`)에 적용하지 않고, 확대 터미널과 짧은 화면(≤860px)의 글로벌·사건·Linux 모드에서는 Phase 8~10의 압축 탭·여백을 유지합니다(Phase 8 확대 터미널 검사가 기준). 최종 직렬 회귀 `--tag=release-final` 14/14.

## 제출 전 사용성 개선 인계 (Issue #12)

- `fix/pre-submission-game-ux` (Codex 착수 → 중단 → Claude Code 완료). 기준 `23b5add`. 새 Phase·사건·저장 형식·게임 규칙은 바꾸지 않습니다.
- 튜토리얼(`engine/journey.py` `Journey.evaluate`)은 안내 순서와 무관하게 실제 수행을 인정합니다. 탐색 단계만 순서를 지킵니다. 장애 전 확인은 복구 뒤 검증으로 인정하지 않습니다.
- 배정 계획의 `[data-go-plan]`은 엔진 선택을 유지한 채 서버동의 해당 랙으로 이동만 합니다. 점유는 현장 [이 배정으로 작업 시작]에서 일어납니다. 랙 미리보기는 같은 Three.js 장면을 두 번째 카메라로 그리는 조회 전용 화면입니다.
- 가독성 규칙은 `src/submission-ux.css`(마지막 로드)에 모았습니다. 상단 바는 한 줄 유지, 토스트는 3D 화면 아래쪽, 확대 터미널·짧은 화면의 압축 탭 규칙은 유지합니다.
- 검증: `scripts/submission-ux-qa.mjs --tag=이름`(8812/5212), 직렬 회귀 `scripts/submission-regression.mjs --tag=이름`, 보호 `scripts/protect_submission.py check`. 기록: `docs/3d-world-expansion/QA_REPORT_SUBMISSION_UX.md`·`WORK_LOG_SUBMISSION_UX.md`. 사용자 요청 없이 2차 작업을 시작하지 않습니다.

## 제출 전 2차 시각 개선 인계 (Issue #12)

- `experiment/pre-submission-visual-polish` (Codex 착수 → 사용량 한도로 중단 → Claude Code 완료). 기준 1차 `6997ff7`. 화면 표현만 바꾸며 Python 엔진·게임 규칙·저장 형식·학습 판정은 바꾸지 않습니다.
- 색·재료 규칙은 `src/visual-polish.css`(그 뒤 `submission-ux.css`가 마지막 로드)와 `scene.js`의 중성 재료에 있습니다. 녹색 상태 LED, 앰버 배정 예정, 고객 점유색, 빨강 장애는 해당 장비에만 쓰고 Bloom은 강화하지 않습니다. 인물은 `src/crew-portrait.js`의 자체 SVG입니다.
- 엔진 GPU 섀시(A~D-01)의 색은 `slotView()`/`ownerColor()` 결과만 따릅니다. 배정 미리보기(`renderRackPreview`)는 같은 장면·같은 WebGL 컨텍스트에서 선택 랙 앞 열만 클리핑 평면(`PREVIEW_FRONT`, 평면 수 2개 유지)으로 잘라 정면을 그리고 모든 표시 상태를 복원합니다. 현장 [선택 랙 보기]는 랙 냉기 통로 동쪽에서 봅니다. 통로 서쪽 끝에 UPS/CRAC가 있어 서쪽 시점은 가려집니다. 서버동 카메라 이동은 통로 출입 시 위로 돌아가는 곡선입니다.
- 검증: `scripts/visual-polish-qa.mjs --tag=새이름`(8814/5214, 19장·슬롯 대조), `visual-detail-qa.mjs --tag=새이름`(8815/5215, 초상화·모니터 닫기·미리보기 자원 재사용·안정 FPS), 직렬 회귀 `visual-regression.mjs --tag=새이름`, 보호 `scripts/protect_visual.py check`(3,176개)·`protect_submission.py check`(2,698개). 같은 태그는 덮어쓰지 않습니다. 기록: `docs/3d-world-expansion/QA_REPORT_VISUAL_POLISH.md`·`VISUAL_POLISH_DESIGN.md`·`WORK_LOG_VISUAL_POLISH.md`, 비교 `qa/visual-polish/comparison.html`(Codex)·`comparison-claude.html`(인계 후).
- 3차 최종 제출 검수·main 병합은 사용자 요청 없이 시작하지 않습니다. README의 제작 동기·교육 철학 본문은 제작자가 편집합니다.

## 최종 3D 아트디렉션 방향 수정 인계 (Issue #12)

- 같은 브랜치 `experiment/pre-submission-visual-polish` (Codex 착수 `202ef41` → 사용량 한도로 중단 → Claude Code 완료). 제작자 플레이 평가: 전체 회녹색 기조는 잘못된 방향이고, 장소 용도에 맞는 자연스러운 색·재질·조명이 목표입니다(단순히 파랑으로 다시 칠하지 않음).
- 원칙: 시설이 먼저, 상태는 국소 표시. 녹색은 잔디·정상 LED·정상 계기·완료 칩·냉각 ON에만 쓰고, 탐색·선택·진행 강조는 강철 파랑(`visual-polish.css`)입니다. GPU 예정 앰버·고객 점유색·장애 빨강은 `slotView()`/`ownerColor()` 그대로입니다.
- 장소별 값: `ART_DIRECTION_DESIGN.md`. 시설 내부 네 방은 `interiors.js`의 `LOOK`/`shell(g, id)`로 바닥·벽·걸레받이를 따로 갖고, 조명은 `scene.js` `lightSpace()`에서 공간별(`world`/`campus`/`noc`/`hall`/`room`)로 바뀝니다. 미리보기는 서버동 조명으로 그린 뒤 현재 공간 조명을 복원합니다.
- 검증: `scripts/art-direction-qa.mjs --tag=새이름`(8816/5216, 23장·슬롯·조명 복원), `art-direction-detail-qa.mjs --tag=새이름`(8817/5217), 직렬 회귀 `visual-regression.mjs --tag=새이름`, 보호 `protect_art_direction.py check`(3,892개, 실행 중 게임의 `.db.lock`은 잠긴 동안 크기·시각만 기록되므로 게임 종료 후 해시 불일치로 보일 수 있음: 크기·시각·DB 본체로 확인)·`protect_visual.py check`·`protect_submission.py check`. 기록: `QA_REPORT_ART_DIRECTION.md`·`WORK_LOG_ART_DIRECTION.md`, 비교 `qa/art-direction/comparison.html`(Codex)·`comparison-claude.html`(3단계).
- 3차 최종 제출 검수·main 병합은 사용자 요청 없이 시작하지 않습니다.

## 오프닝 흐름 수정 인계 (Issue #12)

- 같은 브랜치 `experiment/pre-submission-visual-polish` (Claude Code). 흐름: 모드 선택 → (엔진 `POST /games` 성공 뒤) 오프닝 → 해당 모드 브리핑 → 실제 업무. `world-main.js` `newGame()`만 `startOpening('new-game')`을 부르며 이어하기·새로고침·`retryChapter`·`startCheckpoint`·생성 실패는 재생하지 않습니다.
- 재생 중(`openingActive`)에는 대화·코치·메뉴·결과 창·자동 시간을 막고 지도는 게임 없는 중립 상태로 그립니다. 끝나면 `openingReturn`(경로·관제실 보기·방·시설)으로 돌아갑니다. [오프닝 다시 보기]는 `srs3d.opening.played.v2`(실제 재생·건너뛰기 기록)가 있을 때만 보입니다. 옛 `srs3d.opening.seen.v1`은 지우지 않고 무시합니다.
- 회귀 QA는 `srs3d.qa.skip-opening=1`로만 오프닝을 생략합니다(기존 스크립트에 반영). 오프닝 자체 검증은 생략 없는 `scripts/opening-qa.mjs --tag=새이름`(8820/5220, A~E 5개, 프레임 추적)입니다. `qa-lib`의 기본 포트(8775/5175)를 실행 중인 게임이 쓰면 `SRS_QA_DEFAULT_ENGINE_PORT`/`SRS_QA_DEFAULT_VITE_PORT`로 옮깁니다(사용 중인 포트는 여전히 거부). 기록: `docs/3d-world-expansion/QA_REPORT_OPENING.md`.

## 튜토리얼 요청 출처 안내 수정 인계 (Issue #12)

- `fix/tutorial-origin-guidance` (Claude Code). 완료 판정은 `journey.py` 그대로입니다. 어댑터 `_journey_view()`가 튜토리얼 요청이 끝난 뒤의 `world`/`origin` 단계 문구를 실제 출발 국가로 바꾸고 대상 `world-origin`(코드), `request`·`remaining`을 보기에 더합니다. `do_select_country`는 튜토리얼 요청의 실제 출발 국가만 오클릭에서 제외합니다(다른 나라·다른 모드는 기존 그대로).
- 코치 `world-origin`은 3D 국가 고리와 `[data-country=코드]` 버튼을 함께 강조하고(`alt`), 목표 카드 `#goal-progress`가 고객 업무 완료와 남은 튜토리얼 실습을 구분합니다. 끝난 요청은 다시 점등하지 않습니다.
- 검증: `engine/tests/test_submission_ux.py`(출처 안내·오클릭·저장 이어하기), `scripts/submission-ux-qa.mjs`의 비정상 순서 검사(문구·고리·버튼·카드·토스트·완료 화면). 기록: `docs/3d-world-expansion/QA_REPORT_TUTORIAL_ORIGIN.md`.

## 프로젝트 정보

- 프로젝트명: 서버실 생존기 (Server Room Survival)
- 공식 저장소: `hahyeong12/server-room-survival`. v0.9-4b 완료 후 명칭 변경. 과거 이력·DB 파일명·내부 식별자·`aidc` 패키지는 보존합니다.
- 기술: Python, Tkinter GUI, SQLite 데이터베이스
- 목적: 가상의 울산 AI 데이터센터를 운영하는 미션 기반 시뮬레이션 게임
- 현재 버전: v0.9-4b — 튜토리얼 / 스토리 도전 / 자유·연습, 제1장~제5장 표시, 새 정규 장 시작 체크포인트·새 슬롯 재도전. 최신 구조·판정·실행 검증은 `docs/PLAY_MODE_REORGANIZATION.md`를 확인합니다. 아래 버전별 상세 기록의 GUI 미실행 표기는 당시 상태입니다.
- 라이선스: MIT License, Copyright (c) 2026 hahyeong12 (`LICENSE`)
- `main.py`: 시작 모드 선택·기존 관제실·교육 안내 및 사용자 입력 처리. `SimulatorApp(root, db=...)`는 기존 자유 운영을 유지하고 `mode='story'`로 스토리를 선택합니다.
- 시작 화면은 게임 타이틀 화면입니다. 튜토리얼/스토리 도전/자유·연습을 독립 카드 3장(아이콘·소개·목적·[시작 / 이어하기])으로 보여 주며(v0.9-4b 리디자인, 최대 너비 1060px, 하위 메뉴는 좁게 가운데 모음), 카드 버튼은 기존 `ModeSelection.buttons[mode]`와 같은 하위 메뉴를 엽니다. 이전 860px 규칙은 폐기했습니다. 모드/스토리 시작 메뉴는 공통 중앙 콘텐츠 영역을 사용합니다. 스토리 버튼은 새 스토리 시작/이어하기/돌아가기 메뉴를 열며 이 단계에서 DB를 열지 않습니다.
- `aidc/storage/story_slots.py`: 기존 `aidc_story.db`를 보존하고 새 스토리는 `aidc_story_slot_NNN.db`를 독점 생성합니다. 시작할 때마다 새 번호를 사용하며 이전 슬롯을 초기화/삭제하지 않습니다. 이어하기는 기존/새 슬롯을 명시적으로 구별합니다. 모드 전환은 슬롯 디렉터리와 최근 스토리 경로를 유지합니다.
- `aidc/storage/save_lease.py`와 `Database.claim_game()`: GUI의 같은 연결/같은 파일 중복 실행을 OS 잠금으로 차단합니다. 정상 연결 종료 때 해제하고 잠금 파일은 남겨둡니다. 새 슬롯/SQLite 보조 파일/잠금 파일은 Git 제외합니다. UI 초기화 실패 시 생성 화면·타이머·대화 예약·획득한 잠금만 정리하고 저장은 보존합니다.
- `story.py`: `StoryProgress`가 Chapter·현재 단계·완료 단계·튜토리얼 완료/건너뛰기·첫 업무 상태와 실제 확인 이력을 관리합니다. 안내와 실제 작업 완료를 구분합니다.
- 스토리 JSON 버전 2의 선택 필드 `dialogue_seen`은 대화 표시 이력만 관리합니다. 실제 작업 상태와 구분하고 `_atomic()`에서 저장/롤백합니다. v0.9-1a에서 필드가 없으면 완료한 교육 단계의 대화만 표시된 것으로 읽으며 기존 진행/완료/점수/이력을 유지합니다.
- `story_portraits.py`: 독창적인 신입/선배 Canvas 초상화와 현재 화자 강조. `draw_portrait(canvas, role, active)`는 대사와 독립되어 PNG 렌더러로 교체할 수 있습니다. 외부 이미지 파일은 사용하지 않습니다.
- `story_dialog.py`: 고객 AIDC LINK와 구분되는 현장 교육창, 첫 출근 4페이지/일반 장면 최대 3페이지, 이전/다음/업무 복귀와 장면 선택 복습. 복습은 진행 확인 콜백/DB 쓰기를 사용하지 않습니다.
- `aidc/ui/window_placement.py`: 교육/복습/고객/배정/이전 창의 공통 부모 기준 중앙 배치와 피드백의 인접 배치. Windows 모니터 작업 영역/음수 좌표를 지원하고 화면 밖이면 제한합니다. 피드백은 실제 조작/다음 목표 영역을 피합니다.
- `tutorial_highlight.py`: StoryProgress에서 계산한 현재 대상 하나를 500ms 타이머로 강조합니다. `animate=False`는 정적 강조입니다. 교육/고객/복습 중에는 중단하며 완료/건너뛰기/종료/모드 전환/위젯 파괴 시 정리합니다. 새 저장 필드는 없습니다.
- Server A 강조는 기존 선택/빨간 장애 선 밖의 금색 이중 Canvas 테두리와 클릭 문구를 사용합니다. 버튼은 Windows 그리기에 가려지지 않는 형제 위젯 테두리/클릭 안내/대비 배경을 사용하며 파괴/교체 시 제거합니다. 미리보기 탭은 실제 클릭만 진행을 확인하고 운영 버튼은 정보 안내를 열며 바로 완료하지 않습니다.
- `story_feedback.py`: 첫 출근/새 고객/완료의 STORY, 조작 목표의 ACTION, 실제 행동 후 FEEDBACK을 구분합니다. 작은 비모달 결과 창은 자동 만료하지 않습니다. 피드백 확인은 업무를 진행하지 않으며 실제 성공 전환에서만 생성하여 이어하기 때 재생하지 않습니다. 기존 dialogue_seen을 보존/재사용하고 새 저장 필드는 없습니다.
- `request_summary.py`와 MessageDialog의 선택 summary: 실제 원래 요청/접수/기한/허용 모드/고객 동의/변경 제안을 대화 위에 표시합니다. 없는 이전 조건은 추정하지 않습니다. 단순 읽음 표시는 조건 열람이 아니므로 스토리 요청 확인 버튼을 비활성화하지 않습니다.
- 자동 대화는 세션 작업/고객·계획 창 종료 후 현재 사건에 한 번만 반응합니다. refresh/서버 타이머는 대화를 만들지 않습니다. 작업창을 읽는 중에는 보류하며 종료 후 대기 호출은 모드 전환/루트 파괴 때 취소합니다. 수동 도움말은 재열기 가능합니다.
- 스토리 JSON `progress_version=2`는 첫 출근·서버·GPU/전력·요청·미리보기·실제 시작·작업 진행·운영 확인·정상 완료·Chapter 완료의 10단계입니다. `Dialogue(role, text)`와 화자 매핑으로 신입/선배/고객/시스템을 분리하며 이미지 파일은 사용하지 않습니다.
- v0.9-1의 무버전 스토리 JSON은 기존 단계와 실제 수행에 연결합니다. 완료한 교육 플래그는 `legacy_tutorial_completed`로 보존하고 이미 정상 완료한 고객 업무는 Chapter 완료 화면으로 연결합니다. 과거 점수·수행·요청을 재생성하거나 초기화하지 않습니다. SQL/runtime 구조는 유지합니다.
- `chapter_dialog.py`: 실제 점수·기한 준수·반환 GPU/전력·고객 완료 안내·현재 서버 상태와 모드 선택/자유 운영/현황/복습을 표시합니다. 미구현 Chapter 2는 선택 기능을 제공하지 않습니다.
- `SimulatorApp.return_to_modes()`는 저장·DB 닫기 성공 후 기존 타이머/모든 화면을 정리하고 동일 Tk 루트에서 다음 모드를 엽니다. 저장 실패 시 현재 게임을 유지합니다. 대상 열기/부분 화면 생성 실패는 기존 저장을 보존한 채 모드 선택으로 복구합니다.
- GPU는 기존 원장/고객 매핑을 사용하며 SG 청록·JP 파랑·US 보라의 점유 배경/두꺼운 테두리/고객 코드를 표시합니다. 가용 ON LED·장애 빨강·빈 OFF와 구분하고 점유 회로 점등도 고객 색상 계열을 유지합니다.
- 자유 운영은 기존 `aidc_game.db`, 기존 스토리는 `aidc_story.db`, 새 스토리는 별도 `aidc_story_slot_NNN.db`를 사용합니다. 실제 새 시작/이어하기 선택 전 DB를 열지 않으며 모든 슬롯/보조 파일을 Git에서 제외합니다. 원본 DB를 초기화하거나 모드를 바꿔 읽지 않습니다.
- 스토리는 기존 `simulation_state` JSON에 `mode`/`story`를 저장하고 `_atomic()`에서 게임 상태와 함께 판정·저장·복구합니다. SQL 테이블·CHECK·runtime 버전 2를 유지하며 기존 자유 운영 저장에 스토리 제한을 적용하지 않습니다.
- Chapter 1은 기존 싱가포르 최초 요청 하나만 사용합니다. 추가 자동 접수·확률적 네트워크 장애·수동 새 요청 재생성을 사용하지 않으며 건너뛰기 후에도 스토리를 유지합니다. 기존 자유 운영의 접수·장애 알고리즘은 보존합니다.
- 첫 출근 확인 → 서버 실제 선택 → Inspector 자원 확인 → 고객 대화 열람 → 실제 미리보기 열람 → 조건/동의에 맞는 시작 → 작업량 증가 → 운영 정보 확인 → 정상 완료로 교육을 완료합니다. 미리보기/선택만으로 배정 완료하지 않습니다. 안내 완료/건너뛰기는 시간·자원·작업·동의를 조작하지 않습니다.
- 첫 업무의 정상 완료와 자원 반환은 기존 게임 처리를 사용합니다. 현재 제공 범위는 Chapter 1이며 Chapter 2/3·새 점수·스토리지·터미널·냉각·증설·엔딩은 구현하지 않았습니다.
- `ui.py`: 단계별 업무 메신저·사유 입력 창·네트워크 및 자원 미리보기
- `session.py`: 요청·가상 시간·동시 작업·장애 및 후속 대응·저장과 이어하기
- `game.py`: 게임 규칙과 자원 관리
- `database.py`: 데이터베이스 처리
- `aidc/core/server_resources.py`: Server A 4/4·B 3/2·C 2/3·D 1/1의 서버 용량, 수행별 배정 원장, 고정 GPU 슬롯, 자동 조합 탐색·최대 3개 배정안·선택안 검증 및 이전 점유 복원
- `allocation_dialog.py`: 자동 추천/직접 선택 비교 창. 서버별 배정·잔여량과 GPU 예정 슬롯을 표시하고 확정 전까지 원장/DB를 변경하지 않습니다.
- 배정 카드 제목/표/잔여량/빈 공간 전체 클릭과 기존 라디오/키보드 선택을 지원합니다. 선택 카드/예정 GPU/직전 안과 실제 자원 차이를 함께 갱신하며 조회/선택은 무점유입니다. `SimulatorApp.build_popup()`는 배치 함수의 idle 처리 중 자동 안내 재진입을 막습니다.
- 같은 비교 창을 작업 이전에 재사용합니다. 이전 조회는 해당 수행만 제외한 투영 원장으로 계산하며, 확정 시 선택한 새 슬롯/전력을 그대로 적용합니다.
- `server_console.py`: 실제 서버 관제실·전체 HUD·서버 Inspector·자원 미점유 배정 미리보기. 원장으로부터 표시 값을 계산하며 직접 배정/DB 변경을 하지 않습니다.
- `server_widgets.py`: 게임과 독립 시안이 공유하는 Canvas GPU 반도체 모듈·전력 가용률 배터리·점등 렌더러. `server_ui_preview.py`의 A~F 샘플은 실제 게임과 분리합니다.
- 새 요청만 고객별 기한·지연 감점을 적용합니다. 이전 runtime에 terms가 없으면 기한 평가에서 제외하며 과거 기록의 점수를 소급 변경하지 않습니다.
- 기한·알림 여부·대화 확인 지점은 runtime JSON 버전 2에 저장하며 기존 SQL 테이블과 CHECK를 유지합니다.
- 대안 조건과 고객 동의/거절은 `proposals`에 별도 저장합니다. 원본 요청과 기한을 변경하지 않고, 협의 중이거나 거절된 대안의 배정을 차단하며 실제 시작 시 자원을 다시 검사합니다.
- 신규 요청의 최초 작업·요청 모드·허용 모드·GPU/전력/네트워크 조건·완료 기한은 `conditions`에 고정합니다. 싱가포르·일본은 고성능 지정형, 미국은 두 모드 허용 유연형이며 기존 국가별 규칙을 사용합니다.
- 세션의 시작·재처리에서 최초 허용 범위 또는 동의한 제안의 모드/자원 조건과 실제 배정 조건을 검사합니다. 수락만·대기·모드 선택은 변경 동의가 아닙니다. 유연형은 협의 불필요, 새 요청의 협의는 한 번이며 거절 후 재협의는 제공하지 않습니다.
- `conditions`는 JSON 버전 2의 선택 필드입니다. 없는 이전 저장에는 고객 의사를 추정하지 않고 빈 조건과 기존 두 모드 선택을 유지합니다. 기존 `proposals`의 답변 대기/동의/거절 및 이력은 보존합니다. 새 접수부터 명시적인 조건을 적용하고 이전 완료 점수를 변경하지 않습니다.
- 지연 안내는 상황별 `delay_notice_key`로 중복을 막습니다. 새 장애·일정 변경은 재안내할 수 있고 종료된 작업은 안내하지 않습니다. 두 필드는 JSON 버전 2의 선택 필드로 이전 저장과 호환합니다.
- 신규 배정은 고객 조건/동의를 먼저 검사하고 전체 자원과 서버 조합을 검사합니다. 각 서버 조각은 GPU·전력이 모두 양수여야 하며 고정 1:1 비율을 강제하지 않습니다. 적은 서버 수·A~D·고정 배정량 순서의 완전 탐색으로 동일 상태의 결과를 재현합니다. 조각화로 결합 불가이면 시작을 차단합니다.
- `ServerPool.options()`는 기존 탐색 순서의 서로 다른 배분을 최대 3개 반환하며 첫 안은 기존 추천과 같습니다. 슬롯 순열은 별도 대안이 아니며 조회/선택은 무점유입니다.
- `GameSession.choose_plan(key, server_plan=None)`은 None일 때 자동 추천, 명시적 불변 ServerSlice 튜플일 때 선택한 슬롯/전력을 그대로 적용합니다. 고객 동의 선검증 뒤 합계/전력/중복 슬롯을 시작 직전에 재검사하며 불가능한 선택을 조용히 교체하지 않습니다. GUI 재조회에서만 임시 선택을 해제합니다. 재처리는 기존 자동 추천을 유지합니다.
- 전체 DataCenter 점유는 기존 GameState가 한 번만 처리합니다. ServerPool은 위치 원장이며 조각별로 전체 자원을 다시 배정하지 않습니다. 활성 원장 합계와 전체 사용량을 일치시키고 완료/실패 때 해당 수행만 반환합니다. 재처리는 새 수행 ID로 배정하며 이전 이력을 유지합니다.
- 서버별 불변 `ServerHealth(HEALTHY/FAULT/REPAIRING, repair_left, reason)`를 관리합니다. 신규/재처리/이전 탐색과 선택안 검증은 정상 서버만 사용합니다. 교육용 버튼은 한 번에 선택 서버 하나에 장애를 주입하며 랜덤 하드웨어 장애/일괄 장애 이벤트는 없습니다.
- 하드웨어 차단과 `migration_left`는 GameState의 네트워크 phase와 독립입니다. 10분 구간은 하드웨어 중단 → 이전 준비 → 기존 네트워크/실행 순서로 하나만 계상합니다. 중단 중 elapsed는 증가하되 작업·네트워크 중단/복구·재처리 준비 타이머는 동결합니다. 하드웨어 중단에 60분 실패를 적용하지 않습니다.
- 장비 복구 20분과 이전 준비 10분은 가상 시간으로만 진행하며 마지막 준비 구간에는 작업량을 늘리지 않습니다. 한쪽 문제 해결이 다른 쪽 장애를 해제하지 않습니다. 새 실패 조건·점수 공식은 없습니다.
- 작업 이전은 현재 수행만 제외한 복사 원장에서 전체 작업을 재배정합니다. 기존 정상 GPU 슬롯 수, 기존 정상 전력 유지량, 기존 탐색 순으로 최대 3개를 추천합니다. 확정 시 현재 배정 스냅샷·고객 동의·총량·정상 서버·빈 슬롯을 재검사하고 위치 원장만 교체합니다. DataCenter 총점유·수행 ID·모드·진행률·기한·다른 고객은 유지합니다.
- 같은 수행 ID의 여러 Allocation은 `server_allocations`에 순서대로 보존하며 활성 원장은 최신 항목을 복원합니다. `simulation_state` JSON의 `server_health`, runtime JSON 버전 2의 `hardware_downtime`/`migration_left`/`migration_downtime`는 선택 필드입니다. 없는 이전 저장은 정상/0분 기본값으로 읽습니다. SQL 구조를 변경하지 않습니다.
- `server_allocations`는 JSON 버전 2의 선택 필드입니다. 저장된 현재 수행은 고정 슬롯 그대로 복원합니다. 없는 이전 활성 작업은 공동 탐색으로 재구성(`reconstructed`), 불가 시 기존 GPU·전력 총점유를 독립 배치한 `legacy` 호환 원장으로 보존합니다. 호환 조각만 한 자원이 0일 수 있으며 신규 시작은 이 예외를 사용하지 않습니다. 완료 기록에는 위치를 소급 부여하지 않습니다.
- 서버 배정·반환·이력은 기존 시간/전체 자원/요청/동의/DB와 같은 롤백 단위입니다. SQL 테이블·CHECK를 바꾸지 않고 실제 DB 검증은 읽기 전용 임시 복사본만 사용합니다. 잘못된 저장 원장은 임의 수정하지 않고 오류로 알립니다.
- GPU 슬롯 위치는 실제 원장에 저장하며 LED 밝기·선택 서버·타이머만 화면 상태입니다. 정상 서버의 GPU 0개 가용은 정상 전체 배정입니다. 전력은 가용률로 표시하고 잔량 0만으로 공급 장애라 표시하지 않습니다.
- HUD는 정상 가용 + 현재 점유 + 장애 미점유 = 총용량으로 구분합니다. 장애 서버의 이미 점유된 자원은 현재 점유에 한 번만 포함합니다. FAULT GPU는 서버 사용 불가 표현이며 파괴·개별 GPU 수명을 뜻하지 않습니다.
- 네트워크 장애/중단/복구는 작업 경고이며 GPU FAULT로 변환하지 않습니다. 재처리의 최초 20분 준비도 네트워크 장애가 아닙니다. 임의 수치 입력 배정·서버 증설·서버별 성능·랜덤 하드웨어 장애·분산 시간/점수 페널티는 없습니다.
- 서버실 타이머는 450ms 하나로 HUD/랙/Inspector를 함께 갱신하며 창 파괴 시 취소합니다. 좁은 창은 랙 2×2, 넓은 창은 4개 가로 배치입니다.
- `tests/test_alternatives.py`, `tests/test_usability.py`, `tests/test_resource_hud.py`: 협의·동의·DB 호환·지연 안내·실제 Tk HUD·타이머 검증
- `tests/test_conditions.py`: 최초 조건·직접 실행/재처리 우회 차단·유연형·동의 조건 일치·이어하기·저장 실패·실제 Tk 모드 표시 검증. `tests/support.py`는 기존 회귀의 실제 동의 준비와 이전 저장 조건을 명시하는 도우미입니다.
- `tests/test_server_allocation.py`: 서버 합계·결합·7/7·공유/반환·동의 선검증·재처리·구버전 호환·디스크 이어하기·롤백·실제 Tk 및 해상도 30개 검증. `tests/test_server_ui_preview.py`는 독립 A~F 시안 25개 검증을 유지합니다.
- `tests/test_allocation_plans.py`: 배정안 고유성/순서/합계·직접 선택과 실제 슬롯 일치·고객 조건/동의·공유 서버/선택적 반환·오래된 선택·DB 실패 원자성·디스크 이어하기·구버전 호환·실제 Tk 선택/재조회/세 해상도 28개 검증
- `tests/test_hardware.py`: 개별 장애·가용량 분리·영향 작업/공유 중단·20분 복구·최대 3개 이전안·정상 슬롯 우선·10분 준비·진행/모드/기한/총점유 보존·원자성·최신 위치 복원·이전 저장·네트워크 독립·실제 Tk 세 해상도 49개 검증
- `tests/test_story.py`: 모드 선택·모드별 DB 독립·첫 출근 안내·실제 조작/작업량·별도 첫 업무 완료·단계별 디스크 이어하기·건너뛰기 불변성·사건 분리·저장 실패 복구·실제 Tk 세 해상도 42개 검증
- `tests/test_story_patch.py`: 점유 색상·실제 미리보기/운영 확인·10단계·이전 저장 호환·점수/기한/반환 결과·같은 루트 모드 왕복·저장/열기 실패·타이머 정리·실제 Tk 세 해상도 37개 검증
- `tests/test_story_dialogue.py`: 초상화/화자 변경·실제 행동 전 차단·사건별 대화/중복 차단·장면 선택 복습·이전 진행/완료 보존·표시 저장 실패·실제 배정/완료·대기 호출 정리·실제 Tk 세 해상도 27개 검증.
- `tests/test_story_slots.py`: 중앙 메뉴/실제 최대화·기존 완료와 새 슬롯 독립성·새 Chapter 전체 GUI 조작·점수/시간/자원 분리·슬롯 이어하기·다른 프로세스 중복 잠금·저장/초기 화면/전환 실패 29개 검증. 기존 테스트는 삭제/건너뛰지 않고 UI 흐름 변경이 필요한 준비 조작만 조정합니다.
- `tests/test_tutorial_ux.py`: 창 중앙/보조 모니터 좌표·단계별 대상·행동 전 차단·복원·정적 강조·동적 버튼·자유 운영·타이머/실패·GPU/장애 색상·실제 Tk 세 해상도/최대화 30개 검증. v0.9-1d에서는 피드백 창 흐름에 맞게 준비 조작을 조정합니다.
- `tests/test_popup_ux.py`: STORY/ACTION/FEEDBACK·실제 화면 요소 대비·요청 버튼 읽음 회귀/이어하기·조건/동의 표·카드 전체/키보드/미리보기·부분 창 실패/타이머·세 해상도/최대화 32개 검증. `tests/capture_popup_ux.py`는 메모리 DB와 선택 Pillow로 실제 Tk 렌더링을 캡처하며 `artifacts/v0.9-1d`에 10개를 보관합니다.
- `tests/test_v091e.py`: 구별되는 배정안·`배정안 N (추천)` 표시·고객 요청서 큰 요구량/세 해상도·Chapter 완료창 중앙 배치 9개 검증. 배정 검토는 비교 창에서 계획을 직접 선택해야 완료하며 탭/열기만으로는 완료하지 않습니다. 시간 교육은 +10/+30/+60분을 하나의 대상으로 묶습니다.
- `tests/test_pointer_geometry.py`: 안내 문구 위치를 대상 사각형에서 계산하는 순수 함수 5개 검증(창 없음). 탭 안내는 `ServerPanel.tutorial_rect()`의 실제 탭 좌표를 사용합니다.
- `aidc/story/chapter2.py`와 `tests/test_chapter2.py`: Chapter 2 진행(`Chapter2Progress`), 연습 슬롯(`StoryProgress.practice`, `GameSession(start_chapter=2)`), 전용 요청 조건(`game.SCENARIOS`·`GameState.scenario`, 자유 운영/Chapter 1에는 적용하지 않음), 판단 자료(`chapter2_briefing_lines`, `allocation_impacts`)와 결과 기록(`chapter2_result`), 성공/실패 판정(`chapter2_job_state`의 `late_certain` 예측은 내부 판단일 뿐이며 `chapter2.failure`는 만료·거절·재처리 종료·기한 초과 완료에서만 기록하고 `failure_seen`으로 한 번만 안내, `chapter2_retry_available`은 시도한 대응이 있을 때만 직접 선택 재도전 제공)과 종합 평가(`chapter2_evaluation`: 미처리·실패 0점의 평균) 55개 검증(창 없음). 스토리 JSON 선택 필드 `chapter2`/`practice`로 저장하며 기존 슬롯 기록은 변경하지 않습니다. 재도전은 항상 새 슬롯입니다. `tests/test_chapter2_gui.py`는 작성만 했고 미실행입니다.
- v0.9-2b-1 `tests/test_allocation_flow.py`: 메인 [배정 설정·선택]은 설정창을 열기만 하고 `AllocationDialog` 최종 버튼에서만 배정을 요청합니다. `GameSession.allocation_mode_rows()`(조회 전용)·`start_blocker()`(직접 선택 필수, 상황 변경 시 재확인)·`ScrollArea`(가운데 스크롤+고정 하단 버튼)·`version.py`를 검증합니다. `tests/test_allocation_flow_gui.py`와 기존 GUI 테스트의 `start_via_dialog` 조정은 작성만 했고 미실행입니다.
- `result_summary.py`와 `tests/test_result_summary.py`: 결과 요약(`job_summary`, `chapter2_summary`, `chapter1_summary`, `free_result_lines`)과 결과별 고객 반응(`customer_reaction`)을 Tk·저장 없이 기록에서 계산합니다. 개별 고객 성공과 Chapter 미션 성공을 구분하고, 수행하지 않은 요청에는 점수를 만들지 않으며, 반응은 결과 확정 시 한 번만 기록합니다. `chapter_dialog.py`는 요약표 먼저·분석 아래·상세 접기 구조입니다.
- v0.9-2a-4 `tests/test_chapter2_balance.py`: 새 Chapter 2는 `ch2_jp` + `ch2_us_v2`(미국 작업 70 → 고성능 70분/절약형 100분, 기한 100분, 최종 배정 120분). 이미 쓰인 `game.SCENARIOS` 이름의 수치는 바꾸지 않고 새 이름으로 추가하며 `chapter2.CHAPTER2_SCENARIOS`에서 새 시작에만 연결합니다(기존 `ch2_us` 슬롯 보존). 전략 A~E(순차 고성능 실패·미국 선행 실패·일본 고성능+미국 절약형 동시 성공·불리한 배정 위치·시간 버튼), 확정 전 안내 없음, 동의, 종합점수, 구 슬롯 호환, 저장 실패 롤백 22개 검증. `chapter2_comparison_lines()`는 정답 없는 두 고객 비교(조회 전용), `failure.blocker`/`failure.after`는 저장된 시각·배정 위치로만 판정, `chapter2_result()["highlights"]`는 성공 설명입니다. `GameState.estimate_minutes`는 부동소수점 오차를 반올림해 예측과 실제 완료가 일치합니다.
- `tests/test_balance.py`: 고정 접수 일정·시드에서 전략 A/B/C 비교. `python -m tests.test_balance`로 수치 출력
- v0.9-3a `aidc/story/chapter3.py`와 `tests/test_chapter3.py`: `Chapter3Progress`(11단계: 브리핑→A/B 각 시작·장애·진단·대응·종료), `network_diagnosis()`, 시나리오 `game.SCENARIOS['ch3_path'|'ch3_bw']`의 `incident`(결정적 40% 발생). `GameState.incident_kind`가 있을 때만 원인별 대응을 쓰며(복구=`link_ok` 그리고 필요≤가용) 없으면 기존 `resolve()` 경로를 유지합니다. 경로 단절은 우회만, 대역폭 부족은 압축만 복구합니다. `view_network_diagnosis()`로 진단창을 연 뒤에만 대응할 수 있고, `records`는 재처리와 무관하게 장애·대응 기록을 보존합니다. Chapter 2 성공 슬롯에서만 `start_chapter3()`, 독립 연습은 `start_chapter=3`(`StoryProgress.practice_chapter=3`, Chapter 1·2 기록 없음)이며 재도전은 항상 새 슬롯입니다. 스토리 JSON 선택 필드 `chapter3`/`practice_chapter`로만 저장하고 SQL은 변경하지 않습니다. `network_dialog.py`·`Chapter3CompleteDialog`·모드 메뉴의 Chapter 3 버튼은 작성만 했고 `tests/test_chapter3_gui.py`는 미실행입니다. 비GUI 47개 검증.
- v0.9-3a-1 `tests/test_chapter3_flow.py`: 장애 안내 구조·결과 카드(`chapter3_card`, 기록 기반)·3회 실패 후 흐름(자동 이동 없음, 재처리/최종 보고 유지)·결과표를 비GUI 18개로 검증합니다. 카드/진단창/결과창 UI는 작성만 했고 `tests/test_chapter3_gui.py`는 미실행입니다.
- v0.9-3a-2 `tests/test_chapter3_recovery.py`: 복구 준비/정상 실행 구분 표시(`recovery_status_lines`, `story_objective`)·복구 중 다른 고객 처리·저장 이어하기·실패 경로 유지를 비GUI 17개로 검증합니다. 복구 후에는 [네트워크 진단]/불필요한 지연 안내 버튼이 남지 않습니다(화면 검증은 미실행 GUI 테스트).
- v0.9-3b `aidc/story/chapter3b.py`와 `tests/test_chapter3b.py`: `Chapter3bProgress`(11단계), 시나리오 `ch3b_jp`/`ch3b_sg`(`hardware_fault` 40%, Server A), 장비 진단(`hardware_diagnosis`·`view_hardware_diagnosis`)을 연 뒤에만 `begin_server_repair`/`migrate` 가능, 선택 시점 예상(`_record_hw_choice`)·결과 카드·결과표(`chapter3b_result`). 기존 하드웨어 엔진(복구 20분·이전 10분·원장 재검증)을 재사용하고 Chapter 3a 성공 슬롯에서 `start_chapter3b()`, 독립 연습은 `start_chapter='3b'`(`practice_chapter='3b'`)입니다. 기한 초과 완료만 미션 실패이며 예측으로 실패시키지 않습니다. 비GUI 29개 검증, `HardwareDiagnosisDialog`·버튼·메뉴는 작성만 했고 `tests/test_chapter3_gui.py` 3b 클래스는 미실행입니다.
- v0.9-4a `aidc/learning/lab_model.py`/`aidc/learning/lab_terminal.py`/`engineering_lab.py`/`aidc/ui/ui_kit.py`와 `tests/test_engineering_lab.py`: `observe(session, rid)`는 불변 `LabObservation`(시각·작업·서버 원장·주/백업 경로·구간 상태)을 만드는 **읽기 전용** 관찰 모델이며 모든 Lab 탭과 터미널이 같은 결과를 씁니다. `lab_support()`는 Chapter 3a `ch3_path`(미션 A, 3b 시작 전)만 허용하고 다른 경우 이유를 돌려줍니다. 게임에 없는 IP/라우터/인터페이스는 `LAB_NETWORK` 교육용 가상 설정(실제 장비 아님 표시)입니다. `run_command(line, observation)`는 객관식(`choice_command`)·블록(`assemble`/`block_feedback`)·직접 입력이 공유하는 허용 목록 해석기·결과 생성기입니다(`help`/`ping [-c N]`/`ip addr`/`ip route`/`clear`, `shlex` 토큰화, 셸 기능·상태 변경 명령 거부, os/subprocess/eval/exec 미사용). Lab은 세션 변경 메서드를 호출하지 않고 관제실 `refresh()` 때 다시 계산하며, 조치는 관제실 기존 대응을 사용합니다. 학습 단계/`LabLearningTrace`는 메모리 전용으로 운영 점수·저장과 분리합니다. 새 저장 필드·SQL 변경 없음. `aidc/ui/ui_kit.py`(상태 칩·게이지·기본 버튼)는 새 화면부터 점진 도입합니다. `_perform()`은 교육 단계가 바뀐 동작에서 강조를 피드백 표시 뒤로 미룹니다(`highlight_deferred`, Chapter 1 금색 강조 순간 점멸 수정). 비GUI 30개 검증, `tests/test_engineering_lab_gui.py`는 작성만 했고 미실행입니다.
- v0.9-4a-1 `aidc/learning/training.py`와 `tests/test_training.py`: `TrainingProgress`(STAGES=structure·tool·assemble·terminal·independent, 현재/완료 Stage·학습 행동 `actions`·답변 `answers`, 정규는 순서 검증·연습은 자유 선택)를 스토리 JSON 선택 필드 `training`으로 저장합니다(SQL 변경 없음, 필드 없는 슬롯 호환). 정규 연수는 `training_unlock_reason()`이 Chapter 3b 성공 **정규** 슬롯에서만 허용하고, 연습은 `GameSession(start_chapter='lab')`(`practice_chapter='lab'`)입니다. 연수 사건은 같은 슬롯의 새 `ch3_path` 요청이며 기존 Chapter 기록을 바꾸지 않습니다. Stage 통과는 `_atomic()`에서 기록·실제 상태로만 판정합니다(구간 DOWN 선택+영향 질문 / ping 선택+한계 질문 / `-c`·서버 주소 ping 블록 실행+응답 수 / 터미널 직접 관측 3종+사실 분류 / 조치 전 증거→원인→기존 `respond()` 복구→조치 후 재확인). `training_command`·`training_answer`가 잠긴 Stage·입력 방식을 거부하고, 정규 연수 사건은 `training_response_locked()`로 Stage 5 판단 전 대응을 막습니다. 끝난 사건은 `restart_training_incident()`(같은 미션의 열린 요청이 끝난 뒤). `lab_mode()`: training/practice/preview(Chapter 3a는 관찰만). Lab 첫 탭 [연수 진행], `TrainingResultDialog`, 모드 메뉴 [Engineering Lab 연습]. Stage 5는 이미 경험한 사건의 시연용 골격이며 숙련도 인증이 아닙니다. 비GUI 27개 검증, `tests/test_training_gui.py`는 작성만 했고 미실행입니다.
- v0.9-4a-2 `tests/test_training_flow.py`: `STAGE_INFO[...]['needs']`(Stage 1·5=`fault`)와 조회 전용 `GameSession.training_readiness(stage)`(setup=미배정 / waiting=실행 중·장애 전 / ready / restart·finish=사건 종료 / act·verify=Stage 5 조치 전후)가 목표 카드(`training_status()['headline']`)·Stage 지도 배지(`TrainingProgress.badge`, `training.BADGES`, 잠금 해제 조건 `hint`)·관제실 목표(`training_objective`)·구조도 안내의 공통 기준입니다. 끊어진 구간이 없으면 `training_select_segment`는 기록·저장 없이 안내만 돌려주며, 끝난 사건의 DOWN 표시는 Stage 1 대상이 아닙니다. `stage5_verified`는 조치 전 관측 이후의 응답만 인정합니다. Lab 구조도는 구간의 모든 그림 요소에 `pick:<구간>` 태그(선택 영역 26px·마우스 올림 표시)를 쓰고, Stage 1 통과 전에는 ✕·DOWN 글자·결론 문장을 숨깁니다. 하단 고정 주요 행동은 `PrimaryButton(strong=True)` 하나이며, Lab에서 마지막 Stage를 통과하면 `on_result`로 결과 화면을 엽니다. 새 저장 필드·SQL 변경 없음. 서버 → 고객 작업은 `job-relation`(작업 배정 논리 관계, 네트워크 링크·선택 대상 아님)이며 `job-link`는 구간으로 받지 않습니다. 작업 상황 문구는 `lab_model.job_symptom()`, 새 사건이 필요한 이유는 `GameSession._training_incident_reason()`(readiness의 `reason`)에서 계산합니다. 진단창 → Lab 이동은 `lab_model.diagnosis_lab_target()`이 가능할 때만 `NetworkDiagnosisDialog(on_open_lab=...)` 버튼을 만들고 `SimulatorApp.open_lab_network(rid)`가 진단창 종료 뒤 [네트워크 구조] 탭을 엽니다(`tests/test_diagnosis_lab.py` 5개). 비GUI 26개 검증, `tests/test_training_gui.py`의 `StageFlowGuiTests`는 작성만 했고 미실행입니다.
- `aidc/ui/terminal_clipboard.py`와 `tests/test_terminal_clipboard.py`: Lab 가상 터미널의 출력 드래그 복사·입력창 우클릭 붙여넣기(줄바꿈 제거·자동 실행 없음). 화면 입력만 다루며 명령 해석기/보안 정책은 변경하지 않습니다. 가짜 위젯 13개 검증(창 없음).
- `aidc/story/onboarding.py`·`tests/test_onboarding.py`(짧은 튜토리얼 1건/제1장 첫 근무 3건), `aidc/ui/result_presentation.py`·`result_widgets.py`·`tests/test_result_ux.py`(실패 원인 3단 설명, 결과 버튼 정리), `tests/run_headless.py`(Tk 생성을 막는 비GUI 러너: `python -m tests.run_headless`)가 v0.9-4b 플레이 피드백 반영의 일부입니다. 시간 진행은 [⏩ 시간 빨리감기] 하나의 묶음으로 안내합니다. 흰색 점등 원인은 미확정이며 팝업 숨김→배치→표시로 방어만 했습니다(CHANGELOG 참고).
- v0.9-4b 게임 UI 리디자인: `aidc/ui/goal_card.py`(관제실 위쪽 현재 목표 카드: 단계 배지·짧은 제목·행동 하나·단계 표시·선배 한마디), `OnboardingProgress.card/pages`(튜토리얼/첫 근무를 5단계로 표시, 시작 대화는 짧은 3쪽), `aidc/ui/result_widgets.py`/`result_presentation.py`의 카드·타일·`complete_actions`(결과 버튼 최대 3개·주요 행동 1개), 배정 설정창(요약 카드→모드 카드 2장+배지→배정안 카드, 경고 카드, 고정 하단), `window_placement.frame_offset`(숨긴 대화창의 제목줄 오프셋 보정)이 포함됩니다. `tests/test_ui_redesign.py` 23개(창 없음). 실제 화면 배치는 수동 확인 대상입니다.
- 튜토리얼 UI 정밀 수정: `center_dialog`는 최상위 창 기준으로 계산하고 표시 뒤 실제 좌표를 측정·보정합니다(`corrected_outer`, `placement_record`, `dialog.placement`, `SRS_PLACEMENT_LOG=1`). 교육 대화는 데이터에서 의미 단위로 개행합니다(마침표 일괄 치환 금지). `TutorialHighlight`는 대상의 `tutorial_parts()`가 있으면 버튼마다 테두리를 칩니다(`time_group`). 목표 카드에는 금색을 쓰지 않고 금색은 실제 조작 버튼 강조에만 씁니다.
- ui-consistency-001 `aidc/ui/job_status.py`와 `tests/test_job_status.py`(비GUI)·`tests/test_ui_consistency_gui.py`(실제 Tk): 장비 장애는 네트워크 phase와 독립이라 `running`으로 남으므로, 관제실 하단 배지·진행 목록·요청함·Inspector·제4장 카드 '현재 상태'는 `job_status(session, run)`(장비 장애/장비 복구 중/작업 이전 준비 중/정상 재개, 조회 전용)로 같은 문구·색을 씁니다. 진단창·대응 카드 제목은 `CHAPTERS[...].label`(제3장/제4장)을 호출자가 넘기며 내부 `chapter3b` 키·`chapter_label`은 유지합니다. 이전 계획 창도 배정창처럼 닫힐 때 `story_work_window_closed`로 결과 카드를 바로 확인합니다. 제4장 카드 행은 '선택 당시 결과'·'선택 시 예상 완료'(기록)와 '현재 상태'(현재 판정)로 구분합니다. 기록: `docs/qa/ui-consistency-001/report.md`.
- chapter5-ux-001 `tests/test_chapter5_ux.py`(비GUI 6)·`tests/test_chapter5_ux_gui.py`(실제 Tk 6): Lab 헤더는 모드 칩(제목 옆)과 창 폭에 맞춰 줄바꿈되는 `요청 #N · 고객 / 국가 · 업무` 줄로 나뉩니다. 조회 전용 `GameSession.training_job_status()`가 연수 요청의 현재 네트워크·고객 작업 상태(복구 준비/진행/정상 완료·반환 등)를 계산하며, `TrainingResultDialog`의 '현재 상태' 표(관제실 `refresh()`가 열린 창을 다시 읽음)·Lab 완료 목표·관제실 목표가 함께 씁니다. Stage 5 통과 조건·저장 형식은 그대로입니다. 기록: `docs/qa/chapter5-ux-001/report.md`.
- ui-polish-001 `tests/test_ui_polish_gui.py`(실제 Tk 5): Lab 연수 진행률 게이지는 보조 문구를 제목 줄에 합칩니다(`진행률 · 통과한 Stage`, 공용 `Gauge`는 그대로). `show_story_help()`는 `StoryDialogueDialog(show=False)`로 숨긴 채 만들고 대화 기록 뒤 `after_idle → after(0)`로 `show_window()`를 예약합니다(idle 콜백 안에서 `center_dialog`를 부르면 배치가 틀어짐). `MessageDialog.reveal()`은 페이지 글 전체 표시이므로 자식에서 같은 이름을 쓰지 않습니다. 흰 프레임 측정 도구: `tests/qa/flash_bench.py`. 기록: `docs/qa/ui-polish-001/report.md`.
- dpi-review-001 `aidc/ui/dpi.py`와 `tests/test_dpi.py`(비GUI 13): Windows 고배율 흐림은 DPI 비인식 + Windows 비트맵 확대가 원인입니다.
  - **실험 플래그:** `SRS_DPI_AWARE=system`일 때만 `main()`이 Tk 생성 전에 System DPI Aware를 켭니다. 설정 결과와 실제 상태를 확인한 경우에만 `GetDpiForSystem()/96` 배율을 쓰며, 실패하면 1.0입니다. **기본은 비인식이며 기본값 전환은 사용자 결정 사항입니다.**
  - **새 화면 코드 규칙:** 고정 px(창 크기·최소 크기, Canvas 크기·좌표, 고정 `wraplength`, Treeview 행·열, 격자 최소 크기)는 설계 기준(96DPI) px로 쓰고 다음처럼 배율을 적용합니다.
    - 일반 값: `dpi.px()`/`dpi.size()`/`dpi.geometry()`
    - Canvas: `dpi.logical_size()`로 그린 뒤 `dpi.finish_canvas()`(좌표만 확대, 글꼴은 Tk가 이미 실제 DPI로 키움)
    - 배율을 적용하는 함수: `center_dialog`·`place_near`·`fit_main_window`와 공용 `label(wraplength=정수)`
  - **독립 시안:** `server_ui_preview.py`는 import 규칙 때문에 `server_widgets.dpi`를 씁니다.
  - **테스트:** `tests.run_gui --dpi system`으로 같은 스위트를 인식 모드로 실행합니다. 테스트 창 크기는 `dpi.geometry(...)`, 설계 크기 비교는 `dpi.px(...)`를 씁니다.
  - **알려진 한계:** 글꼴은 정수 px 반올림으로 정확히 비례하지 않습니다(9~10pt 줄 높이 1.33~1.35배). Per-Monitor 인식은 Tk 8.6 미지원으로 범위 밖입니다.
  - 화면 측정 도구: `tests/qa/capture_dpi.py`. 기록: `docs/qa/dpi-review-001/report.md`.
- 3D Phase 6(Issue #7, 브랜치 `experiment/3d-global-operations-phase6`) `aidc/global_ops/`: **글로벌 고객 카탈로그 단일 원본** `catalog_v1.json`(21개 도시·13개국·32개 가상 고객·9개 업무 유형·32개 업무 템플릿·교대 3개)을 Python(`catalog.py`)과 3D(`src/catalog.js`)가 함께 읽습니다. 템플릿은 새 시나리오 키 `global_v1:<id>`로 `game.SCENARIOS`에 **추가만** 하며 같은 키를 다른 내용으로 바꾸면 오류입니다(v1 지문은 `tests/global_catalog_v1_fingerprints.json`). `GlobalSession(GameSession)`은 기존 접수·동의·원장·시간·기한·점수·저장 경로를 그대로 쓰고 교대 도착 일정·교대 결과(엔진 기록 집계)만 더합니다. 원본 변경은 `game.request_conditions`의 시나리오 `flexible` 선택 키, `GameSession.MODES`·`_extra_payload()` 훅뿐입니다. 저장은 3D 폴더의 `aidc_3d_global_NNN.db`(`mode='global'`)이며 요청마다 `conditions.catalog`에 의미를 고정합니다. 글로벌 장애 확률은 0(새 장애는 Phase 7). 테스트: `tests/test_global_catalog.py`·`tests/test_global_shifts.py`(비GUI 20), `engine/tests/test_global_adapter.py`, `tests/global-catalog.test.mjs`, 브라우저 `npm run qa:phase6`. 기록: `docs/3d-world-expansion/PHASE6_ARCHITECTURE.md`, `QA_REPORT_PHASE6.md`.
- 3D Phase 7(Issue #8, 브랜치 `experiment/3d-incident-response-phase7`) `aidc/incidents/`: **사건 콘텐츠 v1** `incidents_v1.json`(관측 11·원인 11(사건 10종+오진 후보)·조치 24·가상 배치·장애 대응 근무 A/B/C·연습)과 `IncidentSession(GlobalSession)`(경보→범위 확인→근거 수집→원인 판단→완화·복구→검증→보고의 상태 기계). 고객 업무는 카탈로그 v1 템플릿 그대로(지문 불변), 사건은 요청 번호에 연결된 `incident` 블록(유형별 지문 저장, 다르면 거부). 원인은 진단 전 화면 데이터에 없고, 관측은 그 장소(내 모니터·서버동·네트워크동·냉각 플랜트·UPS)에서만 기록, 가설은 기록한 근거로만 판정합니다. 영향은 `session.py`의 `_job_hold` 훅(기본 None)으로 실제 진행·기한·점수에, GPU 격리는 기존 FAULT/REPAIRING·이전 원장에 반영합니다. `GlobalSession`은 `SAVE_MODE`와 **브리핑 전 변이 잠금**이 추가됐습니다. 저장은 `aidc_3d_incident_NNN.db`(`mode='incident'`), 해금은 글로벌 교대 3 클리어 저장. 테스트: `tests/test_incidents.py`(비GUI 36)·`tests/incident_support.py`, `engine/tests/test_incident_adapter.py`, `tests/incident-pane.test.mjs`, 브라우저 `scripts/phase7-qa.mjs`·`phase7-regression.sh`. 기록: `docs/3d-world-expansion/PHASE7_ARCHITECTURE.md`, `QA_REPORT_PHASE7.md`.
- `tests/`: 자동화 테스트
- 테스트 명령: `python -m unittest discover -s tests -v` (Windows에서는 `py -m unittest ...`; GUI 테스트는 사용자 요청 없이 실행하지 않습니다.)

## v0.9-4b 작업 시 유의

- `main.py`, `session.py`, `story.py`, `engineering_lab.py`, `database.py`는 루트에 유지합니다. 작은 모듈의 import는 `aidc.<역할>.<모듈>`입니다.
- `mode='tutorial'`은 기존 제1장 교육을 사용하는 별도 저장입니다. 본편 진급에 사용하지 않습니다. 기존 `mode='story'`와 `practice` 의미는 유지합니다.
- 기존 슬롯의 중간 상태로 장 시작 체크포인트를 만들지 않습니다. 재도전은 복사본→새 슬롯이며 기존 DB 덮어쓰기·삭제는 금지합니다.
- 장 표시 메타데이터는 `aidc/story/chapters.py`, 체크포인트는 `aidc/storage/checkpoints.py`를 사용합니다. Lab 학습 과제(Stage)와 본편 장 번호를 구분합니다.

## Git 관리

- 사용자가 명시적으로 요청했을 때만 Commit과 Push를 진행합니다.
- 작업 전에 기존 변경 사항을 확인합니다.
- 업로드할 파일을 확인하고, 데이터베이스 파일·개인정보·인증 정보·임시 파일이 실수로 포함되지 않도록 합니다.
- 사용자가 요청하지 않은 파일을 삭제하거나 기존 작업을 초기화하지 않습니다.
