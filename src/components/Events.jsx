import { formatGameNumber, localizedError } from '../i18n/locale.js';
import { useTranslation } from '../i18n/useTranslation.js';
import { isNativeAdMobAvailable } from '../services/AdMobService.js';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, Gift, Radio, Sparkles, UserRound, Sun, Orbit, Compass, Clock3 } from 'lucide-react';
import { eventsSnapshot, refreshEvents, joinExpedition, claimEventReward, eventAd } from '../services/EventsService';
import { accountSnapshot, subscribeAccount } from '../account/AccountService';
import { ready, dayOf } from '../../backend/shared/events';
import { EVENT_COSMETICS } from '../game/CosmeticsCatalog';
import ShipPreview from './ShipPreview';
import './Events.css';
import { onlineServicesAllowed } from '../privacy/AudiencePolicy.js';

const labels = { seconds: 'seconds in flight', distance: 'metres travelled', coins: 'flight credits collected', capsules: 'transformation capsules', bosses: 'bosses defeated', fragments: 'capsule fragments' };
const eventIcons = { daily: Sun, weekly: Orbit, expedition: Compass };
const eventError = error => localizedError(error, 'Could not update the event. Please try again.');

export default function Events({ onClose, onAccount, ownedCosmetics = {}, onEquip, previewState }) {
  const t = useTranslation();
  const rewardedAdsAvailable = isNativeAdMobAvailable();
  const account = useSyncExternalStore(subscribeAccount, accountSnapshot);
  const [snapshot, setSnapshot] = useState(() => previewState || eventsSnapshot());
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [clock, setClock] = useState(Date.now());
  useEffect(() => {
    if (previewState) return;
    const update = () => setSnapshot(eventsSnapshot());
    window.addEventListener('neo-events-updated', update);
    void refreshEvents().then(update).catch(error => setMessage(eventError(error)));
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => { window.removeEventListener('neo-events-updated', update); clearInterval(timer); };
  }, [previewState]);
  const run = async action => {
    if (previewState) { setMessage('Preview only — play the game to earn these rewards.'); return; }
    setBusy(true); setMessage('');
    try { const result = await action(); if (typeof result === 'string') setMessage(result); setSnapshot(eventsSnapshot()); }
    catch (error) { setMessage(eventError(error)); }
    finally { setBusy(false); }
  };
  const now = (snapshot?.serverNow || clock) + Math.max(0, clock - (snapshot?.receivedAt || clock));
  const collection = EVENT_COSMETICS.filter(cosmetic => ownedCosmetics[cosmetic.id]);
  const instances = snapshot?.instances || [];
  if (!previewState && !onlineServicesAllowed()) return <section className="mission-screen menu-screen" aria-label={t("Family play events")}><button className="icon-button" onClick={onClose}>{t("Back")}</button><h1>{t("Local adventures")}</h1><p>{t("Online events are unavailable in family play. Your ordinary flights, ships and earned-credit unlocks are ready to play.")}</p></section>;
  return <section className="mission-screen events-screen menu-screen" aria-label={t("Events")}>
    <div className="menu-panel">
      <header className="menu-header">
        <button className="icon-button" aria-label={t("Back to home")} onClick={onClose}><ArrowLeft size={21}/></button>
        <div className="menu-heading"><h1>{t("Events")}</h1><p>{t("Something special beyond the next flight.")}</p></div>
        <button className="menu-header-action" aria-label={t("Account")} onClick={onAccount}><UserRound size={18}/><span>{t("Account")}</span></button>
      </header>
      <div className="mission-body menu-body custom-scrollbar" tabIndex={0} aria-label={t("Event details")}>
        <div className={`mission-heading ${!instances.length && !snapshot?.availableExpedition ? 'is-empty' : ''}`}><div><span className="menu-eyebrow">{previewState ? t("DEVELOPMENT PREVIEW") : t("FLY. COLLECT. EXPLORE.")}</span><h2>{t("Across the galaxy")}</h2><p>{t("Every flight takes you closer to something special.")}</p></div><span className="event-sync"><Radio size={16}/>{account.status === 'syncing' && !previewState ? t("Syncing…") : t("Auto sync")}</span></div>
        <p className="mission-status" role="status"><span className="event-signal-dot" aria-hidden="true"/>{message ? t(message) : t(account.conflict && !previewState ? 'Choose your save in Account to resume automatic sync.' : account.status === 'offline' && !previewState ? 'Your progress is saved on this device. Sync will retry automatically when online.' : !snapshot ? 'Discovering events automatically when online…' : now > snapshot.lease?.end ? 'Offline event access will renew automatically when online.' : 'Progress syncs automatically every minute. Ads are always optional.')}</p>
        {collection.length > 0 && <section className="event-collection-section"><div className="menu-section-heading"><h3>{t("Your discoveries")}</h3><span>{t('{0} collected', [collection.length])}</span></div><div className="event-collection">{collection.map(cosmetic => <button key={cosmetic.id} onClick={() => onEquip(cosmetic.id)}><ShipPreview ship="default" cosmeticId={cosmetic.id}/><span>{t('Equip {0}', [cosmetic.name])}</span></button>)}</div></section>}
        <div className="mission-grid">{instances.map(instance => {
          const remaining = Math.max(0, instance.end - now), hours = Math.ceil(remaining / 3600000), card = instance.card || 0;
          const Icon = eventIcons[instance.type] || Sparkles;
          return <article className={`mission-card ${instance.type}`} key={instance.instanceId}>
            <div className="mission-card-heading"><span className="menu-feature-icon"><Icon size={22}/></span><div><span className="eyebrow">{instance.type === 'daily' ? t("DAILY MISSIONS") : instance.type === 'weekly' ? t("WEEKLY HUNT") : t("14-DAY EXPEDITION")}</span><p className="mission-countdown"><Clock3 size={12}/>{remaining ? t("{0} hours remaining", [hours]) : t("Ended · final reward collection")}</p></div></div>
            <h2>{t(instance.title)}</h2>
            {instance.cosmetic && <div className="mission-prize"><ShipPreview ship="default" cosmeticId={instance.cosmetic} boosting/><span><Sparkles size={14}/>{instance.cosmetic === 'nebula_circuit' ? 'Nebula Circuit' : 'Aurora Pathfinder'}<small>{t("Permanent ship appearance · duplicate: 25,000 credits")}</small></span></div>}
            {(instance.type === 'expedition' ? [instance.goals[Math.min(card, 6)]] : instance.goals).map((goal, row) => {
              const index = instance.type === 'expedition' ? Math.min(card, 6) : row;
              const value = instance.type === 'weekly' ? instance.fragments : instance.stats[goal.stat] || 0;
              const claimed = Boolean(instance.claims[index]);
              const goalLabel = `${formatGameNumber(goal.target)} ${t(labels[goal.stat])}`;
              return <div className="mission-goal" key={index}>
                <div><strong>{instance.type === 'expedition' ? t("Day {0} / 7 · ", [Math.min(card + 1, 7)]) : ''}{goalLabel}</strong><span>{formatGameNumber(Math.floor(value))} / {formatGameNumber(goal.target)}</span></div>
                <progress aria-label={goalLabel} value={Math.min(value, goal.target)} max={goal.target}/>
                {goal.secondary && <small>{t('Also {0} / {1} {2}', [instance.stats[goal.secondary.stat] || 0, goal.secondary.target, t(labels[goal.secondary.stat])])}</small>}
                <div className="mission-reward"><span><Gift size={14}/>{t('{0} credits', [formatGameNumber(instance.rewards[index])])}</span><button disabled={busy || !ready(instance, index, now)} onClick={() => run(() => claimEventReward(instance.instanceId, index))}>{claimed ? t("Claimed") : t("Claim")}</button></div>
                {rewardedAdsAvailable && claimed && !instance.bonuses[index] && <button className="mission-ad" disabled={busy} onClick={() => run(() => eventAd(instance.instanceId, 'credits', index))}>{t('Watch ad · +{0} credits', [formatGameNumber(instance.rewards[index])])}</button>}
              </div>;
            })}
            {instance.type === 'daily' && <button disabled={busy || !ready(instance, 3, now)} onClick={() => run(() => claimEventReward(instance.instanceId, 3))}>{instance.claims[3] ? t("Daily bonus claimed") : t("Claim all-missions bonus · 5,000")}</button>}
            {rewardedAdsAvailable && instance.type === 'daily' && instance.claims[3] && !instance.bonuses[3] && <button className="mission-ad" disabled={busy} onClick={() => run(() => eventAd(instance.instanceId, 'credits', 3))}>{t('Watch ad · +{0} credits', [formatGameNumber(instance.rewards[3])])}</button>}
            {rewardedAdsAvailable && instance.type === 'weekly' && <button className="mission-ad" disabled={busy || !remaining} onClick={() => run(() => eventAd(instance.instanceId, 'fragments'))}>{t("Watch ad · +3 fragments (max 2/day)")}</button>}
            {instance.type === 'expedition' && card < 7 && dayOf(now) < instance.nextDay && <p>{t("Next card opens tomorrow. Your progress is safe.")}</p>}
          </article>;
        })}
          {snapshot?.availableExpedition && !instances.some(instance => instance.type === 'expedition') && <article className="mission-card expedition"><span className="menu-feature-icon"><Compass size={28}/></span><h2>{t("Galaxy Expedition")}</h2><p>{t("Seven completed days, fourteen days to explore. Earn Aurora Pathfinder.")}</p><button disabled={busy} onClick={() => run(joinExpedition)}>{t("Begin expedition")}</button></article>}
          {!instances.length && !snapshot?.availableExpedition && <article className="mission-card events-empty"><div className="events-empty-art" aria-hidden="true"><span/><Radio size={42}/></div><span className="menu-eyebrow">{t("THE NEXT DISCOVERY")}</span><h2>{t("A new signal is coming")}</h2><p>{t("Upcoming events will appear here when published. Your regular flights are ready to play.")}</p><button onClick={onClose}>{t("Return to hangar")}<ArrowLeft size={16}/></button></article>}
        </div>
        {rewardedAdsAvailable && instances.length > 0 && <p className="mission-footer">{t('{0} / 3 event ad bonuses remaining today (UTC). Normal rewards never require an ad.', [Math.max(0, 3 - (snapshot?.ads?.[String(dayOf(now))]?.used || 0))])}</p>}
      </div>
    </div>
  </section>;
}
