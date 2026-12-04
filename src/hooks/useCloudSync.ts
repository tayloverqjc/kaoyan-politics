import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { StudyProgressData, SyncConfig, SyncStatus } from '../types';
import {
  clearSyncConfig,
  connectAndInitialSync,
  consumePairingFromUrl,
  loadSyncConfig,
  saveSyncConfig,
  syncWithGist,
} from '../utils/gistSync';
import { computeSyncFingerprint } from '../utils/syncMerge';

interface UseCloudSyncOptions {
  data: StudyProgressData;
  onApplyMerged: (merged: StudyProgressData) => void;
}

const AUTO_PUSH_DEBOUNCE_MS = 1800;
const VISIBILITY_PULL_COOLDOWN_MS = 15000;

export function useCloudSync({ data, onApplyMerged }: UseCloudSyncOptions) {
  const [config, setConfig] = useState<SyncConfig | null>(loadSyncConfig);
  const [status, setStatus] = useState<SyncStatus>(() => (loadSyncConfig() ? 'synced' : 'idle'));
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  const latestDataRef = useRef<StudyProgressData>(data);
  latestDataRef.current = data;

  const configRef = useRef<SyncConfig | null>(config);
  configRef.current = config;

  const inFlightRef = useRef(false);
  const pendingResyncRef = useRef(false);
  const lastSyncAttemptAtRef = useRef(0);

  const fingerprint = useMemo(() => computeSyncFingerprint(data), [data]);
  const lastSyncedFingerprintRef = useRef<string>(fingerprint);

  const runSync = useCallback(
    async (explicitConfig?: SyncConfig): Promise<boolean> => {
      const activeCfg = explicitConfig ?? configRef.current;
      if (!activeCfg) return false;

      if (inFlightRef.current) {
        pendingResyncRef.current = true;
        return false;
      }

      inFlightRef.current = true;
      lastSyncAttemptAtRef.current = Date.now();
      setStatus('syncing');
      setErrorMsg('');

      try {
        const result = await syncWithGist(activeCfg, latestDataRef.current);
        lastSyncedFingerprintRef.current = computeSyncFingerprint(result.merged);
        if (result.localChanged) {
          onApplyMerged(result.merged);
        }
        const updatedCfg: SyncConfig = {
          ...activeCfg,
          lastSyncedAt: result.syncedAt,
        };
        configRef.current = updatedCfg;
        setConfig(updatedCfg);
        saveSyncConfig(updatedCfg);
        setStatus('synced');
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '云端同步失败，请稍后重试。';
        setStatus('error');
        setErrorMsg(msg);
        return false;
      } finally {
        inFlightRef.current = false;
        if (pendingResyncRef.current) {
          pendingResyncRef.current = false;
          // Run one clean follow-up sync if edits happened while request was in flight
          void runSync(configRef.current ?? undefined);
        }
      }
    },
    [onApplyMerged]
  );

  const connect = useCallback(
    async (token: string, preferredGistId?: string): Promise<{ ok: boolean; message: string }> => {
      if (inFlightRef.current) {
        return { ok: false, message: '正在同步中，请稍候…' };
      }
      inFlightRef.current = true;
      setStatus('syncing');
      setErrorMsg('');

      try {
        const res = await connectAndInitialSync(token, latestDataRef.current, preferredGistId);
        lastSyncedFingerprintRef.current = computeSyncFingerprint(res.merged);
        if (res.localChanged) {
          onApplyMerged(res.merged);
        }
        configRef.current = res.config;
        setConfig(res.config);
        saveSyncConfig(res.config);
        setStatus('synced');
        const msg = res.createdNewGist
          ? `已连接 @${res.config.username} 并新建私有云端存档，手机扫码即可同步！`
          : `已连接 @${res.config.username} 并完成云端双向合并！`;
        return { ok: true, message: msg };
      } catch (err) {
        const msg = err instanceof Error ? err.message : '连接 GitHub 失败。';
        setStatus('error');
        setErrorMsg(msg);
        return { ok: false, message: msg };
      } finally {
        inFlightRef.current = false;
      }
    },
    [onApplyMerged]
  );

  const disconnect = useCallback(() => {
    clearSyncConfig();
    configRef.current = null;
    setConfig(null);
    setStatus('idle');
    setErrorMsg('');
    setNoticeMsg('');
  }, []);

  const toggleAutoSync = useCallback(() => {
    setConfig((prev) => {
      if (!prev) return prev;
      const next = { ...prev, autoSync: !prev.autoSync };
      configRef.current = next;
      saveSyncConfig(next);
      return next;
    });
  }, []);

  const clearNotice = useCallback(() => setNoticeMsg(''), []);

  // 1. Mount effect: detect #pair=... QR pairing link OR perform initial pull-merge
  useEffect(() => {
    const paired = consumePairingFromUrl();
    if (paired) {
      void (async () => {
        const res = await connect(paired.token, paired.gistId);
        if (res.ok) {
          setNoticeMsg(`扫码配对成功：${res.message}`);
        } else {
          setNoticeMsg(`扫码配对失败：${res.message}`);
        }
      })();
      return;
    }

    const saved = configRef.current;
    if (saved && saved.autoSync) {
      void runSync(saved);
    }
    // Run strictly once on initial page load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Debounced auto-sync whenever synced progress fields change locally
  useEffect(() => {
    if (!config || !config.autoSync) return;
    if (fingerprint === lastSyncedFingerprintRef.current) return;

    const timer = window.setTimeout(() => {
      void runSync();
    }, AUTO_PUSH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [fingerprint, config, runSync]);

  // 3. Auto-pull when returning to tab (e.g. picking up phone) or regaining internet
  useEffect(() => {
    if (!config || !config.autoSync) return;

    const maybePull = () => {
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - lastSyncAttemptAtRef.current < VISIBILITY_PULL_COOLDOWN_MS) return;
      void runSync();
    };

    const handleOnline = () => {
      void runSync();
    };

    document.addEventListener('visibilitychange', maybePull);
    window.addEventListener('focus', maybePull);
    window.addEventListener('online', handleOnline);
    return () => {
      document.removeEventListener('visibilitychange', maybePull);
      window.removeEventListener('focus', maybePull);
      window.removeEventListener('online', handleOnline);
    };
  }, [config, runSync]);

  return {
    config,
    status,
    errorMsg,
    noticeMsg,
    connect,
    syncNow: () => runSync(),
    disconnect,
    toggleAutoSync,
    clearNotice,
  };
}
