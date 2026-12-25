// 動かせるグラフの静止図。スクリプトが動かない環境向けに、静的HTML（prerender.ts）が [[interactive:型]] の位置へ出す。
// 数値は graphData.ts から取り、画面の InteractiveGraph.tsx と同じ計算
import { normalPdf, binomialProbs, histogramBins, scatterPoints, ciTrials, llnSeries, proportionHalf, CI_MU } from './graphData';
import { INK, SUB, GRID, RED, MAIN, n1, text, line, figure } from './figures';

const AXIS = '#94a3b8';
const poly = (pts: [number, number][], c: string, w = 2, dash = '') =>
  `<polyline points="${pts.map(([x, y]) => `${n1(x)},${n1(y)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} />`;
const rect = (x: number, y: number, w: number, h: number, o = 0.65, c = MAIN) =>
  `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${c}" fill-opacity="${o}" />`;
const curve = (f: (x: number) => number, from: number, to: number, X: (v: number) => number, Y: (v: number) => number) =>
  Array.from({ length: 121 }, (_, i): [number, number] => { const v = from + (to - from) * i / 120; return [X(v), Y(f(v))]; });

function histogram(): string {
  let s = '';
  [30, 200].forEach((n, pi) => {
    const x0 = 8 + pi * 165, yb = 128, w = 11.6;
    const bins = histogramBins(n);
    const mx = Math.max(...bins.map((b) => b.count));
    bins.forEach((b, i) => { s += rect(x0 + i * w, yb - b.count / mx * 88, w - 1, b.count / mx * 88); });
    s += line(x0, yb, x0 + 12 * w, yb, AXIS) + text(x0 + 6 * w, 22, `${n}個のとき`, { c: INK, b: true });
    for (const v of [-3, 0, 3]) s += text(x0 + (v + 3) * 2 * w, yb + 17, `${v}`.replace('-', '−'));
  });
  return figure(166, '同じ集団から取った30個と200個のヒストグラム。200個のほうが左右対称の山に近い', s + text(160, 162, '値'),
    '平均0、標準偏差1の正規分布から乱数で取り出した値のヒストグラム。30個では山がでこぼこしていて、200個ではもとの分布に近い、中央の高い形になります。高さは図ごとにそろえてあります。');
}

function scatterPanel(r: number, x0: number, w: number, yt: number, residuals: boolean): string {
  const X = (v: number) => x0 + (v + 3) / 6 * w, Y = (v: number) => yt + (3 - v) / 6 * w;
  const pts = scatterPoints(r).filter((p) => Math.abs(p.x) <= 3 && Math.abs(p.y) <= 3);
  let s = `<rect x="${x0}" y="${yt}" width="${w}" height="${w}" fill="none" stroke="${GRID}" />`;
  if (residuals) pts.forEach((p) => { s += line(X(p.x), Y(p.y), X(p.x), Y(r * p.x), '#fca5a5', 1.2); });
  s += line(X(-3), Y(-3 * r), X(3), Y(3 * r), '#c2410c', 2);
  pts.forEach((p) => { s += `<circle cx="${n1(X(p.x))}" cy="${n1(Y(p.y))}" r="2.4" fill="${MAIN}" fill-opacity="0.75" />`; });
  return s;
}

function scatter(): string {
  const s = scatterPanel(0.8, 60, 200, 28, false) + text(160, 19, '相関係数 0.8', { c: INK, b: true }) + text(160, 246, 'x') + text(46, 132, 'y');
  return figure(252, '相関係数0.8の50点の散布図と回帰直線', s,
    '相関係数がちょうど0.8になる50点（計算で作った点）。右上がりの帯に集まりますが、直線からのずれも残ります。x と y はどちらも平均0、標準偏差1にそろえてあり、線は回帰直線です。');
}

function regression(): string {
  const s = [0.8, 0.3].map((r, i) => scatterPanel(r, 10 + i * 158, 142, 28, true) + text(81 + i * 158, 19, `相関係数 ${r}`, { c: INK, b: true })).join('');
  return figure(182, '相関係数0.8と0.3の散布図。0.3のほうが直線の傾きが小さく、縦のずれが大きい', s,
    'x と y をどちらも平均0、標準偏差1にそろえた50点（計算で作った点）と回帰直線。縦の細い線が残差です。相関係数が0.8から0.3に下がると、直線の傾きは0.8から0.3へ小さくなり、残差は長くなります。');
}

function lln(): string {
  const n = 1000, data = llnSeries(n, 1);
  const X = (t: number) => 38 + t / n * 268, Y = (v: number) => 150 - v * 120;
  let s = '';
  for (const g of [0, 0.5, 1]) s += (g === 0.5 ? '' : line(38, Y(g), 306, Y(g))) + text(32, Y(g) + 4, `${g}`, { a: 'end' });
  s += line(38, Y(0.5), 306, Y(0.5), RED, 1.4, '5 3') + text(304, Y(0.5) - 26, '理論値 0.5', { a: 'end', c: RED, b: true });
  s += poly(data.map((d) => [X(d.trial), Y(d.ratio)]), MAIN);
  for (const t of [0, 500, 1000]) s += text(X(t), 168, `${t}`, { a: t === n ? 'end' : 'middle' });
  s += text(172, 188, '振った回数') + text(38, 16, '3以下が出た割合', { a: 'start' });
  return figure(194, 'サイコロを1000回振ったときの、3以下が出た割合の動き。はじめは揺れ、しだいに0.5に近づく', s,
    `コンピュータの乱数でサイコロを1000回振り、3以下が出た割合を途中まで計算した線。はじめは0.5から離れていても、回数が増えると近づき、1000回では${data[data.length - 1].ratio}になりました。`);
}

function binomial(): string {
  let s = '';
  [0.5, 0.2].forEach((p, pi) => {
    const x0 = 10 + pi * 158, yb = 128, w = 12.8;
    binomialProbs(10, p).forEach((v, k) => { s += rect(x0 + k * w + 1.4, yb - v * 290, w - 2.8, v * 290); });
    s += line(x0, yb, x0 + 11 * w, yb, AXIS) + text(x0 + 5.5 * w, 22, `B(10, ${p})`, { c: INK, b: true });
    for (const k of [0, 2, 5, 10]) s += text(x0 + (k + 0.5) * w, yb + 17, `${k}`);
  });
  return figure(166, '二項分布B(10,0.5)とB(10,0.2)の確率の棒グラフ', s + text(160, 162, '成功の回数'),
    'n = 10 のときの二項分布。p = 0.5 なら5回を中心に左右対称、p = 0.2 なら2回が最も高く、右に裾が伸びます。どちらも山は期待値 np のところにあります。');
}

function normal(): string {
  const X = (v: number) => 14 + (v + 5) / 10 * 292, Y = (v: number) => 140 - v * 145;
  let s = line(14, 140, 306, 140, AXIS);
  s += poly(curve((x) => normalPdf(x, 0, 0.5), -5, 5, X, Y), '#c2410c', 2, '5 3') + poly(curve((x) => normalPdf(x, 0, 1), -5, 5, X, Y), MAIN, 2.4) + poly(curve((x) => normalPdf(x, 0, 2), -5, 5, X, Y), SUB, 2, '2 3');
  s += text(X(0.45), 40, 'σ = 0.5', { a: 'start', c: '#c2410c', b: true }) + text(X(1), 92, 'σ = 1', { a: 'start', c: MAIN, b: true }) + text(X(2.6), 118, 'σ = 2', { a: 'start', c: INK, b: true });
  for (const v of [-4, -2, 0, 2, 4]) s += text(X(v), 158, `${v}`.replace('-', '−'));
  return figure(166, '平均0で標準偏差が0.5、1、2の正規分布の曲線', s,
    '平均はどれも0で、標準偏差 σ だけを変えた正規分布。σ が小さいと高く細い山、大きいと低く広い山になります。どの曲線も下の面積は1です。平均を変えると、形はそのままで左右に動きます。');
}

function ci(): string {
  const trials = ciTrials(30, 0), missed = trials.filter((t) => !t.hit).length;
  const X = (v: number) => 160 + (v - CI_MU) * 25, top = 34, gap = 11;
  let s = line(X(CI_MU), top - 8, X(CI_MU), top + 20 * gap, INK, 1.6) + text(X(CI_MU), 18, `母平均 ${CI_MU}cm`, { c: INK, b: true });
  trials.forEach((t, i) => {
    const y = top + i * gap + 4, c = t.hit ? MAIN : RED;
    s += line(X(t.lo), y, X(t.hi), y, c, t.hit ? 2 : 3) + line(X(t.lo), y - 3, X(t.lo), y + 3, c, 1.4) + line(X(t.hi), y - 3, X(t.hi), y + 3, c, 1.4) + `<circle cx="${n1(X(t.xbar))}" cy="${n1(y)}" r="2.2" fill="${c}" />`;
  });
  for (const v of [164, 166, 168, 170, 172]) s += text(X(v), top + 20 * gap + 17, `${v}`);
  return figure(top + 20 * gap + 26, `20回の標本から作った95%信頼区間。${20 - missed}本が母平均を含み、${missed}本が外している`, s,
    `母平均168cm、標準偏差6cmの集団から30人ずつ20回とり、それぞれで95%信頼区間を作った図。${20 - missed}本が母平均を含み、${missed}本（太い赤）が外しました。母平均の線は動かず、動くのは区間のほうです。`);
}

function semean(): string {
  const X = (v: number) => 14 + (v - 150) / 36 * 292, Y = (v: number) => 148 - v * 300;
  let s = line(14, 148, 306, 148, AXIS) + line(X(168), 22, X(168), 148, RED, 1.2, '4 3');
  s += poly(curve((x) => normalPdf(x, 168, 6), 150, 186, X, Y), SUB, 2, '2 3') + poly(curve((x) => normalPdf(x, 168, 3), 150, 186, X, Y), '#c2410c', 2, '5 3') + poly(curve((x) => normalPdf(x, 168, 1), 150, 186, X, Y), MAIN, 2.4);
  s += text(X(169.6), 44, 'n = 36（標準誤差1cm）', { a: 'start', c: MAIN, b: true }) + text(X(171), 104, 'n = 4（3cm）', { a: 'start', c: '#c2410c', b: true }) + text(X(175.6), 126, 'n = 1（6cm）', { a: 'start', c: INK, b: true });
  for (const v of [150, 156, 162, 168, 174, 180, 186]) s += text(X(v), 166, `${v}`, { a: v === 150 ? 'start' : v === 186 ? 'end' : 'middle' });
  return figure(190, '母平均168cm、標準偏差6cmのときの標本平均の分布。nが1、4、36と増えるほど細くなる', s + text(160, 186, '標本平均（cm）'),
    '母平均168cm、標準偏差6cmの集団から n 人を選んだときの、標本平均の分布。n を1から4、4から36にすると標準誤差は6cm、3cm、1cmと小さくなり、標本平均は168cmの近くに集まります。');
}

function proportionCi(): string {
  const X = (v: number) => 78 + (v - 0.2) / 0.4 * 226;
  let s = line(X(0.4), 14, X(0.4), 142, RED, 1.2, '4 3');
  [50, 200, 800, 3200].forEach((n, i) => {
    const y = 28 + i * 32, h = proportionHalf(0.4, n);
    s += text(6, y + 4, `n = ${n}`, { a: 'start', c: INK, b: true }) + line(X(0.4 - h), y, X(0.4 + h), y, MAIN, 6) + text(X(0.4 + h) + 6, y - 6, `±${(h * 100).toFixed(1)}`, { a: 'start', c: INK });
  });
  s += line(X(0.2), 142, X(0.6), 142, AXIS);
  for (const v of [0.2, 0.3, 0.4, 0.5, 0.6]) s += text(X(v), 160, `${Math.round(v * 100)}%`);
  return figure(168, '標本比率40%のときの95%信頼区間の幅。人数が4倍になるごとに半分になる', s,
    '標本比率が40%のときの95%信頼区間。右の数は幅の半分（ポイント）です。人数を4倍にするたびに、幅はちょうど半分になります。');
}

export const STATIC_GRAPHS: Record<string, string> = {
  histogram: histogram(), scatter: scatter(), regression: regression(), lln: lln(), binomial: binomial(),
  normal: normal(), ci: ci(), semean: semean(), 'proportion-ci': proportionCi(),
};
