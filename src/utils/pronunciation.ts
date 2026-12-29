import type { PronunciationResult, WordEvaluation } from '../types';

const CONTRACTIONS: Record<string, string[]> = {
  "i'm": ['i', 'am'],
  "i'll": ['i', 'will'],
  "i'd": ['i', 'would'],
  "i've": ['i', 'have'],
  "you're": ['you', 'are'],
  "you'll": ['you', 'will'],
  "we're": ['we', 'are'],
  "they're": ['they', 'are'],
  "that's": ['that', 'is'],
  "that'll": ['that', 'will'],
  "it's": ['it', 'is'],
  "what's": ['what', 'is'],
  "here's": ['here', 'is'],
  "don't": ['do', 'not'],
  "can't": ['can', 'not'],
  "won't": ['will', 'not'],
  "isn't": ['is', 'not'],
  "aren't": ['are', 'not'],
  "couldn't": ['could', 'not'],
  "wouldn't": ['would', 'not'],
  'wifi': ['wi', 'fi'],
  'wi-fi': ['wi', 'fi'],
  'check-in': ['check', 'in'],
  'check-out': ['check', 'out'],
  'tax-free': ['tax', 'free'],
};

const NUMBER_WORDS: Record<string, string> = {
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
  '11': 'eleven',
  '12': 'twelve',
};

function cleanToken(word: string): string {
  const lowered = word.toLowerCase().replace(/[^a-z0-9'-]/g, '');
  if (NUMBER_WORDS[lowered]) return NUMBER_WORDS[lowered];
  return lowered;
}

function expandTokens(text: string): string[] {
  const raw = text.trim().split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (const w of raw) {
    const c = cleanToken(w);
    if (!c) continue;
    if (CONTRACTIONS[c]) {
      out.push(...CONTRACTIONS[c]);
    } else if (c.includes('-')) {
      out.push(...c.split('-').filter(Boolean));
    } else {
      out.push(c.replace(/'/g, ''));
    }
  }
  return out;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function similarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const dist = levenshtein(a, b);
  return Math.max(0, 1 - dist / Math.max(a.length, b.length));
}

function generatePhoneticAdvice(missedWords: string[], score: number): string[] {
  const tips: string[] = [];

  if (score >= 92) {
    tips.push('素晴らしい発音です！ネイティブにもそのまま自然に伝わるクリアさです。');
  } else if (score >= 75) {
    tips.push('よく通じています！赤・黄色の単語だけ少し意識するとさらに滑らかになります。');
  } else if (score >= 50) {
    tips.push('基本のリズムは掴めています。まずは0.8倍速でお手本を聞き、音の繋がりを真似してみましょう。');
  } else {
    tips.push('マイクに少し近づき、単語をぶつ切りにせずリズムよく声に出してみましょう。');
  }

  const lowerMissed = missedWords.map((w) => w.toLowerCase());

  if (lowerMissed.some((w) => w.includes('th'))) {
    tips.push('「th」を含む単語が認識されにくいようです。舌先を軽く上の前歯に当てて息を出しましょう。');
  }
  if (lowerMissed.some((w) => /[rl]/.test(w) && w.length >= 3)) {
    tips.push('「R / L」の区別を意識しましょう。Lは舌先を歯茎にしっかり付け、Rは舌を奥に引いてどこにも付けません。');
  }
  if (lowerMissed.some((w) => /[vf]/.test(w))) {
    tips.push('「V / F」の音は、上の前歯で下唇を軽く押さえて息（または声）を出すと英語認識率がぐっと上がります。');
  }
  if (lowerMissed.some((w) => /(ed|s|t|d)$/.test(w) && w.length >= 4)) {
    tips.push('語尾の子音（-s / -ed / -t）が弱くなりがちです。小さく息を吐く意識で終わらせましょう。');
  }

  return tips.slice(0, 3);
}

export function evaluatePronunciation(
  expectedText: string,
  spokenText: string,
  audioUrl?: string
): PronunciationResult {
  const displayWords = expectedText.trim().split(/\s+/).filter(Boolean);
  const spokenExpanded = expandTokens(spokenText);

  if (spokenExpanded.length === 0) {
    return {
      score: 0,
      transcript: '',
      words: displayWords.map((w) => ({ expected: w, status: 'missed' })),
      feedback: ['音声が聞き取れませんでした。マイク許可を確認し、もう少しはっきり話してみてください。'],
      audioUrl,
      timestamp: Date.now(),
    };
  }

  // Match each display word against expanded spoken words using monotonic search window
  const evaluations: WordEvaluation[] = [];
  let spokenCursor = 0;
  let totalPoints = 0;

  for (const rawWord of displayWords) {
    const targetParts = expandTokens(rawWord);
    const targetJoined = targetParts.join('');
    let bestSim = 0;
    let bestAdvance = 0;
    let bestSpoken = '';

    // Search forward window up to 4 words
    const maxLookahead = Math.min(spokenExpanded.length, spokenCursor + 5);
    for (let idx = spokenCursor; idx < maxLookahead; idx++) {
      // Single token match
      const sim1 = similarity(targetJoined, spokenExpanded[idx]);
      if (sim1 > bestSim) {
        bestSim = sim1;
        bestAdvance = idx - spokenCursor + 1;
        bestSpoken = spokenExpanded[idx];
      }

      // Two-token combined match (handles contractions like "can't" vs "can not", "i'll" vs "i will")
      if (idx + 1 < spokenExpanded.length) {
        const joined2 = spokenExpanded[idx] + spokenExpanded[idx + 1];
        const sim2 = similarity(targetJoined, joined2);
        if (sim2 > bestSim) {
          bestSim = sim2;
          bestAdvance = idx - spokenCursor + 2;
          bestSpoken = `${spokenExpanded[idx]} ${spokenExpanded[idx + 1]}`;
        }
      }
    }

    // Fallback global check if missed in local window (user repeated or reordered slightly)
    if (bestSim < 0.65) {
      for (let idx = 0; idx < spokenExpanded.length; idx++) {
        const simGlobal = similarity(targetJoined, spokenExpanded[idx]);
        if (simGlobal > bestSim) {
          bestSim = simGlobal;
          bestSpoken = spokenExpanded[idx];
          bestAdvance = 0; // don't jump cursor backwards
        }
      }
    }

    if (bestSim >= 0.85) {
      evaluations.push({ expected: rawWord, spoken: bestSpoken, status: 'exact' });
      totalPoints += 1;
      spokenCursor = Math.min(spokenExpanded.length, spokenCursor + bestAdvance);
    } else if (bestSim >= 0.55) {
      evaluations.push({ expected: rawWord, spoken: bestSpoken, status: 'close' });
      totalPoints += 0.6;
      spokenCursor = Math.min(spokenExpanded.length, spokenCursor + bestAdvance);
    } else {
      evaluations.push({ expected: rawWord, status: 'missed' });
    }
  }

  const rawScore = Math.round((totalPoints / Math.max(1, displayWords.length)) * 100);
  // Slight penalty if spoken length is wildly too long compared to target
  const lengthRatio = spokenExpanded.length / Math.max(1, expandTokens(expectedText).length);
  const lengthPenalty = lengthRatio > 1.8 ? Math.min(15, Math.round((lengthRatio - 1.8) * 10)) : 0;
  const score = Math.max(0, Math.min(100, rawScore - lengthPenalty));

  const missedWords = evaluations
    .filter((e) => e.status !== 'exact')
    .map((e) => e.expected.replace(/[^a-zA-Z'-]/g, ''));

  return {
    score,
    transcript: spokenText.trim(),
    words: evaluations,
    feedback: generatePhoneticAdvice(missedWords, score),
    audioUrl,
    timestamp: Date.now(),
  };
}
