import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Lightbulb, RotateCcw, Shuffle } from 'lucide-react';
import type { KnowledgeCard, MasteryState } from '../types';
import { CARD_PLAIN_GUIDES } from '../data/plainGuides';
import { cleanEditorialTitle, RichLine } from './RichLine';
import { HistoryTimelineDiagram } from './HistoryTimelineDiagram';
import { PlainGuidePanel } from './PlainGuidePanel';

type DeckScope = 'day' | 'fuzzy' | 'unseen' | 'meetings' | '马原' | '史纲' | '其他' | 'all';

interface FlashcardDeckProps {
  cards: KnowledgeCard[];
  currentDay: number;
  mastery: Record<number, MasteryState>;
  initialScope?: DeckScope;
  onSetMastery: (cardId: number, state: MasteryState) => void;
}

export function FlashcardDeck({
  cards,
  currentDay,
  mastery,
  initialScope = 'day',
  onSetMastery,
}: FlashcardDeckProps) {
  const [scope, setScope] = useState<DeckScope>(initialScope);
  const [queue, setQueue] = useState<number[]>([]);
  const [cursor, setCursor] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [sessionDone, setSessionDone] = useState({ mastered: 0, fuzzy: 0 });
  const [blankReveals, setBlankReveals] = useState<Record<string, boolean>>({});

  const scopedIds = useMemo(() => {
    let list: KnowledgeCard[];
    switch (scope) {
      case 'day':
        list = cards.filter((c) => c.sprintDay === currentDay);
        break;
      case 'fuzzy':
        list = cards.filter((c) => mastery[c.id] === 'fuzzy');
        break;
      case 'unseen':
        list = cards.filter((c) => !mastery[c.id] || mastery[c.id] === 'unseen');
        break;
      case 'meetings':
        list = cards.filter((c) => c.id >= 91 && c.id <= 94);
        break;
      case '马原':
      case '史纲':
      case '其他':
        list = cards.filter((c) => c.subject === scope);
        break;
      default:
        list = cards;
    }
    return list.map((c) => c.id);
  }, [cards, scope, currentDay, mastery]);

  const rebuildQueue = useCallback(
    (shuffle: boolean) => {
      const ids = shuffle ? [...scopedIds].sort(() => Math.random() - 0.5) : [...scopedIds];
      setQueue(ids);
      setCursor(0);
      setRevealed(false);
      setHintOpen(false);
      setBlankReveals({});
      setSessionDone({ mastered: 0, fuzzy: 0 });
    },
    [scopedIds]
  );

  useEffect(() => {
    setScope(initialScope);
  }, [initialScope]);

  useEffect(() => {
    rebuildQueue(false);
  }, [scope, currentDay]);

  const cardMap = useMemo(() => {
    const map = new Map<number, KnowledgeCard>();
    for (const c of cards) map.set(c.id, c);
    return map;
  }, [cards]);

  const activeCard = queue[cursor] ? cardMap.get(queue[cursor]) : undefined;
  const activeGuide = activeCard ? CARD_PLAIN_GUIDES[activeCard.id] : undefined;

  const rateCard = useCallback(
    (rating: 'fuzzy' | 'keep' | 'mastered') => {
      if (!activeCard) return;
      if (rating === 'fuzzy') {
        onSetMastery(activeCard.id, 'fuzzy');
        setSessionDone((s) => ({ ...s, fuzzy: s.fuzzy + 1 }));
        setQueue((q) => {
          const next = [...q];
          const insertAt = Math.min(next.length, cursor + 3);
          next.splice(insertAt, 0, activeCard.id);
          return next;
        });
      } else if (rating === 'mastered') {
        onSetMastery(activeCard.id, 'mastered');
        setSessionDone((s) => ({ ...s, mastered: s.mastered + 1 }));
      }
      setCursor((c) => c + 1);
      setRevealed(false);
      setHintOpen(false);
      setBlankReveals({});
    },
    [activeCard, cursor, onSetMastery]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (!activeCard) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setRevealed((v) => !v);
      } else if (e.key.toLowerCase() === 'h' && !revealed) {
        setHintOpen((v) => !v);
      } else if (revealed && e.key === '1') {
        rateCard('fuzzy');
      } else if (revealed && e.key === '2') {
        rateCard('keep');
      } else if (revealed && e.key === '3') {
        rateCard('mastered');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCard, revealed, rateCard]);

  return (
    <div className="flashcard-shell">
      <div className="controls-bar" style={{ borderTop: 'none', paddingTop: 0 }}>
        <div className="controls-left">
          <select
            className="section-select"
            value={scope}
            onChange={(e) => setScope(e.target.value as DeckScope)}
            aria-label="选择抽背牌组范围"
          >
            <option value="day">今日任务（第 {currentDay} 天 · 5 考点）</option>
            <option value="fuzzy">薄弱模糊池</option>
            <option value="unseen">全部未背考点</option>
            <option value="meetings">会议大观专项（091-094）</option>
            <option value="马原">全部马原（36 考点）</option>
            <option value="史纲">全部史纲（58 考点）</option>
            <option value="其他">习思想与法治（6 考点）</option>
            <option value="all">全册 100 核心考点</option>
          </select>
        </div>

        <div className="controls-right">
          <button type="button" className="subtle-action" onClick={() => rebuildQueue(true)}>
            <Shuffle size={15} />
            乱序重排
          </button>
          <button type="button" className="subtle-action" onClick={() => rebuildQueue(false)}>
            <RotateCcw size={15} />
            重新开始
          </button>
        </div>
      </div>

      {!activeCard ? (
        <div className="flashcard-slab">
          <div>
            <h2 className="flashcard-title">
              {queue.length === 0 ? '该分组暂无待抽背卡片' : '本轮主动回忆抽背完成！'}
            </h2>
            <p className="command-sub">
              {queue.length === 0
                ? '你可以切换上方抽背范围，挑选今日任务或全册 100 考点继续强化。'
                : `本轮共斩杀 ${sessionDone.mastered} 个核心考点，标为模糊回炉 ${sessionDone.fuzzy} 次。趁热打铁再巩固一轮记忆更牢。`}
            </p>
          </div>
          <div>
            <button type="button" className="primary-cta" onClick={() => rebuildQueue(true)}>
              乱序再来一轮
            </button>
          </div>
        </div>
      ) : (
        <div className="flashcard-slab" data-subject={activeCard.subject}>
          <div>
            <div className="flashcard-top">
              <span>
                知识点 {activeCard.code} · {activeCard.subject} · {activeCard.section}
              </span>
              <span>
                进度 {Math.min(cursor + 1, queue.length)} / {queue.length}
              </span>
            </div>

            <h2 className="flashcard-title">{cleanEditorialTitle(activeCard.title)}</h2>

            {/* Show logical hint on demand before flip, or full plain guide once revealed */}
            {activeGuide && (revealed || hintOpen) && (
              <PlainGuidePanel guide={activeGuide} hintOnly={!revealed} />
            )}

            <div className={`kp-body ${activeCard.hasDiagram ? 'is-wide' : ''}`}>
              {activeCard.hasDiagram ? (
                revealed ? (
                  <HistoryTimelineDiagram />
                ) : (
                  <p className="mnemonic-empty">
                    请先在脑中默背 1840、1919、1949、1956、1978 五个关键年份对应的革命性质与社会性质，再按空格核对全图。
                  </p>
                )
              ) : (
                activeCard.lines
                  .filter((l) => l.kind !== 'mnemonic')
                  .map((line, idx) => (
                    <RichLine
                      key={`fc-${activeCard.id}-${cursor}-${idx}`}
                      line={line}
                      lineKey={`fc-${activeCard.id}-${cursor}-${idx}`}
                      studyMode={revealed ? 'color' : 'cloze'}
                      revealAll={revealed}
                      revealedKeys={blankReveals}
                      onToggleBlank={(k) =>
                        setBlankReveals((prev) => ({ ...prev, [k]: !prev[k] }))
                      }
                    />
                  ))
              )}
            </div>
          </div>

          <div className="flashcard-actions">
            {!revealed ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  {activeGuide && (
                    <button
                      type="button"
                      className={`subtle-action ${hintOpen ? 'is-active' : ''}`}
                      onClick={() => setHintOpen((v) => !v)}
                    >
                      <Lightbulb size={15} />
                      {hintOpen ? '收起提示 (H)' : '卡壳？看大白话逻辑提示 (H)'}
                    </button>
                  )}
                  <span className="kbd-hint">按 Space 翻开答案</span>
                </div>
                <button type="button" className="primary-cta" onClick={() => setRevealed(true)}>
                  <Eye size={17} />
                  翻开全部答案
                </button>
              </>
            ) : (
              <>
                <span className="kbd-hint">快捷键：1 模糊重来 · 2 跳过 · 3 彻底斩杀</span>
                <div className="rate-group">
                  <button
                    type="button"
                    className="rate-btn rate-fuzzy"
                    onClick={() => rateCard('fuzzy')}
                  >
                    1 · 模糊（稍后重现）
                  </button>
                  <button
                    type="button"
                    className="rate-btn"
                    onClick={() => rateCard('keep')}
                  >
                    2 · 先过
                  </button>
                  <button
                    type="button"
                    className="rate-btn rate-mastered"
                    onClick={() => rateCard('mastered')}
                  >
                    3 · 彻底斩杀
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
