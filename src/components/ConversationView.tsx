import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lightbulb,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Turtle,
  Volume2,
} from 'lucide-react';
import { SCENES } from '../data/curriculum';
import { fetchRoleplayCoaching, sendRoleplayReplyFast } from '../services/aiTutor';
import {
  isSpeechRecognitionSupported,
  speakEnglish,
  startVoiceCapture,
  stopSpeaking,
  VoiceCaptureSession,
} from '../services/speech';
import { ChatMessage, SceneInfo, SuggestedReply, UserSettings } from '../types';

interface ConversationViewProps {
  settings: UserSettings;
  onOpenSettings: () => void;
  onRecordTurn: () => void;
}

const LEVEL_TEXT: Record<SceneInfo['level'], string> = {
  beginner: '初級',
  elementary: '初中級',
  intermediate: '中級',
};

export const ConversationView: React.FC<ConversationViewProps> = ({
  settings,
  onOpenSettings,
  onRecordTurn,
}) => {
  const [activeScene, setActiveScene] = useState<SceneInfo | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [interactionId, setInteractionId] = useState<string | undefined>(undefined);
  const [suggestions, setSuggestions] = useState<SuggestedReply[]>([]);
  const [showHints, setShowHints] = useState(true);
  const [revealedTranslations, setRevealedTranslations] = useState<Record<string, boolean>>({});
  const [scenarioDone, setScenarioDone] = useState(false);

  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const captureRef = useRef<VoiceCaptureSession | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const speechSupported = isSpeechRecognitionSupported();
  const hasApiKey = Boolean(settings.geminiApiKey.trim());

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      captureRef.current?.abort();
    };
  }, []);

  const startScene = (scene: SceneInfo) => {
    stopSpeaking();
    captureRef.current?.abort();
    setActiveScene(scene);
    setTurnIndex(0);
    setInteractionId(undefined);
    setScenarioDone(false);
    setErrorMsg(null);
    setInputText('');
    setRevealedTranslations({});

    const openingMsg: ChatMessage = {
      id: `ai-open-${Date.now()}`,
      role: 'ai',
      text: scene.openingEn,
      translationJa: scene.openingJa,
      timestamp: Date.now(),
    };
    setMessages([openingMsg]);
    setSuggestions(scene.openingSuggestions);

    if (settings.autoPlayAi) {
      speakEnglish(scene.openingEn, {
        rate: settings.speechRate,
        accent: settings.accent,
        voiceName: settings.voiceName,
      });
    }
  };

  const handleExitScene = () => {
    stopSpeaking();
    captureRef.current?.abort();
    setIsRecording(false);
    setActiveScene(null);
  };

  const handleSpeakText = (text: string, slow = false) => {
    speakEnglish(text, {
      rate: slow ? 0.72 : settings.speechRate,
      accent: settings.accent,
      voiceName: settings.voiceName,
    });
  };

  const submitUserMessage = async (rawText: string) => {
    if (!activeScene) return;
    const text = rawText.trim();
    if (!text || isThinking) return;

    stopSpeaking();
    setErrorMsg(null);
    setInputText('');

    const userMsgId = `user-${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      text,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsThinking(true);

    try {
      // Stage 1: Get partner's reply as fast as possible and start speaking immediately
      const reply = await sendRoleplayReplyFast({
        scene: activeScene,
        userText: text,
        turnIndex,
        apiKey: settings.geminiApiKey,
        previousInteractionId: interactionId,
      });

      setInteractionId(reply.interactionId);
      setTurnIndex((prev) => prev + 1);
      setScenarioDone(Boolean(reply.isScenarioComplete));
      onRecordTurn();

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'ai',
        text: reply.replyEn,
        translationJa: reply.replyJa,
        timestamp: Date.now(),
      };

      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === userMsgId && reply.offlineFeedback
            ? { ...m, feedback: reply.offlineFeedback }
            : m
        ),
        aiMsg,
      ]);
      setIsThinking(false);

      if (reply.offlineSuggestions) {
        setSuggestions(reply.offlineSuggestions);
      }

      if (settings.autoPlayAi) {
        speakEnglish(reply.replyEn, {
          rate: settings.speechRate,
          accent: settings.accent,
          voiceName: settings.voiceName,
        });
      }

      // Stage 2: Fetch coaching & next suggestions in the background without blocking conversation flow
      if (reply.usedAi && settings.geminiApiKey.trim()) {
        void fetchRoleplayCoaching({
          scene: activeScene,
          userText: text,
          aiReplyEn: reply.replyEn,
          apiKey: settings.geminiApiKey,
        })
          .then((coaching) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === userMsgId ? { ...m, feedback: coaching.feedback } : m
              )
            );
            if (coaching.suggestedReplies.length > 0) {
              setSuggestions(coaching.suggestedReplies);
            }
          })
          .catch(() => {
            // Keep conversation flowing smoothly even if coaching fails
          });
      }
    } catch (err) {
      setIsThinking(false);
      setErrorMsg(
        err instanceof Error
          ? `AI応答エラー: ${err.message}（APIキーを確認するか、設定から空にすると内蔵シナリオで続けられます）`
          : '応答の取得に失敗しました。'
      );
    }
  };

  const handleToggleMic = () => {
    if (isRecording) {
      captureRef.current?.stop();
      return;
    }
    if (!speechSupported) {
      setErrorMsg('音声認識に非対応のブラウザです。下のテキスト入力欄から会話できます。');
      return;
    }

    stopSpeaking();
    setErrorMsg(null);
    try {
      setIsRecording(true);
      const session = startVoiceCapture(
        settings.accent,
        {
          onInterim: (text) => setInputText(text),
          onComplete: (finalTranscript, _audioUrl, hadError) => {
            captureRef.current = null;
            setIsRecording(false);
            if (finalTranscript.trim()) {
              void submitUserMessage(finalTranscript);
            } else if (!hadError) {
              setErrorMsg('音声を聞き取れませんでした。もう一度お試しください。');
            }
          },
          onError: (msg) => setErrorMsg(msg),
        },
        {
          recordAudio: false,
          autoStopSilenceMs: 1600,
        }
      );
      captureRef.current = session;
    } catch (err) {
      setIsRecording(false);
      setErrorMsg(err instanceof Error ? err.message : 'マイクを起動できませんでした。');
    }
  };

  const toggleTranslation = (msgId: string) => {
    setRevealedTranslations((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  if (!activeScene) {
    return (
      <div className="view-stack">
        <div className="section-intro">
          <div>
            <h2>ロールプレイ英会話</h2>
            <p>シーンを選んで声でキャッチボール。話すたびに自然な言い換えと発音のコツをフィードバックします。</p>
          </div>
          <button
            type="button"
            className={`mode-status-pill ${hasApiKey ? 'ai' : 'offline'}`}
            onClick={onOpenSettings}
          >
            <Sparkles size={15} />
            <span>
              {hasApiKey
                ? 'Gemini AI 自由会話モード有効'
                : '内蔵シナリオモード（APIキー設定で自由会話に）'}
            </span>
          </button>
        </div>

        <div className="scene-grid">
          {SCENES.map((scene) => (
            <button
              key={scene.id}
              type="button"
              className="scene-card"
              onClick={() => startScene(scene)}
            >
              <div className="scene-card-head">
                <span className="scene-card-emoji">{scene.emoji}</span>
                <div className="badge-row">
                  <span className="cat-badge">
                    {scene.category === 'travel' ? '旅行' : '日常'}
                  </span>
                  <span className={`level-badge ${scene.level}`}>
                    {LEVEL_TEXT[scene.level]}
                  </span>
                </div>
              </div>
              <h3>{scene.titleJa}</h3>
              <p className="scene-card-en">{scene.titleEn}</p>
              <p className="scene-card-desc">{scene.descriptionJa}</p>
              <div className="scene-card-roles">
                <span>相手: {scene.aiRole}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="conversation-shell card">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-left">
          <button type="button" className="icon-btn" onClick={handleExitScene}>
            <ArrowLeft size={18} />
            <span>シーン一覧</span>
          </button>
          <div className="chat-title-block">
            <h3>
              {activeScene.emoji} {activeScene.titleJa}
            </h3>
            <small>相手: {activeScene.aiRole}</small>
          </div>
        </div>
        <div className="chat-header-right">
          <button
            type="button"
            className={`mode-chip ${hasApiKey ? 'ai' : 'offline'}`}
            onClick={onOpenSettings}
            title="AIモード設定を開く"
          >
            <Sparkles size={13} />
            <span>{hasApiKey ? 'Gemini AI' : '内蔵シナリオ'}</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => startScene(activeScene)}
            title="最初からやり直す"
          >
            <RotateCcw size={16} />
          </button>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="chat-stream">
        {messages.map((msg) => {
          const showJa = Boolean(revealedTranslations[msg.id]);
          return (
            <div key={msg.id} className={`chat-row ${msg.role}`}>
              <div className={`chat-bubble ${msg.role}`}>
                <p className="chat-text">{msg.text}</p>
                {msg.role === 'ai' && (
                  <>
                    {showJa && msg.translationJa && (
                      <p className="chat-translation">{msg.translationJa}</p>
                    )}
                    <div className="bubble-actions">
                      <button
                        type="button"
                        className="mini-action"
                        onClick={() => handleSpeakText(msg.text, false)}
                      >
                        <Volume2 size={14} />
                        <span>聞く</span>
                      </button>
                      <button
                        type="button"
                        className="mini-action"
                        onClick={() => handleSpeakText(msg.text, true)}
                      >
                        <Turtle size={14} />
                        <span>ゆっくり</span>
                      </button>
                      {msg.translationJa && (
                        <button
                          type="button"
                          className="mini-action"
                          onClick={() => toggleTranslation(msg.id)}
                        >
                          {showJa ? <EyeOff size={14} /> : <Eye size={14} />}
                          <span>{showJa ? '訳を隠す' : '日本語訳'}</span>
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>

              {msg.role === 'user' && msg.feedback && (
                <div className="coach-popover">
                  <div className="coach-row">
                    <span className="coach-badge">自然な言い換え</span>
                    <div className="coach-alt-line">
                      <strong>{msg.feedback.naturalAlternative}</strong>
                      <button
                        type="button"
                        className="mini-action"
                        onClick={() => handleSpeakText(msg.feedback!.naturalAlternative, false)}
                        title="お手本を聞く"
                      >
                        <Volume2 size={14} />
                      </button>
                    </div>
                  </div>
                  <p className="coach-note">{msg.feedback.feedbackJa}</p>
                  <p className="coach-pron">
                    <strong>発音ポイント:</strong> {msg.feedback.pronunciationFocus}
                  </p>
                </div>
              )}
            </div>
          );
        })}

        {isThinking && (
          <div className="chat-row ai">
            <div className="chat-bubble ai typing">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          </div>
        )}

        {scenarioDone && !hasApiKey && (
          <div className="scenario-complete-banner">
            <strong>このシナリオを最後までやり切りました！</strong>
            <p>
              もう一度別の言い方で練習するか、設定から Gemini APIキーを入力すると自由に会話を続けられます。
            </p>
            <div className="banner-actions">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => startScene(activeScene)}
              >
                もう一度練習する
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={handleExitScene}
              >
                別のシーンを選ぶ
              </button>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Hints Drawer */}
      {suggestions.length > 0 && !scenarioDone && (
        <div className="hints-box">
          <button
            type="button"
            className="hints-toggle"
            onClick={() => setShowHints((v) => !v)}
          >
            <Lightbulb size={15} />
            <span>詰まったときの返信ヒント（タップでお手本再生）</span>
            <span className="hints-chevron">{showHints ? '隠す' : '表示'}</span>
          </button>
          {showHints && (
            <div className="hints-list">
              {suggestions.map((s, idx) => (
                <div key={idx} className="hint-card">
                  <div className="hint-main">
                    <p className="hint-en">{s.en}</p>
                    <p className="hint-linking">{s.linking}</p>
                    <p className="hint-ja">{s.ja}</p>
                  </div>
                  <div className="hint-btns">
                    <button
                      type="button"
                      className="icon-circle"
                      onClick={() => handleSpeakText(s.en, false)}
                      title="発音を聞く"
                    >
                      <Volume2 size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-xs btn-ghost"
                      onClick={() => setInputText(s.en)}
                      title="入力欄にセット"
                    >
                      入力
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {errorMsg && <div className="inline-alert error chat-error">{errorMsg}</div>}

      {/* Composer */}
      <form
        className="chat-composer"
        onSubmit={(e) => {
          e.preventDefault();
          void submitUserMessage(inputText);
        }}
      >
        <button
          type="button"
          className={`chat-mic-btn ${isRecording ? 'recording' : ''}`}
          onClick={handleToggleMic}
          disabled={isThinking || !speechSupported}
          title={isRecording ? '停止して送信' : '声で話す'}
        >
          {isRecording ? <Square size={18} fill="currentColor" /> : <Mic size={20} />}
        </button>

        <input
          type="text"
          className="chat-input"
          placeholder={
            isRecording
              ? '聞き取り中... 話し終わると自動で送信されます'
              : 'マイクで話すか、英語で入力してください...'
          }
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isThinking}
        />

        <button
          type="submit"
          className="chat-send-btn"
          disabled={!inputText.trim() || isThinking}
          aria-label="送信"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};
