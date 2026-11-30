import { useJobFeedWarmup } from './hooks/useJobFeedWarmup.js';
import Workspace from './Workspace.jsx';
import { useAuth } from './hooks/useAuth.js';
import { useRecords } from './hooks/useRecords.js';
import { useResumes } from './hooks/useResumes.js';
import { useTheme } from './hooks/useTheme.js';
import SignInPage from './pages/SignInPage.jsx';
import { LoadingIndicator } from './components/Loading.jsx';

export default function App() {
  useJobFeedWarmup();
  const auth = useAuth();
  const uid = auth.user?.uid || null;
  const [
    applications,
    saveApplications,
    applicationError,
    applicationsLoading,
    reloadApplications,
  ] = useRecords(uid, 'applications');
  const [answers, saveAnswers, answerError, answersLoading, reloadAnswers] = useRecords(
    uid,
    'answers',
  );
  const [templates, saveTemplates, templateError, templatesLoading, reloadTemplates] = useRecords(
    uid,
    'templates',
  );
  const library = useResumes(auth.user);
  const [theme, toggleTheme] = useTheme();

  if (!auth.ready)
    return (
      <div className="auth-state">
        <LoadingIndicator>Restoring your sign-in…</LoadingIndicator>
      </div>
    );
  if (!auth.user) return <SignInPage auth={auth} />;

  return (
    <Workspace
      applications={applications}
      saveApplications={saveApplications}
      answers={answers}
      saveAnswers={saveAnswers}
      auth={auth}
      library={library}
      loadError={applicationError || answerError || templateError}
      recordsLoading={applicationsLoading || answersLoading || templatesLoading}
      applicationsReady={!applicationsLoading && !applicationError}
      onRetryRecords={() => {
        reloadApplications();
        reloadAnswers();
        reloadTemplates();
      }}
      templates={templates}
      saveTemplates={saveTemplates}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  );
}
