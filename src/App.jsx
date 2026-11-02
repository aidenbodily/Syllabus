import Workspace from './Workspace.jsx';
import { useAuth } from './hooks/useAuth.js';
import { useRecords } from './hooks/useRecords.js';
import { useResumes } from './hooks/useResumes.js';
import { useTheme } from './hooks/useTheme.js';
import { KEYS } from './utils/workspace.js';

// Applications and answers live in browser storage. Resumes are stored on this
// device, or in Firebase for a signed-in user.
export default function App() {
  const [applications, saveApplications, applicationError] = useRecords(
    KEYS.applications,
    'syllabus-applications',
  );
  const [answers, saveAnswers, answerError] = useRecords(KEYS.answers, 'syllabus-answers');
  const auth = useAuth();
  const library = useResumes(auth.user);
  const [theme, toggleTheme] = useTheme();
  return (
    <Workspace
      applications={applications}
      saveApplications={saveApplications}
      answers={answers}
      saveAnswers={saveAnswers}
      auth={auth}
      library={library}
      loadError={applicationError || answerError}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  );
}
