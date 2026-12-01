import type { AdminBootstrapPayload } from '../../game/adminTypes';

const ADMIN_TOKEN_KEY = 'slime_admin_token_v1';

export function getStoredAdminToken(): string | null {
  try {
    return window.sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string | null) {
  try {
    if (token) window.sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    else window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export async function adminLogin(params: {
  password?: string;
  walletToken?: string;
}): Promise<{ token: string; actor: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as { token?: string; actor?: string; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Admin login failed');
  }
  setStoredAdminToken(data.token);
  return { token: data.token, actor: data.actor || 'admin' };
}

export async function adminLogout(token: string | null): Promise<void> {
  if (token) {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  }
  setStoredAdminToken(null);
}

export async function fetchAdminBootstrap(token: string): Promise<AdminBootstrapPayload> {
  const res = await fetch('/api/admin/bootstrap', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json()) as AdminBootstrapPayload & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to load admin data');
  }
  return data;
}

export async function runAdminAction<T = Record<string, unknown>>(
  token: string,
  action: string,
  payload: Record<string, unknown> = {},
  featureId?: number,
): Promise<T> {
  const res = await fetch('/api/admin/action', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action, featureId, payload }),
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Action ${action} failed`);
  }
  return data;
}

export async function fetchSqlSchema(
  token: string,
): Promise<{ sql: string; filename: string }> {
  const res = await fetch('/api/admin/database/schema', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json()) as { sql?: string; filename?: string; error?: string };
  if (!res.ok || !data.sql) {
    throw new Error(data.error || 'Failed to load SQL schema');
  }
  return { sql: data.sql, filename: data.filename || '001_initial_schema.sql' };
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function toCsv(rows: Array<Record<string, unknown>>): string {
  if (rows.length === 0) return '';
  const headers = Array.from(
    rows.reduce((set, row) => {
      for (const k of Object.keys(row)) set.add(k);
      return set;
    }, new Set<string>()),
  );
  const escape = (val: unknown) => {
    const s = val == null ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
    return `"${s.replace(/"/g, '""')}"`;
  };
  return [
    headers.map(escape).join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
}
