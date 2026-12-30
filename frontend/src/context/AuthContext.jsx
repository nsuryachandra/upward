import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, setSessionExpiredHandler } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState('');

  const fetchCurrentUser = useCallback(async () => {
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
      setSessionMessage('');
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setSessionExpiredHandler((msg) => {
      setUser(null);
      setSessionMessage(msg || 'Your session has expired. Please sign in again.');
    });
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = async (email, password, rememberMe = true) => {
    const data = await api.post('/auth/login', { email, password, rememberMe });
    setUser(data.user);
    setSessionMessage('');
    return data.user;
  };

  const register = async (name, email, password, confirmPassword) => {
    const data = await api.post('/auth/register', { name, email, password, confirmPassword });
    setUser(data.user);
    setSessionMessage('');
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  };

  const updateUserState = (updatedUser) => {
    setUser((prev) => (prev ? { ...prev, ...updatedUser } : updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionMessage,
        clearSessionMessage: () => setSessionMessage(''),
        login,
        register,
        logout,
        refreshUser: fetchCurrentUser,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
