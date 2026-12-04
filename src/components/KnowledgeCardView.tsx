import { useState } from 'react';
import { ChevronDown, ChevronUp, ClipboardCheck, Eye, EyeOff, Lightbulb, NotebookPen } from 'lucide-react';
import type { KnowledgeCard, MasteryState, StudyMode, Xiao8Question, Xiao8Result } from '../types';
import { CARD_PLAIN_GUIDES } from '../data/plainGuides';
import {
  formatDrawerTriggerLabel,
  getCardMatchMeta,
  sortByMatchDepth,
} from '../data/xiao8MatchMeta';
import { cleanEditorialTitle, RichLine } from './RichLine';
import { HistoryTimelineDiagram } from './HistoryTimelineDiagram';
import { PlainGuidePanel } from './PlainGuidePanel';
import { Xiao8QuestionCard } from './Xiao8QuestionCard';

interface KnowledgeCardViewProps {
  card: KnowledgeCard;
  mastery: MasteryState;
  note: string;
  studyMode: StudyMode;
  showPlainGuide: boolean;
  globalReveal: boolean;
  matchedQuestions?: Xiao8Question[];
  xiao8History?: Record<string, Xiao8Result>;
  onRecordXiao8?: (qid: string, res: Xiao8Result) => void;
  onSetMastery: (state: MasteryState) => void;
  onSaveNote: (text: string) => void;
  onJumpSection?: (section: string) => void;
}

export function KnowledgeCardView({
  card,
  mastery,
  note,
  studyMode,
  showPlainGuide,
  globalReveal,
  matchedQuestions = [],
  xiao8History = {},
  onRecordXiao8,
  onSetMastery,
  onSaveNote,
  onJumpSection,
}: KnowledgeCardViewProps) {
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [cardReveal, setCardReveal] = useState(false);
  const [clozeHintOpen, setClozeHintOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [origMnemonicOpen, setOrigMnemonicOpen] = useState(false);
  const [expandMinimalCard, setExpandMinimalCard] = useState(false);

  const guide = CARD_PLAIN_GUIDES[card.id];
  const toggleBlank = (key: string) => {
    setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isRevealedAll = globalReveal || cardReveal;

  // Separate clean core exam lines from original PDF eccentric homophone lines
  const coreLines = card.lines.filter((l) => l.kind !== 'mnemonic');
  const origMnemonicLines = card.lines.filter((l) => l.kind === 'mnemonic');

  const trapAndWarningLines = coreLines.filter(
    (l) => l.kind === 'trap' || l.kind === 'warning'
  );

  const displayedLines =
    studyMode === 'mnemonic' && !expandMinimalCard
      ? trapAndWarningLines
      : coreLines;

  return (
    <article
      id={`kp-${card.id}`}
      className={`kp-card ${mastery === 'mastered' ? 'is-mastered' : ''}`}
      data-subject={card.subject}
    >
      <header className="kp-card-head">
        <div className="kp-head-main">
          <h3 className="kp-title">{cleanEditorialTitle(card.title)}</h3>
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

      {/* Flagship Plain-Language Understanding Panel */}
      {guide && studyMode === 'color' && showPlainGuide && (
        <PlainGuidePanel guide={guide} />
      )}

      {guide && studyMode === 'mnemonic' && (
        <PlainGuidePanel guide={guide} minimal={!expandMinimalCard} />
      )}

      {guide && studyMode === 'cloze' && (clozeHintOpen || isRevealedAll) && (
        <PlainGuidePanel guide={guide} hintOnly={!isRevealedAll} />
      )}

      <div className={`kp-body ${card.hasDiagram ? 'is-wide' : ''}`}>
        {card.hasDiagram ? (
          <HistoryTimelineDiagram onSelectSection={onJumpSection} />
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

        {studyMode === 'mnemonic' && !card.hasDiagram && (
          <button
            type="button"
            className="foot-link-btn"
            style={{ marginTop: '4px', alignSelf: 'flex-start' }}
            onClick={() => setExpandMinimalCard((v) => !v)}
          >
            {expandMinimalCard ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            {expandMinimalCard ? '收起原文条款' : `展开全部 ${coreLines.length} 条原书要点`}
          </button>
        )}
      </div>

      {/* Subtle collapsible original PDF homophones (only if user wants to inspect) */}
      {origMnemonicLines.length > 0 && studyMode !== 'cloze' && (
        <div className="orig-mnemonic-wrap">
          <button
            type="button"
            className="foot-link-btn"
            onClick={() => setOrigMnemonicOpen((v) => !v)}
          >
            {origMnemonicOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {origMnemonicOpen ? '收起原书谐音速记' : '查看原书附带谐音速记'}
          </button>
          {origMnemonicOpen && (
            <div className="orig-mnemonic-box">
              {origMnemonicLines.map((ml, i) => (
                <p key={i} className="orig-mnemonic-line">
                  {ml.text.replace(/[✅🚁🏀🦋🔞👧🐔👶⚙️👨🍳💁🇷🇺🇺🇸🇨🇳]/gu, '').trim()}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      <footer className="kp-card-foot">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          {matchedQuestions.length > 0 && (() => {
            const { directCount, extendCount } = sortByMatchDepth(matchedQuestions, (qid) =>
              getCardMatchMeta(qid, card.id)
            );
            return (
              <button
                type="button"
                className={`foot-link-btn x8-trigger ${quizOpen ? 'is-open' : ''}`}
                onClick={() => setQuizOpen((v) => !v)}
              >
                <ClipboardCheck size={15} />
                {quizOpen
                  ? '收起 27肖八配对练习'
                  : formatDrawerTriggerLabel(directCount, extendCount)}
              </button>
            );
          })()}

          <button
            type="button"
            className={`foot-link-btn ${note.trim() ? 'has-note' : ''}`}
            onClick={() => setNoteOpen((v) => !v)}
          >
            <NotebookPen size={15} />
            {note.trim() ? '副主编批注（已记）' : '添加副主编批注'}
          </button>

          {studyMode === 'cloze' && guide && !isRevealedAll && (
            <button
              type="button"
              className={`foot-link-btn ${clozeHintOpen ? 'has-note' : ''}`}
              onClick={() => setClozeHintOpen((v) => !v)}
            >
              <Lightbulb size={15} />
              {clozeHintOpen ? '收起逻辑提示' : '卡壳？看大白话逻辑提示'}
            </button>
          )}
        </div>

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
            {isRevealedAll ? '重新遮盖本卡' : `翻开本卡全部答案`}
          </button>
        )}
      </footer>

      {quizOpen && matchedQuestions.length > 0 && onRecordXiao8 && (
        <div className="x8-drawer">
          {sortByMatchDepth(matchedQuestions, (qid) => getCardMatchMeta(qid, card.id)).sorted.map(
            (q) => (
              <Xiao8QuestionCard
                key={q.id}
                question={q}
                historyResult={xiao8History[q.id]}
                matchMeta={getCardMatchMeta(q.id, card.id)}
                onRecordResult={onRecordXiao8}
                compact={true}
              />
            )
          )}
        </div>
      )}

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
