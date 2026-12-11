import { useEffect, useRef, useState } from 'react';

export default function useRemoteList(load, key = '') {
  const [result, setResult] = useState({ key: null, items: [], error: '' });
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const activeRequest = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);

    async function fetchList() {
      try {
        const items = await load({ key, signal: controller.signal });
        if (!controller.signal.aborted) setResult({ key, items, error: '' });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult((previous) => ({
            key, items: previous.key === key ? previous.items : [], error: error.message,
          }));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchList();
    return () => controller.abort();
  }, [key, load, revision]);

  function refresh() {
    activeRequest.current?.abort();
    setRevision((value) => value + 1);
  }

  function updateItems(update) {
    setResult((previous) => ({ ...previous, items: update(previous.items) }));
  }

  const matches = result.key === key;
  return {
    items: matches ? result.items : [],
    error: matches ? result.error : '',
    loading: loading || !matches,
    refresh,
    updateItems,
  };
}
