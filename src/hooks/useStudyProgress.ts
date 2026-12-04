import { useCallback, useEffect, useMemo, useState } from 'react';
import type { MasteryState, StudyMode, StudyProgressData, ThemeMode, Xiao8Result } from '../types';
import { mergeProgress } from '../utils/syncMerge';

const STORAGE_KEY = 'kaoyan-politics-27-v1';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDefaultExamDate(): string {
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
    updatedAt: 0,
    masteryAt: {},
    notesAt: {},
    meetingMasteredAt: {},
    xiao8HistoryAt: {},
    examDateAt: 0,
    currentDayAt: 0,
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
      masteryAt: parsed.masteryAt ?? {},
      notesAt: parsed.notesAt ?? {},
      meetingMasteredAt: parsed.meetingMasteredAt ?? {},
      xiao8HistoryAt: parsed.xiao8HistoryAt ?? {},
      updatedAt: parsed.updatedAt ?? 0,
      examDateAt: parsed.examDateAt ?? 0,
      currentDayAt: parsed.currentDayAt ?? 0,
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
    const now = Date.now();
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
        masteryAt: { ...(prev.masteryAt ?? {}), [cardId]: now },
        updatedAt: now,
        reviewCount: prev.reviewCount + 1,
        lastStudyDate: today,
        streakDays: streak,
      };
    });
  }, []);

  const setCardNote = useCallback((cardId: number, note: string) => {
    const now = Date.now();
    setData((prev) => {
      const nextNotes = { ...prev.notes };
      if (note.trim()) {
        nextNotes[cardId] = note;
      } else {
        delete nextNotes[cardId];
      }
      return {
        ...prev,
        notes: nextNotes,
        notesAt: { ...(prev.notesAt ?? {}), [cardId]: now },
        updatedAt: now,
      };
    });
  }, []);

  const toggleMeetingMastered = useCallback((meetingId: string) => {
    const now = Date.now();
    setData((prev) => {
      const next = { ...prev.meetingMastered };
      if (next[meetingId]) {
        delete next[meetingId];
      } else {
        next[meetingId] = true;
      }
      return {
        ...prev,
        meetingMastered: next,
        meetingMasteredAt: { ...(prev.meetingMasteredAt ?? {}), [meetingId]: now },
        updatedAt: now,
      };
    });
  }, []);

  const recordXiao8Result = useCallback((qid: string, result: Xiao8Result) => {
    const now = Date.now();
    setData((prev) => ({
      ...prev,
      xiao8History: {
        ...prev.xiao8History,
        [qid]: result,
      },
      xiao8HistoryAt: {
        ...(prev.xiao8HistoryAt ?? {}),
        [qid]: now,
      },
      updatedAt: now,
    }));
  }, []);

  const setCurrentDay = useCallback((day: number) => {
    const now = Date.now();
    const clamped = Math.max(1, Math.min(20, day));
    setData((prev) => ({
      ...prev,
      currentDay: clamped,
      currentDayAt: now,
      updatedAt: now,
    }));
  }, []);

  const setExamDate = useCallback((examDate: string) => {
    const now = Date.now();
    setData((prev) => ({
      ...prev,
      examDate,
      examDateAt: now,
      updatedAt: now,
    }));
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

  const applySyncedData = useCallback((merged: StudyProgressData) => {
    setData((prev) => ({
      ...merged,
      // Always preserve local UI preferences on the current device
      theme: prev.theme,
      studyMode: prev.studyMode,
      showPlainGuide: prev.showPlainGuide,
    }));
  }, []);

  const importJson = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<StudyProgressData>;
      if (!parsed || typeof parsed !== 'object') return false;
      const now = Date.now();
      setData((prev) => {
        const merged = mergeProgress(prev, parsed);
        return {
          ...merged,
          updatedAt: Math.max(merged.updatedAt ?? 0, now),
        };
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetProgress = useCallback(() => {
    const now = Date.now();
    setData((prev) => {
      // Write deletion tombstones so connected devices also respect an explicit reset
      const masteryAt: Record<number, number> = { ...(prev.masteryAt ?? {}) };
      for (const k of Object.keys(prev.mastery)) masteryAt[Number(k)] = now;
      const notesAt: Record<number, number> = { ...(prev.notesAt ?? {}) };
      for (const k of Object.keys(prev.notes)) notesAt[Number(k)] = now;
      const meetingMasteredAt: Record<string, number> = { ...(prev.meetingMasteredAt ?? {}) };
      for (const k of Object.keys(prev.meetingMastered)) meetingMasteredAt[k] = now;
      const xiao8HistoryAt: Record<string, number> = { ...(prev.xiao8HistoryAt ?? {}) };
      for (const k of Object.keys(prev.xiao8History)) xiao8HistoryAt[k] = now;

      return {
        ...createInitialState(),
        theme: prev.theme,
        studyMode: prev.studyMode,
        showPlainGuide: prev.showPlainGuide,
        examDate: prev.examDate,
        examDateAt: prev.examDateAt ?? 0,
        updatedAt: now,
        masteryAt,
        notesAt,
        meetingMasteredAt,
        xiao8HistoryAt,
        currentDayAt: now,
      };
    });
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
    applySyncedData,
    importJson,
    resetProgress,
  };
}
