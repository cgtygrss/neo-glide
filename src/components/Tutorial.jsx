import { useTranslation } from '../i18n/useTranslation.js';
import { useEffect } from "react";
import { ArrowUp, Crosshair, X } from "lucide-react";

export default function Tutorial({ boosted, fired, onComplete, onSkip }) {
  const t = useTranslation();
  useEffect(() => {
    if (boosted && fired) onComplete();
  }, [boosted, fired, onComplete]);
  return (
    <aside className="flight-tip" aria-label={t("Flight tutorial")}>
      <span className="tip-icon">
        {boosted ? <Crosshair size={22} /> : <ArrowUp size={22} />}
      </span>
      <span>
        <strong>{boosted ? t("Now try your laser") : t("Your first flight")}</strong>
        <span>
          {boosted
            ? t("Tap Fire. Enemy hits cost 20 HP. Green medical packs restore 25 HP.")
            : t("Hold Boost to rise. Release to glide. Avoid walls — they end your flight.")}
        </span>
      </span>
      <button
        onClick={onSkip}
        className="icon-button"
        aria-label={t("Dismiss flight tips")}
      >
        <X size={18} />
      </button>
    </aside>
  );
}
