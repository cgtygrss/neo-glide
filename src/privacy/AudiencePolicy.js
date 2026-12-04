export const AUDIENCE_KEY = 'neo_glide_audience_v1';
import { localPlaySelection } from '../account/LocalPlayMode.js';
import { hasCurrentLegalAcknowledgement } from './LegalPreferences.js';
import { onlineProcessingReady } from './ProcessingPolicy.js';
const AGE_GROUPS = ['under13', '13to17', 'adult'];

export function readAudience(storage) {
  try {
    storage ??= globalThis.localStorage;
    const value = JSON.parse(storage?.getItem(AUDIENCE_KEY) || 'null');
    return value?.version === 1 && AGE_GROUPS.includes(value.group) ? value.group : null;
  } catch { return null; }
}

// Missing, unreadable or unrecognized preferences always use local family play.
export const onlineServicesAllowed = () => readAudience() === 'adult' && onlineProcessingReady()
  && hasCurrentLegalAcknowledgement() && !localPlaySelection();
// Rights requests must never require agreement to new game/service terms.
export const privacyRightsAccessAllowed = () => readAudience() === 'adult' && onlineProcessingReady();
export function requirePrivacyRightsAccess() {
  if (!privacyRightsAccessAllowed()) throw new Error('Use Settings → Account deletion or KVKK notice to contact support without accepting service terms.');
}
export function requireAdultServices() {
  if (!onlineServicesAllowed()) throw new Error('Online services, ads and purchases are unavailable in family play.');
}

export function chooseAudience(group, storage = globalThis.localStorage) {
  if (!AGE_GROUPS.includes(group)) throw new Error('Choose an age group.');
  const current = readAudience(storage);
  // No back-button/reopen route lets a younger player select an older band.
  if (current && current !== group) throw new Error('This device already has an age group. A parent can contact support to correct it.');
  storage.setItem(AUDIENCE_KEY, JSON.stringify({ version: 1, group }));
  if (readAudience(storage) !== group) throw new Error('Your age choice could not be saved. You can still play locally.');
  return group;
}
