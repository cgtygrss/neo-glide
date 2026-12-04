import { useTranslation } from '../i18n/useTranslation.js';

import { Crosshair, Sparkles, Wind } from 'lucide-react';

const PARTS = [{ label: 'Ship design', Icon: Sparkles }, { label: 'Engine trail', Icon: Wind }, { label: 'Shot effects', Icon: Crosshair }];
export default function CosmeticKitDetails({ cosmetic }) {
  const t = useTranslation();
  if (!cosmetic.features) return null;
  const skinOnly = cosmetic.kind === 'skin';
  return <section className="cosmetic-set-details" aria-label={skinOnly ? t("Standalone skin") : t("Complete skin set")}>
    <div className="cosmetic-set-heading"><strong>{skinOnly ? t("Skin · Ship appearance only") : t("Complete skin set")}</strong><span>{t("One unlock · Every ship · Yours permanently")}</span></div>
    {skinOnly && <p className="shop-preview-note">{t("Engine trail and shot effects are included in the complete set.")}</p>}
    <ul className="cosmetic-kit-features" aria-label={skinOnly ? t("Included in this skin") : t("Included in this skin set")}>
    {(skinOnly ? PARTS.slice(0, 1) : PARTS).map((part, index) => <li key={part.label}><part.Icon size={17}/><span><small>{t(part.label)}</small><strong>{t(cosmetic.features[index])}</strong></span></li>)}
    </ul>
  </section>;
}
