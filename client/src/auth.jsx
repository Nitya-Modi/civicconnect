import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('cc_token')) return setReady(true);
    api
      .get('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => localStorage.removeItem('cc_token'))
      .finally(() => setReady(true));
  }, []);

  const finish = ({ token, user }) => {
    localStorage.setItem('cc_token', token);
    setUser(user);
    return user;
  };

  const login = async (email, password) => finish(await api.post('/auth/login', { email, password }));
  const register = async (form) => finish(await api.post('/auth/register', form));
  const logout = () => {
    localStorage.removeItem('cc_token');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, ready, login, register, logout }}>{children}</AuthContext.Provider>;
}
