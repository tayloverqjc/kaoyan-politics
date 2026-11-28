import { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Flame,
  Landmark,
  Layers,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import rawData from './data/knowledge.json';
import type { KnowledgeDataset, ViewTab } from './types';
import { useStudyProgress } from './hooks/useStudyProgress';
import { SprintWorkspace } from './components/SprintWorkspace';
import { CatalogView } from './components/CatalogView';
import { MeetingsHub } from './components/MeetingsHub';
import { FlashcardDeck } from './components/FlashcardDeck';
import { SearchModal } from './components/SearchModal';
import { SettingsModal } from './components/SettingsModal';

const dataset = rawData as KnowledgeDataset;

const VIEW_HEADERS: Record<ViewTab, { h1: string; sub: string; cta: string }> = {
  sprint: {
    h1: '20天速通考研政治一页纸',
    sub: '每天先看大白话懂底层逻辑，再用浅朱砂核心词一键挖空，告别死记硬背。',
    cta: '开始今日抽背',
  },
  catalog: {
    h1: '全册 100 核心考点精读台',
    sub: '全部 100 个考点配齐「大白话 · 怎么记 · 易错坑」拆解，清雅排版直击得分词。',
    cta: '切换核心挖空',
  },
  meetings: {
    h1: '史纲会议大观与口诀专场',
    sub: '从 1921 中共一大到 2024 二十三中，结合时代背景秒懂每一场会议的来龙去脉。',
    cta: '回到20天冲刺',
  },
  flashcards: {
    h1: '主动回忆闪卡抽背',
    sub: '先默背遮盖得分词，卡壳按 H 看大白话逻辑提示，按空格核对、模糊项自动回炉。',
    cta: '查看薄弱模糊池',
  },
};

export default function App() {
  const {
    data,
    stats,
    setCardMastery,
    setCardNote,
    toggleMeetingMastered,
    setCurrentDay,
    setExamDate,
    setStudyMode,
    togglePlainGuide,
    toggleTheme,
    importJson,
    resetProgress,
  } = useStudyProgress();

  const [tab, setTab] = useState<ViewTab>('sprint');
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [catalogSection, setCatalogSection] = useState('ALL');
  const [focusCardId, setFocusCardId] = useState<number | null>(null);
  const [focusMeetingId, setFocusMeetingId] = useState<string | null>(null);
  const [flashScope, setFlashScope] = useState<'day' | 'fuzzy'>('day');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Global "/" shortcut to open instant search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !searchOpen &&
        !settingsOpen &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, settingsOpen]);

  const headerInfo = VIEW_HEADERS[tab];
  const masteredPct = Math.round((stats.mastered / dataset.meta.totalCards) * 100);
  const fuzzyPct = Math.round((stats.fuzzy / dataset.meta.totalCards) * 100);

  const handlePrimaryCta = () => {
    if (tab === 'sprint') {
      setFlashScope('day');
      setTab('flashcards');
    } else if (tab === 'catalog') {
      setStudyMode(data.studyMode === 'cloze' ? 'color' : 'cloze');
    } else if (tab === 'meetings') {
      setTab('sprint');
    } else {
      setFlashScope('fuzzy');
    }
  };

  const handleJumpSection = (sec: string) => {
    if (sec === '会议大观') {
      setTab('meetings');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setCatalogSection(sec);
    setFocusCardId(null);
    setTab('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpCard = (cardId: number) => {
    setCatalogSection('ALL');
    setFocusCardId(cardId);
    setTab('catalog');
  };

  const handleJumpMeeting = (meetingId: string) => {
    setFocusMeetingId(meetingId);
    setTab('meetings');
  };

  return (
    <>
      <header className={`masthead ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="masthead-inner">
          <button
            type="button"
            className="brand-mark"
            onClick={() => {
              setTab('sprint');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <span className="brand-seal" aria-hidden="true">
              政
            </span>
            <span className="brand-title">
              一页纸<span className="brand-title-ext"> · 27考研政治</span>
            </span>
          </button>

          <nav className="nav-segment" aria-label="主工作区切换">
            <button
              type="button"
              className={`nav-tab ${tab === 'sprint' ? 'is-active' : ''}`}
              onClick={() => setTab('sprint')}
            >
              <Flame size={15} />
              20天速通
            </button>
            <button
              type="button"
              className={`nav-tab ${tab === 'catalog' ? 'is-active' : ''}`}
              onClick={() => setTab('catalog')}
            >
              <BookOpen size={15} />
              全册100点
            </button>
            <button
              type="button"
              className={`nav-tab ${tab === 'meetings' ? 'is-active' : ''}`}
              onClick={() => setTab('meetings')}
            >
              <Landmark size={15} />
              会议大观
            </button>
            <button
              type="button"
              className={`nav-tab ${tab === 'flashcards' ? 'is-active' : ''}`}
              onClick={() => setTab('flashcards')}
            >
              <Layers size={15} />
              闪卡抽背
            </button>
          </nav>

          <div className="masthead-actions">
            <button
              type="button"
              className="countdown-trigger"
              onClick={() => setSettingsOpen(true)}
              title="点击调整考研初试日期或备份进度"
            >
              <CalendarClock size={15} />
              距考 {stats.daysLeft} 天
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="全局搜索（快捷键 /）"
              title="全册速查（按 / 键）"
            >
              <Search size={17} />
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={data.theme === 'light' ? '切换夜读深色模式' : '切换日间宣石模式'}
              title={data.theme === 'light' ? '切换夜读模式' : '切换日间模式'}
            >
              {data.theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </button>
          </div>
        </div>
      </header>

      <main className="page-shell">
        <section className="command-header">
          <div className="command-title-group">
            <h1 className="page-h1">{headerInfo.h1}</h1>
            <p className="command-sub">
              {headerInfo.sub}{' '}
              <span className="poem-inline">「{dataset.meta.poem.highlight}」</span>
            </p>
            <div className="progress-track-wrap">
              <div className="progress-track" aria-label={`总掌握进度 ${masteredPct}%`}>
                <div
                  className="progress-fill-mastered"
                  style={{ width: `${masteredPct}%` }}
                />
                <div className="progress-fill-fuzzy" style={{ width: `${fuzzyPct}%` }} />
              </div>
              <span className="progress-label">
                已斩 {stats.mastered}/100 · 模糊 {stats.fuzzy} · 会议 {stats.meetingsDone}/{dataset.meta.totalMeetings}
              </span>
            </div>
          </div>

          <button type="button" className="primary-cta" onClick={handlePrimaryCta}>
            {tab === 'catalog' && data.studyMode === 'cloze'
              ? '切回原彩精读'
              : headerInfo.cta}
          </button>
        </section>

        {tab === 'sprint' && (
          <SprintWorkspace
            cards={dataset.cards}
            currentDay={data.currentDay}
            mastery={data.mastery}
            notes={data.notes}
            studyMode={data.studyMode}
            showPlainGuide={data.showPlainGuide}
            onSelectDay={setCurrentDay}
            onSetMastery={setCardMastery}
            onSaveNote={setCardNote}
            onSetStudyMode={setStudyMode}
            onTogglePlainGuide={togglePlainGuide}
            onStartDayFlashcards={(day) => {
              setCurrentDay(day);
              setFlashScope('day');
              setTab('flashcards');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenMeetings={() => {
              setTab('meetings');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onJumpSection={handleJumpSection}
          />
        )}

        {tab === 'catalog' && (
          <CatalogView
            cards={dataset.cards}
            mastery={data.mastery}
            notes={data.notes}
            studyMode={data.studyMode}
            showPlainGuide={data.showPlainGuide}
            initialSection={catalogSection}
            focusCardId={focusCardId}
            onSetMastery={setCardMastery}
            onSaveNote={setCardNote}
            onSetStudyMode={setStudyMode}
            onTogglePlainGuide={togglePlainGuide}
            onJumpSection={handleJumpSection}
          />
        )}

        {tab === 'meetings' && (
          <MeetingsHub
            meetings={dataset.meetings}
            rhymeGroups={dataset.meta.rhymeGroups}
            meetingMastered={data.meetingMastered}
            showPlainGuide={data.showPlainGuide}
            focusMeetingId={focusMeetingId}
            onToggleMeetingMastered={toggleMeetingMastered}
            onTogglePlainGuide={togglePlainGuide}
          />
        )}

        {tab === 'flashcards' && (
          <FlashcardDeck
            cards={dataset.cards}
            currentDay={data.currentDay}
            mastery={data.mastery}
            initialScope={flashScope}
            onSetMastery={setCardMastery}
          />
        )}
      </main>

      <footer className="site-footer">
        <span>
          基于《2027 这就是一页纸·知识点手册》（澄潇宇编）整理 · 全部进度保存在本地浏览器
        </span>
        <span className="footer-poem">
          苍山如海，残阳如血 · 祝考研政治选择 40+
        </span>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav className="mobile-nav" aria-label="移动端主导航">
        <button
          type="button"
          className={`mobile-nav-btn ${tab === 'sprint' ? 'is-active' : ''}`}
          onClick={() => {
            setTab('sprint');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <Flame size={19} />
          <span>速通</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${tab === 'catalog' ? 'is-active' : ''}`}
          onClick={() => {
            setTab('catalog');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <BookOpen size={19} />
          <span>全册</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${tab === 'meetings' ? 'is-active' : ''}`}
          onClick={() => {
            setTab('meetings');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <Landmark size={19} />
          <span>会议</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${tab === 'flashcards' ? 'is-active' : ''}`}
          onClick={() => {
            setTab('flashcards');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <Layers size={19} />
          <span>抽背</span>
        </button>
      </nav>

      <SearchModal
        open={searchOpen}
        cards={dataset.cards}
        meetings={dataset.meetings}
        onClose={() => setSearchOpen(false)}
        onJumpCard={handleJumpCard}
        onJumpMeeting={handleJumpMeeting}
      />

      <SettingsModal
        open={settingsOpen}
        data={data}
        poem={dataset.meta.poem}
        onClose={() => setSettingsOpen(false)}
        onSetExamDate={setExamDate}
        onImportJson={importJson}
        onReset={resetProgress}
      />
    </>
  );
}
