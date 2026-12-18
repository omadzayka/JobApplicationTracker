import { useCallback, useEffect, useState } from 'react';

/**
 * Small data-loading hook: runs `loader()` whenever `deps` change and gives
 * back { data, setData, error, loading, reload }.
 * If a newer request starts before an older one finishes, the older result is
 * ignored, so fast typing in the search box can never show stale results.
 */
export function useFetch(loader, deps) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(loader, deps);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    load()
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [load, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { data, setData, error, loading, reload };
}
