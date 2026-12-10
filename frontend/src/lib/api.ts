export interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface ShortenedUrl {
  short_code: string;
  short_url: string;
  original_url: string;
  expires_at?: string | null;
  created_at: string;
}

export interface UrlItem {
  short_code: string;
  short_url: string;
  original_url: string;
  total_clicks: number;
  created_at: string;
  last_accessed_at: string | null;
  expires_at: string | null;
}

export interface UrlListResponse {
  items: UrlItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface UrlStatsResponse {
  short_code: string;
  short_url: string;
  original_url: string;
  total_clicks: number;
  created_at: string;
  last_accessed_at: string | null;
  expires_at?: string | null;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];

  constructor(
    status: number,
    code: string,
    message: string,
    details?: ApiErrorDetail[]
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`/api/v1${path}`, {
    ...options,
    headers,
    cache: 'no-store',
  });

  if (res.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // Non-JSON response
  }

  if (!res.ok) {
    const errBody =
      data && typeof data === 'object' && 'error' in data
        ? (data as {
            error?: {
              code?: string;
              message?: string;
              details?: ApiErrorDetail[];
            };
          }).error
        : undefined;

    throw new ApiClientError(
      res.status,
      errBody?.code || 'REQUEST_FAILED',
      errBody?.message || `Request failed with status ${res.status}`,
      errBody?.details
    );
  }

  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }) {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  me(token: string) {
    return request<{ user: User }>('/auth/me', { method: 'GET' }, token);
  },

  createUrl(
    payload: {
      original_url: string;
      custom_alias?: string;
      expires_at?: string | null;
    },
    token?: string | null
  ) {
    return request<ShortenedUrl>(
      '/urls',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  listUrls(
    params: { limit?: number; offset?: number; q?: string },
    token: string
  ) {
    const search = new URLSearchParams();
    if (params.limit !== undefined) search.set('limit', String(params.limit));
    if (params.offset !== undefined) search.set('offset', String(params.offset));
    if (params.q) search.set('q', params.q);
    const qs = search.toString();
    return request<UrlListResponse>(
      `/urls${qs ? `?${qs}` : ''}`,
      { method: 'GET' },
      token
    );
  },

  getUrlStats(code: string) {
    return request<UrlStatsResponse>(`/urls/${encodeURIComponent(code)}/stats`, {
      method: 'GET',
    });
  },

  deleteUrl(code: string, token: string) {
    return request<void>(
      `/urls/${encodeURIComponent(code)}`,
      { method: 'DELETE' },
      token
    );
  },
};
