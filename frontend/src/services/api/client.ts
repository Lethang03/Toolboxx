// ==============================================================================
// MUNASHI TOOLBOX — REAL BACKEND API HTTP CLIENT
// ==============================================================================

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1';
let accessToken: string | null = null;
let refreshRequest: Promise<{ user?: any; token: string }> | null = null;

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${encodeURIComponent(name)}=`;
  const item = document.cookie.split('; ').find((part) => part.startsWith(prefix));
  return item ? decodeURIComponent(item.slice(prefix.length)) : null;
}

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export const apiClient = {
  getToken(): string | null {
    if (!accessToken && typeof window !== 'undefined') {
      accessToken = localStorage.getItem('munashi_access_token');
    }
    return accessToken;
  },

  setToken(token: string): void {
    accessToken = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('munashi_access_token', token);
    }
  },

  removeToken(): void {
    accessToken = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('munashi_access_token');
    }
  },

  async refreshSession(): Promise<{ user?: any; token: string }> {
    if (!refreshRequest) {
      const refreshCsrf = getCookie('csrftoken');
      refreshRequest = fetch(`${API_BASE_URL}/auth/token/refresh/`, {
        method: 'POST', credentials: 'include',
        headers: refreshCsrf ? { 'X-CSRFToken': refreshCsrf } : {},
      }).then(async (refreshResponse) => {
        if (!refreshResponse.ok) throw new ApiError('Session expired', refreshResponse.status);
        return refreshResponse.json() as Promise<{ token: string }>;
      }).finally(() => { refreshRequest = null; });
    }
    const session = await refreshRequest;
    this.setToken(session.token);
    return session;
  },

  async request<T>(endpoint: string, options: RequestInit = {}, allowRefresh = true): Promise<T> {
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };

    const method = (options.method || 'GET').toUpperCase();
    const csrf = getCookie('csrftoken');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && csrf && !headers['X-CSRFToken']) {
      headers['X-CSRFToken'] = csrf;
    }

    const token = this.getToken();
    if (token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const currentOrgId = localStorage.getItem('munashi_current_org_id');
    if (currentOrgId && !headers['X-Organization-Id']) {
      headers['X-Organization-Id'] = currentOrgId;
    }

    const response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });

    if (response.status === 401 && allowRefresh && !endpoint.includes('/auth/token/refresh/')) {
      try {
        await this.refreshSession();
        return this.request<T>(endpoint, options, false);
      } catch {
        this.removeToken();
      }
    }

    if (response.status === 204) {
      return {} as T;
    }

    let data: any;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      const errorMessage = data?.error || data?.detail || data?.message || `Request failed with status ${response.status}`;
      throw new ApiError(errorMessage, response.status, data);
    }

    return data as T;
  },

  get<T>(endpoint: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', headers });
  },

  post<T>(endpoint: string, body?: any, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
      headers,
    });
  },

  put<T>(endpoint: string, body?: any, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
      headers,
    });
  },

  delete<T>(endpoint: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', headers });
  },

  async upload<T>(endpoint: string, form: FormData): Promise<T> {
    const csrf = getCookie('csrftoken');
    const headers: Record<string, string> = {};
    const token = this.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (csrf) headers['X-CSRFToken'] = csrf;
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST', body: form, headers, credentials: 'include',
    });
    const data = await response.json();
    if (!response.ok) throw new ApiError(data?.error || 'Upload failed', response.status, data);
    return data as T;
  },
};

