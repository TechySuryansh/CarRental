import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../services/api';

export function useRemote(load) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    if (!load) return;
    let current = true;
    load().then(({ data }) => {
      if (current) setResult({ data, load, revision });
    }).catch(error => {
      if (current) setResult({ error: errorMessage(error, 'Could not reach the server.'), status: error.response?.status, load, revision });
    });
    return () => { current = false; };
  }, [load, revision]);

  const matching = result?.load === load ? result : null;
  return { ...matching, loading: Boolean(load && matching?.revision !== revision), refresh };
}
