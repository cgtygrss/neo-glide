import policy from './privacy-release.json' with { type: 'json' };
import hashes from './legal-document-hashes.json' with { type: 'json' };
// The content hash invalidates old acknowledgements even if a source edit
// accidentally leaves the human-readable date unchanged.
export const LEGAL_VERSIONS = Object.freeze(Object.fromEntries(Object.entries(policy.documents).map(([name, date]) => [name, `${date}-${hashes[name]}`])));
export const legalNoticeKey = () => `${LEGAL_VERSIONS.terms}_${LEGAL_VERSIONS.privacy}_${LEGAL_VERSIONS.kvkk}`;

// These are statements about service terms and receipt of notices, not a
// blanket consent for advertising, international transfers or future purposes.
export function validLegalAcknowledgement(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).every(key => ['terms', 'privacy', 'kvkk', 'acknowledgedAt'].includes(key))
    && value.terms === LEGAL_VERSIONS.terms && value.privacy === LEGAL_VERSIONS.privacy
    && value.kvkk === LEGAL_VERSIONS.kvkk && Number.isSafeInteger(value.acknowledgedAt)
    && value.acknowledgedAt > 0 && value.acknowledgedAt <= Date.now() + 300000);
}
