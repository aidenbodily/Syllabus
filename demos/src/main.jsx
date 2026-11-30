import { useJobFeedWarmup } from '../../src/hooks/useJobFeedWarmup.js';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Workspace from '../../src/Workspace.jsx';
import { validateResume } from '../../src/utils/workspace.js';
import { sampleAnswers, sampleApplications, sampleResumes, sampleTemplates, sampleUser } from './sampleData.js';
import '../../src/styles/index.css';

// Mirrors the operations the resume page expects from useResumes, in memory.
function useMemoryLibrary() {
  const [documents, setDocuments] = useState(sampleResumes);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  function report(nextError, nextMessage) {
    setError(nextError);
    setMessage(nextMessage);
  }
  return {
    documents,
    loading: false,
    loaded: true,
    busy: false,
    progress: null,
    error,
    message,
    async upload(files) {
      const errors = files.map(validateResume).filter(Boolean);
      const added = files
        .filter((file) => !validateResume(file))
        .map((file, index) => ({
          id: crypto.randomUUID(),
          name: file.name,
          originalName: file.name,
          type: file.name.split('.').pop().toUpperCase(),
          size: file.size,
          tags: [],
          isDefault: !documents.length && index === 0,
          uploadedAt: Date.now(),
          file,
        }));
      setDocuments((items) => [...items, ...added]);
      report(
        errors.join(' '),
        added.length ? `${added.length} added. Files stay in this tab only.` : '',
      );
      return true;
    },
    async edit(item, values) {
      if (!values.name.trim()) {
        report('Enter a display name.', '');
        return false;
      }
      const tags = values.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);
      setDocuments((items) =>
        items.map((document) =>
          document.id === item.id
            ? { ...document, name: values.name.trim(), tags, isDefault: values.isDefault }
            : values.isDefault
              ? { ...document, isDefault: false }
              : document,
        ),
      );
      report('', 'Resume details updated.');
      return true;
    },
    async remove(item) {
      setDocuments((items) => items.filter((document) => document.id !== item.id));
      report('', 'Resume deleted.');
      return true;
    },
    reload() {},
  };
}

function Demo() {
  useJobFeedWarmup();
  // A state setter accepts a list or an updater, like the app's save functions.
  const [applications, saveApplications] = useState(sampleApplications);
  const [answers, saveAnswers] = useState(sampleAnswers);
  const [templates, saveTemplates] = useState(sampleTemplates);
  const [user, setUser] = useState(sampleUser);
  const library = useMemoryLibrary();
  const [theme, setTheme] = useState('light');
  const auth = {
    user,
    ready: true,
    busy: false,
    error: '',
    authenticate: async () => setUser((current) => (current ? null : sampleUser)),
  };
  return (
    <Workspace
      applications={applications}
      saveApplications={saveApplications}
      answers={answers}
      saveAnswers={saveAnswers}
      templates={templates}
      saveTemplates={saveTemplates}
      auth={auth}
      library={library}
      theme={theme}
      onToggleTheme={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
    />
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
