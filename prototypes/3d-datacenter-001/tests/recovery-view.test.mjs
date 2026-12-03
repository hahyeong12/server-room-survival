import test from 'node:test';
import assert from 'node:assert/strict';
import { requestRecovery, incidentRecovery } from '../src/recovery-view.js';

const servers = [{ key: 'A', rack: 'R1', state: 'REPAIRING', repairLeft: 10 }, { key: 'B', rack: 'R2', state: 'HEALTHY', repairLeft: 0 }];
const req = (o) => ({ id: 1, allocation: [{ server: 'A' }], network: { needed: 6, available: 3 }, ...o });

test('server repair progress comes only from the engine repairLeft', () => {
  const m = requestRecovery({ servers }, req({ stage: 'hw_repair' }));
  assert.equal(m.family, 'server'); assert.equal(m.phase, 'recover'); assert.equal(m.progress, 0.5);
  const f = requestRecovery({ servers: [{ ...servers[0], state: 'FAULT' }] }, req({ stage: 'hw_fault' }));
  assert.equal(f.phase, 'fault'); assert.equal(f.progress, null);
});

test('migration and network recovery use their own families and totals', () => {
  assert.deepEqual([requestRecovery({ servers }, req({ stage: 'migration', migrationLeft: 10 })).progress], [0]);
  const re = requestRecovery({ servers }, req({ stage: 'recovering', recoveryLeft: 10, network: { recoveredBy: 'reroute', rerouted: true } }));
  assert.equal(re.family, 'path'); assert.equal(re.progress, 0);
  const co = requestRecovery({ servers }, req({ stage: 'recovering', recoveryLeft: 0, network: { recoveredBy: 'compress' } }));
  assert.equal(co.family, 'compress');
  assert.equal(requestRecovery({ servers }, req({ stage: 'recovering', recoveryLeft: 20, network: {} })).family, 'retry');
});

test('a network fault shows no cause until the player opened a diagnosis', () => {
  const r = req({ stage: 'net_fault' });
  assert.equal(requestRecovery({ servers }, r).family, 'network');
  assert.equal(requestRecovery({ servers }, r, { networkDiagnosis: { kind: 'path_down', summary: 's' } }).family, 'path');
  assert.equal(requestRecovery({ servers }, r, { networkDiagnosis: { kind: 'bandwidth', summary: 's' } }).family, 'bandwidth');
  assert.equal(requestRecovery({ servers }, req({ stage: 'running' })), null);
});

test('incident schematic needs a diagnosed cause and follows engine minutes', () => {
  assert.equal(incidentRecovery({}, { state: 'alert', cause: null }), null);
  const m = incidentRecovery({}, { state: 'recovering', cause: 'cooling', recoveryLeft: 10, recoveryTotal: 20, recoveryKey: 'standby_pump', recoveryBy: '예비 펌프' });
  assert.equal(m.family, 'cooling'); assert.equal(m.progress, 0.5);
  const done = incidentRecovery({}, { state: 'monitoring', cause: 'ups', recoveryLeft: 0, recoveryTotal: 20 });
  assert.equal(done.phase, 'check'); assert.equal(done.progress, null, 'no 100% bar before verification');
  const mig = incidentRecovery({ requests: [{ id: 3, migrationLeft: 10 }] }, { rid: 3, state: 'recovering', cause: 'gpu_health', recoveryKey: 'isolate_migrate' });
  assert.equal(mig.family, 'migrate'); assert.equal(mig.progress, 0);
  assert.equal(incidentRecovery({}, { state: 'diagnosed', cause: 'tor_uplink' }).family, 'path');
});
