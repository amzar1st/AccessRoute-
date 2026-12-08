import { addressPattern, recordKey, verifyPlan } from './state.mjs';

export const MAX_PLAN_BYTES = 16384;

export function parsePlan(raw) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).length > MAX_PLAN_BYTES) throw new Error('Itinerary file must be at most 16 KB.');
  const plan = JSON.parse(raw);
  if (!plan || plan.format !== 'accessroute-itinerary' || plan.version !== 1) throw new Error('Unsupported itinerary format or version.');
  verifyPlan(plan.routes, plan.mode, plan.departure);
  return { format: plan.format, version: 1, mode: plan.mode, departure: plan.departure, routes: plan.routes };
}

export function serializePlan(mode, departure, routes) {
  return JSON.stringify(parsePlan(JSON.stringify({ format: 'accessroute-itinerary', version: 1, mode, departure, routes })), null, 2);
}

// Matches the deployed contract's json.dumps(sort_keys=True, ensure_ascii=True).
// Reports contain integers only; reject unsupported numeric values explicitly.
export function canonicalReport(value) {
  if (value === null || typeof value === 'boolean') return JSON.stringify(value);
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) throw new Error('Report contains an unsupported number.');
    return String(value);
  }
  if (typeof value === 'string') return JSON.stringify(value).replace(/[\u007f-\uffff]/g, char => '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0'));
  if (Array.isArray(value)) return '[' + value.map(canonicalReport).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(key => canonicalReport(key) + ':' + canonicalReport(value[key])).join(',') + '}';
  throw new Error('Unsupported report value.');
}

export async function verifyRecord(record) {
  if (!record?.report || !/^[0-9a-f]{64}$/.test(record.digest)) throw new Error('Invalid decision commitment.');
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalReport(record.report)));
  const actual = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
  if (actual !== record.digest) throw new Error('Decision commitment mismatch. Report display and export blocked.');
  return record;
}

export async function exportRecord(record, contract, account, request) {
  if (!addressPattern.test(contract)) throw new Error('Invalid contract address.');
  const key = recordKey(account, request);
  await verifyRecord(record);
  return JSON.stringify({ format: 'accessroute-finalized-report', version: 1, chain_id: 61999,
    contract, record_key: key, exported_at: new Date().toISOString(),
    verification: 'Report digest matches the commitment read from latest finalized state. This file alone is not proof of chain finality.',
    record }, null, 2);
}
