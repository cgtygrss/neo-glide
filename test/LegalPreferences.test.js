import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Capacitor } from '@capacitor/core';
import { verifiedProcessingFixture } from './helpers/PrivacyFixture.js';
verifiedProcessingFixture();
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@capacitor-community/admob') return { url: 'test:rewarded-ad-provider', shortCircuit: true };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url !== 'test:rewarded-ad-provider') return nextLoad(url, context);
    return { format: 'module', shortCircuit: true, source: `
      export const AdmobConsentStatus = { REQUIRED: 'REQUIRED' };
      export const MaxAdContentRating = { ParentalGuidance: 'PG' };
      export const RewardAdPluginEvents = { Rewarded: 'reward', Dismissed: 'dismiss', FailedToShow: 'failedToShow', FailedToLoad: 'failedToLoad' };
      const listeners = new Map();
      const fixture = () => globalThis.rewardedProviderFixture;
      export const AdMob = {
        requestConsentInfo: async () => {
          const { calls, allowed } = fixture();
          calls.push('consentInfo');
          return { status: allowed ? 'OBTAINED' : 'REQUIRED', canRequestAds: allowed, isConsentFormAvailable: true };
        },
        showConsentForm: async () => { fixture().calls.push('consentForm'); },
        initialize: async () => { fixture().calls.push('sdkStart'); },
        addListener: async (event, cb) => { listeners.set(event, cb); return { remove: async () => listeners.delete(event) }; },
        prepareRewardVideoAd: async () => { fixture().calls.push('adLoad'); },
        showRewardVideoAd: async () => { fixture().calls.push('adShow'); listeners.get('reward')(); listeners.get('dismiss')(); },
      };
    ` };
  },
});
const { LEGAL_ACKNOWLEDGEMENT_KEY, LEGAL_VERSIONS, acceptGameTerms, hasAcceptedGameTerms, hasCurrentLegalAcknowledgement, readLegalAcknowledgement } = await import('../src/privacy/LegalPreferences.js');
const { chooseAudience, onlineServicesAllowed, privacyRightsAccessAllowed } = await import('../src/privacy/AudiencePolicy.js');
const { initializeMonetization, showRewardedAd } = await import('../src/services/MonetizationService.js');
const fixture = () => {
  const map = new Map();
  globalThis.localStorage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key) };
  return map;
};
test('the old welcome dismissal cannot unlock play, and starting terms do not enable online services on their own', () => {
  const records = fixture();
  records.set('neo_glide_welcome_notice_v1', 'seen');
  assert.equal(hasAcceptedGameTerms(), false);
  assert.equal(hasCurrentLegalAcknowledgement(), false); assert.equal(onlineServicesAllowed(), false);
  acceptGameTerms();
  assert.equal(hasAcceptedGameTerms(), true);
  assert.equal(readLegalAcknowledgement().terms, LEGAL_VERSIONS.terms);
  assert.equal(onlineServicesAllowed(), false);
  chooseAudience('adult');
  assert.equal(privacyRightsAccessAllowed(), true, 'Rights access cannot depend on accepting new game terms');
  assert.equal(onlineServicesAllowed(), true);
  const key = 'neo_glide_game_terms_acceptance_v1';
  records.set(key, JSON.stringify({ ...JSON.parse(records.get(key)), version: 'old' }));
  assert.equal(hasAcceptedGameTerms(), false);
  assert.throws(() => acceptGameTerms({ getItem: () => null, setItem: () => {} }), /Could not save/);
});
test('old, malformed, unavailable and future-dated notices fail closed without replacing saves', () => {
  const map = fixture(); map.set('saved-game', 'retained');
  for (const value of ['{', '{}', '{"privacy":"older-version"}', JSON.stringify({ terms: LEGAL_VERSIONS.terms, privacy: LEGAL_VERSIONS.privacy, kvkk: LEGAL_VERSIONS.kvkk, acknowledgedAt: Date.now() + 86400000 })]) {
    map.set(LEGAL_ACKNOWLEDGEMENT_KEY, value); assert.equal(hasCurrentLegalAcknowledgement(), false);
  }
  assert.equal(map.get('saved-game'), 'retained');
  assert.equal(readLegalAcknowledgement({ getItem() { throw Error('blocked'); } }), null);
});
test('Watch ad goes directly to provider choices on eligible devices without an app ad preference', async t => {
  fixture();
  globalThis.rewardedProviderFixture = { calls: [], allowed: false };
  const { calls } = globalThis.rewardedProviderFixture;
  chooseAudience('adult');
  acceptGameTerms();
  assert.deepEqual(await initializeMonetization(), { privacyOptionsRequired: false });
  await assert.rejects(showRewardedAd('earnings'), /unavailable/);
  assert.deepEqual(calls, []);

  t.mock.method(Capacitor, 'isNativePlatform', () => true);
  t.mock.method(Capacitor, 'getPlatform', () => 'android');
  await assert.rejects(showRewardedAd('earnings'), error => error.cause?.message === 'Advertising consent is required before loading an ad.');
  assert.deepEqual(calls, ['consentInfo', 'consentForm', 'consentInfo']);

  globalThis.rewardedProviderFixture.allowed = true;
  assert.equal(await showRewardedAd('earnings'), true);
  assert.deepEqual(calls.slice(3), ['consentInfo', 'sdkStart', 'adLoad', 'adShow']);
  localStorage.setItem('neo_glide_audience_v1', '{"version":1,"group":"under13"}');
  await assert.rejects(showRewardedAd('earnings'), /family play/);
  assert.equal(calls.length, 7);
});
