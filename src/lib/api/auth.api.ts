import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';
import type { User, AuthResponse, LoginData, RegisterData, ProfileUpdate } from './types';

export const authApi = {
  register: (data: RegisterData) =>
    apiClient.post<{ message: string }>(ENDPOINTS.AUTH.REGISTER, data),

  login: (data: LoginData) =>
    apiClient.post<AuthResponse>(ENDPOINTS.AUTH.LOGIN, data),

  logout: () => {
    const refreshToken = localStorage.getItem('terravest_refresh_token');
    return apiClient.post(ENDPOINTS.AUTH.LOGOUT, { refreshToken });
  },

  getMe: () => apiClient.get<{ user: User }>(ENDPOINTS.AUTH.ME),

  updateMe: (data: ProfileUpdate) => apiClient.patch<{ user: User }>(ENDPOINTS.AUTH.ME, data),

  verifyEmail: (token: string) =>
    apiClient.post<{ message: string }>(ENDPOINTS.AUTH.VERIFY_EMAIL, { token }),

  resendVerification: (email: string) =>
    apiClient.post<{ message: string }>(ENDPOINTS.AUTH.RESEND_VERIFICATION, { email }),

  forgotPassword: (email: string) =>
    apiClient.post<{ message: string }>(ENDPOINTS.AUTH.FORGOT_PASSWORD, { email }),

  resetPassword: (token: string, password: string) =>
    apiClient.post<{ message: string }>(ENDPOINTS.AUTH.RESET_PASSWORD, { token, password }),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiClient.post<{ message: string; accessToken: string; refreshToken: string }>(ENDPOINTS.AUTH.CHANGE_PASSWORD, data),
};
