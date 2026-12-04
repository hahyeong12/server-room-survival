// Allocation preview: shared Three.js hall camera plus the engine's own server ledger (who holds which GPU slot,
// power in use, server health) and lays ONE engine-computed plan option over it. Nothing here picks servers: the
// option comes from the engine's view_plans answer, and showing it changes no time, resource or contract.
import {slotView,ownerColor} from './game-view.js';

const STATE_WORD = Object.freeze({ HEALTHY: '정상', FAULT: '장애', REPAIRING: '복구 중' });

export function createRackPreview(el, render3D) {
  const root = el('section', 'rack-preview'); root.dataset.rackPreview = '';
  let focusedRack=null,lastParts=null,lastRid=null,previewObserver=null,redrawFrame=0;
  function draw(game, r, parts, label, rack) {
    previewObserver?.disconnect();cancelAnimationFrame(redrawFrame);
    const changed=parts?.find(p=>JSON.stringify(lastParts?.find(x=>x.rack===p.rack))!==JSON.stringify(p));
    if(lastRid!==r?.id)focusedRack=null;
    focusedRack=rack??changed?.rack??focusedRack??parts?.[0]?.rack??'A-01';
    if(parts?.length&&!parts.some(p=>p.rack===focusedRack))focusedRack=parts[0].rack;
    lastRid=r?.id;lastParts=parts;
    const view = slotView(game, r?.id, parts), names = new Map((game?.requests || []).map(x => [x.id, x.company]));
    root.replaceChildren();
    const head = el('div', 'rp-head'); head.append(el('strong', '', label || '서버 배치 미리보기'), el('small', '', parts ? '실제 서버동 · 예정 슬롯 · 자원 미점유' : '현재 서버 원장 · 배정안을 고르면 예정 슬롯 표시'));
    root.append(head);
    if(render3D){const canvas=el('canvas','rp-scene');canvas.setAttribute('aria-label','서버동 01 실제 3D 랙 · 선택한 배정의 GPU 슬롯 미리보기');root.append(canvas);
      const redraw=()=>{cancelAnimationFrame(redrawFrame);redrawFrame=requestAnimationFrame(()=>{if(canvas.isConnected)render3D(canvas,game,r,parts,focusedRack);});};
      // Redraw the shared scene when CSS layout/zoom changes the canvas, instead of stretching an old bitmap.
      previewObserver=new ResizeObserver(redraw);previewObserver.observe(canvas);redraw();
      const picks=el('div','rp-focus');
      for(const s of view){if(parts?.length&&!parts.some(p=>p.rack===s.rack))continue;
        const b=el('button',focusedRack===s.rack?'active':'',s.rack);b.type='button';b.dataset.previewRack=s.rack;b.setAttribute('aria-pressed',String(focusedRack===s.rack));
        b.addEventListener('click',()=>draw(game,r,parts,label,s.rack));picks.append(b);}
      root.append(picks);}
    const meta=el('div','rp-meta');
    if(parts?.length){const selected=parts.find(p=>p.rack===focusedRack);if(selected)meta.append(el('p','rp-caption',`${focusedRack} · GPU ${selected.gpuSlots.map(i=>i+1).join(' · ')}번 예정`));}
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
    const detail=el('details','rp-detail');detail.append(el('summary','','슬롯·전력 상세'),racks);meta.append(detail);root.append(meta);
    const d = game?.datacenter;
    if (d) {
      const g = parts?.reduce((n, p) => n + p.gpu, 0) || 0, p = parts?.reduce((n, x) => n + x.power, 0) || 0;
      const sum = el('div', 'rp-sum');
      sum.append(el('span', '', `GPU ${d.gpuUsed}${g ? ` → ${d.gpuUsed + g}` : ''} / ${d.gpuTotal}`), el('span', '', `전력 ${d.powerUsed}${p ? ` → ${d.powerUsed + p}` : ''} / ${d.powerTotal}`),
        el('span', 'rp-legend', ''));
      const leg = sum.lastChild; for (const [cls, t] of [['planned', '이번 배정 예정'], ['other', '다른 고객 사용 중'], ['free', '비어 있음'], ['fault', '장애·복구']]) { const k = el('i', `rp-key ${cls}`); leg.append(k, el('small', '', t)); }
      detail.append(sum);
    }
    return root;
  }
  return { root, draw };
}
