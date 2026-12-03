// Automatic virtual time (Issue #11 P2). The engine is the only clock: every step is the same advance_time 10 action
// the [+10분] button sends, and the screen shows only what the engine answered. The loop holds while the player reads
// (dialogs, menu, senior talk, typing, a hidden tab, a request in flight) and stops when the engine reports something
// to look at (autoPauseReason). Nothing is saved: after a reload automatic play is off until the player starts it.
import {autoPauseReason,autoStartsIn} from './game-view.js';

export const AUTO_KEY = 'srs3d.autotime.v1';
// Player actions after which a job is running again: starting it, or answering a fault with a repair / move / fix.
const STARTERS = new Set(['start_job', 'begin_repair', 'migrate', 'respond']);
export const STEP_MS = Object.freeze({ 1: 3000, 2: 1500 });   // 10 virtual minutes per step: a 120-minute job ≈ 36 s at 1×

export function createAutoTime({ game, send, blocked, onChange, toast }) {
  const st = { on: false, speed: 1, reason: '', hold: '', busy: false, steps: 0 };
  let timer = null;
  const pref = () => { try { return localStorage.getItem(AUTO_KEY) !== 'off'; } catch { return true; } };
  const changed = () => onChange?.(view());
  const schedule = ms => { clearTimeout(timer); timer = st.on ? setTimeout(tick, ms) : null; };
  function start(reason = '') { const g = game(); if (!g?.canAdvance) { stop('진행 중인 작업이 없습니다'); return false; }
    st.on = true; st.reason = reason; st.hold = ''; changed(); schedule(STEP_MS[st.speed]); return true; }
  function stop(reason = '', notify = false) { const was = st.on; st.on = false; st.reason = reason; st.hold = ''; clearTimeout(timer); timer = null; changed();
    if (was && notify && reason) toast?.(`자동 진행 정지 · ${reason}`, 'hint'); }
  async function tick() {
    if (!st.on) return;
    const hold = blocked();
    if (hold) { if (st.hold !== hold) { st.hold = hold; changed(); } schedule(400); return; }
    if (st.hold) { st.hold = ''; changed(); }
    const prev = game(); if (!prev?.canAdvance) { stop('진행 중인 작업이 없습니다', true); return; }
    st.busy = true; const res = await send({ type: 'advance_time', minutes: 10, via: 'auto' }, { quiet: true }); st.busy = false;
    if (!st.on) return;
    if (!res?.ok || res.stale) { stop(res?.message || '엔진 응답 없음', true); return; }
    st.steps++;
    const why = autoPauseReason(prev, game());
    if (why) { stop(why, true); return; }
    changed(); schedule(STEP_MS[st.speed]);
  }
  return {
    view, start, stop,
    // A pause by the player sticks (no automatic restart on the next job start) until the player presses ▶ again.
    toggle() { if (st.on) { try { localStorage.setItem(AUTO_KEY, 'off'); } catch { /* private mode */ } stop('일시정지'); } else { try { localStorage.removeItem(AUTO_KEY); } catch { /* private mode */ } start('재개'); } },
    speed() { st.speed = st.speed === 1 ? 2 : 1; changed(); if (st.on) schedule(STEP_MS[st.speed]); },
    // After a player action: a job that just became runnable starts automatic play in the beginner-facing modes.
    afterAction(prev, next, action, res) {
      if (action?.via === 'auto') return;
      // A manual time step while automatic play runs: whatever it brought (new request, fault, incident) stops the loop too.
      if (st.on && action?.type === 'advance_time' && res?.ok) { const why = autoPauseReason(prev, next); if (why) { stop(why, true); return; } }
      if (st.on && !next?.canAdvance) { stop('진행 중인 작업이 없습니다'); return; }
      const running = (next?.requests || []).some(r => ['running', 'recovering', 'hw_repair', 'migration'].includes(r.stage));
      if (!st.on && res?.ok && STARTERS.has(action?.type) && pref() && autoStartsIn(next) && next?.canAdvance && running) start('작업 시작');
    },
    // A different save opened, or the menu took over: never carry automatic play across.
    reset() { stop(''); st.steps = 0; },
    optOut() { try { localStorage.setItem(AUTO_KEY, 'off'); } catch { /* ignore */ } stop('자동 진행 끔'); },
  };
  function view() { return { on: st.on, speed: st.speed, reason: st.reason, hold: st.hold, busy: st.busy, steps: st.steps, stepMs: STEP_MS[st.speed] }; }
}
