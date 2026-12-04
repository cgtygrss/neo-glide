import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import de from '../src/i18n/locales/de.json' with { type: 'json' };
import fr from '../src/i18n/locales/fr.json' with { type: 'json' };
import ja from '../src/i18n/locales/ja.json' with { type: 'json' };
import tr from '../src/i18n/locales/tr.json' with { type: 'json' };
import listings from '../ci/store-localizations.json' with { type: 'json' };
import { languages, resolveLanguage, translate } from '../src/i18n/locale.js';
import { COSMETICS } from '../src/game/CosmeticsCatalog.js';
import { SHIPS } from '../src/game/ShipCatalog.js';
import { STAGES } from '../src/game/StageCatalog.js';
import { UPGRADES, WEAPONS } from '../src/game/ShopCatalog.js';

test('resolves the saved language or first supported device language', () => {
  assert.equal(resolveLanguage('ja', ['tr-TR']), 'ja');
  assert.equal(resolveLanguage(null, ['de-AT', 'en-GB']), 'de');
  assert.equal(resolveLanguage('invalid', ['es-ES', 'fr-CA']), 'fr');
  assert.equal(resolveLanguage(null, ['tr_TR']), 'tr');
  assert.equal(resolveLanguage(null, ['es-ES']), 'en');
});

test('localizes complete messages and retains the English source as fallback', () => {
  assert.equal(translate('ja', 'Buy {0} for {1}', ['Neo Glide', '¥100']), 'Neo Glideを¥100で購入');
  assert.equal(translate('tr', '{0} credits', ['5.000']), '5.000 kredi');
  assert.equal(translate('en', 'Buy {0} for {1}', ['Neo Glide', '£0.99']), 'Buy Neo Glide for £0.99');
  assert.equal(translate('fr', 'Forge Carrier'), 'Forge Carrier');
});

test('translations retain message placeholders and cover the browsable catalogs', () => {
  const placeholders = value => (value.match(/\{\d+\}/g) || []).sort();
  const catalogCopy = [
    ...COSMETICS.flatMap(item => [item.signature, item.description, item.tier, ...item.features]),
    ...SHIPS.flatMap(item => [item.className, item.description, item.trait]),
    ...STAGES.map(item => item.description),
    ...UPGRADES.flatMap(item => [item.name, item.desc]),
    ...WEAPONS.map(item => item.desc),
  ];
  for (const [locale, dictionary] of Object.entries({ de, fr, ja, tr })) {
    assert.deepEqual(Object.keys(dictionary), Object.keys(tr), locale);
    for (const [source, translated] of Object.entries(dictionary)) {
      assert.ok(translated.trim(), `${locale}: ${source}`);
      assert.deepEqual(placeholders(translated), placeholders(source), `${locale}: ${source}`);
    }
    for (const source of catalogCopy) assert.ok(Object.hasOwn(dictionary, source), `${locale}: ${source}`);
  }
});

test('store copy covers every game language and fits both storefronts', () => {
  assert.deepEqual(Object.keys(listings).sort(), Object.keys(languages).sort());
  for (const listing of Object.values(listings)) {
    assert.ok(listing.name.length <= 30);
    assert.ok(listing.subtitle.length <= 30);
    assert.ok(listing.shortDescription.length <= 80);
    assert.ok(listing.description.length <= 4000);
    const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    const notes = readFileSync(new URL(`../ci/changes/${version}/${listing.playLocale}.txt`, import.meta.url), 'utf8');
    assert.ok(notes.trim() && notes.length <= 500);
  }
});
