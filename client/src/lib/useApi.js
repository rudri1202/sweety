import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { useAuth } from './auth.jsx';

/**
 * Loads `path` and reloads it when the path changes or `reload` is called.
 * `data` is only returned for the current path, so a page never shows the
 * numbers of one date under the heading of another.
 */
export function useApi(path) {
  const { setUser } = useAuth();
  const [state, setState] = useState({});
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    let isCurrent = true;
    api
      .get(path)
      .then((data) => isCurrent && setState({ path, data }))
      .catch((error) => {
        if (!isCurrent) return;
        if (error.status === 401) setUser(null);
        else setState({ path, error });
      });
    return () => {
      isCurrent = false;
    };
  }, [path, version, setUser]);

  const isLoaded = state.path === path;
  return {
    data: isLoaded ? state.data : undefined,
    error: isLoaded ? state.error : undefined,
    reload,
  };
}
