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
  Headphones,
  Play,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { PHRASES } from '../data/curriculum';
import {
  BUILTIN_READINGS,
  getPassageStats,
  getStyleMeta,
  getTopicMeta,
  READING_DIFFICULTY_LABEL,
  READING_STYLES,
  READING_TOPICS,
} from '../data/readings';
import { generatePersonalizedReading } from '../services/aiTutor';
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

interface ReadingViewProps {
  settings: UserSettings;
  progress: ProgressState;
  customPhrases: CustomPhraseItem[];
  prefs: ReadingPreferences;
  savedReadings: ReadingPassage[];
  onUpdatePrefs: (patch: Partial<ReadingPreferences>) => void;
  onAddReading: (passage: ReadingPassage) => void;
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
  onDeleteReading,
  onToggleReadingCompleted,
  onMarkReadingCompletedOnce,
  onToggleReadingBookmark,
  onUpdateSettings,
  onOpenSettings,
}) => {
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [layoutMode, setLayoutMode] = useState<ReadingLayoutMode>('interleaved');
  const [showJapanese, setShowJapanese] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);
  const [loopListening, setLoopListening] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('recommended');

  // Audio playback state
  const [isPlayingFull, setIsPlayingFull] = useState(false);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number | null>(null);
  const [playingVocab, setPlayingVocab] = useState<string | null>(null);
  const [justFinishedListening, setJustFinishedListening] = useState(false);

  const controllerRef = useRef<SpeechPlaybackController | null>(null);
  const loopRef = useRef(loopListening);
  loopRef.current = loopListening;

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

  const stats = useMemo(() => getPassageStats(activePassage), [activePassage]);
  const topicMeta = getTopicMeta(activePassage.topic);
  const styleMeta = getStyleMeta(activePassage.style);
  const isCompleted = progress.completedReadings.includes(activePassage.id);
  const isBookmarked = progress.bookmarkedReadings.includes(activePassage.id);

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

  const stopPlayback = () => {
    controllerRef.current?.stop();
    controllerRef.current = null;
    stopSpeaking();
    setIsPlayingFull(false);
    setActiveSentenceIdx(null);
    setPlayingVocab(null);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, []);

  useEffect(() => {
    stopPlayback();
    setJustFinishedListening(false);
    setErrorMsg(null);
  }, [activePassage.id]);

  const handlePlayFull = (startIndex = 0) => {
    setErrorMsg(null);
    setJustFinishedListening(false);
    setPlayingVocab(null);
    const lines = activePassage.sentences.map((s) => s.en);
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

  const handleTogglePlayFull = () => {
    if (isPlayingFull) {
      stopPlayback();
    } else {
      handlePlayFull(0);
    }
  };

  const handlePlaySingleSentence = (idx: number) => {
    const sentence = activePassage.sentences[idx];
    if (!sentence) return;

    // If user taps the currently active sentence during single playback, stop it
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

  // Prev / Next navigation within current filtered list (or allPassages fallback)
  const navList = filteredPassages.length > 0 ? filteredPassages : allPassages;
  const currentNavIdx = navList.findIndex((p) => p.id === activePassage.id);
  const handlePrev = () => {
    if (navList.length <= 1) return;
    const prevIdx = currentNavIdx <= 0 ? navList.length - 1 : currentNavIdx - 1;
    setSelectedId(navList[prevIdx].id);
  };
  const handleNext = () => {
    if (navList.length <= 1) return;
    const nextIdx = currentNavIdx < 0 || currentNavIdx >= navList.length - 1 ? 0 : currentNavIdx + 1;
    setSelectedId(navList[nextIdx].id);
  };

  const selectedTopicLabels = prefs.topics
    .map((id) => getTopicMeta(id).labelJa)
    .slice(0, 2)
    .join('・');
  const extraTopicCount = Math.max(0, prefs.topics.length - 2);

  return (
    <div className="view-stack">
      {/* Personalization Banner & Collapsible Settings */}
      <section className="card reading-profile-card">
        <div className="reading-profile-top">
          <div className="reading-profile-copy">
            <div className="badge-row">
              <span className="silent-badge">
                <Headphones size={13} />
                声が出せない外でもOK
              </span>
              <span className="cat-badge">約400文字 · 英語読み上げ＆日本語訳つき</span>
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
                  現在は厳選された内蔵ライブラリ（12記事）から好みに合わせて提案します。設定で Gemini APIキーを登録すると、自由な話題で毎回オリジナルの約400文字英文をAI生成できます。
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

        {/* Audio Player Bar */}
        <div className="reading-audio-bar">
          <button
            type="button"
            className={`btn ${isPlayingFull ? 'btn-danger-soft' : 'btn-primary'} reading-play-btn`}
            onClick={handleTogglePlayFull}
          >
            {isPlayingFull ? <Square size={16} /> : <Play size={16} />}
            <span>
              {isPlayingFull
                ? `再生中 (${(activeSentenceIdx ?? 0) + 1}/${activePassage.sentences.length}) · 停止`
                : '全文を英語で聴く'}
            </span>
          </button>

          <div className="reading-audio-tools">
            <button
              type="button"
              className={`chip-toggle ${loopListening ? 'on accent' : ''}`}
              onClick={() => setLoopListening((v) => !v)}
              title="最後まで聴いたら最初から繰り返し再生します"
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
                  if (isPlayingFull) {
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
                <>（現在 {activeSentenceIdx + 1} / {activePassage.sentences.length} 文目を再生中）</>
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
          <div className="sentence-list" aria-label="英語の本文と日本語訳">
            <p className="sentence-tap-hint">
              各文をタップするとその1文だけを英語で再生できます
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
                  </div>
                </button>
              );
            })}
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
                        title="タップしてこの1文を再生"
                      >
                        {sentence.en}
                      </span>
                      {idx < activePassage.sentences.length - 1 ? ' ' : ''}
                    </React.Fragment>
                  );
                })}
              </p>
              <span className="paragraph-tap-note">
                文をタップするとその文だけを音声再生できます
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
            onClick={handlePrev}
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
            onClick={handleNext}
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
