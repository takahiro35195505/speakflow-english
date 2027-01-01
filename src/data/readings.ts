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
 * Each passage is carefully crafted to sit right around 375–460 characters (~66–77 words)
 * with sentence-level Japanese translations and clear grammar explanations.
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
        grammarJa:
          '習慣を表すので現在形（stop by）を使います。「near the station」が後ろから「a small coffee shop」を説明しています。',
      },
      {
        en: 'The barista always greets me with a warm smile and asks how my week is going.',
        ja: 'バリスタさんはいつも温かい笑顔で挨拶してくれて、今週の調子を聞いてくれます。',
        grammarJa:
          '主語（The barista）に動詞が2つ（greets ... and asks ...）繋がっています。「how my week is going」は間接疑問文なので、is my week ではなく「主語＋動詞」の語順になります。',
      },
      {
        en: 'While I wait for my iced latte, I listen to a short English clip on my phone.',
        ja: 'アイスラテを待っている間、スマホで短い英語の音声を聴きます。',
        grammarJa:
          '「While + S + V（〜している間）」で前半の状況を先に示しています。「wait for 〜」「listen to 〜」は前置詞とセットで覚える定番表現です。',
      },
      {
        en: 'Even five quiet minutes like this help me feel calm and ready for a busy day.',
        ja: 'こんな静かな5分間があるだけでも、気持ちが落ち着いて忙しい一日に備えられます。',
        grammarJa:
          '「help + 人 + 動詞の原形（feel）」で「人が〜するのを助ける」という形です。like this（このような）が後ろから minutes を修飾しています。',
      },
      {
        en: 'Small daily habits often make the biggest difference in our lives.',
        ja: '毎日の小さな習慣が、私たちの人生に一番大きな違いを生むことが多いものです。',
        grammarJa:
          '「the biggest（最上級）」を make a difference（違いを生む）に組み込んだ表現。頻度副詞 often は一般動詞 make の前に置きます。',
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
        grammarJa:
          '過去の出来事なので took / got off と過去形で揃えています。「during + 名詞（a solo trip）」は「〜の期間中に」を表します。',
      },
      {
        en: 'At first, I felt a little nervous because the streets looked completely unfamiliar.',
        ja: '最初は見知らぬ通りばかりで、少し不安になりました。',
        grammarJa:
          '「feel + 形容詞（nervous）」で「〜と感じる」、「look + 形容詞（unfamiliar）」で「〜に見える」。because 以下が理由のカタマリです。',
      },
      {
        en: 'Then I noticed a tiny bakery with fresh bread cooling right by the open window.',
        ja: 'すると、開いた窓のすぐそばで焼きたてパンが冷まされている小さなパン屋さんに気づきました。',
        grammarJa:
          '「with + 名詞（fresh bread）+ 〜ing（cooling）」は付帯状況で「焼きたてパンが冷まされている状態で」という情景を足す便利な形です。',
      },
      {
        en: 'I bought a warm cinnamon roll and chatted with the friendly owner for ten minutes.',
        ja: '温かいシナモンロールを買って、気さくな店主さんと10分ほどおしゃべりしました。',
        grammarJa:
          '「chat with 人（〜とおしゃべりする）」と「for + 時間の長さ（for ten minutes＝10分間）」の組み合わせです。',
      },
      {
        en: 'Sometimes getting lost leads to the best memories of a journey.',
        ja: '道に迷うことが、旅の一番すてきな思い出につながることもありますね。',
        grammarJa:
          '動名詞「getting lost（道に迷うこと）」が文の主語になっているため、動詞は三人称単数の leads になります。',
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
        grammarJa:
          '「Before + S + V（〜する前に）」が時間のかたまり。each evening（毎晩）と現在形（close / write down）で日課を表しています。',
      },
      {
        en: 'First, I note one thing I finished today, even if it was a tiny task.',
        ja: '1つ目は、たとえ小さな作業でも、今日やり終えたことを1つ書きます。',
        grammarJa:
          '「one thing (that) I finished today」は関係代名詞 that の省略で「今日終えた1つのこと」。「even if 〜」は「たとえ〜だとしても」です。',
      },
      {
        en: 'Next, I list the single most important priority waiting for tomorrow morning.',
        ja: '次に、明日の朝に待っている一番大事な優先事項を1つだけ挙げます。',
        grammarJa:
          '現在分詞「waiting for tomorrow morning」が後ろから priority を説明（「明日の朝を待っている優先事項」）。the single most 〜 で「たった1つの最重要の〜」と強調しています。',
      },
      {
        en: 'Finally, I jot down one quick reminder so nothing stays stuck in my head overnight.',
        ja: '最後に簡単な備忘録を書き留め、一晩中頭の中に仕事が残らないようにします。',
        grammarJa:
          '「so (that) + S + V」で「〜するように（目的）」を表します。「stay + 形容詞/過去分詞（stuck）」で「〜の状態のままでいる」という意味になります。',
      },
      {
        en: 'This simple routine saves energy and keeps my mornings focused.',
        ja: 'このシンプルな習慣のおかげで消耗が減り、朝から集中できるようになりました。',
        grammarJa:
          '「keep + O（my mornings）+ C（focused）」で「OをCの状態に保つ」という第5文型。無生物主語（This simple routine）を使うと英語らしいすっきりした文になります。',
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
        grammarJa:
          '「struggle to + 動詞（〜するのに苦労する）」が骨格。「to speak English」は不定詞の形容詞的用法で、直前の quiet time を修飾しています。',
      },
      {
        en: 'Modern smartphones and wireless earbuds offer a practical solution for commuting.',
        ja: '今のスマホとワイヤレスイヤホンは、通勤時間を使った現実的な解決策を与えてくれます。',
        grammarJa:
          'A and B の複数主語なので動詞は offer。前置詞 for の後ろなので動詞 commute は動名詞 commuting になっています。',
      },
      {
        en: 'By listening to short, level-matched passages on the train, your ears adapt to natural rhythm.',
        ja: '電車の中でレベルに合った短い文章を聴くことで、耳が自然な英語のリズムに慣れていきます。',
        grammarJa:
          '「By + 〜ing（〜することによって）」で手段を表します。「level-matched」は「レベルに合わされた」という意味の複合形容詞です。',
      },
      {
        en: 'You do not need to say a single word out loud to build strong comprehension skills.',
        ja: '高い理解力を育てるために、ひとことも声に出す必要はありません。',
        grammarJa:
          '「do not need to 〜（〜する必要はない）」。後ろの「to build 〜」は「〜するために（不定詞の副詞的用法・目的）」です。',
      },
      {
        en: 'Consistent silent input prepares your brain to speak smoothly later.',
        ja: '声を出さないインプットを続けることが、あとでスムーズに話すための脳の準備になります。',
        grammarJa:
          '「prepare + O（your brain）+ to V（to speak）」で「Oが〜する準備を整える」という構造です。',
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
        grammarJa:
          '「not always（いつも〜とは限らない）」は部分否定の定番表現です。主語は another cup（単数）なので be 動詞は is になります。',
      },
      {
        en: 'Stepping outside for a brisk ten-minute walk quickly wakes up both your body and mind.',
        ja: '外に出て10分ほど軽快に歩くだけで、体も頭もあっという間に目覚めます。',
        grammarJa:
          '動名詞「Stepping outside 〜」が主語なので動詞は単数扱いの wakes up。「both A and B（AもBも両方）」が目的語です。',
      },
      {
        en: 'Fresh air and natural daylight help reduce stress and clear away mental fog.',
        ja: '新鮮な空気と自然光はストレスを和らげ、頭のモヤをすっきり晴らしてくれます。',
        grammarJa:
          '「help + 動詞の原形（reduce ... and clear away ...）」で「〜するのを助ける」。help の後ろの to は会話・記事とも省略されることが多いです。',
      },
      {
        en: 'Many creative thinkers say their best ideas arrive while walking without checking emails.',
        ja: '多くのクリエイティブな人たちも、メールを見ずに歩いている時に一番良いアイデアが浮かぶと言います。',
        grammarJa:
          '「say (that) their best ideas arrive」で that 節の省略。「while walking」は while they are walking の省略形、「without + 〜ing」は「〜せずに」です。',
      },
      {
        en: 'Next time you feel stuck, try taking a short walk around the block.',
        ja: '次に行き詰まったら、近所をぐるっと少し歩いてみてください。',
        grammarJa:
          '「Next time + S + V」は接続詞のように「次に〜する時は」と使います。「try + 〜ing（試しに〜してみる）」は提案の定番です。',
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
        grammarJa:
          '動名詞「Watching foreign films」が主語。「way to learn（学ぶ方法）」の後ろで、関係代名詞「that textbooks rarely teach」が real expressions を説明しています。',
      },
      {
        en: 'However, trying to catch every single line on the first watch can quickly feel exhausting.',
        ja: 'けれど、1回目から一言一句すべて聞き取ろうとすると、すぐに疲れてしまいます。',
        grammarJa:
          '主語が「trying to catch 〜（聞き取ろうとすること）」と長めですが、助動詞 can を見つければ「ここまでが主語！」と見抜けます。「feel exhausting（疲れさせる感じがする）」にも注目。',
      },
      {
        en: 'A smarter trick is to enjoy your favorite scene once with Japanese subtitles to grasp the mood.',
        ja: 'もっと賢いコツは、まず日本語字幕で好きなシーンを楽しんで雰囲気をつかむことです。',
        grammarJa:
          '「is to enjoy 〜（〜することです）」が不定詞の名詞的用法。文末の「to grasp the mood」は「雰囲気をつかむために（目的）」を表します。',
      },
      {
        en: 'Then replay just two minutes with English captions and notice how actors connect words.',
        ja: 'そのあと2分間だけ英語字幕で再生し、俳優が単語をどう繋げて話すかに注目します。',
        grammarJa:
          '命令文（replay ... and notice ...）で読者に手順をアドバイスしています。「how actors connect words」は間接疑問文（どうやって繋げるか）です。',
      },
      {
        en: 'Short, focused scenes stick in your memory far better than long study sessions.',
        ja: '短くて集中したシーンの方が、長時間の勉強よりずっと記憶に残ります。',
        grammarJa:
          '比較級「better than 〜」の前に「far」を置くことで「ずっと良い（比較級の強調）」を表しています。',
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
        grammarJa:
          '「nothing beats + 名詞/動名詞（sitting ...）」は「〜に勝るものはない＝〜が一番最高だ」という超定番の決まり文句です。',
      },
      {
        en: 'I love watching the chef lift the steaming noodles and pour the rich broth with care.',
        ja: '店主さんが湯気の立つ麺を湯切りして、コクのあるスープを丁寧に注ぐ姿を見るのが大好きです。',
        grammarJa:
          '知覚動詞「watch + 人（the chef）+ 動詞の原形（lift ... and pour ...）」で「人が〜するのを見る」という形。2つの動作が and で並んでいます。',
      },
      {
        en: 'My favorite topping is a soft-boiled egg with a bright golden yolk in the center.',
        ja: 'お気に入りのトッピングは、真ん中が鮮やかな黄金色の半熟味玉です。',
        grammarJa:
          '「with + 名詞」で「〜が付いた・〜が入った」と特徴を後ろから足しています。「soft-boiled」は過去分詞を使った形容詞（半熟に茹でられた）です。',
      },
      {
        en: 'By the last sip of soup, all the stress from work seems to melt away.',
        ja: 'スープの最後の一口を飲み干す頃には、仕事のストレスもすっかり溶けて消えている気がします。',
        grammarJa:
          '「By + 時点（〜する頃までには）」と「seem to + 動詞（〜するように思える）」の組み合わせ。stress は不可算名詞なので動詞は seems です。',
      },
      {
        en: 'Good comfort food always has a quiet way of lifting our spirits.',
        ja: 'おいしいソウルフードは、いつも静かに私たちの気持ちを上向きにしてくれます。',
        grammarJa:
          '「a way of + 〜ing（〜する方法・力）」という構造。前置詞 of の後ろなので lift は動名詞 lifting になっています。',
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
        grammarJa:
          '「Whenever + S + V（〜する時はいつでも）」＋形式主語「it is tempting to V（〜したくなるものだ）」。the very first で「まさに最初の」と強調しています。',
      },
      {
        en: 'Yet big bursts of motivation usually fade as soon as a hectic week hits.',
        ja: 'けれど、一気に燃え上がるやる気は、忙しい週が来た途端に冷めてしまいがちです。',
        grammarJa:
          '文頭の Yet は「しかしながら（But より少し文章的）」。「as soon as + S + V」は「〜するとすぐに」を表す接続詞のかたまりです。',
      },
      {
        en: 'Instead, spending just five minutes every single day builds a habit your brain expects.',
        ja: 'その代わりに毎日たった5分だけ続けると、脳が「当たり前の習慣」として認識するようになります。',
        grammarJa:
          '動名詞「spending just five minutes 〜」が主語なので動詞は builds。「a habit (that) your brain expects」は目的格の関係代名詞 that が省略されています。',
      },
      {
        en: 'You may barely notice progress in one week, but three months later the change feels huge.',
        ja: '1週間ではほとんど成長を感じなくても、3か月後には驚くほど大きな変化に気づきます。',
        grammarJa:
          '「barely（ほとんど〜ない）」は否定語に近い働きをする副詞。助動詞 may（〜かもしれない）と合わせて柔らかい断定にしています。',
      },
      {
        en: 'Showing up gently every day always outperforms perfection.',
        ja: '毎日ゆるやかに続けることは、完璧主義に必ず勝ります。',
        grammarJa:
          '動名詞「Showing up gently every day（毎日穏やかに顔を出すこと＝続けること）」が主語、動詞が outperforms（〜を上回る）のシンプルな SVO 構造です。',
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
        grammarJa:
          '「judge A by B（AをBで判断する）」の B に間接疑問文「how many features and alerts they can pack ...」が入った構造です。',
      },
      {
        en: 'Yet some of the most thoughtful products follow a quieter idea called calm technology.',
        ja: 'しかし、本当に気が利いた製品の中には「カーム・テクノロジー（穏やかな技術）」という静かな思想に従うものがあります。',
        grammarJa:
          '「some of the + 最上級 + 複数名詞」で「最も〜な製品の一部」。過去分詞「called calm technology」が後ろから a quieter idea を修飾しています。',
      },
      {
        en: 'Instead of demanding constant attention, calm tools stay in the background until you truly need them.',
        ja: '常に注意を引こうとするのではなく、本当に必要なときまでそっと裏方に控えているのです。',
        grammarJa:
          '「Instead of + 〜ing（〜する代わりに）」で対比を作り、後ろに「until + S + V（〜するまでずっと）」を繋いでいます。',
      },
      {
        en: 'When software respects our focus, we accomplish more with far less mental fatigue.',
        ja: 'ソフトウェアが私たちの集中力を尊重してくれると、心の疲れをずっと減らしながら多くの成果を出せます。',
        grammarJa:
          'fatigue（疲労）は不可算名詞なので fewer ではなく「less」を使い、さらに「far（ずっと）」で比較級を強調しています。',
      },
      {
        en: 'The smartest innovation is often the one that gives back your peace of mind.',
        ja: '最も賢いイノベーションとは、私たちの心の平穏を取り戻してくれるものなのかもしれません。',
        grammarJa:
          '「the one」は前の innovation の言い換え。関係代名詞「that gives back 〜」が the one の中身を具体的に説明しています。',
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
        grammarJa:
          '「feel pressured to + 動詞（〜しなければとプレッシャーを感じる）」が核。pressured も polished（洗練された）も過去分詞の形容詞用法です。',
      },
      {
        en: 'In reality, one clear question can move a discussion forward more effectively than a five-minute talk.',
        ja: '実際のところ、たった1つの明快な質問の方が、5分間の説明よりも議論を前に進めることがあります。',
        grammarJa:
          '「move O forward（Oを前に進める）」＋副詞の比較級「more effectively than 〜」。five-minute はハイフンで繋ぐ形容詞なので minutes と複数形になりません。',
      },
      {
        en: 'Asking "What is our main goal for this quarter?" gently aligns everyone around the same priority.',
        ja: '「今四半期の一番のゴールは何でしょうか？」と聞くだけで、全員の意識が同じ優先事項に自然と揃います。',
        grammarJa:
          'セリフ全体を動名詞「Asking "..."」でくるんで主語にしており、動詞は単数扱いの aligns。「align A around B」で「AをBの周りに揃える」です。',
      },
      {
        en: 'Listening closely also reveals subtle concerns that louder voices might overlook.',
        ja: 'また、じっくり耳を傾けることで、声の大きい人が見落としがちな繊細な懸念にも気づけます。',
        grammarJa:
          '関係代名詞「that louder voices might overlook」が subtle concerns を修飾。助動詞 might で「見落とすかもしれない」と控えめに述べています。',
      },
      {
        en: 'Thoughtful clarity always leaves a stronger impression than rapid fluency.',
        ja: '早口の流暢さよりも、考え抜かれた明快さの方が常に強い印象を残します。',
        grammarJa:
          '「leave an impression（印象を残す）」に比較級 stronger ... than を組み合わせた簡潔な対比構文です。',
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
        grammarJa:
          '「雨（A sudden shower）が私を捕まえた（caught me）」という無生物主語。「while wandering」は while I was wandering の主語・be動詞が省略された分詞構文です。',
      },
      {
        en: 'I ducked into an independent bookshop where wooden shelves reached all the way to the ceiling.',
        ja: '天井まで届く木製の本棚が並ぶ、小さな独立系書店に駆け込みました。',
        grammarJa:
          '関係副詞「where」が後ろから bookshop の中の様子を説明しています。「all the way to 〜（〜までずっと）」で高さを強調しています。',
      },
      {
        en: 'Upstairs, a tiny cafe served Earl Grey tea alongside handwritten staff recommendations.',
        ja: '2階の小さなカフェでは、店員さんの手書きのおすすめカードと一緒にアールグレイ紅茶が出されていました。',
        grammarJa:
          '「alongside 〜」は「〜と並んで・〜と一緒に」という前置詞。文頭の副詞 Upstairs（2階では）で場面を切り替えています。',
      },
      {
        en: 'I ended up reading two chapters of a travel essay while raindrops tapped softly against the glass.',
        ja: '窓ガラスを優しく叩く雨粒の音を聴きながら、気づけば旅行エッセイを2章も読み進めていました。',
        grammarJa:
          '「end up + 〜ing（結局〜することになる）」は予定外の展開にぴったり。前置詞 against は「（ガラスに）当たって」という接触を表します。',
      },
      {
        en: 'By the time the sky cleared, that unplanned shelter had become my favorite spot in the city.',
        ja: '空が晴れる頃には、その予定外の雨宿り先が街で一番お気に入りの場所になっていました。',
        grammarJa:
          '「By the time + 過去形（〜する頃には）」＋「過去完了形（had become）」で、「晴れた時点よりも前にもうお気に入りになっていた」という時間差を表しています。',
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
        grammarJa:
          '「For the past month（この1か月間）」と現在完了形（have tried）で最近ずっと続けていることを表現。「try + keeping（試しに置き続けてみる）」がポイントです。',
      },
      {
        en: 'Without news feeds and messages competing for my attention, the morning feels twice as long.',
        ja: 'ニュースや通知に注意を奪われないだけで、朝の時間が2倍にも長く感じられます。',
        grammarJa:
          '「Without + 名詞 + 〜ing（〜が…することなしに）」という付帯状況。「twice as long（2倍の長さ）」は倍数表現の定番です。',
      },
      {
        en: 'I brew coffee slowly, water my balcony plants, and open the window to listen to the street waking up.',
        ja: 'ゆっくりコーヒーを淹れ、ベランダの植物に水をやり、窓を開けて街が目覚める音に耳を澄ませます。',
        grammarJa:
          '動詞が3つ（brew ..., water ..., and open ...）並列。「listen to + O（the street）+ 〜ing（waking up）」で「街が目覚めていく音を聴く」という知覚構文です。',
      },
      {
        en: 'Surprisingly, nothing urgent ever falls apart during those sixty offline minutes.',
        ja: '驚くことに、オフラインの60分間で急ぎの何かが困ったことになったことは一度もありません。',
        grammarJa:
          '「nothing + 形容詞（urgent）」のように、-thing で終わる語は形容詞を後ろに置きます。nothing ... ever で「一度も〜ない」と強調しています。',
      },
      {
        en: 'Protecting one unhurried hour a week has quietly transformed how I start Monday.',
        ja: '週に1時間だけ急がない時間を守ることで、月曜日の迎え方まで静かに変わりました。',
        grammarJa:
          '動名詞「Protecting one unhurried hour a week」が主語なので現在完了は has transformed。目的語に間接疑問文「how I start Monday（月曜日の始め方）」が来ています。',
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
