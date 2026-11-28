import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Layers, Lightbulb, Sparkles } from 'lucide-react';
import type { KnowledgeCard, MasteryState, StudyMode, Xiao8Question, Xiao8Result } from '../types';
import { KnowledgeCardView } from './KnowledgeCardView';

interface SprintWorkspaceProps {
  cards: KnowledgeCard[];
  currentDay: number;
  mastery: Record<number, MasteryState>;
  notes: Record<number, string>;
  studyMode: StudyMode;
  showPlainGuide: boolean;
  xiao8ByCard: Record<number, Xiao8Question[]>;
  xiao8History: Record<string, Xiao8Result>;
  onRecordXiao8: (qid: string, res: Xiao8Result) => void;
  onSelectDay: (day: number) => void;
  onSetMastery: (cardId: number, state: MasteryState) => void;
  onSaveNote: (cardId: number, text: string) => void;
  onSetStudyMode: (mode: StudyMode) => void;
  onTogglePlainGuide: () => void;
  onStartDayFlashcards: (day: number) => void;
  onOpenMeetings: () => void;
  onJumpSection: (section: string) => void;
}

const DAY_LABELS: Record<number, string> = {
  1: '马原奠基',
  2: '实践唯物',
  3: '垄断新变',
  4: '工资寡头',
  5: '资本循环',
  6: '货币价值',
  7: '政经计算',
  8: '史纲早期',
  9: '觉醒论战',
  10: '辛亥大革',
  11: '土地长征',
  12: '抗战整风',
  13: '解放建国',
  14: '三大改造',
  15: '邓论南巡',
  16: '统战中化',
  17: '毛著全览',
  18: '三大辨析',
  19: '会议大观',
  20: '法治收官',
};

export function SprintWorkspace({
  cards,
  currentDay,
  mastery,
  notes,
  studyMode,
  showPlainGuide,
  xiao8ByCard,
  xiao8History,
  onRecordXiao8,
  onSelectDay,
  onSetMastery,
  onSaveNote,
  onSetStudyMode,
  onTogglePlainGuide,
  onStartDayFlashcards,
  onOpenMeetings,
  onJumpSection,
}: SprintWorkspaceProps) {
  const [globalReveal, setGlobalReveal] = useState(false);
  const [showFuzzyQueue, setShowFuzzyQueue] = useState(false);

  const dayGroups = useMemo(() => {
    const map: Record<number, KnowledgeCard[]> = {};
    for (let d = 1; d <= 20; d++) map[d] = [];
    for (const c of cards) {
      map[c.sprintDay]?.push(c);
    }
    return map;
  }, [cards]);

  const fuzzyCards = useMemo(
    () => cards.filter((c) => mastery[c.id] === 'fuzzy'),
    [cards, mastery]
  );

  const activeCards = showFuzzyQueue ? fuzzyCards : dayGroups[currentDay] ?? [];
  const dayDoneCount = (dayGroups[currentDay] ?? []).filter(
    (c) => mastery[c.id] === 'mastered'
  ).length;

  return (
    <div>
      <section className="sprint-rail-section" aria-label="20天冲刺路线图">
        <div className="rail-toolbar">
          <h2 className="section-h2">20天冲刺路线图</h2>
          <span className="rail-meta">
            每日 5 个核心考点 · 第 {currentDay} 天已斩 {dayDoneCount}/5
          </span>
        </div>

        <div className="day-grid">
          {Array.from({ length: 20 }, (_, i) => i + 1).map((day) => {
            const group = dayGroups[day] ?? [];
            const done = group.filter((c) => mastery[c.id] === 'mastered').length;
            const isComplete = group.length > 0 && done === group.length;
            const isSelected = !showFuzzyQueue && day === currentDay;

            return (
              <button
                key={day}
                type="button"
                className={`day-cell ${isSelected ? 'is-selected' : ''} ${
                  isComplete ? 'is-complete' : ''
                }`}
                onClick={() => {
                  setShowFuzzyQueue(false);
                  onSelectDay(day);
                  setGlobalReveal(false);
                }}
              >
                <span className="day-num">Day {day}</span>
                <span className="day-subj">{DAY_LABELS[day] ?? ''}</span>
                <span className="day-dots" aria-hidden="true">
                  {group.map((c) => {
                    const st = mastery[c.id] ?? 'unseen';
                    return (
                      <span
                        key={c.id}
                        className={`day-dot ${
                          st === 'mastered'
                            ? 'is-mastered'
                            : st === 'fuzzy'
                            ? 'is-fuzzy'
                            : ''
                        }`}
                      />
                    );
                  })}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="controls-bar">
        <div className="controls-left">
          <div className="segmented" role="tablist" aria-label="阅读与背诵模式">
            <button
              type="button"
              role="tab"
              aria-selected={studyMode === 'color'}
              className={`segmented-item ${studyMode === 'color' ? 'is-active' : ''}`}
              onClick={() => onSetStudyMode('color')}
            >
              理解精读
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={studyMode === 'cloze'}
              className={`segmented-item ${studyMode === 'cloze' ? 'is-active' : ''}`}
              onClick={() => {
                onSetStudyMode('cloze');
                setGlobalReveal(false);
              }}
            >
              核心挖空
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={studyMode === 'mnemonic'}
              className={`segmented-item ${studyMode === 'mnemonic' ? 'is-active' : ''}`}
              onClick={() => onSetStudyMode('mnemonic')}
            >
              极简防坑
            </button>
          </div>

          {studyMode === 'color' && (
            <button
              type="button"
              className={`subtle-action ${showPlainGuide ? 'is-active' : ''}`}
              onClick={onTogglePlainGuide}
            >
              <Lightbulb size={15} />
              大白话拆解
            </button>
          )}

          {studyMode === 'cloze' && (
            <button
              type="button"
              className="subtle-action"
              onClick={() => setGlobalReveal((v) => !v)}
            >
              {globalReveal ? <EyeOff size={15} /> : <Eye size={15} />}
              {globalReveal ? '全部重新遮盖' : '翻开本页答案'}
            </button>
          )}
        </div>

        <div className="controls-right">
          {fuzzyCards.length > 0 && (
            <button
              type="button"
              className={`subtle-action ${showFuzzyQueue ? 'is-active' : ''}`}
              onClick={() => setShowFuzzyQueue((v) => !v)}
            >
              <Sparkles size={15} />
              薄弱模糊待刷（{fuzzyCards.length}）
            </button>
          )}
          <button
            type="button"
            className="subtle-action"
            onClick={() => onStartDayFlashcards(currentDay)}
          >
            <Layers size={15} />
            抽背第 {currentDay} 天
          </button>
        </div>
      </div>

      {!showFuzzyQueue && currentDay === 19 && (
        <div
          className="kp-card"
          data-subject="史纲"
          style={{ marginBottom: '18px', backgroundColor: 'var(--accent-soft)' }}
        >
          <div className="kp-card-head" style={{ marginBottom: '10px', paddingBottom: '10px' }}>
            <div className="kp-head-main">
              <h3 className="kp-title">全书核心命脉：史纲会议专题</h3>
              <p className="kp-meta-line">
                每年必考内容，建议切换到「会议大观」结合每场大白话历史背景与四选一盲测反复速刷。
              </p>
            </div>
            <button type="button" className="primary-cta" onClick={onOpenMeetings}>
              进入会议大观专场
            </button>
          </div>
        </div>
      )}

      <div className="cards-stack">
        {activeCards.length === 0 ? (
          <div className="kp-card">
            <h3 className="kp-title">当前没有标记为模糊的考点</h3>
            <p className="kp-meta-line" style={{ marginTop: '6px' }}>
              做得漂亮！回到当日冲刺列表继续攻克下一组知识点吧。
            </p>
          </div>
        ) : (
          activeCards.map((card) => (
            <KnowledgeCardView
              key={card.id}
              card={card}
              mastery={mastery[card.id] ?? 'unseen'}
              note={notes[card.id] ?? ''}
              studyMode={studyMode}
              showPlainGuide={showPlainGuide}
              globalReveal={globalReveal}
              matchedQuestions={xiao8ByCard[card.id] ?? []}
              xiao8History={xiao8History}
              onRecordXiao8={onRecordXiao8}
              onSetMastery={(st) => onSetMastery(card.id, st)}
              onSaveNote={(txt) => onSaveNote(card.id, txt)}
              onJumpSection={onJumpSection}
            />
          ))
        )}
      </div>

      {!showFuzzyQueue && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '24px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border)',
          }}
        >
          <button
            type="button"
            className="subtle-action"
            disabled={currentDay <= 1}
            onClick={() => {
              onSelectDay(currentDay - 1);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <ChevronLeft size={16} />
            上一天（Day {Math.max(1, currentDay - 1)}）
          </button>

          <span className="rail-meta">
            第 {currentDay} / 20 天 · {DAY_LABELS[currentDay]}
          </span>

          <button
            type="button"
            className="subtle-action"
            disabled={currentDay >= 20}
            onClick={() => {
              onSelectDay(currentDay + 1);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            下一天（Day {Math.min(20, currentDay + 1)}）
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
