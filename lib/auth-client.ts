'use client';

// Client-side auth helpers. The access token is kept in localStorage and sent as
// a Bearer header. (Refresh-cookie rotation is server-side; for the dev SPA we
// simply re-login when the short-lived token expires.)

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const TOKEN_KEY = 'luma_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_KEY);
}

export interface ApiError {
  status: number;
  message: string;
}

/** Authenticated fetch against the API. Throws { status, message } on non-2xx. */
export async function apiFetch<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) {
    const message =
      (data as { message?: string | string[] })?.message?.toString() ?? `Request failed (${res.status})`;
    throw { status: res.status, message } as ApiError;
  }
  return data as T;
}

export function oauthUrl(provider: 'google' | 'apple'): string {
  return `${API_URL}/auth/oauth/${provider}`;
}
