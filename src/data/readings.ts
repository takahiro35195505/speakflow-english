import { Difficulty, ReadingPassage, ReadingStyle, ReadingTopicId } from '../types';

export interface ReadingTopicMeta {
  id: ReadingTopicId;
  labelJa: string;
  labelEn: string;
  emoji: string;
}

export interface ReadingStyleMeta {
  id: ReadingStyle;
  labelJa: string;
  descriptionJa: string;
}

export const READING_TOPICS: ReadingTopicMeta[] = [
  { id: 'daily', labelJa: '日常・暮らし', labelEn: 'Daily Life', emoji: '🌿' },
  { id: 'travel', labelJa: '旅行・カフェ', labelEn: 'Travel & Cafes', emoji: '✈️' },
  { id: 'work', labelJa: '仕事・キャリア', labelEn: 'Work & Career', emoji: '💼' },
  { id: 'tech', labelJa: 'テック・AI', labelEn: 'Tech & AI', emoji: '🤖' },
  { id: 'health', labelJa: '健康・習慣', labelEn: 'Health & Habits', emoji: '🏃' },
  { id: 'culture', labelJa: '映画・カルチャー', labelEn: 'Culture & Media', emoji: '🎬' },
  { id: 'food', labelJa: 'グルメ・料理', labelEn: 'Food & Cooking', emoji: '🍜' },
  { id: 'growth', labelJa: '学び・自己成長', labelEn: 'Learning & Mindset', emoji: '💡' },
];

export const READING_STYLES: ReadingStyleMeta[] = [
  { id: 'essay', labelJa: 'エッセイ風', descriptionJa: '読みやすい視点・気づきのある文章' },
  { id: 'story', labelJa: 'ミニ物語', descriptionJa: '情景が浮かぶ短いエピソード' },
  { id: 'article', labelJa: 'ミニ記事', descriptionJa: 'ニュースやコラム風のわかりやすい解説' },
  { id: 'diary', labelJa: '日記風', descriptionJa: '自然な一人称のカジュアルな表現' },
];

export const READING_DIFFICULTY_LABEL: Record<Difficulty, string> = {
  beginner: '初級',
  elementary: '初中級',
  intermediate: '中級',
};

export function getTopicMeta(topic: ReadingTopicId): ReadingTopicMeta {
  return READING_TOPICS.find((t) => t.id === topic) ?? READING_TOPICS[0];
}

export function getStyleMeta(style: ReadingStyle): ReadingStyleMeta {
  return READING_STYLES.find((s) => s.id === style) ?? READING_STYLES[0];
}

export function getPassageFullEnglish(passage: ReadingPassage): string {
  return passage.sentences.map((s) => s.en.trim()).join(' ');
}

export function getPassageStats(passage: ReadingPassage): {
  chars: number;
  words: number;
  estimatedSeconds: number;
} {
  const full = getPassageFullEnglish(passage);
  const chars = full.length;
  const words = full.split(/\s+/).filter(Boolean).length;
  // ~135 words per minute at 0.95x reading speed
  const estimatedSeconds = Math.max(15, Math.round((words / 135) * 60));
  return { chars, words, estimatedSeconds };
}

/**
 * Curated built-in ~400-character English passages covering every topic & level.
 * Each passage is carefully crafted to sit right around 375–425 characters (~68–78 words)
 * so learners can comfortably read and listen in 1–2 minutes while commuting or outside.
 */
export const BUILTIN_READINGS: ReadingPassage[] = [
  {
    id: 'read-daily-coffee',
    titleEn: 'Five Quiet Minutes Before Work',
    titleJa: '仕事前の静かな5分間',
    topic: 'daily',
    level: 'beginner',
    style: 'diary',
    sentences: [
      {
        en: 'Every morning before work, I stop by a small coffee shop near the station.',
        ja: '毎朝仕事の前に、駅の近くにある小さなコーヒーショップに立ち寄ります。',
      },
      {
        en: 'The barista always greets me with a warm smile and asks how my week is going.',
        ja: 'バリスタさんはいつも温かい笑顔で挨拶してくれて、今週の調子を聞いてくれます。',
      },
      {
        en: 'While I wait for my iced latte, I listen to a short English clip on my phone.',
        ja: 'アイスラテを待っている間、スマホで短い英語の音声を聴きます。',
      },
      {
        en: 'Even five quiet minutes like this help me feel calm and ready for a busy day.',
        ja: 'こんな静かな5分間があるだけでも、気持ちが落ち着いて忙しい一日に備えられます。',
      },
      {
        en: 'Small daily habits often make the biggest difference in our lives.',
        ja: '毎日の小さな習慣が、私たちの人生に一番大きな違いを生むことが多いものです。',
      },
    ],
    keyExpressions: [
      { word: 'stop by', meaningJa: 'ちょっと立ち寄る', noteJa: '日常会話で超頻出の句動詞' },
      { word: 'how my week is going', meaningJa: '今週の調子はどう？' },
      { word: 'make a difference', meaningJa: '違いを生む・大きな効果がある' },
    ],
    listeningTipJa:
      'stop by は「ストッバイ」、wait for my は「ウェイ(ト)ファマイ」のように子音が柔らかく繋がるリズムを耳で追ってみましょう。',
    createdAt: 1735500001000,
    isCustom: false,
    usedAi: false,
  },
  {
    id: 'read-travel-lost',
    titleEn: 'A Happy Detour in Kyoto',
    titleJa: '京都でのうれしい寄り道',
    topic: 'travel',
    level: 'beginner',
    style: 'story',
    sentences: [
      {
        en: 'Last weekend, I took the wrong bus during a solo trip and got off in a quiet town.',
        ja: '先週末、一人旅の途中でバスを乗り間違えてしまい、静かな町で降りました。',
      },
      {
        en: 'At first, I felt a little nervous because the streets looked completely unfamiliar.',
        ja: '最初は見知らぬ通りばかりで、少し不安になりました。',
      },
      {
        en: 'Then I noticed a tiny bakery with fresh bread cooling right by the open window.',
        ja: 'すると、開いた窓のすぐそばで焼きたてパンが冷まされている小さなパン屋さんに気づきました。',
      },
      {
        en: 'I bought a warm cinnamon roll and chatted with the friendly owner for ten minutes.',
        ja: '温かいシナモンロールを買って、気さくな店主さんと10分ほどおしゃべりしました。',
      },
      {
        en: 'Sometimes getting lost leads to the best memories of a journey.',
        ja: '道に迷うことが、旅の一番すてきな思い出につながることもありますね。',
      },
    ],
    keyExpressions: [
      { word: 'get off', meaningJa: '（バスや電車を）降りる' },
      { word: 'completely unfamiliar', meaningJa: 'まったく見覚えのない' },
      { word: 'lead to 〜', meaningJa: '〜につながる' },
    ],
    listeningTipJa:
      'got off はフラップTで「ガラフ」、At first は「アッ ファースト」と聞こえます。音声を聴きながら情景を頭の中で描いてみましょう。',
    createdAt: 1735500002000,
    isCustom: false,
    usedAi: false,
  },
  {
    id: 'read-work-notes',
    titleEn: 'The Three-Line End-of-Day Habit',
    titleJa: '仕事終わりの3行メモ習慣',
    topic: 'work',
    level: 'elementary',
    style: 'essay',
    sentences: [
      {
        en: 'Before I close my laptop each evening, I write down just three short lines in a notebook.',
        ja: '毎晩ノートパソコンを閉じる前に、ノートにたった3行だけ短いメモを書きます。',
      },
      {
        en: 'First, I note one thing I finished today, even if it was a tiny task.',
        ja: '1つ目は、たとえ小さな作業でも、今日やり終えたことを1つ書きます。',
      },
      {
        en: 'Next, I list the single most important priority waiting for tomorrow morning.',
        ja: '次に、明日の朝に待っている一番大事な優先事項を1つだけ挙げます。',
      },
      {
        en: 'Finally, I jot down one quick reminder so nothing stays stuck in my head overnight.',
        ja: '最後に簡単な備忘録を書き留め、一晩中頭の中に仕事が残らないようにします。',
      },
      {
        en: 'This simple routine saves energy and keeps my mornings focused.',
        ja: 'このシンプルな習慣のおかげで消耗が減り、朝から集中できるようになりました。',
      },
    ],
    keyExpressions: [
      { word: 'write down', meaningJa: '書き留める' },
      { word: 'jot down', meaningJa: 'サッとメモする', noteJa: 'write downより気軽なニュアンス' },
      { word: 'stay stuck in my head', meaningJa: '頭から離れない' },
    ],
    listeningTipJa:
      'First / Next / Finally のつなぎ言葉（サインポスト）に耳を澄ませると、全体の流れが一気に聞き取りやすくなります。',
    createdAt: 1735500003000,
    isCustom: false,
    usedAi: false,
  },
  {
    id: 'read-tech-commute',
    titleEn: 'Turning Commute Time into Listening Time',
    titleJa: '通勤時間をリスニング時間に変える',
    topic: 'tech',
    level: 'elementary',
    style: 'article',
    sentences: [
      {
        en: 'Many language learners struggle to find quiet time to speak English during a busy weekday.',
        ja: '多くの語学学習者は、忙しい平日に英語を声に出す静かな時間を確保するのに苦労しています。',
      },
      {
        en: 'Modern smartphones and wireless earbuds offer a practical solution for commuting.',
        ja: '今のスマホとワイヤレスイヤホンは、通勤時間を使った現実的な解決策を与えてくれます。',
      },
      {
        en: 'By listening to short, level-matched passages on the train, your ears adapt to natural rhythm.',
        ja: '電車の中でレベルに合った短い文章を聴くことで、耳が自然な英語のリズムに慣れていきます。',
      },
      {
        en: 'You do not need to say a single word out loud to build strong comprehension skills.',
        ja: '高い理解力を育てるために、ひとことも声に出す必要はありません。',
      },
      {
        en: 'Consistent silent input prepares your brain to speak smoothly later.',
        ja: '声を出さないインプットを続けることが、あとでスムーズに話すための脳の準備になります。',
      },
    ],
    keyExpressions: [
      { word: 'struggle to 〜', meaningJa: '〜するのに苦労する' },
      { word: 'adapt to 〜', meaningJa: '〜に順応する・慣れる' },
      { word: 'out loud', meaningJa: '声に出して' },
    ],
    listeningTipJa:
      'out loud の t はほぼ落ち、not need to は「ナッ ニードゥ」と滑らかに繋がります。弱く発音される前置詞 (to / for / on) に注目しましょう。',
    createdAt: 1735500004000,
    isCustom: false,
    usedAi: false,
  },
  {
    id: 'read-health-walk',
    titleEn: 'Why a Ten-Minute Walk Resets Your Mind',
    titleJa: '10分の散歩が心をリセットする理由',
    topic: 'health',
    level: 'beginner',
    style: 'article',
    sentences: [
      {
        en: 'When you feel tired in the afternoon, another cup of coffee is not always the best fix.',
        ja: '午後に疲れを感じたとき、もう一杯のコーヒーがいつも最善の解決策とは限りません。',
      },
      {
        en: 'Stepping outside for a brisk ten-minute walk quickly wakes up both your body and mind.',
        ja: '外に出て10分ほど軽快に歩くだけで、体も頭もあっという間に目覚めます。',
      },
      {
        en: 'Fresh air and natural daylight help reduce stress and clear away mental fog.',
        ja: '新鮮な空気と自然光はストレスを和らげ、頭のモヤをすっきり晴らしてくれます。',
      },
      {
        en: 'Many creative thinkers say their best ideas arrive while walking without checking emails.',
        ja: '多くのクリエイティブな人たちも、メールを見ずに歩いている時に一番良いアイデアが浮かぶと言います。',
      },
      {
        en: 'Next time you feel stuck, try taking a short walk around the block.',
        ja: '次に行き詰まったら、近所をぐるっと少し歩いてみてください。',
      },
    ],
    keyExpressions: [
      { word: 'a brisk walk', meaningJa: 'きびきびとした早歩き' },
      { word: 'mental fog', meaningJa: '頭がぼんやりした状態' },
      { word: 'around the block', meaningJa: '近所のひと区画をぐるっと' },
    ],
    listeningTipJa:
      'cup of coffee は「カパ コーヒー」、wakes up は「ウェイクサップ」と繋がります。文の最後がスッと下がるリズムを感じましょう。',
    createdAt: 1735500005000,
    isCustom: false,
    usedAi: false,
  },
  {
    id: 'read-culture-subtitles',
    titleEn: 'Watching Movies Twice for Better English',
    titleJa: '英語力を伸ばす映画の2度観テク',
    topic: 'culture',
    level: 'elementary',
    style: 'essay',
    sentences: [
      {
        en: 'Watching foreign films is a fun way to learn real expressions that textbooks rarely teach.',
        ja: '洋画を観るのは、教科書ではめったに習わない生きた表現を学ぶ楽しい方法です。',
      },
      {
        en: 'However, trying to catch every single line on the first watch can quickly feel exhausting.',
        ja: 'けれど、1回目から一言一句すべて聞き取ろうとすると、すぐに疲れてしまいます。',
      },
      {
        en: 'A smarter trick is to enjoy your favorite scene once with Japanese subtitles to grasp the mood.',
        ja: 'もっと賢いコツは、まず日本語字幕で好きなシーンを楽しんで雰囲気をつかむことです。',
      },
      {
        en: 'Then replay just two minutes with English captions and notice how actors connect words.',
        ja: 'そのあと2分間だけ英語字幕で再生し、俳優が単語をどう繋げて話すかに注目します。',
      },
      {
        en: 'Short, focused scenes stick in your memory far better than long study sessions.',
        ja: '短くて集中したシーンの方が、長時間の勉強よりずっと記憶に残ります。',
      },
    ],
    keyExpressions: [
      { word: 'grasp the mood', meaningJa: '雰囲気をつかむ' },
      { word: 'English captions', meaningJa: '英語字幕' },
      { word: 'stick in your memory', meaningJa: '記憶にしっかり残る' },
    ],
    listeningTipJa:
      'However や Then の前後で声のトーンが少し変わる点に注目。英語は大事な名詞・動詞（fun, real, smarter, stick）を強く長めに読みます。',
    createdAt: 1735500006000,
    isCustom: false,
    usedAi: false,
  },
  {
    id: 'read-food-ramen',
    titleEn: 'The Secret Behind a Great Bowl of Ramen',
    titleJa: '最高の一杯のラーメンの秘密',
    topic: 'food',
    level: 'beginner',
    style: 'diary',
    sentences: [
      {
        en: 'On chilly rainy nights, nothing beats sitting at a warm ramen counter after a long day.',
        ja: '肌寒い雨の夜、長い一日のあとに温かいラーメン屋のカウンターに座るほど最高なことはありません。',
      },
      {
        en: 'I love watching the chef lift the steaming noodles and pour the rich broth with care.',
        ja: '店主さんが湯気の立つ麺を湯切りして、コクのあるスープを丁寧に注ぐ姿を見るのが大好きです。',
      },
      {
        en: 'My favorite topping is a soft-boiled egg with a bright golden yolk in the center.',
        ja: 'お気に入りのトッピングは、真ん中が鮮やかな黄金色の半熟味玉です。',
      },
      {
        en: 'By the last sip of soup, all the stress from work seems to melt away.',
        ja: 'スープの最後の一口を飲み干す頃には、仕事のストレスもすっかり溶けて消えている気がします。',
      },
      {
        en: 'Good comfort food always has a quiet way of lifting our spirits.',
        ja: 'おいしいソウルフードは、いつも静かに私たちの気持ちを上向きにしてくれます。',
      },
    ],
    keyExpressions: [
      { word: 'nothing beats 〜', meaningJa: '〜に勝るものはない・〜が一番だ' },
      { word: 'rich broth', meaningJa: 'コクのあるスープ（出汁）' },
      { word: 'lift one’s spirits', meaningJa: '気分を明るくする・元気を出す' },
    ],
    listeningTipJa:
      'bowl of ramen は「ボウラ ラーメン」、melt away は「メルタウェイ」と繋がります。感情がこもる nothing beats の強弱を聴き取りましょう。',
    createdAt: 1735500007000,
    isCustom: false,
    usedAi: false,
  },
  {
    id: 'read-growth-tiny',
    titleEn: 'Why Consistency Beats Intensity',
    titleJa: '「頑張りすぎ」より「続けること」が強い理由',
    topic: 'growth',
    level: 'elementary',
    style: 'essay',
    sentences: [
      {
        en: 'Whenever we start a new goal, it is tempting to study for two hours on the very first day.',
        ja: '新しい目標を始めるとき、つい初日から2時間も勉強したくなるものです。',
      },
      {
        en: 'Yet big bursts of motivation usually fade as soon as a hectic week hits.',
        ja: 'けれど、一気に燃え上がるやる気は、忙しい週が来た途端に冷めてしまいがちです。',
      },
      {
        en: 'Instead, spending just five minutes every single day builds a habit your brain expects.',
        ja: 'その代わりに毎日たった5分だけ続けると、脳が「当たり前の習慣」として認識するようになります。',
      },
      {
        en: 'You may barely notice progress in one week, but three months later the change feels huge.',
        ja: '1週間ではほとんど成長を感じなくても、3か月後には驚くほど大きな変化に気づきます。',
      },
      {
        en: 'Showing up gently every day always outperforms perfection.',
        ja: '毎日ゆるやかに続けることは、完璧主義に必ず勝ります。',
      },
    ],
    keyExpressions: [
      { word: 'it is tempting to 〜', meaningJa: 'つい〜したくなる' },
      { word: 'hectic week', meaningJa: '目が回るほど忙しい週' },
      { word: 'show up', meaningJa: '（休まず）続ける・顔を出す' },
    ],
    listeningTipJa:
      'it is tempting to は「イッ(ツ) テンプティング トゥ」、as soon as は「アズ スーナズ」と一息で読まれます。文のまとまり（チャンク）で聴く練習に最適です。',
    createdAt: 1735500008000,
    isCustom: false,
    usedAi: false,
  },
  {
    id: 'read-tech-ai-assistant',
    titleEn: 'Designing Calm Technology',
    titleJa: '心をざわつかせないテクノロジーの設計',
    topic: 'tech',
    level: 'intermediate',
    style: 'article',
    sentences: [
      {
        en: 'We often judge new digital tools by how many features and alerts they can pack onto one screen.',
        ja: '私たちはつい、1つの画面にどれだけ多くの機能や通知を詰め込めるかで新しいデジタルツールを評価しがちです。',
      },
      {
        en: 'Yet some of the most thoughtful products follow a quieter idea called calm technology.',
        ja: 'しかし、本当に気が利いた製品の中には「カーム・テクノロジー（穏やかな技術）」という静かな思想に従うものがあります。',
      },
      {
        en: 'Instead of demanding constant attention, calm tools stay in the background until you truly need them.',
        ja: '常に注意を引こうとするのではなく、本当に必要なときまでそっと裏方に控えているのです。',
      },
      {
        en: 'When software respects our focus, we accomplish more with far less mental fatigue.',
        ja: 'ソフトウェアが私たちの集中力を尊重してくれると、心の疲れをずっと減らしながら多くの成果を出せます。',
      },
      {
        en: 'The smartest innovation is often the one that gives back your peace of mind.',
        ja: '最も賢いイノベーションとは、私たちの心の平穏を取り戻してくれるものなのかもしれません。',
      },
    ],
    keyExpressions: [
      { word: 'pack onto 〜', meaningJa: '〜に詰め込む' },
      { word: 'stay in the background', meaningJa: '裏方に控える・主張しすぎない' },
      { word: 'peace of mind', meaningJa: '心の平穏・安心感' },
    ],
    listeningTipJa:
      '中級レベルらしく長い主語・従属節が登場します。Instead of 〜 や When 〜 の前半で一度意味を区切って聴くと、返り読みせずに理解できます。',
    createdAt: 1735500009000,
    isCustom: false,
    usedAi: false,
  },
  {
    id: 'read-work-feedback',
    titleEn: 'Asking One Better Question in Meetings',
    titleJa: '会議でたった1つの良い質問をする力',
    topic: 'work',
    level: 'intermediate',
    style: 'essay',
    sentences: [
      {
        en: 'In international meetings, non-native speakers often feel pressured to deliver long, polished speeches.',
        ja: '英語の会議では、ノンネイティブほど長くて完璧なスピーチをしなければとプレッシャーを感じがちです。',
      },
      {
        en: 'In reality, one clear question can move a discussion forward more effectively than a five-minute talk.',
        ja: '実際のところ、たった1つの明快な質問の方が、5分間の説明よりも議論を前に進めることがあります。',
      },
      {
        en: 'Asking "What is our main goal for this quarter?" gently aligns everyone around the same priority.',
        ja: '「今四半期の一番のゴールは何でしょうか？」と聞くだけで、全員の意識が同じ優先事項に自然と揃います。',
      },
      {
        en: 'Listening closely also reveals subtle concerns that louder voices might overlook.',
        ja: 'また、じっくり耳を傾けることで、声の大きい人が見落としがちな繊細な懸念にも気づけます。',
      },
      {
        en: 'Thoughtful clarity always leaves a stronger impression than rapid fluency.',
        ja: '早口の流暢さよりも、考え抜かれた明快さの方が常に強い印象を残します。',
      },
    ],
    keyExpressions: [
      { word: 'move a discussion forward', meaningJa: '議論を前に進める' },
      { word: 'align everyone around 〜', meaningJa: '全員の認識を〜に揃える' },
      { word: 'subtle concerns', meaningJa: '微妙な懸念・細かな不安' },
    ],
    listeningTipJa:
      'In reality や In international のような前置詞句は速く軽く読まれます。質問文のイントネーション（疑問詞で始まるので文末は下がる）も確認してみましょう。',
    createdAt: 1735500010000,
    isCustom: false,
    usedAi: false,
  },
  {
    id: 'read-travel-cafe-london',
    titleEn: 'Rainy Afternoon in a London Bookshop',
    titleJa: 'ロンドンの本屋で過ごした雨の午後',
    topic: 'travel',
    level: 'intermediate',
    style: 'story',
    sentences: [
      {
        en: 'A sudden shower caught me without an umbrella while wandering near Soho in London.',
        ja: 'ロンドンのソーホー付近を散策していたとき、傘も持たずに急なにわか雨に降られました。',
      },
      {
        en: 'I ducked into an independent bookshop where wooden shelves reached all the way to the ceiling.',
        ja: '天井まで届く木製の本棚が並ぶ、小さな独立系書店に駆け込みました。',
      },
      {
        en: 'Upstairs, a tiny cafe served Earl Grey tea alongside handwritten staff recommendations.',
        ja: '2階の小さなカフェでは、店員さんの手書きのおすすめカードと一緒にアールグレイ紅茶が出されていました。',
      },
      {
        en: 'I ended up reading two chapters of a travel essay while raindrops tapped softly against the glass.',
        ja: '窓ガラスを優しく叩く雨粒の音を聴きながら、気づけば旅行エッセイを2章も読み進めていました。',
      },
      {
        en: 'By the time the sky cleared, that unplanned shelter had become my favorite spot in the city.',
        ja: '空が晴れる頃には、その予定外の雨宿り先が街で一番お気に入りの場所になっていました。',
      },
    ],
    keyExpressions: [
      { word: 'duck into 〜', meaningJa: '〜にひょいと駆け込む' },
      { word: 'end up 〜ing', meaningJa: '結局〜することになる' },
      { word: 'by the time 〜', meaningJa: '〜する頃には' },
    ],
    listeningTipJa:
      'イギリス英語アクセント（設定で en-GB）に切り替えて聴くと、ロンドンの雰囲気が一気に増してリスニングの幅が広がります！',
    createdAt: 1735500011000,
    isCustom: false,
    usedAi: false,
  },
  {
    id: 'read-daily-phonefree',
    titleEn: 'My Quiet Sunday Morning Experiment',
    titleJa: 'スマホを見ない日曜の朝の実験',
    topic: 'daily',
    level: 'intermediate',
    style: 'diary',
    sentences: [
      {
        en: 'For the past month, I have tried keeping my phone in another room for the first hour every Sunday.',
        ja: 'この1か月間、毎週日曜日の朝いちばんの1時間はスマホを別の部屋に置くようにしてみました。',
      },
      {
        en: 'Without news feeds and messages competing for my attention, the morning feels twice as long.',
        ja: 'ニュースや通知に注意を奪われないだけで、朝の時間が2倍にも長く感じられます。',
      },
      {
        en: 'I brew coffee slowly, water my balcony plants, and open the window to listen to the street waking up.',
        ja: 'ゆっくりコーヒーを淹れ、ベランダの植物に水をやり、窓を開けて街が目覚める音に耳を澄ませます。',
      },
      {
        en: 'Surprisingly, nothing urgent ever falls apart during those sixty offline minutes.',
        ja: '驚くことに、オフラインの60分間で急ぎの何かが困ったことになったことは一度もありません。',
      },
      {
        en: 'Protecting one unhurried hour a week has quietly transformed how I start Monday.',
        ja: '週に1時間だけ急がない時間を守ることで、月曜日の迎え方まで静かに変わりました。',
      },
    ],
    keyExpressions: [
      { word: 'compete for attention', meaningJa: '注意を引こうと競い合う' },
      { word: 'fall apart', meaningJa: '崩れる・ダメになる' },
      { word: 'unhurried', meaningJa: 'せかせかしない・ゆったりした' },
    ],
    listeningTipJa:
      'brew coffee slowly, water my balcony plants, and open... の3連リズム（A, B, and C）の抑揚に注目して聴いてみましょう。',
    createdAt: 1735500012000,
    isCustom: false,
    usedAi: false,
  },
];
