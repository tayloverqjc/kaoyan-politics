import { Lightbulb } from 'lucide-react';
import type { PlainGuide } from '../types';

interface PlainGuidePanelProps {
  guide?: PlainGuide;
  /** Compact mode hides trapTip (used as an active-recall hint before revealing answers) */
  hintOnly?: boolean;
  /** Minimal mode shows only analogy + trapTip (for pre-exam rapid scan) */
  minimal?: boolean;
}

export function PlainGuidePanel({
  guide,
  hintOnly = false,
  minimal = false,
}: PlainGuidePanelProps) {
  if (!guide) return null;

  return (
    <div className={`plain-guide ${hintOnly ? 'is-hint' : ''}`}>
      <div className="plain-guide-row">
        <span className="plain-guide-label">
          <Lightbulb size={14} aria-hidden="true" />
          说人话
        </span>
        <p className="plain-guide-text">{guide.analogy}</p>
      </div>

      {!minimal && !hintOnly && (
        <div className="plain-guide-row">
          <span className="plain-guide-label is-logic">顺逻辑</span>
          <p className="plain-guide-text">{guide.logic}</p>
        </div>
      )}

      {!hintOnly && guide.trapTip && (
        <div className="plain-guide-row">
          <span className="plain-guide-label is-trap">防踩坑</span>
          <p className="plain-guide-text is-trap-text">{guide.trapTip}</p>
        </div>
      )}
    </div>
  );
}
