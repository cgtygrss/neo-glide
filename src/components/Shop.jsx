import { formatGameNumber } from '../i18n/locale.js';
import { useTranslation } from '../i18n/useTranslation.js';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Zap, Rocket, ArrowLeft, Crosshair, Star, Layers, Coins, Check, ArrowRight, Sparkles, Play, Eye, ShoppingBag } from 'lucide-react';
import StageBrowser from './StageBrowser';
import RealMoneyStore from './RealMoneyStore';
import FleetBrowser from './FleetBrowser';
import ShopPreviewCanvas from './ShopPreviewCanvas';
import { UPGRADES, WEAPONS, upgradeOffer, weaponDetails } from '../game/ShopCatalog';
import ShipPreview from './ShipPreview';
import CatalogCarousel from './CatalogCarousel';
import CatalogDetails from './CatalogDetails';
import CosmeticKitDetails from './CosmeticKitDetails';
import { sortCatalogByPrice } from '../game/CatalogSorting';
import './GarageVisuals.css';
import './GarageViewport.css';
import { getStoreProducts, refreshStoreProducts, refreshStorePurchases, subscribeStore, trackMonetizationEvent } from '../services/MonetizationService';
import CosmeticPurchaseOptions from './CosmeticPurchaseOptions';
import GarageFeatured from './GarageFeatured';
import { onlineServicesAllowed } from '../privacy/AudiencePolicy.js';
import CosmeticOfferNote from './CosmeticOfferNote';
import PurchaseRecovery from './PurchaseRecovery';
import { SKINS, getCosmetic } from '../game/CosmeticsCatalog';

function BuyItem({ item, kind, cost, owned, equipped, currency, onBuy, onEquip, maxed = false }) {
  const t = useTranslation();
  return <button type="button" className={`arcade-button ${equipped || (!owned && currency < cost) ? 'secondary' : 'primary'}`}
    disabled={maxed || equipped || (!owned && currency < cost)}
    onClick={()=>owned ? onEquip(item.id,'weapon') : onBuy(item.id,cost,kind)}>
    {maxed ? <><Check size={16}/>{t("Maximum · 2×")}</> : equipped ? <><Check size={16}/>{t("Equipped")}</> : owned ? t("Use this weapon") : <><span>{kind==='upgrade'?t("Upgrade"):t("Unlock")}</span><Coins size={15}/>{formatGameNumber(cost)}</>}
  </button>;
}

function CosmeticsBrowser({ appearanceKind, initialSelectedId, cosmetics, ownedCosmetics, equippedCosmetic, pendingProducts, currency, ship, busyProduct, purchaseMessage, onBuy, onEquip, onPurchase, onRestore }) {
  const t = useTranslation();
  const storeProducts = useSyncExternalStore(subscribeStore, getStoreProducts);
  const [selectedId, setSelectedId] = useState(() => {
    const initial = getCosmetic(initialSelectedId || equippedCosmetic);
    if (!initial) return null;
    const setId = initial.setId || initial.id;
    return appearanceKind === 'skin' ? `skin_${setId}` : setId;
  });
  const [previewMode, setPreviewMode] = useState('design');
  const items = sortCatalogByPrice(appearanceKind === 'skin' ? SKINS.filter(skin => cosmetics.some(set => set.id === skin.setId)) : cosmetics);
  const selected = items.find(item => item.id === selectedId) || items[0];
  useEffect(() => { void refreshStoreProducts().catch(() => {}); }, []);
  if (!selected) return null;
  const owned = Boolean(ownedCosmetics[selected.id]);
  const equipped = selected.id === equippedCosmetic;
  const pending = pendingProducts.includes(selected.kind === 'skin' ? getCosmetic(selected.setId).productId : selected.productId);
  const selectedStoreProduct = storeProducts.find(item => item.id === selected.productId);
  return <div className="shop-item-browser cosmetic-browser">
    <p className="catalog-sort-note">{appearanceKind === 'skin' ? t("Skins · Ship appearance only") : t("Complete sets · Ship design, engine trail and shot effects")}</p>
    <CatalogCarousel items={items} selectedId={selected.id} onSelect={setSelectedId} label={appearanceKind === 'skin' ? t("Skins") : t("Complete sets")} itemLabel={appearanceKind === 'skin' ? t("skin") : t("set")} accent={selected.colors.accent}>

    <section className="shop-spotlight cosmetic-spotlight-layout" data-showpiece={selected.showpiece || undefined} aria-label={t("{0} cosmetic preview", [selected.name])}>
      <div className="shop-spotlight-stage cosmetic-spotlight cosmetic-kit-stage" data-showpiece={selected.showpiece || undefined} style={{ '--cosmetic-accent': selected.colors.accent }}>
        <span className="cosmetic-art-label">{previewMode === 'original' ? t("ORIGINAL HULL") : t(selected.signature)}</span>
        {previewMode === 'flight' ? <ShopPreviewCanvas key={selected.id} kind="cosmetic" itemId={selected.id} ship={ship}/> : <ShipPreview ship={ship} cosmeticId={previewMode === 'original' ? '' : selected.id} boosting/>}
        <div className="cosmetic-view-switch" role="group" aria-label={t("Cosmetic preview mode")}>
          <button type="button" aria-pressed={previewMode === 'design'} onClick={() => setPreviewMode('design')}><Sparkles size={13}/>{selected.kind === 'skin' ? t("Skin") : t("Full set")}</button>
          <button type="button" aria-pressed={previewMode === 'flight'} onClick={() => setPreviewMode('flight')}><Play size={13}/>{t("In flight")}</button>
          <button type="button" aria-pressed={previewMode === 'original'} onClick={() => setPreviewMode('original')}><Eye size={13}/>{t("Original")}</button>
        </div>
      </div>
      <CatalogDetails key={selected.id} className="shop-spotlight-details selection-reveal" actions={<>
        <CosmeticPurchaseOptions cosmetic={selected} storeProduct={selectedStoreProduct} currency={currency} owned={owned} ownedCosmetics={ownedCosmetics} equipped={equipped} pending={pending}
          busyProduct={busyProduct} onCreditUnlock={onBuy} onPurchase={onPurchase} onEquip={onEquip}/>
        {equippedCosmetic && <button className="cosmetic-reset" type="button" onClick={() => onEquip('', 'cosmetic')}>{t("Remove visual kit")}</button>}
      </>}><div className="catalog-product-heading"><h3>{selected.name}</h3><span className="cosmetic-tier">{t(selected.tier)}</span></div>
        {selected.showpiece && <span className="cosmetic-showpiece-note"><Sparkles size={14}/>{selected.kind === 'skin' ? t("Layered wings · Animated ornaments") : t("Layered wings · Animated ornaments · Signature fire")}</span>}
        <CosmeticOfferNote cosmetic={selected} owned={owned} ownedCosmetics={ownedCosmetics}/>
        <CosmeticKitDetails cosmetic={selected}/>
        {appearanceKind === 'set' && <p>{t(selected.description)}</p>}
        {selected.eventReward && <span className="shop-preview-note">{t("Also earnable in Events.")}</span>}
        {appearanceKind === 'set' && <PurchaseRecovery busyProduct={busyProduct} onRestore={onRestore}/>}
        {purchaseMessage && <p className="premium-message" role="status">{t(purchaseMessage)}</p>}
      </CatalogDetails>
    </section>
    </CatalogCarousel>
  </div>;
}

export default function Shop({ initialTab = 'featured', equippedStage = 'default', stageOwnership = {}, onStageUnlock, onStageEquip, currency, upgrades, pilotLevel = 1, ownedShips = [], equippedShip = 'default', ownedWeapons = [], equippedWeapon = 'default', cosmetics = [], ownedCosmetics = {}, equippedCosmetic = '', pendingProducts = [], busyProduct, purchaseMessage, onBuy, onEquip, onPurchase, onRestore, onClose }) {
  const t = useTranslation();
  const storeProducts = useSyncExternalStore(subscribeStore, getStoreProducts);
  const [activeTab,setActiveTab] = useState(initialTab);
  const [upgradeId,setUpgradeId] = useState('battery');
  const [weaponId,setWeaponId] = useState(equippedWeapon);
  const [featuredCosmetic,setFeaturedCosmetic] = useState(null);
  const [featuredProduct,setFeaturedProduct] = useState(null);
  const panelRef = useRef(null), focusProduct = useRef(false);
  useEffect(() => {
    // Read current store ownership without opening an authentication sheet.
    void refreshStorePurchases().catch(error => trackMonetizationEvent('store_delivery_retry_needed', { message: error.message }));
  }, []);
  useEffect(() => {
    if (focusProduct.current) { panelRef.current?.focus({ preventScroll:true }); focusProduct.current = false; }
  }, [activeTab]);
  const tabs=[{id:'featured',name:'Featured',icon:ShoppingBag},{id:'upgrades',name:'Upgrades',icon:Zap},{id:'ships',name:'Ships',icon:Rocket},{id:'weapons',name:'Weapons',icon:Crosshair},{id:'premium',name:'Credits',icon:Coins},{id:'cosmetics',name:'Skins',icon:Sparkles},{id:'sets',name:'Sets',icon:Layers},{id:'stages',name:'Galaxies',icon:Star}].filter(tab => tab.id !== 'premium' || (onlineServicesAllowed() && storeProducts.some(product => product.type === 'consumable' && !product.cosmeticId)));
  const isUpgrade=activeTab==='upgrades';
  const kind=isUpgrade?'upgrade':'weapon';
  const items=isUpgrade ? sortCatalogByPrice(UPGRADES, item => upgradeOffer(item.id, upgrades, equippedShip, pilotLevel).cost) : sortCatalogByPrice(WEAPONS);
  const selected=isUpgrade?upgradeOffer(upgradeId,upgrades,equippedShip,pilotLevel):weaponDetails(weaponId, equippedShip);
  const owned=!isUpgrade&&ownedWeapons.includes(selected.id);
  const equipped=!isUpgrade&&selected.id===equippedWeapon;
  const selectTab = (id, button) => {
    setActiveTab(id);
    button?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const handleTabKeyDown = event => {
    const current = tabs.findIndex(tab => tab.id === activeTab);
    const next = event.key === 'ArrowRight' ? (current + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (current - 1 + tabs.length) % tabs.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    const button = event.currentTarget.querySelectorAll('[role="tab"]')[next];
    button?.focus({ preventScroll: true });
    selectTab(tabs[next].id, button);
  };
  return <section className="panel-screen garage-screen menu-screen" aria-label={t("Garage")}><div className="arcade-panel garage-panel menu-panel">
    <header className="panel-header menu-header">
      <button className="icon-button" onClick={onClose} aria-label={t("Back to home")}><ArrowLeft size={21}/></button>
      <div className="garage-heading"><h2>{t("Garage")}<span className="garage-heading-marker" aria-hidden="true"/></h2><p>{t("Your ship. Your signature.")}</p></div>
      <span className="coin-balance garage-wallet" aria-label={t("{0} credits", [formatGameNumber(currency)])}><span className="garage-wallet-icon"><Coins size={20}/></span><span><small>{t("YOUR CREDITS")}</small><strong>{formatGameNumber(currency)}</strong></span></span>
    </header>
    <nav className="panel-tabs menu-tabs" role="tablist" aria-label={t("Garage categories")} onKeyDown={handleTabKeyDown}>{tabs.map(tab=><button key={tab.id} type="button" role="tab" id={`garage-tab-${tab.id}`} aria-controls="garage-tab-panel" tabIndex={activeTab===tab.id?0:-1} onClick={event=>selectTab(tab.id,event.currentTarget)} className={activeTab===tab.id?'active':''} aria-selected={activeTab===tab.id}><tab.icon size={17}/>{t(tab.name)}</button>)}</nav>
    <div ref={panelRef} key={activeTab} id="garage-tab-panel" role="tabpanel" aria-labelledby={`garage-tab-${activeTab}`} tabIndex={0} className={`panel-body menu-body custom-scrollbar garage-tab-content${activeTab === 'featured' ? ' garage-featured-content' : ''}`}>
      {activeTab==='featured'?<GarageFeatured cosmetics={cosmetics} ownedCosmetics={ownedCosmetics} pendingProducts={pendingProducts} ship={equippedShip}
          onCosmetic={id => { focusProduct.current = true; setFeaturedCosmetic(id); setActiveTab(getCosmetic(id)?.kind === 'skin' ? 'cosmetics' : 'sets'); }} onProduct={id => { focusProduct.current = true; setFeaturedProduct(id); setActiveTab('premium'); }} onBrowse={() => { focusProduct.current = true; setActiveTab('upgrades'); }} onBrowseSets={() => { focusProduct.current = true; setActiveTab('sets'); }}/>
      :activeTab==='premium'?<RealMoneyStore initialProductId={featuredProduct} pendingProducts={pendingProducts} busyProduct={busyProduct} message={purchaseMessage} onPurchase={onPurchase} onRestore={onRestore}/>
      :activeTab==='stages'?<StageBrowser currency={currency} equippedStage={equippedStage} ownership={stageOwnership} onUnlock={onStageUnlock} onEquip={onStageEquip}/>
      :activeTab==='ships'?<FleetBrowser currency={currency} ownedShips={ownedShips} equippedShip={equippedShip} cosmeticId={equippedCosmetic} upgrades={upgrades} pilotLevel={pilotLevel} onBuy={onBuy} onEquip={onEquip}/>
      :activeTab==='cosmetics'||activeTab==='sets'?<CosmeticsBrowser appearanceKind={activeTab === 'cosmetics' ? 'skin' : 'set'} initialSelectedId={featuredCosmetic} cosmetics={cosmetics} ownedCosmetics={ownedCosmetics} equippedCosmetic={equippedCosmetic} pendingProducts={pendingProducts} currency={currency} ship={equippedShip} busyProduct={busyProduct} purchaseMessage={purchaseMessage} onBuy={onBuy} onEquip={onEquip} onPurchase={onPurchase} onRestore={onRestore}/>
      :<div className="shop-item-browser">
        <CatalogCarousel items={items} selectedId={selected.id} onSelect={isUpgrade ? setUpgradeId : setWeaponId}
          label={isUpgrade ? t("Upgrades") : t("Weapons")} itemLabel={isUpgrade ? t("upgrade") : t("weapon")}
          accent={isUpgrade ? '#f2cc8f' : '#88d3f0'}>
        <section className="shop-spotlight" aria-label={t("{0} preview details", [t(selected.name)])}>
          <div className="shop-spotlight-stage"><ShopPreviewCanvas key={`${kind}:${selected.id}:${selected.level||0}:${equippedCosmetic}`} kind={kind} itemId={selected.id} ship={equippedShip} cosmeticId={equippedCosmetic} upgrades={upgrades} pilotLevel={pilotLevel}/></div>
          <CatalogDetails key={selected.id} className="shop-spotlight-details selection-reveal" actions={
            <BuyItem item={selected} kind={kind} cost={selected.cost} maxed={selected.maxed} owned={owned} equipped={equipped} currency={currency} onBuy={onBuy} onEquip={onEquip}/>
          }>
            <h3>{t(selected.name)}</h3><p>{t(selected.desc)}</p>
            {isUpgrade?<div className="upgrade-comparison"><span>{t(selected.metric)}</span><div><span><small>{t("Current")}</small><strong>{selected.beforeLabel}</strong></span><ArrowRight size={17}/><span><small>{t("Next upgrade")}</small><strong>{selected.afterLabel}</strong></span></div></div>
            :<div className="weapon-metrics"><span><small>{t("Damage")}</small><strong>{selected.damage}</strong></span><span><small>{t("Shot speed")}</small><strong>{selected.speed}</strong></span><span><small>{t("Ammo / shot")}</small><strong>1</strong></span></div>}
          </CatalogDetails>
        </section>
        </CatalogCarousel>
      </div>}
    </div>
  </div></section>;
}
