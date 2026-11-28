import { Lightbulb } from 'lucide-react';
import type { PlainGuide } from '../types';

interface PlainGuidePanelProps {
  guide?: PlainGuide;
  /** Compact mode shows only the plain explanation (no spoilers) while recalling cloze blanks */
  hintOnly?: boolean;
  /** Minimal mode shows only plain explanation + trapTip */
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
          大白话
        </span>
        <p className="plain-guide-text">{guide.analogy}</p>
      </div>

      {!minimal && !hintOnly && (
        <div className="plain-guide-row">
          <span className="plain-guide-label is-logic">怎么记</span>
          <p className="plain-guide-text">{guide.logic}</p>
        </div>
      )}

      {!hintOnly && guide.trapTip && (
        <div className="plain-guide-row">
          <span className="plain-guide-label is-trap">易错坑</span>
          <p className="plain-guide-text is-trap-text">{guide.trapTip}</p>
        </div>
      )}
    </div>
  );
}
