import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, saveToken } from './api.js';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True while we check a saved token, so a refresh does not flash the login page.
  const [checking, setChecking] = useState(Boolean(getToken()));

  useEffect(() => {
    const logout = () => {
      clearToken();
      setUser(null);
    };
    window.addEventListener('session-expired', logout);

    if (getToken()) {
      api
        .get('/auth/me')
        .then((data) => setUser(data.user))
        .catch(() => {}) // a refused token is handled by the event above
        .finally(() => setChecking(false));
    }

    return () => window.removeEventListener('session-expired', logout);
  }, []);

  // `path` is /auth/login or /auth/signup. Both send back a token and the user.
  async function authenticate(path, form) {
    const data = await api.post(path, form);
    saveToken(data.token);
    setUser(data.user);
    return data.user;
  }

  const value = {
    user,
    checking,
    login: (form) => authenticate('/auth/login', form),
    signup: (form) => authenticate('/auth/signup', form),
    logout: () => {
      clearToken();
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
