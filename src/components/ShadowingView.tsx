import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Turtle,
  Volume2,
  Zap,
} from 'lucide-react';
import { getPhrasesByScene, SCENES } from '../data/curriculum';
import { getAiPronunciationCoaching } from '../services/aiTutor';
import {
  isSpeechRecognitionSupported,
  speakEnglish,
  startVoiceCapture,
  stopSpeaking,
  VoiceCaptureSession,
} from '../services/speech';
import { PhraseItem, ProgressState, PronunciationResult, UserSettings } from '../types';
import { evaluatePronunciation } from '../utils/pronunciation';
import { WordPronunciationCoach } from './WordPronunciationCoach';

interface ShadowingViewProps {
  settings: UserSettings;
  progress: ProgressState;
  initialSceneId: string;
  initialPhraseId?: string | null;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onRecordPractice: (phrase: PhraseItem, score: number) => void;
  onToggleBookmark: (phraseId: string) => void;
}

const DIFFICULTY_LABEL: Record<PhraseItem['difficulty'], string> = {
  beginner: '初級',
  elementary: '初中級',
  intermediate: '中級',
};

export const ShadowingView: React.FC<ShadowingViewProps> = ({
  settings,
  progress,
  initialSceneId,
  initialPhraseId,
  onUpdateSettings,
  onRecordPractice,
  onToggleBookmark,
}) => {
  const [sceneId, setSceneId] = useState(initialSceneId);
  const phrases = getPhrasesByScene(sceneId);
  const [phraseIndex, setPhraseIndex] = useState(0);

  const [showTranslation, setShowTranslation] = useState(true);
  const [showLinking, setShowLinking] = useState(true);
  const [showIpa, setShowIpa] = useState(false);

  const [isSpeakingModel, setIsSpeakingModel] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [isPlayingUserAudio, setIsPlayingUserAudio] = useState(false);

  const [aiCoaching, setAiCoaching] = useState<string | null>(null);
  const [loadingAiCoaching, setLoadingAiCoaching] = useState(false);
  const [focusedWordIdx, setFocusedWordIdx] = useState<number | null>(null);

  const captureRef = useRef<VoiceCaptureSession | null>(null);
  const userAudioRef = useRef<HTMLAudioElement | null>(null);

  const currentPhrase = phrases[phraseIndex] ?? phrases[0];
  const isBookmarked = progress.bookmarks.includes(currentPhrase.id);
  const bestScore = progress.bestScores[currentPhrase.id];
  const speechSupported = isSpeechRecognitionSupported();

  // Sync external jump requests (e.g. from Review tab)
  useEffect(() => {
    setSceneId(initialSceneId);
    const nextList = getPhrasesByScene(initialSceneId);
    if (initialPhraseId) {
      const idx = nextList.findIndex((p) => p.id === initialPhraseId);
      setPhraseIndex(idx >= 0 ? idx : 0);
    } else {
      setPhraseIndex(0);
    }
  }, [initialSceneId, initialPhraseId]);

  // Reset attempt state when switching phrase
  useEffect(() => {
    stopAllAudio();
    setResult(null);
    setInterimText('');
    setErrorMsg(null);
    setAiCoaching(null);
    setFocusedWordIdx(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPhrase.id]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopAllAudio = () => {
    stopSpeaking();
    setIsSpeakingModel(false);
    if (captureRef.current) {
      captureRef.current.abort();
      captureRef.current = null;
    }
    setIsRecording(false);
    if (userAudioRef.current) {
      userAudioRef.current.pause();
      userAudioRef.current = null;
    }
    setIsPlayingUserAudio(false);
  };

  const handlePlayModel = (customRate?: number, triggerShadowingRecord = false) => {
    if (isRecording) {
      captureRef.current?.stop();
    }
    setErrorMsg(null);
    const rate = customRate ?? settings.speechRate;
    speakEnglish(currentPhrase.en, {
      rate,
      accent: settings.accent,
      voiceName: settings.voiceName,
      onStart: () => setIsSpeakingModel(true),
      onEnd: () => {
        setIsSpeakingModel(false);
        if (triggerShadowingRecord && speechSupported) {
          handleStartRecording();
        }
      },
      onError: () => setIsSpeakingModel(false),
    });
  };

  const handleStartRecording = () => {
    if (!speechSupported) {
      setErrorMsg('お使いのブラウザは音声認識に対応していません。ChromeまたはSafariでお試しください。');
      return;
    }
    stopSpeaking();
    setIsSpeakingModel(false);
    setErrorMsg(null);
    setInterimText('');
    setAiCoaching(null);

    try {
      setIsRecording(true);
      const session = startVoiceCapture(
        settings.accent,
        {
          onInterim: (text) => setInterimText(text),
          onComplete: (finalTranscript, audioUrl, hadError) => {
            captureRef.current = null;
            setIsRecording(false);
            if (!finalTranscript) {
              if (!hadError) {
                setErrorMsg('音声が認識できませんでした。もう一度マイクに近づいて話してみてください。');
              }
              return;
            }
            const evaluated = evaluatePronunciation(currentPhrase.en, finalTranscript, audioUrl);
            setResult(evaluated);
            onRecordPractice(currentPhrase, evaluated.score);
          },
          onError: (msg) => {
            setErrorMsg(msg);
          },
        },
        true
      );
      captureRef.current = session;
    } catch (err) {
      setIsRecording(false);
      setErrorMsg(err instanceof Error ? err.message : 'マイクの起動に失敗しました。');
    }
  };

  const handleStopRecording = () => {
    captureRef.current?.stop();
  };

  const handlePlayUserRecording = () => {
    if (!result?.audioUrl) return;
    stopSpeaking();
    setIsSpeakingModel(false);
    if (userAudioRef.current) {
      userAudioRef.current.pause();
      userAudioRef.current = null;
    }
    const audio = new Audio(result.audioUrl);
    userAudioRef.current = audio;
    setIsPlayingUserAudio(true);
    audio.onended = () => setIsPlayingUserAudio(false);
    audio.onerror = () => setIsPlayingUserAudio(false);
    void audio.play();
  };

  const handleAskAiCoaching = async () => {
    if (!result || !settings.geminiApiKey.trim()) return;
    setLoadingAiCoaching(true);
    setErrorMsg(null);
    try {
      const tip = await getAiPronunciationCoaching({
        targetPhrase: currentPhrase.en,
        spokenText: result.transcript,
        score: result.score,
        apiKey: settings.geminiApiKey,
      });
      setAiCoaching(tip);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `AIコーチ取得エラー: ${err.message}` : 'AIコーチの取得に失敗しました。'
      );
    } finally {
      setLoadingAiCoaching(false);
    }
  };

  const handleSelectScene = (nextSceneId: string) => {
    setSceneId(nextSceneId);
    setPhraseIndex(0);
  };

  const handlePrev = () => {
    setPhraseIndex((prev) => (prev > 0 ? prev - 1 : phrases.length - 1));
  };

  const handleNext = () => {
    setPhraseIndex((prev) => (prev < phrases.length - 1 ? prev + 1 : 0));
  };

  const scoreTone =
    !result ? 'neutral' : result.score >= 85 ? 'great' : result.score >= 65 ? 'good' : 'retry';

  return (
    <div className="view-stack">
      {/* Scene Selector Pills */}
      <div className="scene-strip" role="tablist" aria-label="シーン選択">
        {SCENES.map((scene) => {
          const scenePhrases = getPhrasesByScene(scene.id);
          const masteredCount = scenePhrases.filter(
            (p) => (progress.bestScores[p.id] ?? 0) >= 80
          ).length;
          const active = scene.id === sceneId;
          return (
            <button
              key={scene.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`scene-pill ${active ? 'active' : ''}`}
              onClick={() => handleSelectScene(scene.id)}
            >
              <span className="scene-pill-emoji">{scene.emoji}</span>
              <span className="scene-pill-title">{scene.titleJa}</span>
              <span className="scene-pill-count">
                {masteredCount}/{scenePhrases.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Practice Card */}
      <section className="card practice-card">
        <div className="practice-card-top">
          <div className="badge-row">
            <span className={`level-badge ${currentPhrase.difficulty}`}>
              {DIFFICULTY_LABEL[currentPhrase.difficulty]}
            </span>
            <span className="counter-pill">
              フレーズ {phraseIndex + 1} / {phrases.length}
            </span>
            {bestScore !== undefined && (
              <span className="best-badge">最高 {bestScore}点</span>
            )}
          </div>
          <button
            type="button"
            className={`icon-btn bookmark-btn ${isBookmarked ? 'active' : ''}`}
            onClick={() => onToggleBookmark(currentPhrase.id)}
            title={isBookmarked ? '復習リストから外す' : '復習リストに追加'}
            aria-label="復習リストに保存"
          >
            <Bookmark size={18} fill={isBookmarked ? 'currentColor' : 'none'} />
            <span>{isBookmarked ? '保存済み' : '復習に追加'}</span>
          </button>
        </div>

        {/* Target Phrase Display */}
        <div className="phrase-hero">
          {result ? (
            <div className="phrase-en-words-wrap">
              <p className="phrase-en-words" aria-label={currentPhrase.en}>
                {result.words.map((w, i) => (
                  <button
                    key={`${w.expected}-${i}`}
                    type="button"
                    className={`word-chip interactive ${w.status} ${
                      focusedWordIdx === i ? 'selected' : ''
                    }`}
                    onClick={() => {
                      speakEnglish(w.expected, {
                        rate: 0.72,
                        accent: settings.accent,
                        voiceName: settings.voiceName,
                      });
                      if (w.status !== 'exact') {
                        setFocusedWordIdx(i);
                      }
                    }}
                    title={
                      w.status === 'exact'
                        ? 'タップして発音を確認'
                        : w.spoken
                          ? `認識結果: "${w.spoken}" — タップでゆっくり再生＆詳しい発音解説を見る`
                          : '聞き取れませんでした — タップでゆっくり再生＆詳しい発音解説を見る'
                    }
                  >
                    {w.expected}
                  </button>
                ))}
              </p>
              {result.words.some((w) => w.status !== 'exact') && (
                <span className="word-chip-tap-hint">
                  赤・黄色の単語をタップするとゆっくり再生＆下の詳細解説へ移動します
                </span>
              )}
            </div>
          ) : (
            <p className="phrase-en">{currentPhrase.en}</p>
          )}

          {showLinking && (
            <div className="linking-box">
              <span className="linking-label">音のつながり</span>
              <span className="linking-text">{currentPhrase.linkingGuide}</span>
            </div>
          )}

          {showIpa && <p className="phrase-ipa">{currentPhrase.ipa}</p>}
          {showTranslation && <p className="phrase-ja">{currentPhrase.ja}</p>}
        </div>

        {/* Display Toggles */}
        <div className="toggle-chips">
          <button
            type="button"
            className={`chip-toggle ${showTranslation ? 'on' : ''}`}
            onClick={() => setShowTranslation((v) => !v)}
          >
            日本語訳
          </button>
          <button
            type="button"
            className={`chip-toggle ${showLinking ? 'on' : ''}`}
            onClick={() => setShowLinking((v) => !v)}
          >
            リンキングガイド
          </button>
          <button
            type="button"
            className={`chip-toggle ${showIpa ? 'on' : ''}`}
            onClick={() => setShowIpa((v) => !v)}
          >
            発音記号 (IPA)
          </button>
          <button
            type="button"
            className={`chip-toggle ${settings.shadowingAutoRecord ? 'on accent' : ''}`}
            onClick={() =>
              onUpdateSettings({ shadowingAutoRecord: !settings.shadowingAutoRecord })
            }
            title="お手本再生が終わったら自動で録音を開始します"
          >
            <Zap size={13} />
            お手本後に自動録音
          </button>
        </div>

        {/* Pronunciation Tip */}
        <div className="tip-banner">
          <span className="tip-tag">発音のコツ</span>
          <p>{currentPhrase.pronunciationTip}</p>
        </div>

        {/* Audio & Recording Controls */}
        <div className="control-dock">
          <div className="playback-controls">
            <button
              type="button"
              className={`btn btn-secondary ${isSpeakingModel ? 'speaking' : ''}`}
              onClick={() =>
                handlePlayModel(settings.speechRate, settings.shadowingAutoRecord)
              }
            >
              <Volume2 size={18} />
              <span>{isSpeakingModel ? '再生中...' : 'お手本を聞く'}</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => handlePlayModel(0.72, settings.shadowingAutoRecord)}
              title="0.72倍速でゆっくり聞く"
            >
              <Turtle size={18} />
              <span>ゆっくり</span>
            </button>

            <div className="speed-inline">
              <label htmlFor="speed-select">速度</label>
              <select
                id="speed-select"
                value={settings.speechRate}
                onChange={(e) =>
                  onUpdateSettings({ speechRate: parseFloat(e.target.value) })
                }
              >
                <option value={0.75}>0.75x</option>
                <option value={0.85}>0.85x</option>
                <option value={0.95}>0.95x</option>
                <option value={1.0}>1.0x</option>
                <option value={1.15}>1.15x</option>
              </select>
            </div>
          </div>

          <div className="record-stage">
            {!isRecording ? (
              <button
                type="button"
                className="mic-hero-btn"
                onClick={handleStartRecording}
                disabled={!speechSupported}
              >
                <span className="mic-icon-ring">
                  <Mic size={26} />
                </span>
                <span className="mic-btn-copy">
                  <strong>声に出して発音チェック</strong>
                  <small>タップして話し始め、言い終わったら停止</small>
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="mic-hero-btn recording"
                onClick={handleStopRecording}
              >
                <span className="mic-icon-ring pulse">
                  <Square size={22} fill="currentColor" />
                </span>
                <span className="mic-btn-copy">
                  <strong>聞き取り中... タップして採点</strong>
                  <small className="live-transcript">
                    {interimText || '英語で話してください...'}
                  </small>
                </span>
              </button>
            )}
          </div>
        </div>

        {errorMsg && <div className="inline-alert error">{errorMsg}</div>}

        {/* Evaluation Result Panel */}
        {result && (
          <div className={`result-panel ${scoreTone}`}>
            <div className="result-header">
              <div className={`score-ring ${scoreTone}`}>
                <span className="score-value">{result.score}</span>
                <span className="score-unit">点</span>
              </div>
              <div className="result-summary">
                <div className="result-label-row">
                  <strong>認識されたあなたの発話</strong>
                  <div className="legend-dots">
                    <span className="dot exact">完璧</span>
                    <span className="dot close">惜しい</span>
                    <span className="dot missed">要練習</span>
                  </div>
                </div>
                <p className="transcript-quote">“{result.transcript}”</p>
                <div className="compare-actions">
                  {result.audioUrl && (
                    <button
                      type="button"
                      className={`btn btn-sm ${isPlayingUserAudio ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={handlePlayUserRecording}
                    >
                      <Play size={14} />
                      <span>{isPlayingUserAudio ? '再生中...' : '自分の声を聴く'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => handlePlayModel(settings.speechRate, false)}
                  >
                    <Volume2 size={14} />
                    <span>お手本と聞き比べ</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={handleStartRecording}
                  >
                    <RotateCcw size={14} />
                    <span>もう一回</span>
                  </button>
                </div>
              </div>
            </div>

            <ul className="feedback-list">
              {result.feedback.map((line, idx) => (
                <li key={idx}>{line}</li>
              ))}
            </ul>

            <WordPronunciationCoach
              targetPhrase={currentPhrase.en}
              result={result}
              settings={settings}
              focusedWordIndex={focusedWordIdx}
            />

            {settings.geminiApiKey.trim() && (
              <div className="ai-coach-block">
                {!aiCoaching ? (
                  <button
                    type="button"
                    className="btn btn-sm btn-ai"
                    onClick={handleAskAiCoaching}
                    disabled={loadingAiCoaching}
                  >
                    <Sparkles size={15} />
                    <span>
                      {loadingAiCoaching
                        ? 'AIが発音を分析中...'
                        : 'Gemini AIに詳しい発音のコツを聞く'}
                    </span>
                  </button>
                ) : (
                  <div className="ai-coach-card">
                    <div className="ai-coach-title">
                      <Sparkles size={15} />
                      <span>Gemini 発音コーチ</span>
                    </div>
                    <p className="ai-coach-text">{aiCoaching}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Phrase Stepper Footer */}
        <div className="stepper-footer">
          <button type="button" className="btn btn-ghost" onClick={handlePrev}>
            <ChevronLeft size={18} />
            <span>前のフレーズ</span>
          </button>

          <div className="step-dots" aria-label="フレーズ進捗">
            {phrases.map((p, i) => {
              const mastered = (progress.bestScores[p.id] ?? 0) >= 80;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`step-dot ${i === phraseIndex ? 'current' : ''} ${
                    mastered ? 'mastered' : ''
                  }`}
                  onClick={() => setPhraseIndex(i)}
                  aria-label={`フレーズ ${i + 1}`}
                />
              );
            })}
          </div>

          <button type="button" className="btn btn-primary" onClick={handleNext}>
            <span>次のフレーズ</span>
            <ChevronRight size={18} />
          </button>
        </div>
      </section>
    </div>
  );
};
