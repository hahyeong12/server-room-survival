"""Failure review of one customer request (Issue #11 P0-2). Read-only: every line is built from what the engine
recorded for that request (terms, consent history, decisions, start/finish minutes, downtime counters, the server
positions other jobs really held). Nothing here changes the session, scores or saves.

Coaching levels follow the existing growth ladder:
- full  : the senior explains concretely what happened and what to do next time (tutorial, chapters 1-3, shift 1).
- short : evidence to check and other approaches, without the answer (chapter 4, free play, shift 2).
- none  : independent evaluation. The review is only given after the shift / chapter is over, as a retrospective.
"""
from copy import deepcopy

from game import DataCenter, GameState, game_time
from aidc.core.server_resources import Allocation, ServerPool

OUTCOMES = {
    'expired': '최종 접수 기한까지 배정하지 못해 요청이 종료됐습니다 (미처리 · 0점)',
    'rejected': '요청을 거절했습니다',
    'failed': '작업이 실행 중 실패했습니다',
    'late': '작업은 끝났지만 완료 기한을 넘겼습니다',
}


def outcome_of(run):
    """The failure kind of a closed request, or None when it is open or ended normally."""
    s, t = run.state, run.terms or {}
    if t.get('expired'):
        return 'expired'
    if run.request['status'] == 'rejected':
        return 'rejected'
    if s.phase != 'finished':
        return None
    if not s.succeeded:
        return 'failed'
    due, done = t.get('due'), t.get('completed')
    if due is not None and done is not None and done > due:
        return 'late'
    return None


def coaching_level(session):
    """Which kind of review this save gets (see the module doc)."""
    mode = getattr(session, 'mode', None)
    if mode == 'tutorial':
        return 'full'
    if mode in ('global', 'incident', 'linux', 'senior') and getattr(session, 'global_', None) is not None:
        g = session.global_
        if g.kind == 'free':
            return 'short'
        try:
            return session.shift_status().get('coaching') or 'short'
        except Exception:   # an old save without a coaching field keeps the middle level
            return 'short'
    story = getattr(session, 'story', None)
    if mode == 'story' and story is not None:
        from aidc.story.chapters import current_chapter
        key = current_chapter(story).key
        return 'full' if key in (1, 2, 3) else 'short' if key == '3b' else 'none'
    return 'short'


def _plans(run, keys):
    return [run.state.plans[k] for k in keys]


def _agreed_keys(session, run):
    return [k for k in run.state.plans if session.plan_agreed(run, k)]


def _others_holding(session, run, minute):
    """Other jobs that really held GPU / power at `minute` (their first recorded server position)."""
    out = []
    for rid, other in session.runs.items():
        if other is run or not other.server_allocations:
            continue
        ot = other.terms or {}
        start = ot.get('started')
        if start is None or start > minute:
            continue
        end = ot.get('completed')
        if end is None:
            end = session.minute + (other.state.remaining_minutes if other.state.allocated else 0)
        if end <= minute:
            continue
        out.append((rid, other, end))
    return out


def _blockers(session, run, minute, keys, strict=False):
    """Jobs whose real server positions at `minute` left no combination for any of `keys` (engine ServerPool).
    strict=True returns None instead of [] when the positions could not be replayed (unknown, not "free")."""
    holding = _others_holding(session, run, minute)
    if not holding or not keys:
        return [], holding
    pool = ServerPool()
    for _, other, _ in holding:
        try:
            pool.reserve(Allocation(other.server_allocations[0].playthrough_id, other.server_allocations[0].slices))
        except ValueError:
            return (None if strict else []), holding
    if any(pool.plan(p['gpu'], p['power']) is not None for p in _plans(run, keys)):
        return [], holding
    return holding, holding


def _first_fit(session, run, start, end, keys):
    """First 10-minute point in [start, end] at which the engine's server search could place an agreed mode."""
    if start is None or end is None or end < start:
        return None
    for minute in range(start, end + 1, 10):
        if _blockers(session, run, minute, keys, strict=True)[0] == []:
            return minute
    return None


def _job_line(other, end):
    s = other.state
    alloc = other.server_allocations[0]
    plan = s.plans[s.plan]['label'] if s.plan else '배정'
    servers = ', '.join(f'{p.server_id} GPU {p.gpu}/전력 {p.power}' for p in alloc.slices)
    return (f'요청 #{other.request["id"]} {other.mission["company_name"]} · {plan} · {servers} '
            f'· {game_time(other.terms["started"])} ~ {game_time(end)}')


def review(session, run, level=None):
    """The review card of a failed / expired / late request, or None when the request did not fail."""
    kind = outcome_of(run)
    if kind is None:
        return None
    level = level or coaching_level(session)
    s, t = run.state, run.terms or {}
    name = run.mission['company_name']
    received, due, expires = t.get('received'), t.get('due'), t.get('expires')
    started, completed = t.get('started'), t.get('completed')
    keys = _agreed_keys(session, run) or list((run.conditions or {}).get('allowed_modes') or run.state.plans)
    fresh = GameState(center=DataCenter(), country=run.mission['country'], scenario=s.scenario)
    fastest_key = min(keys, key=fresh.estimate_minutes, default=None)
    fastest = fresh.estimate_minutes(fastest_key) if fastest_key else None
    latest = (due - fastest) if due is not None and fastest is not None else None
    # The deadline could not be met even by starting the moment the request arrived.
    unreachable = latest is not None and received is not None and latest < received
    fastest_label = run.state.plans[fastest_key]['label'] if fastest_key else ''

    timeline, passed, influences, checks = [], [], [], []
    if received is not None:
        timeline.append([game_time(received), f'요청 접수 · 완료 기한 {game_time(due) if due is not None else "없음"}'
                         + (f' · 최종 접수 {game_time(expires)}' if expires is not None else '')])
    events = session.db.get_request_events(run.request['id'])
    waits = sum(1 for e in events if e['kind'] == 'decision' and '대기 · 자원 미점유' in e['message'])
    for p in run.proposals:
        timeline.append([game_time(p['created']), f'{p["proposed"]["label"]} 대안 제시 (예상 완료 {game_time(p["estimated_finish"])})'])
        if p.get('decided') is not None:
            word = {'accepted': '동의', 'rejected': '거절'}.get(p['status'], p['status'])
            timeline.append([game_time(p['decided']), f'고객 {word}: {p.get("reason", "")}'])
    if started is not None:
        plan = s.plans[s.plan]['label'] if s.plan else '배정'
        timeline.append([game_time(started), f'작업 시작 · {plan} (접수 후 {started - received}분 대기)' if received is not None
                         else f'작업 시작 · {plan}'])
    stops = []
    if run.hardware_downtime:
        stops.append(f'서버 장애 중단 {run.hardware_downtime}분')
    if run.migration_downtime:
        stops.append(f'작업 이전 준비 {run.migration_downtime}분')
    if s.downtime:
        stops.append(f'네트워크 중단 {s.downtime}분')
    if stops:
        timeline.append(['진행 중', ' · '.join(stops)])
    if completed is not None:
        timeline.append([game_time(completed), {'expired': '최종 접수 기한 도달 · 미처리 종료', 'late': '작업 완료 (기한 초과)',
                                                'failed': '작업 실패', 'rejected': '요청 종료'}[kind]])

    why = OUTCOMES[kind]
    blockers = []
    if kind == 'expired':
        why += f'. {game_time(expires)}까지 작업을 시작하지 않았습니다.'
        passed.append(f'최종 접수 기한 {game_time(expires)} — 지났으므로 이 요청은 더 이상 배정할 수 없습니다.')
        if unreachable:
            passed.append(f'완료 기한 {game_time(due)} — 가장 빠른 허용 모드({fastest_label}, {fastest}분)로 접수 즉시 시작해도 '
                          '기한을 넘기는 요청이었습니다.')
        elif latest is not None:
            passed.append(f'기한 안에 끝낼 수 있던 마지막 시작 시각 {game_time(latest)} ({fastest_label} {fastest}분 기준)')
        # Look over the whole useful window, not one instant: was there a moment the servers could take it?
        end = expires if latest is None or unreachable else min(expires, latest)
        free_at = _first_fit(session, run, received, end, keys)
        if free_at is not None:
            influences.append(f'{game_time(free_at)}에는 고객이 허용한 모드를 배정할 서버 여유가 있었지만 작업을 시작하지 않았습니다 '
                              '(엔진 배정 탐색 기준).')
        else:
            blockers, holding = _blockers(session, run, max(received or 0, end), keys)
        if waits:
            influences.append(f'요청 대기를 {waits}번 선택했습니다 (자원은 점유하지 않았지만 시간은 흘렀습니다).')
        # Claimed only when both the read flag and the conversation marker say so (older saves may lack one of them).
        if not getattr(run, 'message_read_id', 0) and not run.request.get('is_read'):
            influences.append('요청서를 열람한 기록이 없습니다.')
    elif kind == 'late':
        late = t.get('late_minutes') or (completed - due)
        why += f' ({late}분 초과).'
        passed.append(f'완료 기한 {game_time(due)} — {game_time(completed)}에 끝나 {late}분 늦었습니다.')
        if unreachable:
            passed.append(f'가장 빠른 허용 모드({fastest_label}, {fastest}분)로 접수 즉시 시작해도 기한을 넘기는 요청이었습니다.')
        elif latest is not None and started is not None and started > latest:
            passed.append(f'정상 속도 기준 마지막 시작 시각 {game_time(latest)}보다 {started - latest}분 늦게 시작했습니다.')
            free_at = _first_fit(session, run, received, latest, keys)
            if free_at is not None:
                influences.append(f'{game_time(free_at)}에는 서버 여유가 있었지만 {game_time(started)}에 시작했습니다.')
            else:
                blockers, holding = _blockers(session, run, max(received or 0, latest), keys)
        if stops:
            influences.append('작업이 멈춘 시간: ' + ' · '.join(stops))
        if s.plan == 'economy':
            influences.append(f'절약형은 고성능보다 오래 걸립니다 ({fresh.estimate_minutes("economy")}분 / '
                              f'고성능 {fresh.estimate_minutes("performance")}분, 새 작업 기준).')
    elif kind == 'failed':
        why += f'. {s.result_text}' if s.result_text else '.'
        if s.downtime:
            passed.append(f'네트워크 중단 누적 {s.downtime}분 — 중단 한도를 넘으면 엔진이 작업을 실패로 판정합니다.')
        if s.response_log:
            influences.append('시도한 대응: ' + ' → '.join(map(str, s.response_log)))
        if stops:
            influences.append('작업이 멈춘 시간: ' + ' · '.join(stops))
    else:
        reason = next((e['message'] for e in reversed(events) if e['kind'] == 'decision'), '')
        if reason:
            influences.append(f'기록된 거절: {reason}')
    for rid, other, end in blockers:
        influences.append('자원을 차지한 작업: ' + _job_line(other, end))
    if blockers:
        influences.append('이 시각에는 남은 서버 조합으로 고객이 허용한 어떤 모드도 배정할 수 없었습니다 (엔진 배정 탐색 기준).')
    for p in run.proposals:
        if p['status'] == 'rejected':
            if due is None:
                influences.append(f'대안 협의 거절: {p.get("reason") or "기한 정보 없음"}')
            else:
                influences.append(f'대안 협의 거절: 고객 답변 시점 예상 완료 {game_time(p.get("decision_finish", p["estimated_finish"]))} '
                                  f'> 완료 기한 {game_time(due)}')

    if level == 'full':
        checks += _senior_full(kind, run, blockers, latest, expires, fastest, fastest_label, unreachable)
    elif level == 'short':
        checks += _senior_short(kind, blockers)
    else:
        checks += _retro(kind)
    return {'kind': kind, 'level': level, 'rid': run.request['id'], 'company': name, 'title': f'요청 #{run.request["id"]} {name} · 실패 회고',
            'why': why, 'timeline': timeline, 'passed': passed, 'influences': influences, 'next': checks}


def _senior_full(kind, run, blockers, latest, expires, fastest, fastest_label, unreachable):
    out = []
    if kind == 'expired':
        out.append(f'요청함의 "최종 접수 종료" 시각({game_time(expires)})이 지나면 고객이 요청을 거둬 갑니다. '
                   '받은 요청은 이 시각부터 확인하세요.')
        if blockers:
            out.append('다른 작업이 서버를 차지하고 있으면, 그 작업이 끝나는 시각과 이 요청의 마지막 시작 시각을 비교하세요. '
                       '기한이 이른 요청을 먼저 시작하거나, 두 작업이 함께 들어가는 배정안(서버 위치)을 고르면 겹칠 수 있습니다.')
        if run.conditions and run.conditions.get('type') == 'fixed' and not run.proposals:
            out.append('고성능만 허용하는 고객이라도 절약형 대안을 일찍 제안하면 동의를 받을 수 있습니다. 고객은 예상 완료가 '
                       '기한 안일 때만 동의하므로, 늦게 제안할수록 거절될 가능성이 커집니다.')
        if unreachable:
            out.append(f'이번 요청은 가장 빠른 {fastest_label}로도 {fastest}분이 걸려 접수 즉시 시작해도 기한을 넘깁니다. '
                       '이런 요청은 먼저 고객과 기한·조건을 협의하거나, 사유를 남기고 거절하는 판단도 필요합니다.')
        elif latest is not None:
            out.append(f'이번 요청은 {fastest_label} 기준 {fastest}분이 걸리므로 늦어도 {game_time(latest)}에는 시작해야 했습니다.')
    elif kind == 'late':
        out.append('작업 시작 전에 [배정 계획]의 "지금 시작하면 … 완료 (기한 준수/초과)"를 꼭 보세요. 이 값은 엔진의 실제 계산입니다.')
        if blockers:
            out.append('앞 작업이 서버를 비울 때까지 기다리느라 늦었습니다. 처리 순서나 배정 위치를 바꾸면 동시에 시작할 수 있었는지 확인하세요.')
        out.append('장애가 생기면 [진단]에서 복구·이전 각각의 예상 완료를 비교하고, 기한을 넘길 것 같으면 고객에게 먼저 지연을 안내하세요.')
    elif kind == 'failed':
        out.append('장애가 나면 먼저 [진단]으로 원인을 확인하고, 원인에 맞는 대응을 고르세요. 같은 대응을 반복해도 다른 원인은 풀리지 않습니다.')
    else:
        out.append('거절은 고객 업무를 끝내는 결정입니다. 자원이 부족하면 대기·대안 협의로 시간을 벌 수 있는지 먼저 확인하세요.')
    return out


def _senior_short(kind, blockers):
    base = {
        'expired': ['확인할 근거: 최종 접수 시각, 그 시각까지 서버를 차지한 작업의 종료 예상, 고객이 허용한 모드.',
                    '다른 접근: 처리 순서 · 배정 위치 · 대안 협의 시점을 바꿔 보세요.'],
        'late': ['확인할 근거: 시작 시각과 모드별 예상 완료, 멈춘 시간(장애·이전·네트워크).',
                 '다른 접근: 시작 순서, 모드, 장애 때 복구와 이전의 선택을 비교해 보세요.'],
        'failed': ['확인할 근거: 진단 관측값과 시도한 대응의 순서.', '다른 접근: 관측이 가리키는 원인에 맞는 대응이 무엇이었는지 다시 따져 보세요.'],
        'rejected': ['확인할 근거: 거절 시점의 가용 자원과 다른 작업의 종료 예상.', '다른 접근: 대기 또는 대안 협의.'],
    }[kind]
    if blockers:
        base.append('위 "자원을 차지한 작업"이 끝나는 시각을 기준으로 다시 계획해 보세요.')
    return base


def _retro(kind):
    return {
        'expired': ['스스로 돌아보기: 이 요청의 마지막 시작 가능 시각을 언제 알 수 있었나요? 그때 무엇이 서버를 쓰고 있었나요?'],
        'late': ['스스로 돌아보기: 시작 순간에 엔진이 보여 준 예상 완료는 기한 안이었나요? 이후 멈춘 시간은 어디서 생겼나요?'],
        'failed': ['스스로 돌아보기: 어떤 관측이 원인을 가리켰고, 대응은 그 관측과 맞았나요?'],
        'rejected': ['스스로 돌아보기: 거절 대신 기다리거나 협의할 수 있었나요?'],
    }[kind]


def visible(session, level):
    """Independent evaluation shows the review only after the shift / chapter is over."""
    if level != 'none':
        return True
    g = getattr(session, 'global_', None)
    if g is not None:
        return g.result is not None
    story = getattr(session, 'story', None)
    return bool(story is not None and getattr(story, 'ui_done', False))


def request_review(session, run):
    level = coaching_level(session)
    if not visible(session, level):
        return None
    return deepcopy(review(session, run, level))
