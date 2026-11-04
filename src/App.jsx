import { useEffect, useState } from 'react';
import SiteHeader from './components/SiteHeader.jsx';
import PageShell from './components/PageShell.jsx';
import DashboardPage from './pages/DashboardPage.jsx';

function pageFromHash() {
  return window.location.hash.slice(1) || 'dashboard';
}

export default function App() {
  const [activePage, setActivePage] = useState(pageFromHash);

  useEffect(() => {
    const handleHashChange = () => setActivePage(pageFromHash());
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  return (
    <>
      <SiteHeader activePage={activePage} />
      <PageShell>
        {activePage === 'dashboard' ? (
          <DashboardPage />
        ) : (
          <section className="app-view is-visible" aria-live="polite">
            <div className="page-intro">
              <div>
                <p className="eyebrow">Coming next</p>
                <h1>We’re moving this page to React.</h1>
                <p className="intro-copy">
                  The existing static version remains available for reference while this page is migrated.
                </p>
              </div>
            </div>
          </section>
        )}
      </PageShell>
    </>
  );
}
