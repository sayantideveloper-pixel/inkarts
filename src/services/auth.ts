import api from '../utils/api';
import type { AxiosError } from 'axios';

interface ApiAuthResponse {
  success: boolean;
  token: string;
  refreshToken: string;
  data: {
    user: {
      _id: string;
      name: string;
      email: string;
      phone?: string;
      role?: string;
      [key: string]: unknown;
    };
  };
}

interface ApiRefreshTokenResponse {
  success: boolean;
  token: string;
}

interface GenericApiResponse {
  success?: boolean;
  message?: string;
  token?: string;
  resetToken?: string;
  refreshToken?: string;
  data?: {
    token?: string;
    resetToken?: string;
    user?: Record<string, unknown>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
  [key: string]: unknown;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

/**
 * POST /auth/login
 * Calls the InkArt API and normalises the response.
 */
export const loginUser = async (
  email: string,
  password: string
): Promise<AuthResponse> => {
  const response = await api.post<ApiAuthResponse>('/auth/login', {
    email,
    password,
  });

  return normalizeAuthResponse(response.data);
};

/**
 * POST /auth/register
 * Creates a user and returns the same auth payload as login.
 */
export const registerUser = async (payload: {
  name: string;
  email: string;
  password: string;
  phone: string;
}): Promise<AuthResponse> => {
  const response = await api.post<ApiAuthResponse>('/auth/register', payload);
  return normalizeAuthResponse(response.data);
};

/**
 * POST /auth/logout (protected)
 */
export const logoutUser = async (): Promise<void> => {
  await api.post('/auth/logout');
};

/**
 * POST /auth/refresh-token
 */
export const refreshTokenUser = async (refreshToken: string): Promise<string> => {
  const response = await api.post<ApiRefreshTokenResponse>(
    '/auth/refresh-token',
    { refreshToken },
    { skipAuthRefresh: true }
  );
  return response.data.token;
};

/**
 * PATCH /auth/change-password (protected)
 */
export const changePasswordUser = async (
  currentPassword: string,
  newPassword: string
): Promise<AuthResponse> => {
  const response = await api.patch<ApiAuthResponse>('/auth/change-password', {
    currentPassword,
    newPassword,
  });

  return normalizeAuthResponse(response.data);
};

/**
 * Clears all auth-related keys from localStorage.
 */
export const clearAuthStorage = (): void => {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};

/**
 * POST /auth/forgot-password
 * Sends a six-digit code to the user's email.
 */
export const sendForgotPasswordCode = async (email: string): Promise<{ message: string }> => {
  const response = await tryAuthRequest<GenericApiResponse>(
    ['post'],
    [
      '/auth/forgot-password',
      '/auth/send-reset-code',
      '/auth/forgotPassword',
      '/auth/forgot-password/send-code',
    ],
    [{ email }]
  );

  return { message: response.message ?? 'Verification code sent to your email.' };
};

/**
 * POST /auth/verify-reset-code
 * Verifies the email + code before allowing password reset.
 */
export const verifyForgotPasswordCode = async (
  email: string,
  code: string
): Promise<{ message: string; resetToken?: string }> => {
  const response = await tryAuthRequest<GenericApiResponse>(
    ['post'],
    [
      '/auth/verify-reset-code',
      '/auth/verify-otp',
      '/auth/verify-forgot-password-code',
      '/auth/forgot-password/verify-code',
      '/auth/verify-code',
    ],
    [{ email, code }, { email, otp: code }, { email, resetCode: code }]
  );

  return {
    message: response.message ?? 'Code verified successfully.',
    resetToken: extractResetToken(response),
  };
};

/**
 * POST/PATCH /auth/reset-password
 * Resets password after successful code verification.
 */
export const resetForgotPassword = async (params: {
  email: string;
  code: string;
  newPassword: string;
  resetToken?: string;
}): Promise<{ message: string }> => {
  const { email, code, newPassword, resetToken } = params;

  const payloads: Array<Record<string, string>> = [
    { email, code, newPassword },
    { email, otp: code, newPassword },
    { email, resetCode: code, newPassword },
    { email, code, password: newPassword },
    { email, otp: code, password: newPassword },
  ];

  if (resetToken) {
    payloads.push(
      { email, code, newPassword, resetToken },
      { email, otp: code, newPassword, resetToken },
      { email, resetCode: code, newPassword, resetToken },
      { email, code, password: newPassword, resetToken },
      { email, otp: code, password: newPassword, resetToken }
    );
  }

  const response = await tryAuthRequest<GenericApiResponse>(
    ['post', 'patch'],
    [
      '/auth/reset-password',
      '/auth/update-forgot-password',
      '/auth/resetPassword',
      '/auth/forgot-password/reset',
    ],
    payloads
  );

  return { message: response.message ?? 'Password changed successfully.' };
};

const normalizeAuthResponse = (payload: ApiAuthResponse): AuthResponse => {
  const { token, refreshToken, data } = payload;

  return {
    accessToken: token,
    refreshToken,
    user: {
      ...data.user,
      id: data.user._id,
    },
  };
};

const extractResetToken = (payload: GenericApiResponse): string | undefined => {
  if (typeof payload.resetToken === 'string') return payload.resetToken;
  if (typeof payload.token === 'string') return payload.token;
  if (typeof payload.data?.resetToken === 'string') return payload.data.resetToken;
  if (typeof payload.data?.token === 'string') return payload.data.token;
  return undefined;
};

const requestByMethod = async <T>(
  method: 'post' | 'patch',
  path: string,
  payload: Record<string, unknown>
) => {
  if (method === 'post') {
    return api.post<T>(path, payload, { skipAuthRefresh: true });
  }

  return api.patch<T>(path, payload, { skipAuthRefresh: true });
};

const tryAuthRequest = async <T>(
  methods: Array<'post' | 'patch'>,
  paths: string[],
  payloads: Array<Record<string, unknown>>
): Promise<T> => {
  let lastError: unknown;

  for (const method of methods) {
    for (const path of paths) {
      for (const payload of payloads) {
        try {
          const response = await requestByMethod<T>(method, path, payload);
          return response.data;
        } catch (error) {
          const status = (error as AxiosError)?.response?.status;

          // Try next candidate only when endpoint/method mismatch.
          if (status === 400 || status === 404 || status === 405) {
            lastError = error;
            continue;
          }

          throw error;
        }
      }
    }
  }

  throw lastError ?? new Error('Forgot-password endpoint not found');
};
