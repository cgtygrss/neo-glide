import { LEGAL_VERSIONS, validLegalAcknowledgement } from '../../backend/shared/legal-notices.js';
export { LEGAL_VERSIONS };
export const LEGAL_ACKNOWLEDGEMENT_KEY = 'neo_glide_legal_acknowledgement_v1';
const GAME_TERMS_KEY = 'neo_glide_game_terms_acceptance_v1';

function readGameTermsAcceptance(storage = globalThis.localStorage) {
  try {
    const acceptance = JSON.parse(storage?.getItem(GAME_TERMS_KEY) || 'null');
    if (acceptance?.version === LEGAL_VERSIONS.gameTerms && validLegalAcknowledgement(acceptance.online)) return acceptance;
  }
  catch { /* An unreadable record cannot unlock play. */ }
  return null;
}

export const hasAcceptedGameTerms = storage => Boolean(readGameTermsAcceptance(storage));

export function acceptGameTerms(storage = globalThis.localStorage) {
  // The opening dialog offers the notices and asks for agreement to the terms.
  // This record describes the versions presented. It does not claim they were read.
  const online = { terms: LEGAL_VERSIONS.terms, privacy: LEGAL_VERSIONS.privacy, kvkk: LEGAL_VERSIONS.kvkk, acknowledgedAt: Date.now() };
  storage.setItem(GAME_TERMS_KEY, JSON.stringify({ version: LEGAL_VERSIONS.gameTerms, online }));
  if (!hasAcceptedGameTerms(storage)) throw new Error('Could not save the game terms acceptance.');
}

export function readLegalAcknowledgement(storage = globalThis.localStorage) {
  const acceptance = readGameTermsAcceptance(storage);
  if (acceptance) return acceptance.online;
  try {
    const value = JSON.parse(storage?.getItem(LEGAL_ACKNOWLEDGEMENT_KEY) || 'null');
    return validLegalAcknowledgement(value) ? value : null;
  } catch { return null; }
}
export const hasCurrentLegalAcknowledgement = storage => Boolean(readLegalAcknowledgement(storage));
