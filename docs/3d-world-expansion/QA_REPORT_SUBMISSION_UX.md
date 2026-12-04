# 제출 전 사용성 QA — Issue #12

2026-12-04, `fix/pre-submission-game-ux`. 새 Phase·사건·SQL 구조·기본 게임 규칙은 변경하지 않습니다. 재부팅 전 작업과 재개 뒤 검증을 구분합니다.

## 최종 결과 (Claude Code 인계 후, 2026-12-04)

| 검사 | 결과 | 증거 |
| --- | --- | --- |
| 사용자 저장·과거 QA·미추적 파일 보호 | 2,698개 변경 0 | `qa/submission-ux/protection-result.json` |
| 제출 전 실제 플레이 UI (튜토리얼 정상/비정상 순서, 제1·2장, 제2장 실패·재도전) | 4/4, page 오류 0 | `qa/submission-ux/claude-final-2/report.json` |
| 영향 범위 직렬 회귀 | 7/7 묶음: release 7 · Linux 연습 10 · 제1~5장 9 · Phase 10 6 · 어댑터 70 · JS 64 · 생산 빌드 | `qa/submission-ux/claude-regression-2/results.json` |
| Python 비GUI 전체 | 1,005개 OK (Tk GUI 311개 제외) | `qa/submission-ux/claude-python-headless.log` |

이전 실행 이력: Codex `resume-final` 4/4 → `resume-regression-final` story 8/9(150% 상단 바 실패, 아래 참고) → Claude Code `claude-final` 4/4 · `claude-regression` 7/7 → 캡처 검토로 찾은 결함 수정 뒤 `claude-final-2` 4/4 · `claude-regression-2` 7/7. 실패한 증거 폴더도 덮어쓰지 않고 보존합니다.

Python 로그에 있는 `NativeCommandError` 표기는 Windows PowerShell 5가 unittest의 표준 오류 스트림(진행 점과 결과)을 포맷한 것입니다. 테스트 자체는 프로세스 종료 코드 0, `Ran 1005 tests ... OK`입니다.

## 실제 UI 검사

설치된 Chrome를 headless로 실행하고 Playwright 임시 프로필·OS 임시 저장·별도 포트를 사용했습니다. 상태 변경은 실제 클릭·키 입력으로만 수행하며 `worldQA`와 스냅숏은 판독에만 사용합니다. 자동 시간은 명시적으로 끄고 시작합니다.

1. 세계지도에서 출발지를 확인하기 전에 요청 읽기→배정→시작→서버 장애→복구→재확인→완료를 수행합니다. 출발지를 나중에 확인해도 끝난 배정을 다시 요구하지 않고 결과 보고로 진행합니다.
2. 정상 튜토리얼 전체에서 한 개의 유효한 코치 목표, 선택한 슬롯과 3D 예정 슬롯 일치, 미리보기 랙 전환의 스냅숏 불변·추가 엔진 행동 0, 서버동 바로 이동, 시작·복구·사후 확인·자원 반환·보고 뒤 코치 해제를 검사합니다. 선택 직후 엔진 프로세스를 재시작하고 새로고침해 같은 슬롯·선택·진행 상태를 확인합니다.
3. 제1장 3건과 제2장 병행 업무를 실제 요청 확인→배정→선택 랙 이동→작업 시작→완료 흐름으로 진행합니다.
4. 제2장 시작 체크포인트를 실제 메뉴에서 새 슬롯으로 열어 순차 고성능 배정으로 기한 실패를 만듭니다. 실패 원인·점수·자원·재도전/계속/메뉴 버튼을 접힌/펼친 상세에서 스크롤 없이 확인하고, 재도전이 새 슬롯인지 확인합니다.

## 이미지 직접 검토와 수정

자동 단정 외에 실제 캡처를 열어 전체 화면과 작은 3D 장면을 직접 확인했습니다.

- 기존 `review1/01-plan.png`: 서버동 이동 버튼이 미리보기 아래에 밀리고 안내 문구가 중복됐습니다. 작업 폴더에 남아 있던 `review2`에서는 주 행동이 위로 이동하고 코치가 간결해졌습니다.
- `resume-review3/tutorial-selected-plan.png`와 `tutorial-selected-plan-1920.png`: 1366×768·1920×1080의 이동 버튼이 보입니다. 랙 미리보기는 실제 장면이지만 측면이 커 GPU를 비교하기 어려웠습니다. 실행 종료 후 미리보기 카메라를 전면 쪽으로 옮겼습니다.
- `resume-final/tutorial-selected-plan.png`, `preview-detail.png`, `tutorial-selected-plan-1920.png`: 전면 GPU와 선택 랙 전환 버튼을 확인했습니다. 1366×768에서는 주 행동을 고정하고 미리보기의 상세 원장을 내부 스크롤로 확인합니다. 전체 페이지 스크롤은 요구하지 않습니다.
- `resume-final/tutorial-focused-rack.png`: 서버동 이동 후 선택한 실제 랙·예정 GPU·작업 시작 버튼이 함께 보입니다.
- `resume-final/chapter2-failed-1920.png`와 `chapter2-failed-details.png`: 실패 원인과 핵심 수치가 먼저 보이고 상세를 펼쳐도 재도전·계속·메뉴가 화면 안에 남습니다. 실패는 실제 엔진의 10분 기한 초과입니다.

![최종 1366×768 배정 화면](qa/submission-ux/claude-final-2/tutorial-selected-plan.png)

![최종 실패 요약](qa/submission-ux/claude-final-2/chapter2-failed-1920.png)

## 인계 후 발견·수정 (Claude Code)

- `resume-regression-final/story/fail-7.png`: 150% 배율(1280×720)에서 상단 버튼이 모두 두 줄로 깨지고(+10/분, 메뉴 · 모/드) 시계 상자가 상단 바를 벗어났습니다. 검사 기준은 그대로 두고 상단 바를 한 줄로 고정했습니다. 긴 모드 배지는 말줄임으로 줄이고 전체 문구는 `title`로 남겼습니다.
- `claude-final/tutorial-diagnose.png`: 장애 경보 토스트가 지금 눌러야 할 금색 버튼 [관제동 · 내 자리]를 덮었습니다. `claude-final-2/tutorial-diagnose.png`에서는 토스트가 3D 화면 아래쪽에 있고 버튼과 안내 꼬리표가 보입니다.
- `resume-final/tutorial-selected-plan.png`: 배정안 선택 토스트가 미리보기 A-01 버튼을 가렸고, 안내 꼬리표가 이동 버튼 아래 설명 줄을 가렸습니다. `claude-final-2/tutorial-selected-plan.png`에서는 선택 성공 토스트를 끄고(실패·힌트는 유지) 설명 줄을 버튼 위로 옮겼습니다.

![개선 전 배정 화면](qa/submission-ux/before/01-plan.png)

![최종 장애 대응 화면](qa/submission-ux/claude-final-2/tutorial-diagnose.png)

## 회귀 실행 이력

- 첫 `resume-regression`의 릴리스 검사 2는 `strict mode violation`으로 실패했습니다. 새 결과 모달의 접힌 회고와 현재 내 모니터 결과 탭의 같은 요청 회고를 전역 선택자가 모두 찾았습니다. 게임 판정 오류와 구분하며, 테스트를 실제 결과 탭 안으로 한정한 뒤 새 증거 폴더에서 재실행합니다. 실패 증거를 덮어쓰지 않습니다.

## 범위와 제한

- 새 슬롯·튜토리얼 v1 안내 기록 호환은 어댑터 테스트와 실제 엔진 재시작으로 확인합니다. 사용자 DB를 열어 진행하거나 마이그레이션하지 않습니다.
- 서버홀·냉각·네트워크실의 기존 형상은 유지합니다. 조명·재료·초점·가독성 개선이며 새로운 시설 밀도나 외부 에셋을 추가했다고 주장하지 않습니다.
- 이번 회귀는 변경의 영향이 있는 기존 릴리스 기능, Linux 연습/확대 화면, 제1~5장, Phase 10을 대상으로 합니다. Phase 4~10 전체 14단계 회귀를 다시 실행한 결과로 표현하지 않습니다.
- Tk GUI 311개는 미실행입니다. 실제 Windows DPI 설정 변경 대신 기존 Chrome의 150% 배율 에뮬레이션을 사용합니다. 사용자의 수동 플레이 만족도는 자동 QA로 대신할 수 없습니다.
- 작업 브랜치 `fix/pre-submission-game-ux`에 기능 단위로 일반 커밋하고 같은 이름의 원격 브랜치로 Push했습니다. main은 갱신하지 않았습니다.
