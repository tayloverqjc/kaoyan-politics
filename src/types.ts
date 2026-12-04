export type TextTone = 'body' | 'muted' | 'red' | 'blue' | 'green' | 'icon';

export type HighlightKind = 'yellow' | 'cyan' | 'green' | 'blue' | 'red-mask' | null;

export interface LineSegment {
  t: string;
  tone: TextTone;
  ul?: boolean;
  hl?: HighlightKind;
  cloze?: boolean;
}

export type LineKind =
  | 'normal'
  | 'point'
  | 'mnemonic'
  | 'trap'
  | 'warning'
  | 'meeting-title'
  | 'rhyme';

export interface CardLine {
  kind: LineKind;
  segments: LineSegment[];
  text: string;
}

export type SubjectName = '马原' | '史纲' | '其他';

export interface KnowledgeCard {
  id: number;
  code: string;
  title: string;
  subject: SubjectName;
  section: string;
  sprintDay: number;
  pdfPages: number[];
  hasDiagram: boolean;
  clozeCount: number;
  mnemonics: string[];
  traps: string[];
  lines: CardLine[];
}

export type MeetingEra = '上' | '中' | '下';

export interface MeetingItem {
  id: string;
  era: MeetingEra;
  name: string;
  year: string;
  rhyme: string;
  lines: CardLine[];
  quizClues: string[];
}

export interface RhymeGroup {
  era: MeetingEra;
  label: string;
  lines: string[];
}

export interface KnowledgeDataset {
  meta: {
    title: string;
    subtitle: string;
    author: string;
    edition: string;
    totalCards: number;
    totalMeetings: number;
    totalDays: number;
    poem: {
      title: string;
      author: string;
      highlight: string;
      lines: string[];
    };
    rhymeGroups: RhymeGroup[];
  };
  cards: KnowledgeCard[];
  meetings: MeetingItem[];
}

export interface PlainGuide {
  analogy: string;
  logic: string;
  trapTip?: string;
}

export interface Xiao8Question {
  id: string;
  set: number;
  num: number;
  type: 'single' | 'multi';
  stem: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  answer: string;
  analysis: string;
  cardIds: number[];
  meetingIds: string[];
}

export interface Xiao8PlainGuide {
  memory: string;
  explain: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
}

export type Xiao8MatchDepth = 'direct' | 'extend';

export interface Xiao8LinkMeta {
  depth: Xiao8MatchDepth;
  preHint?: string;
  gapPatch?: string;
}

export interface Xiao8MatchMeta {
  cards?: Record<number, Xiao8LinkMeta>;
  meetings?: Record<string, Xiao8LinkMeta>;
}

export type Xiao8Result = 'correct' | 'wrong';

export type MasteryState = 'unseen' | 'fuzzy' | 'mastered';

export type ViewTab = 'sprint' | 'catalog' | 'meetings' | 'flashcards';

export type StudyMode = 'color' | 'cloze' | 'mnemonic';

export type ThemeMode = 'light' | 'dark';

export interface StudyProgressData {
  mastery: Record<number, MasteryState>;
  notes: Record<number, string>;
  meetingMastered: Record<string, boolean>;
  xiao8History: Record<string, Xiao8Result>;
  currentDay: number;
  examDate: string; // YYYY-MM-DD
  theme: ThemeMode;
  studyMode: StudyMode;
  showPlainGuide: boolean;
  reviewCount: number;
  lastStudyDate: string;
  streakDays: number;
  // Optional per-item timestamps for conflict-free cross-device sync
  updatedAt?: number;
  masteryAt?: Record<number, number>;
  notesAt?: Record<number, number>;
  meetingMasteredAt?: Record<string, number>;
  xiao8HistoryAt?: Record<string, number>;
  examDateAt?: number;
  currentDayAt?: number;
}

export interface SyncConfig {
  token: string;
  gistId: string;
  username: string;
  autoSync: boolean;
  lastSyncedAt?: number;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';
