import type { MasteryState, StudyProgressData, Xiao8Result } from '../types';

export interface SyncedProgressPayload {
  schemaVersion: 1;
  mastery: Record<number, MasteryState>;
  notes: Record<number, string>;
  meetingMastered: Record<string, boolean>;
  xiao8History: Record<string, Xiao8Result>;
  currentDay: number;
  examDate: string;
  reviewCount: number;
  lastStudyDate: string;
  streakDays: number;
  updatedAt: number;
  masteryAt: Record<number, number>;
  notesAt: Record<number, number>;
  meetingMasteredAt: Record<string, number>;
  xiao8HistoryAt: Record<string, number>;
  examDateAt: number;
  currentDayAt: number;
}

const MASTERY_RANK: Record<MasteryState, number> = {
  unseen: 0,
  fuzzy: 1,
  mastered: 2,
};

export function toSyncedPayload(data: StudyProgressData): SyncedProgressPayload {
  return {
    schemaVersion: 1,
    mastery: data.mastery ?? {},
    notes: data.notes ?? {},
    meetingMastered: data.meetingMastered ?? {},
    xiao8History: data.xiao8History ?? {},
    currentDay: data.currentDay ?? 1,
    examDate: data.examDate ?? '',
    reviewCount: data.reviewCount ?? 0,
    lastStudyDate: data.lastStudyDate ?? '',
    streakDays: data.streakDays ?? 1,
    updatedAt: data.updatedAt ?? 0,
    masteryAt: data.masteryAt ?? {},
    notesAt: data.notesAt ?? {},
    meetingMasteredAt: data.meetingMasteredAt ?? {},
    xiao8HistoryAt: data.xiao8HistoryAt ?? {},
    examDateAt: data.examDateAt ?? 0,
    currentDayAt: data.currentDayAt ?? 0,
  };
}

function sortedKeys<T>(obj: Record<string | number, T> | undefined): [string, T][] {
  if (!obj) return [];
  return Object.keys(obj)
    .sort()
    .map((k) => [k, obj[k]]);
}

/**
 * Canonical fingerprint of the synced portion of progress (excludes local UI prefs like theme).
 * Used to detect real changes before pushing or updating React state.
 */
export function computeSyncFingerprint(data: Partial<StudyProgressData> | null | undefined): string {
  if (!data) return '';
  return JSON.stringify({
    mastery: sortedKeys(data.mastery),
    notes: sortedKeys(data.notes),
    meetingMastered: sortedKeys(data.meetingMastered),
    xiao8History: sortedKeys(data.xiao8History),
    currentDay: data.currentDay ?? 1,
    examDate: data.examDate ?? '',
    reviewCount: data.reviewCount ?? 0,
    lastStudyDate: data.lastStudyDate ?? '',
    streakDays: data.streakDays ?? 1,
    masteryAt: sortedKeys(data.masteryAt),
    notesAt: sortedKeys(data.notesAt),
    meetingMasteredAt: sortedKeys(data.meetingMasteredAt),
    xiao8HistoryAt: sortedKeys(data.xiao8HistoryAt),
    examDateAt: data.examDateAt ?? 0,
    currentDayAt: data.currentDayAt ?? 0,
  });
}

/**
 * Conflict-free per-item Last-Write-Wins merge between local device and remote Gist.
 * Keeps device-local display settings (theme, studyMode, showPlainGuide) untouched.
 */
export function mergeProgress(
  local: StudyProgressData,
  remote: Partial<StudyProgressData> | null | undefined
): StudyProgressData {
  if (!remote || typeof remote !== 'object') {
    return local;
  }

  // 1. Merge card mastery per cardId
  const mastery: Record<number, MasteryState> = {};
  const masteryAt: Record<number, number> = {};
  const masteryIds = new Set<number>([
    ...Object.keys(local.mastery ?? {}).map(Number),
    ...Object.keys(remote.mastery ?? {}).map(Number),
    ...Object.keys(local.masteryAt ?? {}).map(Number),
    ...Object.keys(remote.masteryAt ?? {}).map(Number),
  ]);
  for (const id of masteryIds) {
    if (!Number.isFinite(id)) continue;
    const lVal = local.mastery?.[id];
    const rVal = remote.mastery?.[id];
    const lTs = local.masteryAt?.[id] ?? (lVal ? 1 : 0);
    const rTs = remote.masteryAt?.[id] ?? (rVal ? 1 : 0);
    if (rTs > lTs) {
      if (rVal && rVal !== 'unseen') mastery[id] = rVal;
      if (rTs > 1) masteryAt[id] = rTs;
    } else if (lTs > rTs) {
      if (lVal && lVal !== 'unseen') mastery[id] = lVal;
      if (lTs > 1) masteryAt[id] = lTs;
    } else {
      const pick =
        (MASTERY_RANK[rVal ?? 'unseen'] ?? 0) > (MASTERY_RANK[lVal ?? 'unseen'] ?? 0) ? rVal : lVal;
      if (pick && pick !== 'unseen') mastery[id] = pick;
      if (lTs > 1) masteryAt[id] = lTs;
    }
  }

  // 2. Merge notes per cardId
  const notes: Record<number, string> = {};
  const notesAt: Record<number, number> = {};
  const noteIds = new Set<number>([
    ...Object.keys(local.notes ?? {}).map(Number),
    ...Object.keys(remote.notes ?? {}).map(Number),
    ...Object.keys(local.notesAt ?? {}).map(Number),
    ...Object.keys(remote.notesAt ?? {}).map(Number),
  ]);
  for (const id of noteIds) {
    if (!Number.isFinite(id)) continue;
    const lVal = local.notes?.[id];
    const rVal = remote.notes?.[id];
    const lTs = local.notesAt?.[id] ?? (lVal ? 1 : 0);
    const rTs = remote.notesAt?.[id] ?? (rVal ? 1 : 0);
    if (rTs > lTs) {
      if (rVal && rVal.trim()) notes[id] = rVal;
      if (rTs > 1) notesAt[id] = rTs;
    } else if (lTs > rTs) {
      if (lVal && lVal.trim()) notes[id] = lVal;
      if (lTs > 1) notesAt[id] = lTs;
    } else {
      const pick = (rVal?.length ?? 0) > (lVal?.length ?? 0) ? rVal : lVal;
      if (pick && pick.trim()) notes[id] = pick;
      if (lTs > 1) notesAt[id] = lTs;
    }
  }

  // 3. Merge meetingMastered per meetingId
  const meetingMastered: Record<string, boolean> = {};
  const meetingMasteredAt: Record<string, number> = {};
  const meetingIds = new Set<string>([
    ...Object.keys(local.meetingMastered ?? {}),
    ...Object.keys(remote.meetingMastered ?? {}),
    ...Object.keys(local.meetingMasteredAt ?? {}),
    ...Object.keys(remote.meetingMasteredAt ?? {}),
  ]);
  for (const id of meetingIds) {
    const lVal = Boolean(local.meetingMastered?.[id]);
    const rVal = Boolean(remote.meetingMastered?.[id]);
    const lTs = local.meetingMasteredAt?.[id] ?? (lVal ? 1 : 0);
    const rTs = remote.meetingMasteredAt?.[id] ?? (rVal ? 1 : 0);
    if (rTs > lTs) {
      if (rVal) meetingMastered[id] = true;
      if (rTs > 1) meetingMasteredAt[id] = rTs;
    } else if (lTs > rTs) {
      if (lVal) meetingMastered[id] = true;
      if (lTs > 1) meetingMasteredAt[id] = lTs;
    } else {
      if (lVal || rVal) meetingMastered[id] = true;
      if (lTs > 1) meetingMasteredAt[id] = lTs;
    }
  }

  // 4. Merge Xiao 8 question history per qid
  const xiao8History: Record<string, Xiao8Result> = {};
  const xiao8HistoryAt: Record<string, number> = {};
  const x8Ids = new Set<string>([
    ...Object.keys(local.xiao8History ?? {}),
    ...Object.keys(remote.xiao8History ?? {}),
    ...Object.keys(local.xiao8HistoryAt ?? {}),
    ...Object.keys(remote.xiao8HistoryAt ?? {}),
  ]);
  for (const id of x8Ids) {
    const lVal = local.xiao8History?.[id];
    const rVal = remote.xiao8History?.[id];
    const lTs = local.xiao8HistoryAt?.[id] ?? (lVal ? 1 : 0);
    const rTs = remote.xiao8HistoryAt?.[id] ?? (rVal ? 1 : 0);
    if (rTs > lTs) {
      if (rVal) xiao8History[id] = rVal;
      if (rTs > 1) xiao8HistoryAt[id] = rTs;
    } else if (lTs > rTs) {
      if (lVal) xiao8History[id] = lVal;
      if (lTs > 1) xiao8HistoryAt[id] = lTs;
    } else {
      const pick = lVal ?? rVal;
      if (pick) xiao8History[id] = pick;
      if (lTs > 1) xiao8HistoryAt[id] = lTs;
    }
  }

  // 5. Merge scalar progress fields
  const lDayTs = local.currentDayAt ?? 0;
  const rDayTs = remote.currentDayAt ?? 0;
  const currentDay =
    rDayTs > lDayTs
      ? (remote.currentDay ?? local.currentDay)
      : lDayTs > rDayTs
        ? local.currentDay
        : Math.max(local.currentDay, remote.currentDay ?? 1);
  const currentDayAt = Math.max(lDayTs, rDayTs);

  const lExamTs = local.examDateAt ?? 0;
  const rExamTs = remote.examDateAt ?? 0;
  const examDate = rExamTs > lExamTs && remote.examDate ? remote.examDate : local.examDate;
  const examDateAt = Math.max(lExamTs, rExamTs);

  const lDate = local.lastStudyDate ?? '';
  const rDate = remote.lastStudyDate ?? '';
  let lastStudyDate = lDate;
  let streakDays = local.streakDays;
  if (rDate > lDate) {
    lastStudyDate = rDate;
    streakDays = remote.streakDays ?? local.streakDays;
  } else if (rDate === lDate) {
    streakDays = Math.max(local.streakDays, remote.streakDays ?? 1);
  }

  return {
    ...local,
    mastery,
    notes,
    meetingMastered,
    xiao8History,
    currentDay: Math.max(1, Math.min(20, currentDay)),
    examDate,
    reviewCount: Math.max(local.reviewCount, remote.reviewCount ?? 0),
    lastStudyDate,
    streakDays,
    updatedAt: Math.max(local.updatedAt ?? 0, remote.updatedAt ?? 0),
    masteryAt,
    notesAt,
    meetingMasteredAt,
    xiao8HistoryAt,
    examDateAt,
    currentDayAt,
  };
}
