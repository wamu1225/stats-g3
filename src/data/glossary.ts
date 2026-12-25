// stats-app/src/data/glossary.ts

export interface Term {
  id: string;
  term: string;
  explanation: string;
  formula?: string;
  level: '基礎' | '中級' | '上級';
  relatedTerms?: string[];
}

export const glossary: Record<string, Term> = {
  'population': {
    id: 'population',
    term: '母集団 (Population)',
    explanation: 'あなたが「本当に知りたい」対象の全容。例えば、スープの味見における「鍋全体のスープ」にあたります。全数調査が困難なため、一部（標本）からその性質（母数）を推測します。',
    level: '基礎',
    relatedTerms: ['sample', 'random-sampling']
  },
  'sample': {
    id: 'sample',
    term: '標本 (Sample)',
    explanation: '母集団から取り出された「手元にあるデータ」。スープの味見における「スプーン一杯」のこと。標本の平均などは、偶然のずれ（サンプリング誤差）を含むため、慎重に扱う必要があります。',
    level: '基礎',
    relatedTerms: ['population', 'random-sampling', 'central-limit']
  },
  'scale': {
    id: 'scale',
    term: '尺度水準',
    explanation: 'データの性質による分類。名義尺度（血液型など、区別だけ）・順序尺度（満足度の5段階など、順序に意味がある）・間隔尺度（気温など、差に意味がある）・比例尺度（身長など、0に意味があり比もとれる）の4つ。どの代表値やグラフが使えるかは尺度で決まります。',
    level: '基礎',
    relatedTerms: ['mode', 'median']
  },
  'mean': {
    id: 'mean',
    term: '平均値',
    explanation: 'データの合計をデータの個数で割った値。外れ値があると、その方向へ大きく引っ張られます。',
    formula: '\\bar{x} = \\frac{1}{n}\\sum_{i=1}^{n} x_i',
    level: '基礎',
    relatedTerms: ['median', 'mode', 'outlier']
  },
  'median': {
    id: 'median',
    term: '中央値',
    explanation: 'データを小さい順に並べたとき、ちょうど真ん中にくる値。個数が偶数なら、真ん中の2つの平均をとります。外れ値の影響を受けにくい代表値です。',
    level: '基礎',
    relatedTerms: ['mean', 'mode', 'quartile']
  },
  'mode': {
    id: 'mode',
    term: '最頻値',
    explanation: 'データの中で最もよく現れる値（度数分布表では、度数が最大の階級の階級値）。名義尺度のデータでも使える代表値です。',
    level: '基礎',
    relatedTerms: ['mean', 'median', 'histogram']
  },
  'variance': {
    id: 'variance',
    term: '分散',
    explanation: '各データが平均からどれだけ離れているか（偏差）を2乗して平均した値。散らばりが大きいほど大きくなります。単位はもとのデータの2乗になります。',
    formula: 's^2 = \\frac{1}{n}\\sum_{i=1}^{n} (x_i - \\bar{x})^2',
    level: '基礎',
    relatedTerms: ['sd', 'unbiased-variance']
  },
  'sd': {
    id: 'sd',
    term: '標準偏差',
    explanation: '分散の正の平方根。もとのデータと同じ単位で散らばりを表します。',
    level: '基礎',
    relatedTerms: ['variance', 'standardization', 'cv']
  },
  'cv': {
    id: 'cv',
    term: '変動係数',
    explanation: '標準偏差を平均で割った値。単位や平均の大きさが違うデータどうしの散らばりを比べるときに使います（平均が正のデータで使います）。',
    formula: 'CV = \\frac{s}{\\bar{x}}',
    level: '中級',
    relatedTerms: ['sd', 'mean']
  },
  'quartile': {
    id: 'quartile',
    term: '四分位数・四分位範囲',
    explanation: 'データを小さい順に並べて4等分する位置の値。下から25%の位置が第1四分位数 $Q_1$、50%が中央値、75%が第3四分位数 $Q_3$ です。$Q_3 - Q_1$ を四分位範囲といい、外れ値の影響を受けにくい散らばりの指標です。',
    level: '基礎',
    relatedTerms: ['median', 'boxplot', 'outlier']
  },
  'boxplot': {
    id: 'boxplot',
    term: '箱ひげ図',
    explanation: '最小値・第1四分位数・中央値・第3四分位数・最大値の5つの値（五数要約）を、箱とひげで表した図。複数のグループの分布を並べて比べるのに向いています。外れ値を点で別に描く書き方もあります。',
    level: '基礎',
    relatedTerms: ['quartile', 'outlier', 'histogram']
  },
  'outlier': {
    id: 'outlier',
    term: '外れ値',
    explanation: 'ほかのデータから大きく離れた値。よく使われる目安は「$Q_1 - 1.5 \\times$ 四分位範囲より小さい、または $Q_3 + 1.5 \\times$ 四分位範囲より大きい」値です。入力の誤りか本当の値かを確かめてから扱います。',
    level: '基礎',
    relatedTerms: ['quartile', 'boxplot', 'mean']
  },
  'histogram': {
    id: 'histogram',
    term: 'ヒストグラム',
    explanation: '度数分布表を、横軸に階級、縦軸に度数をとって柱で表した図。柱どうしの間をあけずに描き、分布の形（山の数・左右の偏り・裾の長さ）を見るのに使います。',
    level: '基礎',
    relatedTerms: ['mode', 'boxplot']
  },
  'correlation': {
    id: 'correlation',
    term: '相関係数',
    explanation: '2つの量的変数の直線的な関係の強さと向きを表す、$-1$ から $1$ までの値。1に近いほど右上がり、$-1$ に近いほど右下がりの直線に点が集まります。0に近くても、曲線的な関係がある場合があります。相関があっても因果関係があるとは限りません。',
    level: '基礎',
    relatedTerms: ['scatter', 'confounding', 'regression']
  },
  'scatter': {
    id: 'scatter',
    term: '散布図',
    explanation: '2つの量的変数の組を、平面上の点として描いた図。相関の向きや強さ、外れ値、曲線的な関係を目で確かめられます。',
    level: '基礎',
    relatedTerms: ['correlation', 'regression']
  },
  'crosstab': {
    id: 'crosstab',
    term: 'クロス集計表',
    explanation: '2つの質的変数を組み合わせて、それぞれの組の度数を表にしたもの。行ごと・列ごとの割合を比べて、変数どうしの関係を見ます。',
    level: '基礎',
    relatedTerms: ['scale']
  },
  'confounding': {
    id: 'confounding',
    term: '交絡 (Confounding)',
    explanation: '「コーヒーを飲む人はガンになりやすい？」という調査で、「コーヒー好きはタバコも吸う人が多い」という隠れた要因（タバコ）が結果を歪めてしまうような現象。',
    level: '中級',
    relatedTerms: ['correlation']
  },
  'random-sampling': {
    id: 'random-sampling',
    term: '無作為抽出',
    explanation: '母集団のどの対象も同じ確率で選ばれるように標本を選ぶ方法。選ぶ人の好みによる偏りを避けられます。層化抽出（母集団をグループに分けて各グループから選ぶ）などの方法もあります。',
    level: '基礎',
    relatedTerms: ['population', 'sample']
  },
  'time-series': {
    id: 'time-series',
    term: '時系列データ・移動平均',
    explanation: '時間の順に並んだデータ。傾向（トレンド）・季節による変動・不規則な変動が重なっています。移動平均は、前後のいくつかの値の平均をとって細かい変動をならし、傾向を見やすくする方法です（両端の値は計算できません）。',
    level: '基礎',
    relatedTerms: ['mean']
  },
  'probability': {
    id: 'probability',
    term: '確率・条件付き確率',
    explanation: '確率は、ある事柄の起こりやすさを0から1の数で表したもの。条件付き確率 $P(A \\mid B)$ は、「$B$ が起きたとわかっているときに $A$ が起きる確率」で、$P(A \\cap B)/P(B)$ で求めます。',
    formula: 'P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}',
    level: '基礎',
    relatedTerms: ['independence', 'expectation']
  },
  'independence': {
    id: 'independence',
    term: '独立',
    explanation: '一方が起きても、もう一方の起こる確率が変わらないこと。事象 $A$ と $B$ が独立なら $P(A \\cap B) = P(A)P(B)$ が成り立ちます。',
    level: '基礎',
    relatedTerms: ['probability']
  },
  'expectation': {
    id: 'expectation',
    term: '期待値',
    explanation: '確率変数がとる値に、その確率をかけて合計したもの。同じことを何度もくり返したときの平均の値にあたります。',
    formula: 'E[X] = \\sum x \\, P(X = x)',
    level: '基礎',
    relatedTerms: ['probability', 'binomial']
  },
  'binomial': {
    id: 'binomial',
    term: '二項分布',
    explanation: '「成功か失敗か」の試行を、成功の確率 $p$ のまま独立に $n$ 回くり返したときの成功の回数の分布。$B(n, p)$ と書き、期待値は $np$、分散は $np(1-p)$ です。',
    level: '中級',
    relatedTerms: ['expectation', 'normal', 'central-limit']
  },
  'normal': {
    id: 'normal',
    term: '正規分布',
    explanation: '平均を中心に左右対称な山形の分布。$N(\\mu, \\sigma^2)$ と書きます。平均±1標準偏差の範囲に約68%、±2標準偏差（正確には±1.96）の範囲に約95%が入ります。',
    level: '中級',
    relatedTerms: ['standardization', 'central-limit']
  },
  'standardization': {
    id: 'standardization',
    term: '標準化・偏差値',
    explanation: 'データから平均を引き、標準偏差で割って $z = (x - \\bar{x})/s$ にすること。単位の違うデータどうしでも、平均からどれだけ離れているかを比べられます。偏差値は $50 + 10z$ で求めます。',
    level: '基礎',
    relatedTerms: ['sd', 'normal']
  },
  'central-limit': {
    id: 'central-limit',
    term: '中心極限定理 (CLT)',
    explanation: '母集団分布がどんな形でも、分散が有限なら、同じ分布から独立に取った $n$ 個の平均の分布は、$n$ が大きくなるほど正規分布に**近づく**という定理。そのため標本平均については、$n$ が十分大きければ正規分布を使った近似で分析できます。必要な $n$ は、元の分布の歪みが大きいほど多くなります。',
    level: '中級',
    relatedTerms: ['normal', 'binomial', 'sample']
  },
  'point-estimate': {
    id: 'point-estimate',
    term: '点推定・区間推定',
    explanation: '標本から母数（母平均など）を1つの値で推測するのが点推定、幅をもった区間で推測するのが区間推定です。',
    level: '中級',
    relatedTerms: ['confidence-interval', 'unbiased-variance']
  },
  'unbiased-variance': {
    id: 'unbiased-variance',
    term: '不偏分散',
    explanation: '偏差の2乗の合計を $n-1$ で割った値。母分散の推定に使います。標本をくり返しとったときの平均が母分散に一致します（$n$ で割った値は母分散を小さめに見積もります）。',
    formula: 's^2 = \\frac{1}{n-1}\\sum_{i=1}^{n} (x_i - \\bar{x})^2',
    level: '中級',
    relatedTerms: ['variance', 'point-estimate']
  },
  'confidence-interval': {
    id: 'confidence-interval',
    term: '信頼区間',
    explanation: '母数がふくまれると考えられる範囲。95%信頼区間は、「同じやり方で標本をとって区間を作ることをくり返すと、そのうち約95%の区間が本当の母数をふくむ」という意味です。1つの区間が母数をふくむ確率が95%という意味ではありません。',
    level: '中級',
    relatedTerms: ['point-estimate', 'normal']
  },
  'null-hypothesis': {
    id: 'null-hypothesis',
    term: '帰無仮説・対立仮説',
    explanation: '仮説検定で、否定できるかを調べる仮説（「差がない」「効果がない」など）を帰無仮説、帰無仮説が否定されたときに受け入れる仮説を対立仮説といいます。帰無仮説を棄却できなくても、帰無仮説が正しいと示せたわけではありません。',
    level: '中級',
    relatedTerms: ['pvalue', 'alpha']
  },
  'pvalue': {
    id: 'pvalue',
    term: 'P値 (P-value)',
    explanation: '帰無仮説（「差がない」など）が正しいと仮定したとき、観測された結果と同じか、それ以上に極端な結果が得られる確率。事前に決めた有意水準（5%がよく使われます）以下なら帰無仮説を棄却し、「有意な差がある」と判断します。P値は帰無仮説が正しい確率ではなく、差の大きさや実用上の重要さも表しません。',
    level: '中級',
    relatedTerms: ['null-hypothesis', 'alpha']
  },
  'alpha': {
    id: 'alpha',
    term: '有意水準 / 第1種の過誤 ($\\alpha$)',
    explanation: '「本当は差がないのに、誤って差があると言ってしまう」間違いの許容ライン。裁判で例えると「無実の人を有罪にしてしまう」冤罪のリスク設定です。',
    level: '中級',
    relatedTerms: ['pvalue', 'beta', 'null-hypothesis']
  },
  'beta': {
    id: 'beta',
    term: '第2種の過誤 ($\\beta$)',
    explanation: '「本当は差があるのに、それを見逃してしまう」間違い。病気を見逃すリスクに相当します。これを小さく抑えることが、分析の「見逃し防止能力」を高めます。',
    level: '中級',
    relatedTerms: ['alpha', 'power']
  },
  'power': {
    id: 'power',
    term: '検出力 (Statistical Power)',
    explanation: '「実際に差があるときに、正しく差があると言える能力（$1-\\beta$）」。この数値が高いほど、意味のある変化を鋭敏に捉えられる優れた調査と言えます。',
    level: '中級',
    relatedTerms: ['beta']
  },
  'regression': {
    id: 'regression',
    term: '回帰直線・決定係数',
    explanation: '散布図の点の近くを通る直線 $\\hat{y} = a + bx$ のうち、残差（点と直線の縦のずれ）の2乗の合計が最小になるもの（最小二乗法）。決定係数 $R^2$ は、$y$ の変動のうち回帰直線で説明できる割合です。単回帰では相関係数の2乗に等しくなります。',
    level: '中級',
    relatedTerms: ['correlation', 'scatter']
  },
};
