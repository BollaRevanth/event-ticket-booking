import { useState } from 'react';

export default function useAdminAction(action) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(...args) {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      await action(...args);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return { pending, error, submit, clearError: () => setError('') };
}
