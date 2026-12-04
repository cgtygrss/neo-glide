import { useTranslation } from '../i18n/useTranslation.js';


// Keep the product action in view while long descriptions use their own space.
export default function CatalogDetails({ className = '', children, actions }) {
  const t = useTranslation();
  return <div className={`catalog-product-details ${className}`}>
    <div className="catalog-product-copy custom-scrollbar" tabIndex={0} role="region" aria-label={t("Product details")}>{children}</div>
    <div className="catalog-product-actions">{actions}</div>
  </div>;
}
