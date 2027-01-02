import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Sparkles, Turtle, Volume2 } from 'lucide-react';
import { getDetailedWordPronunciationGuides } from '../services/aiTutor';
import { speakEnglish } from '../services/speech';
import {
  PronunciationResult,
  UserSettings,
  WordEvaluation,
  WordPronunciationGuide,
} from '../types';
import { analyzeWordPronunciation } from '../utils/wordPhonetics';

interface WordPronunciationCoachProps {
  targetPhrase: string;
  result: PronunciationResult;
  settings: UserSettings;
  focusedWordIndex?: number | null;
}

interface TroubleWordEntry {
  wordIdx: number;
  evalItem: WordEvaluation;
  prevWord?: string;
  nextWord?: string;
  contextChunk: string;
}

function cleanKey(word: string): string {
  return word.toLowerCase().replace(/[^a-z']/g, '');
}

export const WordPronunciationCoach: React.FC<WordPronunciationCoachProps> = ({
  targetPhrase,
  result,
  settings,
  focusedWordIndex,
}) => {
  const [aiGuidesMap, setAiGuidesMap] = useState<Record<string, WordPronunciationGuide>>({});
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  const cardRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const hasApiKey = Boolean(settings.geminiApiKey.trim());

  const troubleEntries = useMemo<TroubleWordEntry[]>(() => {
    const entries: TroubleWordEntry[] = [];
    const all = result.words;
    for (let i = 0; i < all.length; i++) {
      const item = all[i];
      if (item.status === 'exact') continue;
      const prevWord = i > 0 ? all[i - 1].expected : undefined;
      const nextWord = i < all.length - 1 ? all[i + 1].expected : undefined;
      const chunkStart = Math.max(0, i - 1);
      const chunkEnd = Math.min(all.length, i + 2);
      const contextChunk = all
        .slice(chunkStart, chunkEnd)
        .map((w) => w.expected)
        .join(' ');
      entries.push({
        wordIdx: i,
        evalItem: item,
        prevWord,
        nextWord,
        contextChunk,
      });
    }
    return entries;
  }, [result.words]);

  // Prioritize missed (red) words first when selecting up to 6 words for AI deep-dive
  const priorityWordsForAi = useMemo(() => {
    const missed = troubleEntries
      .filter((e) => e.evalItem.status === 'missed')
      .map((e) => e.evalItem);
    const close = troubleEntries
      .filter((e) => e.evalItem.status === 'close')
      .map((e) => e.evalItem);
    const dedup = new Map<string, WordEvaluation>();
    for (const w of [...missed, ...close]) {
      const k = cleanKey(w.expected);
      if (k && !dedup.has(k)) {
        dedup.set(k, w);
      }
    }
    return Array.from(dedup.values()).slice(0, 6);
  }, [troubleEntries]);

  const offlineGuidesMap = useMemo<Record<number, WordPronunciationGuide>>(() => {
    const map: Record<number, WordPronunciationGuide> = {};
    for (const entry of troubleEntries) {
      map[entry.wordIdx] = analyzeWordPronunciation({
        word: entry.evalItem.expected,
        spoken: entry.evalItem.spoken,
        prevWord: entry.prevWord,
        nextWord: entry.nextWord,
      });
    }
    return map;
  }, [troubleEntries]);

  const fetchAiGuides = async (signal: { cancelled: boolean }) => {
    if (!hasApiKey || priorityWordsForAi.length === 0 || !result.transcript.trim()) {
      return;
    }
    setLoadingAi(true);
    setAiError(null);
    try {
      const guides = await getDetailedWordPronunciationGuides({
        targetPhrase,
        spokenText: result.transcript,
        targetWords: priorityWordsForAi,
        accent: settings.accent,
        apiKey: settings.geminiApiKey,
      });
      if (signal.cancelled) return;
      const nextMap: Record<string, WordPronunciationGuide> = {};
      for (const g of guides) {
        const k = cleanKey(g.word);
        if (k) nextMap[k] = g;
      }
      setAiGuidesMap(nextMap);
    } catch {
      if (!signal.cancelled) {
        setAiError('AI詳細解説の取得に失敗したため、内蔵の発音ガイドを表示しています。');
      }
    } finally {
      if (!signal.cancelled) {
        setLoadingAi(false);
      }
    }
  };

  // Automatically fetch Gemini detailed guides for red/yellow words whenever a new scoring result arrives
  useEffect(() => {
    setAiGuidesMap({});
    setAiError(null);
    const signal = { cancelled: false };
    fetchAiGuides(signal);
    return () => {
      signal.cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.timestamp, targetPhrase, settings.accent, settings.geminiApiKey]);

  // Scroll the focused word card gently into view when the user taps a red/yellow word chip
  useEffect(() => {
    if (focusedWordIndex === null || focusedWordIndex === undefined) return;
    const node = cardRefs.current[focusedWordIndex];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [focusedWordIndex]);

  if (troubleEntries.length === 0) {
    return null;
  }

  const missedCount = troubleEntries.filter((e) => e.evalItem.status === 'missed').length;
  const closeCount = troubleEntries.filter((e) => e.evalItem.status === 'close').length;

  const handlePlay = (text: string, rate: number, key: string) => {
    setSpeakingKey(key);
    speakEnglish(text, {
      rate,
      accent: settings.accent,
      voiceName: settings.voiceName,
      onEnd: () => setSpeakingKey(null),
      onError: () => setSpeakingKey(null),
    });
  };

  return (
    <div className="word-guide-section">
      <div className="word-guide-header">
        <div className="word-guide-title-wrap">
          <h4>うまく発音できなかった単語の詳しいガイド</h4>
          <div className="word-guide-counts">
            {missedCount > 0 && (
              <span className="guide-count-pill missed">赤・要練習 {missedCount}語</span>
            )}
            {closeCount > 0 && (
              <span className="guide-count-pill close">黄・惜しい {closeCount}語</span>
            )}
          </div>
        </div>

        {loadingAi && (
          <span className="ai-analyzing-pill">
            <Loader2 size={13} className="spin-icon" />
            <span>AIが口・舌の動かし方を詳しく分析中...</span>
          </span>
        )}
      </div>

      <p className="word-guide-sub">
        上の色付き単語や下のボタンをタップすると、その単語をゆっくり聞き直せます。
      </p>

      {aiError && <p className="word-guide-notice">{aiError}</p>}

      <div className="word-guide-list">
        {troubleEntries.map((entry) => {
          const offline = offlineGuidesMap[entry.wordIdx];
          const aiGuide = aiGuidesMap[cleanKey(entry.evalItem.expected)];
          const guide = aiGuide ?? offline;
          const isFocused = focusedWordIndex === entry.wordIdx;
          const isMissed = entry.evalItem.status === 'missed';
          const wordPlayKey = `w-${entry.wordIdx}`;
          const chunkPlayKey = `c-${entry.wordIdx}`;

          return (
            <div
              key={`${entry.evalItem.expected}-${entry.wordIdx}`}
              ref={(el) => {
                cardRefs.current[entry.wordIdx] = el;
              }}
              className={`word-guide-card ${entry.evalItem.status} ${isFocused ? 'focused' : ''}`}
            >
              <div className="word-guide-card-top">
                <div className="word-guide-word-meta">
                  <span className={`word-guide-badge ${entry.evalItem.status}`}>
                    {isMissed ? '要練習' : '惜しい'}
                  </span>
                  <strong className="word-guide-word">{entry.evalItem.expected}</strong>
                  {guide.katakana && (
                    <span className="word-guide-katakana">{guide.katakana}</span>
                  )}
                  {guide.ipa && <span className="word-guide-ipa">{guide.ipa}</span>}
                  {guide.usedAi && (
                    <span className="ai-origin-badge">
                      <Sparkles size={11} />
                      AI詳解
                    </span>
                  )}
                </div>

                <div className="word-guide-play-btns">
                  <button
                    type="button"
                    className={`mini-action ${speakingKey === wordPlayKey ? 'active-speaking' : ''}`}
                    onClick={() => handlePlay(entry.evalItem.expected, 0.72, wordPlayKey)}
                    title="この単語だけを0.72倍速で聞く"
                  >
                    <Turtle size={13} />
                    <span>ゆっくり聞く</span>
                  </button>
                  {result.words.length > 2 && (
                    <button
                      type="button"
                      className={`mini-action ${speakingKey === chunkPlayKey ? 'active-speaking' : ''}`}
                      onClick={() => handlePlay(entry.contextChunk, 0.82, chunkPlayKey)}
                      title={`「${entry.contextChunk}」を繋げて聞く`}
                    >
                      <Volume2 size={13} />
                      <span>前後と繋げて聞く</span>
                    </button>
                  )}
                </div>
              </div>

              {entry.evalItem.spoken && (
                <p className="word-guide-heard">
                  認識された音：<span>“{entry.evalItem.spoken}”</span> → お手本：
                  <strong>“{entry.evalItem.expected}”</strong>
                </p>
              )}

              <div className="word-guide-rows">
                {guide.howToPronounceJa && (
                  <div className="word-guide-row">
                    <span className="guide-row-tag how">発音の仕方</span>
                    <p>{guide.howToPronounceJa}</p>
                  </div>
                )}
                {guide.mouthTipJa && (
                  <div className="word-guide-row">
                    <span className="guide-row-tag mouth">口・舌・息</span>
                    <p>{guide.mouthTipJa}</p>
                  </div>
                )}
                {guide.linkingHintJa && (
                  <div className="word-guide-row">
                    <span className="guide-row-tag link">前後との繋がり</span>
                    <p>{guide.linkingHintJa}</p>
                  </div>
                )}
                {guide.commonMistakeJa && (
                  <div className="word-guide-row">
                    <span className="guide-row-tag pitfall">赤くなる原因</span>
                    <p>{guide.commonMistakeJa}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
