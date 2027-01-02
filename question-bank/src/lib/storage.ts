import type { AttemptRecord, CustomQuestion, PracticeMeta, SkillProgress } from '../types/bank';

const KEY_PROGRESS = 'mihur_qb_progress_v1';
const KEY_META = 'mihur_qb_meta_v1';
const KEY_CUSTOM = 'mihur_qb_custom_v1';
const KEY_ATTEMPTS = 'mihur_qb_attempts_v1';
const KEY_DRILLS = 'mihur_qb_drills_v1';

export interface DrillBestRecord {
  levelId: string;
  bestAccuracy: number;
  bestTimeSeconds: number;
  passed: boolean;
  lastDate: string;
  sheetCount: number;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota errors */
  }
}

export function loadProgressMap(): Record<string, SkillProgress> {
  return readJson<Record<string, SkillProgress>>(KEY_PROGRESS, {});
}

export function saveProgressMap(map: Record<string, SkillProgress>): void {
  writeJson(KEY_PROGRESS, map);
}

export function loadPracticeMeta(): PracticeMeta {
  return readJson<PracticeMeta>(KEY_META, {
    daysStreak: 0,
    totalTimeSeconds: 0,
  });
}

export function savePracticeMeta(meta: PracticeMeta): void {
  writeJson(KEY_META, meta);
}

export function bumpDayStreak(prev: PracticeMeta): PracticeMeta {
  const today = new Date().toISOString().slice(0, 10);
  if (prev.lastPracticeDate === today) return prev;
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);
  const nextStreak = prev.lastPracticeDate === yesterday ? prev.daysStreak + 1 : 1;
  return { ...prev, daysStreak: nextStreak, lastPracticeDate: today };
}

export function loadCustomQuestions(): CustomQuestion[] {
  return readJson<CustomQuestion[]>(KEY_CUSTOM, []);
}

export function saveCustomQuestions(items: CustomQuestion[]): void {
  writeJson(KEY_CUSTOM, items);
}

export function loadAttempts(): AttemptRecord[] {
  return readJson<AttemptRecord[]>(KEY_ATTEMPTS, []);
}

export function saveAttempts(items: AttemptRecord[]): void {
  writeJson(KEY_ATTEMPTS, items.slice(0, 80));
}

export function loadDrillBests(): Record<string, DrillBestRecord> {
  return readJson<Record<string, DrillBestRecord>>(KEY_DRILLS, {});
}

export function saveDrillBests(map: Record<string, DrillBestRecord>): void {
  writeJson(KEY_DRILLS, map);
}

export function clearAllProgress(): void {
  try {
    window.localStorage.removeItem(KEY_PROGRESS);
    window.localStorage.removeItem(KEY_META);
    window.localStorage.removeItem(KEY_ATTEMPTS);
    window.localStorage.removeItem(KEY_DRILLS);
  } catch {
    /* ignore */
  }
}

/** Wipe all browser-stored learner state (progress, attempts, drills, and custom questions) on sign-out. */
export function clearAllLocalData(): void {
  clearAllProgress();
  try {
    window.localStorage.removeItem(KEY_CUSTOM);
  } catch {
    /* ignore */
  }
}
