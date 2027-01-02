export type AccentCode = 'en-US' | 'en-GB';

export type Difficulty = 'beginner' | 'elementary' | 'intermediate';

export type ToneStyle = 'casual' | 'polite';

export interface PhraseItem {
  id: string;
  sceneId: string;
  en: string;
  ja: string;
  ipa: string;
  linkingGuide: string;
  pronunciationTip: string;
  keyWords: string[];
  difficulty: Difficulty;
}

export interface CustomPhraseItem {
  id: string;
  ja: string;
  en: string;
  alternativeEn: string;
  tone: ToneStyle;
  ipa: string;
  linkingGuide: string;
  pronunciationTip: string;
  grammarPoint: string;
  chunks: string[];
  bestShadowingScore?: number;
  bestCompositionScore?: number;
  createdAt: number;
  usedAi: boolean;
}

export interface CompositionEvalResult {
  score: number;
  userAnswer: string;
  verdictJa: string;
  betterExpression: string;
  tipJa: string;
  usedAi: boolean;
}

export interface SuggestedReply {
  en: string;
  ja: string;
  linking: string;
}

export interface OfflineTurn {
  aiEn: string;
  aiJa: string;
  goalJa: string;
  expectedKeywords: string[];
  modelAnswer: string;
  pronunciationFocus: string;
  suggestedReplies: SuggestedReply[];
}

export interface SceneInfo {
  id: string;
  titleJa: string;
  titleEn: string;
  emoji: string;
  category: 'daily' | 'travel';
  level: Difficulty;
  descriptionJa: string;
  aiRole: string;
  userRole: string;
  openingEn: string;
  openingJa: string;
  openingSuggestions: SuggestedReply[];
  offlineTurns: OfflineTurn[];
}

export type WordMatchStatus = 'exact' | 'close' | 'missed';

export interface WordEvaluation {
  expected: string;
  spoken?: string;
  status: WordMatchStatus;
}

export interface PronunciationResult {
  score: number;
  transcript: string;
  words: WordEvaluation[];
  feedback: string[];
  audioUrl?: string;
  timestamp: number;
}

export interface WordPronunciationGuide {
  word: string;
  ipa: string;
  katakana: string;
  howToPronounceJa: string;
  mouthTipJa: string;
  linkingHintJa?: string;
  commonMistakeJa?: string;
  usedAi: boolean;
}

export interface ChatFeedback {
  naturalAlternative: string;
  feedbackJa: string;
  pronunciationFocus: string;
}

export interface ChatMessage {
  id: string;
  role: 'ai' | 'user';
  text: string;
  translationJa?: string;
  feedback?: ChatFeedback;
  timestamp: number;
}

export interface PracticeLog {
  id: string;
  phraseId: string;
  phraseEn: string;
  sceneId: string;
  score: number;
  timestamp: number;
}

export interface UserSettings {
  geminiApiKey: string;
  speechRate: number;
  accent: AccentCode;
  voiceName: string;
  autoPlayAi: boolean;
  shadowingAutoRecord: boolean;
}

export interface ProgressState {
  bestScores: Record<string, number>;
  bookmarks: string[];
  logs: PracticeLog[];
  completedRoleplays: number;
  completedReadings: string[];
  bookmarkedReadings: string[];
  streakDays: number;
  lastActiveDate: string | null;
}

export type ReadingTopicId =
  | 'daily'
  | 'travel'
  | 'work'
  | 'tech'
  | 'health'
  | 'culture'
  | 'food'
  | 'growth';

export type ReadingStyle = 'essay' | 'story' | 'article' | 'diary';

export interface ReadingSentence {
  en: string;
  ja: string;
  grammarJa?: string;
}

export interface ReadingVocab {
  word: string;
  meaningJa: string;
  noteJa?: string;
}

export interface ReadingPassage {
  id: string;
  titleEn: string;
  titleJa: string;
  topic: ReadingTopicId;
  level: Difficulty;
  style: ReadingStyle;
  sentences: ReadingSentence[];
  keyExpressions: ReadingVocab[];
  listeningTipJa: string;
  createdAt: number;
  isCustom: boolean;
  usedAi: boolean;
  personalizationNoteJa?: string;
}

export interface ReadingPreferences {
  level: Difficulty;
  topics: ReadingTopicId[];
  style: ReadingStyle;
  customInterest: string;
  includeWeakPhrases: boolean;
}

export type AppTab = 'shadowing' | 'reading' | 'custom' | 'conversation' | 'review';
