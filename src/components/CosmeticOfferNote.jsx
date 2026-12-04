import { formatGameNumber, getLanguage } from '../i18n/locale.js';
import { useTranslation } from '../i18n/useTranslation.js';

import { cosmeticCreditOffer, offerDeadline } from '../game/GarageOffers';
import useOfferClock from './useOfferClock';

export default function CosmeticOfferNote({ cosmetic, owned, ownedCosmetics = {} }) {
  const t = useTranslation();
  const offer = cosmeticCreditOffer(cosmetic, useOfferClock(), ownedCosmetics);
  if (owned || (!offer.discountPercent && !offer.skinCredit)) return null;
  return <div className="cosmetic-offer-note">
    {offer.discountPercent > 0 && <>
      <strong>{t("Today's set · {0}% off with credits", [offer.discountPercent])}</strong>
      <del>{t('{0} credits', [formatGameNumber(offer.originalPrice)])}</del>
      <small>{t('Save {0} credits · Ends {1}. Store currency price is separate.', [formatGameNumber(offer.savings), offerDeadline(offer.endsAt, getLanguage())])}</small>
    </>}
    {offer.skinCredit > 0 && <small>{t('Your skin is included · {0} credits deducted from the credit unlock price.', [formatGameNumber(offer.skinCredit)])}</small>}
  </div>;
}
