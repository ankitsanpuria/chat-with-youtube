/**
 * Auth API – login, register, refresh token, change password.
 * Uses the base request from api-client (JWT set via setAuthToken in auth context).
 */

import type { LoginResponse, RefreshResponse, UserType } from '../types/api'
import { request } from './api-client'

export const authApi = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', { method: 'POST', body: { email, password } }),

  register: (body: {
    firstName: string
    middleName?: string
    lastName?: string
    userType?: UserType
    email: string
    password: string
    contactNumber?: string
    avatarUrl?: string
    username?: string
    status?: 'ACTIVE' | 'INACTIVE'
  }) =>
    request<{ status: string; message: string; id: string } & Record<string, unknown>>(
      '/auth/register',
      { method: 'POST', body }
    ),

  refreshAccessToken: (refreshToken: string, deviceId?: string) =>
    request<RefreshResponse>('/auth/refresh-access-token', {
      method: 'POST',
      body: { refreshToken },
      headers: deviceId ? { 'X-Device-Id': deviceId } : {},
    }),

  changePassword: (oldPassword: string, newPassword: string, confirmPassword: string) =>
    request<{ status: string }>('/auth/change-password', {
      method: 'PATCH',
      body: { oldPassword, newPassword, confirmPassword },
    }),
}
