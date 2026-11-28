import { useState } from 'react';
import { ArrowUpRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { KnowledgeCard, Xiao8Question, Xiao8Result } from '../types';
import { cleanEditorialTitle } from './RichLine';

interface Xiao8QuestionCardProps {
  question: Xiao8Question;
  historyResult?: Xiao8Result;
  cardsById?: Map<number, KnowledgeCard>;
  onRecordResult: (qid: string, res: Xiao8Result) => void;
  onJumpCard?: (cardId: number) => void;
  compact?: boolean;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function Xiao8QuestionCard({
  question,
  historyResult,
  cardsById,
  onRecordResult,
  onJumpCard,
  compact = false,
}: Xiao8QuestionCardProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const isMulti = question.type === 'multi';
  const userAns = [...selected].sort().join('');
  const isCorrect = submitted && userAns === question.answer;

  const handleToggle = (letter: string) => {
    if (submitted) return;
    if (!isMulti) {
      setSelected([letter]);
      setSubmitted(true);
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
    const ans = [...selected].sort().join('');
    onRecordResult(question.id, ans === question.answer ? 'correct' : 'wrong');
  };

  const handleRedo = () => {
    setSelected([]);
    setSubmitted(false);
  };

  return (
    <div className={`x8-item ${compact ? 'is-compact' : ''}`}>
      <div className="x8-head">
        <span className="x8-source">
          27肖八 第 {question.set} 套 · 第 {question.num} 题 · {isMulti ? '多选题' : '单选题'}
        </span>
        {historyResult && !submitted && (
          <span className={`x8-hist ${historyResult === 'correct' ? 'is-ok' : 'is-err'}`}>
            {historyResult === 'correct' ? '上次做对' : '上次做错'}
          </span>
        )}
      </div>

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

          {question.analysis && (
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
