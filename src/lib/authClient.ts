import type { PlayerProfile, ServerAccountSummary } from '../types/game';

// Session Bearer token lives exclusively in memory (never localStorage or sessionStorage)
let inMemoryToken: string | null = null;

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function setAuthToken(token: string | null) {
  inMemoryToken = token && token.trim() ? token.trim() : null;
}

export function sanitizeDimensionCode(raw?: string | null): string {
  const cleaned = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
  return cleaned.length >= 2 ? cleaned : 'ETHERIA-PRIME';
}

export function generateRandomDimensionCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const a = letters[Math.floor(Math.random() * letters.length)];
  const b = letters[Math.floor(Math.random() * letters.length)];
  const c = letters[Math.floor(Math.random() * letters.length)];
  const n = Math.floor(100 + Math.random() * 899);
  return `DIM-${a}${b}${c}-${n}`;
}

export function resolveApiBase(customServerUrl?: string): string {
  if (typeof window === 'undefined') return '';
  const trimmed = (customServerUrl || '').trim().replace(/\/+$/, '');
  if (trimmed) {
    return trimmed.replace(/^ws/i, 'http');
  }
  const envUrl = String(import.meta.env.VITE_MULTIPLAYER_URL || '').trim().replace(/\/+$/, '');
  if (envUrl) {
    return envUrl.replace(/^ws/i, 'http');
  }
  const h = window.location.hostname.toLowerCase();
  const isStatic =
    !h ||
    h === 'itch.io' ||
    h.endsWith('.itch.io') ||
    h.endsWith('github.io') ||
    h.endsWith('pages.dev') ||
    h.endsWith('netlify.app') ||
    h.endsWith('vercel.app') ||
    h.endsWith('surge.sh');
  return isStatic ? '' : window.location.origin;
}

export interface AuthResponse {
  ok: boolean;
  error?: string;
  account?: ServerAccountSummary;
  profile?: Partial<PlayerProfile> | null;
}

async function callAuthApi(
  path: string,
  method: 'GET' | 'POST' | 'PUT',
  body?: unknown,
  customServerUrl?: string
): Promise<{ status: number; data: Record<string, unknown> }> {
  const base = resolveApiBase(customServerUrl);
  if (!base) {
    return { status: 0, data: { error: 'خادم الحسابات المباشر غير متاح على الاستضافة الثابتة.' } };
  }
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }
  return { status: res.status, data };
}

export async function registerServerAccount(params: {
  username: string;
  email?: string;
  password: string;
  dimensionCode?: string;
  profile?: PlayerProfile;
  customServerUrl?: string;
}): Promise<AuthResponse> {
  try {
    const { status, data } = await callAuthApi(
      '/api/auth/register',
      'POST',
      {
        username: params.username.trim(),
        email: params.email?.trim() || undefined,
        password: params.password,
        dimensionCode: params.dimensionCode ? sanitizeDimensionCode(params.dimensionCode) : 'ETHERIA-PRIME',
        profile: params.profile,
      },
      params.customServerUrl
    );
    if (status >= 200 && status < 300 && typeof data.token === 'string') {
      setAuthToken(data.token);
      return {
        ok: true,
        account: data.account as ServerAccountSummary,
        profile: (data.profile as Partial<PlayerProfile> | null) || null,
      };
    }
    return { ok: false, error: String(data.error || 'تعذر إنشاء الحساب على الخادم.') };
  } catch {
    return { ok: false, error: 'تعذر الاتصال بخادم الحسابات حالياً.' };
  }
}

export async function loginServerAccount(params: {
  identifier: string;
  password: string;
  dimensionCode?: string;
  customServerUrl?: string;
}): Promise<AuthResponse> {
  try {
    const { status, data } = await callAuthApi(
      '/api/auth/login',
      'POST',
      {
        identifier: params.identifier.trim(),
        password: params.password,
        dimensionCode: params.dimensionCode ? sanitizeDimensionCode(params.dimensionCode) : undefined,
      },
      params.customServerUrl
    );
    if (status >= 200 && status < 300 && typeof data.token === 'string') {
      setAuthToken(data.token);
      return {
        ok: true,
        account: data.account as ServerAccountSummary,
        profile: (data.profile as Partial<PlayerProfile> | null) || null,
      };
    }
    return { ok: false, error: String(data.error || 'بيانات الدخول غير صحيحة.') };
  } catch {
    return { ok: false, error: 'تعذر الاتصال بخادم الحسابات حالياً.' };
  }
}

export async function syncCloudProfileToServer(
  profile: PlayerProfile,
  dimensionCode?: string,
  customServerUrl?: string
): Promise<{ ok: boolean; error?: string; account?: ServerAccountSummary }> {
  if (!inMemoryToken) {
    return { ok: false, error: 'يرجى تسجيل الدخول أو إنشاء حساب أولاً.' };
  }
  try {
    const { status, data } = await callAuthApi(
      '/api/cloud-save',
      'PUT',
      {
        profile,
        dimensionCode: dimensionCode ? sanitizeDimensionCode(dimensionCode) : undefined,
      },
      customServerUrl
    );
    if (status >= 200 && status < 300) {
      return { ok: true, account: data.account as ServerAccountSummary | undefined };
    }
    if (status === 401) setAuthToken(null);
    return { ok: false, error: String(data.error || 'فشل حفظ النسخة السحابية.') };
  } catch {
    return { ok: false, error: 'تعذر الوصول إلى خادم الحفظ السحابي.' };
  }
}

export async function loadCloudProfileFromServer(customServerUrl?: string): Promise<AuthResponse> {
  if (!inMemoryToken) {
    return { ok: false, error: 'يرجى تسجيل الدخول أولاً.' };
  }
  try {
    const { status, data } = await callAuthApi('/api/cloud-save', 'GET', undefined, customServerUrl);
    if (status >= 200 && status < 300) {
      return {
        ok: true,
        account: data.account as ServerAccountSummary,
        profile: (data.profile as Partial<PlayerProfile> | null) || null,
      };
    }
    if (status === 401) setAuthToken(null);
    return { ok: false, error: String(data.error || 'تعذر تحميل الحفظ السحابي.') };
  } catch {
    return { ok: false, error: 'تعذر الوصول إلى خادم الحفظ السحابي.' };
  }
}

export async function updateServerDimensionCode(
  dimensionCode: string,
  customServerUrl?: string
): Promise<{ ok: boolean; account?: ServerAccountSummary; error?: string }> {
  const clean = sanitizeDimensionCode(dimensionCode);
  if (!inMemoryToken) {
    return { ok: true };
  }
  try {
    const { status, data } = await callAuthApi(
      '/api/auth/dimension',
      'PUT',
      { dimensionCode: clean },
      customServerUrl
    );
    if (status >= 200 && status < 300) {
      return { ok: true, account: data.account as ServerAccountSummary };
    }
    return { ok: false, error: String(data.error || 'تعذر تحديث كود البُعد.') };
  } catch {
    return { ok: false, error: 'تعذر تحديث كود البُعد.' };
  }
}

export async function logoutServerAccount(customServerUrl?: string): Promise<void> {
  if (inMemoryToken) {
    try {
      await callAuthApi('/api/auth/logout', 'POST', {}, customServerUrl);
    } catch {
      // ignore network error during logout
    }
  }
  setAuthToken(null);
}

export async function fetchServerClock(
  customServerUrl?: string
): Promise<{ ok: boolean; serverDateKey?: string }> {
  try {
    const { status, data } = await callAuthApi('/api/health', 'GET', undefined, customServerUrl);
    if (status >= 200 && status < 300 && typeof data.serverDateKey === 'string') {
      return { ok: true, serverDateKey: data.serverDateKey };
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}
