import { useEffect, useRef, useState } from 'react';
import { recordLoadError } from '../utils/recordErrors.js';

function recordsMatch(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function stampChangedRecords(next, previous) {
  const oldById = new Map(previous.map((item) => [item.id, item]));
  const updatedAt = Date.now();
  return next.map((record) => {
    const oldRecord = oldById.get(record.id);
    return oldRecord && recordsMatch(record, oldRecord) ? record : { ...record, updatedAt };
  });
}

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
    const proposed = typeof update === 'function' ? update(previous) : update;
    const next = stampChangedRecords(proposed, previous);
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
