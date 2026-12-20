import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { getErrorMessage } from '../components/admin/format';
import { authApi } from '@/lib/api';
import type { User, ProfileUpdate } from '@/lib/api/types';

import type { RegisterData } from '@/lib/api/types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isSubmitting: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updates: ProfileUpdate) => Promise<{ success: boolean; error?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('terravest_access_token');
      if (token) {
        try {
          const response = await authApi.getMe();
          setUser(response.user);
        } catch {
          localStorage.removeItem('terravest_access_token');
          localStorage.removeItem('terravest_refresh_token');
        }
      }
      setIsLoading(false);
    };
    init();
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setIsSubmitting(true);
    
    try {
      const response = await authApi.login({ email, password });
      
      localStorage.setItem('terravest_access_token', response.accessToken);
      localStorage.setItem('terravest_refresh_token', response.refreshToken);
      
      setUser(response.user);
      setIsSubmitting(false);
      return { success: true };
    } catch (error: unknown) {
      setIsSubmitting(false);
      return { success: false, error: getErrorMessage(error, 'Login failed. Please try again.') };
    }
  }, []);

  const register = useCallback(async (data: RegisterData): Promise<{ success: boolean; error?: string }> => {
    setIsSubmitting(true);

    try {
      await authApi.register(data);
      setIsSubmitting(false);
      return { success: true };
    } catch (error: unknown) {
      setIsSubmitting(false);
      return { success: false, error: getErrorMessage(error, 'Registration failed. Please try again.') };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Signing out locally still matters if the server call fails.
    } finally {
      localStorage.removeItem('terravest_access_token');
      localStorage.removeItem('terravest_refresh_token');
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (updates: ProfileUpdate): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'Not authenticated' };
    
    setIsSubmitting(true);
    
    try {
      const response = await authApi.updateMe(updates);
      setUser(response.user);
      setIsSubmitting(false);
      return { success: true };
    } catch (error: unknown) {
      setIsSubmitting(false);
      return { success: false, error: getErrorMessage(error, 'Update failed') };
    }
  }, [user]);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'Not authenticated' };
    
    setIsSubmitting(true);
    
    try {
      // The server ends every other session and returns a fresh one for this device.
      const tokens = await authApi.changePassword({ currentPassword, newPassword });
      localStorage.setItem('terravest_access_token', tokens.accessToken);
      localStorage.setItem('terravest_refresh_token', tokens.refreshToken);
      setIsSubmitting(false);
      return { success: true };
    } catch (error: unknown) {
      setIsSubmitting(false);
      return { success: false, error: getErrorMessage(error, 'Password change failed') };
    }
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        isSubmitting,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
