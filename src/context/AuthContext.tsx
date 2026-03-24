import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearAuthStorage, logoutUser } from '../services/auth';
import { registerApiAuthHandlers } from '../utils/api';

interface User {
  id: string;
  email: string;
  name: string;
  [key: string]: unknown;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, refreshToken: string, user: User) => void;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (!savedToken || !savedUser) return;

    try {
      setToken(savedToken);
      setUser(JSON.parse(savedUser) as User);
    } catch {
      clearAuthStorage();
    }
  }, []);

  useEffect(() => {
    registerApiAuthHandlers({
      onAuthFailure: () => {
        setToken(null);
        setUser(null);
        navigate('/login', { replace: true });
      },
      onTokenRefreshed: (nextToken) => {
        setToken(nextToken);
      },
    });
  }, [navigate]);

  const login = (accessToken: string, refreshToken: string, userData: User) => {
    localStorage.setItem('token', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setToken(accessToken);
    setUser(userData);
  };

  const logout = async () => {
    try {
      await logoutUser();
    } catch (error) {
      // Local logout should still succeed even if server logout fails.
      console.error('Logout API failed:', error);
    } finally {
      clearAuthStorage();
      setToken(null);
      setUser(null);
      navigate('/login', { replace: true });
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, token, login, logout, isAuthenticated: !!token }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
