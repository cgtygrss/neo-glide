import test from 'node:test';
import assert from 'node:assert/strict';
import { assertLegalReadiness, processingPolicy } from '../legal-readiness.mjs';

test('pending international processing safeguards permit signed dry runs only', () => {
  const pending = processingPolicy();
  pending.onlineProcessing = { status: 'pending', reviewedOn: null, evidenceReference: null };
  assert.doesNotThrow(() => assertLegalReadiness('dry-run', pending));
  for (const mode of ['publish', 'device-test']) assert.throws(() => assertLegalReadiness(mode, pending), /pending/);
  assert.throws(() => assertLegalReadiness('unknown', pending));
});
test('activation needs a real dated review reference; booleans and future/invalid dates do not certify it', () => {
  const policy = processingPolicy(), now = Date.parse('2026-11-29T12:00:00Z');
  policy.onlineProcessing = { status: 'verified', reviewedOn: '2026-11-29', evidenceReference: 'TEST_ONLY_REVIEW' };
  assert.doesNotThrow(() => assertLegalReadiness('publish', policy, now));
  for (const patch of [{ status: true }, { evidenceReference: null }, { evidenceReference: 'https://private-contract' }, { reviewedOn: '2026-11-30' }, { reviewedOn: '2026-02-31' }]) assert.throws(() => assertLegalReadiness('publish', { ...policy, onlineProcessing: { ...policy.onlineProcessing, ...patch } }, now));
});
