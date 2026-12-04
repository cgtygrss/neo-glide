import { formatGameNumber } from '../i18n/locale.js';
import { useTranslation } from '../i18n/useTranslation.js';

import { ArrowRight, Check, Coins, Film, Home, Rocket, RotateCcw, Star, Trophy, Wrench } from 'lucide-react';
import './RunResults.css';
import { distanceAdReward, flightEarningsBreakdown } from '../game/Economy';

export default function RunResults({
  onEvents,
  eventProgress,
  distance,
  bestDistance,
  isNewBest,
  coins = 0,
  distanceBonus = 0,
  xp = 0,
  onRetry,
  onHome,
  onGarage,
  onContinue,
  continueUsed,
  rewardBusy,
  rewardMessage,
  levelBonus = 0,
  earningsBonus = 0,
  earningsBonusClaimed = false,
  onBoostEarnings,
  wallet = 0,
  nextShip = null,
  fleetComplete = false,
  rewardAction = null,
}) {
  const t = useTranslation();
  const breakdown = flightEarningsBreakdown(coins, distanceBonus, levelBonus, earningsBonus);
  const adReward = distanceAdReward(distance);
  const remaining = nextShip ? Math.max(0, nextShip.cost - wallet) : 0;
  const progress = nextShip ? (nextShip.cost > 0 ? Math.max(0, Math.min(100, wallet / nextShip.cost * 100)) : 100) : 0;
  const boostingEarnings = rewardBusy && rewardAction === 'earnings';
  const continuing = rewardBusy && rewardAction === 'continue';

  return (
    <section className="earnings-overlay" aria-label={t("Flight results")}>
      <div className="earnings-board">
        <div className="earnings-summary">
          <h2 className="earnings-heading"><Coins size={19} />{t("FLIGHT EARNINGS")}</h2>
          <p className="earnings-total"><strong>+{formatGameNumber(breakdown.total)}</strong><span>{t("credits")}</span></p>
          <dl className="earnings-breakdown" aria-label={t("Flight earnings breakdown")}>
            <div><dt>{t("Collected credits")}</dt><dd>+{formatGameNumber(breakdown.collected)}</dd></div>
            <div><dt>{t("Distance bonus")}</dt><dd>+{formatGameNumber(breakdown.distance)}</dd></div>
            {levelBonus > 0 && <div><dt>{t("Level bonus")}</dt><dd>+{formatGameNumber(levelBonus)}</dd></div>}
            {earningsBonusClaimed && <div className="earnings-ad-bonus"><dt><Check size={12} />{t("Ad bonus")}</dt><dd>+{formatGameNumber(earningsBonus)}</dd></div>}
          </dl>
          <div className="earnings-wallet"><span>{t("In your wallet")}</span><strong><Coins size={15} />{formatGameNumber(wallet)}</strong></div>
          <div className="earnings-flight-stats">
            <span><small>{t("Distance")}</small><strong>{formatGameNumber(Math.floor(distance))}<i> m</i></strong></span>
            <span><small><Star size={11} />{t("Pilot XP")}</small><strong>+{formatGameNumber(xp)}</strong></span>
            <span><small><Trophy size={11} />{isNewBest ? t("New best!") : t("Best flight")}</small><strong>{formatGameNumber(Math.floor(bestDistance))}<i> m</i></strong></span>
          </div>
          {adReward > 0 && !earningsBonusClaimed && onBoostEarnings && (
            <button type="button" className="earnings-ad-action earnings-distance" onClick={onBoostEarnings} disabled={rewardBusy} aria-label={t("Watch ad for {0} distance bonus credits", [formatGameNumber(adReward)])}>
              <Film size={18} />
              <span><strong>{boostingEarnings ? t("Getting your ad ready…") : t("Get +{0} credits", [formatGameNumber(adReward)])}</strong><small>{t('Watch ad · {0} m × 2', [formatGameNumber(Math.floor(distance))])}</small></span>
              <ArrowRight size={16} />
            </button>
          )}
        </div>

        <div className="earnings-next-flight">
          {nextShip ? (
            <section className="earnings-goal" aria-label={t("Next ship: {0}", [nextShip.name])}>
              <span className="earnings-goal-label"><Rocket size={15} />{t("NEXT SHIP")}</span>
              <div className="earnings-goal-title"><h3>{nextShip.name}</h3><span><Coins size={12} />{formatGameNumber(nextShip.cost)}</span></div>
              <div className="earnings-goal-track" role="progressbar" aria-label={t("Wallet progress toward {0}", [nextShip.name])} aria-valuemin={0} aria-valuemax={nextShip.cost} aria-valuenow={Math.max(0, Math.min(wallet, nextShip.cost))}><span style={{ width: `${progress}%` }} /></div>
              <p>{remaining > 0 ? t('{0} credits to go', [formatGameNumber(remaining)]) : <><Check size={13} />{t("Ready to unlock")}</>}</p>
            </section>
          ) : fleetComplete && (
            <section className="earnings-goal earnings-fleet" aria-label={t("Fleet complete")}><span className="earnings-goal-label"><Check size={15} />{t("FLEET COMPLETE")}</span><h3>{t("Every ship is yours.")}</h3><p>{t("Fine-tune your fleet in the Garage.")}</p></section>
          )}
          {eventProgress && <button className="earnings-ad-action" onClick={onEvents} disabled={rewardBusy}><Star size={18}/><span><strong>{t("Event progress saved")}</strong><small>{t('{0}s flight · {1} capsules · {2} pickup credits', [Math.floor(eventProgress.seconds), eventProgress.capsules, formatGameNumber(eventProgress.coins)])}</small></span><ArrowRight size={16}/></button>}
          <div className="earnings-main-actions">
            <button type="button" className="earnings-button earnings-play" onClick={onRetry} disabled={rewardBusy}><RotateCcw size={21} />{t("Play again")}<ArrowRight size={18} /></button>
            <div className="earnings-secondary-actions">
              <button type="button" className="earnings-button earnings-garage" onClick={onGarage} disabled={rewardBusy}><Wrench size={18} />{t("Garage")}{nextShip && remaining === 0 && <span className="earnings-ready-dot" aria-label={t("Ship ready to unlock")} />}</button>
              <button type="button" className="earnings-button earnings-home" onClick={onHome} disabled={rewardBusy} aria-label={t("Back to home")}><Home size={19} /></button>
            </div>
          </div>
          {!continueUsed && onContinue && (
            <button type="button" className="earnings-ad-action earnings-continue" onClick={onContinue} disabled={rewardBusy}>
              <Film size={18} /><span><strong>{continuing ? t("Getting your ad ready…") : t("Continue this flight")}</strong><small>{t("Watch ad · Continue once")}</small></span><ArrowRight size={16} />
            </button>
          )}
          {rewardMessage && <p className="earnings-feedback" role="status">{t(rewardMessage)}</p>}
        </div>
      </div>
    </section>
  );
}
