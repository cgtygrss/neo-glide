import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import listings from '../../ci/store-localizations.json' with { type: 'json' };

const { version, build } = JSON.parse(readFileSync('ci-output/identity.json', 'utf8'));
assert.match(version, /^\d+\.\d+\.\d+$/);
assert.match(String(build), /^\d+$/);
for (const [language, listing] of Object.entries(listings)) {
  const apple = join('ci-output/apple-metadata', listing.appleLocale);
  const play = join('ci-output/play-metadata', listing.playLocale);
  const changelogs = join(play, 'changelogs');
  const notesLocale = language === 'en' ? 'en-GB' : listing.playLocale;
  const notes = readFileSync(`ci/changes/${version}/${notesLocale}.txt`, 'utf8');
  assert.ok(notes.trim() && notes.length <= 500, `Play release notes exceed 500 characters for ${notesLocale}.`);
  mkdirSync(apple, { recursive: true });
  mkdirSync(changelogs, { recursive: true });
  for (const [file, text] of Object.entries({
    'name.txt': listing.name,
    'subtitle.txt': listing.subtitle,
    'description.txt': listing.description,
    'release_notes.txt': notes,
    'support_url.txt': `https://neo-glide-live-developer.web.app/support${language === 'tr' ? '-tr' : ''}.html`,
    'privacy_url.txt': `https://neo-glide-live-developer.web.app/${language === 'tr' ? 'kvkk' : 'privacy'}.html`,
  })) writeFileSync(join(apple, file), text.trim() + '\n');
  for (const [file, text] of Object.entries({
    'title.txt': listing.name,
    'short_description.txt': listing.shortDescription,
    'full_description.txt': listing.description,
  })) writeFileSync(join(play, file), text.trim() + '\n');
  writeFileSync(join(changelogs, `${build}.txt`), notes.trim() + '\n');
}
console.log('Prepared store metadata in all five game languages.');
