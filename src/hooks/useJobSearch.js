import { useEffect, useRef, useState } from 'react';
import { searchJobs } from '../services/jobSearch.js';

export function useJobSearch() {
  const [result, setResult] = useState(null);
  const [criteria, setCriteria] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(null);
  const retry = useRef(null);
  useEffect(
    () => () => {
      pending.current?.abort();
      clearTimeout(retry.current);
    },
    [],
  );
  async function search(next) {
    pending.current?.abort();
    clearTimeout(retry.current);
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true);
    setError('');
    setResult(null);
    setCriteria(next);
    async function load() {
      try {
        const data = await searchJobs(next, controller.signal);
        if (pending.current !== controller || controller.signal.aborted) return;
        setResult(data);
        // Feeds arrive quickly at first; detail reads are slower and need fewer checks.
        if (data.refreshing || data.enriching)
          retry.current = setTimeout(() => void load(), data.refreshing ? 2000 : 5000);
      } catch (error) {
        if (pending.current === controller && !controller.signal.aborted) setError(error.message);
      } finally {
        if (pending.current === controller && !controller.signal.aborted) setLoading(false);
      }
    }
    await load();
  }

  return { search, result, criteria, loading, error };
}
