import axios, { type AxiosError, type AxiosInstance, type AxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
const ACCESS_TOKEN_KEY = 'terravest_access_token';
const REFRESH_TOKEN_KEY = 'terravest_refresh_token';

let refreshInFlight: Promise<string> | null = null;

// The server rotates refresh tokens: each one works once. Concurrent 401s share a
// single refresh call, and both new tokens are stored.
function refreshAccessToken(): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (!refreshToken) throw new Error('No refresh token');

      const response = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
      const { accessToken, refreshToken: nextRefreshToken } = response.data.data;
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      localStorage.setItem(REFRESH_TOKEN_KEY, nextRefreshToken);
      return accessToken as string;
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

class ApiClient {
  private client: AxiosInstance;

  /** The underlying axios instance, for non-JSON responses such as file downloads. */
  get raw(): AxiosInstance {
    return this.client;
  }

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem(ACCESS_TOKEN_KEY);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
        // Only the endpoints that issue or revoke tokens skip the refresh. /auth/me and
        // /auth/change-password must refresh like any other authenticated call.
        const isTokenEndpoint = /\/auth\/(login|register|refresh|logout)$/.test(originalRequest?.url ?? '');

        if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isTokenEndpoint) {
          originalRequest._retry = true;

          try {
            const sentToken = String(originalRequest.headers?.Authorization ?? '').replace(/^Bearer /, '');
            const storedToken = localStorage.getItem(ACCESS_TOKEN_KEY);
            // Another tab or a parallel request may already have refreshed: reuse its token.
            const accessToken = storedToken && storedToken !== sentToken ? storedToken : await refreshAccessToken();

            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            }

            return this.client(originalRequest);
          } catch (refreshError) {
            localStorage.removeItem(ACCESS_TOKEN_KEY);
            localStorage.removeItem(REFRESH_TOKEN_KEY);
            window.location.href = '/portal/login';
            return Promise.reject(refreshError);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  async get<T>(url: string, config?: AxiosRequestConfig) {
    const response = await this.client.get<{ success: boolean; data: T }>(url, config);
    return response.data.data;
  }

  async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    const response = await this.client.post<{ success: boolean; data: T }>(url, data, config);
    return response.data.data;
  }

  async patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    const response = await this.client.patch<{ success: boolean; data: T }>(url, data, config);
    return response.data.data;
  }

  async delete<T>(url: string, config?: AxiosRequestConfig) {
    const response = await this.client.delete<{ success: boolean; data: T }>(url, config);
    return response.data.data;
  }
}

export const apiClient = new ApiClient();
