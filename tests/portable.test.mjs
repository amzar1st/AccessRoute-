import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { parsePlan, serializePlan, canonicalReport, verifyRecord, exportRecord } from '../web/portable.mjs';

const routes = [[['NORTH', 'P2', 0, 5, ['DEMO-N']]]];
const departure = 1794553201;
const plan = { format: 'accessroute-itinerary', version: 1, mode: 'demo', departure, routes };
test('portable itineraries preserve exact departure seconds and connected routes', () => {
  assert.deepEqual(parsePlan(serializePlan('demo', departure, routes)), plan);
  assert.deepEqual(parsePlan(JSON.stringify({ ...plan, contract: 'attacker override' })), plan);
});
test('untrusted imports reject malformed, excessive and contract-invalid inputs', () => {
  for (const patch of [{ version: 2 }, { mode: 'other' }, { routes: [] }, { routes: [routes[0], routes[0], routes[0]] },
    { routes: [[null]] }, { routes: [[['A', 'B', 0, 1, null]]] }, { routes: [[['A', 'B', 0, 1, [2]]]] },
    { routes: [[['A', 'B', 0, 1, ['EL1', 'EL1']]]] }, { mode: 'mta' }, { departure: 1 }]) {
    assert.throws(() => parsePlan(JSON.stringify({ ...plan, ...patch })));
  }
  assert.throws(() => parsePlan(' '.repeat(16385)));
  assert.throws(() => parsePlan('{'));
});
test('canonical serialization agrees with Python ASCII escaping and sorted keys', () => {
  assert.equal(canonicalReport({ z: 'é😀\u007f', a: [true, null, 2] }), '{"a":[true,null,2],"z":"\\u00e9\\ud83d\\ude00\\u007f"}');
  assert.throws(() => canonicalReport({ departure: 1.5 }));
});
test('report verification and export reject altered evidence or commitments', async () => {
  const report = { mode: 'demo', departure, routes: [{ verdict: 'BLOCKED', legs: [] }] };
  const digest = createHash('sha256').update(canonicalReport(report)).digest('hex');
  const record = { report, digest };
  assert.equal(await verifyRecord(record), record);
  await assert.rejects(verifyRecord({ report: { ...report, departure: departure + 1 }, digest }), /mismatch/);
  await assert.rejects(verifyRecord({ report, digest: 'bad' }));
  const contract = '0x' + 'A'.repeat(40), account = '0x' + 'B'.repeat(40), request = '1'.repeat(32);
  const exported = JSON.parse(await exportRecord(record, contract, account, request));
  assert.equal(exported.contract, contract);
  assert.equal(exported.chain_id, 61999);
  assert.equal(exported.record_key, account.toLowerCase() + '/' + request);
  assert.deepEqual(exported.record, record);
  assert.match(exported.verification, /not proof of chain finality/);
  await assert.rejects(exportRecord(record, 'bad', account, request));
});
