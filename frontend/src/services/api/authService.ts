// ==============================================================================
// REAL API AUTH SERVICE IMPLEMENTATION
// ==============================================================================

import { IAuthService } from '../types';
import { User, ApiToken } from '../../types';
import { apiClient } from './client';

export class ApiAuthService implements IAuthService {
  async getCurrentUser(): Promise<User | null> {
    const token = apiClient.getToken();
    if (!token) return null;

    try {
      const user = await apiClient.get<User>('/auth/me/');
      return user;
    } catch (err) {
      apiClient.removeToken();
      return null;
    }
  }

  async login(email: string, pass: string, otp?: string): Promise<{ user: User; token: string }> {
    const response = await apiClient.post<any>('/auth/login/', {
      email,
      password: pass,
      otp,
    });

    if (response.mfa_required) {
      const err: any = new Error(response.message || 'MFA required');
      err.mfa_required = true;
      throw err;
    }

    apiClient.setToken(response.token);
    if (response.refresh) {
      localStorage.setItem('munashi_refresh_token', response.refresh);
    }
    return { user: response.user, token: response.token };
  }

  async register(email: string, pass: string, fullName: string): Promise<User> {
    const response = await apiClient.post<{ user: User; token: string; refresh: string }>('/auth/register/', {
      email,
      password: pass,
      fullName,
    });

    apiClient.setToken(response.token);
    localStorage.setItem('munashi_refresh_token', response.refresh);
    return response.user;
  }

  async logout(): Promise<void> {
    const refresh = localStorage.getItem('munashi_refresh_token');
    try {
      await apiClient.post('/auth/logout/', { refresh });
    } catch (err) {
      // Ignored during logout
    } finally {
      apiClient.removeToken();
      localStorage.removeItem('munashi_refresh_token');
      localStorage.removeItem('munashi_current_org_id');
    }
  }

  async verifyMfa(code: string): Promise<boolean> {
    try {
      const res = await apiClient.post<{ verified: boolean }>('/auth/mfa/verify/', { code });
      return !!res.verified;
    } catch {
      return false;
    }
  }

  async forgotPassword(email: string): Promise<boolean> {
    try {
      await apiClient.post('/auth/forgot-password/', { email });
      return true;
    } catch {
      return false;
    }
  }

  async resetPassword(token: string, pass: string): Promise<boolean> {
    try {
      await apiClient.post('/auth/reset-password/', { token, password: pass });
      return true;
    } catch {
      return false;
    }
  }

  async getApiTokens(): Promise<ApiToken[]> {
    return apiClient.get<ApiToken[]>('/auth/tokens/');
  }

  async createApiToken(name: string): Promise<ApiToken> {
    return apiClient.post<ApiToken>('/auth/tokens/', { name });
  }

  async revokeApiToken(id: string): Promise<void> {
    await apiClient.delete(`/auth/tokens/${id}/`);
  }
}

export const realAuthService = new ApiAuthService();
