import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  AudioWaveform,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Lightbulb,
  Mic,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Turtle,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  evaluateCompositionAttempt,
  getAiPronunciationCoaching,
  QUICK_JAPANESE_PROMPTS,
  splitIntoChunks,
  translateJapaneseForTraining,
} from '../services/aiTutor';
import {
  isSpeechRecognitionSupported,
  speakEnglish,
  startVoiceCapture,
  stopSpeaking,
  VoiceCaptureSession,
} from '../services/speech';
import {
  CompositionEvalResult,
  CustomPhraseItem,
  PronunciationResult,
  ToneStyle,
  UserSettings,
} from '../types';
import { evaluatePronunciation } from '../utils/pronunciation';
import { WordPronunciationCoach } from './WordPronunciationCoach';

interface CustomTrainerViewProps {
  settings: UserSettings;
  customPhrases: CustomPhraseItem[];
  onAddPhrase: (item: CustomPhraseItem) => void;
  onUpdatePhrase: (id: string, patch: Partial<CustomPhraseItem>) => void;
  onDeletePhrase: (id: string) => void;
  onRecordCustomScore: (item: CustomPhraseItem, score: number) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onOpenSettings: () => void;
}

type TrainerMode = 'composition' | 'shadowing';

export const CustomTrainerView: React.FC<CustomTrainerViewProps> = ({
  settings,
  customPhrases,
  onAddPhrase,
  onUpdatePhrase,
  onDeletePhrase,
  onRecordCustomScore,
  onUpdateSettings,
  onOpenSettings,
}) => {
  const [japaneseInput, setJapaneseInput] = useState('');
  const [tone, setTone] = useState<ToneStyle>('casual');
  const [isTranslating, setIsTranslating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(
    customPhrases[0]?.id ?? null
  );
  const [mode, setMode] = useState<TrainerMode>('composition');

  // Inline English editor state
  const [isEditingEn, setIsEditingEn] = useState(false);
  const [editEnDraft, setEditEnDraft] = useState('');

  // Composition mode state
  const [compInput, setCompInput] = useState('');
  const [revealedChunks, setRevealedChunks] = useState(0);
  const [showModelInComp, setShowModelInComp] = useState(false);
  const [isEvaluatingComp, setIsEvaluatingComp] = useState(false);
  const [compResult, setCompResult] = useState<CompositionEvalResult | null>(null);
  const [isRecordingComp, setIsRecordingComp] = useState(false);

  // Shadowing mode state
  const [isSpeakingModel, setIsSpeakingModel] = useState(false);
  const [isRecordingShadow, setIsRecordingShadow] = useState(false);
  const [interimShadow, setInterimShadow] = useState('');
  const [shadowResult, setShadowResult] = useState<PronunciationResult | null>(null);
  const [isPlayingUserAudio, setIsPlayingUserAudio] = useState(false);
  const [aiCoaching, setAiCoaching] = useState<string | null>(null);
  const [loadingAiCoaching, setLoadingAiCoaching] = useState(false);
  const [focusedWordIdx, setFocusedWordIdx] = useState<number | null>(null);

  const captureRef = useRef<VoiceCaptureSession | null>(null);
  const userAudioRef = useRef<HTMLAudioElement | null>(null);

  const activeItem =
    customPhrases.find((p) => p.id === selectedId) ?? customPhrases[0] ?? null;

  const speechSupported = isSpeechRecognitionSupported();
  const hasApiKey = Boolean(settings.geminiApiKey.trim());

  const stopAll = () => {
    stopSpeaking();
    setIsSpeakingModel(false);
    if (captureRef.current) {
      captureRef.current.abort();
      captureRef.current = null;
    }
    setIsRecordingComp(false);
    setIsRecordingShadow(false);
    if (userAudioRef.current) {
      userAudioRef.current.pause();
      userAudioRef.current = null;
    }
    setIsPlayingUserAudio(false);
  };

  useEffect(() => {
    return () => stopAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    stopAll();
    setCompInput('');
    setRevealedChunks(0);
    setShowModelInComp(false);
    setCompResult(null);
    setShadowResult(null);
    setInterimShadow('');
    setAiCoaching(null);
    setFocusedWordIdx(null);
    setIsEditingEn(false);
    setErrorMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeItem?.id]);

  const handleGenerate = async (sourceJa?: string) => {
    const text = (sourceJa ?? japaneseInput).trim();
    if (!text || isTranslating) return;

    setIsTranslating(true);
    setErrorMsg(null);
    setNotice(null);

    try {
      const { item, fallbackNotice } = await translateJapaneseForTraining({
        japaneseText: text,
        tone,
        apiKey: settings.geminiApiKey,
      });
      onAddPhrase(item);
      setSelectedId(item.id);
      setJapaneseInput('');
      if (fallbackNotice) {
        setNotice(fallbackNotice);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `変換エラー: ${err.message}`
          : '英語への変換に失敗しました。'
      );
    } finally {
      setIsTranslating(false);
    }
  };

  const handlePlayEnglish = (
    text: string,
    customRate?: number,
    triggerAutoRecord = false
  ) => {
    if (isRecordingShadow) {
      captureRef.current?.stop();
    }
    setErrorMsg(null);
    speakEnglish(text, {
      rate: customRate ?? settings.speechRate,
      accent: settings.accent,
      voiceName: settings.voiceName,
      onStart: () => setIsSpeakingModel(true),
      onEnd: () => {
        setIsSpeakingModel(false);
        if (triggerAutoRecord && speechSupported && mode === 'shadowing') {
          handleStartShadowRecording();
        }
      },
      onError: () => setIsSpeakingModel(false),
    });
  };

  // Composition voice input
  const handleToggleCompMic = () => {
    if (isRecordingComp) {
      captureRef.current?.stop();
      return;
    }
    if (!speechSupported) {
      setErrorMsg('音声認識に非対応のブラウザです。テキスト入力欄から英作文できます。');
      return;
    }
    stopSpeaking();
    setErrorMsg(null);
    try {
      setIsRecordingComp(true);
      const session = startVoiceCapture(
        settings.accent,
        {
          onInterim: (t) => setCompInput(t),
          onComplete: (finalTranscript, _audioUrl, hadError) => {
            captureRef.current = null;
            setIsRecordingComp(false);
            if (finalTranscript.trim()) {
              setCompInput(finalTranscript.trim());
            } else if (!hadError) {
              setErrorMsg('音声が認識できませんでした。もう一度はっきり話してみてください。');
            }
          },
          onError: (msg) => setErrorMsg(msg),
        },
        false
      );
      captureRef.current = session;
    } catch (err) {
      setIsRecordingComp(false);
      setErrorMsg(err instanceof Error ? err.message : 'マイク起動に失敗しました。');
    }
  };

  const handleSubmitComposition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem || !compInput.trim() || isEvaluatingComp) return;
    setIsEvaluatingComp(true);
    setErrorMsg(null);

    try {
      const res = await evaluateCompositionAttempt({
        ja: activeItem.ja,
        targetEn: activeItem.en,
        userAnswer: compInput.trim(),
        apiKey: settings.geminiApiKey,
      });
      setCompResult(res);
      setShowModelInComp(true);
      const prevBest = activeItem.bestCompositionScore ?? 0;
      onUpdatePhrase(activeItem.id, {
        bestCompositionScore: Math.max(prevBest, res.score),
      });
      onRecordCustomScore(activeItem, res.score);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `採点エラー: ${err.message}` : '英作文の採点に失敗しました。'
      );
    } finally {
      setIsEvaluatingComp(false);
    }
  };

  // Shadowing recording
  const handleStartShadowRecording = () => {
    if (!activeItem) return;
    if (!speechSupported) {
      setErrorMsg('音声認識に対応したブラウザ（Chrome / Safari）でお試しください。');
      return;
    }
    stopSpeaking();
    setIsSpeakingModel(false);
    setErrorMsg(null);
    setInterimShadow('');
    setAiCoaching(null);

    try {
      setIsRecordingShadow(true);
      const session = startVoiceCapture(
        settings.accent,
        {
          onInterim: (t) => setInterimShadow(t),
          onComplete: (finalTranscript, audioUrl, hadError) => {
            captureRef.current = null;
            setIsRecordingShadow(false);
            if (!finalTranscript) {
              if (!hadError) {
                setErrorMsg('音声が認識できませんでした。もう一度はっきり話してみてください。');
              }
              return;
            }
            const evaluated = evaluatePronunciation(
              activeItem.en,
              finalTranscript,
              audioUrl
            );
            setShadowResult(evaluated);
            const prevBest = activeItem.bestShadowingScore ?? 0;
            onUpdatePhrase(activeItem.id, {
              bestShadowingScore: Math.max(prevBest, evaluated.score),
            });
            onRecordCustomScore(activeItem, evaluated.score);
          },
          onError: (msg) => setErrorMsg(msg),
        },
        true
      );
      captureRef.current = session;
    } catch (err) {
      setIsRecordingShadow(false);
      setErrorMsg(err instanceof Error ? err.message : 'マイク起動に失敗しました。');
    }
  };

  const handlePlayUserAudio = () => {
    if (!shadowResult?.audioUrl) return;
    stopSpeaking();
    setIsSpeakingModel(false);
    if (userAudioRef.current) {
      userAudioRef.current.pause();
      userAudioRef.current = null;
    }
    const audio = new Audio(shadowResult.audioUrl);
    userAudioRef.current = audio;
    setIsPlayingUserAudio(true);
    audio.onended = () => setIsPlayingUserAudio(false);
    audio.onerror = () => setIsPlayingUserAudio(false);
    void audio.play();
  };

  const handleAskAiCoach = async () => {
    if (!activeItem || !shadowResult || !settings.geminiApiKey.trim()) return;
    setLoadingAiCoaching(true);
    try {
      const tip = await getAiPronunciationCoaching({
        targetPhrase: activeItem.en,
        spokenText: shadowResult.transcript,
        score: shadowResult.score,
        apiKey: settings.geminiApiKey,
      });
      setAiCoaching(tip);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `AIコーチエラー: ${err.message}` : 'AIコーチ取得に失敗しました。'
      );
    } finally {
      setLoadingAiCoaching(false);
    }
  };

  const handleSaveEditedEnglish = () => {
    if (!activeItem || !editEnDraft.trim()) return;
    const nextEn = editEnDraft.trim();
    onUpdatePhrase(activeItem.id, {
      en: nextEn,
      chunks: splitIntoChunks(nextEn),
    });
    setIsEditingEn(false);
    setShadowResult(null);
    setCompResult(null);
  };

  const shadowTone = !shadowResult
    ? 'neutral'
    : shadowResult.score >= 85
      ? 'great'
      : shadowResult.score >= 65
        ? 'good'
        : 'retry';

  return (
    <div className="view-stack">
      {/* Creator Card */}
      <section className="card custom-creator-card">
        <div className="creator-header">
          <div>
            <h2>言いたい日本語から英語トレーニングを作成</h2>
            <p>
              普段話したいことを日本語で入力すると、自然な英語表現に変換して<strong>瞬間英作文</strong>と<strong>シャドーイング発音練習</strong>ができます。
            </p>
          </div>
          <button
            type="button"
            className={`mode-status-pill ${hasApiKey ? 'ai' : 'offline'}`}
            onClick={onOpenSettings}
          >
            <Sparkles size={15} />
            <span>
              {hasApiKey
                ? 'Gemini AI 自由翻訳ON'
                : '内蔵フレーズモード（APIキーで自由翻訳）'}
            </span>
          </button>
        </div>

        <form
          className="creator-form"
          onSubmit={(e) => {
            e.preventDefault();
            void handleGenerate();
          }}
        >
          <div className="tone-row">
            <span className="tone-label">話し方のトーン:</span>
            <button
              type="button"
              className={`chip-toggle ${tone === 'casual' ? 'on accent' : ''}`}
              onClick={() => setTone('casual')}
            >
              カジュアル（日常・友達）
            </button>
            <button
              type="button"
              className={`chip-toggle ${tone === 'polite' ? 'on accent' : ''}`}
              onClick={() => setTone('polite')}
            >
              丁寧（旅行・お店・仕事）
            </button>
          </div>

          <div className="creator-input-row">
            <input
              type="text"
              className="creator-input"
              placeholder="例：昨日の夜、友達と美味しいラーメンを食べに行った"
              value={japaneseInput}
              onChange={(e) => setJapaneseInput(e.target.value)}
              disabled={isTranslating}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!japaneseInput.trim() || isTranslating}
            >
              <Sparkles size={16} />
              <span>{isTranslating ? '変換中...' : '英語にする'}</span>
            </button>
          </div>
        </form>

        <div className="quick-prompts">
          <span className="quick-label">クイック例文（タップで作成）:</span>
          <div className="quick-chips">
            {QUICK_JAPANESE_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                className="quick-chip"
                onClick={() => {
                  setJapaneseInput(q);
                  void handleGenerate(q);
                }}
                disabled={isTranslating}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {notice && <div className="inline-alert info">{notice}</div>}
        {errorMsg && <div className="inline-alert error">{errorMsg}</div>}
      </section>

      {/* Active Phrase Training Workspace */}
      {activeItem && (
        <section className="card practice-card">
          <div className="practice-card-top">
            <div className="mode-switch" role="tablist" aria-label="トレーニング種別">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'composition'}
                className={`mode-switch-btn ${mode === 'composition' ? 'active' : ''}`}
                onClick={() => setMode('composition')}
              >
                <PenTool size={15} />
                <span>瞬間英作文</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'shadowing'}
                className={`mode-switch-btn ${mode === 'shadowing' ? 'active' : ''}`}
                onClick={() => setMode('shadowing')}
              >
                <AudioWaveform size={15} />
                <span>シャドーイング・発音</span>
              </button>
            </div>

            <div className="badge-row">
              <span className="cat-badge">
                {activeItem.tone === 'casual' ? 'カジュアル' : '丁寧'}
              </span>
              {activeItem.bestCompositionScore !== undefined && (
                <span className="best-badge">英作文 {activeItem.bestCompositionScore}点</span>
              )}
              {activeItem.bestShadowingScore !== undefined && (
                <span className="best-badge">発音 {activeItem.bestShadowingScore}点</span>
              )}
            </div>
          </div>

          {/* Composition Mode */}
          {mode === 'composition' && (
            <div className="trainer-body">
              <div className="comp-prompt-box">
                <span className="comp-label">これを英語で言ってみよう</span>
                <p className="comp-ja-hero">{activeItem.ja}</p>

                <div className="comp-hint-bar">
                  <button
                    type="button"
                    className="btn btn-xs btn-secondary"
                    onClick={() =>
                      setRevealedChunks((prev) =>
                        Math.min(activeItem.chunks.length, prev + 1)
                      )
                    }
                    disabled={revealedChunks >= activeItem.chunks.length}
                  >
                    <Lightbulb size={14} />
                    <span>
                      語順ヒント ({revealedChunks}/{activeItem.chunks.length})
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost"
                    onClick={() => setShowModelInComp((v) => !v)}
                  >
                    {showModelInComp ? <EyeOff size={14} /> : <Eye size={14} />}
                    <span>{showModelInComp ? 'お手本を隠す' : 'お手本を見る'}</span>
                  </button>
                </div>

                {revealedChunks > 0 && (
                  <div className="chunk-hints">
                    {activeItem.chunks.slice(0, revealedChunks).map((chunk, i) => (
                      <span key={i} className="chunk-pill">
                        {i + 1}. {chunk}
                      </span>
                    ))}
                  </div>
                )}

                {showModelInComp && (
                  <div className="model-reveal-box">
                    <div className="model-reveal-row">
                      <strong>{activeItem.en}</strong>
                      <button
                        type="button"
                        className="icon-circle"
                        onClick={() => handlePlayEnglish(activeItem.en)}
                        title="お手本を再生"
                      >
                        <Volume2 size={15} />
                      </button>
                    </div>
                    {activeItem.linkingGuide && (
                      <p className="hint-linking">{activeItem.linkingGuide}</p>
                    )}
                    {activeItem.grammarPoint && (
                      <p className="model-grammar">{activeItem.grammarPoint}</p>
                    )}
                  </div>
                )}
              </div>

              <form className="comp-form" onSubmit={handleSubmitComposition}>
                <div className="comp-input-wrap">
                  <button
                    type="button"
                    className={`chat-mic-btn ${isRecordingComp ? 'recording' : ''}`}
                    onClick={handleToggleCompMic}
                    disabled={!speechSupported || isEvaluatingComp}
                    title={isRecordingComp ? '録音を停止' : '声で英作文する'}
                  >
                    {isRecordingComp ? (
                      <Square size={18} fill="currentColor" />
                    ) : (
                      <Mic size={20} />
                    )}
                  </button>
                  <input
                    type="text"
                    className="chat-input"
                    placeholder={
                      isRecordingComp
                        ? '英語を聞き取り中... 話し終わったら停止ボタンをタップ'
                        : 'マイクで話すか、自分で英語を組み立てて入力...'
                    }
                    value={compInput}
                    onChange={(e) => setCompInput(e.target.value)}
                    disabled={isEvaluatingComp}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!compInput.trim() || isEvaluatingComp}
                  >
                    {isEvaluatingComp ? '採点中...' : '採点する'}
                  </button>
                </div>
              </form>

              {compResult && (
                <div
                  className={`result-panel ${
                    compResult.score >= 85
                      ? 'great'
                      : compResult.score >= 60
                        ? 'good'
                        : 'retry'
                  }`}
                >
                  <div className="result-header">
                    <div
                      className={`score-ring ${
                        compResult.score >= 85
                          ? 'great'
                          : compResult.score >= 60
                            ? 'good'
                            : 'retry'
                      }`}
                    >
                      <span className="score-value">{compResult.score}</span>
                      <span className="score-unit">点</span>
                    </div>
                    <div className="result-summary">
                      <strong>あなたの英作文</strong>
                      <p className="transcript-quote">“{compResult.userAnswer}”</p>
                      <p className="coach-note">{compResult.verdictJa}</p>
                    </div>
                  </div>

                  <div className="model-reveal-box">
                    <span className="coach-badge">自然なネイティブ表現</span>
                    <div className="model-reveal-row">
                      <strong>{compResult.betterExpression}</strong>
                      <button
                        type="button"
                        className="btn btn-xs btn-secondary"
                        onClick={() => handlePlayEnglish(compResult.betterExpression)}
                      >
                        <Volume2 size={14} />
                        <span>聞く</span>
                      </button>
                    </div>
                    <p className="model-grammar">{compResult.tipJa}</p>
                  </div>

                  <div className="compare-actions">
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => setMode('shadowing')}
                    >
                      <span>この表現でシャドーイング発音練習へ</span>
                      <ArrowRight size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => {
                        setCompInput('');
                        setCompResult(null);
                      }}
                    >
                      <RotateCcw size={14} />
                      <span>もう一回挑戦</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Shadowing Mode */}
          {mode === 'shadowing' && (
            <div className="trainer-body">
              <div className="phrase-hero">
                <div className="custom-hero-top">
                  <span className="comp-label">あなたの日本語: {activeItem.ja}</span>
                  {!isEditingEn ? (
                    <button
                      type="button"
                      className="mini-action"
                      onClick={() => {
                        setEditEnDraft(activeItem.en);
                        setIsEditingEn(true);
                      }}
                    >
                      <Edit3 size={13} />
                      <span>英文を編集</span>
                    </button>
                  ) : (
                    <div className="edit-en-bar">
                      <input
                        type="text"
                        className="chat-input"
                        value={editEnDraft}
                        onChange={(e) => setEditEnDraft(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-xs btn-primary"
                        onClick={handleSaveEditedEnglish}
                      >
                        <Check size={14} />
                        <span>保存</span>
                      </button>
                    </div>
                  )}
                </div>

                {shadowResult ? (
                  <div className="phrase-en-words-wrap">
                    <p className="phrase-en-words">
                      {shadowResult.words.map((w, i) => (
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
                    {shadowResult.words.some((w) => w.status !== 'exact') && (
                      <span className="word-chip-tap-hint">
                        赤・黄色の単語をタップするとゆっくり再生＆下の詳細解説へ移動します
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="phrase-en">{activeItem.en}</p>
                )}

                {activeItem.linkingGuide && (
                  <div className="linking-box">
                    <span className="linking-label">音のつながり</span>
                    <span className="linking-text">{activeItem.linkingGuide}</span>
                  </div>
                )}

                {activeItem.ipa && <p className="phrase-ipa">{activeItem.ipa}</p>}

                {activeItem.alternativeEn && activeItem.alternativeEn !== activeItem.en && (
                  <div className="alt-phrase-row">
                    <span>別の言い方: <strong>{activeItem.alternativeEn}</strong></span>
                    <button
                      type="button"
                      className="mini-action"
                      onClick={() => handlePlayEnglish(activeItem.alternativeEn)}
                    >
                      <Volume2 size={13} />
                      <span>聞く</span>
                    </button>
                  </div>
                )}
              </div>

              {(activeItem.pronunciationTip || activeItem.grammarPoint) && (
                <div className="tips-two-col">
                  {activeItem.pronunciationTip && (
                    <div className="tip-banner">
                      <span className="tip-tag">発音のコツ</span>
                      <p>{activeItem.pronunciationTip}</p>
                    </div>
                  )}
                  {activeItem.grammarPoint && (
                    <div className="tip-banner">
                      <span className="tip-tag green">表現ポイント</span>
                      <p>{activeItem.grammarPoint}</p>
                    </div>
                  )}
                </div>
              )}

              <div className="control-dock">
                <div className="playback-controls">
                  <button
                    type="button"
                    className={`btn btn-secondary ${isSpeakingModel ? 'speaking' : ''}`}
                    onClick={() =>
                      handlePlayEnglish(
                        activeItem.en,
                        settings.speechRate,
                        settings.shadowingAutoRecord
                      )
                    }
                  >
                    <Volume2 size={18} />
                    <span>{isSpeakingModel ? '再生中...' : 'お手本を聞く'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() =>
                      handlePlayEnglish(activeItem.en, 0.72, settings.shadowingAutoRecord)
                    }
                  >
                    <Turtle size={18} />
                    <span>ゆっくり</span>
                  </button>

                  <button
                    type="button"
                    className={`chip-toggle ${
                      settings.shadowingAutoRecord ? 'on accent' : ''
                    }`}
                    onClick={() =>
                      onUpdateSettings({
                        shadowingAutoRecord: !settings.shadowingAutoRecord,
                      })
                    }
                  >
                    <Zap size={13} />
                    お手本後に自動録音
                  </button>
                </div>

                <div className="record-stage">
                  {!isRecordingShadow ? (
                    <button
                      type="button"
                      className="mic-hero-btn"
                      onClick={handleStartShadowRecording}
                      disabled={!speechSupported}
                    >
                      <span className="mic-icon-ring">
                        <Mic size={26} />
                      </span>
                      <span className="mic-btn-copy">
                        <strong>声に出して発音チェック</strong>
                        <small>自分の英語フレーズをネイティブ発音で言ってみよう</small>
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="mic-hero-btn recording"
                      onClick={() => captureRef.current?.stop()}
                    >
                      <span className="mic-icon-ring pulse">
                        <Square size={22} fill="currentColor" />
                      </span>
                      <span className="mic-btn-copy">
                        <strong>聞き取り中... タップして採点</strong>
                        <small className="live-transcript">
                          {interimShadow || '英語で話してください...'}
                        </small>
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {shadowResult && (
                <div className={`result-panel ${shadowTone}`}>
                  <div className="result-header">
                    <div className={`score-ring ${shadowTone}`}>
                      <span className="score-value">{shadowResult.score}</span>
                      <span className="score-unit">点</span>
                    </div>
                    <div className="result-summary">
                      <strong>認識されたあなたの発話</strong>
                      <p className="transcript-quote">“{shadowResult.transcript}”</p>
                      <div className="compare-actions">
                        {shadowResult.audioUrl && (
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              isPlayingUserAudio ? 'btn-primary' : 'btn-secondary'
                            }`}
                            onClick={handlePlayUserAudio}
                          >
                            <Play size={14} />
                            <span>
                              {isPlayingUserAudio ? '再生中...' : '自分の声を聴く'}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() =>
                            handlePlayEnglish(activeItem.en, settings.speechRate, false)
                          }
                        >
                          <Volume2 size={14} />
                          <span>お手本と聞き比べ</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={handleStartShadowRecording}
                        >
                          <RotateCcw size={14} />
                          <span>もう一回</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <ul className="feedback-list">
                    {shadowResult.feedback.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>

                  <WordPronunciationCoach
                    targetPhrase={activeItem.en}
                    result={shadowResult}
                    settings={settings}
                    focusedWordIndex={focusedWordIdx}
                  />

                  {hasApiKey && (
                    <div className="ai-coach-block">
                      {!aiCoaching ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-ai"
                          onClick={handleAskAiCoach}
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
            </div>
          )}
        </section>
      )}

      {/* Saved Custom Phrasebook */}
      <section className="card review-section">
        <div className="review-head">
          <h3>マイフレーズ帳（{customPhrases.length}）</h3>
          <p>変換した自分のフレーズは自動で保存され、いつでも反復トレーニングできます。</p>
        </div>

        {customPhrases.length === 0 ? (
          <div className="empty-box">
            上の入力欄に話したい日本語を入れるか、クイック例文をタップすると、あなた専用の練習カードが作られます。
          </div>
        ) : (
          <div className="phrase-review-list">
            {customPhrases.map((item) => {
              const isSelected = activeItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  className={`review-item ${isSelected ? 'selected-item' : ''}`}
                >
                  <div className="review-item-body">
                    <div className="review-meta">
                      <span className="cat-badge">
                        {item.tone === 'casual' ? 'カジュアル' : '丁寧'}
                      </span>
                      {item.bestCompositionScore !== undefined && (
                        <span className="score-pill good">
                          英作文 {item.bestCompositionScore}点
                        </span>
                      )}
                      {item.bestShadowingScore !== undefined && (
                        <span className="best-badge">
                          発音 {item.bestShadowingScore}点
                        </span>
                      )}
                    </div>
                    <p className="review-ja" style={{ fontWeight: 600 }}>
                      {item.ja}
                    </p>
                    <p className="review-en">{item.en}</p>
                  </div>
                  <div className="review-item-actions">
                    <button
                      type="button"
                      className="icon-circle"
                      onClick={() => handlePlayEnglish(item.en)}
                      title="お手本を再生"
                    >
                      <Volume2 size={16} />
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        isSelected ? 'btn-secondary' : 'btn-primary'
                      }`}
                      onClick={() => setSelectedId(item.id)}
                    >
                      {isSelected ? '練習中' : '練習する'}
                    </button>
                    <button
                      type="button"
                      className="icon-circle danger"
                      onClick={() => onDeletePhrase(item.id)}
                      title="削除"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
