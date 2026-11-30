import { useEffect, useState } from 'react';
import AppLayout from './components/AppLayout.jsx';
import { LoadingIndicator } from './components/Loading.jsx';
import { Notice } from './components/Shared.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ApplicationsPage from './pages/ApplicationsPage.jsx';
import AnswersPage from './pages/AnswersPage.jsx';
import DocumentLibraryPage from './pages/DocumentLibraryPage.jsx';
import RecommendationsPage from './pages/RecommendationsPage.jsx';
import TemplatesPage from './pages/TemplatesPage.jsx';
import CalendarPage from './pages/CalendarPage.jsx';

const pageNames = ['dashboard', 'applications', 'calendar', 'answers', 'templates', 'resumes', 'recommendations'];
const titles = {
  dashboard: 'Overview',
  applications: 'Applications',
  answers: 'Answer library',
  resumes: 'Resumes',
  recommendations: 'Discover',
  templates: 'Email templates',
  calendar: 'Calendar',
};
function currentPage() {
  const hash = window.location.hash.slice(1);
  return pageNames.includes(hash) ? hash : 'dashboard';
}

// Workspace renders every screen from the data and actions it receives. The
// The real app (App.jsx) supplies authenticated Firebase data; the demo supplies
// in-memory sample data. Pages never call storage or Firebase directly.
export default function Workspace({
  applications,
  saveApplications,
  answers,
  saveAnswers,
  auth,
  library,
  loadError,
  recordsLoading,
  applicationsReady = true,
  onRetryRecords,
  theme,
  onToggleTheme,
  templates,
  saveTemplates,
}) {
  const [page, setPage] = useState(currentPage);

  // The stylesheet switches palettes on <html data-theme>; the meta tag colors
  // the mobile browser bar to match.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#1d2232' : '#ffffff');
  }, [theme]);

  useEffect(() => {
    function updatePage() {
      setPage(currentPage());
      document.getElementById('main-content')?.focus();
    }
    window.addEventListener('hashchange', updatePage);
    return () => window.removeEventListener('hashchange', updatePage);
  }, []);
  useEffect(() => {
    document.title = `${titles[page]} · Syllabus`;
  }, [page]);

  return (
    <AppLayout
      currentPage={page}
      auth={auth}
      storageBusy={library.busy}
      theme={theme}
      onToggleTheme={onToggleTheme}
    >
      <Notice error>{auth.error}</Notice>
      {loadError && (
        <Notice error>
          {loadError}{' '}
          {onRetryRecords && (
            <button
              className="text-button"
              type="button"
              disabled={recordsLoading}
              onClick={onRetryRecords}
            >
              Retry loading workspace
            </button>
          )}
        </Notice>
      )}
      {recordsLoading && (
        <LoadingIndicator className="notice">Loading your workspace…</LoadingIndicator>
      )}
      {page === 'dashboard' && (
        <DashboardPage
          applications={applications}
          saveApplications={saveApplications}
          firstName={auth.user?.displayName?.split(' ')[0]}
        />
      )}
      {page === 'applications' && (
        <ApplicationsPage applications={applications} saveApplications={saveApplications} templates={templates} />
      )}
      {page === 'calendar' && <CalendarPage applications={applications} />}
      {page === 'answers' && <AnswersPage answers={answers} saveAnswers={saveAnswers} />}
      {page === 'templates' && <TemplatesPage templates={templates} saveTemplates={saveTemplates} />}
      {page === 'resumes' && (
        <DocumentLibraryPage key={auth.user?.uid || 'local'} library={library} user={auth.user} />
      )}
      {page === 'recommendations' && (
        <RecommendationsPage
          key={auth.user?.uid || 'demo'}
          applications={applications}
          saveApplications={saveApplications}
          applicationsReady={applicationsReady}
          library={library}
        />
      )}
    </AppLayout>
  );
}
