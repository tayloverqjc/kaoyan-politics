import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  QrCode,
  RefreshCw,
  RotateCcw,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import type { KnowledgeDataset, StudyProgressData, SyncConfig, SyncStatus } from '../types';
import { buildPairingUrl, GITHUB_TOKEN_CREATE_URL } from '../utils/gistSync';

export type SettingsTab = 'sync' | 'backup';

interface SettingsModalProps {
  open: boolean;
  initialTab: SettingsTab;
  data: StudyProgressData;
  poem: KnowledgeDataset['meta']['poem'];
  syncConfig: SyncConfig | null;
  syncStatus: SyncStatus;
  syncError: string;
  onClose: () => void;
  onSetExamDate: (date: string) => void;
  onImportJson: (jsonText: string) => boolean;
  onReset: () => void;
  onConnectSync: (token: string) => Promise<{ ok: boolean; message: string }>;
  onSyncNow: () => Promise<boolean>;
  onDisconnectSync: () => void;
  onToggleAutoSync: () => void;
}

function formatSyncTime(ts?: number): string {
  if (!ts) return '尚未同步';
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 15) return '刚刚';
  if (diffSec < 60) return `${diffSec} 秒前`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm}`;
}

export function SettingsModal({
  open,
  initialTab,
  data,
  poem,
  syncConfig,
  syncStatus,
  syncError,
  onClose,
  onSetExamDate,
  onImportJson,
  onReset,
  onConnectSync,
  onSyncNow,
  onDisconnectSync,
  onToggleAutoSync,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [statusMsg, setStatusMsg] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [showQrPanel, setShowQrPanel] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setSyncFeedback(null);
      setStatusMsg('');
      setCopiedLink(false);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open || !showQrPanel || !syncConfig) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    const url = buildPairingUrl(syncConfig);
    QRCode.toDataURL(url, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#18181b', light: '#ffffff' },
    })
      .then((imgUrl) => {
        if (!cancelled) setQrDataUrl(imgUrl);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [open, showQrPanel, syncConfig]);

  if (!open) return null;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaoyan-politics-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('进度已导出为 JSON（含背诵、批注、会议与肖八刷题记录）。');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportJson(String(reader.result ?? ''));
      setStatusMsg(ok ? '学习进度、批注与肖八错题已成功合并恢复！' : '文件格式无效，请选择本网站导出的 JSON 文件。');
    };
    reader.readAsText(file);
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim() || syncStatus === 'syncing') return;
    setSyncFeedback(null);
    const res = await onConnectSync(tokenInput);
    if (res.ok) {
      setTokenInput('');
      setShowQrPanel(true);
      setSyncFeedback({ tone: 'ok', text: res.message });
    } else {
      setSyncFeedback({ tone: 'err', text: res.message });
    }
  };

  const handleManualSync = async () => {
    setSyncFeedback(null);
    const ok = await onSyncNow();
    if (ok) {
      setSyncFeedback({ tone: 'ok', text: '已完成云端双向合并，电脑和手机进度已对齐。' });
    }
  };

  const handleCopyPairLink = async () => {
    if (!syncConfig) return;
    const url = buildPairingUrl(syncConfig);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setSyncFeedback({ tone: 'err', text: '浏览器限制了自动复制，请直接使用手机扫描上方二维码。' });
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="跨设备云同步与冲刺设置"
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 className="section-h2">云同步与冲刺设置</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭设置">
            <X size={18} />
          </button>
        </div>

        <div className="segmented modal-tabs" role="tablist" aria-label="设置分区">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sync'}
            className={`segmented-item ${activeTab === 'sync' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('sync')}
          >
            <Cloud size={15} />
            电脑 ↔ 手机云同步
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'backup'}
            className={`segmented-item ${activeTab === 'backup' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('backup')}
          >
            <Download size={15} />
            倒计时与本地备份
          </button>
        </div>

        {activeTab === 'sync' && (
          <div className="sync-pane">
            {!syncConfig ? (
              <>
                <p className="sync-lead">
                  基于你自己的 <strong>GitHub 私有 Gist</strong> 自动双向同步背诵状态、副主编批注、会议和肖八刷题记录。电脑配好一次后，手机扫一下二维码即可绑定，零服务器且数据仅存于本人账号下。
                </p>

                <ol className="sync-steps">
                  <li>
                    <div className="sync-step-body">
                      <span className="sync-step-title">第 1 步：生成一个仅含 gist 权限的 Token</span>
                      <p className="sync-step-desc">
                        点击下方入口会自动勾好 <code>gist</code> 权限，滑到底部点绿色 <strong>Generate token</strong> 后复制生成的密钥即可。
                      </p>
                      <a
                        className="subtle-action sync-link-btn"
                        href={GITHUB_TOKEN_CREATE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink size={15} />
                        前往 GitHub 一键生成 Token（仅勾选 gist）
                      </a>
                    </div>
                  </li>
                  <li>
                    <form className="sync-step-body" onSubmit={handleConnect}>
                      <label className="sync-step-title" htmlFor="gh-sync-token-input">
                        第 2 步：粘贴 Token 并开启云同步
                      </label>
                      <div className="sync-input-row">
                        <div className="sync-token-wrap">
                          <input
                            id="gh-sync-token-input"
                            type={showToken ? 'text' : 'password'}
                            className="sync-token-input"
                            value={tokenInput}
                            onChange={(e) => setTokenInput(e.target.value)}
                            placeholder="粘贴 ghp_ 或 github_pat_ 开头的 Token"
                            autoComplete="off"
                            spellCheck={false}
                          />
                          <button
                            type="button"
                            className="sync-eye-btn"
                            onClick={() => setShowToken((v) => !v)}
                            aria-label={showToken ? '隐藏 Token' : '显示 Token'}
                          >
                            {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                        <button
                          type="submit"
                          className="primary-cta sync-connect-btn"
                          disabled={!tokenInput.trim() || syncStatus === 'syncing'}
                        >
                          {syncStatus === 'syncing' ? (
                            <>
                              <RefreshCw size={15} className="is-spinning" />
                              连接中…
                            </>
                          ) : (
                            '连接并开启同步'
                          )}
                        </button>
                      </div>
                    </form>
                  </li>
                </ol>
              </>
            ) : (
              <>
                <div className="sync-status-strip">
                  <div className="sync-status-main">
                    <span className={`sync-state-label is-${syncStatus}`}>
                      {syncStatus === 'syncing' && <RefreshCw size={14} className="is-spinning" />}
                      {syncStatus === 'synced' && <Check size={14} />}
                      {syncStatus === 'error' && <CloudOff size={14} />}
                      {syncStatus === 'syncing'
                        ? '正在云端合并…'
                        : syncStatus === 'error'
                          ? '同步遇到问题'
                          : '云同步已开启'}
                    </span>
                    <span className="sync-account-meta">
                      @{syncConfig.username || 'GitHub'} · 上次同步：{formatSyncTime(syncConfig.lastSyncedAt)}
                    </span>
                  </div>
                  <a
                    className="foot-link-btn"
                    href={`https://gist.github.com/${syncConfig.username}/${syncConfig.gistId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    查看私有 Gist
                    <ExternalLink size={13} />
                  </a>
                </div>

                <div className="sync-actions-row">
                  <button
                    type="button"
                    className="subtle-action is-active"
                    onClick={handleManualSync}
                    disabled={syncStatus === 'syncing'}
                  >
                    <RefreshCw size={15} className={syncStatus === 'syncing' ? 'is-spinning' : ''} />
                    立即同步
                  </button>
                  <button
                    type="button"
                    className={`subtle-action ${showQrPanel ? 'is-active' : ''}`}
                    onClick={() => setShowQrPanel((v) => !v)}
                  >
                    <QrCode size={15} />
                    {showQrPanel ? '收起手机配对码' : '手机扫码绑定'}
                  </button>
                  <button type="button" className="subtle-action" onClick={onToggleAutoSync}>
                    自动同步：{syncConfig.autoSync ? '已开启' : '已暂停'}
                  </button>
                  <button
                    type="button"
                    className="subtle-action"
                    onClick={() => {
                      if (window.confirm('解除本机云同步绑定后，本地学习进度仍会保留，云端 Gist 也不会被删除。确定解绑吗？')) {
                        setShowQrPanel(false);
                        onDisconnectSync();
                      }
                    }}
                  >
                    <Unlink size={15} />
                    解除绑定
                  </button>
                </div>

                {showQrPanel && (
                  <div className="sync-qr-box">
                    <div className="sync-qr-visual">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="手机扫码绑定云同步二维码"
                          width={184}
                          height={184}
                        />
                      ) : (
                        <div className="sync-qr-placeholder">正在本地生成二维码…</div>
                      )}
                    </div>
                    <div className="sync-qr-copy">
                      <h3>手机扫码，一步绑定同步</h3>
                      <p>
                        用手机系统相机或微信扫一扫打开链接，手机浏览器会自动写入同步配置并拉取电脑最新进度，之后两边切换页面自动合并。
                      </p>
                      <div className="sync-qr-actions">
                        <button type="button" className="subtle-action" onClick={handleCopyPairLink}>
                          {copiedLink ? <Check size={15} /> : <Copy size={15} />}
                          {copiedLink ? '已复制配对链接' : '复制配对链接（微信发给自己）'}
                        </button>
                      </div>
                      <p className="sync-security-note">
                        提示：二维码与链接在浏览器本地生成，内含同步凭证且仅通过 URL 锚点读取并立即清除，请仅限本人设备使用，切勿截图外传。
                      </p>
                    </div>
                  </div>
                )}

                <p className="sync-merge-hint">
                  合并机制：每张考点、批注、会议与肖八错题均按各自最后修改时间逐项合并；电脑与手机离线分别刷题后上线会自动合并，互不覆盖。亮暗主题保持各设备独立。
                </p>
              </>
            )}

            {(syncFeedback || syncError) && (
              <p
                className={`sync-msg ${
                  syncFeedback?.tone === 'ok' && !syncError ? 'is-ok' : 'is-err'
                }`}
              >
                {syncError || syncFeedback?.text}
              </p>
            )}
          </div>
        )}

        {activeTab === 'backup' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                设定考研初试日期（倒计时自动更新）
              </span>
              <input
                type="date"
                className="section-select"
                style={{ height: '42px', fontSize: 'var(--text-body)' }}
                value={data.examDate}
                onChange={(e) => onSetExamDate(e.target.value)}
              />
            </label>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingTop: '6px' }}>
              <button type="button" className="subtle-action" onClick={handleExport}>
                <Download size={15} />
                导出进度与批注
              </button>
              <button type="button" className="subtle-action" onClick={() => fileRef.current?.click()}>
                <Upload size={15} />
                导入进度合并
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={handleImport}
              />
              <button
                type="button"
                className="subtle-action"
                onClick={() => {
                  if (window.confirm('确定清空全部背诵进度、批注与肖八做题记录吗？此操作无法撤销。')) {
                    onReset();
                    setStatusMsg('已重置全部学习记录。');
                  }
                }}
              >
                <RotateCcw size={15} />
                重置进度
              </button>
            </div>

            {statusMsg && (
              <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--jade)', fontWeight: 600 }}>
                {statusMsg}
              </p>
            )}

            <div className="poem-block">
              <h3>
                {poem.title} · {poem.author}
              </h3>
              {poem.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
