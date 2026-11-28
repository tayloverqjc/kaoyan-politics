import { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Lightbulb, Search, X } from 'lucide-react';
import type { KnowledgeCard, MasteryState, StudyMode, SubjectName, Xiao8Question, Xiao8Result } from '../types';
import { CARD_PLAIN_GUIDES } from '../data/plainGuides';
import { KnowledgeCardView } from './KnowledgeCardView';

interface CatalogViewProps {
  cards: KnowledgeCard[];
  mastery: Record<number, MasteryState>;
  notes: Record<number, string>;
  studyMode: StudyMode;
  showPlainGuide: boolean;
  xiao8ByCard: Record<number, Xiao8Question[]>;
  xiao8History: Record<string, Xiao8Result>;
  onRecordXiao8: (qid: string, res: Xiao8Result) => void;
  initialSection?: string;
  focusCardId?: number | null;
  onSetMastery: (cardId: number, state: MasteryState) => void;
  onSaveNote: (cardId: number, text: string) => void;
  onSetStudyMode: (mode: StudyMode) => void;
  onTogglePlainGuide: () => void;
  onJumpSection: (section: string) => void;
}

export function CatalogView({
  cards,
  mastery,
  notes,
  studyMode,
  showPlainGuide,
  xiao8ByCard,
  xiao8History,
  onRecordXiao8,
  initialSection = 'ALL',
  focusCardId,
  onSetMastery,
  onSaveNote,
  onSetStudyMode,
  onTogglePlainGuide,
  onJumpSection,
}: CatalogViewProps) {
  const [subject, setSubject] = useState<'ALL' | SubjectName>('ALL');
  const [section, setSection] = useState<string>(initialSection);
  const [masteryFilter, setMasteryFilter] = useState<'ALL' | MasteryState>('ALL');
  const [query, setQuery] = useState('');
  const [globalReveal, setGlobalReveal] = useState(false);

  useEffect(() => {
    if (initialSection && initialSection !== 'ALL') {
      setSubject('ALL');
      setSection(initialSection);
      setMasteryFilter('ALL');
      setQuery('');
    }
  }, [initialSection]);

  useEffect(() => {
    if (focusCardId) {
      setSubject('ALL');
      setSection('ALL');
      setMasteryFilter('ALL');
      setQuery('');
      setTimeout(() => {
        const el = document.getElementById(`kp-${focusCardId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  }, [focusCardId]);

  const sections = useMemo(() => {
    const list: string[] = [];
    for (const c of cards) {
      if (subject !== 'ALL' && c.subject !== subject) continue;
      if (!list.includes(c.section)) list.push(c.section);
    }
    return list;
  }, [cards, subject]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter((c) => {
      if (subject !== 'ALL' && c.subject !== subject) return false;
      if (section !== 'ALL' && c.section !== section) return false;
      const st = mastery[c.id] ?? 'unseen';
      if (masteryFilter !== 'ALL' && st !== masteryFilter) return false;
      if (!q) return true;
      const g = CARD_PLAIN_GUIDES[c.id];
      return (
        c.code.includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.section.toLowerCase().includes(q) ||
        c.lines.some((l) => l.text.toLowerCase().includes(q)) ||
        (g?.analogy.toLowerCase().includes(q) ?? false) ||
        (g?.logic.toLowerCase().includes(q) ?? false) ||
        (notes[c.id] ?? '').toLowerCase().includes(q)
      );
    });
  }, [cards, subject, section, masteryFilter, query, mastery, notes]);

  return (
    <div>
      <div className="catalog-filters">
        <div className="search-input-wrap">
          <Search size={18} className="search-input-icon" />
          <input
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="实时筛选 100 个知识点：输入关键词、编号、大白话类比或批注内容"
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setQuery('')}
              aria-label="清空筛选"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="controls-bar" style={{ marginBottom: 0 }}>
          <div className="controls-left">
            <div className="segmented" role="tablist" aria-label="科目筛选">
              {(['ALL', '马原', '史纲', '其他'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={subject === s}
                  className={`segmented-item ${subject === s ? 'is-active' : ''}`}
                  onClick={() => {
                    setSubject(s);
                    setSection('ALL');
                  }}
                >
                  {s === 'ALL' ? '全部 100' : s}
                </button>
              ))}
            </div>

            <select
              className="section-select"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              aria-label="按章节专题筛选"
            >
              <option value="ALL">全部专题</option>
              {sections.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>

            <div className="segmented" role="tablist" aria-label="掌握状态筛选">
              {(
                [
                  ['ALL', '全部'],
                  ['unseen', '未背'],
                  ['fuzzy', '模糊'],
                  ['mastered', '已斩'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  role="tab"
                  aria-selected={masteryFilter === val}
                  className={`segmented-item ${masteryFilter === val ? 'is-active' : ''}`}
                  onClick={() => setMasteryFilter(val)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="controls-right">
            <div className="segmented" role="tablist" aria-label="阅读与挖空模式">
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
                {globalReveal ? '全部遮盖' : '全部翻开'}
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="rail-meta" style={{ margin: '0 0 14px' }}>
        当前显示 {filtered.length} / {cards.length} 个核心知识点
      </p>

      <div className="cards-stack">
        {filtered.length === 0 ? (
          <div className="kp-card">
            <h3 className="kp-title">没有符合当前条件的知识点</h3>
            <p className="kp-meta-line" style={{ marginTop: '6px' }}>
              可以清空搜索框或切换回「全部」查看完整 100 条考点。
            </p>
          </div>
        ) : (
          filtered.map((card) => (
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
    </div>
  );
}
