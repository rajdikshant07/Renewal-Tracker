import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authApi,
  clearToken,
  getToken,
  setToken,
  setUnauthorizedHandler,
} from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));
  const [authError, setAuthError] = useState('');

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setAuthError('');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearToken();
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const existingToken = getToken();
    if (!existingToken) {
      setLoading(false);
      return undefined;
    }

    async function loadUser() {
      try {
        const res = await authApi.me();
        if (!cancelled) {
          setUser(res.data.user);
          setAuthError('');
        }
      } catch (err) {
        if (!cancelled) {
          if (err.status === 401) {
            clearToken();
            setUser(null);
          } else {
            setAuthError(err.message);
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadUser();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await authApi.login(credentials);
    setToken(res.data.token);
    setUser(res.data.user);
    setAuthError('');
    return res.data.user;
  }, []);

  const register = useCallback(async (details) => {
    const res = await authApi.register(details);
    setToken(res.data.token);
    setUser(res.data.user);
    setAuthError('');
    return res.data.user;
  }, []);

  const clearAuthError = useCallback(() => setAuthError(''), []);

  return (
    <AuthContext.Provider
      value={{ user, loading, authError, login, register, logout, clearAuthError }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
