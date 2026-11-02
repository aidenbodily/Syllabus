import { useRef, useState } from 'react';
import { readRecords } from '../utils/workspace.js';

// Storage is written before React state changes. A quota/permission error leaves
// the old list visible and returns an actionable error to the form.
export function useRecords(key, legacyKey) {
  const [initial] = useState(() => {
    try {
      return { records: readRecords(localStorage, key, legacyKey), error: '' };
    } catch {
      return {
        records: [],
        error: 'Could not read saved browser data. Existing storage has been left untouched.',
      };
    }
  });
  const [records, setRecords] = useState(initial.records);
  const current = useRef(records);

  function saveRecords(update) {
    // Never replace unreadable saved data with a newly created empty list.
    if (initial.error)
      throw new Error('Saved data could not be loaded. Reload before making changes.');
    const next = typeof update === 'function' ? update(current.current) : update;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      throw new Error('Could not save. Browser storage may be full or disabled.');
    }
    current.current = next;
    setRecords(next);
  }

  return [records, saveRecords, initial.error];
}
