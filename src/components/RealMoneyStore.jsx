import { formatGameNumber } from '../i18n/locale.js';
import { useTranslation } from '../i18n/useTranslation.js';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Check, Eye } from 'lucide-react';
import { getStorePlatform, getStoreProducts, isNativeStorePlatform, subscribeStore, refreshStoreProducts } from '../services/MonetizationService';
import { sortStoreProducts } from '../game/CatalogSorting';
import { canRetryPendingPurchase, storeFooterMessage } from '../services/StorePolicy';
import ShopPreviewCanvas from './ShopPreviewCanvas';
import './RealMoneyStore.css';
import CatalogCarousel from './CatalogCarousel';
import CatalogDetails from './CatalogDetails';
import PurchaseRecovery from './PurchaseRecovery';
import { onlineServicesAllowed } from '../privacy/AudiencePolicy.js';

export default function RealMoneyStore({ initialProductId, pendingProducts = [], busyProduct, message, onPurchase, onRestore }) {
  const t = useTranslation();
  const nativeProducts = useSyncExternalStore(subscribeStore, getStoreProducts);
  const products = sortStoreProducts(nativeProducts.filter(product => product.type === 'consumable' && !product.cosmeticId));
  const [storeError, setStoreError] = useState('');
  const [selectedId, setSelectedId] = useState(initialProductId || null);
  const selected = products.find(product => product.id === selectedId) || products[0];
  const productName = product => t('{0} credits', [formatGameNumber(product.credits)]);
  const details = selected && {
    label: t(selected.credits <= 100000 ? 'A little head start' : selected.credits >= 1000000 ? 'Big plans for your ship' : 'More room to explore'),
    inclusions: [productName(selected), t('Spend in the Garage')],
    note: t('Adds exactly {0} credits to your balance. Choose your own ships, equipment or visual kits.', [formatGameNumber(selected.credits)]),
  };
  const reloadProducts = () => {
    setStoreError('');
    void refreshStoreProducts().catch(() => setStoreError('Store products could not be loaded. Please try again.'));
  };
  useEffect(() => {
    void refreshStoreProducts().catch(() => setStoreError('Store products could not be loaded. Please try again.'));
  }, []);

  if (!onlineServicesAllowed()) return <section className="shop-preview-note" aria-label={t("Family play store")}><h2>{t("Play and earn")}</h2><p>{t("Real-money purchases are unavailable in family play. Earn credits in ordinary flights to unlock ships, equipment and visual kits.")}</p></section>;
  if (!selected) return <section className="shop-preview-note" aria-label={t("Credit packs unavailable")}><h2>{t("Credit packs unavailable")}</h2><p>{t("Credit packs are unavailable on this platform. Earn credits in ordinary flights.")}</p></section>;

  const purchaseAction = (product, featured = false) => {
    const pending = pendingProducts.includes(product.id);
    return (
      <button
        type="button"
        className={`arcade-button primary premium-buy ${featured ? 'premium-buy-featured' : ''}`}
        disabled={(pending && !canRetryPendingPurchase({ platform: getStorePlatform(), isPending: pending, isOwned: false })) || !product.available || Boolean(busyProduct)}
        onClick={() => onPurchase(product.id)}
        aria-label={!product.available ? t("{0} unavailable", [productName(product)]) : t("Buy {0} for {1}", [productName(product), product.price])}
      >
        {pending ? canRetryPendingPurchase({ platform: getStorePlatform(), isPending: pending, isOwned: false }) ? t("Check / retry purchase") : t("Approval pending") : busyProduct === product.id ? t("Processing…") : !product.available ? t("Unavailable") : <><span>{t("Buy")}</span><strong>{product.price}</strong></>}
      </button>
    );
  };

  return (
    <div className="premium-store">
      <CatalogCarousel items={products} itemName={productName} selectedId={selected.id} onSelect={setSelectedId} label={t("Credit packs")} itemLabel={t("credit pack")} accent="#edc98e">
      <section className="premium-spotlight" aria-label={t("Preview: {0}", [productName(selected)])}>
        <div className="premium-stage">
          <ShopPreviewCanvas key={selected.id} kind="product" itemId={selected.id} ship="default" upgrades={{}} pilotLevel={1} />
          <span className="premium-stage-label"><Eye size={13} />{' '}{t("Product preview")}</span>
        </div>
        <CatalogDetails key={selected.id} className="premium-feature-details selection-reveal" actions={<>
          {purchaseAction(selected, true)}
          {message && <p className="premium-message" role="status">{t(message)}</p>}
          {storeError && <p className="premium-message" role="status">{t(storeError)} <button type="button" onClick={reloadProducts}>{t("Retry")}</button></p>}
        </>}>
          <span className="premium-eyebrow">{details.label}</span>
          <h3>{productName(selected)}</h3>
          <p className="premium-description">{t('{0} credits for ships, equipment and visual kits.', [formatGameNumber(selected.credits)])}</p>
          <ul className="premium-inclusions" aria-label={t("Included in this purchase")}>
            {details.inclusions.map(inclusion => <li key={inclusion}><Check size={12} />{inclusion}</li>)}
          </ul>
          <p className="premium-note">{details.note}</p>
          <p className="shop-preview-note">{t(storeFooterMessage({ platform: getStorePlatform(), isNative: isNativeStorePlatform(), isDevelopment: import.meta.env?.DEV === true }))}</p>
          <PurchaseRecovery busyProduct={busyProduct} onRestore={onRestore}/>
        </CatalogDetails>
      </section>
      </CatalogCarousel>
    </div>
  );
}
