import { useTranslation } from '../i18n/useTranslation.js';
import { lazy, Suspense } from 'react';
import './Privacy.css';

// Unknown-age players start locally. Account, ads and purchase entry points
// still require an adult choice; loading the game never grants that access.
const StartupShell = lazy(() => import('../components/StartupShell.jsx'));
export default function AudienceShell() {
  const t = useTranslation();
  return <Suspense fallback={<main className="privacy-loading" role="status">{t("Opening Neo Glide…")}</main>}><StartupShell/></Suspense>;
}
