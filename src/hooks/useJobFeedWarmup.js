import { useEffect } from 'react';
import { warmJobSearch } from '../services/jobSearch.js';

// Start public feed downloads before the user visits Discover. The backend
// shares work across tabs/users and only refreshes feeds when their cache expires.
export function useJobFeedWarmup() {
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    function warm() {
      if (pending) return;
      pending = true;
      void warmJobSearch(controller.signal)
        .catch(() => {}) // Search reports API failures; warmup never blocks the site.
        .finally(() => {
          pending = false;
        });
    }
    warm();
    const interval = setInterval(warm, 5 * 60 * 1000);
    return () => {
      clearInterval(interval);
      controller.abort();
    };
  }, []);
}
