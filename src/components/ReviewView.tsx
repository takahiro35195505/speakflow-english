import React from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  Flame,
  MessageCircle,
  Play,
  Target,
  Trash2,
  Volume2,
} from 'lucide-react';
import { getPhraseById, getSceneById, PHRASES } from '../data/curriculum';
import { speakEnglish } from '../services/speech';
import { PhraseItem, ProgressState, UserSettings } from '../types';

interface ReviewViewProps {
  settings: UserSettings;
  progress: ProgressState;
  onJumpToPhrase: (sceneId: string, phraseId: string) => void;
  onToggleBookmark: (phraseId: string) => void;
}

export const ReviewView: React.FC<ReviewViewProps> = ({
  settings,
  progress,
  onJumpToPhrase,
  onToggleBookmark,
}) => {
  const bestScoreEntries = Object.entries(progress.bestScores);
  const masteredCount = bestScoreEntries.filter(([, s]) => s >= 80).length;
  const averageScore =
    progress.logs.length > 0
      ? Math.round(
          progress.logs.reduce((acc, item) => acc + item.score, 0) / progress.logs.length
        )
      : 0;

  const bookmarkedPhrases: PhraseItem[] = progress.bookmarks
    .map((id) => getPhraseById(id))
    .filter((p): p is PhraseItem => Boolean(p));

  const weakPhrases: PhraseItem[] = bestScoreEntries
    .filter(([id, score]) => score < 80 && !progress.bookmarks.includes(id))
    .sort((a, b) => a[1] - b[1])
    .map(([id]) => getPhraseById(id))
    .filter((p): p is PhraseItem => Boolean(p))
    .slice(0, 6);

  const playSample = (text: string) => {
    speakEnglish(text, {
      rate: settings.speechRate,
      accent: settings.accent,
      voiceName: settings.voiceName,
    });
  };

  return (
    <div className="view-stack">
      {/* Stats Summary */}
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon flame">
            <Flame size={20} />
          </div>
          <div>
            <span className="stat-label">連続学習</span>
            <strong className="stat-num">{progress.streakDays}日</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon award">
            <Award size={20} />
          </div>
          <div>
            <span className="stat-label">習得フレーズ (80点+)</span>
            <strong className="stat-num">
              {masteredCount} / {PHRASES.length}
            </strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon target">
            <Target size={20} />
          </div>
          <div>
            <span className="stat-label">平均発音スコア</span>
            <strong className="stat-num">
              {progress.logs.length > 0 ? `${averageScore}点` : '—'}
            </strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon chat">
            <MessageCircle size={20} />
          </div>
          <div>
            <span className="stat-label">英会話ターン数</span>
            <strong className="stat-num">{progress.completedRoleplays}回</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon target">
            <BookOpen size={20} />
          </div>
          <div>
            <span className="stat-label">読了した読み物</span>
            <strong className="stat-num">{progress.completedReadings.length}本</strong>
          </div>
        </div>
      </section>

      {/* Bookmarked Phrases */}
      <section className="card review-section">
        <div className="review-head">
          <h3>
            <Bookmark size={18} />
            復習ブックマーク（{bookmarkedPhrases.length}）
          </h3>
          <p>保存したフレーズを聞き直して、すぐシャドーイング練習に戻れます。</p>
        </div>

        {bookmarkedPhrases.length === 0 ? (
          <div className="empty-box">
            まだブックマークはありません。シャドーイング画面の「復習に追加」から苦手なフレーズを保存しましょう。
          </div>
        ) : (
          <div className="phrase-review-list">
            {bookmarkedPhrases.map((phrase) => {
              const scene = getSceneById(phrase.sceneId);
              const best = progress.bestScores[phrase.id];
              return (
                <div key={phrase.id} className="review-item">
                  <div className="review-item-body">
                    <div className="review-meta">
                      <span className="cat-badge">
                        {scene.emoji} {scene.titleJa}
                      </span>
                      {best !== undefined && (
                        <span className="best-badge">最高 {best}点</span>
                      )}
                    </div>
                    <p className="review-en">{phrase.en}</p>
                    <p className="review-linking">{phrase.linkingGuide}</p>
                    <p className="review-ja">{phrase.ja}</p>
                  </div>
                  <div className="review-item-actions">
                    <button
                      type="button"
                      className="icon-circle"
                      onClick={() => playSample(phrase.en)}
                      title="お手本を再生"
                    >
                      <Volume2 size={16} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => onJumpToPhrase(phrase.sceneId, phrase.id)}
                    >
                      <Play size={14} />
                      <span>練習する</span>
                    </button>
                    <button
                      type="button"
                      className="icon-circle danger"
                      onClick={() => onToggleBookmark(phrase.id)}
                      title="ブックマークを外す"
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

      {/* Weak Phrases Auto Pickup */}
      {weakPhrases.length > 0 && (
        <section className="card review-section">
          <div className="review-head">
            <h3>のびしろフレーズ（80点未満）</h3>
            <p>あと少しでクリアできるフレーズを優先的にピックアップしています。</p>
          </div>
          <div className="phrase-review-list">
            {weakPhrases.map((phrase) => {
              const scene = getSceneById(phrase.sceneId);
              const best = progress.bestScores[phrase.id] ?? 0;
              return (
                <div key={phrase.id} className="review-item">
                  <div className="review-item-body">
                    <div className="review-meta">
                      <span className="cat-badge">
                        {scene.emoji} {scene.titleJa}
                      </span>
                      <span className="score-pill warn">最高 {best}点</span>
                    </div>
                    <p className="review-en">{phrase.en}</p>
                    <p className="review-ja">{phrase.ja}</p>
                  </div>
                  <div className="review-item-actions">
                    <button
                      type="button"
                      className="icon-circle"
                      onClick={() => playSample(phrase.en)}
                      title="お手本を再生"
                    >
                      <Volume2 size={16} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => onJumpToPhrase(phrase.sceneId, phrase.id)}
                    >
                      リベンジ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recent Logs */}
      <section className="card review-section">
        <div className="review-head">
          <h3>最近の練習履歴</h3>
        </div>
        {progress.logs.length === 0 ? (
          <div className="empty-box">
            まだ発音練習の記録がありません。最初の1フレーズを声に出してみましょう！
          </div>
        ) : (
          <div className="log-list">
            {progress.logs.slice(0, 12).map((log) => {
              const emoji = log.sceneId === 'custom' ? '✨' : getSceneById(log.sceneId).emoji;
              const dt = new Date(log.timestamp);
              const timeStr = `${dt.getMonth() + 1}/${dt.getDate()} ${String(
                dt.getHours()
              ).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
              return (
                <button
                  key={log.id}
                  type="button"
                  className="log-row"
                  onClick={() => onJumpToPhrase(log.sceneId, log.phraseId)}
                >
                  <span className="log-scene">{emoji}</span>
                  <div className="log-text">
                    <span className="log-en">{log.phraseEn}</span>
                    <small>{timeStr}</small>
                  </div>
                  <span
                    className={`score-pill ${
                      log.score >= 85 ? 'great' : log.score >= 65 ? 'good' : 'warn'
                    }`}
                  >
                    {log.score}点
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
