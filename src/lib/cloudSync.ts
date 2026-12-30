import type { UserState } from '../types';

const SESSION_KEY = 'speakslice_cloud_session_v1';

export interface CloudSession {
  token: string;
  username: string;
  lastSyncedAt?: number;
}

export function loadCloudSession(): CloudSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CloudSession;
    return parsed?.token && parsed?.username ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCloudSession(session: CloudSession | null): void {
  try {
    if (!session) localStorage.removeItem(SESSION_KEY);
    else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) ?? {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, { ...init, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function cloudRegister(username: string, password: string): Promise<CloudSession> {
  const data = await apiRequest<{ token: string; username: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  const session: CloudSession = { token: data.token, username: data.username };
  saveCloudSession(session);
  return session;
}

export async function cloudLogin(username: string, password: string): Promise<CloudSession> {
  const data = await apiRequest<{ token: string; username: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  const session: CloudSession = { token: data.token, username: data.username };
  saveCloudSession(session);
  return session;
}

export async function cloudLogout(token?: string): Promise<void> {
  if (token) {
    await apiRequest('/api/auth/logout', { method: 'POST' }, token).catch(() => {});
  }
  saveCloudSession(null);
}

export async function cloudPushState(token: string, state: UserState): Promise<number> {
  // Never upload personal OpenAI TTS API keys to Cloudflare D1
  const safeState: UserState = {
    ...state,
    settings: {
      ...state.settings,
      openAiApiKey: undefined,
    },
  };
  const data = await apiRequest<{ ok: boolean; updatedAt: number }>(
    '/api/state',
    { method: 'PUT', body: JSON.stringify({ state: safeState }) },
    token
  );
  return data.updatedAt;
}

export async function cloudPullState(
  token: string
): Promise<{ state: UserState | null; updatedAt: number | null }> {
  return apiRequest<{ state: UserState | null; updatedAt: number | null }>(
    '/api/state',
    { method: 'GET' },
    token
  );
}
