import { formatGameNumber } from '../i18n/locale.js';
import { useTranslation } from '../i18n/useTranslation.js';

import { ArrowUp, ChevronsRight, Coins, Crosshair, Heart, Pause, Zap, RotateCw, Rocket, CircleDot, Shield } from "lucide-react";
import { TRANSFORMATION_SECONDS } from '../game/TransformationCatalog';
import './TransformationHUD.css';

export default function HUD({
  distance,
  currency,
  energy,
  ammo,
  maxAmmo,
  health,
  maxHealth,
  combo = 0,
  activePowerUps = [],
  transformation = null,
  onShoot,
  onBoostStart,
  onBoostEnd,
  onPause,
  countdown,
  paused,
  flightPhase,
}) {
  const t = useTranslation();
  const unlimited = activePowerUps.some((p) => p.type === "RAPID_FIRE");
  const formReady = transformation?.phase === 'ACTIVE';
  const fireAvailable = flightPhase === "FLYING" && !paused && !countdown && (transformation ? formReady && transformation.cooldownRemaining <= 0 : ammo > 0 || unlimited);
  const PrimaryIcon = transformation?.id === 'sphere' ? RotateCw : ['drill', 'aegis', 'striker'].includes(transformation?.id) ? Zap : ArrowUp;
  const SecondaryIcon = transformation?.id === 'aegis' ? Shield : transformation?.id === 'volt' ? Zap : transformation?.id === 'drill' ? ChevronsRight : transformation?.id === 'striker' ? Rocket : transformation ? CircleDot : Crosshair;
  const primaryLabel = transformation ? `${t(transformation.primary)} — ${t(transformation.primaryHint)}` : t('Boost — hold to rise');
  const secondaryLabel = transformation
    ? `${t(transformation.secondary)} — ${transformation.cooldownRemaining > 0
      ? t('{0} seconds cooldown', [formatGameNumber(Number(transformation.cooldownRemaining.toFixed(1)))])
      : t(transformation.secondaryHint)}`
    : t('Fire — {0} ammo', [unlimited ? t('unlimited') : ammo]);
  const energyValue = transformation ? transformation.remaining / (transformation.duration || TRANSFORMATION_SECONDS) * 100 : energy;
  return (
    <div className={`flight-hud ${transformation ? 'transformed-hud' : ''}`} style={transformation ? { '--form-accent': transformation.color } : undefined}>
      <div className="flight-topbar">
        <div className="flight-vitals">
          <div className="vital-row">
            <Heart size={17} />
            <div
              className="vital-track hull-track"
              role="meter"
              aria-label={t("Health")}
              aria-valuemin={0}
              aria-valuemax={maxHealth}
              aria-valuenow={Math.max(0, health)}
            >
              <span
                style={{
                  width: `${Math.min(100, Math.max(0, (health / maxHealth) * 100))}%`,
                }}
              />
            </div>
            <span>
              {Math.ceil(health)}/{maxHealth}
            </span>
          </div>
          <div className={`vital-row ${!transformation && energy < 25 ? "low-energy" : ""}`}>
            <Zap size={17} />
            <div
              className="vital-track energy-track"
              role="meter"
              aria-label={transformation ? t("Vehicle duration") : t("Boost energy")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(energyValue)}
            >
              <span
                style={{ width: `${Math.max(0, Math.min(100, energyValue))}%` }}
              />
            </div>
            <span>{transformation ? `${Math.ceil(transformation.remaining)}s` : `${Math.floor(energy)}%`}</span>
          </div>
        </div>
        <div className="flight-distance">
          <strong>
            {formatGameNumber(Math.floor(distance))}
            <small>m</small>
          </strong>
          <span>{t("DISTANCE")}</span>
        </div>
        <div className="flight-top-actions">
          <span className="coin-balance">
            <Coins size={18} />
            {formatGameNumber(currency)}
          </span>
          <button
            className="icon-button"
            onClick={onPause}
            disabled={paused}
            aria-label={t("Pause flight")}
          >
            <Pause size={21} />
          </button>
        </div>
      </div>
      {transformation && <div className="transformation-banner">
        <strong role="status">{transformation.name}</strong>
        <span>{transformation.shieldRemaining > 0 ? t("BARRIER ACTIVE · {0}s", [formatGameNumber(Number(transformation.shieldRemaining.toFixed(1)))]) : transformation.phase === 'ENTERING' ? t("ASSEMBLING · {0}%", [Math.round(transformation.transitionProgress * 100)]) : transformation.phase === 'EXITING' ? t("Releasing modules…") : t(transformation.hint)}</span>
        {transformation.phase !== 'ACTIVE' && <div className="transformation-progress" role="progressbar" aria-label={transformation.phase === 'ENTERING' ? t("Vehicle assembly") : t("Returning to ship")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(transformation.transitionProgress * 100)}>
          <span style={{ width: `${transformation.transitionProgress * 100}%` }} />
        </div>}
      </div>}
      <div className="flight-bonuses">
        {combo >= 2 && <span className="combo-badge">{t('{0} streak', [combo])}</span>}
        {activePowerUps.map((power) => (
          <span
            key={power.type}
            className="power-badge"
            title={t(power.name)}
            aria-label={t("{0}: {1} seconds", [t(power.name), Math.ceil(power.remainingTime)])}
          >
            <span>{power.icon}</span>
            {Math.ceil(power.remainingTime)}s
          </span>
        ))}
      </div>
      <div className="flight-controls">
        <button
          className="flight-pedal boost-pedal"
          aria-label={primaryLabel}
          onPointerDown={onBoostStart}
          onPointerUp={onBoostEnd}
          onPointerCancel={onBoostEnd}
          onLostPointerCapture={onBoostEnd}
          onKeyDown={(e) => {
            if ((e.key === " " || e.key === "Enter") && !e.repeat) {
              e.preventDefault();
              onBoostStart(e);
            }
          }}
          onKeyUp={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              onBoostEnd(e);
            }
          }}
          aria-disabled={Boolean(transformation && !formReady) || undefined}
          disabled={paused || Boolean(countdown)}
        >
          <PrimaryIcon size={29} strokeWidth={3} />
          <strong>{t(transformation?.primary || 'BOOST')}</strong>
          <small>{t(transformation?.primaryHint || 'HOLD TO RISE')}</small>
        </button>
        <span className="keyboard-hint">
          {transformation ? t("SPACE / ↑ {0} · SHIFT {1}", [t(transformation.primary), t(transformation.secondary)]) : t("SPACE / ↑ to boost · SHIFT to fire")}
        </span>
        <button
          className="flight-pedal fire-pedal"
          aria-label={secondaryLabel}
          onPointerDown={(e) => {
            if (e.button === 0) {
              e.preventDefault();
              onShoot();
            }
          }}
          onClick={(e) => {
            if (e.detail === 0) onShoot();
          }}
          disabled={!fireAvailable}
        >
          <SecondaryIcon size={28} />
          <strong>{t(transformation?.secondary || 'FIRE')}</strong>
          <small>{transformation ? transformation.cooldownRemaining > 0 ? t("READY IN {0}s", [formatGameNumber(Number(transformation.cooldownRemaining.toFixed(1)))]) : t(transformation.secondaryHint) : unlimited ? t("∞ AMMO") : `${ammo} / ${maxAmmo}`}</small>
        </button>
      </div>
      {countdown && (
        <div className="countdown-overlay">
          <span>{t("Back to your flight in")}</span>
          <strong>{countdown}</strong>
          <span>{t("Get ready to boost")}</span>
        </div>
      )}
    </div>
  );
}
