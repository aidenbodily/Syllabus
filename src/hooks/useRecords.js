import { useEffect, useRef, useState } from 'react';
import { recordLoadError } from '../utils/recordErrors.js';

// Firestore is the source of truth. Existing browser records are intentionally
// ignored; signing in starts with the authenticated user's cloud collections.
export function useRecords(uid, collectionName) {
  const [records, setRecords] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [revision, setRevision] = useState(0);
  const current = useRef([]);
  const session = useRef({ active: false });

  useEffect(() => {
    const token = { active: true };
    session.current = token;
    current.current = [];
    setRecords([]);
    setError('');
    setLoaded(false);

    if (!uid) {
      setLoading(false);
      setLoaded(true);
      return () => {
        token.active = false;
      };
    }

    setLoading(true);
    import('../services/firebase.js')
      .then((service) => service.listUserRecords(uid, collectionName))
      .then((next) => {
        if (!token.active) return;
        current.current = next;
        setRecords(next);
        setLoaded(true);
      })
      .catch((error) => {
        if (token.active) setError(recordLoadError(error, collectionName));
      })
      .finally(() => {
        if (token.active) setLoading(false);
      });

    return () => {
      token.active = false;
    };
  }, [uid, collectionName, revision]);

  async function saveRecords(update) {
    if (!uid) throw new Error('Sign in with Google before saving data.');
    if (loading || !loaded)
      throw new Error(error || `Your ${collectionName} are still loading. Try again in a moment.`);
    const token = session.current;
    if (!token.active) throw new Error('Your workspace changed. Retry loading before saving.');
    const previous = current.current;
    const next = typeof update === 'function' ? update(previous) : update;
    await import('../services/firebase.js').then((service) =>
      service.replaceUserRecords(uid, collectionName, next, previous),
    );
    if (token.active) {
      current.current = next;
      setRecords(next);
    }
  }

  function reload() {
    session.current.active = false;
    setRevision((value) => value + 1);
  }

  return [records, saveRecords, error, loading, reload];
}
