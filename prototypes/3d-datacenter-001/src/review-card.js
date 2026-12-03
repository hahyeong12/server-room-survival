// Failure review card (Issue #11 P0-2). DOM only: the text is the engine's review of a failed / expired / late
// request (engine/review.py). The level decides the voice: the senior explains (full), points to evidence (short)
// or asks the player to look back after an independent evaluation (none).
const HEAD = Object.freeze({ full: '선배의 설명', short: '확인할 근거와 다른 접근', none: '스스로 돌아보기 (평가 종료 후)' });

export function reviewCard(rv, el, { open = true } = {}) {
  if (!rv) return null;
  const box = el('section', 'review-card'); box.dataset.review = rv.kind; box.dataset.level = rv.level; box.dataset.rid = String(rv.rid);
  box.append(el('strong', 'review-title', rv.title), el('p', 'review-why', rv.why));
  const cols = el('div', 'review-cols');
  const col = (title, list, cls) => { if (!list?.length) return; const c = el('div', `review-col ${cls}`); c.append(el('span', 'review-head', title));
    const ul = el('ul'); for (const t of list) ul.append(el('li', '', t)); c.append(ul); cols.append(c); };
  col('이미 지나간 조건', rv.passed, 'passed');
  col('영향을 준 작업·판단', rv.influences, 'influences');
  col(HEAD[rv.level] || '다음에 확인할 것', rv.next, 'next');
  box.append(cols);
  if (rv.timeline?.length) {
    const d = el('details', 'review-timeline'); if (open && rv.timeline.length <= 4) d.open = true;
    d.append(el('summary', '', `시간순 기록 ${rv.timeline.length}건`));
    const ol = el('ol'); for (const [t, text] of rv.timeline) { const li = el('li'); li.append(el('time', '', t), el('span', '', text)); ol.append(li); }
    d.append(ol); box.append(d);
  }
  return box;
}
