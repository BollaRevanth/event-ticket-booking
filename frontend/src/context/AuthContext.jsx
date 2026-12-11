import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function hydrateUser() {
      try {
        const { user: currentUser } = await apiRequest('/auth/me', { signal: controller.signal });
        if (!controller.signal.aborted) setUser(currentUser);
      } catch {
        if (!controller.signal.aborted) setUser(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    hydrateUser();
    return () => controller.abort();
  }, []);

  async function login(credentials) {
    const { user: currentUser } = await apiRequest('/auth/login', {
      method: 'POST', body: credentials,
    });
    setUser(currentUser);
  }

  function register(details) {
    return apiRequest('/auth/register', { method: 'POST', body: details });
  }

  async function logout() {
    await apiRequest('/auth/logout', { method: 'POST' });
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used within AuthProvider');
  return auth;
}
