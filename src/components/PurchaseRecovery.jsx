import { useTranslation } from '../i18n/useTranslation.js';
import { isNativeStorePlatform } from '../services/MonetizationService';
import { onlineServicesAllowed } from '../privacy/AudiencePolicy.js';

export default function PurchaseRecovery({ busyProduct, onRestore }) {
  const t = useTranslation();
  if (!isNativeStorePlatform() || !onlineServicesAllowed()) return null;
  return <details className="premium-recovery">
    <summary>{t("Missing a purchase?")}</summary>
    <p>{t("Owned items sync automatically. If one is missing, restore using the store account that bought it. The store may ask you to sign in.")}</p>
    <button type="button" className="premium-restore" onClick={onRestore} disabled={Boolean(busyProduct)}>{busyProduct === 'restore' ? t("Restoring…") : t("Restore purchases")}</button>
  </details>;
}
