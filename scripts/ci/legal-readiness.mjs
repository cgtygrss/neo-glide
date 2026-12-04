import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const processingPolicy = () => JSON.parse(readFileSync(new URL('../../backend/shared/privacy-release.json', import.meta.url), 'utf8'));

export function assertLegalReadiness(mode, policy = processingPolicy(), now = Date.now()) {
  assert.ok(['dry-run', 'publish', 'device-test'].includes(mode), 'Unknown distribution mode.');
  assert.equal(policy.schema, 1, 'Unrecognized privacy processing policy.');
  if (mode === 'dry-run') return;
  const review = policy.onlineProcessing;
  assert.equal(review?.status, 'verified', 'Online data processing/transfer safeguards are pending. Do not distribute, deploy or substitute user consent for the missing provider safeguards.');
  assert.match(review.evidenceReference || '', /^[A-Za-z0-9_-]{6,100}$/, 'A reviewed private evidence reference is required; never commit the contract itself.');
  assert.match(review.reviewedOn || '', /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(Number.isFinite(Date.parse(review.reviewedOn)) && Date.parse(review.reviewedOn) <= now, 'Invalid or future legal review date.');
  assert.equal(new Date(review.reviewedOn).toISOString().slice(0, 10), review.reviewedOn, 'Invalid legal review calendar date.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) assertLegalReadiness(process.argv[2]);
