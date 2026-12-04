import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function assertInstallPolicy(locks, policy) {
  assert.equal(policy.schema, 1);
  for (const tree of ['.', 'backend', 'tools/ci']) {
    const actual = Object.fromEntries(Object.entries(locks[tree].packages).filter(([,p]) => p.hasInstallScript));
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(policy.trees[tree]).sort(), `Review lifecycle-package changes in ${tree} before installation.`);
    for (const [path, dependency] of Object.entries(actual)) {
      const approved = policy.trees[tree][path];
      assert.equal(dependency.version, approved.version, `Review changed lifecycle version: ${tree}/${path}`);
      assert.equal(dependency.integrity, approved.integrity, `Review changed lifecycle integrity: ${tree}/${path}`);
      assert.ok(['skip', 'native-rebuild'].includes(approved.action));
      if (approved.action === 'native-rebuild') assert.equal(`${tree}/${path}`, 'tools/ci/node_modules/re2', 'Only the existing pinned RE2 native build is allowed.');
    }
  }
}
export function verifyInstallPolicy() {
  const policy = JSON.parse(readFileSync('ci/install-script-policy.json'));
  const locks = Object.fromEntries(['.', 'backend', 'tools/ci'].map(tree => [tree, JSON.parse(readFileSync(`${tree}/package-lock.json`))]));
  assertInstallPolicy(locks, policy);
  return { locks, policy };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  verifyInstallPolicy(); console.log('Lifecycle package versions/integrities match the explicit policy. Install with --ignore-scripts.');
}
