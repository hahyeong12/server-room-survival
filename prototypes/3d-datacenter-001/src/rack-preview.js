// Allocation preview (Issue #11 P1-4). DOM only. It draws the engine's own server ledger (who holds which GPU slot,
// power in use, server health) and lays ONE engine-computed plan option over it. Nothing here picks servers: the
// option comes from the engine's view_plans answer, and showing it changes no time, resource or contract.
import {slotView,ownerColor} from './game-view.js';

const STATE_WORD = Object.freeze({ HEALTHY: '정상', FAULT: '장애', REPAIRING: '복구 중' });

export function createRackPreview(el) {
  const root = el('section', 'rack-preview'); root.dataset.rackPreview = '';
  function draw(game, r, parts, label) {
    const view = slotView(game, r?.id, parts), names = new Map((game?.requests || []).map(x => [x.id, x.company]));
    root.replaceChildren();
    const head = el('div', 'rp-head'); head.append(el('strong', '', label || '서버 배치 미리보기'), el('small', '', parts ? '엔진이 계산한 배정안 · 조회 전용 (자원 미점유)' : '현재 서버 원장 · 배정안을 고르면 예정 슬롯이 표시됩니다'));
    root.append(head);
    const racks = el('div', 'rp-racks');
    for (const s of view) {
      const box = el('div', `rp-rack${s.planGpu ? ' targeted' : ''}`); box.dataset.server = s.key; box.dataset.state = s.state;
      const top = el('div', 'rp-rack-top'); top.append(el('b', '', `Server ${s.key}`), el('span', '', s.rack), el('i', `rp-health ${s.state.toLowerCase()}`, STATE_WORD[s.state] || s.state));
      box.append(top);
      const slots = el('div', 'rp-slots');
      s.slots.forEach((slot, i) => {
        const cell = el('div', `rp-slot ${slot.state}`); cell.dataset.slot = `${s.key}${i}`; cell.dataset.slotState = slot.state;
        const color = slot.state === 'planned' ? null : ownerColor(slot.owner);
        if (color) cell.style.setProperty('--owner', color);
        cell.append(el('span', 'rp-gpu', `GPU ${i + 1}`),
          el('span', 'rp-owner', slot.state === 'planned' ? `예정 · #${r?.id}` : slot.state === 'fault' ? (slot.owner ? `#${slot.owner} 중단` : '사용 불가') : slot.owner ? `#${slot.owner} ${names.get(slot.owner) ?? ''}` : '비어 있음'));
        slots.append(cell);
      });
      box.append(slots);
      const pw = el('div', 'rp-power'); const used = Math.min(s.usedPower, s.power), plan = Math.min(s.planPower, Math.max(0, s.power - used));
      const bar = el('div', 'rp-bar'); const a = el('i', 'used'), b = el('i', 'plan'); a.style.width = `${used / s.power * 100}%`; b.style.width = `${plan / s.power * 100}%`; bar.append(a, b);
      pw.append(el('span', '', `전력 ${s.usedPower}${s.planPower ? ` → ${s.usedPower + s.planPower}` : ''} / ${s.power}`), bar);
      box.append(pw);
      if (s.planGpu) box.append(el('em', 'rp-take', `+ GPU ${s.planGpu} · 전력 ${s.planPower}`));
      racks.append(box);
    }
    root.append(racks);
    const d = game?.datacenter;
    if (d) {
      const g = parts?.reduce((n, p) => n + p.gpu, 0) || 0, p = parts?.reduce((n, x) => n + x.power, 0) || 0;
      const sum = el('div', 'rp-sum');
      sum.append(el('span', '', `GPU ${d.gpuUsed}${g ? ` → ${d.gpuUsed + g}` : ''} / ${d.gpuTotal}`), el('span', '', `전력 ${d.powerUsed}${p ? ` → ${d.powerUsed + p}` : ''} / ${d.powerTotal}`),
        el('span', 'rp-legend', ''));
      const leg = sum.lastChild; for (const [cls, t] of [['planned', '이번 배정 예정'], ['other', '다른 고객 사용 중'], ['free', '비어 있음'], ['fault', '장애·복구']]) { const k = el('i', `rp-key ${cls}`); leg.append(k, el('small', '', t)); }
      root.append(sum);
    }
    if (parts?.length) root.append(el('p', 'rp-note', `확정하려면 서버동 01에서 ${parts.map(x => x.rack).join(' · ')} 중 한 랙을 골라 [작업 시작]. 시작할 때 엔진이 같은 슬롯을 다시 확인합니다.`));
    return root;
  }
  return { root, draw };
}
