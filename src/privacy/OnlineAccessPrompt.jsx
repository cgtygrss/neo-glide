import { useEffect, useRef, useState } from 'react';
import { chooseAudience } from './AudiencePolicy.js';
import { onlineProcessingReady } from './ProcessingPolicy.js';
import LegalPanel from './LegalPanel.jsx';
import { legalDocumentTitle } from './LegalLanguage.js';
import { useLanguage, useTranslation } from '../i18n/useTranslation.js';
import './Privacy.css';

export default function OnlineAccessPrompt({ onComplete, onCancel }) {
  const [error, setError] = useState('');
  const [document, setDocument] = useState(null);
  const ready = onlineProcessingReady();
  const language = useLanguage();
  const t = useTranslation();
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [document]);
  const choose = group => {
    try {
      if (group === 'adult' && !ready) {
        setError('Online features are temporarily unavailable.');
        return;
      }
      chooseAudience(group);
      onComplete(group);
    }
    catch { setError('Could not save the age range. You can keep playing locally.'); }
  };
  if (document) return <LegalPanel document={document} onClose={() => setDocument(null)}/>;
  return <section className="online-access-prompt" lang={language} aria-labelledby="online-access-title">
    <h3 ref={heading} tabIndex={-1} id="online-access-title">{t('Connect your pilot')}</h3>
    <p>{t('Choose an age range to continue. Your choice stays on this device; no birthday is collected.')}</p>
    <div className="online-age-options" role="group" aria-label={t('Age group')}>
      <button type="button" onClick={() => choose('under13')}>{t('Under 13')}</button>
      <button type="button" onClick={() => choose('13to17')}>{t('13–17')}</button>
      <button type="button" onClick={() => choose('adult')}>{t('18 or older')}</button>
    </div>
    <p>{t('Under 18 or prefer not to say? Play locally. Online features are available to adults.')}</p>
    <div className="online-access-links"><button type="button" onClick={onCancel}>{t('Keep playing locally')}</button><button type="button" onClick={() => setDocument('privacy')}>{legalDocumentTitle('privacy', language, t)}</button></div>
    {error && <p role="alert">{t(error)}</p>}
  </section>;
}
