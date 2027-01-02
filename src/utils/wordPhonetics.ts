import type { WordPronunciationGuide } from '../types';

interface CuratedWordEntry {
  ipa: string;
  katakana: string;
  howToPronounceJa: string;
  mouthTipJa: string;
  commonMistakeJa?: string;
}

const CURATED_WORDS: Record<string, CuratedWordEntry> = {
  could: {
    ipa: '/kʊd/',
    katakana: 'クッ(ド)',
    howToPronounceJa: '「クッド」と強く言わず、短く「クッ」と軽く発音します。',
    mouthTipJa: '唇を少し丸めて短い「ウ」を出し、語尾の d は舌先を上の歯茎に軽く当てて止めます（l は発音しません）。',
    commonMistakeJa: 'スペルの「l」を読んで「クルド」と言ってしまうと認識されにくくなります。',
  },
  would: {
    ipa: '/wʊd/',
    katakana: 'ウッ(ド)',
    howToPronounceJa: '唇をすぼめた「ウ」から短く「ウッ」と発音します。l は読みません。',
    mouthTipJa: '最初に唇を小さく突き出して w の音を作り、語尾の d は軽く息を止めるだけでOKです。',
  },
  should: {
    ipa: '/ʃʊd/',
    katakana: 'シュッ(ド)',
    howToPronounceJa: '「シュッド」ではなく、短く「シュッ」と一息で言います（l は無音）。',
    mouthTipJa: '唇を軽く前に突き出して「シ」の息を出し、d で軽く止めます。',
  },
  latte: {
    ipa: '/ˈlɑːteɪ/',
    katakana: 'ラーテイ',
    howToPronounceJa: '最初の「ラー」を強く伸ばし、後半は「テイ」と軽く抜きます。',
    mouthTipJa: 'L は舌先を上の歯の裏の歯茎にしっかり押し当ててから離し、口を大きく開けて「アー」と出します。',
    commonMistakeJa: '日本語の平坦な「ラテ」だと英語音声認識で別単語になりやすいです。',
  },
  cappuccino: {
    ipa: '/ˌkæpəˈtʃiːnoʊ/',
    katakana: 'キャパチーノウ',
    howToPronounceJa: '「チー」に一番強いアクセントを置き、語尾は「ノウ」と少し丸めます。',
    mouthTipJa: '最初の ca は「カ」より明るい「キャ」に近く、ppu は弱く短く「パ」にします。',
  },
  croissant: {
    ipa: '/krəˈsɑːnt/',
    katakana: 'クロサーン(ト)',
    howToPronounceJa: '後半の「サーン」を強く長く発音します。',
    mouthTipJa: 'cr は舌先をどこにも付けずに奥に引いて R を出し、語尾の t は弱く止めるか軽く出します。',
  },
  water: {
    ipa: '/ˈwɔːtər/',
    katakana: 'ウォーラー / ウォーター',
    howToPronounceJa: 'アメリカ英語では t が柔らかいラ行（フラップT）になり「ウォーラー」に近く聞こえます。',
    mouthTipJa: 'w は唇を丸くすぼめてから開き、最後の r は舌先を奥に引いてどこにも付けずに終わります。',
    commonMistakeJa: '「ウォーター」と語尾を伸ばしすぎると通じにくく、語尾の R を軽く巻くのがポイントです。',
  },
  please: {
    ipa: '/pliːz/',
    katakana: 'プリーズ',
    howToPronounceJa: '「プ」と「リー」を分けずに一息で「プリーズ」、語尾は濁る「ズ」にします。',
    mouthTipJa: '唇を閉じて p の息を弾く瞬間に、舌先を上の歯茎に当てて L の準備をしておきます。',
  },
  really: {
    ipa: '/ˈrɪəli/',
    katakana: 'リアリー',
    howToPronounceJa: '最初に強勢を置き、「リア・リー」と滑らかに繋げます。',
    mouthTipJa: '最初の R は舌を奥に引いてどこにも付けず、後半の L は舌先を上の歯茎にしっかり当てます（R→Lの切り替えが命）。',
  },
  actually: {
    ipa: '/ˈæktʃuəli/',
    katakana: 'アクチュアリー',
    howToPronounceJa: '最初の「ア」を強く、真ん中は「チュ」と軽く繋ぎます。',
    mouthTipJa: 'a は口を横に広げた「エ」と「ア」の中間音。語尾の ly は舌を歯茎に当てて「リー」と流します。',
  },
  probably: {
    ipa: '/ˈprɑːbəbli/',
    katakana: 'プロバブリー',
    howToPronounceJa: '最初の「プロ」を強く発音し、後ろは軽くリズムよく流します。',
    mouthTipJa: 'p を弾きながら舌を奥へ引いて R を出し、語尾の bly は「ブリー」と L を丁寧に当てます。',
  },
  recommend: {
    ipa: '/ˌrɛkəˈmɛnd/',
    katakana: 'レコメンド',
    howToPronounceJa: '「メ」に一番強いアクセントを置きます（レコ「メン」ド）。',
    mouthTipJa: '最初の R は舌を丸めて「ウ」の口から始め、語尾の nd は鼻に抜ける n のあと軽く d で止めます。',
  },
  reservation: {
    ipa: '/ˌrɛzərˈveɪʃən/',
    katakana: 'レザヴェイション',
    howToPronounceJa: '「ヴェイ」を一番強く長く発音します（レザ「ヴェイ」ション）。',
    mouthTipJa: 'R は舌を付けずに奥へ引き、v は上の前歯で下唇を軽く噛んで振動させます。語尾 tion は弱く「シュン」。',
  },
  restaurant: {
    ipa: '/ˈrɛstərɑːnt/',
    katakana: 'レストラン(ト)',
    howToPronounceJa: '「レス」に強勢を置き、全体を2〜3拍でコンパクトに発音します。',
    mouthTipJa: '最初の R は唇を少し丸めて舌を奥に引き、真ん中の tau はほとんど飛ばして「レストラント」と短く言います。',
  },
  receipt: {
    ipa: '/rɪˈsiːt/',
    katakana: 'リシート',
    howToPronounceJa: 'p は発音しません！「シー」を強く伸ばして「リシート」と言います。',
    mouthTipJa: '最初の R を舌を付けずに発音し、「シー」は口角を横に引いて長めに伸ばします。',
    commonMistakeJa: 'スペルの p を読んで「リシープト」と言ってしまうのが一番多いミスです。',
  },
  schedule: {
    ipa: '/ˈskɛdʒuːl/',
    katakana: 'スケジュー(ル)',
    howToPronounceJa: '「スケ」を強く、後半は「ジュウ」と滑らかに繋げます（英英語ではシェジュール）。',
    mouthTipJa: '語尾の l は「ル」と母音を足さず、舌先を上の歯茎に当てて「ウ」寄りの暗い L で終わります。',
  },
  available: {
    ipa: '/əˈveɪləbəl/',
    katakana: 'アヴェイラボゥ',
    howToPronounceJa: '「ヴェイ」に強いアクセントを置き、語尾は「ボゥ」と柔らかく終わります。',
    mouthTipJa: 'v は上の前歯を下唇に当ててしっかり振動させ、ble は「ブル」ではなく暗い L の「ボゥ」にします。',
  },
  comfortable: {
    ipa: '/ˈkʌmftərbəl/',
    katakana: 'カムフタボゥ',
    howToPronounceJa: '「コンフォータブル」ではなく3拍で「カム・フ・タボゥ」と短く言います。',
    mouthTipJa: '最初の「カム」を強く、f は上の前歯を下唇に当てて軽く息を出し、語尾は「ボゥ」と抜きます。',
    commonMistakeJa: 'スペル通りに「コンフォータブル」と4〜5拍で読むと認識されにくくなります。',
  },
  aisle: {
    ipa: '/aɪl/',
    katakana: 'アイル',
    howToPronounceJa: 's は発音せず、「アイル（I’ll と同じ音）」と発音します。',
    mouthTipJa: '「アイ」と大きく開けてから、最後に舌先を上の歯茎に当てて暗い L で終わります。',
    commonMistakeJa: 'スペルの s を読んで「アイスル」と言ってしまうと通じません。',
  },
  through: {
    ipa: '/θruː/',
    katakana: 'スルー',
    howToPronounceJa: 'gh は発音せず、th + r + 長いウー で「スルー」と一息で言います。',
    mouthTipJa: 'まず舌先を上の前歯に軽く当てて息を出し（th）、そのまま素早く舌を奥に引いて（r）唇を丸めて「ウー」と伸ばします。',
  },
  thought: {
    ipa: '/θɔːt/',
    katakana: 'ソート',
    howToPronounceJa: 'gh は無音です。th の息のあと「オー」と伸ばして t で止めます。',
    mouthTipJa: '舌先を上の前歯に軽く挟んで息を出し、口を縦に開けて「オー」、最後に t を軽く止めます。',
  },
  three: {
    ipa: '/θriː/',
    katakana: 'スリー',
    howToPronounceJa: 'th から r へ一気に滑らせる音です。',
    mouthTipJa: '舌先を上下の前歯で軽く挟んで息を出し（th）、すぐ舌を奥へ引いてどこにも付けず「リー」と伸ばします。',
    commonMistakeJa: '舌を挟まずに「スリー（S）」と言うと free や see と混同されやすいです。',
  },
  thanks: {
    ipa: '/θæŋks/',
    katakana: 'サンクス',
    howToPronounceJa: 'th の息から明るい「ア（æ）」を出し、語尾の ks をはっきり鳴らします。',
    mouthTipJa: '舌先を上の前歯に軽く当てて無音の息を出し、口を横に広げて「ア」に近い音を出します。',
  },
  this: {
    ipa: '/ðɪs/',
    katakana: 'ズィス',
    howToPronounceJa: '「ディス」ではなく、濁る th（ð）で「ズィス」と軽く発音します。',
    mouthTipJa: '舌先を上の前歯の裏〜先端に軽く当て、喉を震わせて息を漏らしながら始めます。',
  },
  that: {
    ipa: '/ðæt/',
    katakana: 'ザッ(ト)',
    howToPronounceJa: '濁る th から始まり、語尾の t は強く弾かず息を止めるだけでOK。',
    mouthTipJa: '舌先を上の前歯に軽く当てて喉を震わせ、口を横に開けて「ア（æ）」を出します。',
  },
  there: {
    ipa: '/ðɛr/',
    katakana: 'ゼア',
    howToPronounceJa: '濁る th のあと、語尾の R を軽く奥へ引いて終わります。',
    mouthTipJa: '舌先を前歯に軽く当てて喉を震わせ（ð）、最後に舌を奥へ引いて r の響きを添えます。',
  },
  with: {
    ipa: '/wɪð/',
    katakana: 'ウィズ',
    howToPronounceJa: '唇をすぼめた w から始め、語尾は舌先を歯に当てる th で終わります。',
    mouthTipJa: '「ウ」の唇で「ウィ」と出し、最後に舌先を上の前歯の先に軽く触れて息を流します。',
  },
  world: {
    ipa: '/wɜːrld/',
    katakana: 'ワールド',
    howToPronounceJa: '「ワー」ではなく、口をすぼめたまま「ウー(R)ルド」と一息で言います。',
    mouthTipJa: '唇を丸くして舌を奥に引いた「ウー(r)」から、舌先を上の歯茎に当てて L→D と動かします。',
    commonMistakeJa: '日本語の「ワールド」は口が開きすぎるため、word や wall と誤認識されやすいです。',
  },
  work: {
    ipa: '/wɜːrk/',
    katakana: 'ワーク',
    howToPronounceJa: '「ワーク（walk）」と区別するため、口を横に引かず R の響きを入れます。',
    mouthTipJa: '唇を少しすぼめて「ウ」と「ア」の中間を出しながら舌を奥に引き、語尾の k を軽く息で弾きます。',
  },
  walk: {
    ipa: '/wɔːk/',
    katakana: 'ウォーク',
    howToPronounceJa: 'l は発音しません。口を縦に開けて「ウォー」と伸ばし k で止めます。',
    mouthTipJa: 'w で唇を丸めたあと顎を下げて「オー」を出し、舌を奥に丸めずにそのまま k で締めます。',
  },
  little: {
    ipa: '/ˈlɪtəl/',
    katakana: 'リロゥ / リトル',
    howToPronounceJa: 'アメリカ英語では tt が柔らかいラ行になり「リロゥ」のように聞こえます。',
    mouthTipJa: '最初の L は舌先を歯茎にしっかり当て、語尾の le は「ル」と言わず舌の奥を少し上げて「オゥ」と抜きます。',
  },
  better: {
    ipa: '/ˈbɛtər/',
    katakana: 'ベラー / ベター',
    howToPronounceJa: '「ベ」を強く言い、tt は軽く舌を弾くフラップTで「ベラー」に近くなります。',
    mouthTipJa: '「ベ」と短くはっきり出し、語尾の er は舌を奥に引いた R で終わります。',
  },
  different: {
    ipa: '/ˈdɪfrənt/',
    katakana: 'ディフレン(ト)',
    howToPronounceJa: '「ディファレント」ではなく2〜3音節で「ディ・フレン(ト)」と軽く言います。',
    mouthTipJa: 'f は上の前歯を下唇に当てて息を出し、そのまま舌を奥へ引いて r に移ります。',
  },
  excuse: {
    ipa: '/ɪkˈskjuːz/',
    katakana: 'イクスキューズ',
    howToPronounceJa: '「キュー」に強いアクセントを置き、語尾は濁る「ズ」で終わります。',
    mouthTipJa: '前半の ex は弱く短く「イク」で流し、「キューズ」を長めに発音します。',
  },
  sorry: {
    ipa: '/ˈsɑːri/',
    katakana: 'ソーリー / サーリー',
    howToPronounceJa: '最初の母音を大きく開き、rr で舌を奥に引いて「リー」と繋ぎます。',
    mouthTipJa: 'R を出す時に舌先を上あごに付けないようにすると、一気にネイティブらしい音になります。',
  },
  right: {
    ipa: '/raɪt/',
    katakana: 'ライ(ト)',
    howToPronounceJa: 'gh は無音です。唇を少し丸めた R から「アイ」へ広げます。',
    mouthTipJa: 'light（L）と区別するため、言い始めに舌先を歯茎に付けず奥へ引いて「ゥライト」と始めます。',
  },
  light: {
    ipa: '/laɪt/',
    katakana: 'ライ(ト)',
    howToPronounceJa: 'L をはっきり舌先で当ててから「アイ」と発音します。',
    mouthTipJa: '言い始めに舌先を上の前歯の裏の歯茎にピタッと付けて離すことで right と明確に区別できます。',
  },
  picture: {
    ipa: '/ˈpɪktʃər/',
    katakana: 'ピクチャー',
    howToPronounceJa: '「ピク」を強く、後半の ture は「チャー」と軽く抜きます。',
    mouthTipJa: 'k のあとに母音「ウ」を入れず、すぐ「チャ」に繋げて語尾の r を軽く巻きます。',
  },
  minute: {
    ipa: '/ˈmɪnɪt/',
    katakana: 'ミニッ(ト)',
    howToPronounceJa: '「ミニュート」ではなく短く「ミニッ(ト)」と発音します。',
    mouthTipJa: '最初の「ミ」を強く、語尾の t は軽く息を止めるだけにします。',
  },
  minutes: {
    ipa: '/ˈmɪnɪts/',
    katakana: 'ミニッツ',
    howToPronounceJa: '「ミニッツ」と語尾の ts をしっかり息で鳴らします。',
    mouthTipJa: '最後の ts（ツ）を落とさず小さく「ッツ」と息を出すと複数形が正確に認識されます。',
  },
  english: {
    ipa: '/ˈɪŋɡlɪʃ/',
    katakana: 'イングリッシュ',
    howToPronounceJa: '「イン」を強く、g と l の間に余計な「ウ」を入れずに繋ぎます。',
    mouthTipJa: 'gl を一気に繋ぎ、語尾の sh は唇を少し突き出して「シュ」と息で終わります。',
  },
  practice: {
    ipa: '/ˈpræktɪs/',
    katakana: 'プラクティス',
    howToPronounceJa: '「プラ」に強いアクセントを置き、語尾は濁らない「ス」にします。',
    mouthTipJa: 'p を弾く瞬間に舌を奥へ引いて R を出し、a は口を横に広げた明るい「ア（æ）」にします。',
  },
  everything: {
    ipa: '/ˈɛvriθɪŋ/',
    katakana: 'エヴリスィング',
    howToPronounceJa: '「エベリー」ではなく「エヴ・リ・スィング」と3拍で発音します。',
    mouthTipJa: 'v は上の前歯で下唇を軽く噛んで振動させ、th は舌先を歯に当てて息を出します。',
  },
  something: {
    ipa: '/ˈsʌmθɪŋ/',
    katakana: 'サムスィング',
    howToPronounceJa: '「サム」を強く、th は舌先を歯に軽く当てて「スィング」と繋ぎます。',
    mouthTipJa: '語尾の g は強く「グ」と発音せず、鼻に抜ける「ン」で柔らかく終わります。',
  },
  anything: {
    ipa: '/ˈɛniθɪŋ/',
    katakana: 'エニスィング',
    howToPronounceJa: '「エ」にアクセントを置き、th を息の音で丁寧に出します。',
    mouthTipJa: 'th で舌先を軽く上の前歯に当て、語尾の ng は鼻に抜いて終わります。',
  },
  around: {
    ipa: '/əˈraʊnd/',
    katakana: 'アラウン(ド)',
    howToPronounceJa: '最初の a は弱く「ア」、真ん中の「ラウン」を強く伸ばします。',
    mouthTipJa: 'R は舌先をどこにも付けず奥に引き、語尾の d は後ろに単語が続く時は弱く落としてOKです。',
  },
  together: {
    ipa: '/təˈɡɛðər/',
    katakana: 'トゥゲザー',
    howToPronounceJa: '「ゲ」に一番強いアクセントを置き、最初の to は弱く「トゥ」にします。',
    mouthTipJa: 'th は舌先を前歯に軽く当てて濁らせ（ð）、語尾の er は舌を奥へ引いて r を響かせます。',
  },
  "i'd": {
    ipa: '/aɪd/',
    katakana: 'アイ(ド)',
    howToPronounceJa: 'I would / I had の短縮形。短く「アイッ」と発音します。',
    mouthTipJa: '語尾の d ははっきり「ド」と言わず、舌先を歯茎に当てて止めるだけで次の単語に繋がります。',
  },
  "i'll": {
    ipa: '/aɪl/',
    katakana: 'アイル / アゥ',
    howToPronounceJa: 'I will の短縮形。会話では短く「アゥ」に近く発音されます。',
    mouthTipJa: '「アイ」から舌先を軽く上の歯茎へ持ち上げるだけで、自然な L の響きになります。',
  },
  "i'm": {
    ipa: '/aɪm/',
    katakana: 'アイム',
    howToPronounceJa: '「アイム」と強く言わず、軽く唇を閉じて「アム」寄りに短く言います。',
    mouthTipJa: 'm で唇を軽く閉じるだけでOK。母音「ウ」を足さないようにします。',
  },
  "i've": {
    ipa: '/aɪv/',
    katakana: 'アイヴ',
    howToPronounceJa: 'I have の短縮形。最後に v の振動を軽く添えます。',
    mouthTipJa: '「アイ」の直後に上の前歯を下唇に軽く当てて「ヴ」と響かせます。',
  },
  "can't": {
    ipa: '/kænt/',
    katakana: 'キャント',
    howToPronounceJa: '肯定の can（弱く「クン」）と区別するため、「キャン」を強くはっきり発音します。',
    mouthTipJa: '口を横に広げて明るい「ア（æ）」を出し、語尾の t は息を止めるか軽く弾いて否定を明確にします。',
  },
  "won't": {
    ipa: '/woʊnt/',
    katakana: 'ウォウント',
    howToPronounceJa: 'want（ウォント）と区別するため、「オウ」と二重母音で丸く伸ばします。',
    mouthTipJa: '唇を小さく丸めて w を出し、「オ→ウ」と唇をさらにすぼめながら n→t で終わります。',
  },
  "don't": {
    ipa: '/doʊnt/',
    katakana: 'ドウン(ト)',
    howToPronounceJa: '「ドント」より「オウ」と少し丸みを出して発音します。',
    mouthTipJa: '後ろに子音が続くときは語尾の t を止めるだけで「ドウン」と自然に繋がります。',
  },
  "that'll": {
    ipa: '/ˈðætəl/',
    katakana: 'ザロゥ',
    howToPronounceJa: 'that will の短縮形。t が柔らかいラ行になり「ザロゥ」と聞こえます。',
    mouthTipJa: '舌先を前歯に当てて「ザ」と始め、舌を軽く歯茎に弾いて「ロゥ」と抜きます。',
  },
  "couldn't": {
    ipa: '/ˈkʊdənt/',
    katakana: 'クドゥン(ト)',
    howToPronounceJa: 'l は発音せず、「ク・ドゥン(ト)」と2拍で言います。',
    mouthTipJa: 'd からすぐ鼻に抜ける n へ移り、語尾の t は軽く息を止めます。',
  },
  "wouldn't": {
    ipa: '/ˈwʊdənt/',
    katakana: 'ウドゥン(ト)',
    howToPronounceJa: 'l は無音です。唇をすぼめて「ウ・ドゥン(ト)」と発音します。',
    mouthTipJa: '最初の w で唇をしっかり丸め、後半は鼻に抜く感じで短く締めます。',
  },
  "it's": {
    ipa: '/ɪts/',
    katakana: 'イッツ',
    howToPronounceJa: '短く鋭い「イ」から語尾の ts を軽く弾きます。',
    mouthTipJa: '「イ」を伸ばさず短く切り、息で「ツ」と終わります。',
  },
  "that's": {
    ipa: '/ðæts/',
    katakana: 'ザッツ',
    howToPronounceJa: '濁る th から入り、語尾の ts を軽く息で鳴らします。',
    mouthTipJa: '舌先を上の前歯に軽く当てて喉を震わせ、口を横に広げて「ザッツ」と言います。',
  },
};

const FUNCTION_WORDS = new Set([
  'a',
  'an',
  'the',
  'to',
  'of',
  'for',
  'in',
  'on',
  'at',
  'by',
  'and',
  'or',
  'but',
  'is',
  'are',
  'was',
  'were',
  'be',
  'as',
  'do',
  'does',
  'did',
  'have',
  'has',
  'had',
  'can',
  'will',
  'my',
  'your',
  'our',
  'his',
  'her',
  'it',
  'he',
  'she',
  'we',
  'they',
  'you',
  'me',
  'us',
  'him',
  'them',
]);

function normalizeWord(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z']/g, '');
}

function startsWithVowelSound(word: string): boolean {
  const clean = normalizeWord(word);
  if (!clean) return false;
  if (/^(hour|honest|honor)/.test(clean)) return true;
  if (/^(uni|use|euro|one)/.test(clean)) return false;
  return /^[aeiou]/.test(clean);
}

function endsWithConsonantSound(word: string): boolean {
  const clean = normalizeWord(word);
  if (!clean) return false;
  if (clean.endsWith('e') && clean.length >= 3 && !/(ee|ae|oe)$/.test(clean)) {
    // Silent e usually means the preceding letter is the audible ending consonant
    const prev = clean[clean.length - 2];
    return /[bcdfghjklmnpqrstvwxyz]/.test(prev);
  }
  return /[bcdfghjklmnpqrstvwxyz]$/.test(clean);
}

function buildLinkingHint(
  word: string,
  prevWord?: string,
  nextWord?: string
): string | undefined {
  const clean = normalizeWord(word);
  const prevClean = prevWord ? normalizeWord(prevWord) : '';
  const nextClean = nextWord ? normalizeWord(nextWord) : '';

  if (nextClean && endsWithConsonantSound(clean) && startsWithVowelSound(nextClean)) {
    return `後ろの「${nextWord}」が母音始まりなので、「${word} ${nextWord}」を切らずに一息で繋げて発音すると自然です。`;
  }
  if (prevClean && endsWithConsonantSound(prevClean) && startsWithVowelSound(clean)) {
    return `前の「${prevWord}」の語尾の子音と繋がるため、「${prevWord} ${word}」をひとまとまりで言うとスムーズです。`;
  }
  if (
    nextClean &&
    clean.length >= 2 &&
    nextClean.length >= 2 &&
    clean[clean.length - 1] === nextClean[0] &&
    /[bcdfgkmnptvdz]/.test(nextClean[0])
  ) {
    return `「${word}」の語尾と「${nextWord}」の頭が同じ子音なので、2回言わずに1回に重ねて繋げます。`;
  }
  return undefined;
}

/**
 * Generates an immediate, detailed offline pronunciation guide for any missed/close word,
 * combining a curated tricky-word dictionary with phonetic pattern & linking analysis.
 */
export function analyzeWordPronunciation(params: {
  word: string;
  spoken?: string;
  prevWord?: string;
  nextWord?: string;
}): WordPronunciationGuide {
  const { word, spoken, prevWord, nextWord } = params;
  const clean = normalizeWord(word);
  const linkingHintJa = buildLinkingHint(word, prevWord, nextWord);
  const spokenNote =
    spoken && normalizeWord(spoken) !== clean
      ? `音声認識では「${spoken}」と聞こえました。`
      : undefined;

  const curated = CURATED_WORDS[clean];
  if (curated) {
    return {
      word,
      ipa: curated.ipa,
      katakana: curated.katakana,
      howToPronounceJa: curated.howToPronounceJa,
      mouthTipJa: curated.mouthTipJa,
      linkingHintJa,
      commonMistakeJa: spokenNote
        ? `${spokenNote}${curated.commonMistakeJa ? ` ${curated.commonMistakeJa}` : ''}`
        : curated.commonMistakeJa,
      usedAi: false,
    };
  }

  // Rule-based phonetic breakdown for arbitrary English words
  const mouthSteps: string[] = [];
  const howToParts: string[] = [];

  if (FUNCTION_WORDS.has(clean)) {
    howToParts.push(
      `「${word}」は文の中で弱く短く発音される機能語です。単体で強く言うより、前後の単語と繋げて軽く添えるのがコツです。`
    );
  }

  if (clean.includes('th')) {
    mouthSteps.push(
      '「th」は舌先を上の前歯の先に軽く当て（または上下の前歯で軽く挟み）、すき間から息を漏らして発音します。'
    );
  }
  if (clean.includes('r') && clean.includes('l')) {
    mouthSteps.push(
      '「R」と「L」が両方入っています。Rは舌先をどこにも付けず奥へ引き、Lは舌先を上の歯茎にしっかり押し当てて切り替えましょう。'
    );
  } else if (clean.includes('r')) {
    mouthSteps.push(
      '「R」は舌先を上あごや歯に付けず、少し奥へ引いて（丸めて）こもった響きを出します。'
    );
  } else if (clean.includes('l')) {
    mouthSteps.push(
      '「L」は舌先を上の前歯の裏の歯茎にしっかり押し当てて発音します（語尾の L は「ル」と言わず舌を当てたまま「ウ」寄りに抜きます）。'
    );
  }

  if (clean.includes('v')) {
    mouthSteps.push(
      '「V」は上の前歯で下唇の内側を軽く押さえ、声（喉の振動）を出しながら息を震わせます（バ行にしない）。'
    );
  } else if (clean.includes('f') || clean.includes('ph')) {
    mouthSteps.push(
      '「F / ph」は上の前歯で下唇を軽く押さえ、声を出さずに「フッ」と息だけを吹き出します。'
    );
  }

  if (/(tion|sion)$/.test(clean)) {
    howToParts.push(
      '語尾の「-tion / -sion」は「ション」と強く伸ばさず、その1つ前の音節を強く言って語尾は弱く「シュン」と抜きます。'
    );
  } else if (clean.includes('ght')) {
    howToParts.push(
      '「gh」は発音しない黙字（サイレント）です。前の母音を伸ばして語尾の t に繋げます。'
    );
  } else if (/^(kn|wr)/.test(clean)) {
    howToParts.push(
      clean.startsWith('kn')
        ? '語頭の「k」は発音せず、「n」から始めます。'
        : '語頭の「w」は発音せず、唇を少し丸めた「R」から始めます。'
    );
  } else if (clean.includes('sh')) {
    mouthSteps.push('「sh」は唇を少し前に突き出して、強めに「シュ」と息を出します。');
  } else if (clean.includes('ch')) {
    mouthSteps.push('「ch」は唇を軽く突き出し、舌を歯茎から弾いて「チュ」と息を出します。');
  } else if (clean.endsWith('ng')) {
    mouthSteps.push('語尾の「ng」は「グ」とはっきり言わず、鼻に抜ける「ン」で柔らかく終わります。');
  }

  if (clean.endsWith('ed') && clean.length >= 4) {
    howToParts.push(
      '語尾の「-ed」は「エッド」ではなく、直前の音に合わせて小さく「トゥ / ドゥ / イッド」と軽く添えます。'
    );
  } else if (/(s|es)$/.test(clean) && clean.length >= 3 && !clean.endsWith('ss')) {
    howToParts.push(
      '語尾の「-s」が落ちやすいため、最後に小さく息の「ス / ズ」を添えて終わらせましょう。'
    );
  } else if (/[tdkp]$/.test(clean) && clean.length >= 3) {
    howToParts.push(
      '語尾の子音（-t / -d / -k / -p）の後ろに余計な母音（「ト」「ド」「ク」「プ」）を付けず、小さく息を止めるか弾いて終わります。'
    );
  } else if (clean.endsWith('le') && clean.length >= 4) {
    howToParts.push(
      '語尾の「-le」は「ル」とハッキリ言わず、舌を少し奥に引いて「オゥ」と柔らかく抜きます。'
    );
  }

  if (mouthSteps.length === 0) {
    mouthSteps.push(
      '強い母音（アクセントの位置）をはっきり長めに出し、前後の子音は余計な母音（ウ・オ）を挟まず息だけで発音するのがコツです。'
    );
  }

  if (howToParts.length === 0) {
    howToParts.push(
      `「${word}」はお手本をゆっくり再生して、どの母音を一番強く長く読んでいるか（強弱のメリハリ）を耳で掴んでから真似してみましょう。`
    );
  }

  return {
    word,
    ipa: '',
    katakana: '',
    howToPronounceJa: howToParts.slice(0, 2).join(' '),
    mouthTipJa: mouthSteps.slice(0, 2).join(' '),
    linkingHintJa,
    commonMistakeJa: spokenNote
      ? `${spokenNote} お手本をゆっくり聞いて、最初の音と語尾の子音をはっきり区切って言い直してみましょう。`
      : '早口で流れたり語尾が弱くなると赤くなりやすいです。まずは単語単体をゆっくり発音してから文全体に戻すと定着します。',
    usedAi: false,
  };
}
