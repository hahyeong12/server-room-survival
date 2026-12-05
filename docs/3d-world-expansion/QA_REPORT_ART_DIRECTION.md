# 최종 3D 아트디렉션 수정 QA

- 날짜: 2026-12-05 (한국 시각), 기준 `94fdbab`, 브랜치 `experiment/pre-submission-visual-polish`.
- 화면·검사 코드 커밋: `202ef4194cd9ab28550151fa24ade3c5ec45a939`. 문서·실행 증거는 후속 일반 커밋에 기록합니다.
- 환경: Windows / 설치된 Chrome / WebGL2 / ANGLE D3D11 / RTX 5070. 테스트 저장은 OS 임시 폴더만 사용합니다.
- [전후 비교 갤러리](qa/art-direction/comparison.html) · [재료·조명 설계](ART_DIRECTION_DESIGN.md) · [작업 기록](WORK_LOG_ART_DIRECTION.md).
- 범위: 시각적 방향 수정. main 통합·3차 제출 검수·새 Phase·README 철학 본문 수정은 진행하지 않습니다.

## 실제 화면 검토

기존 `claude-final`과 새 기준선, 1차 캡처, 보정 후 최종 캡처를 이미지 도구로 직접 열었습니다. 색감과 실재감은 아래 관찰에 따른 판단이며 **자동 QA PASS가 미술적 완성도를 보증하지 않습니다**.

비교 갤러리도 Chrome에서 17개 장면을 전환해 전후 원본 34개 이미지의 로드·한글 제목·pageerror 0을 확인했습니다([검사 결과](qa/art-direction/gallery-check.json)).

| 장면 | 실제 캡처 | 직접 검토한 차이와 남은 한계 |
| --- | --- | --- |
| 세계지도 | [전](qa/visual-polish/claude-final/02-world.png) / [후](qa/art-direction/final/02-world.png) | 바다가 짙은 파랑으로 바뀌고 대륙·배경망이 구분됩니다. 기존 평면 모식이며 새 실제 해저 경로를 만든 것은 아닙니다 |
| 울산 캠퍼스 | [전](qa/visual-polish/claude-final/03-campus.png) / [후](qa/art-direction/final/03-campus.png) | 건물 외벽·지붕·아스팔트·콘크리트와 잔디가 구분됩니다. 주변 공단은 단순한 창고 모델입니다 |
| 관제실 전체 | [전](qa/visual-polish/claude-final/04-noc.png) / [후](qa/art-direction/final/04-noc.png) | 백색 벽·회색 카펫·목재 책상·짙은 의자·파랑/흰색 모니터가 분리됩니다. 정상 상황판은 녹색 상태 칸을 유지합니다 |
| 내 자리 | [전](qa/visual-polish/claude-final/05-desk.png) / [후](qa/art-direction/final/05-desk.png) | UI는 중성 회색이며 기존 글자·버튼·배치는 유지합니다. [모니터 닫기 뒤 1920 화면](qa/art-direction/detail-final/noc-1920.png)에서 실제 작업 공간이 보입니다. 좁은 화면은 UI가 여전히 큽니다 |
| 실제 서버동 | [전](qa/visual-polish/claude-final/07-hall-ceiling.png) / [후](qa/art-direction/final/07-hall-ceiling.png) | 이중 바닥·흑연색 랙·은회색 섀시·천장 트레이·백색 작업등이 구분됩니다. [실제 통로 이동](qa/art-direction/final/07-aisle-walk.png)으로 깊이를 확인했습니다 |
| GPU 미리보기 | [전](qa/visual-polish/claude-final/06-plan-1920.png) / [후](qa/art-direction/final/06-plan-1920.png) | 같은 실제 랙·카메라에서 금속 면·환기구·GPU 번호·예정 테두리가 구분됩니다. [1280 화면](qa/art-direction/final/06-plan-zoom150-equivalent.png)은 번호가 작지만 랙 선택·다음 행동은 보입니다 |
| 냉각 플랜트 | [전](qa/visual-polish/claude-final/08-cooling.png) / [후](qa/art-direction/final/08-cooling.png) | 은색 배관·공급/환수 식별띠·노랑 커플링 커버·파랑 모터·빨강 밸브가 구분됩니다. 1차의 오른쪽 등 기구 표식 가림은 제거했습니다 |
| 네트워크동 | [전](qa/visual-polish/claude-final/08-network.png) / [후](qa/art-direction/final/08-network.png) | 검정 랙·회색 패널·노랑 광섬유·파랑/주황 패치선이 구분됩니다. 포트 LED와 계기는 기존 엔진 판독을 따릅니다 |

추가로 [전력동](qa/art-direction/final/08-power.png), [UPS실](qa/art-direction/final/08-ups.png), [장애](qa/art-direction/final/09-fault.png), [복구](qa/art-direction/final/09-recovered.png), [결과](qa/art-direction/final/10-success.png)를 직접 열었습니다. 장애는 해당 랙의 빨강 LED·테두리로 남고 주변 정상 랙은 정상입니다. 실사급 세부 모델이나 모든 각도의 라벨 가독성을 달성했다고 주장하지 않습니다.

## CSS와 Three.js 변경

- CSS 2개: 패널·배경을 중성 회색, 선택을 제한된 파랑으로 교정했습니다. 두 파일의 기준선과 현재 내용에서 주석·색상 토큰을 제외한 나머지가 동일함을 확인했습니다. 글자/버튼 크기·배치·튜토리얼 강조·Linux 확대 규칙은 유지합니다.
- Three.js 4개: 회녹색 재질·금속/바닥/모니터 텍스처, 흰 작업등과 실제 광원, 관제실 카펫/책상, 펌프 커버/배관 식별띠, 패치선, 캠퍼스 외벽/지붕/보행 턱, 지도 재료를 수정했습니다. 상세 값은 설계 문서에 있습니다.
- 정상 LED 주변광 0, Bloom 강도 0.20→0.12·반경 0.45→0.30·문턱 1.05→1.15. 녹색은 잔디·정상 LED·기존 정상 계기에 남깁니다. 점유색·장애 경보를 일괄 파랑으로 바꾸지 않았습니다.

## 실제 UI·엔진·조명 정합성

- [새 기준선](qa/visual-polish/art-before-20261205/report.json): 3/3, 19장. [1차](qa/art-direction/pass1/report.json): 3/3, 23장. [최종](qa/art-direction/final/report.json): 3/3, 23장, pageerror 0. [추가 검사](qa/art-direction/detail-final/report.json): 4/4, pageerror 0.
- 마우스 관제실 회전과 서버동 W 키 이동에서 카메라 좌표는 바뀌고 전체 엔진 스냅숏은 동일합니다.
- 배정안 1의 A `[0,1,2,3]` / B `[0,1]` / C `[0]`, 배정안 2의 A `[0,1,2,3]` / B `[0]` / C `[0,1]`을 미리보기 예정 슬롯과 정확히 대조했습니다.
- 현장 이동 뒤 선택안 유지·GPU 7개 점유, 장애, 20분 장비 복구, 새 관측, 정상 완료·GPU 반환·고객 보고까지 확인했습니다. 원장 계산과 `slotView()`/`ownerColor()`는 변경하지 않았습니다.
- 동일 장면/동일 WebGL 컨텍스트/두 클리핑 평면의 미리보기를 그린 뒤, 현재 공간의 주광·환경광·보조광 색/세기/위치가 복원됩니다.
- 30회 워밍업 후 추가 30회 랙 전환에서 기하 **140→140**, 텍스처 **66→66**, 엔진 스냅숏·행동 수·현재 조명이 같습니다. 모니터 닫기·복귀도 엔진 상태를 바꾸지 않습니다.

## 성능

같은 PC·같은 1366×768 CSS 뷰포트에서 기존 계기를 읽었습니다. 한 번 실행 결과이며 240 FPS 근처 상한의 영향을 받습니다. 세부 부품·작업등으로 부하는 늘었으며 저사양 GPU의 성능을 보장하지 않습니다.

| 장면 | 기준선 / 최종 FPS | 기준선 / 최종 draw calls |
| --- | ---: | ---: |
| 세계지도 | 240.00 / 239.98 | 697 / 697 |
| 캠퍼스 | 240.02 / 240.00 | 253 / 277 |
| 냉각실 | 239.98 / 240.00 | 330 / 362 |
| 네트워크동 | 240.02 / 239.98 | 470 / 508 |
| 관제실 | 239.22 / 238.42 | 655 / 667 |
| 선택 랙 | 240.02 / 240.00 | 278 / 284 |
| 서버동 전체 | 238.42 / 238.42 | 846 / 854 |

최초 지도 GPU 이동 평균은 워밍업을 포함하므로 정상 상태 비교에서 제외했습니다. 추가 검사에서 9초 안정화 후 `performance.now()`로 2.5초 동안 RAF를 계측했습니다.

| 최종 안정화 장면 | 실측 FPS | p95 간격 | GPU 계기 |
| --- | ---: | ---: | ---: |
| 세계지도 | 240.07 | 4.70ms | 3.07ms |
| 서버동 전체 | 237.63 | 4.90ms | 3.30ms |
| 선택 랙 | 240.03 | 4.60ms | 3.44ms |

새 그림자맵·WebGL 컨텍스트는 없습니다. 호출·기하·텍스처 수는 VRAM 바이트나 전체 GPU 사용량을 의미하지 않습니다. 다른 하드웨어·전경 창 조건 비교와 로딩 지연의 통계 검사는 하지 않았습니다.

## 직렬 회귀

실행 중입니다. 완료 후 원본 로그·JSON과 함께 기록합니다.

> 인계 후 확인(Claude Code): Codex가 시작한 `art-direction-regression-20261205`는 인계 시점에도 실행 중이었고, 코드를 건드리지 않고 끝까지 기다렸습니다. 결과 **10/10**(사용성 4·릴리스 7·Linux 10·스토리 9·Phase10 6·글로벌·선임 9·Python 1,005·어댑터 70·JS 64·빌드), [results.json](qa/visual-polish/art-direction-regression-20261205/results.json). 종료 직후 보호 검사 3,892·3,176·2,698개 변경 0.

## 저장·기존 증거 보호

기준선은 [protected-before.json](qa/art-direction/protected-before.json)입니다. 총 **3,892개** 중 **3,891개 SHA-256**, 실행 중인 `aidc_story_slot_004.db.lock` 1개는 OS 잠금을 우회하지 않고 크기·수정 시각만 비교합니다. DB 본체는 해시 대상입니다. 중간 변경은 0개이며 최종 검사는 회귀 종료 뒤 기록합니다.

기존 QA·미추적 파일·사용자 프로세스를 이동/삭제/종료하지 않았습니다. 신규 증거는 새 태그 폴더만 사용합니다. QA는 자동 시간을 OFF로 시작하며, 자동 시간 자체는 기존 릴리스 회귀로 검사합니다.

## 남은 시각적 부분과 검증 한계

- 150% 상당은 CSS 뷰포트·기존 DPI 에뮬레이션입니다. 실제 Windows 배율이나 Chrome 메뉴 줌을 바꾸지 않았습니다.
- 저폴리곤 컷어웨이·평면 지도·단순 직원/외곽 모델은 유지합니다. 근접 표면·작은 포트 라벨·좁은 화면의 긴 하단 단계명 축약은 남아 있습니다.
- 좁은 화면은 업무 UI가 넓습니다. 주변 공간은 기존 [모니터 닫기]/[관제실 전체]로 확인합니다.
- Tk GUI 311개, 다른 GPU/OS, 실제 설비/네트워크, 모바일은 검증하지 않았습니다.
- 게임 규칙·저장 형식·학습 판정·main·README 제작 동기/철학 본문은 변경하지 않습니다. 다음 단계는 시작하지 않습니다.

## Claude Code 인계 후 검수 (2026-12-05)

### 인계 상태와 보존

- 로컬 HEAD `202ef41`(Codex 화면·검사 코드 커밋, 원격 미반영), 원격 `94fdbab`. 추적 파일의 미커밋 변경 없음. 미추적: 이 보고서·작업 기록, `qa/art-direction/`(pass1·final·detail-final·비교 갤러리·보호 기준), 기준선 `qa/visual-polish/art-before-20261205`, 실행 중이던 회귀 폴더.
- 회귀가 끝난 뒤 Codex 문서·최종 캡처·각 실행의 JSON/로그를 원문 그대로 `3628a7a`로 커밋했습니다(중간 이미지는 로컬 보관).

### 직접 본 남은 문제와 수정

Codex 최종 23장을 이미지로 열어 평가했습니다. 서버동·관제실·랙 근접·미리보기·UI 패널은 회녹색이 사라지고 재질이 구분되었습니다. 남은 문제와 수정은 [설계 문서](ART_DIRECTION_DESIGN.md)의 인계 후 표에 있습니다. 요약:

| 장면 | 남은 문제 (Codex final) | 인계 후 최종 |
| --- | --- | --- |
| 세계지도 | 대륙이 밝은 민트색, 화면에서 가장 큰 녹색 면 | 흙빛 회갈색 대륙·짙은 파랑 바다 ([전](qa/art-direction/final/02-world.png) / [후](qa/art-direction/claude-final/02-world.png)) |
| 냉각·네트워크·전력·UPS | 네 방이 같은 흰 바닥·벽, 은색 배관과 밝은 캐비닛이 벽에 묻힘 | 방별 바닥·벽 재질과 짙은 걸레받이, 시설 내부만 낮춘 주광 ([냉각](qa/art-direction/claude-final/08-cooling.png) · [네트워크](qa/art-direction/claude-final/08-network.png) · [전력](qa/art-direction/claude-final/08-power.png) · [UPS](qa/art-direction/claude-final/08-ups.png)) |
| 울산 캠퍼스 | 주변 공단이 본 시설만큼 밝고 그림자 면도 밝음 | 공단 지붕·창고·탱크를 어둡게, 서버동 짙은 금속 외벽, 야외 환경광 1.55→1.15 ([후](qa/art-direction/claude-final/03-campus.png)) |
| 서버동 전체 | 바닥·벽 모두 흰색이라 깊이감이 약함 | 연회색 이중 바닥 타일과 벽 구분 ([후](qa/art-direction/claude-final/07-hall-ceiling.png)) |
| UI | 목표 단계 글자·완료 점·단계 칩·활성 버튼·경로 상자·토스트가 민트 | 강철 파랑. 정상·완료 상태와 고객 색은 녹색 유지 |

검토 순서: Codex `final` → 임시 확인 캡처 4회(스크래치, 증거 아님) → [`claude-pass1`](qa/art-direction/claude-pass1/report.json) 3/3 → 서버동 바닥·벽, 관제실 표지 보정 → [`claude-final`](qa/art-direction/claude-final/report.json) 3/3, 23장 → [`claude-detail`](qa/art-direction/claude-detail/report.json) 4/4. 세 단계 나란히 보기: [comparison-claude.html](qa/art-direction/comparison-claude.html). 실행 중에는 소스를 수정하지 않았습니다.

### 기능·GPU 슬롯

- 배정안 1: A `[0,1,2,3]` / B `[0,1]` / C `[0]`, 배정안 2: A `[0,1,2,3]` / B `[0]` / C `[0,1]` — 미리보기 예정 슬롯과 엔진 원장 일치. 작업 시작 뒤 A·B·C 슬롯 `mine`, GPU 7개 점유.
- 미리보기 전후 엔진 스냅숏·현재 공간 조명 동일, 마우스 회전·W 이동 전후 엔진 동일, 장애→20분 복구→새 관측→정상 완료·보고. pageerror 0.
- 워밍업 30회 후 추가 30회 미리보기 전환: 기하 140→140, 텍스처 66→66.

### 성능 (같은 PC·1366×768, 한 번 실행)

| 장면 | Codex final FPS / calls | 인계 후 FPS / calls |
| --- | ---: | ---: |
| 세계지도 | 239.98 / 697 | 240.02 / 697 |
| 캠퍼스 | 240.00 / 277 | 239.98 / 281 |
| 냉각실 | 240.00 / 362 | 240.00 / 370 |
| 네트워크동 | 239.98 / 508 | 240.00 / 516 |
| 전력동 | 239.98 / 258 | 240.00 / 266 |
| UPS실 | 239.98 / 256 | 240.02 / 264 |
| 관제실 | 238.42 / 667 | 236.85 / 665 |
| 선택 랙 | 240.00 / 284 | 240.02 / 284 |
| 서버동 전체 | 238.42 / 854 | 238.42 / 854 |

방마다 걸레받이 2개(+8 calls)가 늘었습니다. 안정화 후 실측: 세계지도 240.2fps(p95 4.6ms), 서버동 238.4(4.6ms), 선택 랙 240.0(4.5ms). 광원·그림자맵·WebGL 컨텍스트 수는 같습니다. 저사양 GPU는 측정하지 않았습니다.

### 직렬 회귀

- `claude-art-regression`: 사용성 4·릴리스 7·Linux 10 통과 후 스토리 단계 도중(14:13) 외부에서 Node/Python 프로세스가 모두 종료되어 중단(같은 시각 사용자가 띄워 둔 게임도 종료). 회귀 자체의 실패 판정이 아니며 부분 결과는 [results.json](qa/visual-polish/claude-art-regression/results.json)에 남겼습니다.
- 재실행 `claude-art-regression-2` **10/10**: 사용성 4·릴리스 7·Linux 10·스토리 9·Phase10 6·글로벌·선임 9·Python 비GUI 1,005·어댑터 70·JS 64·빌드 ([results.json](qa/visual-polish/claude-art-regression-2/results.json)). 기대값은 낮추지 않았습니다. Tk GUI 311개는 실행하지 않았습니다.

### 저장·증거 보호

- `protect_visual.py` 3,176개, `protect_submission.py` 2,698개 변경 0.
- `protect_art_direction.py` 3,892개: `saves/aidc_story_slot_004.db.lock` 1개만 다름으로 표시됩니다. Codex 기준선은 이 파일을 실행 중인 게임이 잠가 크기·수정 시각만 기록했는데, 게임이 종료되어 잠금이 풀리자 해시로 비교된 것입니다. 크기 1바이트·수정 시각이 기준선과 같고, 저장 DB 본체 `aidc_story_slot_004.db`의 해시도 같습니다. 실제 변경은 없습니다.
- 기존 QA 폴더는 덮어쓰지 않았고 새 태그만 사용했습니다. 테스트 저장은 OS 임시 폴더입니다.

### 남은 시각적 한계

- 저폴리곤 컷어웨이입니다. 전력동은 장비가 적어 빈 바닥이 넓고, 캠퍼스 주변 공단은 단순 상자 모델입니다.
- 시설 내부 벽은 여전히 밝은 편이며, 실내 바닥은 시점에 따라 밝게 보입니다(밝은 작업등 의도와 절충).
- 지도 대륙은 단일 흙색입니다(원본이 대륙 단위 폴리곤이라 기후별 채색은 하지 않음).
- 1280×720 미리보기의 섀시 번호는 작고 캡션으로 보완합니다. 좁은 화면은 업무 UI가 3D를 많이 가립니다.
- 실제 Windows 배율·다른 GPU/OS·Tk GUI는 검증하지 않았습니다.
