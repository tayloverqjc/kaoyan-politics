import { useCallback, useEffect, useMemo, useState } from 'react';
import type { MasteryState, StudyMode, StudyProgressData, ThemeMode, Xiao8Result } from '../types';

const STORAGE_KEY = 'kaoyan-politics-27-v1';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDefaultExamDate(): string {
  // Default to 20 days ahead so countdown opens right at 20 days for the user's sprint
  const target = new Date();
  target.setDate(target.getDate() + 20);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createInitialState(): StudyProgressData {
  return {
    mastery: {},
    notes: {},
    meetingMastered: {},
    xiao8History: {},
    currentDay: 1,
    examDate: getDefaultExamDate(),
    theme: 'light',
    studyMode: 'color',
    showPlainGuide: true,
    reviewCount: 0,
    lastStudyDate: getTodayIso(),
    streakDays: 1,
  };
}

function loadProgress(): StudyProgressData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<StudyProgressData>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      mastery: parsed.mastery ?? {},
      notes: parsed.notes ?? {},
      meetingMastered: parsed.meetingMastered ?? {},
      xiao8History: parsed.xiao8History ?? {},
    };
  } catch {
    return createInitialState();
  }
}

export function computeDaysLeft(examDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = examDate.split('-').map(Number);
  if (!y || !m || !d) return 20;
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  return Math.max(0, diff);
}

export function useStudyProgress() {
  const [data, setData] = useState<StudyProgressData>(loadProgress);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, [data]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', data.theme);
  }, [data.theme]);

  const setCardMastery = useCallback((cardId: number, state: MasteryState) => {
    setData((prev) => {
      const today = getTodayIso();
      let streak = prev.streakDays;
      if (prev.lastStudyDate !== today) {
        const prevDate = new Date(prev.lastStudyDate);
        const curDate = new Date(today);
        const diffDays = Math.round((curDate.getTime() - prevDate.getTime()) / 86400000);
        streak = diffDays === 1 ? prev.streakDays + 1 : 1;
      }
      const nextMastery = { ...prev.mastery };
      if (state === 'unseen') {
        delete nextMastery[cardId];
      } else {
        nextMastery[cardId] = state;
      }
      return {
        ...prev,
        mastery: nextMastery,
        reviewCount: prev.reviewCount + 1,
        lastStudyDate: today,
        streakDays: streak,
      };
    });
  }, []);

  const setCardNote = useCallback((cardId: number, note: string) => {
    setData((prev) => {
      const nextNotes = { ...prev.notes };
      if (note.trim()) {
        nextNotes[cardId] = note;
      } else {
        delete nextNotes[cardId];
      }
      return { ...prev, notes: nextNotes };
    });
  }, []);

  const toggleMeetingMastered = useCallback((meetingId: string) => {
    setData((prev) => {
      const next = { ...prev.meetingMastered };
      if (next[meetingId]) {
        delete next[meetingId];
      } else {
        next[meetingId] = true;
      }
      return { ...prev, meetingMastered: next };
    });
  }, []);

  const recordXiao8Result = useCallback((qid: string, result: Xiao8Result) => {
    setData((prev) => ({
      ...prev,
      xiao8History: {
        ...prev.xiao8History,
        [qid]: result,
      },
    }));
  }, []);

  const setCurrentDay = useCallback((day: number) => {
    const clamped = Math.max(1, Math.min(20, day));
    setData((prev) => ({ ...prev, currentDay: clamped }));
  }, []);

  const setExamDate = useCallback((examDate: string) => {
    setData((prev) => ({ ...prev, examDate }));
  }, []);

  const setStudyMode = useCallback((studyMode: StudyMode) => {
    setData((prev) => ({ ...prev, studyMode }));
  }, []);

  const togglePlainGuide = useCallback(() => {
    setData((prev) => ({ ...prev, showPlainGuide: !prev.showPlainGuide }));
  }, []);

  const toggleTheme = useCallback(() => {
    setData((prev) => ({
      ...prev,
      theme: (prev.theme === 'light' ? 'dark' : 'light') as ThemeMode,
    }));
  }, []);

  const importJson = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<StudyProgressData>;
      if (!parsed || typeof parsed !== 'object') return false;
      setData((prev) => ({
        ...prev,
        mastery: parsed.mastery ?? prev.mastery,
        notes: parsed.notes ?? prev.notes,
        meetingMastered: parsed.meetingMastered ?? prev.meetingMastered,
        currentDay: parsed.currentDay ?? prev.currentDay,
        examDate: parsed.examDate ?? prev.examDate,
      }));
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetProgress = useCallback(() => {
    setData((prev) => ({
      ...createInitialState(),
      theme: prev.theme,
      examDate: prev.examDate,
    }));
  }, []);

  const stats = useMemo(() => {
    let mastered = 0;
    let fuzzy = 0;
    for (const val of Object.values(data.mastery)) {
      if (val === 'mastered') mastered += 1;
      else if (val === 'fuzzy') fuzzy += 1;
    }
    const meetingsDone = Object.values(data.meetingMastered).filter(Boolean).length;
    const daysLeft = computeDaysLeft(data.examDate);
    return {
      mastered,
      fuzzy,
      unseen: 100 - mastered - fuzzy,
      meetingsDone,
      daysLeft,
    };
  }, [data.mastery, data.meetingMastered, data.examDate]);

  return {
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
    importJson,
    resetProgress,
  };
}
