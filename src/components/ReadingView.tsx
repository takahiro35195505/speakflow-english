import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  GraduationCap,
  HardDrive,
  Headphones,
  Loader2,
  Lock,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { PHRASES } from '../data/curriculum';
import {
  BUILTIN_READINGS,
  getPassageFullEnglish,
  getPassageStats,
  getStyleMeta,
  getTopicMeta,
  READING_DIFFICULTY_LABEL,
  READING_STYLES,
  READING_TOPICS,
} from '../data/readings';
import {
  explainReadingGrammar,
  generatePersonalizedReading,
  synthesizeReadingAudio,
} from '../services/aiTutor';
import {
  estimateSentenceIndex,
  formatAudioTime,
  getSilentWavDataUrl,
  setMediaSessionHandlers,
  updateMediaSessionMetadata,
  updateMediaSessionPlayback,
} from '../services/backgroundAudio';
import {
  speakEnglish,
  speakSentences,
  SpeechPlaybackController,
  stopSpeaking,
} from '../services/speech';
import {
  CustomPhraseItem,
  Difficulty,
  ProgressState,
  ReadingPassage,
  ReadingPreferences,
  ReadingStyle,
  ReadingTopicId,
  UserSettings,
} from '../types';
import {
  buildReadingAudioCacheKey,
  deleteCachedAudioForPassage,
  getCachedAudioBlob,
  saveCachedAudioBlob,
} from '../utils/audioCache';

interface ReadingViewProps {
  settings: UserSettings;
  progress: ProgressState;
  customPhrases: CustomPhraseItem[];
  prefs: ReadingPreferences;
  savedReadings: ReadingPassage[];
  onUpdatePrefs: (patch: Partial<ReadingPreferences>) => void;
  onAddReading: (passage: ReadingPassage) => void;
  onUpdateReading: (id: string, patch: Partial<ReadingPassage>) => void;
  onDeleteReading: (id: string) => void;
  onToggleReadingCompleted: (id: string) => void;
  onMarkReadingCompletedOnce: (id: string) => void;
  onToggleReadingBookmark: (id: string) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onOpenSettings: () => void;
}

type ReadingLayoutMode = 'interleaved' | 'paragraph';
type LibraryFilter = 'recommended' | 'all' | 'custom' | 'bookmarked' | 'unread';

const LEVELS: Difficulty[] = ['beginner', 'elementary', 'intermediate'];

export const ReadingView: React.FC<ReadingViewProps> = ({
  settings,
  progress,
  customPhrases,
  prefs,
  savedReadings,
  onUpdatePrefs,
  onAddReading,
  onUpdateReading,
  onDeleteReading,
  onToggleReadingCompleted,
  onMarkReadingCompletedOnce,
  onToggleReadingBookmark,
  onUpdateSettings,
  onOpenSettings,
}) => {
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingGrammar, setIsLoadingGrammar] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [layoutMode, setLayoutMode] = useState<ReadingLayoutMode>('interleaved');
  const [showJapanese, setShowJapanese] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);
  const [showGrammar, setShowGrammar] = useState(true);
  const [loopListening, setLoopListening] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('recommended');

  // Audio playback state (supports both HTML <audio> Gemini TTS and Web Speech fallback)
  const [isPlayingFull, setIsPlayingFull] = useState(false);
  const [isPausedAudio, setIsPausedAudio] = useState(false);
  const [isSynthesizingAudio, setIsSynthesizingAudio] = useState(false);
  const [isAudioCached, setIsAudioCached] = useState(false);
  const [isUsingBackgroundAudio, setIsUsingBackgroundAudio] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number | null>(null);
  const [playingVocab, setPlayingVocab] = useState<string | null>(null);
  const [justFinishedListening, setJustFinishedListening] = useState(false);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const cachedObjectUrlRef = useRef<string | null>(null);
  const cachedUrlKeyRef = useRef<string | null>(null);
  const synthesisGenRef = useRef(0);
  const isSilentUnlockRef = useRef(false);
  const autoPlayAfterSwitchRef = useRef(false);

  const controllerRef = useRef<SpeechPlaybackController | null>(null);
  const loopRef = useRef(loopListening);
  loopRef.current = loopListening;
  const rateRef = useRef(settings.speechRate);
  rateRef.current = settings.speechRate;

  const hasApiKey = Boolean(settings.geminiApiKey.trim());

  // Score passages against user's preferences for "recommended" sorting
  const matchScore = (p: ReadingPassage): number => {
    let score = 0;
    if (p.isCustom) score += 8;
    if (prefs.topics.includes(p.topic)) score += 5;
    if (p.level === prefs.level) score += 4;
    if (p.style === prefs.style) score += 2;
    if (!progress.completedReadings.includes(p.id)) score += 2;
    return score;
  };

  const allPassages = useMemo(() => {
    return [...savedReadings, ...BUILTIN_READINGS];
  }, [savedReadings]);

  const filteredPassages = useMemo(() => {
    const list = allPassages.filter((p) => {
      if (libraryFilter === 'custom') return p.isCustom;
      if (libraryFilter === 'bookmarked') return progress.bookmarkedReadings.includes(p.id);
      if (libraryFilter === 'unread') return !progress.completedReadings.includes(p.id);
      return true;
    });

    if (libraryFilter === 'recommended') {
      return [...list].sort((a, b) => {
        const diff = matchScore(b) - matchScore(a);
        if (diff !== 0) return diff;
        return b.createdAt - a.createdAt;
      });
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allPassages, libraryFilter, prefs, progress.bookmarkedReadings, progress.completedReadings]);

  const [selectedId, setSelectedId] = useState<string>(() => {
    const initial = [...savedReadings, ...BUILTIN_READINGS].sort(
      (a, b) => matchScore(b) - matchScore(a)
    );
    return initial[0]?.id ?? BUILTIN_READINGS[0].id;
  });

  const activePassage =
    allPassages.find((p) => p.id === selectedId) ??
    filteredPassages[0] ??
    BUILTIN_READINGS[0];

  const activePassageRef = useRef(activePassage);
  activePassageRef.current = activePassage;

  const stats = useMemo(() => getPassageStats(activePassage), [activePassage]);
  const topicMeta = getTopicMeta(activePassage.topic);
  const styleMeta = getStyleMeta(activePassage.style);
  const isCompleted = progress.completedReadings.includes(activePassage.id);
  const isBookmarked = progress.bookmarkedReadings.includes(activePassage.id);

  // Prev / Next navigation within current filtered list
  const navList = filteredPassages.length > 0 ? filteredPassages : allPassages;
  const currentNavIdx = navList.findIndex((p) => p.id === activePassage.id);

  const navigateRelative = (delta: number, autoPlay = false) => {
    if (navList.length <= 1) return;
    const nextIdx =
      currentNavIdx < 0
        ? 0
        : (currentNavIdx + delta + navList.length) % navList.length;
    autoPlayAfterSwitchRef.current = autoPlay;
    setSelectedId(navList[nextIdx].id);
  };

  const navigateRef = useRef(navigateRelative);
  navigateRef.current = navigateRelative;

  // Gather weak/bookmarked/custom phrases for AI personalization
  const personalPhrases = useMemo(() => {
    const collected: string[] = [];
    for (const c of customPhrases.slice(0, 4)) {
      collected.push(c.en);
    }
    for (const id of progress.bookmarks.slice(0, 4)) {
      const found = PHRASES.find((p) => p.id === id);
      if (found) collected.push(found.en);
    }
    const weak = Object.entries(progress.bestScores)
      .filter(([, score]) => score < 80)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 4);
    for (const [id] of weak) {
      const found = PHRASES.find((p) => p.id === id);
      if (found && !collected.includes(found.en)) {
        collected.push(found.en);
      }
    }
    return collected;
  }, [customPhrases, progress.bookmarks, progress.bestScores]);

  const revokeCachedUrl = () => {
    if (cachedObjectUrlRef.current) {
      URL.revokeObjectURL(cachedObjectUrlRef.current);
      cachedObjectUrlRef.current = null;
      cachedUrlKeyRef.current = null;
    }
  };

  const stopAudioElement = () => {
    synthesisGenRef.current += 1;
    isSilentUnlockRef.current = false;
    const el = audioElRef.current;
    if (el) {
      el.pause();
      try {
        el.currentTime = 0;
      } catch {
        // ignore if media not loaded yet
      }
    }
    setIsSynthesizingAudio(false);
    setIsPausedAudio(false);
    setAudioCurrentTime(0);
    updateMediaSessionPlayback('none');
  };

  const stopPlayback = () => {
    controllerRef.current?.stop();
    controllerRef.current = null;
    stopSpeaking();
    stopAudioElement();
    setIsPlayingFull(false);
    setIsUsingBackgroundAudio(false);
    setActiveSentenceIdx(null);
    setPlayingVocab(null);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
      revokeCachedUrl();
      setMediaSessionHandlers(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync loop and playbackRate live onto the <audio> element
  useEffect(() => {
    const el = audioElRef.current;
    if (el && !isSilentUnlockRef.current) {
      el.loop = loopListening;
    }
  }, [loopListening]);

  useEffect(() => {
    const el = audioElRef.current;
    if (el && !isSilentUnlockRef.current) {
      el.playbackRate = settings.speechRate;
      if (isUsingBackgroundAudio && !el.paused) {
        updateMediaSessionPlayback('playing', {
          duration: el.duration,
          currentTime: el.currentTime,
          playbackRate: settings.speechRate,
        });
      }
    }
  }, [settings.speechRate, isUsingBackgroundAudio]);

  // Pre-warm IndexedDB audio cache whenever passage or accent changes
  useEffect(() => {
    const shouldAutoPlay = autoPlayAfterSwitchRef.current;
    autoPlayAfterSwitchRef.current = false;

    stopPlayback();
    setJustFinishedListening(false);
    setErrorMsg(null);
    setAudioDuration(0);
    setIsAudioCached(false);
    revokeCachedUrl();

    const cacheKey = buildReadingAudioCacheKey(activePassage.id, settings.accent);
    let cancelled = false;

    (async () => {
      const blob = await getCachedAudioBlob(cacheKey);
      if (cancelled) return;
      if (blob) {
        const url = URL.createObjectURL(blob);
        cachedObjectUrlRef.current = url;
        cachedUrlKeyRef.current = cacheKey;
        setIsAudioCached(true);
        const el = audioElRef.current;
        if (el) {
          el.src = url;
          el.load();
        }
        if (shouldAutoPlay) {
          startBackgroundAudioPlayback(url, activePassage);
        }
      } else if (shouldAutoPlay && hasApiKey) {
        handlePlayFull(0);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePassage.id, settings.accent]);

  const registerLockScreenControls = (passage: ReadingPassage) => {
    updateMediaSessionMetadata(passage);
    setMediaSessionHandlers({
      onPlay: () => {
        const el = audioElRef.current;
        if (el && el.src && !isSilentUnlockRef.current) {
          el.playbackRate = rateRef.current;
          el.loop = loopRef.current;
          el.play().catch(() => {});
        }
      },
      onPause: () => {
        audioElRef.current?.pause();
      },
      onStop: () => {
        stopPlayback();
      },
      onPrev: () => {
        navigateRef.current(-1, true);
      },
      onNext: () => {
        navigateRef.current(1, true);
      },
      onSeekBackward: () => {
        const el = audioElRef.current;
        if (el && Number.isFinite(el.duration)) {
          el.currentTime = Math.max(0, el.currentTime - 5);
        }
      },
      onSeekForward: () => {
        const el = audioElRef.current;
        if (el && Number.isFinite(el.duration)) {
          el.currentTime = Math.min(el.duration, el.currentTime + 5);
        }
      },
      onSeekTo: (time) => {
        const el = audioElRef.current;
        if (el && Number.isFinite(el.duration)) {
          el.currentTime = Math.max(0, Math.min(time, el.duration));
        }
      },
    });
  };

  const startBackgroundAudioPlayback = async (
    url: string,
    passage: ReadingPassage,
    startTimeSeconds?: number
  ) => {
    const el = audioElRef.current;
    if (!el) return;

    isSilentUnlockRef.current = false;
    if (el.src !== url) {
      el.src = url;
    }
    el.loop = loopRef.current;
    el.playbackRate = rateRef.current;
    if (typeof startTimeSeconds === 'number') {
      el.currentTime = startTimeSeconds;
    }

    registerLockScreenControls(passage);
    setIsUsingBackgroundAudio(true);
    setIsPausedAudio(false);

    try {
      await el.play();
      setIsPlayingFull(true);
      updateMediaSessionPlayback('playing', {
        duration: el.duration || 0,
        currentTime: el.currentTime || 0,
        playbackRate: el.playbackRate,
      });
    } catch {
      setIsPlayingFull(false);
      setIsPausedAudio(true);
      setErrorMsg(
        '音声の再生がブロックされました。もう一度「英語で聴く」ボタンを押してみてください。'
      );
    }
  };

  const startBrowserSpeechFallback = (startIndex = 0) => {
    const lines = activePassage.sentences.map((s) => s.en);
    setIsUsingBackgroundAudio(false);
    setIsPausedAudio(false);
    setIsPlayingFull(true);

    controllerRef.current = speakSentences(lines, {
      rate: settings.speechRate,
      accent: settings.accent,
      voiceName: settings.voiceName,
      startIndex,
      loop: loopRef.current,
      onSentenceStart: (idx) => {
        setActiveSentenceIdx(idx);
      },
      onComplete: () => {
        setIsPlayingFull(false);
        setActiveSentenceIdx(null);
        controllerRef.current = null;
        if (startIndex === 0) {
          onMarkReadingCompletedOnce(activePassage.id);
          setJustFinishedListening(true);
        }
      },
      onError: () => {
        setIsPlayingFull(false);
        setActiveSentenceIdx(null);
        controllerRef.current = null;
      },
    });
  };

  const handlePlayFull = async (startIndex = 0) => {
    setErrorMsg(null);
    setJustFinishedListening(false);
    setPlayingVocab(null);
    controllerRef.current?.stop();
    controllerRef.current = null;
    stopSpeaking();

    const cacheKey = buildReadingAudioCacheKey(activePassage.id, settings.accent);

    // 1. If real WAV audio is already cached in memory, play synchronously (best for iOS Safari)
    if (cachedObjectUrlRef.current && cachedUrlKeyRef.current === cacheKey) {
      await startBackgroundAudioPlayback(
        cachedObjectUrlRef.current,
        activePassage,
        startIndex === 0 ? 0 : undefined
      );
      return;
    }

    // 2. If Gemini API key is configured, synthesize real WAV audio for screen-off playback
    if (hasApiKey) {
      const genToken = ++synthesisGenRef.current;
      const el = audioElRef.current;

      // Synchronously unlock the <audio> element inside the tap gesture for iOS Safari
      if (el) {
        isSilentUnlockRef.current = true;
        el.src = getSilentWavDataUrl();
        el.loop = true;
        el.play().catch(() => {});
      }

      setIsSynthesizingAudio(true);
      setIsUsingBackgroundAudio(true);

      try {
        const blob = await synthesizeReadingAudio({
          text: getPassageFullEnglish(activePassage),
          accent: settings.accent,
          apiKey: settings.geminiApiKey,
        });

        if (genToken !== synthesisGenRef.current) {
          return; // User cancelled or switched passages
        }

        // Persist in IndexedDB for instant offline / repeat playback
        saveCachedAudioBlob(cacheKey, blob).catch(() => {});

        revokeCachedUrl();
        const url = URL.createObjectURL(blob);
        cachedObjectUrlRef.current = url;
        cachedUrlKeyRef.current = cacheKey;
        setIsAudioCached(true);
        setIsSynthesizingAudio(false);

        await startBackgroundAudioPlayback(url, activePassage, 0);
        return;
      } catch (err) {
        if (genToken !== synthesisGenRef.current) return;
        stopAudioElement();
        setNotice(
          err instanceof Error
            ? `AI音声の生成に失敗したためブラウザ標準音声で再生しました (${err.message})`
            : 'AI音声の生成に失敗したためブラウザ標準音声で再生しました。'
        );
        startBrowserSpeechFallback(startIndex);
        return;
      }
    }

    // 3. No API key: use browser Web Speech API
    startBrowserSpeechFallback(startIndex);
  };

  const handleTogglePlayPause = () => {
    if (isSynthesizingAudio) {
      stopPlayback();
      return;
    }

    const el = audioElRef.current;
    // Pause / Resume for HTML <audio> mode
    if (isUsingBackgroundAudio && el && el.src && !isSilentUnlockRef.current) {
      if (isPlayingFull) {
        el.pause();
        return;
      }
      if (isPausedAudio) {
        el.playbackRate = settings.speechRate;
        el.loop = loopListening;
        registerLockScreenControls(activePassage);
        el.play().catch(() => {});
        return;
      }
    }

    // Stop for Web Speech mode
    if (isPlayingFull && !isUsingBackgroundAudio) {
      stopPlayback();
      return;
    }

    handlePlayFull(0);
  };

  const handleSeekBy = (deltaSeconds: number) => {
    const el = audioElRef.current;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    const next = Math.max(0, Math.min(el.duration, el.currentTime + deltaSeconds));
    el.currentTime = next;
    setAudioCurrentTime(next);
  };

  const handleSeekToRatio = (nextTime: number) => {
    const el = audioElRef.current;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    const clamped = Math.max(0, Math.min(el.duration, nextTime));
    el.currentTime = clamped;
    setAudioCurrentTime(clamped);
  };

  const handlePlaySingleSentence = (idx: number) => {
    const sentence = activePassage.sentences[idx];
    if (!sentence) return;

    // If AI <audio> is loaded with valid duration, seek straight to that sentence
    const el = audioElRef.current;
    if (
      isUsingBackgroundAudio &&
      el &&
      !isSilentUnlockRef.current &&
      Number.isFinite(el.duration) &&
      el.duration > 0
    ) {
      const weights = activePassage.sentences.map((s) => Math.max(1, s.en.trim().length + 8));
      const total = weights.reduce((a, b) => a + b, 0);
      const before = weights.slice(0, idx).reduce((a, b) => a + b, 0);
      const targetTime = (before / total) * el.duration;
      el.currentTime = targetTime;
      setAudioCurrentTime(targetTime);
      setActiveSentenceIdx(idx);
      if (el.paused) {
        el.playbackRate = settings.speechRate;
        el.loop = loopListening;
        el.play().catch(() => {});
      }
      return;
    }

    // Otherwise speak just that single sentence immediately via Web Speech
    if (!isPlayingFull && activeSentenceIdx === idx) {
      stopPlayback();
      return;
    }

    stopPlayback();
    setActiveSentenceIdx(idx);
    speakEnglish(sentence.en, {
      rate: settings.speechRate,
      accent: settings.accent,
      voiceName: settings.voiceName,
      onStart: () => setActiveSentenceIdx(idx),
      onEnd: () => setActiveSentenceIdx(null),
      onError: () => setActiveSentenceIdx(null),
    });
  };

  const handlePlayVocab = (word: string) => {
    stopPlayback();
    setPlayingVocab(word);
    speakEnglish(word, {
      rate: Math.max(0.85, settings.speechRate - 0.05),
      accent: settings.accent,
      voiceName: settings.voiceName,
      onEnd: () => setPlayingVocab(null),
      onError: () => setPlayingVocab(null),
    });
  };

  const handleToggleTopic = (topicId: ReadingTopicId) => {
    const exists = prefs.topics.includes(topicId);
    if (exists && prefs.topics.length === 1) {
      return; // Always keep at least one topic selected
    }
    const nextTopics = exists
      ? prefs.topics.filter((t) => t !== topicId)
      : [...prefs.topics, topicId];
    onUpdatePrefs({ topics: nextTopics });
  };

  const handleGenerate = async () => {
    if (isGenerating) return;
    stopPlayback();
    setIsGenerating(true);
    setErrorMsg(null);
    setNotice(null);

    try {
      const result = await generatePersonalizedReading({
        prefs,
        weakOrCustomPhrases: personalPhrases,
        excludeTitles: allPassages.map((p) => p.titleEn),
        excludeBuiltinIds: [activePassage.id, ...progress.completedReadings],
        apiKey: settings.geminiApiKey,
      });

      if (!result.isExistingBuiltin) {
        onAddReading(result.passage);
      }
      setSelectedId(result.passage.id);
      setPrefsOpen(false);
      if (result.fallbackNotice) {
        setNotice(result.fallbackNotice);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `読み物の作成に失敗しました: ${err.message}`
          : '読み物の作成に失敗しました。もう一度お試しください。'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateGrammar = async () => {
    if (isLoadingGrammar || !hasApiKey) return;
    setIsLoadingGrammar(true);
    setErrorMsg(null);
    const targetId = activePassage.id;

    try {
      const explanations = await explainReadingGrammar({
        sentences: activePassage.sentences,
        level: activePassage.level,
        apiKey: settings.geminiApiKey,
      });
      const updatedSentences = activePassage.sentences.map((s, i) => ({
        ...s,
        grammarJa: explanations[i] || s.grammarJa,
      }));
      onUpdateReading(targetId, { sentences: updatedSentences });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `文法解説の作成に失敗しました: ${err.message}`
          : '文法解説の作成に失敗しました。もう一度お試しください。'
      );
    } finally {
      setIsLoadingGrammar(false);
    }
  };

  const hasGrammarExplanations = activePassage.sentences.some((s) =>
    Boolean(s.grammarJa?.trim())
  );

  const selectedTopicLabels = prefs.topics
    .map((id) => getTopicMeta(id).labelJa)
    .slice(0, 2)
    .join('・');
  const extraTopicCount = Math.max(0, prefs.topics.length - 2);

  const showAudioProgressBar =
    isUsingBackgroundAudio && audioDuration > 0 && !isSynthesizingAudio;

  return (
    <div className="view-stack">
      {/* Persistent HTML <audio> element for screen-off background playback & Media Session */}
      <audio
        ref={audioElRef}
        preload="auto"
        playsInline
        onLoadedMetadata={(e) => {
          if (isSilentUnlockRef.current) return;
          const dur = e.currentTarget.duration;
          if (Number.isFinite(dur) && dur > 0) {
            setAudioDuration(dur);
          }
        }}
        onPlay={(e) => {
          if (isSilentUnlockRef.current) return;
          setIsPlayingFull(true);
          setIsPausedAudio(false);
          updateMediaSessionPlayback('playing', {
            duration: e.currentTarget.duration || 0,
            currentTime: e.currentTarget.currentTime || 0,
            playbackRate: e.currentTarget.playbackRate,
          });
        }}
        onPause={(e) => {
          if (isSilentUnlockRef.current) return;
          setIsPlayingFull(false);
          if (!e.currentTarget.ended && e.currentTarget.currentTime > 0) {
            setIsPausedAudio(true);
            updateMediaSessionPlayback('paused', {
              duration: e.currentTarget.duration || 0,
              currentTime: e.currentTarget.currentTime || 0,
              playbackRate: e.currentTarget.playbackRate,
            });
          } else {
            setIsPausedAudio(false);
            updateMediaSessionPlayback('none');
          }
        }}
        onTimeUpdate={(e) => {
          if (isSilentUnlockRef.current) return;
          const cur = e.currentTarget.currentTime;
          const dur = e.currentTarget.duration;
          setAudioCurrentTime(cur);
          if (Number.isFinite(dur) && dur > 0) {
            setAudioDuration(dur);
            setActiveSentenceIdx(
              estimateSentenceIndex(activePassageRef.current.sentences, cur, dur)
            );
          }
        }}
        onEnded={() => {
          if (isSilentUnlockRef.current) return;
          setIsPlayingFull(false);
          setIsPausedAudio(false);
          setActiveSentenceIdx(null);
          setAudioCurrentTime(0);
          updateMediaSessionPlayback('none');
          onMarkReadingCompletedOnce(activePassageRef.current.id);
          setJustFinishedListening(true);
        }}
      />

      {/* Personalization Banner & Collapsible Settings */}
      <section className="card reading-profile-card">
        <div className="reading-profile-top">
          <div className="reading-profile-copy">
            <div className="badge-row">
              <span className="silent-badge">
                <Headphones size={13} />
                声が出せない外でもOK
              </span>
              <span className="cat-badge">約400文字 · 読み上げ・和訳・文法解説つき</span>
            </div>
            <h2>自分だけの英語ミニ読み物</h2>
            <p className="reading-profile-summary">
              現在のおすすめ設定：
              <strong>{READING_DIFFICULTY_LABEL[prefs.level]}</strong> ·{' '}
              <strong>
                {selectedTopicLabels}
                {extraTopicCount > 0 ? ` ほか${extraTopicCount}件` : ''}
              </strong>{' '}
              · <strong>{getStyleMeta(prefs.style).labelJa}</strong>
              {prefs.customInterest.trim() && (
                <>
                  {' '}
                  · テーマ「<strong>{prefs.customInterest.trim()}</strong>」
                </>
              )}
            </p>
          </div>

          <div className="reading-profile-actions">
            <button
              type="button"
              className="btn btn-ai"
              onClick={handleGenerate}
              disabled={isGenerating}
            >
              <Sparkles size={16} />
              <span>
                {isGenerating
                  ? '約400文字の英文を作成中...'
                  : hasApiKey
                    ? '自分に合わせた読み物を作成'
                    : 'おすすめを読み込む'}
              </span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${prefsOpen ? 'btn-secondary' : 'btn-ghost'}`}
              onClick={() => setPrefsOpen((v) => !v)}
              aria-expanded={prefsOpen}
            >
              <SlidersHorizontal size={15} />
              <span>好み・レベル設定</span>
              {prefsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          </div>
        </div>

        {prefsOpen && (
          <div className="reading-prefs-panel">
            <div className="prefs-block">
              <span className="prefs-label">英語レベル</span>
              <div className="prefs-chip-group">
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`chip-toggle ${prefs.level === lvl ? 'on accent' : ''}`}
                    onClick={() => onUpdatePrefs({ level: lvl })}
                  >
                    {READING_DIFFICULTY_LABEL[lvl]}
                  </button>
                ))}
              </div>
            </div>

            <div className="prefs-block">
              <span className="prefs-label">興味のあるジャンル（複数選択OK）</span>
              <div className="prefs-chip-group">
                {READING_TOPICS.map((topic) => {
                  const selected = prefs.topics.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      className={`chip-toggle ${selected ? 'on accent' : ''}`}
                      onClick={() => handleToggleTopic(topic.id)}
                    >
                      <span>{topic.emoji}</span>
                      <span>{topic.labelJa}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="prefs-block">
              <span className="prefs-label">読み物のテイスト</span>
              <div className="prefs-chip-group">
                {READING_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className={`chip-toggle ${prefs.style === st.id ? 'on accent' : ''}`}
                    onClick={() => onUpdatePrefs({ style: st.id as ReadingStyle })}
                    title={st.descriptionJa}
                  >
                    {st.labelJa}
                  </button>
                ))}
              </div>
            </div>

            <div className="prefs-block">
              <label className="prefs-label" htmlFor="custom-reading-interest">
                好きな話題・リクエスト（任意）
              </label>
              <input
                id="custom-reading-interest"
                type="text"
                className="creator-input"
                placeholder="例: 朝のコーヒー、週末ランニング、海外ドラマ、AIアプリ開発、猫との暮らし"
                value={prefs.customInterest}
                onChange={(e) => onUpdatePrefs({ customInterest: e.target.value })}
              />
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={prefs.includeWeakPhrases}
                onChange={(e) =>
                  onUpdatePrefs({ includeWeakPhrases: e.target.checked })
                }
              />
              <span>
                自分の練習中・苦手な表現や「日→英」の単語もストーリーに取り入れる
                {personalPhrases.length > 0 && `（現在 ${personalPhrases.length}表現を参照可能）`}
              </span>
            </label>

            {!hasApiKey && (
              <div className="inline-alert info reading-api-hint">
                <span>
                  現在は厳選された内蔵ライブラリ（12記事）から好みに合わせて提案します。設定で Gemini APIキーを登録すると、自由な話題でのオリジナル読み物生成や、スマホ画面オフでのAI音声再生も有効になります。
                </span>
                <button
                  type="button"
                  className="btn btn-xs btn-secondary"
                  onClick={onOpenSettings}
                >
                  APIキー設定
                </button>
              </div>
            )}
          </div>
        )}

        {notice && <div className="inline-alert info">{notice}</div>}
        {errorMsg && <div className="inline-alert error">{errorMsg}</div>}
      </section>

      {/* Main Reading & Listening Player Card */}
      <section className="card practice-card reading-main-card">
        {/* Card Header Metadata */}
        <div className="practice-card-top">
          <div className="badge-row">
            <span className="cat-badge">
              {topicMeta.emoji} {topicMeta.labelJa}
            </span>
            <span className={`level-badge ${activePassage.level}`}>
              {READING_DIFFICULTY_LABEL[activePassage.level]}
            </span>
            <span className="cat-badge">{styleMeta.labelJa}</span>
            <span className="counter-pill">
              {stats.chars}文字 · {stats.words}語 · 約{stats.estimatedSeconds}秒
            </span>
            {activePassage.usedAi && (
              <span className="ai-origin-badge">
                <Sparkles size={12} />
                AI作成
              </span>
            )}
          </div>

          <div className="reading-card-actions">
            <button
              type="button"
              className={`icon-btn bookmark-btn ${isBookmarked ? 'active' : ''}`}
              onClick={() => onToggleReadingBookmark(activePassage.id)}
              title="お気に入りに保存"
            >
              <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
              <span>{isBookmarked ? '保存済' : '保存'}</span>
            </button>
            <button
              type="button"
              className={`icon-btn complete-btn ${isCompleted ? 'done' : ''}`}
              onClick={() => onToggleReadingCompleted(activePassage.id)}
              title="読了ステータスを切り替え"
            >
              <CheckCircle2 size={15} />
              <span>{isCompleted ? '読了済' : '読了にする'}</span>
            </button>
            {activePassage.isCustom && (
              <button
                type="button"
                className="icon-circle danger"
                onClick={() => {
                  const nextId =
                    allPassages.find((p) => p.id !== activePassage.id)?.id ??
                    BUILTIN_READINGS[0].id;
                  deleteCachedAudioForPassage(activePassage.id).catch(() => {});
                  onDeleteReading(activePassage.id);
                  setSelectedId(nextId);
                }}
                title="このAI読み物を削除"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Title Block */}
        <div className="reading-title-block">
          <h3 className="reading-title-en">{activePassage.titleEn}</h3>
          <p className="reading-title-ja">{activePassage.titleJa}</p>
          {activePassage.personalizationNoteJa && (
            <span className="personal-note-pill">
              <Sparkles size={12} />
              {activePassage.personalizationNoteJa}
            </span>
          )}
        </div>

        {/* Audio Player Dock (Screen-off capable with Gemini TTS + Media Session) */}
        <div className="reading-audio-panel">
          <div className="reading-audio-status-row">
            {hasApiKey || isAudioCached ? (
              <span className="bg-audio-badge ready">
                <Lock size={12} />
                <span>画面オフ・ロック画面再生対応（AI音声）</span>
              </span>
            ) : (
              <span className="bg-audio-badge browser">
                <Volume2 size={12} />
                <span>ブラウザ音声（画面オフ再生はAPIキー設定で有効）</span>
                <button
                  type="button"
                  className="inline-link-btn"
                  onClick={onOpenSettings}
                >
                  設定する
                </button>
              </span>
            )}
            {isAudioCached && (
              <span className="cache-ready-badge" title="端末内に音声キャッシュ済みのため通信なしで即再生できます">
                <HardDrive size={12} />
                <span>端末保存済</span>
              </span>
            )}
          </div>

          <div className="reading-audio-bar">
            <div className="reading-play-group">
              <button
                type="button"
                className={`btn ${
                  isSynthesizingAudio
                    ? 'btn-secondary'
                    : isPlayingFull
                      ? 'btn-danger-soft'
                      : 'btn-primary'
                } reading-play-btn`}
                onClick={handleTogglePlayPause}
              >
                {isSynthesizingAudio ? (
                  <Loader2 size={16} className="spin-icon" />
                ) : isPlayingFull ? (
                  isUsingBackgroundAudio ? (
                    <Pause size={16} />
                  ) : (
                    <Square size={16} />
                  )
                ) : (
                  <Play size={16} />
                )}
                <span>
                  {isSynthesizingAudio
                    ? 'AI音声を準備中...'
                    : isPlayingFull
                      ? isUsingBackgroundAudio
                        ? '一時停止'
                        : `再生中 (${(activeSentenceIdx ?? 0) + 1}/${activePassage.sentences.length}) · 停止`
                      : isPausedAudio
                        ? '続きから再生'
                        : '全文を英語で聴く'}
                </span>
              </button>

              {(isPlayingFull || isPausedAudio) && isUsingBackgroundAudio && (
                <button
                  type="button"
                  className="icon-circle"
                  onClick={stopPlayback}
                  title="最初に戻して停止"
                  aria-label="最初に戻して停止"
                >
                  <Square size={14} />
                </button>
              )}
            </div>

            <div className="reading-audio-tools">
              <button
                type="button"
                className={`chip-toggle ${loopListening ? 'on accent' : ''}`}
                onClick={() => setLoopListening((v) => !v)}
                title="最後まで聴いたら最初から繰り返し再生します（画面オフでも継続）"
              >
                <Repeat size={14} />
                <span>リピート{loopListening ? 'ON' : ''}</span>
              </button>

              <label className="speed-inline reading-speed">
                <span>速度</span>
                <select
                  value={settings.speechRate}
                  onChange={(e) => {
                    const nextRate = parseFloat(e.target.value);
                    onUpdateSettings({ speechRate: nextRate });
                    if (isPlayingFull && !isUsingBackgroundAudio) {
                      stopPlayback();
                    }
                  }}
                >
                  <option value={0.75}>0.75x ゆっくり</option>
                  <option value={0.85}>0.85x やや遅め</option>
                  <option value={0.95}>0.95x 標準</option>
                  <option value={1.05}>1.05x 自然</option>
                  <option value={1.15}>1.15x 速め</option>
                </select>
              </label>
            </div>
          </div>

          {showAudioProgressBar && (
            <div className="audio-seek-row">
              <button
                type="button"
                className="seek-step-btn"
                onClick={() => handleSeekBy(-5)}
                title="5秒戻す"
                aria-label="5秒戻す"
              >
                <RotateCcw size={13} />
                <span>5s</span>
              </button>
              <span className="audio-time-label">{formatAudioTime(audioCurrentTime)}</span>
              <input
                type="range"
                className="audio-seek-slider"
                min={0}
                max={audioDuration}
                step={0.1}
                value={Math.min(audioCurrentTime, audioDuration)}
                onChange={(e) => handleSeekToRatio(parseFloat(e.target.value))}
                aria-label="再生位置"
              />
              <span className="audio-time-label">{formatAudioTime(audioDuration)}</span>
              <button
                type="button"
                className="seek-step-btn"
                onClick={() => handleSeekBy(5)}
                title="5秒進む"
                aria-label="5秒進む"
              >
                <span>5s</span>
                <RotateCw size={13} />
              </button>
            </div>
          )}
        </div>

        {justFinishedListening && (
          <div className="inline-alert success-banner">
            <Check size={16} />
            <span>
              最後までリスニング完了しました！自動で「読了」に記録しました。
            </span>
          </div>
        )}

        {/* Display Options Row */}
        <div className="reading-display-bar">
          <div className="mode-switch" role="tablist" aria-label="表示形式">
            <button
              type="button"
              role="tab"
              aria-selected={layoutMode === 'interleaved'}
              className={`mode-switch-btn ${layoutMode === 'interleaved' ? 'active' : ''}`}
              onClick={() => setLayoutMode('interleaved')}
            >
              1文ずつ対訳
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={layoutMode === 'paragraph'}
              className={`mode-switch-btn ${layoutMode === 'paragraph' ? 'active' : ''}`}
              onClick={() => setLayoutMode('paragraph')}
            >
              英文＋全文和訳
            </button>
          </div>

          <div className="toggle-chips">
            <button
              type="button"
              className={`chip-toggle ${showEnglish ? 'on' : 'on accent'}`}
              onClick={() => setShowEnglish((v) => !v)}
            >
              {showEnglish ? <Eye size={14} /> : <EyeOff size={14} />}
              <span>{showEnglish ? '英文 ON' : 'リスニング集中（英文OFF）'}</span>
            </button>
            <button
              type="button"
              className={`chip-toggle ${showJapanese ? 'on' : ''}`}
              onClick={() => setShowJapanese((v) => !v)}
            >
              {showJapanese ? <Eye size={14} /> : <EyeOff size={14} />}
              <span>日本語訳 {showJapanese ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              className={`chip-toggle ${showGrammar ? 'on accent' : ''}`}
              onClick={() => setShowGrammar((v) => !v)}
            >
              <GraduationCap size={14} />
              <span>文法解説 {showGrammar ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        {/* Reading Passage Body */}
        {!showEnglish ? (
          <div className="listening-blind-box">
            <div className="listening-blind-icon">
              <Headphones size={28} />
            </div>
            <strong>リスニング集中モード</strong>
            <p>
              まずは文字を見ずに英語音声だけで意味をイメージしてみましょう。
              {isPlayingFull && activeSentenceIdx !== null && (
                <>（現在 {activeSentenceIdx + 1} / {activePassage.sentences.length} 文目付近を再生中）</>
              )}
            </p>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => setShowEnglish(true)}
            >
              <Eye size={15} />
              <span>英文を表示して答え合わせ</span>
            </button>
          </div>
        ) : layoutMode === 'interleaved' ? (
          <div className="sentence-list" aria-label="英語の本文と日本語訳・文法解説">
            <p className="sentence-tap-hint">
              {isUsingBackgroundAudio && audioDuration > 0
                ? '各文をタップするとその位置へジャンプして再生できます'
                : '各文をタップするとその1文だけを英語で再生できます'}
            </p>
            {activePassage.sentences.map((sentence, idx) => {
              const isCurrent = activeSentenceIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`sentence-row ${isCurrent ? 'speaking' : ''}`}
                  onClick={() => handlePlaySingleSentence(idx)}
                >
                  <div className="sentence-row-icon" aria-hidden="true">
                    <Volume2 size={16} />
                  </div>
                  <div className="sentence-row-content">
                    <p className="sentence-en">{sentence.en}</p>
                    {showJapanese && <p className="sentence-ja">{sentence.ja}</p>}
                    {showGrammar && sentence.grammarJa && (
                      <div className="sentence-grammar">
                        <span className="grammar-mini-tag">文法</span>
                        <span className="sentence-grammar-text">
                          {sentence.grammarJa}
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}

            {showGrammar && !hasGrammarExplanations && (
              <div className="grammar-backfill-box">
                <div className="grammar-backfill-copy">
                  <GraduationCap size={16} />
                  <span>
                    この読み物にはまだ文法解説が付いていません。AIで1文ずつの文法構造・修飾関係を解説できます。
                  </span>
                </div>
                {hasApiKey ? (
                  <button
                    type="button"
                    className="btn btn-sm btn-ai"
                    onClick={handleGenerateGrammar}
                    disabled={isLoadingGrammar}
                  >
                    {isLoadingGrammar ? (
                      <Loader2 size={15} className="spin-icon" />
                    ) : (
                      <Sparkles size={15} />
                    )}
                    <span>
                      {isLoadingGrammar ? '文法解説を作成中...' : 'AIで文法解説を作成する'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-xs btn-secondary"
                    onClick={onOpenSettings}
                  >
                    APIキー設定
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="paragraph-reader">
            <div className="paragraph-en-box">
              <p className="paragraph-en-text">
                {activePassage.sentences.map((sentence, idx) => {
                  const isCurrent = activeSentenceIdx === idx;
                  return (
                    <React.Fragment key={idx}>
                      <span
                        role="button"
                        tabIndex={0}
                        className={`paragraph-sentence ${isCurrent ? 'speaking' : ''}`}
                        onClick={() => handlePlaySingleSentence(idx)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handlePlaySingleSentence(idx);
                          }
                        }}
                        title="タップしてこの文を再生"
                      >
                        {sentence.en}
                      </span>
                      {idx < activePassage.sentences.length - 1 ? ' ' : ''}
                    </React.Fragment>
                  );
                })}
              </p>
              <span className="paragraph-tap-note">
                文をタップするとその位置から音声再生できます
              </span>
            </div>

            {showJapanese && (
              <div className="paragraph-ja-box">
                <span className="paragraph-ja-label">日本語訳</span>
                <p className="paragraph-ja-text">
                  {activePassage.sentences.map((sentence, idx) => {
                    const isCurrent = activeSentenceIdx === idx;
                    return (
                      <span
                        key={idx}
                        className={isCurrent ? 'paragraph-ja-highlight' : undefined}
                      >
                        {sentence.ja}
                      </span>
                    );
                  })}
                </p>
              </div>
            )}

            {showGrammar && (
              hasGrammarExplanations ? (
                <div className="paragraph-grammar-box">
                  <div className="paragraph-grammar-head">
                    <GraduationCap size={15} />
                    <span>文ごとの文法解説（タップでその文を再生）</span>
                  </div>
                  <div className="paragraph-grammar-list">
                    {activePassage.sentences.map((sentence, idx) => {
                      if (!sentence.grammarJa) return null;
                      const isCurrent = activeSentenceIdx === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`paragraph-grammar-item ${isCurrent ? 'speaking' : ''}`}
                          onClick={() => handlePlaySingleSentence(idx)}
                        >
                          <span className="grammar-index-badge">{idx + 1}</span>
                          <div className="paragraph-grammar-body">
                            <span className="paragraph-grammar-en">{sentence.en}</span>
                            <span className="paragraph-grammar-note">
                              {sentence.grammarJa}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grammar-backfill-box">
                  <div className="grammar-backfill-copy">
                    <GraduationCap size={16} />
                    <span>
                      この読み物にはまだ文法解説が付いていません。AIで1文ずつの文法構造・修飾関係を解説できます。
                    </span>
                  </div>
                  {hasApiKey ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-ai"
                      onClick={handleGenerateGrammar}
                      disabled={isLoadingGrammar}
                    >
                      {isLoadingGrammar ? (
                        <Loader2 size={15} className="spin-icon" />
                      ) : (
                        <Sparkles size={15} />
                      )}
                      <span>
                        {isLoadingGrammar ? '文法解説を作成中...' : 'AIで文法解説を作成する'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-xs btn-secondary"
                      onClick={onOpenSettings}
                    >
                      APIキー設定
                    </button>
                  )}
                </div>
              )
            )}
          </div>
        )}

        {/* Listening Tip */}
        {activePassage.listeningTipJa && (
          <div className="tip-banner">
            <span className="tip-tag">リスニングのコツ</span>
            <p>{activePassage.listeningTipJa}</p>
          </div>
        )}

        {/* Key Expressions */}
        {activePassage.keyExpressions.length > 0 && (
          <div className="vocab-section">
            <div className="vocab-header">
              <BookOpen size={15} />
              <span>この読み物のキー表現（タップで発音）</span>
            </div>
            <div className="vocab-grid">
              {activePassage.keyExpressions.map((v) => {
                const active = playingVocab === v.word;
                return (
                  <button
                    key={v.word}
                    type="button"
                    className={`vocab-card ${active ? 'speaking' : ''}`}
                    onClick={() => handlePlayVocab(v.word)}
                  >
                    <div className="vocab-word-row">
                      <strong>{v.word}</strong>
                      <Volume2 size={14} />
                    </div>
                    <span className="vocab-meaning">{v.meaningJa}</span>
                    {v.noteJa && <small className="vocab-note">{v.noteJa}</small>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom Passage Switcher */}
        <div className="reading-footer-nav">
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => navigateRelative(-1, false)}
            disabled={navList.length <= 1}
          >
            <ChevronLeft size={16} />
            <span>前の読み物</span>
          </button>

          <button
            type="button"
            className={`btn btn-sm ${isCompleted ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => onToggleReadingCompleted(activePassage.id)}
          >
            <CheckCircle2 size={16} />
            <span>{isCompleted ? '読了済み' : '読了として記録'}</span>
          </button>

          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => navigateRelative(1, false)}
            disabled={navList.length <= 1}
          >
            <span>次の読み物</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </section>

      {/* Reading Library Selector */}
      <section className="card review-section">
        <div className="reading-library-head">
          <div className="review-head">
            <h3>
              <BookOpen size={18} />
              読み物ライブラリ（全{allPassages.length}本 · 読了 {progress.completedReadings.length}本）
            </h3>
            <p>あなたのレベルと興味に合う順に表示しています。</p>
          </div>

          <div className="toggle-chips">
            {(
              [
                { id: 'recommended', label: 'おすすめ順' },
                { id: 'all', label: 'すべて' },
                { id: 'custom', label: `AI作成 (${savedReadings.length})` },
                { id: 'bookmarked', label: `保存 (${progress.bookmarkedReadings.length})` },
                { id: 'unread', label: '未読' },
              ] as { id: LibraryFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`chip-toggle ${libraryFilter === f.id ? 'on accent' : ''}`}
                onClick={() => setLibraryFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredPassages.length === 0 ? (
          <div className="empty-box">
            条件に合う読み物がまだありません。「自分に合わせた読み物を作成」ボタンから新しい読み物を作ってみましょう！
          </div>
        ) : (
          <div className="reading-library-grid">
            {filteredPassages.map((p) => {
              const pStats = getPassageStats(p);
              const pTopic = getTopicMeta(p.topic);
              const done = progress.completedReadings.includes(p.id);
              const saved = progress.bookmarkedReadings.includes(p.id);
              const selected = p.id === activePassage.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`reading-lib-card ${selected ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedId(p.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <div className="reading-lib-top">
                    <span className="cat-badge">
                      {pTopic.emoji} {pTopic.labelJa}
                    </span>
                    <span className={`level-badge ${p.level}`}>
                      {READING_DIFFICULTY_LABEL[p.level]}
                    </span>
                    {p.usedAi && <span className="ai-origin-badge">AI</span>}
                    {done && (
                      <span className="done-mini-badge" title="読了済">
                        <Check size={12} />
                        読了
                      </span>
                    )}
                    {saved && (
                      <Bookmark
                        size={14}
                        className="lib-bookmark-icon"
                        fill="currentColor"
                      />
                    )}
                  </div>
                  <strong className="reading-lib-title-en">{p.titleEn}</strong>
                  <span className="reading-lib-title-ja">{p.titleJa}</span>
                  <div className="reading-lib-meta">
                    <span>{pStats.chars}文字</span>
                    <span>·</span>
                    <span>{pStats.words}語</span>
                    <span>·</span>
                    <span>約{pStats.estimatedSeconds}秒</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
