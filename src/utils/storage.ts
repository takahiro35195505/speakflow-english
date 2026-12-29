import { CustomPhraseItem, PracticeLog, ProgressState, UserSettings } from '../types';

const SETTINGS_KEY = 'speakflow_settings_v1';
const PROGRESS_KEY = 'speakflow_progress_v1';
const CUSTOM_PHRASES_KEY = 'speakflow_custom_phrases_v1';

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
  streakDays: 0,
  lastActiveDate: null,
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
    return { ...DEFAULT_PROGRESS, ...JSON.parse(raw) };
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
