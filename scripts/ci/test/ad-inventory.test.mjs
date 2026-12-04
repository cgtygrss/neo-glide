import test from 'node:test';
import assert from 'node:assert/strict';
import { assertAdInventory } from '../ad-inventory.mjs';

test('disabled inventory requires a pending review and rejects any compiled unit', () => {
  const settings = { platform: 'ios', mode: 'disabled', advertisingReady: false };
  assert.doesNotThrow(() => assertAdInventory(new Set(), settings));
  assert.throws(() => assertAdInventory(new Set(['ca-app-pub-123/456']), settings));
  assert.throws(() => assertAdInventory(new Set(), { ...settings, advertisingReady: true }));
});

test('enabled inventory always requires the expected unit and rejects mixed live/test units', () => {
  for (const [platform, demo] of [
    ['ios', 'ca-app-pub-3940256099942544/1712485313'],
    ['android', 'ca-app-pub-3940256099942544/5224354917'],
  ]) {
    const expectedLive = 'ca-app-pub-8003289282406955/7613356581';
    const settings = { platform, mode: 'test', advertisingReady: true, expectedLive };
    assert.doesNotThrow(() => assertAdInventory(new Set([demo]), settings));
    assert.throws(() => assertAdInventory(new Set(), settings));
    assert.throws(() => assertAdInventory(new Set([demo, expectedLive]), settings));
    assert.doesNotThrow(() => assertAdInventory(new Set([expectedLive]), { ...settings, mode: 'live' }));
    assert.throws(() => assertAdInventory(new Set([demo]), { ...settings, mode: 'live' }));
    assert.throws(() => assertAdInventory(new Set([expectedLive]), { ...settings, mode: 'live', advertisingReady: false }));
  }
});
