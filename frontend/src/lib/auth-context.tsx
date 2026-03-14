"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getAuthToken, getStoredUser, clearAuth, UserInfo, HealthResponse } from './api';

interface AuthContextType {
  user: UserInfo | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  backendHealth: HealthResponse | null;
  checkBackendHealth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [backendHealth, setBackendHealth] = useState<HealthResponse | null>(null);

  // Check auth status on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = getAuthToken();
      const storedUser = getStoredUser();

      if (token && storedUser) {
        setUser(storedUser);
        // Optionally verify token with backend
        try {
          const userInfo = await api.getCurrentUser();
          setUser(userInfo);
        } catch (err) {
          // Token invalid, clear auth
          clearAuth();
          setUser(null);
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const checkBackendHealth = useCallback(async () => {
    try {
      const health = await api.getHealth();
      setBackendHealth(health);
    } catch (err) {
      setBackendHealth(null);
    }
  }, []);

  // Check backend health on mount
  useEffect(() => {
    checkBackendHealth();
    // Check health every 30 seconds
    const interval = setInterval(checkBackendHealth, 30000);
    return () => clearInterval(interval);
  }, [checkBackendHealth]);

  const login = async (username: string, password: string) => {
    setError(null);
    setIsLoading(true);
    try {
      await api.login(username, password);
      const userInfo = await api.getCurrentUser();
      setUser(userInfo);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    clearAuth();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        error,
        login,
        logout,
        backendHealth,
        checkBackendHealth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
