import test from 'node:test';
import assert from 'node:assert/strict';
import { routeSegments } from '../src/network-data.js';
import { SITES } from '../src/catalog.js';

test('every catalog city has a route that ends at the Ulsan AIDC', () => {
  for (const code of Object.keys(SITES)) {
    const r = routeSegments(code);
    assert.ok(r, code);
    const last = r.segments.at(-1);
    assert.equal(last.id, 'backbone', code);
    assert.deepEqual(last.points.at(-1), [r.aidc[0], r.aidc[1]], code);
    if (r.domestic) assert.equal(r.landing, null, code);
    else { assert.ok(r.landing, code); assert.ok(r.segments.some(s => s.kind === 'sea'), code); assert.deepEqual(last.points[0], r.landing.lonLat, code); }
  }
});

test('legacy codes and unknown codes', () => {
  const sg = routeSegments('SG');
  assert.equal(sg.site.id, 'SG-SIN'); assert.equal(sg.segments[0].kind, 'sea');
  assert.equal(routeSegments('XX'), null);
});
