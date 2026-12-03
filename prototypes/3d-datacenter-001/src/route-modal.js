// Issue #11 P1-3: request route on a flat Korea-centred world map (modal). Everything else stays dim; only this
// request's virtual route is lit, from the customer city through the landing station to the Ulsan AIDC.
// Opening it changes nothing in the game (no time, score or resources); state colours come from the engine snapshot.
import landSource from './assets/land.geojson?raw';
import { unwrap, copyOffsets, wrapLon } from './geo.js';
import { BACKGROUND_LINKS, routeSegments, pathStatus } from './network-data.js';
import { SITES } from './catalog.js';

const NS = 'http://www.w3.org/2000/svg';
const y = lat => -lat;
function pathD(points, close = false) {
  const ring = unwrap(points), out = [];
  for (const off of copyOffsets(ring.map(p => p[0]))) out.push('M' + ring.map(([x, lat]) => `${(x + off).toFixed(2)},${y(lat).toFixed(2)}`).join('L') + (close ? 'Z' : ''));
  return out.join('');
}
let LAND = null;
function landD() {
  if (LAND) return LAND;
  const parts = [];
  for (const f of JSON.parse(landSource).features) {
    const polys = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates];
    for (const poly of polys) { if (poly[0].every(([, lat]) => lat < -58)) continue; parts.push(pathD(poly[0], true)); }
  }
  return (LAND = parts.join(''));
}
const svg = (tag, attrs = {}) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
const TONE = { ok: '#5fe0c8', degraded: '#ff9a5c', fault: '#ff657d', repairing: '#f8be68' };

// The modal. `deps.el(tag, cls, text)` and `deps.button(label, fn, cls, attrs)` are the shared DOM helpers.
export function createRouteModal({ el, button }) {
  const dlg = document.createElement('dialog'); dlg.id = 'route-dialog'; dlg.className = 'route-dialog'; document.body.append(dlg);
  let opener = null;
  const close = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => { dlg.replaceChildren(); opener?.focus?.(); opener = null; });
  dlg.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });

  function open(g, r) {
    const code = r.code || r.site?.id || r.country, route = routeSegments(code);
    if (!route) return false;
    opener = document.activeElement;
    const live = g?.world?.paths?.find(p => p.rid === r.id), st = live ? pathStatus(live) : null;
    const seg = st?.segments ?? null, transit = seg?.sea ?? 'ok', aidc = seg?.aidc ?? 'ok';
    dlg.replaceChildren();
    const head = el('div', 'rm-head');
    head.append(el('div', 'rm-title', `요청 #${r.id} · ${r.company} · ${route.site.city}(${route.site.country}) → 울산 AIDC`),
      button('닫기 (Esc)', close, 'link', { 'data-route-close': '' }));
    dlg.append(head);
    const body = el('div', 'rm-body');
    // Map
    const map = svg('svg', { viewBox: '-180 -76 360 140', class: 'rm-map', role: 'img', 'aria-label': `${route.site.city}에서 울산 AIDC까지 가상 경로` });
    map.append(svg('rect', { x: -180, y: -76, width: 360, height: 140, class: 'rm-sea' }), svg('path', { d: landD(), class: 'rm-land' }));
    for (const l of BACKGROUND_LINKS) map.append(svg('path', { d: pathD(l.path), class: 'rm-bg' }));
    for (const s of Object.values(SITES)) { const c = svg('circle', { cx: wrapLon(s.lon), cy: y(s.lat), r: 1.1, class: 'rm-site' }); map.append(c); }
    // One state per segment from the engine world path; the map stroke and the list row use the same value.
    const stateOf = s => s.id === 'backbone' ? (seg?.backbone ?? 'ok') : (s.kind === 'sea' || s.id === 'access') ? transit : 'ok';
    route.segments.forEach((s, i) => {
      const d = pathD(s.points);
      map.append(svg('path', { d, class: `rm-route rm-${s.kind}`, stroke: TONE[stateOf(s)] ?? TONE.ok }));
      if (live) map.append(svg('path', { d, class: 'rm-flow', style: `animation-delay:${(i * .35).toFixed(2)}s` }));
    });
    const dot = (lonLat, cls, label, dy = -3) => { const [lon, lat] = lonLat, x = wrapLon(lon);
      map.append(svg('circle', { cx: x, cy: y(lat), r: 2.2, class: cls })); const t = svg('text', { x: x + 2.8, y: y(lat) + dy, class: 'rm-label' }); t.textContent = label; map.append(t); };
    dot(route.site.lonLat, 'rm-from', route.site.city);
    if (route.landing) dot(route.landing.lonLat, 'rm-landing', '육양국', 5);
    dot(route.aidc, `rm-aidc rm-aidc-${aidc}`, '울산 AIDC', -4);
    body.append(map);
    // Segment list (customer side first) with the engine's state for this request
    const side = el('div', 'rm-side');
    side.append(el('strong', '', live ? '경로 구간 · 엔진 상태' : '경로 구간 (기록 보기 · 지금은 점등하지 않음)'));
    const ol = el('ol', 'rm-segs');
    const word = v => (v === 'ok' ? '정상' : '이상 증상');
    for (const s of route.segments) { const li = el('li', `rm-seg rm-seg-${live ? stateOf(s) : 'idle'}`); li.dataset.segment = s.id; li.append(el('b', '', s.name), el('small', '', live ? word(stateOf(s)) : '—')); ol.append(li); }
    if (route.landing) { const li = el('li', `rm-seg rm-seg-${live ? (seg?.landing ?? 'ok') : 'idle'}`); li.dataset.segment = 'landing'; li.append(el('b', '', route.landing.name), el('small', '', live ? word(seg?.landing ?? 'ok') : '—')); ol.insertBefore(li, ol.children[route.segments.length - 1]); }
    const last = el('li', `rm-seg rm-seg-${live ? aidc : 'idle'}`); last.dataset.segment = 'aidc'; last.append(el('b', '', '울산 AIDC · 서버동'), el('small', '', live ? ({ ok: '정상', fault: '서버 장애', repairing: '복구·이전 준비' })[aidc] ?? aidc : '—')); ol.append(last);
    side.append(ol);
    if (st?.message) side.append(el('p', 'rm-msg', st.message));
    side.append(el('small', 'ops-note', '교육용 가상 경로입니다. 실제 해저 케이블·통신사 경로·좌표가 아닙니다. 지도를 열고 닫아도 시간·점수·자원은 바뀌지 않습니다.'));
    body.append(side);
    dlg.append(body);
    dlg.dataset.routeRid = String(r.id); dlg.dataset.routeLive = live ? '1' : '0';
    dlg.showModal(); dlg.querySelector('[data-route-close]')?.focus();
    return true;
  }
  return { open, close, isOpen: () => dlg.open };
}
