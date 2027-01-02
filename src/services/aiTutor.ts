import {
  AccentCode,
  ChatFeedback,
  CompositionEvalResult,
  CustomPhraseItem,
  Difficulty,
  ReadingPassage,
  ReadingPreferences,
  ReadingTopicId,
  SceneInfo,
  SuggestedReply,
  ToneStyle,
  WordEvaluation,
  WordPronunciationGuide,
} from '../types';
import {
  BUILTIN_READINGS,
  getStyleMeta,
  getTopicMeta,
  READING_DIFFICULTY_LABEL,
} from '../data/readings';
import { evaluatePronunciation } from '../utils/pronunciation';

const FAST_MODEL = 'gemini-3.5-flash-lite';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const FAST_CONFIG = { thinking_level: 'minimal' as const };

export interface FastReplyResponse {
  replyEn: string;
  replyJa: string;
  interactionId?: string;
  usedAi: boolean;
  isScenarioComplete?: boolean;
  // Populated immediately in offline mode
  offlineFeedback?: ChatFeedback;
  offlineSuggestions?: SuggestedReply[];
}

export interface RoleplayCoachingResponse {
  feedback: ChatFeedback;
  suggestedReplies: SuggestedReply[];
}

const FAST_REPLY_SCHEMA = {
  type: 'object',
  properties: {
    replyEn: {
      type: 'string',
      description:
        'Short, natural spoken English reply in character (1-2 brief sentences for beginner-to-intermediate learners).',
    },
    replyJa: {
      type: 'string',
      description: 'Brief natural Japanese translation of replyEn.',
    },
  },
  required: ['replyEn', 'replyJa'],
};

const COACHING_SCHEMA = {
  type: 'object',
  properties: {
    naturalAlternative: {
      type: 'string',
      description:
        'A natural, idiomatic English phrasing for what the learner just said.',
    },
    feedbackJa: {
      type: 'string',
      description:
        'One short, encouraging Japanese sentence about phrasing or nuance.',
    },
    pronunciationFocus: {
      type: 'string',
      description:
        'One short actionable Japanese pronunciation tip (linking, flap T, weak forms, TH, or R/L).',
    },
    suggestedReplies: {
      type: 'array',
      description: '2 practical next reply options for the learner.',
      items: {
        type: 'object',
        properties: {
          en: { type: 'string' },
          ja: { type: 'string' },
          linking: {
            type: 'string',
            description: 'Short katakana linking pronunciation guide.',
          },
        },
        required: ['en', 'ja', 'linking'],
      },
    },
  },
  required: [
    'naturalAlternative',
    'feedbackJa',
    'pronunciationFocus',
    'suggestedReplies',
  ],
};

const TRANSLATION_SCHEMA = {
  type: 'object',
  properties: {
    en: {
      type: 'string',
      description:
        'Natural spoken English translation that a native speaker would actually say in conversation.',
    },
    alternativeEn: {
      type: 'string',
      description: 'A second natural variation or slightly different phrasing.',
    },
    ipa: {
      type: 'string',
      description: 'IPA pronunciation transcription for the primary English sentence.',
    },
    linkingGuide: {
      type: 'string',
      description:
        'Katakana pronunciation guide showing English linking, weak forms, and flap T so Japanese learners can shadow naturally.',
    },
    pronunciationTip: {
      type: 'string',
      description:
        'Actionable Japanese pronunciation advice (1-2 sentences) focusing on linking, stress, or difficult sounds in this sentence.',
    },
    grammarPoint: {
      type: 'string',
      description:
        'Concise Japanese explanation (1-2 sentences) of why this phrasing works well in conversation.',
    },
    chunks: {
      type: 'array',
      description: '3 to 5 meaningful English word chunks in order for composition hints.',
      items: { type: 'string' },
    },
  },
  required: [
    'en',
    'alternativeEn',
    'ipa',
    'linkingGuide',
    'pronunciationTip',
    'grammarPoint',
    'chunks',
  ],
};

const COMPOSITION_EVAL_SCHEMA = {
  type: 'object',
  properties: {
    score: {
      type: 'number',
      description: 'Score from 0 to 100 based on meaning accuracy, naturalness, and grammar.',
    },
    verdictJa: {
      type: 'string',
      description: 'Encouraging Japanese evaluation (1-2 sentences) noting what worked well.',
    },
    betterExpression: {
      type: 'string',
      description: 'Natural native-like English phrasing for the intended Japanese meaning.',
    },
    tipJa: {
      type: 'string',
      description:
        'One concise Japanese tip for improving phrasing, grammar, or spoken rhythm next time.',
    },
  },
  required: ['score', 'verdictJa', 'betterExpression', 'tipJa'],
};

interface OfflineTemplate {
  keywords: string[];
  ja: string;
  casual: Omit<CustomPhraseItem, 'id' | 'ja' | 'tone' | 'createdAt' | 'usedAi'>;
  polite: Omit<CustomPhraseItem, 'id' | 'ja' | 'tone' | 'createdAt' | 'usedAi'>;
}

export const QUICK_JAPANESE_PROMPTS: string[] = [
  '昨日の夜、友達と美味しいラーメンを食べに行った',
  '週末は家でゆっくり映画を見る予定だよ',
  'この近くにおすすめのカフェはありますか？',
  'もう一度ゆっくり言ってもらえますか？',
  'すみません、少し遅れそうです',
  '英語の勉強を毎日少しずつ頑張っています',
  '来週のミーティングの時間を少し変更できますか？',
  '写真を撮ってもらってもいいですか？',
];

const OFFLINE_TEMPLATES: OfflineTemplate[] = [
  {
    keywords: ['ラーメン', '食べ', '友達'],
    ja: '昨日の夜、友達と美味しいラーメンを食べに行った',
    casual: {
      en: 'I went out for some really good ramen with my friend last night.',
      alternativeEn: 'Last night, I grabbed amazing ramen with a friend.',
      ipa: '/aɪ wɛnt aʊt fər sʌm ˈrɪəli ɡʊd ˈrɑːmən wɪð maɪ frɛnd læst naɪt/',
      linkingGuide:
        'アイ ウェンタウ(ト) ファ サム リアリー グッ ラーメン ウィズ マイ フレン(ド) ラス ナイ(ト)',
      pronunciationTip:
        'went out は「ウェンタウト」、for は弱く「ファ」にします。last night の t はどちらも息を止めるだけでOK。',
      grammarPoint:
        'go out for 〜 を使うと「〜を食べに（飲みに）出かける」という自然な会話表現になります。',
      chunks: ['I went out', 'for some really good ramen', 'with my friend', 'last night.'],
    },
    polite: {
      en: 'Yesterday evening, I went to a great ramen restaurant with my friend.',
      alternativeEn: 'I had delicious ramen with a friend last night.',
      ipa: '/ˈjɛstərdeɪ ˈiːvnɪŋ aɪ wɛnt tu ə ɡreɪt ˈrɑːmən ˈrɛstərɑːnt wɪð maɪ frɛnd/',
      linkingGuide:
        'イエスタデイ イーヴニング、アイ ウェン トゥ ア グレイ(ト) ラーメン レストラン ウィズ マイ フレン(ド)',
      pronunciationTip:
        'restaurant は「レストラーント」ではなく2〜3音節で「レストラン(ト)」と軽く言うと通じます。',
      grammarPoint: 'Yesterday evening を使うと少し丁寧で落ち着いた語り出しになります。',
      chunks: ['Yesterday evening,', 'I went to a great ramen restaurant', 'with my friend.'],
    },
  },
  {
    keywords: ['週末', '映画', 'ゆっくり', '家'],
    ja: '週末は家でゆっくり映画を見る予定だよ',
    casual: {
      en: "I'm planning to just chill at home and watch movies this weekend.",
      alternativeEn: "I'm going to relax at home and watch a movie this weekend.",
      ipa: '/aɪm ˈplænɪŋ tə dʒʌst tʃɪl æt hoʊm ænd wɑːtʃ ˈmuːviz ðɪs ˈwiːkɛnd/',
      linkingGuide:
        'アイム プラニング トゥ ジャス チロゥ アッ ホウム アン ウォッチ ムーヴィーズ ズィス ウィークエンド',
      pronunciationTip:
        'just chill の t は脱落して「ジャス チル」、at home は「アッ ホウム」とリズムよく繋ぎます。',
      grammarPoint:
        'chill at home は「家でまったりする」を表すネイティブ定番のカジュアル表現です。',
      chunks: ["I'm planning to", 'just chill at home', 'and watch movies', 'this weekend.'],
    },
    polite: {
      en: "I'm planning to relax at home and watch some movies this weekend.",
      alternativeEn: "I'll probably spend the weekend relaxing at home with a movie.",
      ipa: '/aɪm ˈplænɪŋ tə rɪˈlæks æt hoʊm ænd wɑːtʃ sʌm ˈmuːviz ðɪs ˈwiːkɛnd/',
      linkingGuide:
        'アイム プラニング トゥ リラックス アッ ホウム アン ウォッチ サム ムーヴィーズ ズィス ウィークエンド',
      pronunciationTip:
        'relax の r は舌を奥に引き、l は歯茎に当てて「リ・ラックス」とはっきり区別しましょう。',
      grammarPoint: "I'm planning to 〜 で「〜する予定です」と自然に伝えられます。",
      chunks: ["I'm planning to", 'relax at home', 'and watch some movies', 'this weekend.'],
    },
  },
  {
    keywords: ['近く', 'おすすめ', 'カフェ'],
    ja: 'この近くにおすすめのカフェはありますか？',
    casual: {
      en: 'Do you know any good cafes around here?',
      alternativeEn: 'Any good coffee spots nearby?',
      ipa: '/duː juː noʊ ˈɛni ɡʊd kæˈfeɪz əˈraʊnd hɪr/',
      linkingGuide: 'ドゥ ユ ノウ エニー グッ カフェイズ アラウン(ド) ヒア？',
      pronunciationTip:
        'around here は「アラウン ヒア」と d を軽く落として繋げると滑らかになります。',
      grammarPoint:
        'recommend を使わなくても Do you know any good 〜? でとても自然におすすめを聞けます。',
      chunks: ['Do you know', 'any good cafes', 'around here?'],
    },
    polite: {
      en: 'Could you recommend a nice cafe near here?',
      alternativeEn: 'Would you happen to know a good cafe nearby?',
      ipa: '/kʊd juː ˌrɛkəˈmɛnd ə naɪs kæˈfeɪ nɪr hɪr/',
      linkingGuide: 'クッジュ レコメンダ ナイス カフェイ ニア ヒア？',
      pronunciationTip:
        'Could you は「クッジュ」、recommend a は「レコメンダ」と繋げて発音します。',
      grammarPoint:
        'Could you recommend 〜? は旅行先で店員さんやホテルスタッフに聞くのにぴったりの丁寧表現です。',
      chunks: ['Could you recommend', 'a nice cafe', 'near here?'],
    },
  },
  {
    keywords: ['もう一度', 'ゆっくり', '言って'],
    ja: 'もう一度ゆっくり言ってもらえますか？',
    casual: {
      en: 'Sorry, can you say that again a bit slower?',
      alternativeEn: 'Could you repeat that a little slower?',
      ipa: '/ˈsɑːri kæn juː seɪ ðæt əˈɡɛn ə bɪt ˈsloʊər/',
      linkingGuide: 'ソーリー、キャン ユ セイ ザラゲン ア ビッ スロウアー？',
      pronunciationTip:
        'that again はフラップTで「ザラゲン」と繋がります。slower の l を丁寧に。',
      grammarPoint:
        'say that again は「もう一度言う」の定番。a bit slower を足すと柔らかいお願いになります。',
      chunks: ['Sorry,', 'can you say that again', 'a bit slower?'],
    },
    polite: {
      en: 'Excuse me, could you say that again a little more slowly, please?',
      alternativeEn: 'Would you mind saying that again a bit more slowly?',
      ipa: '/ɪkˈskjuːz mi kʊd juː seɪ ðæt əˈɡɛn ə ˈlɪtəl mɔːr ˈsloʊli pliːz/',
      linkingGuide:
        'イクスキューズ ミ、クッジュ セイ ザラゲン ア リロゥ モア スロウリー プリーズ？',
      pronunciationTip:
        'Could you →「クッジュ」、little →「リロゥ」。最後を少し上げ調子にすると丁寧な印象に。',
      grammarPoint:
        'Excuse me と please を添えるだけで、初対面の相手にも好印象な聞き返しになります。',
      chunks: ['Excuse me,', 'could you say that again', 'a little more slowly,', 'please?'],
    },
  },
  {
    keywords: ['遅れ', 'すみません', '遅刻'],
    ja: 'すみません、少し遅れそうです',
    casual: {
      en: "Sorry, I'm running a little late!",
      alternativeEn: "I'm going to be a few minutes late, sorry!",
      ipa: '/ˈsɑːri aɪm ˈrʌnɪŋ ə ˈlɪtəl leɪt/',
      linkingGuide: 'ソーリー、アイム ラニング ア リロゥ レイ(ト)！',
      pronunciationTip:
        'running a は「ラニンガ」、little は「リロゥ」、late の t は息を止める感じで軽く。',
      grammarPoint:
        'be running late は「予定より遅れている・遅れそうだ」を表す超頻出フレーズです！',
      chunks: ['Sorry,', "I'm running", 'a little late!'],
    },
    polite: {
      en: "I'm so sorry, it looks like I'll be a few minutes late.",
      alternativeEn: "Apologies, I'm running slightly behind schedule.",
      ipa: '/aɪm soʊ ˈsɑːri ɪt lʊks laɪk aɪl bi ə fjuː ˈmɪnɪts leɪt/',
      linkingGuide:
        'アイム ソウ ソーリー、イッ ルックス ライク アゥ ビ ア フュー ミニッツ レイ(ト)',
      pronunciationTip:
        'looks like は「ルックス ライク」。I’ll be は短く「アゥビ」とリズムを取りましょう。',
      grammarPoint:
        'it looks like 〜 を使うと「〜になりそうです」と柔らかいクッション言葉になります。',
      chunks: ["I'm so sorry,", 'it looks like', "I'll be", 'a few minutes late.'],
    },
  },
  {
    keywords: ['英語', '勉強', '毎日'],
    ja: '英語の勉強を毎日少しずつ頑張っています',
    casual: {
      en: "I'm trying to practice English a little bit every day.",
      alternativeEn: "I've been working on my English little by little every day.",
      ipa: '/aɪm ˈtraɪɪŋ tə ˈpræktɪs ˈɪŋɡlɪʃ ə ˈlɪtəl bɪt ˈɛvri deɪ/',
      linkingGuide:
        'アイム トライング トゥ プラクティス イングリッシュ ア リロゥ ビッ エヴリデイ',
      pronunciationTip:
        'little bit は「リロゥ ビッ」、every は3音節ではなく2音節「エヴリ」で発音するのがコツ。',
      grammarPoint:
        '会話では study よりも practice English や work on my English の方が「話せるように練習している」ニュアンスが出ます。',
      chunks: ["I'm trying to", 'practice English', 'a little bit', 'every day.'],
    },
    polite: {
      en: "I've been studying English a little bit every day to improve my speaking.",
      alternativeEn: "I'm making an effort to practice English every day.",
      ipa: '/aɪv bɪn ˈstʌdiɪŋ ˈɪŋɡlɪʃ ə ˈlɪtəl bɪt ˈɛvri deɪ tu ɪmˈpruːv maɪ ˈspiːkɪŋ/',
      linkingGuide:
        'アイヴ ビン スタディング イングリッシュ ア リロゥ ビッ エヴリデイ トゥ インプルーヴ マイ スピーキング',
      pronunciationTip:
        "I've been は「アイヴ ビン」と軽く、improve の v をしっかり振動させましょう。",
      grammarPoint:
        '現在完了進行形 I’ve been 〜ing を使うと「最近ずっと継続して頑張っている」ことが伝わります。',
      chunks: [
        "I've been studying English",
        'a little bit every day',
        'to improve my speaking.',
      ],
    },
  },
  {
    keywords: ['ミーティング', '会議', '変更', '時間'],
    ja: '来週のミーティングの時間を少し変更できますか？',
    casual: {
      en: 'Can we move our meeting next week to a slightly different time?',
      alternativeEn: 'Could we reschedule next week’s meeting?',
      ipa: '/kæn wi muːv ˈaʊər ˈmiːtɪŋ nɛkst wiːk tu ə ˈslaɪtli ˈdɪfrənt taɪm/',
      linkingGuide:
        'キャン ウィ ムーヴ アワー ミーリング ネクス ウィーク トゥ ア スライトリー ディフレン(ト) タイム？',
      pronunciationTip:
        'meeting の t はアメリカ英語でフラップT「ミーリング」に。different は2音節「ディフレン(ト)」。',
      grammarPoint:
        '予定をずらす時は change より move や reschedule が英語では自然です。',
      chunks: ['Can we move', 'our meeting next week', 'to a slightly different time?'],
    },
    polite: {
      en: 'Would it be possible to reschedule our meeting next week?',
      alternativeEn: 'Could we possibly adjust the time for next week’s meeting?',
      ipa: '/wʊd ɪt bi ˈpɑːsəbəl tə ˌriːˈskɛdʒuːl ˈaʊər ˈmiːtɪŋ nɛkst wiːk/',
      linkingGuide:
        'ウディッ ビ ポシボゥ トゥ リスケジュール アワー ミーリング ネクス ウィーク？',
      pronunciationTip:
        'Would it は「ウディッ」と繋げ、reschedule の r は舌を丸めて発音します。',
      grammarPoint:
        'Would it be possible to 〜? はビジネスでも旅行でも使える丁寧な相談フレーズです。',
      chunks: ['Would it be possible', 'to reschedule', 'our meeting next week?'],
    },
  },
  {
    keywords: ['写真', '撮って'],
    ja: '写真を撮ってもらってもいいですか？',
    casual: {
      en: 'Hey, could you take a picture of us?',
      alternativeEn: 'Can you grab a quick photo for me?',
      ipa: '/heɪ kʊd juː teɪk ə ˈpɪktʃər əv ʌs/',
      linkingGuide: 'ヘイ、クッジュ テイカ ピクチャー オヴァス？',
      pronunciationTip:
        'take a は「テイカ」、of us は「オヴァス」と繋げると一気に自然なリズムになります！',
      grammarPoint:
        'take a picture of us / for me が定番。a quick photo とすると「サッと1枚」の気軽さが出ます。',
      chunks: ['Hey,', 'could you take', 'a picture of us?'],
    },
    polite: {
      en: 'Excuse me, would you mind taking a photo for us, please?',
      alternativeEn: 'Excuse me, could you please take a picture for me?',
      ipa: '/ɪkˈskjuːz mi wʊd juː maɪnd ˈteɪkɪŋ ə ˈfoʊtoʊ fər ʌs pliːz/',
      linkingGuide:
        'イクスキューズ ミ、ウッジュ マイン(ド) テイキング ア フォウトウ ファ ラス プリーズ？',
      pronunciationTip:
        'would you は「ウッジュ」、for us は「ファ ラス」と滑らかに繋がります。',
      grammarPoint:
        'Would you mind 〜ing? は「〜していただけますか？」という非常に丁寧な依頼表現です。',
      chunks: ['Excuse me,', 'would you mind', 'taking a photo for us,', 'please?'],
    },
  },
];

export function splitIntoChunks(sentence: string): string[] {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 4) return words;
  const targetGroups = words.length <= 8 ? 3 : 4;
  const size = Math.ceil(words.length / targetGroups);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += size) {
    chunks.push(words.slice(i, i + size).join(' '));
  }
  return chunks;
}

function buildOfflineResponse(
  scene: SceneInfo,
  userText: string,
  turnIndex: number
): FastReplyResponse {
  const turns = scene.offlineTurns;
  const clampedIndex = Math.min(turnIndex, turns.length - 1);
  const currentTurn = turns[clampedIndex];
  const lower = userText.toLowerCase();

  const matched = currentTurn.expectedKeywords.some((kw) => lower.includes(kw));
  const wordCount = userText.trim().split(/\s+/).filter(Boolean).length;

  let feedbackJa: string;
  if (matched && wordCount >= 4) {
    feedbackJa = 'バッチリ意図が伝わっています！とても自然な流れで会話できています。';
  } else if (matched) {
    feedbackJa =
      'キーワードがしっかり言えていて通じます！フレーズ全体で言うとさらに丁寧な印象になります。';
  } else {
    feedbackJa =
      '声に出して返答できて素晴らしいです！この場面では下の表現を使うとよりスムーズに通じます。';
  }

  const isComplete = turnIndex >= turns.length - 1;

  return {
    replyEn: currentTurn.aiEn,
    replyJa: currentTurn.aiJa,
    offlineFeedback: {
      naturalAlternative: currentTurn.modelAnswer,
      feedbackJa,
      pronunciationFocus: currentTurn.pronunciationFocus,
    },
    offlineSuggestions: currentTurn.suggestedReplies,
    usedAi: false,
    isScenarioComplete: isComplete,
  };
}

/**
 * Stage 1 (ultra-fast): Get only the AI partner's spoken reply + Japanese translation
 * so the conversation feels snappy and starts speaking right away.
 */
export async function sendRoleplayReplyFast(params: {
  scene: SceneInfo;
  userText: string;
  turnIndex: number;
  apiKey?: string;
  previousInteractionId?: string;
}): Promise<FastReplyResponse> {
  const { scene, userText, turnIndex, apiKey, previousInteractionId } = params;
  const trimmedKey = apiKey?.trim();

  if (!trimmedKey) {
    await new Promise((resolve) => setTimeout(resolve, 180));
    return buildOfflineResponse(scene, userText, turnIndex);
  }

  const { GoogleGenAI } = await import('@google/genai');
  const client = new GoogleGenAI({ apiKey: trimmedKey });

  const systemInstruction = [
    `Roleplay Scene: ${scene.titleEn} (${scene.titleJa}).`,
    `You play: ${scene.aiRole}. Learner plays: ${scene.userRole}.`,
    `Your opening line was: "${scene.openingEn}"`,
    `Reply in 1-2 short, natural spoken English sentences suitable for a beginner-to-intermediate learner, plus a brief Japanese translation.`,
  ].join('\n');

  const interaction = await client.interactions.create({
    model: FAST_MODEL,
    generation_config: FAST_CONFIG,
    system_instruction: systemInstruction,
    input: userText,
    previous_interaction_id: previousInteractionId,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: FAST_REPLY_SCHEMA,
    },
  });

  const parsed = JSON.parse(interaction.output_text ?? '{}') as {
    replyEn: string;
    replyJa: string;
  };

  return {
    replyEn: parsed.replyEn || "Sure! Could you tell me a bit more?",
    replyJa: parsed.replyJa || 'はい！もう少し教えていただけますか？',
    interactionId: interaction.id,
    usedAi: true,
    isScenarioComplete: false,
  };
}

/**
 * Stage 2 (background): Fetch natural alternative, pronunciation tip, and next reply hints
 * without blocking the spoken reply.
 */
export async function fetchRoleplayCoaching(params: {
  scene: SceneInfo;
  userText: string;
  aiReplyEn: string;
  apiKey: string;
}): Promise<RoleplayCoachingResponse> {
  const { GoogleGenAI } = await import('@google/genai');
  const client = new GoogleGenAI({ apiKey: params.apiKey.trim() });

  const interaction = await client.interactions.create({
    model: FAST_MODEL,
    store: false,
    generation_config: FAST_CONFIG,
    system_instruction:
      'You are a concise English speaking & pronunciation coach for Japanese learners. Keep every field short and practical.',
    input: [
      `Scene: ${params.scene.titleEn}`,
      `Learner just said: "${params.userText}"`,
      `Partner replied: "${params.aiReplyEn}"`,
      `Give a naturalAlternative for what the learner said, brief feedbackJa, one pronunciationFocus, and 2 suggestedReplies responding to the partner.`,
    ].join('\n'),
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: COACHING_SCHEMA,
    },
  });

  const parsed = JSON.parse(interaction.output_text ?? '{}') as {
    naturalAlternative: string;
    feedbackJa: string;
    pronunciationFocus: string;
    suggestedReplies: SuggestedReply[];
  };

  return {
    feedback: {
      naturalAlternative: parsed.naturalAlternative || params.userText,
      feedbackJa: parsed.feedbackJa || 'しっかり意味が伝わっています！',
      pronunciationFocus:
        parsed.pronunciationFocus || '単語同士を繋げてリズムよく発音してみましょう。',
    },
    suggestedReplies: Array.isArray(parsed.suggestedReplies)
      ? parsed.suggestedReplies.slice(0, 2)
      : [],
  };
}

export async function getAiPronunciationCoaching(params: {
  targetPhrase: string;
  spokenText: string;
  score: number;
  apiKey: string;
}): Promise<string> {
  const { GoogleGenAI } = await import('@google/genai');
  const client = new GoogleGenAI({ apiKey: params.apiKey.trim() });
  const interaction = await client.interactions.create({
    model: FAST_MODEL,
    store: false,
    generation_config: FAST_CONFIG,
    system_instruction:
      'あなたは日本人向けの英語発音コーチです。簡潔に3行以内の日本語で、リンキング・音の脱落・口や舌の動きを具体的にアドバイスしてください。マークダウン記号は使わず読みやすい箇条書きにしてください。',
    input: `お手本フレーズ: "${params.targetPhrase}"\n音声認識された発話: "${params.spokenText || '(認識なし)'}"\n一致スコア: ${params.score}点\nネイティブに一発で通じるための発音のコツを教えてください。`,
  });
  return (
    interaction.output_text?.trim() ||
    'もう一度ゆっくりお手本を聞いて、単語同士の繋がりを意識してみましょう。'
  );
}

export async function translateJapaneseForTraining(params: {
  japaneseText: string;
  tone: ToneStyle;
  apiKey?: string;
}): Promise<{ item: CustomPhraseItem; fallbackNotice?: string }> {
  const ja = params.japaneseText.trim();
  const tone = params.tone;
  const trimmedKey = params.apiKey?.trim();

  if (trimmedKey) {
    const { GoogleGenAI } = await import('@google/genai');
    const client = new GoogleGenAI({ apiKey: trimmedKey });

    const toneDesc =
      tone === 'casual'
        ? 'casual, friendly everyday spoken English (for friends/daily life)'
        : 'polite, natural spoken English (for travel, restaurants, or workplace)';

    const interaction = await client.interactions.create({
      model: FAST_MODEL,
      store: false,
      generation_config: FAST_CONFIG,
      system_instruction:
        'You are an expert English conversation teacher & pronunciation coach for Japanese learners. Translate the user Japanese thought into natural spoken English and provide concise pronunciation/composition training metadata.',
      input: `Japanese sentence I want to say: "${ja}"\nDesired tone: ${toneDesc}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: TRANSLATION_SCHEMA,
      },
    });

    const parsed = JSON.parse(interaction.output_text ?? '{}') as {
      en: string;
      alternativeEn: string;
      ipa: string;
      linkingGuide: string;
      pronunciationTip: string;
      grammarPoint: string;
      chunks: string[];
    };

    return {
      item: {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ja,
        en: parsed.en,
        alternativeEn: parsed.alternativeEn || parsed.en,
        tone,
        ipa: parsed.ipa || '',
        linkingGuide: parsed.linkingGuide || '',
        pronunciationTip: parsed.pronunciationTip || '',
        grammarPoint: parsed.grammarPoint || '',
        chunks:
          Array.isArray(parsed.chunks) && parsed.chunks.length > 0
            ? parsed.chunks
            : splitIntoChunks(parsed.en),
        createdAt: Date.now(),
        usedAi: true,
      },
    };
  }

  await new Promise((resolve) => setTimeout(resolve, 180));
  const bestMatch = OFFLINE_TEMPLATES.map((tpl) => ({
    tpl,
    hits:
      tpl.keywords.filter((kw) => ja.includes(kw)).length + (tpl.ja === ja ? 10 : 0),
  })).sort((a, b) => b.hits - a.hits)[0];

  if (bestMatch && bestMatch.hits >= 1) {
    const data = tone === 'casual' ? bestMatch.tpl.casual : bestMatch.tpl.polite;
    return {
      item: {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ja,
        tone,
        createdAt: Date.now(),
        usedAi: false,
        ...data,
      },
    };
  }

  const fallbackEn =
    tone === 'polite'
      ? "I'd like to talk about this in more detail."
      : 'I want to talk about this with you.';

  return {
    item: {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ja,
      en: fallbackEn,
      alternativeEn: 'Let me share what I mean in English.',
      tone,
      ipa: '',
      linkingGuide:
        '（下の「英文を編集」から練習したい英語を入力すると、そのまま発音＆英作文練習ができます）',
      pronunciationTip:
        '設定画面で Gemini APIキーを入力すると、どんな日本語でも自動でネイティブ英語＆リンキングガイドに変換されます。キーなしでも下の英文を自由に編集して練習できます！',
      grammarPoint:
        'オフラインモードでは、クイック例文を選ぶか英文を直接編集してシャドーイング・英作文トレーニングを行えます。',
      chunks: splitIntoChunks(fallbackEn),
      createdAt: Date.now(),
      usedAi: false,
    },
    fallbackNotice:
      '任意の日本語の自動翻訳には「設定」から Gemini APIキーの入力が必要です。キーなしでも下の「英文を編集」から練習したい英語をセットするか、上のクイック例文で今すぐ体験できます。',
  };
}

export async function evaluateCompositionAttempt(params: {
  ja: string;
  targetEn: string;
  userAnswer: string;
  apiKey?: string;
}): Promise<CompositionEvalResult> {
  const { ja, targetEn, userAnswer, apiKey } = params;
  const trimmedKey = apiKey?.trim();

  if (trimmedKey) {
    const { GoogleGenAI } = await import('@google/genai');
    const client = new GoogleGenAI({ apiKey: trimmedKey });

    const interaction = await client.interactions.create({
      model: FAST_MODEL,
      store: false,
      generation_config: FAST_CONFIG,
      system_instruction:
        'You are an encouraging English composition & speaking coach for Japanese learners. Grade the learner English sentence against the intended Japanese meaning (accept valid alternative phrasings that convey the meaning naturally).',
      input: `Intended Japanese: "${ja}"\nModel English: "${targetEn}"\nLearner's English attempt: "${userAnswer}"`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: COMPOSITION_EVAL_SCHEMA,
      },
    });

    const parsed = JSON.parse(interaction.output_text ?? '{}') as {
      score: number;
      verdictJa: string;
      betterExpression: string;
      tipJa: string;
    };

    return {
      score: Math.max(0, Math.min(100, Math.round(parsed.score ?? 0))),
      userAnswer,
      verdictJa: parsed.verdictJa || 'しっかり意味が伝わる英文が作れています！',
      betterExpression: parsed.betterExpression || targetEn,
      tipJa:
        parsed.tipJa ||
        '声に出して何度も繰り返すと、会話でとっさに出てくるようになります。',
      usedAi: true,
    };
  }

  const evalResult = evaluatePronunciation(targetEn, userAnswer);
  const verdictJa =
    evalResult.score >= 85
      ? '完璧に組み立てられました！このままシャドーイングで口に定着させましょう。'
      : evalResult.score >= 60
        ? '大事なキーワードがしっかり入っています！お手本と語順を比べてみましょう。'
        : 'チャレンジ素晴らしいです！チャンク（語順ヒント）を見ながらもう一度組み立ててみましょう。';

  return {
    score: evalResult.score,
    userAnswer,
    verdictJa,
    betterExpression: targetEn,
    tipJa:
      'Gemini APIキーを設定すると、お手本と違う表現でも「意味が通じる別解」をAIが柔軟に採点してくれます。',
    usedAi: false,
  };
}

const VALID_READING_TOPICS: ReadingTopicId[] = [
  'daily',
  'travel',
  'work',
  'tech',
  'health',
  'culture',
  'food',
  'growth',
];

const READING_GENERATION_SCHEMA = {
  type: 'object',
  properties: {
    titleEn: {
      type: 'string',
      description: 'Short, engaging English title (3-7 words).',
    },
    titleJa: {
      type: 'string',
      description: 'Natural Japanese title matching titleEn.',
    },
    topic: {
      type: 'string',
      enum: VALID_READING_TOPICS,
      description: 'The main topic ID chosen from the learner preferences.',
    },
    sentences: {
      type: 'array',
      description:
        '4 to 6 natural English sentences whose combined character count (including spaces) is tightly around 400 characters (350-440 characters total, roughly 65-80 words). Each sentence has a natural Japanese translation and a concise Japanese grammar breakdown.',
      items: {
        type: 'object',
        properties: {
          en: {
            type: 'string',
            description: 'One natural spoken/readable English sentence.',
          },
          ja: {
            type: 'string',
            description: 'Natural, idiomatic Japanese translation of this sentence.',
          },
          grammarJa: {
            type: 'string',
            description:
              '1-2 concise, easy-to-understand Japanese sentences explaining the key grammar structure, clause connection, tense, or preposition in this sentence so a learner shadowing it understands it 100%.',
          },
        },
        required: ['en', 'ja', 'grammarJa'],
      },
    },
    keyExpressions: {
      type: 'array',
      description: '3 to 4 useful words or phrases from the passage for Japanese learners.',
      items: {
        type: 'object',
        properties: {
          word: { type: 'string' },
          meaningJa: { type: 'string' },
          noteJa: {
            type: 'string',
            description: 'Optional very short nuance or usage tip in Japanese.',
          },
        },
        required: ['word', 'meaningJa'],
      },
    },
    listeningTipJa: {
      type: 'string',
      description:
        '1-2 concise Japanese sentences pointing out specific linking, weak forms, or rhythm points in this passage for listening practice.',
    },
    personalizationNoteJa: {
      type: 'string',
      description:
        'Short Japanese summary (under 35 characters) explaining how this story matches the learner.',
    },
  },
  required: [
    'titleEn',
    'titleJa',
    'topic',
    'sentences',
    'keyExpressions',
    'listeningTipJa',
    'personalizationNoteJa',
  ],
};

export async function generatePersonalizedReading(params: {
  prefs: ReadingPreferences;
  weakOrCustomPhrases?: string[];
  excludeTitles?: string[];
  excludeBuiltinIds?: string[];
  apiKey?: string;
}): Promise<{
  passage: ReadingPassage;
  isExistingBuiltin?: boolean;
  fallbackNotice?: string;
}> {
  const { prefs, weakOrCustomPhrases = [], excludeTitles = [], excludeBuiltinIds = [], apiKey } =
    params;
  const trimmedKey = apiKey?.trim();
  const preferredTopics =
    prefs.topics.length > 0 ? prefs.topics : (['daily'] as ReadingTopicId[]);
  const chosenTopic =
    preferredTopics[Math.floor(Math.random() * preferredTopics.length)];

  if (trimmedKey) {
    const { GoogleGenAI } = await import('@google/genai');
    const client = new GoogleGenAI({ apiKey: trimmedKey });

    const levelGuide =
      prefs.level === 'beginner'
        ? 'CEFR A2 (beginner): simple everyday vocabulary, clear sentence structure, warm and encouraging tone.'
        : prefs.level === 'elementary'
          ? 'CEFR B1 (elementary/pre-intermediate): natural everyday expressions, practical phrasal verbs, smooth rhythm for listening.'
          : 'CEFR B2 (intermediate): idiomatic phrasing, varied sentence rhythm, thoughtful mini-column tone suitable for listening.';

    const styleMeta = getStyleMeta(prefs.style);
    const topicMeta = getTopicMeta(chosenTopic);
    const pickedPhrases =
      prefs.includeWeakPhrases && weakOrCustomPhrases.length > 0
        ? weakOrCustomPhrases.slice(0, 3)
        : [];

    const promptLines = [
      `Write a personalized English reading & listening passage for a Japanese learner who is studying silently outdoors/commuting or shadowing.`,
      `Target length: VERY IMPORTANT — total combined English text across all sentences MUST be approximately 400 characters (between 360 and 435 characters including spaces, roughly 65 to 80 words, 4 to 5 sentences).`,
      `Difficulty: ${levelGuide}`,
      `Topic: ${topicMeta.labelEn} (topic id: "${chosenTopic}")`,
      `Style: ${prefs.style} (${styleMeta.labelJa} - ${styleMeta.descriptionJa})`,
      prefs.customInterest.trim()
        ? `Learner's specific personal interests / theme request: "${prefs.customInterest.trim()}" — prioritize incorporating this naturally!`
        : '',
      pickedPhrases.length > 0
        ? `Learner's recent study / weak expressions (optionally weave 1 natural phrase or vocabulary echo if it fits smoothly): ${pickedPhrases.join(' | ')}`
        : '',
      excludeTitles.length > 0
        ? `Avoid repeating these recent titles/themes: ${excludeTitles.slice(0, 8).join(', ')}`
        : '',
      `Make the English sound great when read aloud by text-to-speech, and provide natural Japanese translations plus clear, friendly sentence-level Japanese grammar explanations (grammarJa) for every sentence.`,
    ].filter(Boolean);

    const interaction = await client.interactions.create({
      model: FAST_MODEL,
      store: false,
      generation_config: FAST_CONFIG,
      system_instruction:
        'You are an expert English reading, grammar, and listening teacher for Japanese learners. Create engaging, concise ~400-character English mini-readings with accurate sentence-by-sentence Japanese translations, easy-to-follow grammar breakdowns (clause structure, verb patterns, tenses, prepositions), and practical listening tips.',
      input: promptLines.join('\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: READING_GENERATION_SCHEMA,
      },
    });

    const parsed = JSON.parse(interaction.output_text ?? '{}') as {
      titleEn: string;
      titleJa: string;
      topic: ReadingTopicId;
      sentences: { en: string; ja: string; grammarJa?: string }[];
      keyExpressions: { word: string; meaningJa: string; noteJa?: string }[];
      listeningTipJa: string;
      personalizationNoteJa: string;
    };

    const safeTopic = VALID_READING_TOPICS.includes(parsed.topic)
      ? parsed.topic
      : chosenTopic;
    const validSentences = Array.isArray(parsed.sentences)
      ? parsed.sentences
          .filter((s) => s && typeof s.en === 'string' && s.en.trim().length > 0)
          .map((s) => ({
            en: s.en.trim(),
            ja: (s.ja ?? '').trim(),
            grammarJa: s.grammarJa?.trim() || undefined,
          }))
      : [];

    if (validSentences.length === 0) {
      throw new Error('生成された英文が空でした。もう一度お試しください。');
    }

    const passage: ReadingPassage = {
      id: `ai-read-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      titleEn: parsed.titleEn?.trim() || 'A Short Story for Today',
      titleJa: parsed.titleJa?.trim() || '今日のミニ読み物',
      topic: safeTopic,
      level: prefs.level,
      style: prefs.style,
      sentences: validSentences,
      keyExpressions: Array.isArray(parsed.keyExpressions)
        ? parsed.keyExpressions.slice(0, 4)
        : [],
      listeningTipJa:
        parsed.listeningTipJa?.trim() ||
        'まずは英文を隠して音声だけ聴き、全体のリズムをつかんでから英文と和訳を確認してみましょう。',
      createdAt: Date.now(),
      isCustom: true,
      usedAi: true,
      personalizationNoteJa:
        parsed.personalizationNoteJa?.trim() ||
        `${READING_DIFFICULTY_LABEL[prefs.level]} · ${getTopicMeta(safeTopic).labelJa}`,
    };

    return { passage };
  }

  // Offline / no-API-key fallback: recommend the best-matching built-in passage
  await new Promise((resolve) => setTimeout(resolve, 180));
  const scored = BUILTIN_READINGS.map((p) => {
    let score = 0;
    if (p.level === prefs.level) score += 4;
    if (preferredTopics.includes(p.topic)) score += 5;
    if (p.style === prefs.style) score += 2;
    if (!excludeBuiltinIds.includes(p.id)) score += 6;
    if (prefs.customInterest.trim()) {
      const kw = prefs.customInterest.trim().toLowerCase();
      const hay = `${p.titleEn} ${p.titleJa} ${p.sentences.map((s) => `${s.en} ${s.ja}`).join(' ')}`.toLowerCase();
      if (kw.split(/[\s、,・]+/).some((w) => w.length >= 2 && hay.includes(w))) {
        score += 5;
      }
    }
    return { p, score };
  }).sort((a, b) => b.score - a.score);

  const picked = scored[0]?.p ?? BUILTIN_READINGS[0];
  return {
    passage: picked,
    isExistingBuiltin: true,
    fallbackNotice:
      'あなたの設定（レベル・興味テーマ）に一番近い内蔵読み物をピックアップしました。設定画面で Gemini APIキーを登録すると、好きなテーマや苦手な表現に合わせたオリジナルの400文字英文を何度でもAI生成できます！',
  };
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

/**
 * Generates real WAV audio via Gemini 3.8 Flash-Lite TTS so mobile browsers
 * can play the passage through HTML <audio> with screen-off background playback
 * and lock-screen Media Session controls.
 */
export async function synthesizeReadingAudio(params: {
  text: string;
  accent: AccentCode;
  apiKey: string;
}): Promise<Blob> {
  const trimmedKey = params.apiKey.trim();
  const cleanText = params.text.trim();
  if (!trimmedKey) {
    throw new Error('Gemini APIキーが設定されていません。');
  }
  if (!cleanText) {
    throw new Error('読み上げる英文がありません。');
  }

  const { GoogleGenAI } = await import('@google/genai');
  const client = new GoogleGenAI({
    apiKey: trimmedKey,
    httpOptions: { apiVersion: 'v1beta' },
  });

  const styleHint =
    params.accent === 'en-GB'
      ? 'clear, warm, natural British English narration at a comfortable pace for listening practice'
      : 'clear, warm, natural American English narration at a comfortable pace for listening practice';

  const interaction = await client.interactions.create({
    model: TTS_MODEL,
    store: false,
    input: [
      {
        type: 'user_input',
        content: [
          {
            type: 'text',
            text: cleanText,
            annotations: [
              {
                type: 'speech_metadata',
                style: styleHint,
              },
            ],
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ voice: 'Kore' }],
    },
  });

  let audioData = interaction.output_audio?.data;
  let mimeType = interaction.output_audio?.mime_type || 'audio/wav';

  if (!audioData && Array.isArray(interaction.steps)) {
    for (const step of interaction.steps) {
      if (step.type !== 'model_output' || !Array.isArray(step.content)) continue;
      for (const item of step.content) {
        if (item.type === 'audio' && item.data) {
          audioData = item.data;
          mimeType = item.mime_type || 'audio/wav';
        }
      }
    }
  }

  if (!audioData) {
    throw new Error('AI音声データの取得に失敗しました。もう一度お試しください。');
  }

  return base64ToBlob(audioData, mimeType);
}

const READING_GRAMMAR_SCHEMA = {
  type: 'object',
  properties: {
    explanations: {
      type: 'array',
      description:
        'An array of concise Japanese grammar explanations matching the exact order and count of the provided English sentences.',
      items: {
        type: 'string',
        description:
          '1-2 concise, easy-to-understand Japanese sentences explaining the clause structure, verb pattern, tense, or preposition of the corresponding sentence.',
      },
    },
  },
  required: ['explanations'],
};

/**
 * Generates sentence-by-sentence Japanese grammar explanations for an existing
 * reading passage (e.g. an AI passage saved before grammar explanations were added).
 */
export async function explainReadingGrammar(params: {
  sentences: { en: string; ja: string }[];
  level: Difficulty;
  apiKey: string;
}): Promise<string[]> {
  const trimmedKey = params.apiKey.trim();
  if (!trimmedKey) {
    throw new Error('Gemini APIキーが設定されていません。');
  }
  if (params.sentences.length === 0) {
    return [];
  }

  const { GoogleGenAI } = await import('@google/genai');
  const client = new GoogleGenAI({ apiKey: trimmedKey });

  const numberedLines = params.sentences
    .map((s, i) => `${i + 1}. EN: ${s.en}\n   JA: ${s.ja}`)
    .join('\n');

  const interaction = await client.interactions.create({
    model: FAST_MODEL,
    store: false,
    generation_config: FAST_CONFIG,
    system_instruction:
      'あなたは日本人学習者向けのわかりやすい英文法コーチです。シャドーイングしながら文の仕組みを100%理解できるよう、専門用語を使いすぎず、主語・動詞の骨格、修飾関係、時制、前置詞・不定詞・関係詞などのポイントを各文1〜2文の簡潔な日本語で解説してください。',
    input: [
      `学習者レベル: ${READING_DIFFICULTY_LABEL[params.level]}`,
      `以下の${params.sentences.length}文それぞれに対して、同じ順番・同じ個数で文法解説を作成してください。`,
      numberedLines,
    ].join('\n\n'),
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: READING_GRAMMAR_SCHEMA,
    },
  });

  const parsed = JSON.parse(interaction.output_text ?? '{}') as {
    explanations?: string[];
  };
  const list = Array.isArray(parsed.explanations) ? parsed.explanations : [];
  if (list.length === 0) {
    throw new Error('文法解説の生成結果が空でした。もう一度お試しください。');
  }
  return params.sentences.map((_, i) => (list[i] ?? '').trim());
}

const WORD_PRONUNCIATION_GUIDES_SCHEMA = {
  type: 'object',
  properties: {
    guides: {
      type: 'array',
      description:
        'Detailed pronunciation coaching for each requested missed or close English word, in the same order.',
      items: {
        type: 'object',
        properties: {
          word: { type: 'string', description: 'The exact target English word.' },
          ipa: {
            type: 'string',
            description: 'IPA transcription for this word (e.g. /ˈlɑːteɪ/).',
          },
          katakana: {
            type: 'string',
            description:
              'Practical katakana pronunciation guide showing stress and linking (e.g. ラーテイ).',
          },
          howToPronounceJa: {
            type: 'string',
            description:
              'Clear, friendly Japanese explanation (1-2 sentences) of rhythm, stress, and exact sound of this word.',
          },
          mouthTipJa: {
            type: 'string',
            description:
              'Concrete physical step-by-step tip in Japanese on tongue position, lip shape, and breath/vibration.',
          },
          linkingHintJa: {
            type: 'string',
            description:
              'How this word links with its neighboring words in the target sentence (short Japanese sentence).',
          },
          commonMistakeJa: {
            type: 'string',
            description:
              'Why Japanese learners or speech recognition miss this word (referencing what was misrecognized if given).',
          },
        },
        required: [
          'word',
          'ipa',
          'katakana',
          'howToPronounceJa',
          'mouthTipJa',
          'linkingHintJa',
          'commonMistakeJa',
        ],
      },
    },
  },
  required: ['guides'],
};

export async function getDetailedWordPronunciationGuides(params: {
  targetPhrase: string;
  spokenText: string;
  targetWords: WordEvaluation[];
  accent: AccentCode;
  apiKey: string;
}): Promise<WordPronunciationGuide[]> {
  const trimmedKey = params.apiKey.trim();
  if (!trimmedKey || params.targetWords.length === 0) return [];

  const { GoogleGenAI } = await import('@google/genai');
  const client = new GoogleGenAI({ apiKey: trimmedKey });

  const accentLabel =
    params.accent === 'en-GB' ? 'British English (en-GB)' : 'American English (en-US)';
  const wordLines = params.targetWords
    .slice(0, 6)
    .map((w, idx) => {
      const statusLabel = w.status === 'missed' ? '赤(認識できず)' : '黄(惜しい)';
      const heard = w.spoken ? ` / 認識された語: "${w.spoken}"` : '';
      return `${idx + 1}. "${w.expected}" [${statusLabel}${heard}]`;
    })
    .join('\n');

  const interaction = await client.interactions.create({
    model: FAST_MODEL,
    store: false,
    generation_config: FAST_CONFIG,
    system_instruction:
      'You are an expert English phonetics & pronunciation coach for Japanese learners. For each missed/close word, explain concretely how to move the tongue, lips, and breath, how it links in the sentence, and why it is hard for Japanese speakers. Keep every field crisp, practical, and encouraging in Japanese.',
    input: [
      `Target accent: ${accentLabel}`,
      `Full target sentence: "${params.targetPhrase}"`,
      `Learner's recognized transcript: "${params.spokenText || '(認識なし)'}"`,
      `Words to coach in detail:\n${wordLines}`,
    ].join('\n'),
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: WORD_PRONUNCIATION_GUIDES_SCHEMA,
    },
  });

  const parsed = JSON.parse(interaction.output_text ?? '{}') as {
    guides?: Array<{
      word?: string;
      ipa?: string;
      katakana?: string;
      howToPronounceJa?: string;
      mouthTipJa?: string;
      linkingHintJa?: string;
      commonMistakeJa?: string;
    }>;
  };

  if (!Array.isArray(parsed.guides)) return [];

  return parsed.guides
    .filter((g) => g && typeof g.word === 'string' && g.word.trim().length > 0)
    .map((g) => ({
      word: g.word!.trim(),
      ipa: g.ipa?.trim() || '',
      katakana: g.katakana?.trim() || '',
      howToPronounceJa: g.howToPronounceJa?.trim() || '',
      mouthTipJa: g.mouthTipJa?.trim() || '',
      linkingHintJa: g.linkingHintJa?.trim() || undefined,
      commonMistakeJa: g.commonMistakeJa?.trim() || undefined,
      usedAi: true,
    }));
}
