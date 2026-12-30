import {
  CustomPhraseItem,
  PracticeLog,
  ProgressState,
  ReadingPassage,
  ReadingPreferences,
  UserSettings,
} from '../types';

const SETTINGS_KEY = 'speakflow_settings_v1';
const PROGRESS_KEY = 'speakflow_progress_v1';
const CUSTOM_PHRASES_KEY = 'speakflow_custom_phrases_v1';
const READING_PREFS_KEY = 'speakflow_reading_prefs_v1';
const SAVED_READINGS_KEY = 'speakflow_saved_readings_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  geminiApiKey: '',
  speechRate: 0.95,
  accent: 'en-US',
  voiceName: '',
  autoPlayAi: true,
  shadowingAutoRecord: false,
};

export const DEFAULT_PROGRESS: ProgressState = {
  bestScores: {},
  bookmarks: [],
  logs: [],
  completedRoleplays: 0,
  completedReadings: [],
  bookmarkedReadings: [],
  streakDays: 0,
  lastActiveDate: null,
};

export const DEFAULT_READING_PREFS: ReadingPreferences = {
  level: 'elementary',
  topics: ['daily', 'travel'],
  style: 'essay',
  customInterest: '',
  includeWeakPhrases: true,
};

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedReadings: Array.isArray(parsed?.completedReadings)
        ? parsed.completedReadings
        : [],
      bookmarkedReadings: Array.isArray(parsed?.bookmarkedReadings)
        ? parsed.bookmarkedReadings
        : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: ProgressState): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
}

function getTodayString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function updateStreak(prev: ProgressState): { streakDays: number; lastActiveDate: string } {
  const today = getTodayString();
  if (prev.lastActiveDate === today) {
    return { streakDays: Math.max(1, prev.streakDays), lastActiveDate: today };
  }
  if (!prev.lastActiveDate) {
    return { streakDays: 1, lastActiveDate: today };
  }
  const prevDate = new Date(prev.lastActiveDate + 'T00:00:00');
  const todayDate = new Date(today + 'T00:00:00');
  const diffDays = Math.round((todayDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) {
    return { streakDays: prev.streakDays + 1, lastActiveDate: today };
  }
  return { streakDays: 1, lastActiveDate: today };
}

export function recordPracticeAttempt(
  prev: ProgressState,
  log: Omit<PracticeLog, 'id' | 'timestamp'>
): ProgressState {
  const streak = updateStreak(prev);
  const currentBest = prev.bestScores[log.phraseId] ?? 0;
  const nextEntry: PracticeLog = {
    ...log,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  };

  const next: ProgressState = {
    ...prev,
    ...streak,
    bestScores: {
      ...prev.bestScores,
      [log.phraseId]: Math.max(currentBest, log.score),
    },
    logs: [nextEntry, ...prev.logs].slice(0, 60),
  };
  saveProgress(next);
  return next;
}

export function toggleBookmark(prev: ProgressState, phraseId: string): ProgressState {
  const exists = prev.bookmarks.includes(phraseId);
  const bookmarks = exists
    ? prev.bookmarks.filter((id) => id !== phraseId)
    : [phraseId, ...prev.bookmarks];
  const next: ProgressState = { ...prev, bookmarks };
  saveProgress(next);
  return next;
}

export function recordRoleplayTurn(prev: ProgressState): ProgressState {
  const streak = updateStreak(prev);
  const next: ProgressState = {
    ...prev,
    ...streak,
    completedRoleplays: prev.completedRoleplays + 1,
  };
  saveProgress(next);
  return next;
}

export function toggleReadingCompleted(
  prev: ProgressState,
  readingId: string
): ProgressState {
  const exists = prev.completedReadings.includes(readingId);
  const completedReadings = exists
    ? prev.completedReadings.filter((id) => id !== readingId)
    : [readingId, ...prev.completedReadings];
  const streak = exists ? {} : updateStreak(prev);
  const next: ProgressState = {
    ...prev,
    ...streak,
    completedReadings,
  };
  saveProgress(next);
  return next;
}

export function markReadingCompletedOnce(
  prev: ProgressState,
  readingId: string
): ProgressState {
  if (prev.completedReadings.includes(readingId)) return prev;
  const streak = updateStreak(prev);
  const next: ProgressState = {
    ...prev,
    ...streak,
    completedReadings: [readingId, ...prev.completedReadings],
  };
  saveProgress(next);
  return next;
}

export function toggleReadingBookmark(
  prev: ProgressState,
  readingId: string
): ProgressState {
  const exists = prev.bookmarkedReadings.includes(readingId);
  const bookmarkedReadings = exists
    ? prev.bookmarkedReadings.filter((id) => id !== readingId)
    : [readingId, ...prev.bookmarkedReadings];
  const next: ProgressState = { ...prev, bookmarkedReadings };
  saveProgress(next);
  return next;
}

export function loadCustomPhrases(): CustomPhraseItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PHRASES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomPhrases(items: CustomPhraseItem[]): void {
  try {
    localStorage.setItem(CUSTOM_PHRASES_KEY, JSON.stringify(items.slice(0, 50)));
  } catch {
    // ignore quota errors
  }
}

export function loadReadingPrefs(): ReadingPreferences {
  try {
    const raw = localStorage.getItem(READING_PREFS_KEY);
    if (!raw) return DEFAULT_READING_PREFS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_READING_PREFS,
      ...parsed,
      topics:
        Array.isArray(parsed?.topics) && parsed.topics.length > 0
          ? parsed.topics
          : DEFAULT_READING_PREFS.topics,
    };
  } catch {
    return DEFAULT_READING_PREFS;
  }
}

export function saveReadingPrefs(prefs: ReadingPreferences): void {
  try {
    localStorage.setItem(READING_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}

export function loadSavedReadings(): ReadingPassage[] {
  try {
    const raw = localStorage.getItem(SAVED_READINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSavedReadings(items: ReadingPassage[]): void {
  try {
    localStorage.setItem(SAVED_READINGS_KEY, JSON.stringify(items.slice(0, 40)));
  } catch {
    // ignore quota errors
  }
}
