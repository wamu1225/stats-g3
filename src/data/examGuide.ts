// 試験ガイドと公式集の本文。ExamGuide.tsx（描画後）と prerender.ts（静的HTML）の
// 両方から import する単一ソース。base は '/stats-g3' または ''、math は KaTeX の描画関数を渡す。
import { modules } from './modules';
import { chapterNames } from './chapters';
import { EXAM_CONFIG } from './examConfig';
import { PAGE_UPDATED, jaDate } from './pageInfo';

const OFFICIAL = 'https://www.toukei-kentei.jp/grade/grade3/';
const ODYSSEY = 'https://cbt.odyssey-com.co.jp/toukei-kentei/kgrade3.html';
const RANGE = 'https://www.toukei-kentei.jp/hubfs/files/grade_range/grade3_hani_20181214.pdf';
const RATE = 'https://www.toukei-kentei.jp/info/past_data';
const BOOKS = 'https://www.toukei-kentei.jp/preparation/books/';

const PASS_RATE: [number, number][] = [
  [2016, 81.2], [2017, 76.0], [2018, 67.3], [2019, 72.6], [2020, 64.5],
  [2021, 61.9], [2022, 57.1], [2023, 53.9], [2024, 56.5], [2025, 54.2],
];

const ext = (url: string, label: string) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const h2 = (t: string, id = '') => `<h2${id ? ` id="${id}"` : ''} class="eg-h2">${t}</h2>`;
const table = (head: string[], rows: string[][]) =>
  `<div class="eg-scroll"><table class="eg-table">${head.length ? `<thead><tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

function passRateChart(): string {
  const x0 = 36, w = 27, yb = 150, k = 1.4;
  let s = '';
  for (const g of [0, 50, 100]) s += `<line x1="${x0}" y1="${yb - g * k}" x2="${x0 + 10 * w}" y2="${yb - g * k}" stroke="#e2e8f0" /><text x="${x0 - 5}" y="${yb - g * k + 4}" text-anchor="end" font-size="12.5" fill="#64748b">${g}%</text>`;
  PASS_RATE.forEach(([y, v], i) => {
    const x = x0 + i * w;
    s += `<rect x="${x + 3}" y="${(yb - v * k).toFixed(1)}" width="${w - 6}" height="${(v * k).toFixed(1)}" fill="var(--primary)" fill-opacity="${i === 9 ? 0.85 : 0.4}" />`;
    s += `<text x="${x + w / 2}" y="${(yb - v * k - 5).toFixed(1)}" text-anchor="middle" font-size="12.5" fill="#334155">${Math.round(v)}</text>`;
    if (i % 3 === 0) s += `<text x="${x + w / 2}" y="${yb + 17}" text-anchor="middle" font-size="12.5" fill="#64748b">${y}</text>`;
  });
  return `<figure class="g3-figure"><svg viewBox="0 0 320 174" role="img" aria-label="3級の合格率。2016年の81.2%から2025年の54.2%へ" class="g3-fig-svg">${s}</svg><figcaption class="g3-fig-cap">3級のCBT方式（コンピュータで受ける試験）の、年ごとの合格率（%、四捨五入）。2016年は81.2%、2025年は54.2%です。統計検定の公表値から作成。</figcaption></figure>`;
}

export function buildExamGuideHtml(base: string, math: (formula: string) => string): string {
  const lk = (id: string) => {
    const m = modules.find((x) => x.id === id);
    return `<a href="${base}/${id}/">${m ? m.title : id}</a>`;
  };
  const formulas = [1, 2, 3, 4, 5].map((ch) => {
    const list = modules.filter((m) => m.chapter === ch && m.keyFormulas && m.keyFormulas.length > 0);
    return `<h3 class="eg-h3">${chapterNames[ch]}</h3>` + list.map((m) =>
      `<div class="card cs-module-card"><h4 class="eg-h4"><a href="${base}/${m.id}/">${m.title}</a></h4><div class="cs-formulas">${m.keyFormulas!
        .map((f) => `<div class="cs-formula-row"><span class="cs-label">${f.label}</span><div class="cs-formula">${math(`\\displaystyle ${f.formula}`)}</div></div>`).join('')}</div></div>`).join('');
  }).join('');

  return `<div class="exam-guide">
  <h1 class="eg-h1">試験ガイドと公式集</h1>
  <p>統計検定3級の試験の形、出題範囲と目的から頁を選ぶ表、電卓での計算の進め方と、公式の一覧です。<a href="#purpose">頁を選ぶ表へ</a> <a href="#formulas">公式集へ</a></p>

  ${h2('60分で30問程度、65点で合格')}
  ${table([], [
    ['受け方', 'テストセンターのコンピュータで解答（CBT）'],
    ['出題形式', '4〜5肢の選択式'],
    ['問題数と時間', `${EXAM_CONFIG.questionCount}、${EXAM_CONFIG.duration}分。1問あたり約2分`],
    ['合格水準', EXAM_CONFIG.passingScoreLabel],
    ['受験料（税込）', '一般 6,000円、学割 4,000円'],
    ['電卓', '普通電卓か事務用電卓を1台。関数電卓、金融電卓、プログラム電卓、グラフ電卓は使えない。会場での貸し出しはない'],
    ['会場で配られるもの', '計算用紙、筆記用具、統計数値表。試験後に回収される'],
    ['結果', '試験の直後にわかる。合格証は4〜6週間後'],
    ['再受験', '前回から7日（168時間）以上あける'],
  ])}
  <p>2026年12月時点の内容です。料金や決まりは変わることがあるので、申し込む前に${ext(OFFICIAL, '公式サイトの3級の頁')}で確かめてください。</p>

  ${h2('合格率は10年で81%から54%へ')}
  ${passRateChart()}
  <p>グラフはCBT方式だけの値です。CBT方式は2016年8月29日に始まったので、2016年は年末までの約4か月分です。3級は2021年6月まで紙の試験もありましたが、その合格率は入っていません。</p>
  <p>最近の3年は53.9%、56.5%、54.2%で、受けた人の半分ほどが合格しています。2016年ごろの「8割が受かる」という数字だけを見て準備を軽くすると、見込みが外れます。</p>
  <p>もう1つ、当てずっぽうでは届かないことも計算できます。5択30問をすべて勘で答えて20問以上当たる確率は約2600万分の1です。計算の手順は${lk('3.1-discrete')}の頁にあります。</p>

  ${h2('出題範囲のどこが解けるか確かめる', 'purpose')}
  <p>「答えられるか」の問いに自分で答えられなければ、その行の頁から読みます。手元のデータに合う方法を探すときは、左の目的から選べます。「出題範囲」は公式の出題範囲表の大項目です。</p>
  ${table(['目的', '解説', '答えられるか', '出題範囲'], [
    ['中心を1つの数で表す', lk('1.1-descriptive'), '満足度の5段階評価で、平均ではなく中央値を使うのはなぜか', 'データの種類、代表値'],
    ['散らばりの大きさを比べる', lk('1.6-dispersion'), '12個のデータから四分位範囲を求め、箱ひげ図を描けるか', '散らばり'],
    ['分布の形を見る、内訳や変化を見せる', lk('1.2-visualization'), '度数分布表だけから平均を求められるか', '統計グラフ、データの集計'],
    ['2つの量の関係を見る', lk('1.5-correlation'), '6組のデータから相関係数を電卓で出せるか', '相関と回帰（相関）'],
    ['偏りなくデータを集める、原因を調べる', lk('1.3-data-collection'), '何万人から回答が集まっても偏りが残る集め方を、例で言えるか', '標本調査、実験'],
    ['時間による変化を読む', lk('1.4-timeseries'), '指数が89.1から100になったとき、上昇率は何%か', '時系列データ'],
    ['起こりやすさを数で表す', lk('2.1-probability'), '排反と独立の違いを例で言えるか', '確率'],
    ['n 回のうち何回成功するかを見積もる', lk('3.1-discrete'), '5択5問を勘で答えて、2問当たる確率を出せるか', '確率分布'],
    ['左右対称な山形の量で、割合を見積もる', lk('3.2-continuous'), '180cm以上の割合を、平均と標準偏差から見積もれるか', '確率分布'],
    ['標本の平均や回数のぶれを見積もる', lk('3.3-clt'), 'コイン100回で60回以上表が出る確率を、正規分布で見積もれるか', '確率分布、統計的な推測'],
    ['母平均を幅をつけて答える', lk('4.1-estimation'), '標準偏差6cm、36人の平均168cmから95%信頼区間を作れるか', '統計的な推測'],
    ['差があると言えるかを判断する', lk('4.2-testing'), '同じ5の差でも、人数で結論が変わる理由を言えるか', '統計的な推測'],
    ['割合を見積もる、割合を検定する', lk('4.4-proportion'), '200人中110人が賛成のとき、過半数が賛成と言えるか', '統計的な推測'],
    ['ある量から別の量を予測する', lk('5.1-regression'), '傾きと切片を求め、予測値を計算できるか', '相関と回帰（回帰）'],
  ])}

  <h3 class="eg-h3" id="outside">出題範囲表に無い内容</h3>
  <p>公式の出題範囲表の用語欄に載っていない内容のうち、主なものです。範囲の中の計算を説明するため、または次の級につなげるために入れました。時間が足りないときは後回しにできます。</p>
  ${table(['頁', '範囲表に無い内容'], [
    [lk('1.1-descriptive'), '幾何平均'],
    [lk('1.3-data-collection'), '系統抽出、層化抽出、集落抽出、交絡因子'],
    [lk('1.4-timeseries'), '季節変動や趨勢変動などへの分け方、12項の移動平均で季節変動を消す方法'],
    [lk('2.1-probability'), 'ベイズの定理'],
    [lk('3.1-discrete'), '一次変換 aX+b の期待値と分散の式'],
    [lk('3.3-clt'), '連続修正'],
    [lk('4.1-estimation'), '不偏分散、t分布'],
    [lk('4.2-testing'), '第1種の誤り、第2種の誤り、t分布を使う検定'],
    [lk('5.1-regression'), '決定係数'],
  ])}

  ${h2('標準偏差を、電卓のメモリだけで出す')}
  <p>関数電卓は使えないので、分散は「2乗の平均から、平均の2乗を引く」形にすると速く計算できます。6, 8, 10, 12, 14 で試します。</p>
  ${table(['押すもの', '表示', '意味'], [
    ['MC', '', 'メモリを空にする'],
    ['6 × 6 M+', '36', '2乗をメモリに足す'],
    ['8 × 8 M+', '64', ''],
    ['10 × 10 M+', '100', ''],
    ['12 × 12 M+', '144', ''],
    ['14 × 14 M+', '196', ''],
    ['MR', '540', '2乗の合計'],
    ['÷ 5 =', '108', '2乗の平均'],
    ['− 100 =', '8', '平均10の2乗を引いた分散'],
    ['√', '2.828…', '標準偏差'],
  ])}
  <p>機種によってはキーの名前が違い、MRとMCが1つのキーになっているものもあります。会場に持っていく電卓で、同じ答えが出るまで試しておきます。</p>
  <p>母分散の推定で使う不偏分散（範囲表には無い用語）は、540から 5 × 100 を引いた40を、5ではなく4で割って10です。どちらを求める問題かを、割る前に確かめます。</p>

  ${h2('公式の教科書と問題集')}
  ${table(['本', '出版社と価格（税込）', '使いどころ'], [
    ['改訂版 日本統計学会公式認定 統計検定3級対応 データの分析', '東京図書、2,420円', '範囲に対応した教科書'],
    ['統計検定3級・4級 公式問題集［CBT対応版］', '実務教育出版、2,200円（2023年7月）', 'CBTの形式に対応した問題集'],
    ['統計検定3級・4級 公式問題集［2018〜2021年］', '実務教育出版、1,980円（2021年11月）', '過去に出された問題'],
  ])}
  <p>ほかの年度の問題集は電子書籍で出ています。一覧は${ext(BOOKS, '公式サイトの書籍の頁')}にあります。</p>

  ${h2('公式集', 'formulas')}
  <p>記号の意味と使う場面は、見出しのリンク先で解説しています。散らばりの分散は $n$ で割り、推定の不偏分散は $n-1$ で割る点に気をつけてください。</p>
  ${formulas}

  <div class="page-sources">
    <p class="page-updated">最終更新：${jaDate(PAGE_UPDATED.guide)}</p>
    <p class="page-sources-title">出典</p>
    <ul>
      <li>${ext(OFFICIAL, '統計検定 3級（公式サイト）')}：試験時間、問題数、合格水準、受験料</li>
      <li>${ext(ODYSSEY, 'オデッセイコミュニケーションズ 統計検定3級')}：電卓、配布物、結果と合格証、再受験の決まり</li>
      <li>${ext(RANGE, '統計検定 3級 出題範囲表（PDF）')}：出題範囲の大項目</li>
      <li>${ext(RATE, '統計検定 過去の受験データ')}：CBT方式の2016年から2025年の合格率と、方式ごとの実施時期</li>
      <li>${ext(BOOKS, '統計検定 公式の書籍')}：本の名前、出版社、価格</li>
    </ul>
  </div>
</div>`.replace(/\$([^$\n]+)\$/g, (_, f: string) => math(f));
}
