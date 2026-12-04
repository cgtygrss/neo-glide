import { useLanguage, useTranslation } from '../i18n/useTranslation.js';
import { useState } from 'react';
import { identity, callServer } from '../account/FirebaseClient.js';
import { initializeRuntimeEnvironment } from '../account/RuntimeEnvironment.js';
import { eraseLocalAccount } from '../account/ProfileStorage.js';
import { privacyRightsAccessAllowed } from './AudiencePolicy.js';
import LegalPanel from './LegalPanel.jsx';
import { legalDocumentTitle } from './LegalLanguage.js';

// Deliberately does not call startAccount, guest sign-in, sync, store or ads.
// An existing session can request deletion without accepting new game terms.
export default function ExistingAccountRights({ onClose }) {
  const t = useTranslation();
  const language = useLanguage();
  const [user, setUser] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [document, setDocument] = useState(null);
  if (document) return <LegalPanel document={document} onClose={() => setDocument(null)}/>;
  return <section className="online-access-prompt" lang={language} aria-labelledby="existing-account-rights-title">
    <h3 id="existing-account-rights-title">{t("Existing account & data requests")}</h3>
    <p>{t("You do not need to accept new service terms or enable ads to request deletion. Finding an existing session contacts Google/Firebase and device verification solely for this request. It does not create a new guest account or start cloud play.")}</p>
    <div className="online-access-links">{['privacy', 'delete-account'].map(id => <button key={id} type="button" onClick={() => setDocument(id)}>{legalDocumentTitle(id, language, t)}</button>)}</div>
    {!privacyRightsAccessAllowed() && <p>{t("In-app account access is currently unavailable. You can still request access, correction or deletion from Çağatay Gürses at cgty5960@gmail.com. See the request instructions above.")}</p>}
    {privacyRightsAccessAllowed() && !user && <button disabled={busy} onClick={async () => {
      setBusy(true); setMessage('');
      try {
        const realm = await initializeRuntimeEnvironment({ privacyRights: true });
        if (realm === 'Xcode') throw new Error('Use the request instructions for an existing account.');
        const existing = await identity.restoreForPrivacyRights();
        if (existing) setUser(existing);
        else setMessage(t("No existing signed-in account was found on this device. Use the request instructions; no new account was created."));
      } catch { setMessage(t("Could not access the existing session. Use the request instructions without accepting new terms.")); }
      finally { setBusy(false); }
    }}>{t("Find existing signed-in account")}</button>}
    {user && <div><p>{t("Check the reference of the account you intend to delete.")} <code>{user.uid}</code></p><button disabled={busy} onClick={() => setConfirm(true)}>{t("Delete this game account")}</button></div>}
    {confirm && <div role="group" aria-label={t("Confirm account deletion")}><p>{t("Delete this game account, both online banks and associated local account archives permanently? This cannot be undone. Store accounts and billing records are separate; deletion does not request a refund.")}</p><button disabled={busy} onClick={() => setConfirm(false)}>{t("Keep account")}</button><button disabled={busy} onClick={async () => {
      setBusy(true); setMessage('');
      try {
        const token = await identity.tokenForPrivacyRights();
        if (!token) throw new Error('Session unavailable');
        await callServer('deleteAccount', {}, token);
        eraseLocalAccount(user.uid);
        try { await identity.clearForPrivacyRights(); } catch { /* Server deletion already succeeded. */ }
        window.location.reload();
      } catch { setMessage(t("Deletion could not be confirmed. Use the request instructions or retry after signing in again.")); }
      finally { setBusy(false); }
    }}>{t("Delete permanently")}</button></div>}
    <div className="online-access-links"><button disabled={busy} onClick={onClose}>{t("Back")}</button></div>
    {message && <p role="status">{message}</p>}
  </section>;
}
