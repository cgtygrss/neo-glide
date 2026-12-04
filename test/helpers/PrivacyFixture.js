import { registerHooks } from 'node:module';
import { LEGAL_VERSIONS } from '../../backend/shared/legal-notices.js';

// Software-only fixtures. They do not modify the pending production policy or
// represent real consent/contracts. No SDK or production project is contacted.
export function verifiedProcessingFixture() {
  const url = new URL('../../src/privacy/ProcessingPolicy.js', import.meta.url).href;
  return registerHooks({ load(candidate, context, nextLoad) {
    if (candidate === url) return { format: 'module', shortCircuit: true, source: 'export const onlineProcessingReady=()=>true; export const advertisingProcessingReady=()=>true;' };
    return nextLoad(candidate, context);
  } });
}
export function seedLegalAcknowledgement(storage = globalThis.localStorage, now = Date.now()) {
  const value = { terms: LEGAL_VERSIONS.terms, privacy: LEGAL_VERSIONS.privacy, kvkk: LEGAL_VERSIONS.kvkk, acknowledgedAt: now };
  storage.setItem('neo_glide_legal_acknowledgement_v1', JSON.stringify(value));
  return value;
}
