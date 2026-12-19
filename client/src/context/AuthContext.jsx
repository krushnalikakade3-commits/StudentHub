import { useEffect, useState } from 'react';
import { TOKEN_STORAGE_KEY } from '../services/api';
import { getCurrentUser, loginUser, registerUser } from '../services/authService';
import { AuthContext } from './authContext';

/**
 * Provides authentication state (user, token, loading) and actions across the app.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  useEffect(() => {
    let isMounted = true;

    const verifyExistingSession = async () => {
      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!storedToken) {
        if (isMounted) setIsLoading(false);
        return;
      }

      try {
        const data = await getCurrentUser();
        if (isMounted) {
          setUser(data.user);
          setToken(storedToken);
        }
      } catch {
        // Clear invalid or expired tokens so the user is cleanly redirected to login
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (isMounted) {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    verifyExistingSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const persistSession = (authData) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, authData.token);
    setToken(authData.token);
    setUser(authData.user);
  };

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    persistSession(data);
    return data.user;
  };

  const register = async (formData) => {
    const data = await registerUser(formData);
    persistSession(data);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  const value = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    isLoading,
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
