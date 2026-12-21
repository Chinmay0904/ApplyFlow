import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import authApi from '../api/authApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  // Ask the backend who is logged in (the JWT lives in an HTTP-only cookie).
  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then((response) => {
        if (active) setUser(response.data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await authApi.login(credentials);
    setUser(response.data.user);
    return response;
  }, []);

  const register = useCallback(async (details) => {
    const response = await authApi.register(details);
    setUser(response.data.user);
    return response;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const response = await authApi.updateProfile(payload);
    setUser(response.data.user);
    return response;
  }, []);

  const changePassword = useCallback(async (payload) => {
    const response = await authApi.changePassword(payload);
    setUser(response.data.user);
    return response;
  }, []);

  const deleteAccount = useCallback(async () => {
    await authApi.deleteAccount();
    setUser(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  // Ends the session on every device. The user stays logged in here if the request fails.
  const logoutAll = useCallback(async () => {
    await authApi.logoutAll();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      initializing,
      login,
      register,
      updateProfile,
      changePassword,
      deleteAccount,
      logout,
      logoutAll,
    }),
    [
      user,
      initializing,
      login,
      register,
      updateProfile,
      changePassword,
      deleteAccount,
      logout,
      logoutAll,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}

export default AuthContext;
