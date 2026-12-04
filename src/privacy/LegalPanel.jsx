import { useEffect, useRef, useState } from 'react';
import { onlineServicesAllowed } from './AudiencePolicy.js';
import { useLanguage, useTranslation } from '../i18n/useTranslation.js';
import { legalDocumentTitle, legalPage } from './LegalLanguage.js';
import './Privacy.css';

export default function LegalPanel({ document = 'privacy', onClose }) {
  const language = useLanguage();
  const t = useTranslation();
  const close = useRef(null);
  const englishOnly = legalPage(document, 'en').file === legalPage(document, 'tr').file;
  const [selectedLanguage, setSelectedLanguage] = useState(language === 'tr' ? 'tr' : 'en');
  useEffect(() => { close.current?.focus(); }, []);
  const docLanguage = englishOnly ? 'en' : selectedLanguage;
  const { file } = legalPage(document, docLanguage);
  const title = legalDocumentTitle(document, language, t);
  const base = import.meta.env?.BASE_URL || '/';
  // Family copies contain no clickable external URLs, forms, scripts or assets.
  const directory = onlineServicesAllowed() ? 'legal' : 'legal/family';
  return <section className="legal-screen" lang={language} aria-label={title}>
    <header><h1>{title}</h1><div className="online-access-links">
      {!englishOnly && <label className="game-language-select"><span>{t('Document language')}</span><select value={docLanguage} onChange={event => setSelectedLanguage(event.target.value)}><option value="en" lang="en">English</option><option value="tr" lang="tr">Türkçe</option></select></label>}
      <button ref={close} type="button" onClick={onClose} aria-label={t('Close legal document')}>{t('Back')}</button>
    </div></header>
    {englishOnly && language !== 'en' && <p>{t('Available in English.')}</p>}
    <iframe title={title} lang={docLanguage} src={`${base}${directory}/${file}.html`} sandbox=""/>
  </section>;
}
