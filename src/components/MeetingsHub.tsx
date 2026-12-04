import { useEffect, useMemo, useState } from 'react';
import { Check, ClipboardCheck, Eye, EyeOff, Lightbulb, RefreshCw } from 'lucide-react';
import type { MeetingEra, MeetingItem, RhymeGroup, StudyMode, Xiao8Question, Xiao8Result } from '../types';
import { MEETING_PLAIN_GUIDES } from '../data/plainGuides';
import {
  formatDrawerTriggerLabel,
  getMeetingMatchMeta,
  sortByMatchDepth,
} from '../data/xiao8MatchMeta';
import { RichLine } from './RichLine';
import { PlainGuidePanel } from './PlainGuidePanel';
import { Xiao8QuestionCard } from './Xiao8QuestionCard';

interface MeetingsHubProps {
  meetings: MeetingItem[];
  rhymeGroups: RhymeGroup[];
  meetingMastered: Record<string, boolean>;
  showPlainGuide: boolean;
  xiao8ByMeeting: Record<string, Xiao8Question[]>;
  xiao8History: Record<string, Xiao8Result>;
  onRecordXiao8: (qid: string, res: Xiao8Result) => void;
  focusMeetingId?: string | null;
  onToggleMeetingMastered: (meetingId: string) => void;
  onTogglePlainGuide: () => void;
}

interface QuizQuestion {
  meeting: MeetingItem;
  clue: string;
  options: MeetingItem[];
}

function buildQuizQuestion(meetings: MeetingItem[], excludeId?: string): QuizQuestion {
  const pool = meetings.filter((m) => m.quizClues.length > 0 && m.id !== excludeId);
  const target = pool[Math.floor(Math.random() * pool.length)] ?? meetings[0];
  const clue = target.quizClues[Math.floor(Math.random() * target.quizClues.length)] ?? target.lines[0]?.text ?? '';

  const sameEra = meetings.filter((m) => m.id !== target.id && m.era === target.era);
  const otherEra = meetings.filter((m) => m.id !== target.id && m.era !== target.era);
  const shuffledSame = [...sameEra].sort(() => Math.random() - 0.5);
  const shuffledOther = [...otherEra].sort(() => Math.random() - 0.5);
  const distractors = [...shuffledSame.slice(0, 2), ...shuffledOther.slice(0, 1)];
  while (distractors.length < 3 && shuffledSame.length > distractors.length) {
    distractors.push(shuffledSame[distractors.length]);
  }
  const options = [target, ...distractors.slice(0, 3)].sort(() => Math.random() - 0.5);
  return { meeting: target, clue, options };
}

export function MeetingsHub({
  meetings,
  rhymeGroups,
  meetingMastered,
  showPlainGuide,
  xiao8ByMeeting,
  xiao8History,
  onRecordXiao8,
  focusMeetingId,
  onToggleMeetingMastered,
  onTogglePlainGuide,
}: MeetingsHubProps) {
  const [subMode, setSubMode] = useState<'timeline' | 'quiz'>('timeline');
  const [eraFilter, setEraFilter] = useState<'ALL' | MeetingEra>('ALL');
  const [studyMode, setStudyMode] = useState<StudyMode>('color');
  const [globalReveal, setGlobalReveal] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [openMeetingQuiz, setOpenMeetingQuiz] = useState<Record<string, boolean>>({});

  const [question, setQuestion] = useState<QuizQuestion>(() => buildQuizQuestion(meetings));
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0, streak: 0 });

  useEffect(() => {
    if (focusMeetingId) {
      setSubMode('timeline');
      setEraFilter('ALL');
      setHighlightedId(focusMeetingId);
      setTimeout(() => {
        document.getElementById(focusMeetingId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  }, [focusMeetingId]);

  const filteredMeetings = useMemo(
    () => (eraFilter === 'ALL' ? meetings : meetings.filter((m) => m.era === eraFilter)),
    [meetings, eraFilter]
  );

  const jumpFromRhyme = (rhymeText: string) => {
    setEraFilter('ALL');
    const found = meetings.find((m) => m.rhyme === rhymeText);
    if (!found) return;
    setHighlightedId(found.id);
    setTimeout(() => {
      document.getElementById(found.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
    setTimeout(() => {
      setHighlightedId((prev) => (prev === found.id ? null : prev));
    }, 2200);
  };

  const toggleBlank = (key: string) => {
    setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleAnswer = (optId: string) => {
    if (selectedOptId) return;
    setSelectedOptId(optId);
    const isRight = optId === question.meeting.id;
    setQuizScore((prev) => ({
      correct: prev.correct + (isRight ? 1 : 0),
      total: prev.total + 1,
      streak: isRight ? prev.streak + 1 : 0,
    }));
  };

  const nextQuestion = () => {
    setSelectedOptId(null);
    setQuestion(buildQuizQuestion(meetings, question.meeting.id));
  };

  const masteredCount = meetings.filter((m) => meetingMastered[m.id]).length;

  return (
    <div>
      <div className="controls-bar" style={{ borderTop: 'none', paddingTop: 0 }}>
        <div className="controls-left">
          <div className="segmented" role="tablist" aria-label="会议大观学习方式">
            <button
              type="button"
              role="tab"
              aria-selected={subMode === 'timeline'}
              className={`segmented-item ${subMode === 'timeline' ? 'is-active' : ''}`}
              onClick={() => setSubMode('timeline')}
            >
              时间轴理解精背（已熟 {masteredCount}/{meetings.length}）
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subMode === 'quiz'}
              className={`segmented-item ${subMode === 'quiz' ? 'is-active' : ''}`}
              onClick={() => setSubMode('quiz')}
            >
              会议极速盲测
            </button>
          </div>
        </div>

        {subMode === 'timeline' && (
          <div className="controls-right">
            <div className="segmented" role="tablist" aria-label="历史阶段筛选">
              {(
                [
                  ['ALL', '全时期 33'],
                  ['上', '上 · 1921-1937'],
                  ['中', '中 · 1937-1961'],
                  ['下', '下 · 1978-2024'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  role="tab"
                  aria-selected={eraFilter === val}
                  className={`segmented-item ${eraFilter === val ? 'is-active' : ''}`}
                  onClick={() => setEraFilter(val)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="segmented" role="tablist" aria-label="会议背诵模式">
              <button
                type="button"
                role="tab"
                aria-selected={studyMode === 'color'}
                className={`segmented-item ${studyMode === 'color' ? 'is-active' : ''}`}
                onClick={() => setStudyMode('color')}
              >
                重点精读
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={studyMode === 'cloze'}
                className={`segmented-item ${studyMode === 'cloze' ? 'is-active' : ''}`}
                onClick={() => {
                  setStudyMode('cloze');
                  setGlobalReveal(false);
                }}
              >
                核心挖空
              </button>
            </div>

            <button
              type="button"
              className={`subtle-action ${showPlainGuide ? 'is-active' : ''}`}
              onClick={onTogglePlainGuide}
            >
              <Lightbulb size={15} />
              大白话背景
            </button>

            {studyMode === 'cloze' && (
              <button
                type="button"
                className="subtle-action"
                onClick={() => setGlobalReveal((v) => !v)}
              >
                {globalReveal ? <EyeOff size={15} /> : <Eye size={15} />}
                {globalReveal ? '全部遮盖' : '全部翻开'}
              </button>
            )}
          </div>
        )}
      </div>

      {subMode === 'timeline' ? (
        <>
          <section style={{ marginBottom: '28px' }} aria-label="会议大观总口诀">
            <div className="rail-toolbar">
              <h2 className="section-h2">一页纸会议总纲（点击任意一句直达对应会议）</h2>
              <span className="rail-meta">按时间演进分三季串联记忆</span>
            </div>
            <div className="rhyme-board">
              {rhymeGroups.map((group) => (
                <div key={group.era} className="rhyme-col" data-era={group.era}>
                  <h3 className="rhyme-col-title">
                    {group.era}篇 · {group.label}
                  </h3>
                  <ul className="rhyme-list">
                    {group.lines.map((rl) => (
                      <li key={rl}>
                        <button
                          type="button"
                          className="rhyme-jump-btn"
                          onClick={() => jumpFromRhyme(rl)}
                        >
                          {rl}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section aria-label="历史会议时间轴详解">
            <div className="rail-toolbar">
              <h2 className="section-h2">33场必考会议与文献时间轴</h2>
              <span className="rail-meta">先懂当时在解决什么燃眉之急，再记浅朱砂标注得分词</span>
            </div>

            <div className="meeting-timeline">
              {filteredMeetings.map((m) => {
                const done = Boolean(meetingMastered[m.id]);
                const guide = MEETING_PLAIN_GUIDES[m.id];
                const coreLines = m.lines.filter((l) => l.kind !== 'mnemonic');
                return (
                  <article
                    key={m.id}
                    id={m.id}
                    data-era={m.era}
                    className={`meeting-card ${highlightedId === m.id ? 'is-highlighted' : ''}`}
                  >
                    <header className="meeting-card-head">
                      <div className="meeting-title-row">
                        <span className="meeting-year">{m.year}</span>
                        <h3 className="meeting-name">{m.name}</h3>
                      </div>
                      <button
                        type="button"
                        className={`subtle-action ${done ? 'is-active' : ''}`}
                        onClick={() => onToggleMeetingMastered(m.id)}
                      >
                        <Check size={15} />
                        {done ? '已背熟' : '标为背熟'}
                      </button>
                    </header>

                    {guide && showPlainGuide && (
                      <PlainGuidePanel
                        guide={guide}
                        hintOnly={studyMode === 'cloze' && !globalReveal}
                      />
                    )}

                    <div className="kp-body">
                      {coreLines.map((line, idx) => (
                        <RichLine
                          key={`${m.id}-${idx}`}
                          line={line}
                          lineKey={`${m.id}-${idx}`}
                          studyMode={studyMode}
                          revealAll={globalReveal}
                          revealedKeys={revealedKeys}
                          onToggleBlank={toggleBlank}
                        />
                      ))}
                    </div>

                    {(xiao8ByMeeting[m.id]?.length ?? 0) > 0 && (() => {
                      const { sorted, directCount, extendCount } = sortByMatchDepth(
                        xiao8ByMeeting[m.id],
                        (qid) => getMeetingMatchMeta(qid, m.id)
                      );
                      return (
                        <>
                          <div className="kp-card-foot" style={{ marginTop: '14px' }}>
                            <button
                              type="button"
                              className={`foot-link-btn x8-trigger ${openMeetingQuiz[m.id] ? 'is-open' : ''}`}
                              onClick={() =>
                                setOpenMeetingQuiz((prev) => ({ ...prev, [m.id]: !prev[m.id] }))
                              }
                            >
                              <ClipboardCheck size={15} />
                              {openMeetingQuiz[m.id]
                                ? '收起 27肖八配对练习'
                                : formatDrawerTriggerLabel(directCount, extendCount)}
                            </button>
                          </div>

                          {openMeetingQuiz[m.id] && (
                            <div className="x8-drawer">
                              {sorted.map((q) => (
                                <Xiao8QuestionCard
                                  key={q.id}
                                  question={q}
                                  historyResult={xiao8History[q.id]}
                                  matchMeta={getMeetingMatchMeta(q.id, m.id)}
                                  onRecordResult={onRecordXiao8}
                                  compact={true}
                                />
                              ))}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </article>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        <section className="quiz-stage" aria-label="会议极速盲测">
          <div className="quiz-meta">
            <span>根据真题核心表述，选出对应的历史会议或决议</span>
            <span>
              答对 {quizScore.correct}/{quizScore.total} · 连胜 {quizScore.streak}
            </span>
          </div>

          <blockquote className="quiz-clue">“{question.clue}”</blockquote>

          <div className="quiz-options">
            {question.options.map((opt) => {
              const isSelected = selectedOptId === opt.id;
              const isAnswer = opt.id === question.meeting.id;
              let stateClass = '';
              if (selectedOptId) {
                if (isAnswer) stateClass = 'is-correct';
                else if (isSelected) stateClass = 'is-wrong';
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={Boolean(selectedOptId)}
                  className={`quiz-option ${stateClass}`}
                  onClick={() => handleAnswer(opt.id)}
                >
                  <span className="quiz-opt-name">{opt.name}</span>
                  <span className="quiz-opt-year">
                    {opt.year} · 会议大观{opt.era}篇
                  </span>
                </button>
              );
            })}
          </div>

          {selectedOptId && (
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
                <strong
                  style={{
                    color: selectedOptId === question.meeting.id ? 'var(--jade)' : 'var(--accent)',
                    fontSize: 'var(--text-body)',
                  }}
                >
                  {selectedOptId === question.meeting.id
                    ? `答对了！${question.meeting.year} ${question.meeting.name}`
                    : `正确答案：${question.meeting.year} ${question.meeting.name}`}
                </strong>
                <button type="button" className="primary-cta" onClick={nextQuestion}>
                  <RefreshCw size={16} />
                  下一题
                </button>
              </div>

              <PlainGuidePanel guide={MEETING_PLAIN_GUIDES[question.meeting.id]} />

              <div className="kp-body">
                {question.meeting.lines
                  .filter((l) => l.kind !== 'mnemonic')
                  .slice(0, 5)
                  .map((line, idx) => (
                    <RichLine
                      key={`qfb-${idx}`}
                      line={line}
                      lineKey={`qfb-${idx}`}
                      studyMode="color"
                      revealAll={true}
                      revealedKeys={{}}
                      onToggleBlank={() => {}}
                    />
                  ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
