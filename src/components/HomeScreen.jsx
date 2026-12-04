import { formatGameNumber } from '../i18n/locale.js';
import { useLanguage, useTranslation } from '../i18n/useTranslation.js';
import LanguageSelect from '../i18n/LanguageSelect.jsx';
import { APP_VERSION } from '../version.js';
import { flightEquipment } from '../game/FlightEquipment';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Coins, Heart, HelpCircle, Music2, Orbit, Play, Rocket, Settings, ShieldCheck, Sparkles, Trophy, Wrench, X, Zap } from 'lucide-react';
import ShipPreview from './ShipPreview';
import { getStage } from '../game/StageCatalog';
import { getShip } from '../game/ShipCatalog';
import { maxHullHealth } from '../game/PlayerHealth';
import { MUSIC_CREDITS } from '../game/MusicTracks';
import AudioControls from './AudioControls';
import './HomeScreen.css';
import { onlineServicesAllowed } from '../privacy/AudiencePolicy.js';
import { legalDocumentTitle } from '../privacy/LegalLanguage.js';

export default function HomeScreen({ stageId = 'default', onGalaxies, profile, currency, ship, cosmeticId = '', upgrades = {}, audioPreferences = { music: true, sfx: true }, onAudioPreferenceChange, onPlay, onGarage, onCareer, onHelp, adPrivacyAvailable, adPrivacyBusy, adPrivacyMessage, onPrivacy, onLegal }) {
  const t = useTranslation();
  const language = useLanguage();
  const settingsLabel = t("Settings");
  const musicCreditsLabel = t("Music credits");
  const trackLabels = [t('Menu'), t('Flight'), t('Encounters')];
  const legalRows = [
    { id: 'choices', title: t("Privacy & choices"), detail: t("Advertising choices and data rights") },
    { id: 'privacy', detail: t("How your data is used") },
    { id: 'terms', detail: t("Online saves, credits and purchases") },
    { id: 'support', detail: t("Purchases, saves and account help"), Icon: HelpCircle },
    { id: 'delete-account', detail: t("Remove a cloud account") },
    { id: 'notices', detail: t("Original software and music licenses") },
  ];
  const model = getShip(ship);
  const galaxy = getStage(stageId);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef(null);
  const settingsButtonRef = useRef(null);
  const nativeDialog = typeof window !== 'undefined' && typeof window.HTMLDialogElement?.prototype.showModal === 'function';
  const pilotLevel = profile.level || 1;
  const maxHealth = maxHullHealth(upgrades.hull || 1, model.id, pilotLevel);
  const equipment = flightEquipment(upgrades, model.id, pilotLevel);
  const boostSeconds = equipment.maxEnergy / equipment.energyDrain;
  const ammoSeconds = Number(equipment.ammoRegenTime.toFixed(2));

  useEffect(() => {
    const dialog = settingsRef.current;
    if (nativeDialog) {
      if (settingsOpen && !dialog.open) dialog.showModal();
      else if (!settingsOpen && dialog.open) dialog.close();
    } else if (settingsOpen) {
      dialog.setAttribute('open', '');
      dialog.querySelector('button')?.focus();
    } else if (dialog.hasAttribute('open')) {
      dialog.removeAttribute('open');
      if (settingsButtonRef.current?.isConnected) settingsButtonRef.current.focus();
    }
  }, [settingsOpen, nativeDialog]);

  useEffect(() => {
    const dialog = settingsRef.current;
    return () => {
      if (dialog.open) dialog.close?.();
      dialog.removeAttribute('open');
    };
  }, []);

  const showHelp = () => {
    settingsRef.current.close?.();
    setSettingsOpen(false);
    onHelp();
  };

  const cycleSettingsFocus = event => {
    if (event.key === 'Escape' && !nativeDialog) {
      event.preventDefault();
      setSettingsOpen(false);
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = [...event.currentTarget.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]')];
    const current = controls.indexOf(document.activeElement);
    const next = current < 0 ? (event.shiftKey ? controls.length - 1 : 0)
      : (current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
    event.preventDefault();
    controls[next]?.focus();
  };

  return <main className={`hangar-home ${settingsOpen ? 'hangar-settings-open' : ''}`} style={{ '--hangar-accent': model.palette.accent }}>
    <div className="hangar-shell" aria-hidden={!nativeDialog && settingsOpen ? true : undefined}>
      <header className="hangar-header">
        <div className="hangar-brand" aria-label="Neo Glide"><svg viewBox="0 0 52 42" width="42" height="34" aria-hidden="true"><ellipse cx="25" cy="21" rx="22" ry="10" fill="none" stroke="#79ddd4" strokeWidth="2" transform="rotate(-25 25 21)"/><path d="M8 26 42 8 30 28 24 24 19 32 19 23Z" fill="#d6fff4" stroke="#78cfc8" strokeWidth="1.5"/><circle cx="43" cy="22" r="2" fill="#f3d895"/></svg><span>NEO<span>GLIDE</span></span></div>
        <span className="hangar-wallet" aria-label={t("{0} credits", [formatGameNumber(currency)])}><Coins size={18}/>{formatGameNumber(currency)}</span>
      </header>

      <section className="hangar-showcase" aria-label={t("Selected ship: {0}", [model.name])}>
        <div className="hangar-title"><span className="hangar-eyebrow"><i/>{' '}{t("YOUR SHIP")}</span><h1>{model.name}</h1></div>
        <div className="hangar-display">
          <span className="hangar-model-number" aria-hidden="true">{model.number}</span>
          <div className="hangar-light" aria-hidden="true"/>
          <div className="hangar-pad" aria-hidden="true"/>
          <div className="hangar-ship-art"><ShipPreview ship={model.id} cosmeticId={cosmeticId} boosting viewBox="20 12 400 216"/></div>
        </div>
        <p className="hangar-trait"><Sparkles size={15}/><span>{t(model.trait)}</span></p>
        <dl className="hangar-specs" aria-label={t("Ship capabilities")}>
          <div><dt><Heart size={14}/>{t("HEALTH")}</dt><dd>{maxHealth}<span> HP</span></dd></div>
          <div><dt><Zap size={14}/>{t("BOOST")}</dt><dd>{formatGameNumber(Number(boostSeconds.toFixed(1)))}<span>{' '}{t("sec")}</span></dd></div>
          <div><dt><Rocket size={14}/>{t("RECHARGE")}</dt><dd className="hangar-ammo">{t("+1 ammo")}{' '}<span>/ {formatGameNumber(ammoSeconds)} s</span></dd></div>
        </dl>
      </section>

      <div className="hangar-start">
        <button className="hangar-play" onClick={onPlay} aria-label={t("Play")}><Play size={21} fill="currentColor"/>{t("Play")}<ArrowRight size={21}/></button>
        <span className="hangar-record"><Trophy size={13}/>{t("Personal best")}{' '}<strong>{formatGameNumber(Math.floor(profile.bestDistance))} m</strong></span>
      </div>
      <nav className="hangar-nav" aria-label={t("Main menu")}>
        <button className="hangar-nav-card nav-garage" onClick={onGarage} aria-label={t("Garage")}><span className="hangar-nav-icon"><Wrench size={21}/></span><span className="hangar-nav-copy"><strong>{t("Garage")}</strong><small>{t("Your fleet")}</small></span></button>
        <button className="hangar-nav-card nav-career" onClick={onCareer} aria-label={t("Pilot career")}><span className="hangar-nav-icon"><Trophy size={21}/></span><span className="hangar-nav-copy"><strong>{t("Pilot")}</strong><small>{t("Career & account")}</small></span></button>
        <button className="hangar-nav-card nav-galaxies" onClick={onGalaxies} aria-label={t("Galaxies, current galaxy: {0}", [t(galaxy.name)])}><span className="hangar-nav-icon"><Orbit size={21}/></span><span className="hangar-nav-copy"><strong>{t("Galaxies")}</strong><small>{t(galaxy.name)}</small></span></button>
        <button className="hangar-nav-card nav-settings" lang={language} ref={settingsButtonRef} onClick={() => setSettingsOpen(true)} aria-label={settingsLabel}><span className="hangar-nav-icon"><Settings size={21}/></span><span className="hangar-nav-copy"><strong>{settingsLabel}</strong><small>{t("Make it yours")}</small></span></button>
      </nav>
    </div>

    {!nativeDialog && settingsOpen && <div className="hangar-settings-backdrop" aria-hidden="true"/>}
    <dialog ref={settingsRef} lang={language} className={`hangar-settings menu-settings ${!nativeDialog ? 'hangar-settings-fallback' : ''}`} role="dialog" aria-modal="true" aria-labelledby="hangar-settings-title" onClose={() => setSettingsOpen(false)} onKeyDown={cycleSettingsFocus}>
      <div className="hangar-settings-body">
        <header className="settings-header"><span className="settings-emblem"><Settings size={23}/></span><div><h2 id="hangar-settings-title">{settingsLabel}</h2></div><button className="hangar-close" aria-label={t("Close settings")} onClick={() => setSettingsOpen(false)} autoFocus><X size={21}/></button></header>
        <LanguageSelect/>
        <div className="settings-columns">
          <section className="settings-section"><h3>{t("Sound preferences")}</h3>
            <AudioControls preferences={audioPreferences} onChange={onAudioPreferenceChange}/>
          </section>
          <section className="settings-section hangar-settings-links"><h3>{t("Help and privacy")}</h3>
            <button aria-label={t("How to play")} onClick={showHelp}><span className="settings-row-icon"><HelpCircle size={20}/></span><span className="settings-row-copy"><strong>{t("How to play")}</strong><small>{t("Learn the flight controls")}</small></span><ArrowRight size={16}/></button>
            {adPrivacyAvailable && <button aria-label={t("Ad privacy")} onClick={onPrivacy} disabled={adPrivacyBusy}><span className="settings-row-icon"><ShieldCheck size={20}/></span><span className="settings-row-copy"><strong>{adPrivacyBusy ? (t("Opening…")) : (t("Ad privacy"))}</strong><small>{t("Your advertising choices")}</small></span><ArrowRight size={16}/></button>}
            {legalRows.map(row => {
              const title = row.title ?? legalDocumentTitle(row.id, language, t);
              return <button key={row.id} onClick={() => onLegal?.(row.id)} aria-label={title}>
                <span className="settings-row-icon">{row.Icon ? <row.Icon size={20}/> : <ShieldCheck size={20}/>}</span>
                <span className="settings-row-copy"><strong>{title}</strong><small>{row.detail}</small></span><ArrowRight size={16}/>
              </button>;
            })}
          </section>
        </div>
        {adPrivacyMessage && <p role="status" className="hangar-privacy-message">{t(adPrivacyMessage)}</p>}
        <section className="settings-music-credits" aria-label={musicCreditsLabel}>
          <div className="music-credit-header">
            <h3><Music2 size={14}/>{musicCreditsLabel}</h3>
            {onlineServicesAllowed() ? <a className="music-credit-artist" href={MUSIC_CREDITS.artistUrl} target="_blank" rel="noreferrer">{MUSIC_CREDITS.artist}<ArrowUpRight size={11}/></a> : <span>{MUSIC_CREDITS.artist} (incompetech.com)</span>}
            <button className="music-credit-license" onClick={() => onLegal?.('notices')} aria-label={t("Creative Commons Attribution 4.0 license")}>{MUSIC_CREDITS.license}</button>
          </div>
          <ul className="music-credit-tracks">
            {MUSIC_CREDITS.tracks.map((track, index) => <li key={track.title}>{onlineServicesAllowed() ? <a href={track.source} target="_blank" rel="noreferrer"><small>{trackLabels[index]}</small><span lang="en">{track.title}<ArrowUpRight size={11}/></span></a> : <span><small>{trackLabels[index]}</small> <span lang="en">{track.title}</span></span>}</li>)}
          </ul>
          <p className="music-credit-note">{t('Music was looped, level-adjusted and converted to AAC for the game. No artist endorsement.')}</p>
        </section>
        <footer className="settings-footer"><span className="hangar-version">NEO GLIDE · v{APP_VERSION}</span><span>{onlineServicesAllowed() ? (t("Adult online services")) : (t("Family play · local only"))}</span></footer>
      </div>
    </dialog>
  </main>;
}
