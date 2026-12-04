import { formatGameNumber, getLanguage, localizedError } from '../i18n/locale.js';
import { useTranslation } from '../i18n/useTranslation.js';
import { useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Check, ChevronDown, Cloud, CloudOff, Gamepad2, Link2, Monitor, Pencil, RefreshCw, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { accountSnapshot, subscribeAccount, connectAccount, resolveConflict, deleteAccount } from '../account/AccountService';
import { identity,callServer } from '../account/FirebaseClient';
import { ownerId,getLocalProfile } from '../account/ProfileStorage.js';
import { runtimeRealm,accountStorage } from '../account/RuntimeRealm.js';
import { localPlaySelection,selectLocalPlay,returnToOnline,retainedOnlineSaves } from '../account/LocalPlayMode.js';
import './AccountPanel.css';
import { automaticPilotName, pilotDisplayName, PILOT_NAME_LIMIT } from '../account/PilotIdentity';
import { onlineServicesAllowed, readAudience } from '../privacy/AudiencePolicy.js';
import OnlineAccessPrompt from '../privacy/OnlineAccessPrompt.jsx';
import { onlineProcessingReady } from '../privacy/ProcessingPolicy.js';
import ExistingAccountRights from '../privacy/ExistingAccountRights.jsx';

export default function AccountPanel({ profile, onRename }) {
  const t = useTranslation();
  const account = useSyncExternalStore(subscribeAccount, accountSnapshot);
  const [message, setMessage] = useState('');
  const [showOnlineAccess, setShowOnlineAccess] = useState(false);
  const [showRights, setShowRights] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteButton = useRef(null);
  const editButton = useRef(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [nameError, setNameError] = useState('');
  const [nameNotice, setNameNotice] = useState('');
  const displayName = pilotDisplayName(profile, account.user);
  const closeNameEditor = () => { setEditingName(false); setNameError(''); editButton.current?.focus(); };
  const saveName = value => {
    try { onRename(value); closeNameEditor(); setNameNotice(value === null ? 'Automatic pilot name restored.' : 'Pilot name saved.'); }
    catch (error) { setNameError(localizedError(error, 'Choose a name with 2–{0} characters.').replace('{0}', PILOT_NAME_LIMIT)); }
  };
  const providers = account.user?.providers || [];
  const connected = !account.user?.anonymous && providers.length > 0;
  const synced = account.status === 'synced';
  const owner=ownerId(),archive=accountStorage.getItem(`neo_glide_pre_economy_v1:${owner}`),legacyAvailable=Boolean(archive||getLocalProfile().legacyArchiveAvailable);
  const syncing = account.status === 'syncing';
  const cloudTitle = account.conflict ? 'Two saves, one next adventure.' : synced ? 'Your progress is up to date.' : syncing ? 'Saving your latest adventure…' : 'Your device save is ready.';
  const cloudDescription = account.conflict ? 'Choose the progress you want to continue with below.' : synced ? 'Your progress and events sync automatically every minute.' : syncing ? 'Your progress is syncing automatically. You can keep playing.' : 'Your progress is saved on this device. Cloud sync retries automatically when online.';
  const run = async action => {
    setMessage('');
    try { await action(); } catch (error) { setMessage(localizedError(error, 'Could not complete the account action. Please try again.')); }
  };
  const services = [
    { id: 'google', provider: 'google.com', name: 'Google', icon: Link2, description: 'Take your progress to another device.' },
    ...(identity.platform === 'ios' ? [{ id: 'gamecenter', provider: 'gc.apple.com', name: 'Game Center', icon: Gamepad2, description: 'Keep your pilot connected on Apple devices.' }] : []),
  ];

  const needsAudience = readAudience() === null;
  const deviceSaves = !onlineServicesAllowed() ? retainedOnlineSaves() : [];
  if (!onlineServicesAllowed() && showRights) return <section className="pilot-account"><ExistingAccountRights onClose={() => setShowRights(false)}/></section>;
  if (!onlineServicesAllowed() && needsAudience && showOnlineAccess) return <section className="pilot-account" aria-label={t("Online access")}><OnlineAccessPrompt onComplete={group => { setShowOnlineAccess(false); if (group === 'adult') { returnToOnline(); window.location.reload(); } }} onCancel={() => setShowOnlineAccess(false)}/></section>;
  if (!onlineServicesAllowed()) return <section className="pilot-account" aria-label={t("Family play account")}>
    <h2>{t("Saved on this device")}</h2>
    <p>{t("Local play does not connect to Google, Game Center or cloud accounts. Your progress and earned items stay on this device.")}</p>
    {readAudience() === 'adult' && !onlineProcessingReady() && <p>{t("Online features are temporarily unavailable.")}</p>}
    {needsAudience && <button type="button" className="pilot-enable-online" onClick={() => setShowOnlineAccess(true)}>{t("Enable online features")}<ArrowRight size={16}/></button>}
    <button type="button" className="pilot-enable-online" onClick={() => setShowRights(true)}>{t("Existing account & data requests")}</button>
    {deviceSaves.length > 1 && <div>
      <h3>{t("Saved progress on this device")}</h3>
      <p>{t("Live and test play have separate local copies. Existing offline changes are kept when a copy is reopened; balances are never added together.")}</p>
      <div className="online-access-links">{deviceSaves.map(save => <button key={save.environment} type="button" onClick={() => run(async () => { selectLocalPlay(save.owner, save.environment, save.profile); window.location.reload(); })}>
        {save.environment === 'Sandbox' ? (t("Open saved test play locally")) : (t("Open saved live game locally"))}
      </button>)}</div>
    </div>}
    {localPlaySelection() && onlineProcessingReady() && <button onClick={() => { returnToOnline(); window.location.reload(); }}>{t("Return to online save")}</button>}
    <p>{t("A parent can find support and deletion information in Home → Settings → Support & parents.")}</p>
  </section>;
  if (runtimeRealm() === 'Xcode') return <section className="pilot-account" aria-label={t("Simulator account")}><h2>{t("Simulator preview")}</h2><p>{t("Explore the Garage and play with a separate local save. Account sign-in, cloud saves and real purchases are unavailable in this preview. Use TestFlight on your iPhone to test these features.")}</p></section>;
  return <section className="pilot-account" aria-label={t("Pilot account")}>
    <div className="pilot-identity">
      <div className="pilot-avatar" aria-hidden="true"><UserRound size={31}/><span>{t("LV")}{' '}{profile.level}</span></div>
      <div className="pilot-identity-copy"><span className="menu-eyebrow">{t("YOUR PILOT")}</span><div className="pilot-name-heading"><h3>{displayName === 'Guest pilot' && !profile.displayName ? t('Guest pilot') : displayName}</h3><button ref={editButton} className="pilot-edit-name" disabled={account.busy} aria-label={t("Edit pilot name")} onClick={() => { setNameDraft(displayName === 'Guest pilot' ? '' : displayName); setNameError(''); setNameNotice(''); setEditingName(true); }}><Pencil size={15}/></button></div><p>{connected ? t("Connected and ready for the next adventure.") : t("Every great adventure starts somewhere.")}</p>
        <div className="pilot-provider-tags">{account.user?.platformProvider && <span><Gamepad2 size={12}/>{account.user.platformProvider}</span>}{connected ? providers.filter(provider => !(provider === 'gc.apple.com' && account.user?.platformProvider === 'Game Center')).map(provider => <span key={provider}><Check size={12}/>{{'google.com': 'Google', 'gc.apple.com': 'Game Center'}[provider] || t("Connected account")}</span>) : <span><Monitor size={12}/>{t("Guest save")}</span>}</div>
      </div>
      <span className="pilot-pass" aria-hidden="true"><ShieldCheck size={28}/><small>NEO GLIDE<br/>{t("PILOT PASS")}</small></span>
    </div>
    {editingName && <form className="pilot-name-editor" aria-label={t("Edit pilot name")} onSubmit={event => { event.preventDefault(); saveName(nameDraft); }}>
      <label htmlFor="pilot-display-name">{t("What should we call you, pilot?")}</label>
      <p id="pilot-name-help">{t('{0}–{1} characters. This changes your in-game name only.', [2, PILOT_NAME_LIMIT])}</p>
      <input id="pilot-display-name" value={nameDraft} onChange={event => { setNameDraft(event.target.value); setNameError(''); }} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); closeNameEditor(); } }} disabled={account.busy} autoFocus onFocus={event => event.target.select()} autoComplete="nickname" aria-describedby={`pilot-name-help${nameError ? ' pilot-name-error' : ''}`} aria-invalid={Boolean(nameError)} placeholder={t("Your pilot name")}/>
      {nameError && <p id="pilot-name-error" role="alert">{nameError}</p>}
      <div className="pilot-name-editor-actions"><button type="submit" disabled={account.busy}>{t("Save name")}<Check size={15}/></button><button type="button" disabled={account.busy} onClick={closeNameEditor}>{t("Cancel")}</button>{profile.displayName && <button type="button" className="pilot-reset-name" disabled={account.busy} onClick={() => saveName(null)}>{t("Use automatic name")}</button>}</div>
      {profile.displayName && <p>{t('Automatic name: {0}', [automaticPilotName(account.user)])}</p>}
    </form>}
    {nameNotice && <p className="pilot-account-message" role="status">{t(nameNotice)}</p>}
    {legacyAvailable&&<section className="pilot-cloud" aria-label={t("Previous local save")}><div><h3>{t("Your previous save is retained")}</h3><p>{t("Online credits and unlocks now use verified server records. You can keep playing your previous save offline; its progress stays separate.")}</p><button disabled={account.busy} onClick={()=>run(async()=>{const profile=archive?JSON.parse(archive):await callServer('legacySave');selectLocalPlay(owner,runtimeRealm(),profile);window.location.reload();})}>{t("Play previous save offline")}</button></div></section>}

    <section className={`pilot-cloud ${synced ? 'is-synced' : ''} ${account.conflict ? 'has-conflict' : ''}`} aria-label={t("Save status")}>
      <span className="account-feature-icon">{synced ? <ShieldCheck size={23}/> : account.status === 'offline' ? <CloudOff size={23}/> : <Cloud size={23}/>}</span>
      <div><span className="menu-eyebrow">{account.conflict ? t("SAVE NEEDS ATTENTION") : t("CLOUD SAVE")}</span><h3 role="status">{t(cloudTitle)}</h3><p>{t(cloudDescription)}</p></div>
      {!account.conflict && <span className="account-sync"><RefreshCw size={17} className={syncing ? 'account-spinning' : ''}/><span>{syncing ? t("Syncing…") : t("Auto sync")}</span></span>}
    </section>

    {account.conflict ? <section className="pilot-save-choice" aria-label={t("Choose a save")}>
      <div className="account-section-title"><span className="menu-eyebrow">{t("CONTINUE YOUR JOURNEY")}</span><h3>{t("Which save would you like to keep?")}</h3><p>{t("Credits will not be added together. A backup is kept before this choice.")}</p></div>
      <div className="pilot-save-options">{['local', 'cloud'].map(choice => {
        const save = account.conflict[choice];
        const Icon = choice === 'local' ? Monitor : Cloud;
        return <button key={choice} disabled={account.busy} onClick={() => run(() => resolveConflict(choice))}>
          <Icon size={23}/><strong>{choice === 'local' ? t("This device") : t("Connected account")}</strong>
          <span>{t('Level {0} · {1} credits · {2} ships', [save.level, formatGameNumber(save.credits), save.ships])}</span>
          <small>{save.updatedAt ? new Date(save.updatedAt).toLocaleString(getLanguage()) : t("New pilot")}</small><b>{t("Continue with this save")}{' '}<ArrowRight size={15}/></b>
        </button>;
      })}</div>
    </section> : <>
      <section className="pilot-connections" aria-label={t("Account connections")}>
        <div className="account-section-title"><span className="menu-eyebrow">{t("BRING YOUR PROGRESS ALONG")}</span><h3>{t("Your connections")}</h3><p>{t("Connect a service to find this pilot on another device.")}</p></div>
        <div className="pilot-service-list">{services.map(service => {
          const linked = providers.includes(service.provider);
          return <div className="pilot-service" key={service.id}>
            <span className="account-feature-icon"><service.icon size={22}/></span>
            <div className="pilot-service-copy"><h4>{service.name}{linked && <span><Check size={11}/>{t("Connected")}</span>}</h4><p>{t(service.description)}</p></div>
            <button disabled={account.busy} onClick={() => run(() => connectAccount(service.id, 'link'))} aria-label={t("Connect {0} account", [service.name])}>{linked ? t("Reconnect") : t("Connect")}<ArrowRight size={15}/></button>
          </div>;
        })}</div>
      </section>

      <details className="pilot-account-management">
        <summary><span><ShieldCheck size={17}/>{t("Manage account")}</span><ChevronDown size={17}/></summary>
        <div className="pilot-management-body">
          <p>{t("Switch to another pilot or manage your game account.")}</p>
          {account.user?.uid && <p>{t('Account reference: {0}', [account.user.uid])}</p>}
          <div className="pilot-switch-list">{services.map(service => <button key={service.id} disabled={account.busy} onClick={() => run(() => connectAccount(service.id, 'switch'))}><service.icon size={17}/><span>{t('Switch {0} account', [service.name])}</span><ArrowRight size={15}/></button>)}</div>
          {identity.platform === 'ios' && <p className="pilot-account-note">{t("To change Game Center accounts, open iPhone Settings → Game Center. Return here and connect the new account.")}</p>}
          <div className="pilot-danger-row"><div><h4>{t("Delete game account")}</h4><p>{t("Permanently remove this pilot and cloud progress.")}</p></div><button ref={deleteButton} className="account-danger" disabled={account.busy} onClick={() => setConfirmDelete(true)} aria-label={t("Delete game account")}><Trash2 size={16}/>{t("Delete account")}</button></div>
          {confirmDelete && <div className="pilot-delete-confirm" role="group" aria-label={t("Confirm account deletion")}><h4>{t("Delete this pilot permanently?")}</h4><p>{t("Delete this game account and its cloud progress? This cannot be undone. Store purchases are not refunded.")}</p><div><button autoFocus disabled={account.busy} onClick={() => { setConfirmDelete(false); deleteButton.current?.focus(); }}>{t("Keep account")}</button><button className="account-danger" disabled={account.busy} onClick={() => run(deleteAccount)}>{t("Delete permanently")}</button></div></div>}
        </div>
      </details>
    </>}
    {(message || account.message) && <p className="pilot-account-message" role="status">{message || localizedError(account.message, 'Could not complete the account action. Please try again.')}</p>}
    {account.busy && <p className="pilot-account-message" role="status"><RefreshCw size={15} className="account-spinning"/>{t("Updating your pilot. Please wait…")}</p>}
  </section>;
}
