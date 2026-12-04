import policy from '../../backend/shared/privacy-release.json' with { type: 'json' };

const validReview = value => value?.status === 'verified'
  && typeof value.evidenceReference === 'string' && /^[A-Za-z0-9_-]{6,100}$/.test(value.evidenceReference)
  && typeof value.reviewedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.reviewedOn)
  && Number.isFinite(Date.parse(value.reviewedOn)) && Date.parse(value.reviewedOn) <= Date.now()
  && new Date(value.reviewedOn).toISOString().slice(0, 10) === value.reviewedOn;

// No environment variable, age choice or consent checkbox can certify a
// provider contract. Activation requires a reviewed source change on Dev.
export const onlineProcessingReady = () => policy.schema === 1 && validReview(policy.onlineProcessing);
export const advertisingProcessingReady = () => onlineProcessingReady()
  && validReview(policy.advertisingProcessing)
  && typeof policy.advertisingProcessing.consentConfigurationReference === 'string'
  && /^[A-Za-z0-9_-]{6,100}$/.test(policy.advertisingProcessing.consentConfigurationReference);
