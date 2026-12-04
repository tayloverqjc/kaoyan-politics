import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Cloud,
  CloudOff,
  Flame,
  Landmark,
  Layers,
  Moon,
  RefreshCw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import rawData from './data/knowledge.json';
import rawXiao8 from './data/xiao8.json';
import type { KnowledgeDataset, ViewTab, Xiao8Question } from './types';
import { useStudyProgress } from './hooks/useStudyProgress';
import { useCloudSync } from './hooks/useCloudSync';
import { SprintWorkspace } from './components/SprintWorkspace';
import { CatalogView } from './components/CatalogView';
import { MeetingsHub } from './components/MeetingsHub';
import { PracticeHub } from './components/PracticeHub';
import { SearchModal } from './components/SearchModal';
import { SettingsModal, type SettingsTab } from './components/SettingsModal';

const dataset = rawData as KnowledgeDataset;
const xiao8Questions = rawXiao8 as Xiao8Question[];
const xiao8CoveredCardCount = new Set(xiao8Questions.flatMap((q) => q.cardIds)).size;

const VIEW_HEADERS: Record<ViewTab, { h1: string; sub: string; cta: string }> = {
  sprint: {
    h1: '20天速通考研政治一页纸',
    sub: '每天先看大白话理解底层逻辑，挖空默背得分词，再顺手练一道 27肖八同源原题。',
    cta: '开始今日抽背',
  },
  catalog: {
    h1: '全册 100 核心考点精读台',
    sub: `全部 100 个考点配齐「大白话 · 怎么记 · 易错坑」，${xiao8CoveredCardCount} 个核心考点直连 27肖八原题。`,
    cta: '切换核心挖空',
  },
  meetings: {
    h1: '史纲会议大观与口诀专场',
    sub: '从 1921 中共一大到 2024 二十三中，结合时代背景秒懂会议来龙去脉并直刷 27肖八原题。',
    cta: '回到20天冲刺',
  },
  flashcards: {
    h1: '抽背与 27肖八实战刷题',
    sub: `集齐主动回忆闪卡、50 道易错雷区正误快刷、以及 ${xiao8Questions.length} 道 27肖八完整选择题与错题本。`,
    cta: '进入肖八刷题',
  },
};

export default function App() {
  const {
    data,
    stats,
    setCardMastery,
    setCardNote,
    toggleMeetingMastered,
    recordXiao8Result,
    setCurrentDay,
    setExamDate,
    setStudyMode,
    togglePlainGuide,
    toggleTheme,
    applySyncedData,
    importJson,
    resetProgress,
  } = useStudyProgress();

  const sync = useCloudSync({
    data,
    onApplyMerged: applySyncedData,
  });

  const [tab, setTab] = useState<ViewTab>('sprint');
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('sync');
  const [catalogSection, setCatalogSection] = useState('ALL');
  const [focusCardId, setFocusCardId] = useState<number | null>(null);
  const [focusMeetingId, setFocusMeetingId] = useState<string | null>(null);
  const [practiceTab, setPracticeTab] = useState<'flashcards' | 'truefalse' | 'xiao8'>('flashcards');
  const [flashScope, setFlashScope] = useState<'day' | 'fuzzy'>('day');

  const openSettings = (initial: SettingsTab) => {
    setSettingsTab(initial);
    setSettingsOpen(true);
  };

  const { xiao8ByCard, xiao8ByMeeting } = useMemo(() => {
    const byCard: Record<number, Xiao8Question[]> = {};
    const byMeeting: Record<string, Xiao8Question[]> = {};
    for (const q of xiao8Questions) {
      for (const cid of q.cardIds) {
        if (!byCard[cid]) byCard[cid] = [];
        byCard[cid].push(q);
      }
      for (const mid of q.meetingIds) {
        if (!byMeeting[mid]) byMeeting[mid] = [];
        byMeeting[mid].push(q);
      }
    }
    return { xiao8ByCard: byCard, xiao8ByMeeting: byMeeting };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
  const x8DoneCount = Object.keys(data.xiao8History).length;

  const handlePrimaryCta = () => {
    if (tab === 'sprint') {
      setPracticeTab('flashcards');
      setFlashScope('day');
      setTab('flashcards');
    } else if (tab === 'catalog') {
      setStudyMode(data.studyMode === 'cloze' ? 'color' : 'cloze');
    } else if (tab === 'meetings') {
      setTab('sprint');
    } else {
      setPracticeTab('xiao8');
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
              抽背刷题
            </button>
          </nav>

          <div className="masthead-actions">
            <button
              type="button"
              className="countdown-trigger"
              onClick={() => openSettings('backup')}
              title="点击调整考研初试日期或本地备份"
            >
              <CalendarClock size={15} />
              距考 {stats.daysLeft} 天
            </button>

            <button
              type="button"
              className={`icon-btn sync-icon-btn ${
                sync.config
                  ? sync.status === 'error'
                    ? 'is-error'
                    : 'is-connected'
                  : ''
              }`}
              onClick={() => openSettings('sync')}
              aria-label={
                sync.config
                  ? sync.status === 'error'
                    ? '云同步异常，点击查看'
                    : '跨设备云同步已开启，点击管理或扫码绑定手机'
                  : '开启电脑与手机云同步'
              }
              title={
                sync.config
                  ? sync.status === 'syncing'
                    ? '正在与云端同步…'
                    : sync.status === 'error'
                      ? `云同步异常：${sync.errorMsg}`
                      : `已开启云同步（@${sync.config.username}），点击立即同步或扫码绑定手机`
                  : '开启电脑 ↔ 手机云同步'
              }
            >
              {sync.status === 'syncing' ? (
                <RefreshCw size={16} className="is-spinning" />
              ) : sync.status === 'error' ? (
                <CloudOff size={17} />
              ) : (
                <Cloud size={17} />
              )}
              {sync.config && sync.status === 'synced' && <span className="sync-dot" aria-hidden="true" />}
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
        {sync.noticeMsg && (
          <div className="sync-toast" role="status">
            <span>{sync.noticeMsg}</span>
            <button
              type="button"
              className="sync-toast-close"
              onClick={sync.clearNotice}
              aria-label="关闭提示"
            >
              <X size={15} />
            </button>
          </div>
        )}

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
                已斩 {stats.mastered}/100 · 会议 {stats.meetingsDone}/{dataset.meta.totalMeetings} · 肖八已刷 {x8DoneCount}/{xiao8Questions.length}
              </span>
            </div>
          </div>

          <button type="button" className="primary-cta" onClick={handlePrimaryCta}>
            {tab === 'catalog' && data.studyMode === 'cloze'
              ? '切回理解精读'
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
            xiao8ByCard={xiao8ByCard}
            xiao8History={data.xiao8History}
            onRecordXiao8={recordXiao8Result}
            onSelectDay={setCurrentDay}
            onSetMastery={setCardMastery}
            onSaveNote={setCardNote}
            onSetStudyMode={setStudyMode}
            onTogglePlainGuide={togglePlainGuide}
            onStartDayFlashcards={(day) => {
              setCurrentDay(day);
              setPracticeTab('flashcards');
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
            xiao8ByCard={xiao8ByCard}
            xiao8History={data.xiao8History}
            onRecordXiao8={recordXiao8Result}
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
            xiao8ByMeeting={xiao8ByMeeting}
            xiao8History={data.xiao8History}
            onRecordXiao8={recordXiao8Result}
            focusMeetingId={focusMeetingId}
            onToggleMeetingMastered={toggleMeetingMastered}
            onTogglePlainGuide={togglePlainGuide}
          />
        )}

        {tab === 'flashcards' && (
          <PracticeHub
            key={`${practiceTab}-${flashScope}`}
            cards={dataset.cards}
            xiao8Questions={xiao8Questions}
            currentDay={data.currentDay}
            mastery={data.mastery}
            xiao8History={data.xiao8History}
            initialTab={practiceTab}
            initialFlashScope={flashScope}
            onSetMastery={setCardMastery}
            onRecordXiao8={recordXiao8Result}
            onJumpCard={handleJumpCard}
          />
        )}
      </main>

      <footer className="site-footer">
        <span>
          {sync.config
            ? `基于《2027 一页纸·知识点手册》与《2027 肖八》整合整理 · 已开启 GitHub 私有云同步（@${sync.config.username}）`
            : '基于《2027 一页纸·知识点手册》与《2027 肖八》整合整理 · 点击顶栏云图标可开启电脑与手机跨端同步'}
        </span>
        <span className="footer-poem">
          苍山如海，残阳如血 · 祝考研政治选择 40+
        </span>
      </footer>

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
          <span>刷题</span>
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
        initialTab={settingsTab}
        data={data}
        poem={dataset.meta.poem}
        syncConfig={sync.config}
        syncStatus={sync.status}
        syncError={sync.errorMsg}
        onClose={() => setSettingsOpen(false)}
        onSetExamDate={setExamDate}
        onImportJson={importJson}
        onReset={resetProgress}
        onConnectSync={sync.connect}
        onSyncNow={sync.syncNow}
        onDisconnectSync={sync.disconnect}
        onToggleAutoSync={sync.toggleAutoSync}
      />
    </>
  );
}
