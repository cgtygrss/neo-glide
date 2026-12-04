import { formatGameNumber } from '../i18n/locale.js';
import { useTranslation } from '../i18n/useTranslation.js';

import { Crosshair, AlertTriangle, Coins } from 'lucide-react';
import './BossStatus.css';

export default function BossStatus({ boss, transformed }) {
  const t = useTranslation();
  if (!boss) return null;
  if (boss.intro) return <section className={`boss-status boss-arrival-status ${transformed ? 'boss-status-transformed' : ''}`} style={{ '--boss-color': boss.color }} aria-label={t("{0} incoming", [boss.name])}>
    <div className="boss-arrival-heading"><span><AlertTriangle size={14}/>{t("BOSS INCOMING")}</span><small>{t('{0}s TO ARRIVAL', [boss.remaining])}</small></div>
    <strong className="boss-arrival-name">{boss.name}</strong>
    <span className="boss-arrival-reward"><Coins size={13}/>{t("{0} credits", [formatGameNumber(boss.reward)])}{' '}<small>{t("DEFEAT REWARD")}</small></span>
    <div className="boss-arrival-progress" aria-hidden="true"><span style={{width:`${boss.progress * 100}%`}}/></div>
  </section>;
  return <section className={`boss-status ${transformed ? 'boss-status-transformed' : ''}`} style={{ '--boss-color': boss.color }} aria-label={t("{0}, phase {1}", [boss.name, boss.stage])}>
    <div><span><Crosshair size={12}/>{boss.name}</span><small>{t("PHASE")}{' '}{boss.stage} · {boss.remaining}s</small></div>
    <div className="boss-health" role="meter" aria-label={t("{0} health", [boss.name])} aria-valuemin={0} aria-valuemax={boss.maxHp} aria-valuenow={Math.max(0, boss.hp)}><span style={{width:`${Math.max(0, boss.hp / boss.maxHp * 100)}%`}}/></div>
  </section>;
}
