import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { legalDocumentIds, legalLanguage, legalPage } from '../src/privacy/LegalLanguage.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
test('delivered notices retain critical software copyrights and the complete music license', () => {
  const manifest = JSON.parse(read('public/legal/notices.json'));
  const text = Object.values(manifest.texts).join('\n');
  for (const packageName of ['react', 'react-dom', 'scheduler', 'lucide-react', '@capacitor/core', 'firebase']) {
    const entry = manifest.entries.find(item => item.component === packageName);
    assert.ok(entry, packageName);
    const license = manifest.texts[entry.textHash];
    assert.ok(license);
    assert.equal(createHash('sha256').update(license).digest('hex'), entry.textHash);
  }
  assert.match(text, /Meta Platforms, Inc/);
  assert.match(text, /Lucide Contributors/);
  assert.match(text, /Cole Bemis/);
  assert.match(text, /Drifty Co/);
  assert.ok(text.includes(read('public/audio/music/CC-BY-4.0.txt').trim()));
  assert.ok(manifest.entries.some(item => item.component.startsWith('Android / com.android.billingclient:billing')));
  assert.ok(manifest.entries.some(item => item.component === 'iOS SwiftPM / firebase-ios-sdk'));
});
test('family legal pages are self-contained and cannot open external destinations', () => {
  const filenames = new Set(['en', 'tr'].flatMap(language => legalDocumentIds.map(id => legalPage(id, language).file)));
  for (const name of filenames) {
    const html = read(`public/legal/family/${name}.html`);
    assert.match(html, /<h1>/);
    assert.doesNotMatch(html, /<(?:script|form|iframe|img|object|embed|link)\b/i);
    assert.doesNotMatch(html, /\b(?:href|src|action)\s*=/i);
    assert.doesNotMatch(html, /url\s*\(/i);
  }
});
test('one policy source is packaged and published, and deletion works without installation', () => {
  assert.equal(read('public/legal/privacy.html'), read('developer-site/public/privacy.html'));
  assert.equal(read('public/legal/delete-account.html'), read('developer-site/public/delete-account.html'));
  const policy = read('public/legal/privacy.html');
  assert.match(policy, /Google Play payments/);
  assert.match(policy, /Under 18 and unknown-age/);
  const deletion = read('public/legal/delete-account.html');
  assert.match(deletion, /mailto:cgty5960@gmail.com\?subject=Neo%20Glide%20account%20deletion/);
  assert.match(deletion, /without installing/);
  assert.match(deletion, /ownership check/);
});

test('each consent and support document resolves to the requested language in the game and on the developer site', () => {
  assert.equal(legalLanguage('tr-TR'), 'tr');
  assert.equal(legalLanguage('en-TR'), 'en');
  for (const language of ['en', 'tr']) {
    for (const id of legalDocumentIds.filter(id => id !== 'notices')) {
      const { file } = legalPage(id, language);
      const html = read(`public/legal/${file}.html`);
      const family = read(`public/legal/family/${file}.html`);
      assert.equal(html, read(`developer-site/public/${file}.html`));
      assert.ok(html.includes(`<html lang="${language}">`), file);
      assert.ok(family.includes(`<html lang="${language}">`), file);
      assert.ok(html.includes(language === 'tr' ? 'aria-label="Yasal belgeler"' : 'aria-label="Legal documents"'), file);
      assert.doesNotMatch(family, /<nav\b/i);
    }
  }
  const kvkk = read('public/legal/kvkk.html');
  assert.match(kvkk, /lang="tr"/); assert.match(kvkk, /Çağatay Gürses/); assert.match(kvkk, /30 gün/);
  assert.match(kvkk, /Açık rıza metni veya hizmet sözleşmesi değildir/);
  const terms = read('public/legal/terms.html'); assert.match(terms, /Standard EULA/); assert.match(terms, /mandatory consumer/);
  const ads = read('public/legal/ads.html');
  assert.match(ads, /User Messaging Platform/);
  assert.match(ads, /Advertising provider privacy choices/);
  assert.doesNotMatch(ads, /Türkçe özet/);
  assert.match(read('public/legal/ads-tr.html'), /Kullanıcı Mesajlaşma Platformu/);
});

test('acknowledgement fingerprints match the exact notices shipped to players', () => {
  const hashes = JSON.parse(read('backend/shared/legal-document-hashes.json'));
  const sha = value => createHash('sha256').update(value).digest('hex');
  assert.equal(hashes.gameTerms, sha(`${read('docs/legal/game-terms.en.html')}\n${read('docs/legal/game-terms-tr.tr.html')}`));
  assert.equal(hashes.terms, sha(`${read('docs/legal/terms.en.html')}\n${read('docs/legal/terms-tr.tr.html')}`));
  assert.equal(hashes.advertising, sha(`${read('docs/legal/ads.en.html')}\n${read('docs/legal/ads-tr.tr.html')}`));
  for (const [name, file] of [['privacy', 'privacy.en'], ['kvkk', 'kvkk.tr']]) assert.equal(hashes[name], sha(read(`docs/legal/${file}.html`)));
});
