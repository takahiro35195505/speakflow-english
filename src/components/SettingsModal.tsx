import React, { useEffect, useState } from 'react';
import { KeyRound, Volume2, X } from 'lucide-react';
import { getEnglishVoices, speakEnglish } from '../services/speech';
import { AccentCode, UserSettings } from '../types';

interface SettingsModalProps {
  open: boolean;
  settings: UserSettings;
  onClose: () => void;
  onUpdate: (patch: Partial<UserSettings>) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onClose,
  onUpdate,
}) => {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [apiKeyDraft, setApiKeyDraft] = useState(settings.geminiApiKey);

  useEffect(() => {
    setApiKeyDraft(settings.geminiApiKey);
  }, [settings.geminiApiKey, open]);

  useEffect(() => {
    if (!open) return;
    const load = () => setVoices(getEnglishVoices());
    load();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, [open]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate({ geminiApiKey: apiKeyDraft.trim() });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="設定">
      <div className="modal-card">
        <div className="modal-header">
          <h2>アプリ設定</h2>
          <button type="button" className="icon-circle" onClick={onClose} aria-label="閉じる">
            <X size={18} />
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSave}>
          <div className="form-group">
            <label htmlFor="gemini-key">
              <KeyRound size={15} /> Gemini API キー（任意）
            </label>
            <input
              id="gemini-key"
              type="password"
              placeholder="AIzaSy...（未入力でも内蔵シナリオで動作します）"
              value={apiKeyDraft}
              onChange={(e) => setApiKeyDraft(e.target.value)}
              autoComplete="off"
            />
            <small className="help-text">
              キーを設定すると、ロールプレイが自由なAI英会話（高速モデル: gemini-3.5-flash-lite）になり、日本語→英語の自由翻訳・AI発音コーチ・自分専用の約400文字英語読み物生成＆画面オフ対応AI音声再生（gemini-3.8-flash-lite-tts）も利用できます。キーはこのブラウザの localStorage のみに保存されます。
            </small>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="accent-select">英語アクセント</label>
              <select
                id="accent-select"
                value={settings.accent}
                onChange={(e) =>
                  onUpdate({ accent: e.target.value as AccentCode, voiceName: '' })
                }
              >
                <option value="en-US">アメリカ英語 (en-US)</option>
                <option value="en-GB">イギリス英語 (en-GB)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="rate-range">
                読み上げ速度: {settings.speechRate.toFixed(2)}x
              </label>
              <input
                id="rate-range"
                type="range"
                min={0.7}
                max={1.2}
                step={0.05}
                value={settings.speechRate}
                onChange={(e) => onUpdate({ speechRate: parseFloat(e.target.value) })}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="voice-select">読み上げ音声</label>
            <div className="voice-select-row">
              <select
                id="voice-select"
                value={settings.voiceName}
                onChange={(e) => onUpdate({ voiceName: e.target.value })}
              >
                <option value="">自動（おすすめ英語音声）</option>
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() =>
                  speakEnglish("Hi! Let's practice natural English together.", {
                    rate: settings.speechRate,
                    accent: settings.accent,
                    voiceName: settings.voiceName,
                  })
                }
              >
                <Volume2 size={14} />
                テスト
              </button>
            </div>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={settings.autoPlayAi}
              onChange={(e) => onUpdate({ autoPlayAi: e.target.checked })}
            />
            <span>ロールプレイでAIの返答を自動で読み上げる</span>
          </label>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              キャンセル
            </button>
            <button type="submit" className="btn btn-primary">
              保存する
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
