import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  MaxAdContentRating,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { withAdAudioRecovery } from './AdAudioRecovery.js';
import { onlineServicesAllowed } from '../privacy/AudiencePolicy.js';
import { advertisingProcessingReady } from '../privacy/ProcessingPolicy.js';
import { runtimeRealm } from '../account/RuntimeRealm.js';

const TEST_REWARDED_IDS = { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' };
const PRIVACY_OPTIONS_REQUIRED = 'REQUIRED';

let privacyOptionsRequired = false;
const nativePrivacy = registerPlugin('NeoGlidePrivacy');

const platform = () => Capacitor.getPlatform();
const configuredRewardedId = () => platform() === 'ios' ? import.meta.env.VITE_ADMOB_REWARDED_IOS : import.meta.env.VITE_ADMOB_REWARDED_ANDROID;

// Live inventory is intentionally opt-in. `npm run build` always compiles test IDs,
// even if a local .env.production contains live unit IDs.
const isLiveNativeInventoryEnabled = () => import.meta.env?.MODE === 'release' && import.meta.env.VITE_ADMOB_LIVE_RELEASE === 'true';
const isTestAdsEnabled = () => !isLiveNativeInventoryEnabled();

export const isNativeAdMobAvailable = () => onlineServicesAllowed() && advertisingProcessingReady()
  && runtimeRealm() === 'Production' && Capacitor.isNativePlatform();
export const isAdPrivacyOptionsRequired = () => privacyOptionsRequired;

export function updatePrivacyState(consent) {
  privacyOptionsRequired = consent.privacyOptionsRequirementStatus === PRIVACY_OPTIONS_REQUIRED;
  return { ready: Boolean(consent.canRequestAds), privacyOptionsRequired };
}

export function createSingleFlightRunner(action) {
  let inFlight = null;
  return (...args) => {
    if (inFlight) return inFlight;
    inFlight = Promise.resolve().then(() => action(...args)).finally(() => { inFlight = null; });
    return inFlight;
  };
}

const errorFromEvent = (event, fallback) => new Error(event?.message || event?.error?.message || fallback);

// The iOS plugin rejects prepare() with only "Loading failed". Its load event
// carries the real SDK reason, so attach before requesting and always detach.
export async function prepareRewardedAd({ adMob, events, prepare, options }) {
  let failure;
  const handle = await adMob.addListener(events.FailedToLoad, error => { failure = error; });
  try {
    return await prepare(options);
  } catch (error) {
    if (!failure) throw error;
    const detailed = errorFromEvent(failure, error.message || 'The rewarded ad could not be loaded.');
    detailed.nativeCode = failure.code;
    detailed.cause = error;
    throw detailed;
  } finally {
    try { await handle?.remove?.(); } catch { /* Removing a diagnostic listener must not replace the ad result. */ }
  }
}

// The plugin's show promise is not a reliable reward signal on every native platform.
// Reward is recorded immediately, but callers only proceed once the ad is dismissed.
export async function presentRewardedAd({ adMob, events, show }) {
  const handles = [];
  let earned = false;
  let settled = false;
  let resolveResult;
  let rejectResult;
  const cleanup = async () => {
    await Promise.all(handles.map(handle => handle?.remove?.().catch(() => undefined)));
  };
  const settle = (callback, value) => {
    if (settled) return;
    settled = true;
    void cleanup().finally(() => callback(value));
  };
  const result = new Promise((resolve, reject) => {
    resolveResult = resolve;
    rejectResult = reject;
  });

  try {
    if (events.Rewarded) handles.push(await adMob.addListener(events.Rewarded, () => { earned = true; }));
    handles.push(await adMob.addListener(events.Dismissed, () => settle(resolveResult, earned)));
    handles.push(await adMob.addListener(events.FailedToShow, error => {
      settle(rejectResult, errorFromEvent(error, 'The rewarded ad could not be shown.'));
    }));
  } catch (error) {
    await cleanup();
    throw error;
  }

  // Do not await this promise: dismissal is the terminal lifecycle event. Catching it
  // prevents a native bridge rejection from becoming an unhandled rejection.
  Promise.resolve().then(show).catch(error => {
    settle(rejectResult, errorFromEvent(error, 'The rewarded ad could not be shown.'));
  });
  return result;
}

export function createAdConsentController({ adMob, consentApi, isIOS, getOptions, onState = () => {} }) {
  let preparation;
  let initialization;
  let privacyRequest;
  let sdkStarted = false;
  let sdkStart;
  const refresh = async () => {
    const consent = await consentApi.requestConsentInfo();
    onState(consent);
    return consent;
  };
  function prepare() {
    if (privacyRequest) return privacyRequest.then(() => prepare());
    if (preparation) return preparation;
    const request = Promise.resolve().then(async () => {
      let consent = await refresh();
      if (consent.status === AdmobConsentStatus.REQUIRED && consent.isConsentFormAvailable) {
        await consentApi.showConsentForm();
        consent = await refresh();
      }
      if (consent.canRequestAds && isIOS()) {
        try {
          const tracking = await adMob.trackingAuthorizationStatus();
          if (tracking.status === 'notDetermined') await adMob.requestTrackingAuthorization();
        } catch { /* System tracking permission is optional. */ }
      }
      return {
        ready: Boolean(consent.canRequestAds),
        privacyOptionsRequired: consent.privacyOptionsRequirementStatus === PRIVACY_OPTIONS_REQUIRED,
      };
    });
    preparation = request;
    void request.then(status => {
      if (!status.ready && preparation === request) preparation = undefined;
    }, () => { if (preparation === request) preparation = undefined; });
    return request;
  }
  function initialize() {
    if (privacyRequest) return privacyRequest.then(() => initialize());
    if (initialization) return initialization;
    const request = prepare().then(async status => {
      if (!status.ready || sdkStarted) return status;
      sdkStart ??= Promise.resolve().then(() => adMob.initialize(getOptions())).then(() => { sdkStarted = true; })
        .catch(error => { sdkStart = undefined; throw error; });
      await sdkStart;
      return status;
    });
    initialization = request;
    void request.then(status => {
      if (!status.ready && initialization === request) initialization = undefined;
    }, () => { if (initialization === request) initialization = undefined; });
    return request;
  }
  function showPrivacyOptions() {
    if (privacyRequest) return privacyRequest;
    const previous = initialization || preparation;
    privacyRequest = Promise.resolve().then(async () => {
      await previous?.catch(() => undefined);
      const consent = await refresh();
      if (consent.privacyOptionsRequirementStatus === PRIVACY_OPTIONS_REQUIRED) await consentApi.showPrivacyOptionsForm();
      const updatedConsent = await refresh();
      preparation = undefined;
      initialization = undefined;
      return {
        ready: Boolean(updatedConsent.canRequestAds),
        privacyOptionsRequired: updatedConsent.privacyOptionsRequirementStatus === PRIVACY_OPTIONS_REQUIRED,
      };
    }).catch(error => { preparation = initialization = undefined; throw error; })
      .finally(() => { privacyRequest = undefined; });
    return privacyRequest;
  }
  return { prepare, initialize, showPrivacyOptions };
}

// The iOS AdMob plugin wires its consent form presenter only in initialize(),
// which also starts MobileAds. Our UMP-only bridge can present consent first.
const privacyProvider = () => platform() === 'ios' ? nativePrivacy : AdMob;
const consentApi = {
  requestConsentInfo: () => privacyProvider().requestConsentInfo(),
  showConsentForm: () => privacyProvider().showConsentForm(),
  showPrivacyOptionsForm: () => privacyProvider().showPrivacyOptionsForm(),
};
const consentController = createAdConsentController({
  adMob: AdMob, consentApi, isIOS: () => platform() === 'ios', onState: updatePrivacyState,
  getOptions: () => ({ initializeForTesting: isTestAdsEnabled(), maxAdContentRating: MaxAdContentRating.ParentalGuidance, tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false }),
});

export async function initializeAdMob() {
  if (!isNativeAdMobAvailable()) return { ready: false, reason: 'web', privacyOptionsRequired: false };
  return { ...await consentController.initialize(), testMode: isTestAdsEnabled() };
}

export async function prepareAdPrivacy() {
  if (!isNativeAdMobAvailable()) return { ready: false, privacyOptionsRequired: false };
  return consentController.prepare();
}

async function showConfiguredRewardedAd({ prepare, show, adId, events, ssv }) {
  return withAdAudioRecovery(async () => {
    await prepareRewardedAd({ adMob: AdMob, events, prepare,
      options: { adId, isTesting: isTestAdsEnabled(), immersiveMode: true, ...(ssv ? { ssv } : {}) } });
    return presentRewardedAd({ adMob: AdMob, events, show });
  });
}

const runRewardedAd = createSingleFlightRunner(async (ssv) => {
    const status = await initializeAdMob();
    if (!status.ready) throw new Error('Advertising consent is required before loading an ad.');
    const adId = isTestAdsEnabled() ? TEST_REWARDED_IDS[platform()] : configuredRewardedId();
    if (!adId) throw new Error('The rewarded AdMob unit is not configured.');
    return showConfiguredRewardedAd({ prepare: options => AdMob.prepareRewardVideoAd(options), show: () => AdMob.showRewardVideoAd(), adId, events: RewardAdPluginEvents, ssv });
  });

export const showAdMobRewardedAd = ssv => runRewardedAd(ssv);

export async function showAdPrivacyOptions() {
  if (!isNativeAdMobAvailable()) return { required: false };
  const status = await consentController.showPrivacyOptions();
  return { required: status.privacyOptionsRequired };
}
