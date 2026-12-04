import assert from 'node:assert/strict';

export function assertAdInventory(units, { platform, mode, advertisingReady, expectedLive }) {
  assert.ok(['ios', 'android'].includes(platform), 'Unknown ad inventory platform.');
  assert.ok(['disabled', 'test', 'live'].includes(mode), 'Unknown ad inventory mode.');
  if (mode === 'disabled') {
    assert.equal(advertisingReady, false, 'Disabled inventory requires a pending processing review.');
    assert.equal(units.size, 0, 'A disabled build contains ad units.');
    return;
  }
  assert.ok(units.size, 'No native ad unit is present in the compiled web assets.');
  const demo = platform === 'ios'
    ? 'ca-app-pub-3940256099942544/1712485313'
    : 'ca-app-pub-3940256099942544/5224354917';
  if (mode === 'test') {
    assert.ok(units.has(demo), 'The rewarded demo ad unit is missing.');
    assert.ok([...units].every(unit => unit.startsWith('ca-app-pub-3940256099942544/')),
      'Live ads in a test package.');
  } else {
    assert.equal(advertisingReady, true, 'Live inventory requires verified advertising processing.');
    assert.ok(expectedLive && units.has(expectedLive), 'The configured live rewarded ad unit is missing.');
    assert.ok([...units].every(unit => !unit.startsWith('ca-app-pub-3940256099942544/')),
      'Demo ads in a live package.');
  }
}
