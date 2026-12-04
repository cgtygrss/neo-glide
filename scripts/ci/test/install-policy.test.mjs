import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assertInstallPolicy } from '../verify-install-policy.mjs';

const policy = JSON.parse(readFileSync(new URL('../../../ci/install-script-policy.json', import.meta.url)));
const locks = Object.fromEntries(['.', 'backend', 'tools/ci'].map(tree => [tree, JSON.parse(readFileSync(new URL(`../../../${tree}/package-lock.json`, import.meta.url)))]));
test('unknown install scripts and silently changed lifecycle tarballs cannot reach a permitted rebuild', () => {
  assert.doesNotThrow(() => assertInstallPolicy(locks, policy));
  const unknown = structuredClone(locks);
  unknown['.'].packages['node_modules/unreviewed'] = { version: '1.0.0', integrity: 'unreviewed', hasInstallScript: true };
  assert.throws(() => assertInstallPolicy(unknown, policy), /Review lifecycle-package changes/);
  const changed = structuredClone(locks); changed['tools/ci'].packages['node_modules/re2'].integrity = 'replaced-tarball';
  assert.throws(() => assertInstallPolicy(changed, policy), /integrity/);
  const broadened = structuredClone(policy); broadened.trees['.']['node_modules/esbuild'].action = 'native-rebuild';
  assert.throws(() => assertInstallPolicy(locks, broadened), /Only the existing pinned RE2/);
});
