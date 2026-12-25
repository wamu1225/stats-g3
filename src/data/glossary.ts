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
    relatedTerms: ['sample', 'mle']
  },
  'sample': {
    id: 'sample',
    term: '標本 (Sample)',
    explanation: '母集団から取り出された「手元にあるデータ」。スープの味見における「スプーン一杯」のこと。標本の平均などは、偶然のずれ（サンプリング誤差）を含むため、慎重に扱う必要があります。',
    level: '基礎',
    relatedTerms: ['population', 'central-limit']
  },
  'mle': {
    id: 'mle',
    term: '最尤推定法 (MLE)',
    explanation: '「今のデータが観察されたのは、どんな真実（母数）があったからだと考えるのが一番納得がいくか？」を探る手法。尤度が最も大きくなる母数の値を推定値にします。',
    formula: 'L(\\theta) = \\prod_{i=1}^n f(x_i | \\theta)',
    level: '上級',
    relatedTerms: ['likelihood', 'aic', 'fisher-info']
  },
  'fisher-info': {
    id: 'fisher-info',
    term: 'フィッシャー情報量',
    explanation: 'データが母数 $\\theta$ についてどれだけの情報を持つかを表す指標。適当な正則条件のもとで、同じ分布に従う独立な $n$ 個の観測による $\\theta$ の不偏推定量の分散は $1/(nI(\\theta))$ より小さくできません（クラメール・ラオの不等式。$I(\\theta)$ は観測1個分の情報量）。情報量が大きいほど、この下限は下がります。',
    formula: 'I(\\theta) = E \\left[ \\left( \\frac{\\partial}{\\partial \\theta} \\log f(X|\\theta) \\right)^2 \\right]',
    level: '上級',
    relatedTerms: ['mle']
  },
  'pvalue': {
    id: 'pvalue',
    term: 'P値 (P-value)',
    explanation: '帰無仮説（「差がない」など）が正しいと仮定したとき、観測された結果と同じか、それ以上に極端な結果が得られる確率。事前に決めた有意水準（5%がよく使われます）以下なら帰無仮説を棄却し、「有意な差がある」と判断します。P値は帰無仮説が正しい確率ではなく、差の大きさや実用上の重要さも表しません。',
    level: '中級',
    relatedTerms: ['alpha', 'power']
  },
  'alpha': {
    id: 'alpha',
    term: '有意水準 / 第1種の過誤 ($\\alpha$)',
    explanation: '「本当は差がないのに、誤って差があると言ってしまう」間違いの許容ライン。裁判で例えると「無実の人を有罪にしてしまう」冤罪のリスク設定です。',
    level: '中級',
    relatedTerms: ['pvalue', 'beta']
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

  'central-limit': {
    id: 'central-limit',
    term: '中心極限定理 (CLT)',
    explanation: '母集団分布がどんな形でも、分散が有限なら、同じ分布から独立に取った $n$ 個の平均の分布は、$n$ が大きくなるほど正規分布に**近づく**という定理。そのため標本平均については、$n$ が十分大きければ正規分布を使った近似で分析できます。必要な $n$ は、元の分布の歪みが大きいほど多くなります。',
    level: '中級',
    relatedTerms: ['sample', 'population']
  },
  'aic': {
    id: 'aic',
    term: '赤池情報量規準 (AIC)',
    explanation: '当てはまりの良さと、モデルのシンプルさ（パラメータの少なさ）のバランスを測る指標。同じデータに当てはめた候補のモデルどうしで比べ、値が小さいものを予測の面で良いモデルと判断します。モデル選択で広く使われます。',
    formula: '\\text{AIC} = -2\\log L + 2k',
    level: '上級',
    relatedTerms: ['mle', 'overfitting']
  },
  'overfitting': {
    id: 'overfitting',
    term: '過学習 (Overfitting)',
    explanation: '手元のデータの「ノイズ」まで完璧に学習してしまい、新しいデータに対して予測が全く当たらなくなる現象。「過去問の答えを丸暗記して、本番の試験で応用が効かない生徒」のような状態です。',
    level: '中級',
    relatedTerms: ['aic', 'regularization']
  },
  'logistic': {
    id: 'logistic',
    term: 'ロジスティック回帰',
    explanation: '「合格・不合格」「クリックする・しない」といった、2択の確率を予測する手法。出力が必ず 0 から 1 の間に収まる数理的な工夫（シグモイド関数）が施されています。',
    formula: 'P(y=1|\\mathbf{x}) = \\frac{1}{1 + \\exp(-(\\beta_0 + \\mathbf{\\beta}^T\\mathbf{x}))}',
    level: '上級',
    relatedTerms: ['odds']
  },
  'odds': {
    id: 'odds',
    term: 'オッズ比 (Odds Ratio)',
    explanation: '2つの群の「オッズ」の比。オッズとは、ある事象が起こる確率と起こらない確率の比（確率 p なら p/(1−p)）です。ある要因がある群で、ない群にくらべて事象の起こりやすさ（オッズ）を何倍にするかを示す際に用いられます。',
    level: '中級',
    relatedTerms: ['logistic']
  },
  'likelihood': {
    id: 'likelihood',
    term: '尤度 (Likelihood)',
    explanation: '「ある仮説（母数 $\\theta$）の下で、今あるデータが観察される確率（連続分布の場合は確率密度）」。これを最大にする仮説を選ぶのが最尤推定法です。',
    level: '中級',
    relatedTerms: ['mle', 'aic']
  },
  'interaction': {
    id: 'interaction',
    term: '交互作用 (Interaction)',
    explanation: '「薬 A の効果が、薬 B を同時に飲むかどうかで変わる」といった、**一方の因子の効果が他方の因子の水準に依存する**現象。効果が増幅される場合も減衰される場合もある。',
    level: '中級',
    relatedTerms: ['anova']
  },
  'mahalanobis': {
    id: 'mahalanobis',
    term: 'マハラノビス距離',
    explanation: 'データのばらつきと変数どうしの相関を考慮した距離。集団の形状（楕円形など）に合わせて中心からの遠さを測るため、外れ値を見つけるのに役立ちます。',
    formula: 'D^2 = (\\mathbf{x}-\\mu)^T \\Sigma^{-1} (\\mathbf{x}-\\mu)',
    level: '上級',
    relatedTerms: ['eigen']
  },
  'multico': {
    id: 'multico',
    term: '多重共線性 (Multicollinearity)',
    explanation: '説明変数どうしに強い相関がある状態。回帰係数の推定が不安定になり、標準誤差が大きくなります。変数を減らす、まとめる、正則化を使うなどで対処します。',
    level: '中級',
    relatedTerms: ['regularization']
  },
  'cross-validation': {
    id: 'cross-validation',
    term: '交差妥当化 (Cross-Validation)',
    explanation: 'データを「学習用」と「テスト用」に小分けにして入れ替えながら、何度もテストを繰り返す手法。モデルの「本番（未知のデータ）への強さ」を客観的に評価できます。',
    level: '中級',
    relatedTerms: ['bootstrap', 'overfitting']
  },
  'bootstrap': {
    id: 'bootstrap',
    term: 'ブートストラップ法',
    explanation: '「今あるデータから**復元抽出**（同じデータを何度でも選べる再抽出）を繰り返す」シミュレーション手法。高度な数学公式が使えない複雑な状況でも、数値的に信頼区間などを求められます。',
    level: '上級'
  },
  'jacobian': {
    id: 'jacobian',
    term: 'ヤコビアン (Jacobian)',
    explanation: '変数変換をしたとき、各点のごく近くで「面積や体積がどれくらい伸び縮みするか」を表す量（行列式の絶対値が拡大率）。変換後の確率密度を求めるときに、つじつまを合わせるために必要です。',
    level: '上級'
  },
  'stationary': {
    id: 'stationary',
    term: '定常性 (Stationarity)',
    explanation: '時間がたっても確率的な性質が変わらないこと。よく使う弱定常では、平均と分散が時点によらず一定で、自己共分散が時間差だけで決まります。時系列モデルの土台となる前提です。',
    level: '上級',
    relatedTerms: ['arima']
  },
  'arima': {
    id: 'arima',
    term: 'ARIMAモデル',
    explanation: '差分をとって定常にした系列を、過去の値（自己回帰：AR）と過去の誤差（移動平均：MA）で表す時系列モデル。株価や気温など、時間とともに変わるデータの予測に使われます。',
    level: '上級',
    relatedTerms: ['stationary']
  },
  'censoring': {
    id: 'censoring',
    term: '打ち切り (Censoring)',
    explanation: '寿命調査などで、観察期間の終わりにまだ出来事が起きていないため、正確な時間が分からず「これより長い」とだけ分かるデータ（右側打ち切り）。「これより短い」とだけ分かる左側打ち切りなどもあります。この情報も捨てずに分析に活かします。',
    level: '中級'
  },
  'eigen': {
    id: 'eigen',
    term: '固有値・固有ベクトル',
    explanation: '行列をかけた結果がもとのベクトルの定数倍になる、ゼロでないベクトル（固有ベクトル）と、その倍率（固有値）。主成分分析では分散共分散行列（または相関行列）の固有ベクトルが主成分の方向を、固有値がその方向の分散を表します。',
    level: '上級',
    relatedTerms: ['mahalanobis']
  },
  'regularization': {
    id: 'regularization',
    term: '正則化 (Regularization)',
    explanation: 'モデルが複雑になりすぎないよう、係数の大きさに「ペナルティ」を与える手法。係数が極端になるのを防ぎます。L1正則化（ラッソ）では、係数が0になって変数が絞り込まれることもあります。',
    level: '上級',
    relatedTerms: ['overfitting', 'multico']
  },
  'anova': {
    id: 'anova',
    term: '分散分析 (ANOVA)',
    explanation: '複数のグループ（ふつう3つ以上）の母平均がすべて等しいかを、まとめて検定する手法。「グループ間のばらつき」が「グループ内のばらつき」にくらべて大きいかで判定します。各群の正規性と等分散などを前提とします。',
    level: '中級',
    relatedTerms: ['interaction']
  },
  'confounding': {
    id: 'confounding',
    term: '交絡 (Confounding)',
    explanation: '「コーヒーを飲む人はガンになりやすい？」という調査で、「コーヒー好きはタバコも吸う人が多い」という隠れた要因（タバコ）が結果を歪めてしまうような現象。',
    level: '中級'
  },
  'factor-analysis': {
    id: 'factor-analysis',
    term: '因子分析',
    explanation: '目に見えない「性格」や「価値観」などの共通因子を、アンケート回答などの目に見えるデータからあぶり出す手法。',
    level: '上級',
    relatedTerms: ['eigen']
  },
  'cluster-analysis': {
    id: 'cluster-analysis',
    term: 'クラスター分析',
    explanation: '異なる特徴を持つ集団を、似た者同士で「自動的にグループ分け」する手法。事前の正解がない「教師なし学習」の代表例です。',
    level: '中級'
  },
  'non-parametric': {
    id: 'non-parametric',
    term: 'ノンパラメトリック手法',
    explanation: '母集団の分布の形（正規分布など）を、少数のパラメータで決まる形に仮定しない手法の総称。順位を使う検定（ウィルコクソンの順位和検定など）が代表例で、外れ値の影響を受けにくいのが利点です。観測の独立性などの前提は必要で、正規性が成り立つ場合には検出力がやや劣ることがあります。',
    level: '中級'
  },
  'sufficiency': {
    id: 'sufficiency',
    term: '十分統計量',
    explanation: '母数に関する「すべての情報」をギュッと凝縮した統計量。例えば、正規分布の平均を推測する際、個々のデータ全部を覚えている必要はなく、（分散が分かっていて、データを独立に取った場合は）その「合計値」だけ知っていれば十分だ、という考え方です。',
    level: '上級',
    relatedTerms: ['mle']
  }
};
