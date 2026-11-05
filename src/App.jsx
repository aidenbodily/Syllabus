import Workspace from './Workspace.jsx';
import { useAuth } from './hooks/useAuth.js';
import { useRecords } from './hooks/useRecords.js';
import { useResumes } from './hooks/useResumes.js';
import { useTheme } from './hooks/useTheme.js';
import SignInPage from './pages/SignInPage.jsx';

export default function App() {
  const auth = useAuth();
  const uid = auth.user?.uid || null;
  const [applications, saveApplications, applicationError, applicationsLoading] = useRecords(
    uid,
    'applications',
  );
  const [answers, saveAnswers, answerError, answersLoading] = useRecords(uid, 'answers');
  const library = useResumes(auth.user);
  const [theme, toggleTheme] = useTheme();

  if (!auth.ready) return <div className="auth-state">Restoring your sign-in…</div>;
  if (!auth.user) return <SignInPage auth={auth} />;

  return (
    <Workspace
      applications={applications}
      saveApplications={saveApplications}
      answers={answers}
      saveAnswers={saveAnswers}
      auth={auth}
      library={library}
      loadError={applicationError || answerError}
      recordsLoading={applicationsLoading || answersLoading}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  );
}
