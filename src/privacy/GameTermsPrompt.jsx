import { useLanguage, useTranslation } from '../i18n/useTranslation.js';
import LanguageSelect from '../i18n/LanguageSelect.jsx';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, FileText, Film, Globe, Shield } from 'lucide-react';
import ShipPreview from '../components/ShipPreview.jsx';
import { acceptGameTerms } from './LegalPreferences.js';
import { legalDocumentTitle, legalPage } from './LegalLanguage.js';
import './GameTermsPrompt.css';

export default function GameTermsPrompt({ onAccept }) {
  const t = useTranslation();
  const dialog = useRef(null);
  const heading = useRef(null);
  const language = useLanguage();
  const [documentLanguage, setDocumentLanguage] = useState('en');
  const [document, setDocument] = useState(null);
  const [error, setError] = useState(false);
  const base = import.meta.env.BASE_URL;
  const documents = [
    { id: 'game-terms', Icon: FileText },
    { id: 'terms', Icon: Globe },
    { id: 'privacy', Icon: Shield },
    { id: 'ads', Icon: Film },
  ];
  const title = document && legalDocumentTitle(document, language, t);

  useEffect(() => {
    const element = dialog.current;
    if (typeof element.showModal === 'function') element.showModal();
    else element.setAttribute('open', '');
    return () => {
      element.close?.();
      element.removeAttribute('open');
    };
  }, []);
  useEffect(() => { heading.current?.focus(); }, [document]);

  function accept() {
    try { acceptGameTerms(); }
    catch { setError(true); return; }
    onAccept();
  }

  return (
    <dialog ref={dialog} className={`entry-terms${document ? ' entry-terms-reading' : ''}`} aria-modal="true"
      aria-labelledby="entry-terms-title" lang={language} onCancel={event => {
        event.preventDefault();
        if (document) setDocument(null);
      }}>
      {document ? <>
        <header className="entry-terms-reader-header">
          <button type="button" onClick={() => setDocument(null)}><ArrowLeft size={17} aria-hidden="true"/>{t("Back")}</button>
          <h2 id="entry-terms-title" ref={heading} tabIndex={-1}>{title}</h2>
          <label className="game-language-select">
            <span>{t('Document language')}</span>
            <select value={documentLanguage} onChange={event => setDocumentLanguage(event.target.value)}>
              <option value="en" lang="en">English</option>
              <option value="tr" lang="tr">Türkçe</option>
            </select>
          </label>
        </header>
        <iframe title={title} lang={documentLanguage} src={`${base}legal/family/${legalPage(document, documentLanguage).file}.html`} sandbox=""/>
      </> : <>
        <div className="entry-terms-art" aria-hidden="true">
          <div className="entry-terms-brand"><img src={`${base}brand/neo-glide-mark.svg`} alt="" width="34" height="28"/>NEO <span>GLIDE</span></div>
          <ShipPreview className="entry-terms-ship" boosting viewBox="12 12 392 210"/>
        </div>
        <div className="entry-terms-content">
          <h2 id="entry-terms-title" ref={heading} tabIndex={-1}>{t("Before you play")}</h2>
          <LanguageSelect/>
          <p>{t("The game terms cover rewarded ads. The online service terms apply when you use those features.")}</p>
          {language !== 'en' && language !== 'tr' && <p>{t('Available in English and Turkish.')}</p>}
          <ul className="entry-terms-documents">
            {documents.map(item => <li key={item.id}><button type="button" onClick={() => {
              setDocumentLanguage(language === 'tr' ? 'tr' : 'en');
              setDocument(item.id);
            }}>
              <item.Icon size={17} aria-hidden="true"/>
              <span>{legalDocumentTitle(item.id, language, t)}</span>
              <ChevronRight size={14} aria-hidden="true"/>
            </button></li>)}
          </ul>
          <button type="button" className="entry-terms-accept" onClick={accept}>
            {t("I accept the terms")}<ArrowRight size={19} aria-hidden="true"/>
          </button>
          {error && <p className="entry-terms-error" role="alert">{t("Could not save your acceptance on this device. Please try again.")}</p>}
        </div>
      </>}
    </dialog>
  );
}
