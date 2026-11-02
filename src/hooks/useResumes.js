import { useEffect, useRef, useState } from 'react';
import {
  listLocalResumes,
  putLocalResume,
  saveLocalResumes,
  deleteLocalResume,
} from '../services/localResumes.js';
import { validateResume } from '../utils/workspace.js';

// The page asks for operations; this hook owns loading, progress, and storage.
// Signing in switches to that user's cloud library. Local files stay on-device.
export function useResumes(user) {
  const uid = user?.uid || null;
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(null);
  const [revision, setRevision] = useState(0);
  const session = useRef({ active: false });
  const lock = useRef(false);

  useEffect(() => {
    const token = { active: true };
    session.current = token;
    setDocuments([]);
    setLoading(true);
    setLoaded(false);
    setError('');
    setMessage('');
    const load = uid
      ? import('../services/firebase.js').then((service) => service.listCloudResumes(uid))
      : listLocalResumes();
    load
      .then((items) => {
        if (token.active) {
          setDocuments(items);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (token.active)
          setError('Could not load resumes. Check your connection or browser storage, then retry.');
      })
      .finally(() => {
        if (token.active) setLoading(false);
      });
    return () => {
      token.active = false;
    };
  }, [uid, revision]);

  async function run(operation) {
    if (lock.current || loading || !loaded) return false;
    lock.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    const token = session.current;
    try {
      await operation(token);
      return token.active;
    } catch (error) {
      if (token.active) setError(error.message || 'Could not save changes. Please retry.');
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
      setProgress(null);
    }
  }

  async function upload(files) {
    return run(async (token) => {
      const saved = [...documents];
      const errors = [];
      let added = 0;
      for (const file of files) {
        const error = validateResume(file);
        if (error) {
          errors.push(`${file.name}: ${error}`);
          continue;
        }
        if (
          saved.some(
            (item) => (item.originalName || item.name) === file.name && item.size === file.size,
          )
        )
          continue;
        const item = {
          id: crypto.randomUUID(),
          name: file.name,
          originalName: file.name,
          type: file.name.split('.').pop().toUpperCase(),
          size: file.size,
          tags: [],
          isDefault: saved.length === 0,
          uploadedAt: Date.now(),
          file,
        };
        setProgress({ name: file.name, value: 0 });
        let result;
        if (uid) {
          const service = await import('../services/firebase.js');
          result = await service.uploadCloudResume(uid, item, (value) => {
            if (token.active) setProgress({ name: file.name, value });
          });
        } else {
          await putLocalResume(item);
          result = item;
        }
        saved.push(result);
        added++;
        if (token.active) setDocuments([...saved]);
        else break;
      }
      if (!token.active) return;
      if (errors.length) setError(errors.join(' '));
      setMessage(
        added
          ? `${added} resume${added === 1 ? '' : 's'} saved.`
          : errors.length
            ? ''
            : 'Those files are already in your library.',
      );
    });
  }

  async function edit(item, values) {
    return run(async (token) => {
      if (!values.name.trim()) throw new Error('Enter a display name.');
      const next = documents.map((document) => ({
        ...document,
        ...(document.id === item.id
          ? {
              name: values.name.trim().slice(0, 120),
              tags: values.tags
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean)
                .slice(0, 10),
              isDefault: values.isDefault,
            }
          : {}),
        ...(values.isDefault && document.id !== item.id ? { isDefault: false } : {}),
      }));
      if (uid) await (await import('../services/firebase.js')).saveCloudResumes(uid, next);
      else await saveLocalResumes(next);
      if (token.active) {
        setDocuments(next);
        setMessage('Resume details updated.');
      }
    });
  }

  async function remove(item) {
    return run(async (token) => {
      if (uid) await (await import('../services/firebase.js')).deleteCloudResume(uid, item);
      else await deleteLocalResume(item.id);
      if (token.active) {
        setDocuments((items) => items.filter((document) => document.id !== item.id));
        setMessage('Resume deleted.');
      }
    });
  }

  return {
    documents,
    loading,
    loaded,
    busy,
    error,
    message,
    progress,
    upload,
    edit,
    remove,
    reload: () => setRevision((value) => value + 1),
  };
}
