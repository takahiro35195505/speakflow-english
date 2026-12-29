import React, { useState } from 'react';
import {
  AudioWaveform,
  BookMarked,
  Flame,
  Languages,
  MessageSquareText,
  Settings,
  Sparkles,
} from 'lucide-react';
import { ConversationView } from './components/ConversationView';
import { CustomTrainerView } from './components/CustomTrainerView';
import { ReviewView } from './components/ReviewView';
import { SettingsModal } from './components/SettingsModal';
import { ShadowingView } from './components/ShadowingView';
import { isSpeechRecognitionSupported } from './services/speech';
import {
  AppTab,
  CustomPhraseItem,
  PhraseItem,
  ProgressState,
  UserSettings,
} from './types';
import {
  loadCustomPhrases,
  loadProgress,
  loadSettings,
  recordPracticeAttempt,
  recordRoleplayTurn,
  saveCustomPhrases,
  saveSettings,
  toggleBookmark,
} from './utils/storage';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('shadowing');
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [customPhrases, setCustomPhrases] = useState<CustomPhraseItem[]>(() =>
    loadCustomPhrases()
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [jumpTarget, setJumpTarget] = useState<{
    sceneId: string;
    phraseId: string | null;
  }>({
    sceneId: 'cafe',
    phraseId: null,
  });

  const speechSupported = isSpeechRecognitionSupported();
  const hasApiKey = Boolean(settings.geminiApiKey.trim());

  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const handleRecordPractice = (phrase: PhraseItem, score: number) => {
    setProgress((prev) =>
      recordPracticeAttempt(prev, {
        phraseId: phrase.id,
        phraseEn: phrase.en,
        sceneId: phrase.sceneId,
        score,
      })
    );
  };

  const handleRecordCustomScore = (item: CustomPhraseItem, score: number) => {
    setProgress((prev) =>
      recordPracticeAttempt(prev, {
        phraseId: item.id,
        phraseEn: item.en,
        sceneId: 'custom',
        score,
      })
    );
  };

  const handleAddCustomPhrase = (item: CustomPhraseItem) => {
    setCustomPhrases((prev) => {
      const next = [item, ...prev];
      saveCustomPhrases(next);
      return next;
    });
  };

  const handleUpdateCustomPhrase = (
    id: string,
    patch: Partial<CustomPhraseItem>
  ) => {
    setCustomPhrases((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...patch } : p));
      saveCustomPhrases(next);
      return next;
    });
  };

  const handleDeleteCustomPhrase = (id: string) => {
    setCustomPhrases((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveCustomPhrases(next);
      return next;
    });
  };

  const handleToggleBookmark = (phraseId: string) => {
    setProgress((prev) => toggleBookmark(prev, phraseId));
  };

  const handleRecordRoleplayTurn = () => {
    setProgress((prev) => recordRoleplayTurn(prev));
  };

  const handleJumpToPhrase = (sceneId: string, phraseId: string) => {
    if (sceneId === 'custom') {
      setActiveTab('custom');
      return;
    }
    setJumpTarget({ sceneId, phraseId });
    setActiveTab('shadowing');
  };

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="brand">
            <div className="brand-logo" aria-hidden="true">
              <AudioWaveform size={22} />
            </div>
            <div>
              <h1>SpeakFlow</h1>
              <span className="brand-sub">英会話 & 発音トレーニング</span>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="メインナビゲーション">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'shadowing' ? 'active' : ''}`}
              onClick={() => setActiveTab('shadowing')}
            >
              <AudioWaveform size={16} />
              <span>シャドーイング</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'custom' ? 'active' : ''}`}
              onClick={() => setActiveTab('custom')}
            >
              <Languages size={16} />
              <span>日本語→英語</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'conversation' ? 'active' : ''}`}
              onClick={() => setActiveTab('conversation')}
            >
              <MessageSquareText size={16} />
              <span>ロールプレイ</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'review' ? 'active' : ''}`}
              onClick={() => setActiveTab('review')}
            >
              <BookMarked size={16} />
              <span>復習・進捗</span>
              {progress.bookmarks.length > 0 && (
                <span className="nav-badge">{progress.bookmarks.length}</span>
              )}
            </button>
          </nav>

          <div className="top-actions">
            <div className="streak-pill" title="連続学習日数">
              <Flame size={15} />
              <span>{progress.streakDays}日</span>
            </div>
            <button
              type="button"
              className={`settings-btn ${hasApiKey ? 'connected' : ''}`}
              onClick={() => setSettingsOpen(true)}
              aria-label="設定を開く"
            >
              {hasApiKey ? <Sparkles size={16} /> : <Settings size={17} />}
              <span className="settings-label">
                {hasApiKey ? 'AI接続済' : '設定'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        {!speechSupported && (
          <div className="browser-warning">
            お使いのブラウザは音声認識（Web Speech API）に非対応のため、録音チェックが利用できません。Google Chrome または Microsoft Edge での利用をおすすめします。
          </div>
        )}

        {activeTab === 'shadowing' && (
          <ShadowingView
            settings={settings}
            progress={progress}
            initialSceneId={jumpTarget.sceneId}
            initialPhraseId={jumpTarget.phraseId}
            onUpdateSettings={handleUpdateSettings}
            onRecordPractice={handleRecordPractice}
            onToggleBookmark={handleToggleBookmark}
          />
        )}

        {activeTab === 'custom' && (
          <CustomTrainerView
            settings={settings}
            customPhrases={customPhrases}
            onAddPhrase={handleAddCustomPhrase}
            onUpdatePhrase={handleUpdateCustomPhrase}
            onDeletePhrase={handleDeleteCustomPhrase}
            onRecordCustomScore={handleRecordCustomScore}
            onUpdateSettings={handleUpdateSettings}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'conversation' && (
          <ConversationView
            settings={settings}
            onOpenSettings={() => setSettingsOpen(true)}
            onRecordTurn={handleRecordRoleplayTurn}
          />
        )}

        {activeTab === 'review' && (
          <ReviewView
            settings={settings}
            progress={progress}
            onJumpToPhrase={handleJumpToPhrase}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav" aria-label="モバイルナビゲーション">
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'shadowing' ? 'active' : ''}`}
          onClick={() => setActiveTab('shadowing')}
        >
          <AudioWaveform size={20} />
          <span>発音練習</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'custom' ? 'active' : ''}`}
          onClick={() => setActiveTab('custom')}
        >
          <Languages size={20} />
          <span>日→英</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'conversation' ? 'active' : ''}`}
          onClick={() => setActiveTab('conversation')}
        >
          <MessageSquareText size={20} />
          <span>英会話</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'review' ? 'active' : ''}`}
          onClick={() => setActiveTab('review')}
        >
          <BookMarked size={20} />
          <span>復習</span>
        </button>
      </nav>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onUpdate={handleUpdateSettings}
      />
    </div>
  );
};

export default App;
