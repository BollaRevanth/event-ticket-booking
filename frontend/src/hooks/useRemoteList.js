import { useCallback, useEffect, useRef, useState } from 'react';

const emptyResult = { key: null, items: [], error: '', loadedItems: null };

export default function useRemoteList(load, key = '', { enabled = true, keepPrevious = false } = {}) {
  const [result, setResult] = useState(emptyResult);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const activeRequest = useRef(null);

  useEffect(() => {
    if (!enabled) {
      setResult(emptyResult);
      setLoading(true);
      return;
    }
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);

    async function fetchList() {
      try {
        const items = await load({ key, signal: controller.signal });
        if (!controller.signal.aborted) setResult({ key, items, error: '', loadedItems: items });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult((previous) => ({
            ...previous, key, items: keepPrevious || previous.key === key ? previous.items : [], error: error.message,
          }));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchList();
    return () => controller.abort();
  }, [enabled, keepPrevious, key, load, revision]);

  function refresh() {
    activeRequest.current?.abort();
    setRevision((value) => value + 1);
  }

  const updateItems = useCallback((update) => {
    setResult((previous) => ({ ...previous, items: update(previous.items) }));
  }, []);

  const matches = result.key === key;
  return {
    items: matches || keepPrevious ? result.items : emptyResult.items,
    loadedItems: result.loadedItems,
    hasResult: result.key !== null,
    error: matches ? result.error : '',
    loading: enabled && (loading || !matches),
    refresh,
    updateItems,
  };
}
