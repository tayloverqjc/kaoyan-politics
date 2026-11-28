import { useState } from 'react';
import { Eye, EyeOff, NotebookPen } from 'lucide-react';
import type { KnowledgeCard, MasteryState, StudyMode } from '../types';
import { RichLine } from './RichLine';
import { HistoryTimelineDiagram } from './HistoryTimelineDiagram';

interface KnowledgeCardViewProps {
  card: KnowledgeCard;
  mastery: MasteryState;
  note: string;
  studyMode: StudyMode;
  globalReveal: boolean;
  onSetMastery: (state: MasteryState) => void;
  onSaveNote: (text: string) => void;
  onJumpSection?: (section: string) => void;
}

export function KnowledgeCardView({
  card,
  mastery,
  note,
  studyMode,
  globalReveal,
  onSetMastery,
  onSaveNote,
  onJumpSection,
}: KnowledgeCardViewProps) {
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [cardReveal, setCardReveal] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [expandMnemonicCard, setExpandMnemonicCard] = useState(false);

  const toggleBlank = (key: string) => {
    setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isRevealedAll = globalReveal || cardReveal;

  const displayedLines =
    studyMode === 'mnemonic' && !expandMnemonicCard
      ? card.lines.filter(
          (l) =>
            l.kind === 'mnemonic' ||
            l.kind === 'trap' ||
            l.kind === 'warning' ||
            l.kind === 'rhyme' ||
            l.text.includes('✅')
        )
      : card.lines;

  const showingFallback =
    studyMode === 'mnemonic' && !expandMnemonicCard && displayedLines.length === 0 && !card.hasDiagram;

  return (
    <article
      id={`kp-${card.id}`}
      className={`kp-card ${mastery === 'mastered' ? 'is-mastered' : ''}`}
      data-subject={card.subject}
    >
      <header className="kp-card-head">
        <div className="kp-head-main">
          <h3 className="kp-title">{card.title}</h3>
          <p className="kp-meta-line">
            知识点 {card.code} · <span className="subj-accent">{card.subject}</span> · {card.section} · 第 {card.sprintDay} 天 · 原书 P{card.pdfPages.join('/')}
          </p>
        </div>

        <div className="kp-head-controls">
          <div className="mastery-switch" role="group" aria-label={`知识点 ${card.code} 掌握程度`}>
            <button
              type="button"
              className={`mastery-opt ${mastery === 'unseen' ? 'is-unseen' : ''}`}
              onClick={() => onSetMastery('unseen')}
            >
              未背
            </button>
            <button
              type="button"
              className={`mastery-opt ${mastery === 'fuzzy' ? 'is-fuzzy' : ''}`}
              onClick={() => onSetMastery('fuzzy')}
            >
              模糊
            </button>
            <button
              type="button"
              className={`mastery-opt ${mastery === 'mastered' ? 'is-mastered' : ''}`}
              onClick={() => onSetMastery('mastered')}
            >
              已斩
            </button>
          </div>
        </div>
      </header>

      <div className={`kp-body ${card.hasDiagram ? 'is-wide' : ''}`}>
        {card.hasDiagram ? (
          <HistoryTimelineDiagram onSelectSection={onJumpSection} />
        ) : showingFallback ? (
          <>
            {card.lines.slice(0, 3).map((line, idx) => (
              <RichLine
                key={`${card.id}-fb-${idx}`}
                line={line}
                lineKey={`${card.id}-fb-${idx}`}
                studyMode="color"
                revealAll={true}
                revealedKeys={revealedKeys}
                onToggleBlank={toggleBlank}
              />
            ))}
            {card.lines.length > 3 && (
              <button
                type="button"
                className="foot-link-btn"
                onClick={() => setExpandMnemonicCard(true)}
              >
                展开全部 {card.lines.length} 条原彩要点
              </button>
            )}
          </>
        ) : (
          displayedLines.map((line, idx) => (
            <RichLine
              key={`${card.id}-l-${idx}`}
              line={line}
              lineKey={`${card.id}-l-${idx}`}
              studyMode={studyMode === 'mnemonic' ? 'color' : studyMode}
              revealAll={isRevealedAll}
              revealedKeys={revealedKeys}
              onToggleBlank={toggleBlank}
            />
          ))
        )}

        {studyMode === 'mnemonic' && !card.hasDiagram && !showingFallback && displayedLines.length < card.lines.length && (
          <button
            type="button"
            className="foot-link-btn"
            onClick={() => setExpandMnemonicCard((v) => !v)}
          >
            {expandMnemonicCard ? '收起至口诀与避坑摘要' : `展开完整原文（共 ${card.lines.length} 条）`}
          </button>
        )}
      </div>

      <footer className="kp-card-foot">
        <button
          type="button"
          className={`foot-link-btn ${note.trim() ? 'has-note' : ''}`}
          onClick={() => setNoteOpen((v) => !v)}
        >
          <NotebookPen size={15} />
          {note.trim() ? '副主编批注（已记）' : '添加副主编批注'}
        </button>

        {studyMode === 'cloze' && card.clozeCount > 0 && (
          <button
            type="button"
            className="foot-link-btn"
            onClick={() => {
              setCardReveal((v) => !v);
              setRevealedKeys({});
            }}
          >
            {isRevealedAll ? <EyeOff size={15} /> : <Eye size={15} />}
            {isRevealedAll ? '重新遮盖本卡' : `显示本卡全部 ${card.clozeCount} 处挖空`}
          </button>
        )}
      </footer>

      {noteOpen && (
        <div className="note-drawer">
          <textarea
            className="note-textarea"
            value={note}
            onChange={(e) => onSaveNote(e.target.value)}
            placeholder="记下肖1000/肖八/肖四刷到的易错坑、自己的记忆联想……（自动保存在本地浏览器）"
          />
        </div>
      )}
    </article>
  );
}
