import axios, { type AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

// In dev: Vite proxies /api to https://inkart-virid.vercel.app (no CORS).
// In prod: use the full URL from .env.
const BASE_URL = import.meta.env.DEV ? '/api/v1' : import.meta.env.VITE_API_BASE_URL;

declare module 'axios' {
  interface AxiosRequestConfig {
    skipAuthRefresh?: boolean;
    _retry?: boolean;
  }
}

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let authFailureHandler: (() => void) | null = null;
let tokenRefreshedHandler: ((token: string | null) => void) | null = null;
let refreshPromise: Promise<string> | null = null;

export const registerApiAuthHandlers = ({
  onAuthFailure,
  onTokenRefreshed,
}: {
  onAuthFailure: () => void;
  onTokenRefreshed: (token: string | null) => void;
}) => {
  authFailureHandler = onAuthFailure;
  tokenRefreshedHandler = onTokenRefreshed;
};

const clearStoredAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};

const handleAuthFailure = () => {
  clearStoredAuth();
  tokenRefreshedHandler?.(null);
  authFailureHandler?.();
};

const refreshAccessToken = async (): Promise<string> => {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  const response = await axios.post<{ success: boolean; token: string }>(
    `${BASE_URL}/auth/refresh-token`,
    { refreshToken },
    { headers: { 'Content-Type': 'application/json' } }
  );

  return response.data.token;
};

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token');
    if (token) {
      const headers = config.headers as Record<string, string>;
      headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig | undefined;
    const status = error.response?.status;

    if (!originalRequest || status !== 401 || originalRequest.skipAuthRefresh) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url ?? '';
    const isRefreshRequest = requestUrl.includes('/auth/refresh-token');
    const isPublicAuthRequest =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/forgot-password') ||
      requestUrl.includes('/auth/forgot-password/send-code') ||
      requestUrl.includes('/auth/send-reset-code') ||
      requestUrl.includes('/auth/verify-reset-code') ||
      requestUrl.includes('/auth/verify-otp') ||
      requestUrl.includes('/auth/forgot-password/verify-code') ||
      requestUrl.includes('/auth/verify-code') ||
      requestUrl.includes('/auth/verify-forgot-password-code') ||
      requestUrl.includes('/auth/reset-password') ||
      requestUrl.includes('/auth/update-forgot-password') ||
      requestUrl.includes('/auth/forgot-password/reset') ||
      requestUrl.includes('/auth/resetPassword');

    if (isPublicAuthRequest) {
      return Promise.reject(error);
    }

    if (isRefreshRequest || originalRequest._retry) {
      handleAuthFailure();
      return Promise.reject(error);
    }

    if (!localStorage.getItem('refreshToken')) {
      handleAuthFailure();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken()
          .then((newToken) => {
            localStorage.setItem('token', newToken);
            tokenRefreshedHandler?.(newToken);
            return newToken;
          })
          .catch((refreshError) => {
            handleAuthFailure();
            throw refreshError;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const newToken = await refreshPromise;
      const headers = (originalRequest.headers ?? {}) as Record<string, string>;
      headers.Authorization = `Bearer ${newToken}`;
      originalRequest.headers = headers;

      return api(originalRequest);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  }
);

export default api;
