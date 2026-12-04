import { useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import type { KnowledgeCard, MasteryState, Xiao8Question, Xiao8Result } from '../types';
import { TRUE_FALSE_TRAPS } from '../data/trueFalseTraps';
import { getPrimaryMatchMeta } from '../data/xiao8MatchMeta';
import { FlashcardDeck } from './FlashcardDeck';
import { Xiao8QuestionCard } from './Xiao8QuestionCard';
import { cleanEditorialTitle } from './RichLine';

type PracticeTab = 'flashcards' | 'truefalse' | 'xiao8';

interface PracticeHubProps {
  cards: KnowledgeCard[];
  xiao8Questions: Xiao8Question[];
  currentDay: number;
  mastery: Record<number, MasteryState>;
  xiao8History: Record<string, Xiao8Result>;
  initialTab?: PracticeTab;
  initialFlashScope?: 'day' | 'fuzzy';
  onSetMastery: (cardId: number, state: MasteryState) => void;
  onRecordXiao8: (qid: string, res: Xiao8Result) => void;
  onJumpCard: (cardId: number) => void;
}

export function PracticeHub({
  cards,
  xiao8Questions,
  currentDay,
  mastery,
  xiao8History,
  initialTab = 'flashcards',
  initialFlashScope = 'day',
  onSetMastery,
  onRecordXiao8,
  onJumpCard,
}: PracticeHubProps) {
  const [subTab, setSubTab] = useState<PracticeTab>(initialTab);

  // True/False Blitz state
  const [tfSubject, setTfSubject] = useState<'ALL' | '马原' | '史纲' | '其他'>('ALL');
  const [tfIdx, setTfIdx] = useState(0);
  const [tfChoice, setTfChoice] = useState<boolean | null>(null);
  const [tfScore, setTfScore] = useState({ correct: 0, total: 0, streak: 0 });

  // Xiao 8 Bank filter state
  const [x8Filter, setX8Filter] = useState<string>('matched');

  const cardsById = useMemo(() => {
    const m = new Map<number, KnowledgeCard>();
    for (const c of cards) m.set(c.id, c);
    return m;
  }, [cards]);

  const tfList = useMemo(
    () =>
      tfSubject === 'ALL'
        ? TRUE_FALSE_TRAPS
        : TRUE_FALSE_TRAPS.filter((t) => t.subject === tfSubject),
    [tfSubject]
  );

  const curTf = tfList[tfIdx % Math.max(1, tfList.length)];

  const handleTfPick = (val: boolean) => {
    if (tfChoice !== null || !curTf) return;
    setTfChoice(val);
    const ok = val === curTf.isTrue;
    setTfScore((s) => ({
      correct: s.correct + (ok ? 1 : 0),
      total: s.total + 1,
      streak: ok ? s.streak + 1 : 0,
    }));
  };

  const nextTf = () => {
    setTfChoice(null);
    setTfIdx((i) => (i + 1) % tfList.length);
  };

  const x8WrongCount = useMemo(
    () => Object.values(xiao8History).filter((r) => r === 'wrong').length,
    [xiao8History]
  );

  const x8MatchedCount = useMemo(
    () => xiao8Questions.filter((q) => q.cardIds.length > 0 || q.meetingIds.length > 0).length,
    [xiao8Questions]
  );

  const x8DirectCount = useMemo(
    () => xiao8Questions.filter((q) => getPrimaryMatchMeta(q)?.depth === 'direct').length,
    [xiao8Questions]
  );

  const x8ExtendCount = useMemo(
    () => xiao8Questions.filter((q) => getPrimaryMatchMeta(q)?.depth === 'extend').length,
    [xiao8Questions]
  );

  const filteredX8 = useMemo(() => {
    if (x8Filter === 'direct') {
      return xiao8Questions.filter((q) => getPrimaryMatchMeta(q)?.depth === 'direct');
    }
    if (x8Filter === 'extend') {
      return xiao8Questions.filter((q) => getPrimaryMatchMeta(q)?.depth === 'extend');
    }
    if (x8Filter === 'matched') {
      return xiao8Questions.filter((q) => q.cardIds.length > 0 || q.meetingIds.length > 0);
    }
    if (x8Filter === 'wrong') {
      return xiao8Questions.filter((q) => xiao8History[q.id] === 'wrong');
    }
    if (x8Filter === 'all') {
      return xiao8Questions;
    }
    const setNum = Number(x8Filter);
    return xiao8Questions.filter((q) => q.set === setNum);
  }, [xiao8Questions, x8Filter, xiao8History]);

  return (
    <div>
      <div className="controls-bar" style={{ borderTop: 'none', paddingTop: 0 }}>
        <div className="controls-left">
          <div className="segmented" role="tablist" aria-label="抽背与刷题方式">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'flashcards'}
              className={`segmented-item ${subTab === 'flashcards' ? 'is-active' : ''}`}
              onClick={() => setSubTab('flashcards')}
            >
              闪卡抽背
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'truefalse'}
              className={`segmented-item ${subTab === 'truefalse' ? 'is-active' : ''}`}
              onClick={() => setSubTab('truefalse')}
            >
              易错正误快刷（{TRUE_FALSE_TRAPS.length} 题）
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'xiao8'}
              className={`segmented-item ${subTab === 'xiao8' ? 'is-active' : ''}`}
              onClick={() => setSubTab('xiao8')}
            >
              27肖八实战题库（{xiao8Questions.length} 题）
            </button>
          </div>
        </div>
      </div>

      {subTab === 'flashcards' && (
        <FlashcardDeck
          cards={cards}
          currentDay={currentDay}
          mastery={mastery}
          initialScope={initialFlashScope}
          onSetMastery={onSetMastery}
        />
      )}

      {subTab === 'truefalse' && curTf && (
        <section className="quiz-stage" aria-label="高频易错正误快刷">
          <div className="controls-bar" style={{ borderTop: 'none', paddingTop: 0, marginBottom: '18px' }}>
            <div className="segmented" role="tablist" aria-label="正误快刷科目筛选">
              {(['ALL', '马原', '史纲', '其他'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={tfSubject === s}
                  className={`segmented-item ${tfSubject === s ? 'is-active' : ''}`}
                  onClick={() => {
                    setTfSubject(s);
                    setTfIdx(0);
                    setTfChoice(null);
                  }}
                >
                  {s === 'ALL' ? '全科 50 雷区' : s}
                </button>
              ))}
            </div>
            <span className="rail-meta">
              第 {(tfIdx % tfList.length) + 1}/{tfList.length} 题 · 答对 {tfScore.correct}/{tfScore.total} · 连胜 {tfScore.streak}
            </span>
          </div>

          <blockquote className="quiz-clue">“{curTf.statement}”</blockquote>

          <div className="quiz-options">
            <button
              type="button"
              disabled={tfChoice !== null}
              className={`quiz-option ${
                tfChoice !== null
                  ? curTf.isTrue
                    ? 'is-correct'
                    : tfChoice === true
                    ? 'is-wrong'
                    : ''
                  : ''
              }`}
              onClick={() => handleTfPick(true)}
            >
              <span className="quiz-opt-name">表述正确</span>
              <span className="quiz-opt-year">符合考纲与原书准确提法</span>
            </button>

            <button
              type="button"
              disabled={tfChoice !== null}
              className={`quiz-option ${
                tfChoice !== null
                  ? !curTf.isTrue
                    ? 'is-correct'
                    : tfChoice === false
                    ? 'is-wrong'
                    : ''
                  : ''
              }`}
              onClick={() => handleTfPick(false)}
            >
              <span className="quiz-opt-name">表述有误（干扰坑）</span>
              <span className="quiz-opt-year">存在偷换概念、时间错位或方向颠倒</span>
            </button>
          </div>

          {tfChoice !== null && (
            <div className="quiz-feedback">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <span
                  className={`x8-verdict ${tfChoice === curTf.isTrue ? 'is-ok' : 'is-err'}`}
                >
                  {tfChoice === curTf.isTrue ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                  {tfChoice === curTf.isTrue ? '判断精准！' : '踩坑了，记住这次教训！'}
                </span>
                <button type="button" className="primary-cta" onClick={nextTf}>
                  <RefreshCw size={16} />
                  下一题
                </button>
              </div>
              <p className="x8-analysis" style={{ margin: 0 }}>
                {curTf.reason}
              </p>
              {cardsById.get(curTf.cardId) && (
                <button
                  type="button"
                  className="foot-link-btn has-note"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => onJumpCard(curTf.cardId)}
                >
                  回到知识点 {cardsById.get(curTf.cardId)!.code}{' '}
                  {cleanEditorialTitle(cardsById.get(curTf.cardId)!.title)}
                  <ArrowUpRight size={14} />
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {subTab === 'xiao8' && (
        <div>
          <div className="controls-bar" style={{ borderTop: 'none', paddingTop: 0 }}>
            <div className="controls-left">
              <select
                className="section-select"
                value={x8Filter}
                onChange={(e) => setX8Filter(e.target.value)}
                aria-label="筛选27肖八试卷范围"
              >
                <option value="matched">一页纸同源核心题（{x8MatchedCount} 题）</option>
                <option value="direct">仅看考点直推题（{x8DirectCount} 题 · 一页纸可直出）</option>
                <option value="extend">仅看拓展排雷题（{x8ExtendCount} 题 · 含一页纸补盲）</option>
                <option value="wrong">我的肖八错题本（{x8WrongCount} 题）</option>
                <option value="all">全部 27肖八完整选择题（{xiao8Questions.length} 题）</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={String(n)}>
                    27肖八 第 {n} 套
                  </option>
                ))}
              </select>
            </div>
            <span className="rail-meta">
              当前显示 {filteredX8.length} 题 · 已练 {Object.keys(xiao8History).length} 题 · 错题 {x8WrongCount} 题
            </span>
          </div>

          {filteredX8.length === 0 ? (
            <div className="kp-card">
              <h3 className="kp-title">
                {x8Filter === 'wrong' ? '错题本目前为空' : '暂无匹配题目'}
              </h3>
              <p className="kp-meta-line" style={{ marginTop: '6px' }}>
                {x8Filter === 'wrong'
                  ? '在卡片底部「顺手练」或这里做错的 27肖八原题会自动收录进错题本。'
                  : '可以切换上方筛选查看其他套卷。'}
              </p>
            </div>
          ) : (
            <div className="cards-stack">
              {filteredX8.map((q) => (
                <article key={q.id} className="kp-card">
                  <Xiao8QuestionCard
                    question={q}
                    historyResult={xiao8History[q.id]}
                    cardsById={cardsById}
                    matchMeta={getPrimaryMatchMeta(q)}
                    onRecordResult={onRecordXiao8}
                    onJumpCard={onJumpCard}
                  />
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
