import { formatGameNumber, getLanguage } from '../i18n/locale.js';
import { useTranslation } from '../i18n/useTranslation.js';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Check, Coins, Sparkles, Wind, Crosshair } from 'lucide-react';
import ShipPreview from './ShipPreview';
import { garageSpotlights, garageCreditPack, garageRotationWindow, cosmeticCreditOffer, offerDeadline } from '../game/GarageOffers';
import { getStoreProducts, refreshStoreProducts, subscribeStore } from '../services/MonetizationService';
import useOfferClock from './useOfferClock';
import './GarageFeatured.css';
import { getCosmetic } from '../game/CosmeticsCatalog';
import { onlineServicesAllowed } from '../privacy/AudiencePolicy.js';

function Price({ cosmetic, product, owned, ownership, pending, now }) {
  const t = useTranslation();
  const offer = cosmeticCreditOffer(cosmetic, now, ownership);
  if (owned) return <span className="feature-state"><Check size={14}/>{t("In your collection")}</span>;
  if (pending) return <span className="feature-state">{t("Approval pending")}</span>;
  return <span className="feature-price">
    {offer.discountPercent > 0 && <del aria-label={t("Regular price {0} credits", [formatGameNumber(offer.originalPrice)])}>{formatGameNumber(offer.originalPrice)}</del>}
    <strong><Coins size={14}/>{formatGameNumber(offer.price)} <small>{t("credits")}</small></strong>
    <span className="feature-cash">{!onlineServicesAllowed() ? t("Earn with flight credits") : cosmetic.kind === 'skin' ? t("Permanent · Every ship") : offer.skinCredit ? t("Owned skin deducted") : product?.available ? t("or {0} · one-time", [product.price]) : t("Store price unavailable")}</span>
  </span>;
}

export default function GarageFeatured(props) {
  const products = useSyncExternalStore(subscribeStore, getStoreProducts);
  const [status, setStatus] = useState('loading');
  const now = useOfferClock();
  const refresh = () => {
    setStatus('loading');
    void refreshStoreProducts().then(() => setStatus('ready'), () => setStatus('error'));
  };
  useEffect(() => {
    let active = true;
    void refreshStoreProducts().then(() => { if (active) setStatus('ready'); }, () => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, []);
  return <GarageFeaturedView {...props} products={products} status={status} now={now} onRetry={refresh}/>;
}

function GarageFeaturedView({ cosmetics, ownedCosmetics, pendingProducts, ship, onCosmetic, onProduct, onBrowse, onBrowseSets = onBrowse, products, status, now, onRetry }) {
  const t = useTranslation();
  const [hero, companionSet] = garageSpotlights(cosmetics, now);
  const companion = companionSet && getCosmetic(`skin_${companionSet.id}`);
  if (!hero) return <div className="garage-featured is-empty"><Sparkles size={30}/><h3>{t("Your next adventure starts here.")}</h3><p>{t("Explore ships, equipment and galaxy destinations.")}</p><button type="button" className="arcade-button primary" onClick={onBrowse}>{t("Explore the Garage")}<ArrowRight size={18}/></button></div>;
  const offer = cosmeticCreditOffer(hero, now, ownedCosmetics), owned = Boolean(ownedCosmetics[hero.id]);
  const productFor = cosmetic => products.find(product => product.id === cosmetic.productId);
  const pending = cosmetic => pendingProducts.includes(cosmetic.kind === 'skin' ? getCosmetic(cosmetic.setId).productId : cosmetic.productId);
  const creditPack = garageCreditPack(products, now);
  const companionCard = cosmetic => cosmetic && <button type="button" className={`feature-tile feature-cosmetic motif-${cosmetic.motif || 'classic'}`} style={{ '--feature-accent': cosmetic.colors.accent }} onClick={() => onCosmetic(cosmetic.id)} aria-label={t("Explore {0} standalone skin", [cosmetic.name])}>
    <span className="feature-tile-art"><ShipPreview ship={ship} cosmeticId={cosmetic.id}/></span>
    <span className="feature-tile-copy"><span className="feature-kicker">{t("FEATURED SKIN")}</span><strong className="feature-product-name">{cosmetic.name}</strong><span className="feature-tile-signature">{t("Ship appearance only")}</span>
      <Price cosmetic={cosmetic} owned={ownedCosmetics[cosmetic.id]} ownership={ownedCosmetics} pending={pending(cosmetic)} now={now}/>
    </span><ArrowRight className="feature-tile-arrow" size={18}/>
  </button>;
  return <div className="garage-featured">
    <div className="feature-intro"><div><span className="feature-kicker">{t("THE DAILY EDIT")}</span><h3>{t("Today's showcase.")}</h3></div><button type="button" className="feature-browse" onClick={onBrowseSets}>{t("Browse sets")}<ArrowRight size={16}/></button></div>
    <div className="feature-grid">
      <article className="feature-hero" style={{ '--feature-accent': hero.colors.accent }} aria-label={t("{0} daily skin set", [hero.name])}>
        <div className="feature-hero-art"><span className="feature-orbit" aria-hidden="true"/><span className="feature-hero-tag">{owned ? t("DAILY SET · IN YOUR COLLECTION") : offer.discountPercent ? t("DAILY SET · {0}% OFF CREDITS", [offer.discountPercent]) : t("COMPLETE SKIN SET")}</span><ShipPreview ship={ship} cosmeticId={hero.id} boosting/><span className="feature-edition"><span aria-hidden="true"/>{t("COMPLETE SET /")}{' '}{String(hero.rank).padStart(2,'0')}</span></div>
        <div className="feature-hero-copy"><span className="feature-kicker">{t(hero.signature)}</span><h3>{hero.name}</h3>
          <div className="feature-set-includes" aria-label={t("Included in this skin set")}><span><Sparkles size={13}/>{t("Ship design")}</span><span><Wind size={13}/>{t("Engine trail")}</span><span><Crosshair size={13}/>{t("Shot effects")}</span></div>
          <span className="feature-set-ownership">{t("One unlock · Every ship · Yours permanently")}</span>
          <div className="feature-hero-footer"><Price cosmetic={hero} product={productFor(hero)} owned={owned} ownership={ownedCosmetics} pending={pending(hero)} now={now}/><button type="button" className="feature-primary" onClick={() => onCosmetic(hero.id)}>{t("View full set")}<ArrowRight size={18}/></button></div>
        </div>
      </article>
      <div className="feature-side">
        {companionCard(companion)}
        {!onlineServicesAllowed() ? <div className="feature-tile feature-credit"><span className="feature-credit-art" aria-hidden="true"><span><Coins size={42}/></span></span><span className="feature-tile-copy"><span className="feature-kicker">{t("FLY & EARN")}</span><strong className="feature-product-name">{t("Your next unlock")}</strong><span className="feature-tile-signature">{t("Collect credits in ordinary flights. No purchase or ad needed.")}</span></span></div> : creditPack ? <button type="button" className="feature-tile feature-credit" onClick={() => onProduct(creditPack.id)} aria-label={t("Explore {0} pack", [t('{0} credits', [formatGameNumber(creditPack.credits)])])}>
          <span className="feature-credit-art" aria-hidden="true"><span><Coins size={42}/></span><Coins size={23}/><Coins size={18}/></span>
          <span className="feature-tile-copy"><span className="feature-kicker">{t("CREDIT PACK")}</span><strong className="feature-product-name">{formatGameNumber(creditPack.credits)}<small>{t("credits")}</small></strong><span className="feature-tile-signature">{t("Your next Garage unlock.")}</span><strong className="feature-pack-price">{creditPack.available ? creditPack.price : t("Store price unavailable")}<span>{t("View pack")}<ArrowRight size={14}/></span></strong></span>
        </button> : <div className="feature-tile feature-credit" aria-label={t("Credit packs unavailable")}><span className="feature-credit-art" aria-hidden="true"><span><Coins size={42}/></span></span><span className="feature-tile-copy"><span className="feature-kicker">{t("CREDIT PACK")}</span><strong className="feature-product-name">{t("Credits")}</strong><span className="feature-tile-signature">{t("Credit packs are unavailable on this platform.")}</span></span></div>}
      </div>
    </div>
    <div className="feature-footer" role="status" aria-live="polite">{onlineServicesAllowed() ? <><span className="feature-refresh">{t('New picks at {0}.', [offerDeadline(garageRotationWindow(now).refreshesAt, getLanguage())])}{offer.endsAt && <span>{t("Today's credit offer ends then.")}</span>}</span>{status === 'loading' ? <span>{t("Updating store prices…")}</span> : status === 'error' ? <button type="button" onClick={onRetry}>{t("Prices unavailable · Retry")}</button> : <span>{t("One set · One skin · One credit pack")}</span>}</> : <span>{t("Family play · Earn credits through flights")}</span>}</div>
  </div>;
}
