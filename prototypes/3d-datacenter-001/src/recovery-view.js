// Issue #11 P3: recovery schematics. Each fault family gets its own small animated SVG (server repair, job migration,
// network re-route, compression, bandwidth/QoS, DNS failover, cooling, UPS, storage, service). Everything shown comes
// from the engine snapshot: stage, remaining minutes, the player's recovery action, and the diagnosis the player opened.
// The pure model functions are unit-tested; the drawing is a teaching schematic, not real equipment or real numbers.

const FAMILY_TITLE = {
  server: '서버 장비 복구', migrate: '작업 이전', path: '통신 경로 우회', bandwidth: '대역폭 병목', compress: '전송 데이터 압축',
  network: '네트워크 장애', retry: '재처리 준비', dns: 'DNS 리졸버 전환', cooling: '냉각 루프', ups: 'UPS·전원', storage: '스토리지',
  service: '서비스·배포', compute: 'GPU 메모리·작업 설정',
};
const PHASE_TEXT = { fault: '장애 · 조치 전', recover: '복구 진행 중', check: '조치 끝 · 사후 확인 전', ok: '사후 확인 완료' };

const frac = (left, total) => (total > 0 && left != null ? Math.max(0, Math.min(1, 1 - left / total)) : null);

// ---- pure models ----
// Story/free/global requests. `diag` is the diagnosis the player opened in [장비 진단] (null before diagnosing).
export function requestRecovery(g, r, diag = null) {
  if (!r) return null;
  const servers = g?.servers ?? [];
  const mine = new Set((r.allocation ?? []).map(p => p.server));
  const net = r.network ?? {};
  if (r.stage === 'hw_fault' || r.stage === 'hw_repair') {
    const bad = servers.filter(s => mine.has(s.key) && s.state !== 'HEALTHY');
    const repairing = bad.filter(s => s.state === 'REPAIRING');
    const left = repairing.length ? Math.max(...repairing.map(s => s.repairLeft || 0)) : null;
    return { family: 'server', phase: r.stage === 'hw_fault' ? 'fault' : 'recover', progress: r.stage === 'hw_repair' ? frac(left, 20) : null,
      left, total: 20, servers: bad.map(s => s.key), racks: bad.map(s => s.rack),
      detail: r.stage === 'hw_fault' ? `Server ${bad.map(s => s.key).join('·') || '?'} FAULT · 작업 중단 ${r.hardwareDowntime ?? 0}분`
        : `Server ${bad.map(s => s.key).join('·')} 장비 복구 · ${left ?? '?'}분 남음 (20분 중)` };
  }
  if (r.stage === 'migration') {
    const left = r.migrationLeft ?? null;
    return { family: 'migrate', phase: 'recover', progress: frac(left, 10), left, total: 10,
      from: servers.filter(s => s.state !== 'HEALTHY').map(s => s.key), to: [...mine],
      detail: `새 배정 ${[...mine].join('·')}(으)로 작업 이전 준비 · ${left ?? '?'}분 남음 (10분 중)` };
  }
  const nums = { needed: net.needed, available: net.available };
  if (r.stage === 'net_fault') {
    const kind = diag?.networkDiagnosis?.kind;
    const family = kind === 'path_down' ? 'path' : kind === 'bandwidth' ? 'bandwidth' : 'network';
    // Bandwidth numbers only after the player opened a diagnosis: needed vs available would tell the cause apart.
    return { family, phase: 'fault', progress: null, ...(kind ? nums : {}), rerouted: !!net.rerouted, diagnosed: !!kind,
      detail: kind ? diag.networkDiagnosis.summary : `증상: 작업 데이터 전송 중단 · 원인은 [장비 진단]으로 확인합니다` };
  }
  if (r.stage === 'recovering') {
    const by = net.recoveredBy;
    const family = by === 'reroute' ? 'path' : by === 'compress' ? 'compress' : by ? 'network' : 'retry';
    const total = by ? 10 : 20;
    return { family, phase: 'recover', progress: frac(r.recoveryLeft, total), left: r.recoveryLeft, total, ...nums, rerouted: !!net.rerouted,
      detail: by ? `${by === 'reroute' ? '백업 경로로 우회' : by === 'compress' ? '전송 데이터 압축' : '대응'} 성공 · 재개까지 ${r.recoveryLeft}분 (10분 중)`
        : `재처리 준비 · ${r.recoveryLeft}분 남음 (20분 중)` };
  }
  return null;
}

const CAUSE_FAMILY = { cooling: 'cooling', ups: 'ups', tor_uplink: 'path', congestion: 'bandwidth', dns: 'dns', gpu_health: 'server',
  gpu_oom: 'compute', storage_full: 'storage', storage_latency: 'storage', crashloop: 'service' };
// Phase 7+ incidents: drawn only once the player has a diagnosed cause (records hide the cause before that).
export function incidentRecovery(g, rec) {
  if (!rec || !rec.cause) return null;
  let family = CAUSE_FAMILY[rec.cause] ?? 'service';
  const phase = { recovering: 'recover', monitoring: 'check', verified: 'ok', closed: 'ok' }[rec.state] ?? (['alert', 'investigating', 'diagnosed'].includes(rec.state) ? 'fault' : null);
  if (!phase) return null;
  let left = rec.state === 'recovering' ? rec.recoveryLeft : null, total = rec.recoveryTotal ?? null;
  if (rec.recoveryKey === 'isolate_migrate') {
    family = 'migrate'; const req = g?.requests?.find(x => x.id === rec.rid); left = req?.migrationLeft ?? null; total = 10;
  } else if (rec.recoveryKey === 'gpu_repair') {
    const s = (g?.servers ?? []).find(x => (rec.servers ?? []).includes(x.key) && x.state !== 'HEALTHY'); left = s?.repairLeft ?? null; total = 20;
  }
  const progress = phase === 'recover' ? frac(left, total) : null;
  return { family, phase, progress, left, total, servers: rec.servers ?? [], action: rec.recoveryBy,
    rerouted: rec.recoveryKey === 'reroute_uplink' || rec.recoveryKey === 'reroute_backup',
    detail: phase === 'recover' ? `${rec.recoveryBy ?? '복구 조치'} · ${left != null && total ? `${left}분 남음 (${total}분 중)` : '엔진이 완료를 판정합니다'}`
      : phase === 'check' ? `${rec.recoveryBy ?? '조치'} 완료 · 복구 뒤 지표를 다시 관측해야 사후 확인이 됩니다`
        : phase === 'ok' ? `사후 확인 ${rec.verified ?? ''}` : `원인: ${rec.causeLabel} · 조치 전` };
}

// ---- drawing ----
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const C = { ok: '#4fd1b5', bad: '#ff6b6b', warn: '#f5b84d', dim: '#3a4a5c', line: '#7f93a8', text: '#cfe1ef', mute: '#8aa0b4' };
const rack = (x, y, label, color, extra = '') => `<g class="rv-rack" transform="translate(${x} ${y})"><rect width="44" height="66" rx="4" fill="#16202b" stroke="${color}" stroke-width="2"/>${
  [0, 1, 2, 3].map(i => `<rect x="7" y="${8 + i * 13}" width="30" height="8" rx="2" fill="${color}" opacity=".75"/>`).join('')}<text x="22" y="80" text-anchor="middle">${esc(label)}</text>${extra}</g>`;
const node = (x, y, label, color = C.line) => `<g transform="translate(${x} ${y})"><circle r="13" fill="#16202b" stroke="${color}" stroke-width="2"/><text y="28" text-anchor="middle">${esc(label)}</text></g>`;
const flow = (id, d, color, n = 3, dur = 1.6) => `<path id="${id}" d="${d}" fill="none" stroke="${color}" stroke-width="3"/>${
  Array.from({ length: n }, (_, i) => `<circle r="3.5" fill="${color}" class="rv-packet"><animateMotion dur="${dur}s" begin="${(i * dur / n).toFixed(2)}s" repeatCount="indefinite"><mpath href="#${id}"/></animateMotion></circle>`).join('')}`;
const cross = (x, y) => `<g class="rv-x" transform="translate(${x} ${y})"><path d="M-7-7 7 7M7-7-7 7" stroke="${C.bad}" stroke-width="3"/></g>`;

let uid = 0;
function scene(m) {
  const id = `rv${++uid}`, live = m.phase === 'recover', ok = m.phase === 'ok' || m.phase === 'check';
  const col = m.phase === 'fault' ? C.bad : live ? C.warn : C.ok;
  switch (m.family) {
    case 'server': {
      const s = (m.servers ?? []).join('·') || '?';
      const tool = live ? `<g transform="translate(82 18)"><circle class="rv-spin" r="9" fill="none" stroke="${C.warn}" stroke-width="3" stroke-dasharray="10 5"/></g>` : '';
      return `${rack(60, 14, `Server ${s}`, col, tool)}<text x="130" y="34">${m.phase === 'fault' ? 'GPU 보드 FAULT · 새 배정 불가' : live ? '현장 장비 교체·점검 중 (LED 주황 점멸)' : '장비 정상 (LED 녹색) · 작업 재개 확인 필요'}</text>
        <text x="130" y="54" class="rv-sub">${m.phase === 'fault' ? '선택: 같은 자리 복구(20분) 또는 다른 서버로 이전(10분)' : '복구가 끝나도 진행률·LED를 다시 보고 확인합니다'}</text>`;
    }
    case 'migrate': return `${rack(30, 14, (m.from ?? []).join('·') || '장애 서버', C.bad)}${rack(330, 14, (m.to ?? []).join('·') || '새 배정', live ? C.warn : C.ok)}
        ${live ? flow(id, 'M80 40 C 170 0, 240 0, 326 40', C.warn, 4, 1.8) : `<path d="M80 40 C 170 0, 240 0, 326 40" fill="none" stroke="${C.ok}" stroke-width="3"/>`}
        <text x="205" y="72" text-anchor="middle">${live ? '작업 상태·데이터를 새 서버로 옮기는 중' : '새 서버에서 실행 · 진행률 증가 확인'}</text>`;
    case 'path': case 'network': {
      const down = m.phase === 'fault' && m.family === 'path';
      const via = m.rerouted || (m.family === 'path' && m.phase !== 'fault');
      return `${node(40, 40, '고객')}${node(150, 40, '엣지')}${node(260, 40, '코어·ToR')}${rack(352, 8, '랙', via ? C.ok : m.phase === 'fault' ? C.bad : C.line)}
        <path d="M53 40H137M163 40H247" stroke="${C.line}" stroke-width="3"/>
        <path d="M273 40H350" stroke="${down ? C.bad : via ? C.dim : C.line}" stroke-width="3" ${down || via ? 'stroke-dasharray="6 5"' : ''}/>${down || via ? cross(312, 40) : ''}
        ${via ? flow(id, 'M265 52 C 290 96, 330 96, 352 62', ok ? C.ok : C.warn, 3, 1.4) : `<path d="M265 52 C 290 96, 330 96, 352 62" fill="none" stroke="${C.dim}" stroke-width="2" stroke-dasharray="3 5"/>`}
        <text x="300" y="104" text-anchor="middle" class="rv-sub">백업 경로${via ? ' (사용 중)' : ''}</text>
        ${m.needed != null ? `<text x="20" y="96" class="rv-sub">필요 ${m.needed} / 가용 ${m.available}${m.family === 'network' && m.phase === 'fault' ? ' · 원인 미진단' : ''}</text>` : ''}`;
    }
    case 'bandwidth': case 'compress': {
      const need = m.needed ?? 0, avail = m.available ?? 0, w = v => 20 + Math.min(10, v) * 9;
      const comp = m.family === 'compress';
      return `<text x="20" y="20">${comp ? '원본 데이터' : '보낼 데이터'}</text>
        <rect x="20" y="28" width="${comp ? 58 : 58}" height="38" rx="4" fill="${C.dim}" stroke="${C.line}"/>
        ${comp ? `<path d="M90 47H120" stroke="${C.line}" stroke-width="3"/><rect x="122" y="32" width="64" height="30" rx="6" fill="#1d2b38" stroke="${C.warn}"/><text x="154" y="52" text-anchor="middle">압축</text>
          <path d="M188 47H216" stroke="${C.line}" stroke-width="3"/><rect x="220" y="37" width="28" height="20" rx="3" fill="${C.ok}" opacity=".8"/>` : ''}
        <g transform="translate(${comp ? 262 : 100} 30)"><rect width="${comp ? 140 : 300}" height="34" rx="17" fill="none" stroke="${C.line}" stroke-width="2"/>
          <rect x="3" y="3" width="${Math.max(6, Math.min(comp ? 134 : 294, (comp ? 134 : 294) * (avail / Math.max(need, avail, 1))))}" height="28" rx="14" fill="${need > avail ? C.bad : C.ok}" opacity=".35" class="${live ? 'rv-pulse' : ''}"/>
          <text x="${comp ? 70 : 150}" y="22" text-anchor="middle">필요 ${need} / 가용 ${avail}</text></g>
        <text x="20" y="92" class="rv-sub">${comp ? '압축은 보낼 양을 줄이지만 압축·해제 연산 시간과 대응 비용(운영 점수)이 듭니다. 경로가 끊긴 장애에는 효과가 없습니다.'
          : need > avail ? '경로는 살아 있지만 필요량이 가용량보다 큽니다(병목). 우회로가 같은 병목을 지나면 효과가 없습니다.' : '필요량이 가용량 이내로 돌아왔습니다.'}</text>`;
    }
    case 'retry': return `${rack(60, 14, '재배정', C.warn)}<text x="130" y="40">실패한 수행 뒤 새 수행 ID로 다시 준비합니다</text><text x="130" y="60" class="rv-sub">준비가 끝나야 작업량이 늘어납니다</text>`;
    case 'dns': return `${node(60, 40, '작업')}${node(200, 22, '주 리졸버', m.phase === 'fault' ? C.bad : C.dim)}${node(200, 78, '보조 리졸버', m.phase === 'fault' ? C.line : C.ok)}
        ${m.phase === 'fault' ? cross(130, 31) : flow(id, 'M72 46 L188 76', live ? C.warn : C.ok, 3, 1.2)}<path d="M72 34 L188 24" stroke="${m.phase === 'fault' ? C.bad : C.dim}" stroke-width="2" stroke-dasharray="5 4"/>
        <text x="250" y="44">${m.phase === 'fault' ? '이름 조회 실패 → 외부 데이터 접근 오류' : '보조 리졸버로 이름 조회'}</text>`;
    case 'cooling': {
      const pump = (x, label, state) => `<g transform="translate(${x} 70)"><circle r="14" fill="#16202b" stroke="${state === 'warn' ? C.bad : state === 'on' ? C.ok : C.dim}" stroke-width="3"/>
        <path d="M-7 0H7M0-7V7" stroke="${state === 'off' ? C.dim : C.text}" stroke-width="2" class="${state === 'on' ? 'rv-spin' : ''}"/><text y="30" text-anchor="middle">${label}</text></g>`;
      const p3 = m.phase === 'fault' ? 'off' : 'on';
      return `${flow(id, 'M40 30 H380 V70 H40 Z', m.phase === 'fault' ? C.warn : C.ok, m.phase === 'fault' ? 2 : 5, m.phase === 'fault' ? 4 : 2.2)}
        ${pump(110, 'P-1', 'on')}${pump(210, 'P-2', m.phase === 'ok' ? 'on' : 'warn')}${pump(310, 'P-3 예비', p3)}
        <text x="210" y="22" text-anchor="middle" class="rv-sub">${m.phase === 'fault' ? '냉각수 유량 부족 → 흡입 온도 상승' : live ? '시설팀이 예비 펌프를 투입 · 온도가 내려오는 중' : '유량 회복 · 흡입 온도를 다시 확인'}</text>`;
    }
    case 'ups': {
      const bat = m.phase === 'fault' ? .45 : live ? .6 : 1;
      return `${node(40, 40, '한전·상용', m.phase === 'fault' ? C.bad : live ? C.warn : C.ok)}<path d="M53 40H140" stroke="${m.phase === 'fault' ? C.bad : C.ok}" stroke-width="3" ${m.phase === 'fault' ? 'stroke-dasharray="6 5"' : ''}/>${m.phase === 'fault' ? cross(96, 40) : ''}
        <g transform="translate(142 20)"><rect width="70" height="40" rx="4" fill="#16202b" stroke="${C.line}" stroke-width="2"/><rect x="5" y="5" width="${60 * bat}" height="30" fill="${bat < .5 ? C.warn : C.ok}" opacity=".6" class="${m.phase === 'fault' ? 'rv-pulse' : ''}"/><text x="35" y="56" text-anchor="middle">UPS 배터리</text></g>
        ${flow(id, 'M214 40H340', C.ok, 3, 1.5)}${rack(342, 8, '서버', C.ok)}
        <text x="20" y="100" class="rv-sub">${m.phase === 'fault' ? '배터리로 버티는 중 · 보호 시간 안에 전원팀 복구 또는 계획 중단' : live ? '전원팀이 상용 전원을 복구하는 중' : '상용 전원 복귀 · 배터리 재충전'}</text>`;
    }
    case 'storage': return `<g transform="translate(40 26)"><rect width="300" height="30" rx="4" fill="none" stroke="${C.line}" stroke-width="2"/><rect x="3" y="3" width="${m.phase === 'fault' ? 290 : live ? 220 : 170}" height="24" fill="${m.phase === 'fault' ? C.bad : C.ok}" opacity=".45" class="${live ? 'rv-pulse' : ''}"/>
        <text x="150" y="20" text-anchor="middle">볼륨 사용량·지연</text></g><text x="40" y="84" class="rv-sub">${m.phase === 'fault' ? '쓰기 실패·지연 증가 → 체크포인트 저장 지연' : live ? '정리·확장·경로 전환 진행 중' : '여유 확보 · 지연을 다시 관측'}</text>`;
    case 'compute': return `${rack(60, 14, 'GPU', col)}<text x="130" y="34">${m.phase === 'fault' ? 'GPU 메모리 부족(OOM)으로 작업이 반복 실패' : '작업 설정 변경 후 메모리 사용량 확인'}</text><text x="130" y="54" class="rv-sub">조건(배치 크기) 변경은 고객 동의가 필요합니다</text>`;
    default: return `<g transform="translate(40 24)">${[0, 1, 2].map(i => `<rect x="${i * 110}" width="90" height="34" rx="6" fill="#16202b" stroke="${i === 1 ? col : C.line}" stroke-width="2" class="${i === 1 && live ? 'rv-pulse' : ''}"/>`).join('')}
        <text x="45" y="22" text-anchor="middle">요청</text><text x="155" y="22" text-anchor="middle">서비스</text><text x="265" y="22" text-anchor="middle">작업</text></g>
        <text x="40" y="88" class="rv-sub">${m.phase === 'fault' ? '서비스가 반복 재시작·오류' : live ? '재시작·롤백·설정 수정 진행 중' : '정상 응답 · 오류율 다시 확인'}</text>`;
  }
}

// Returns a card element (or null). `el(tag, cls, text)` is the shared DOM helper.
export function recoveryCard(m, el) {
  if (!m) return null;
  const box = el('div', `ws-card recovery-card rv-${m.phase}`); box.dataset.recovery = m.family; box.dataset.recoveryPhase = m.phase;
  const head = el('div', 'rv-head');
  head.append(el('strong', '', `복구 모식도 · ${FAMILY_TITLE[m.family] ?? m.family}`), el('span', `rv-chip rv-chip-${m.phase}`, PHASE_TEXT[m.phase]));
  box.append(head);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 420 112'); svg.setAttribute('class', 'rv-svg'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${FAMILY_TITLE[m.family]} ${PHASE_TEXT[m.phase]}`);
  svg.innerHTML = scene(m);
  box.append(svg);
  if (m.progress != null) {
    const bar = el('div', 'rv-gauge'); bar.dataset.recoveryProgress = String(Math.round(m.progress * 100));
    const fill = el('i'); fill.style.width = `${Math.round(m.progress * 100)}%`; bar.append(fill);
    box.append(bar);
  }
  box.append(el('p', 'rv-detail', m.detail ?? ''));
  box.append(el('small', 'ops-note', '교육용 모식도입니다. 실제 장비 배치·수치가 아니며, 남은 시간·단계는 엔진의 가상 시간 값만 사용합니다.'));
  return box;
}
