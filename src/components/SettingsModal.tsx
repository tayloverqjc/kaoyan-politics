import { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import type { KnowledgeDataset, StudyProgressData } from '../types';

interface SettingsModalProps {
  open: boolean;
  data: StudyProgressData;
  poem: KnowledgeDataset['meta']['poem'];
  onClose: () => void;
  onSetExamDate: (date: string) => void;
  onImportJson: (jsonText: string) => boolean;
  onReset: () => void;
}

export function SettingsModal({
  open,
  data,
  poem,
  onClose,
  onSetExamDate,
  onImportJson,
  onReset,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState('');

  if (!open) return null;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaoyan-politics-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('进度已导出为 JSON，可在手机或另一台电脑导入同步。');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportJson(String(reader.result ?? ''));
      setStatusMsg(ok ? '学习进度与副主编批注已成功恢复！' : '文件格式无效，请选择本网站导出的 JSON 文件。');
    };
    reader.readAsText(file);
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="冲刺设置与备份">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 className="section-h2">冲刺倒计时与数据备份</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭设置">
            <X size={18} />
          </button>
        </div>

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
              导入进度恢复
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
                if (window.confirm('确定清空全部背诵进度与批注吗？此操作无法撤销。')) {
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
      </div>
    </div>
  );
}
