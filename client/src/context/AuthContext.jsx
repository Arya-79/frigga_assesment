import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!tokenStore.get());

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!tokenStore.get()) return undefined;

    // A saved token may be expired, so ask the server who it belongs to.
    const controller = new AbortController();
    api
      .get('/auth/me', controller.signal)
      .then((data) => setUser(data.user))
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setReady(true);
      });
    return () => controller.abort();
  }, [logout]);

  const value = useMemo(() => {
    const start = async (path, body) => {
      const data = await api.post(path, body);
      tokenStore.set(data.token);
      setUser(data.user);
    };
    return {
      user,
      ready,
      logout,
      login: (body) => start('/auth/login', body),
      register: (body) => start('/auth/register', body),
    };
  }, [user, ready, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
