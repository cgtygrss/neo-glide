import { formatGameNumber } from '../i18n/locale.js';
import { useTranslation } from '../i18n/useTranslation.js';

import { Check, Coins } from 'lucide-react';
import { getStorePlatform } from '../services/MonetizationService';
import { canRetryPendingPurchase } from '../services/StorePolicy';
import { cosmeticCreditOffer } from '../game/GarageOffers';
import useOfferClock from './useOfferClock';
import { onlineServicesAllowed } from '../privacy/AudiencePolicy.js';

// Existing complete sets share ownership across credit and native purchases.
// Standalone appearances are separate credit unlocks, also included in a set.
export default function CosmeticPurchaseOptions({ cosmetic, storeProduct, currency, owned, ownedCosmetics = {}, equipped = false, pending = false, busyProduct, onCreditUnlock, onPurchase, onEquip }) {
  const t = useTranslation();
  const offer = cosmeticCreditOffer(cosmetic, useOfferClock(), ownedCosmetics);
  const skinOnly = cosmetic.kind === 'skin';
  if (owned) return <button type="button" className={`arcade-button ${equipped || !onEquip ? 'secondary' : 'primary'}`} disabled={equipped || !onEquip}
    onClick={() => onEquip(cosmetic.id, 'cosmetic')}><Check size={16}/>{equipped ? t("Active") : onEquip ? t("Equip cosmetic") : t("Owned")}</button>;
  if (pending) {
    if (skinOnly) return <button type="button" className="arcade-button secondary" disabled>{t("Set purchase approval pending")}</button>;
    const canRetry = canRetryPendingPurchase({ platform: getStorePlatform(), isPending: true, isOwned: false });
    return <button type="button" className="arcade-button secondary" disabled={!canRetry || Boolean(busyProduct)} onClick={() => onPurchase(cosmetic.productId)}>{canRetry ? t("Check / retry purchase") : t("Approval pending")}</button>;
  }
  return <div className={`cosmetic-actions${skinOnly ? ' single' : ''}`} role="group" aria-label={t("Purchase options for {0}", [cosmetic.name])}>
    <button type="button" className="cosmetic-action credit" disabled={currency < offer.price || Boolean(busyProduct)}
      aria-label={t("Unlock {0} for {1} credits{2}", [cosmetic.name, formatGameNumber(offer.price), offer.discountPercent ? `, ${t('{0}% off credits', [offer.discountPercent])}` : ''])}
      onClick={() => onCreditUnlock(cosmetic.id, offer.price, 'cosmetic')}>
      <span>{skinOnly ? t("Unlock skin") : offer.skinCredit ? t("Complete set") : t("Unlock set")} <Coins size={15}/></span><strong>{formatGameNumber(offer.price)}</strong><small>{offer.skinCredit ? t("owned skin deducted") : offer.discountPercent ? t("{0}% off credits", [offer.discountPercent]) : t("credits")}</small>
    </button>
    {!skinOnly && onlineServicesAllowed() && <button type="button" className="cosmetic-action cash" disabled={!storeProduct?.available || Boolean(busyProduct)}
      aria-label={storeProduct?.available ? t("Buy {0} for {1}, one-time purchase", [cosmetic.name, storeProduct.price]) : t("{0} store purchase unavailable", [cosmetic.name])}
      onClick={() => onPurchase(cosmetic.productId)}>
      <span>{t("Buy set")}</span><strong>{storeProduct?.available ? storeProduct.price : t("Unavailable")}</strong><small>{offer.skinCredit ? t("full set · no credit deduction") : t("one-time · every ship")}</small>
    </button>}
  </div>;
}
