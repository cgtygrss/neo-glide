import { useLanguage, useTranslation } from '../i18n/useTranslation.js';
import { useRef, useEffect, useState } from 'react';
import { readLegalAcknowledgement } from './LegalPreferences.js';
import { showAdPrivacyOptions, isNativeAdMobAvailable } from '../services/AdMobService.js';
import LegalPanel from './LegalPanel.jsx';
import { legalDocumentTitle } from './LegalLanguage.js';
import './Privacy.css';

export default function PrivacyChoicesPanel({ onClose }) {
  const t = useTranslation();
  const language = useLanguage();
  const tr = language === 'tr';
  const [document, setDocument] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const back = useRef(null);
  useEffect(() => { back.current?.focus(); }, [document]);
  const acknowledgement = readLegalAcknowledgement();
  if (document) return <LegalPanel document={document} onClose={() => setDocument(null)}/>;
  const openDocument = id => <button key={id} type="button" onClick={() => setDocument(id)}>{legalDocumentTitle(id, language, t)}</button>;
  return <section className="legal-screen privacy-choices-screen" lang={language} aria-labelledby="privacy-choices-title">
    <header><h1 id="privacy-choices-title">{t("Privacy & choices")}</h1><button ref={back} type="button" onClick={onClose}>{t("Back")}</button></header>
    <div className="privacy-choices-content">
      <h2>{t("Terms and notices")}</h2>
      <div className="online-access-links">{['game-terms', 'privacy', 'terms'].map(openDocument)}</div>
      <h2>{t("Rewarded ads")}</h2><p>{t("Watch an ad where offered to earn a bonus. Google presents any required ad privacy choices.")}</p>
      {openDocument('ads')}
      {isNativeAdMobAvailable() && <button disabled={busy} onClick={async () => {
        setBusy(true); setMessage('');
        try {
          const result = await showAdPrivacyOptions();
          if (result.required) setMessage(t("Advertising privacy choices updated."));
          else setMessage(t("No regional privacy form is currently available."));
        } catch { setMessage(t("Could not open advertising privacy choices. Please try again.")); }
        finally { setBusy(false); }
      }}>{t("Advertising provider privacy choices")}</button>}
      <p>{t("Manage iOS tracking permission or Android advertising identifiers in your device privacy settings.")}</p>
      <h2>{t("Your information and rights")}</h2><p>{t("For access, correction or deletion, contact Çağatay Gürses at cgty5960@gmail.com. Do not send passwords or verification codes.")}</p>
      <div className="online-access-links">{['delete-account', 'support'].map(openDocument)}</div>
      {acknowledgement && <p>
        {t("Service terms version")} {acknowledgement.terms.slice(0, 10)}.{' '}
        {t("Privacy policy version")} {acknowledgement[tr ? 'kvkk' : 'privacy'].slice(0, 10)}.{' '}
        {t("Accepted on")} {new Date(acknowledgement.acknowledgedAt).toLocaleDateString(language)}.
      </p>}
      {message && <p role="status">{message}</p>}
    </div>
  </section>;
}
