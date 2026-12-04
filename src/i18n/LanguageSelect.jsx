import { languages, setLanguagePreference } from './locale.js';
import { useLanguagePreference, useTranslation } from './useTranslation.js';
import './LanguageSelect.css';

export default function LanguageSelect() {
  const t = useTranslation();
  const preference = useLanguagePreference();
  return <label className="game-language-select">
    <span>{t('Language')}</span>
    <select value={preference || ''} onChange={event => setLanguagePreference(event.target.value)}>
      <option value="">{t('Device language')}</option>
      {Object.entries(languages).map(([id, name]) => <option key={id} value={id} lang={id}>{name}</option>)}
    </select>
  </label>;
}
