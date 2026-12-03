import test from 'node:test';
import assert from 'node:assert/strict';
import { createAutoTime } from '../src/auto-time.js';

const game = (o = {}) => ({ id: 'g1', mode: 'free', canAdvance: true, clock: { minute: 0 }, requests: [{ id: 1, stage: 'running' }], ...o });

test('a manual time step while automatic play runs stops it when the step brought a new request (review finding)', () => {
  let cur = game();
  const toasts = [];
  const auto = createAutoTime({ game: () => cur, send: async () => ({ ok: true }), blocked: () => '', toast: t => toasts.push(t) });
  assert.equal(auto.start('test'), true);
  const prev = cur;
  cur = game({ clock: { minute: 10 }, requests: [...prev.requests, { id: 2, stage: 'incoming' }] });
  auto.afterAction(prev, cur, { type: 'advance_time', minutes: 10 }, { ok: true });
  assert.equal(auto.view().on, false);
  assert.match(toasts.at(-1) ?? '', /자동 진행 정지/);
  auto.reset();
});

test('a quiet manual step keeps automatic play on', () => {
  let cur = game();
  const auto = createAutoTime({ game: () => cur, send: async () => ({ ok: true }), blocked: () => '' });
  auto.start('test'); const prev = cur; cur = game({ clock: { minute: 10 } });
  auto.afterAction(prev, cur, { type: 'advance_time', minutes: 10 }, { ok: true });
  assert.equal(auto.view().on, true);
  auto.reset();
});
