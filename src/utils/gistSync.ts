import type { StudyProgressData, SyncConfig } from '../types';
import { computeSyncFingerprint, mergeProgress, toSyncedPayload } from './syncMerge';

export const SYNC_CONFIG_STORAGE_KEY = 'kaoyan-politics-sync-cfg-v1';
export const GIST_FILENAME = 'kaoyan-politics-progress.json';
export const GIST_DESCRIPTION = '27考研政治一页纸 · 跨设备学习进度云同步（自动维护，请勿删除）';
export const GITHUB_TOKEN_CREATE_URL =
  'https://github.com/settings/tokens/new?scopes=gist&description=' +
  encodeURIComponent('27考研政治一页纸云同步');

interface GistFilePayload {
  filename?: string;
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

interface GistApiResponse {
  id: string;
  html_url?: string;
  description?: string;
  files?: Record<string, GistFilePayload>;
}

export function loadSyncConfig(): SyncConfig | null {
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SyncConfig>;
    if (!parsed.token || !parsed.gistId) return null;
    return {
      token: parsed.token.trim(),
      gistId: parsed.gistId.trim(),
      username: parsed.username ?? '',
      autoSync: parsed.autoSync ?? true,
      lastSyncedAt: parsed.lastSyncedAt,
    };
  } catch {
    return null;
  }
}

export function saveSyncConfig(config: SyncConfig): void {
  try {
    localStorage.setItem(SYNC_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore restricted storage mode
  }
}

export function clearSyncConfig(): void {
  try {
    localStorage.removeItem(SYNC_CONFIG_STORAGE_KEY);
  } catch {
    // Ignore restricted storage mode
  }
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Generates a self-contained pairing URL using the URL hash (#pair=...) so credentials
 * are never sent to GitHub Pages or logged in server HTTP requests.
 */
export function buildPairingUrl(config: Pick<SyncConfig, 'token' | 'gistId' | 'username'>): string {
  const payload = JSON.stringify({
    v: 1,
    t: config.token,
    g: config.gistId,
    u: config.username || '',
  });
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#pair=${toBase64Url(payload)}`;
}

/**
 * Reads and immediately strips #pair=... from window.location.hash so credentials never linger in the URL bar.
 */
export function consumePairingFromUrl(): { token: string; gistId: string; username: string } | null {
  try {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#pair=')) return null;
    const raw = hash.slice('#pair='.length);
    // Strip hash immediately before decoding or making any network call
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    const parsed = JSON.parse(fromBase64Url(raw)) as { t?: string; g?: string; u?: string };
    if (!parsed.t || !parsed.g) return null;
    return {
      token: String(parsed.t).trim(),
      gistId: String(parsed.g).trim(),
      username: String(parsed.u ?? '').trim(),
    };
  } catch {
    return null;
  }
}

function ghHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token.trim()}`,
    Accept: 'application/vnd.github+json',
  };
}

function classifyHttpError(status: number, context: string): Error {
  if (status === 401) {
    return new Error('Token 无效或已过期，请检查是否完整复制。');
  }
  if (status === 403) {
    return new Error('GitHub 拒绝访问（可能未勾选 gist 权限或触发频率限制）。');
  }
  if (status === 404) {
    return new Error(
      context === 'gist'
        ? '未找到对应的云端 Gist（可能已被删除或 Token 缺少 gist 权限）。'
        : 'GitHub 接口未找到，请确认 Token 已勾选 gist 权限。'
    );
  }
  return new Error(`GitHub 同步请求失败（HTTP ${status}）。`);
}

async function ghFetch(url: string, token: string, init: RequestInit = {}, context = 'api'): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      cache: 'no-store',
      headers: {
        ...ghHeaders(token),
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new Error('无法连接 GitHub，请检查当前网络环境能否访问 api.github.com。');
  }
  if (!res.ok) {
    throw classifyHttpError(res.status, context);
  }
  return res;
}

export async function verifyGithubToken(token: string): Promise<{ username: string }> {
  const res = await ghFetch('https://api.github.com/user', token, { method: 'GET' }, 'user');
  const data = (await res.json()) as { login?: string };
  if (!data.login) {
    throw new Error('无法读取 GitHub 账号信息，请检查 Token。');
  }
  return { username: data.login };
}

async function parseGistRemoteProgress(gist: GistApiResponse, token: string): Promise<Partial<StudyProgressData> | null> {
  const file = gist.files?.[GIST_FILENAME];
  if (!file) return null;
  let content = file.content ?? '';
  if (file.truncated && file.raw_url) {
    const rawRes = await ghFetch(file.raw_url, token, { method: 'GET' }, 'gist');
    content = await rawRes.text();
  }
  if (!content.trim()) return null;
  try {
    const parsed = JSON.parse(content) as Partial<StudyProgressData>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export async function pullProgressFromGist(
  token: string,
  gistId: string
): Promise<Partial<StudyProgressData> | null> {
  const res = await ghFetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, token, { method: 'GET' }, 'gist');
  const gist = (await res.json()) as GistApiResponse;
  return parseGistRemoteProgress(gist, token);
}

export async function pushProgressToGist(
  token: string,
  gistId: string,
  data: StudyProgressData
): Promise<void> {
  const body = JSON.stringify({
    description: GIST_DESCRIPTION,
    files: {
      [GIST_FILENAME]: {
        content: JSON.stringify(toSyncedPayload(data), null, 2),
      },
    },
  });
  await ghFetch(
    `https://api.github.com/gists/${encodeURIComponent(gistId)}`,
    token,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body,
    },
    'gist'
  );
}

/**
 * Connects with a GitHub PAT: verifies identity, finds an existing Secret Gist
 * (or validates preferredGistId from QR pairing), or creates a new Secret Gist,
 * then merges & syncs immediately.
 */
export async function connectAndInitialSync(
  rawToken: string,
  localData: StudyProgressData,
  preferredGistId?: string
): Promise<{
  config: SyncConfig;
  merged: StudyProgressData;
  localChanged: boolean;
  createdNewGist: boolean;
}> {
  const token = rawToken.trim();
  if (!token) {
    throw new Error('请先粘贴 GitHub Personal Access Token。');
  }
  const { username } = await verifyGithubToken(token);

  let targetGistId = preferredGistId?.trim() || '';
  let remoteData: Partial<StudyProgressData> | null = null;
  let createdNewGist = false;

  if (targetGistId) {
    remoteData = await pullProgressFromGist(token, targetGistId);
  } else {
    // Auto-discover existing sync Gist under this account so reconnecting on a new PC reuses it
    const listRes = await ghFetch('https://api.github.com/gists?per_page=50', token, { method: 'GET' }, 'gist');
    const gists = (await listRes.json()) as GistApiResponse[];
    const existing = gists.find((g) => g.files && Object.prototype.hasOwnProperty.call(g.files, GIST_FILENAME));
    if (existing?.id) {
      targetGistId = existing.id;
      remoteData = await pullProgressFromGist(token, targetGistId);
    }
  }

  if (!targetGistId) {
    const createBody = JSON.stringify({
      description: GIST_DESCRIPTION,
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(toSyncedPayload(localData), null, 2),
        },
      },
    });
    const createRes = await ghFetch(
      'https://api.github.com/gists',
      token,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: createBody,
      },
      'gist'
    );
    const created = (await createRes.json()) as GistApiResponse;
    targetGistId = created.id;
    createdNewGist = true;
    const syncedAt = Date.now();
    return {
      config: {
        token,
        gistId: targetGistId,
        username,
        autoSync: true,
        lastSyncedAt: syncedAt,
      },
      merged: localData,
      localChanged: false,
      createdNewGist,
    };
  }

  const merged = mergeProgress(localData, remoteData);
  const localChanged = computeSyncFingerprint(merged) !== computeSyncFingerprint(localData);
  const remoteNeedsUpdate = computeSyncFingerprint(merged) !== computeSyncFingerprint(remoteData);

  if (remoteNeedsUpdate) {
    await pushProgressToGist(token, targetGistId, merged);
  }

  const syncedAt = Date.now();
  return {
    config: {
      token,
      gistId: targetGistId,
      username,
      autoSync: true,
      lastSyncedAt: syncedAt,
    },
    merged,
    localChanged,
    createdNewGist,
  };
}

/**
 * Full Pull-Merge-Push cycle: pulls latest cloud state, merges per-item timestamps
 * with local state, and pushes back only if cloud is behind.
 */
export async function syncWithGist(
  config: SyncConfig,
  localData: StudyProgressData
): Promise<{
  merged: StudyProgressData;
  localChanged: boolean;
  remoteUpdated: boolean;
  syncedAt: number;
}> {
  const remoteData = await pullProgressFromGist(config.token, config.gistId);
  const merged = mergeProgress(localData, remoteData);
  const localChanged = computeSyncFingerprint(merged) !== computeSyncFingerprint(localData);
  const remoteUpdated = computeSyncFingerprint(merged) !== computeSyncFingerprint(remoteData);

  if (remoteUpdated) {
    await pushProgressToGist(config.token, config.gistId, merged);
  }

  return {
    merged,
    localChanged,
    remoteUpdated,
    syncedAt: Date.now(),
  };
}
