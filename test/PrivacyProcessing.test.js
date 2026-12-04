import test from 'node:test';
import assert from 'node:assert/strict';
import { onlineProcessingReady, advertisingProcessingReady } from '../src/privacy/ProcessingPolicy.js';
import { onlineServicesAllowed, privacyRightsAccessAllowed } from '../src/privacy/AudiencePolicy.js';
import { acceptGameTerms, hasAcceptedGameTerms } from '../src/privacy/LegalPreferences.js';
import { isNativeAdMobAvailable } from '../src/services/AdMobService.js';
import { identity, callServer } from '../src/account/FirebaseClient.js';
import { startAccount, syncAccount } from '../src/account/AccountService.js';
import { initializeMonetization, purchaseProduct, restorePurchases, showRewardedAd } from '../src/services/MonetizationService.js';
import { seedLegalAcknowledgement } from './helpers/PrivacyFixture.js';

test('pending provider safeguards cannot be bypassed by a saved adult band or a forged acknowledgement', async () => {
  const values = new Map([['neo_glide_audience_v1', '{"version":1,"group":"adult"}']]);
  globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  seedLegalAcknowledgement();
  acceptGameTerms();
  const before = [...values];
  let requests = 0;
  const fetch = globalThis.fetch;
  globalThis.fetch = async () => { requests++; throw Error('Unexpected network'); };
  try {
    assert.equal(onlineProcessingReady(), false); assert.equal(advertisingProcessingReady(), false);
    assert.equal(onlineServicesAllowed(), false); assert.equal(privacyRightsAccessAllowed(), false);
    assert.equal(hasAcceptedGameTerms(), true);
    assert.equal(isNativeAdMobAvailable(), false);
    for (const action of [() => identity.restore(), () => identity.guest(), () => callServer('sync'), () => purchaseProduct('credits_50000'), () => restorePurchases(), () => showRewardedAd('earnings')]) await assert.rejects(action, /family play/);
    await assert.rejects(identity.restoreForPrivacyRights(), /contact support/);
    await assert.rejects(callServer('deleteAccount'), /contact support/);
    await startAccount(); await syncAccount(); await initializeMonetization();
    assert.equal(requests, 0); assert.deepEqual([...values], before);
  } finally { globalThis.fetch = fetch; }
});
