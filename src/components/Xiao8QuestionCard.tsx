import { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  BookPlus,
  CheckCircle2,
  FileText,
  Lightbulb,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { KnowledgeCard, Xiao8LinkMeta, Xiao8Question, Xiao8Result } from '../types';
import { XIAO8_PLAIN_GUIDES } from '../data/xiao8Guides';
import { cleanEditorialTitle } from './RichLine';

interface Xiao8QuestionCardProps {
  question: Xiao8Question;
  historyResult?: Xiao8Result;
  cardsById?: Map<number, KnowledgeCard>;
  matchMeta?: Xiao8LinkMeta;
  onRecordResult: (qid: string, res: Xiao8Result) => void;
  onJumpCard?: (cardId: number) => void;
  compact?: boolean;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;
type DetailView = 'none' | 'plain' | 'official';

export function Xiao8QuestionCard({
  question,
  historyResult,
  cardsById,
  matchMeta,
  onRecordResult,
  onJumpCard,
  compact = false,
}: Xiao8QuestionCardProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [detailView, setDetailView] = useState<DetailView>('none');

  const isMulti = question.type === 'multi';
  const userAns = [...selected].sort().join('');
  const isCorrect = submitted && userAns === question.answer;
  const plainGuide = XIAO8_PLAIN_GUIDES[question.id];

  const handleToggle = (letter: string) => {
    if (submitted) return;
    if (!isMulti) {
      setSelected([letter]);
      setSubmitted(true);
      setDetailView('none');
      onRecordResult(question.id, letter === question.answer ? 'correct' : 'wrong');
    } else {
      setSelected((prev) =>
        prev.includes(letter) ? prev.filter((x) => x !== letter) : [...prev, letter]
      );
    }
  };

  const handleSubmitMulti = () => {
    if (submitted || selected.length === 0) return;
    setSubmitted(true);
    setDetailView('none');
    const ans = [...selected].sort().join('');
    onRecordResult(question.id, ans === question.answer ? 'correct' : 'wrong');
  };

  const handleRedo = () => {
    setSelected([]);
    setSubmitted(false);
    setDetailView('none');
  };

  const toggleDetail = (target: 'plain' | 'official') => {
    setDetailView((prev) => (prev === target ? 'none' : target));
  };

  return (
    <div className={`x8-item ${compact ? 'is-compact' : ''}`}>
      <div className="x8-head">
        <div className="x8-head-left">
          <span className="x8-source">
            27肖八 第 {question.set} 套 · 第 {question.num} 题 · {isMulti ? '多选题' : '单选题'}
          </span>
          {matchMeta && (
            <span className={`x8-depth-tag ${matchMeta.depth === 'direct' ? 'is-direct' : 'is-extend'}`}>
              {matchMeta.depth === 'direct' ? '考点直推' : '拓展排雷'}
            </span>
          )}
        </div>
        {historyResult && !submitted && (
          <span className={`x8-hist ${historyResult === 'correct' ? 'is-ok' : 'is-err'}`}>
            {historyResult === 'correct' ? '上次做对' : '上次做错'}
          </span>
        )}
      </div>

      {compact && !submitted && matchMeta?.depth === 'extend' && matchMeta.preHint && (
        <p className="x8-pre-hint">
          <strong>拓展排雷提示：</strong>
          {matchMeta.preHint}
        </p>
      )}

      <p className="x8-stem">{question.stem}</p>

      <div className="x8-options">
        {LETTERS.map((letter) => {
          const isPicked = selected.includes(letter);
          const isAnsLetter = question.answer.includes(letter);
          let cls = '';
          if (submitted) {
            if (isAnsLetter) cls = 'is-correct';
            else if (isPicked && !isAnsLetter) cls = 'is-wrong';
          } else if (isPicked) {
            cls = 'is-picked';
          }

          return (
            <button
              key={letter}
              type="button"
              disabled={submitted}
              className={`x8-opt ${cls}`}
              onClick={() => handleToggle(letter)}
            >
              <span className="x8-opt-letter">{letter}</span>
              <span className="x8-opt-text">{question.options[letter]}</span>
            </button>
          );
        })}
      </div>

      {isMulti && !submitted && (
        <div className="x8-actions">
          <button
            type="button"
            className="primary-cta"
            style={{ height: '38px', fontSize: 'var(--text-sm)', padding: '0 16px' }}
            disabled={selected.length === 0}
            onClick={handleSubmitMulti}
          >
            核对多选答案（已选 {selected.length ? [...selected].sort().join('') : '无'}）
          </button>
        </div>
      )}

      {submitted && (
        <div className="x8-feedback">
          <div className="x8-feedback-head">
            <span className={`x8-verdict ${isCorrect ? 'is-ok' : 'is-err'}`}>
              {isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
              {isCorrect
                ? `回答正确！答案：${question.answer}`
                : `回答有误（你的选择：${userAns || '未选'}，正确答案：${question.answer}）`}
            </span>
            <button type="button" className="foot-link-btn" onClick={handleRedo}>
              <RotateCcw size={14} />
              重做此题
            </button>
          </div>

          {plainGuide && (
            <div className="x8-memory-block">
              <span className="x8-memory-label">
                <Lightbulb size={14} />
                优先记忆
              </span>
              <p className="x8-memory-text">{plainGuide.memory}</p>
            </div>
          )}

          {matchMeta?.depth === 'extend' && matchMeta.gapPatch && (
            <div className="x8-gap-patch">
              <span className="x8-gap-label">
                <BookPlus size={14} />
                一页纸补盲
              </span>
              <p className="x8-gap-text">{matchMeta.gapPatch}</p>
            </div>
          )}

          <div className="x8-detail-bar" role="group" aria-label="查看详细解析">
            {plainGuide && (
              <button
                type="button"
                className={`x8-detail-btn ${detailView === 'plain' ? 'is-active' : ''}`}
                aria-expanded={detailView === 'plain'}
                onClick={() => toggleDetail('plain')}
              >
                <BookOpen size={14} />
                {detailView === 'plain' ? '收起大白话解析' : '查看大白话解析'}
              </button>
            )}
            {question.analysis && (
              <button
                type="button"
                className={`x8-detail-btn ${detailView === 'official' ? 'is-active' : ''}`}
                aria-expanded={detailView === 'official'}
                onClick={() => toggleDetail('official')}
              >
                <FileText size={14} />
                {detailView === 'official' ? '收起官方解析' : '查看官方解析'}
              </button>
            )}
          </div>

          {detailView === 'plain' && plainGuide && (
            <div className="x8-plain-panel">
              <p className="x8-plain-explain">
                <strong>大白话讲透：</strong>
                {plainGuide.explain}
              </p>
              <ul className="x8-opt-breakdown">
                {LETTERS.map((letter) => {
                  const ok = question.answer.includes(letter);
                  return (
                    <li key={letter} className="x8-opt-row">
                      <span className={`x8-opt-tag ${ok ? 'is-ok' : 'is-trap'}`}>
                        {letter} {ok ? '正确' : '排除'}
                      </span>
                      <span>{plainGuide.options[letter]}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {detailView === 'official' && question.analysis && (
            <p className="x8-analysis">
              <strong>官方解析：</strong>
              {question.analysis}
            </p>
          )}

          {!compact && cardsById && onJumpCard && question.cardIds.length > 0 && (
            <div className="x8-links">
              {question.cardIds.map((cid) => {
                const c = cardsById.get(cid);
                if (!c) return null;
                return (
                  <button
                    key={cid}
                    type="button"
                    className="foot-link-btn has-note"
                    onClick={() => onJumpCard(cid)}
                  >
                    复盘一页纸 · 知识点 {c.code} {cleanEditorialTitle(c.title)}
                    <ArrowUpRight size={14} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
