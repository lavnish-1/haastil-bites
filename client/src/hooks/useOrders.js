import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

const REFRESH_EVERY = 10_000; // 10 seconds

// Loads orders from `path` and keeps them up to date while the page is open.
export function useOrders(path) {
  const [orders, setOrders] = useState(null); // null means still loading
  const [error, setError] = useState('');
  const currentPath = useRef(path);

  const reload = useCallback(async () => {
    try {
      const data = await api.get(path);
      // Ignore a slow answer for a filter the admin has already left.
      if (currentPath.current !== path) return;
      setOrders(data.orders);
      setError('');
    } catch (err) {
      if (currentPath.current === path) setError(err.message);
    }
  }, [path]);

  useEffect(() => {
    currentPath.current = path;
    setOrders(null);
    setError('');
    reload();
    const timer = setInterval(reload, REFRESH_EVERY);
    return () => clearInterval(timer);
  }, [path, reload]);

  return { orders, error, reload };
}
