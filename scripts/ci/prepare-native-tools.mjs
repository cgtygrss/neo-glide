import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifyInstallPolicy } from './verify-install-policy.mjs';

const { policy } = verifyInstallPolicy();
const approved = policy.trees['tools/ci']['node_modules/re2'];
assert.equal(approved.action, 'native-rebuild');
const installed = JSON.parse(readFileSync('tools/ci/node_modules/re2/package.json'));
assert.equal(installed.version, approved.version);
// npm ci has already verified this tarball's pinned integrity. Rebuild only
// the one reviewed native tool; do not re-enable general dependency hooks.
execFileSync('npm', ['rebuild', '--prefix', 'tools/ci', '--ignore-scripts=false', 're2'], { stdio: 'inherit' });
const require = createRequire(new URL('../../tools/ci/package.json', import.meta.url));
const RE2 = require('re2');
assert.equal(new RE2('^neo-glide$').test('neo-glide'), true);
console.log('Pinned RE2 native tool is loadable; other install hooks remained disabled.');
