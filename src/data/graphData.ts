// 動かせるグラフの数値。画面の InteractiveGraph.tsx と静止図の StaticGraphs.tsx の両方がここから出す。

const lcg32 = (s: number) => { let x = s; return () => { x = (1664525 * x + 1013904223) >>> 0; return x / 4294967296; }; };

export const normalPdf = (x: number, mean: number, sd: number) =>
  Math.exp(-0.5 * ((x - mean) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));

/** 二項分布 B(n, p) の確率。k = 0..n */
export function binomialProbs(n: number, p: number): number[] {
  let c = 1;
  return Array.from({ length: n + 1 }, (_, k) => {
    if (k > 0) c = c * (n - k + 1) / k;
    return c * p ** k * (1 - p) ** (n - k);
  });
}

/** 標準正規分布からの n 個を、幅0.5の階級で数えたもの（下限と度数） */
export function histogramBins(n: number): { from: number; count: number }[] {
  const rng = lcg32(42);
  const samples = Array.from({ length: n }, () => {
    const u1 = rng(), u2 = rng();
    return parseFloat((Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)).toFixed(2));
  });
  return Array.from({ length: 12 }, (_, i) => {
    const from = -3 + i * 0.5;
    return { from, count: samples.filter((x) => x >= from && x < from + 0.5).length };
  });
}

const standardize = (a: number[]) => {
  const m = a.reduce((s, v) => s + v, 0) / a.length;
  const d = Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length);
  return a.map((v) => (v - m) / d);
};

/** 平均0、標準偏差1にそろえた50点。相関係数がちょうど r になり、最小二乗直線は y = r·x になる */
export function scatterPoints(r: number): { x: number; y: number }[] {
  const rng = lcg32(123);
  const bm = () => {
    const u1 = rng() + 0.0001, u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
  const raw = Array.from({ length: 50 }, () => [bm(), bm()]);
  const zx = standardize(raw.map((p) => p[0]));
  const zn = standardize(raw.map((p) => p[1]));
  const proj = zn.reduce((s, v, i) => s + v * zx[i], 0) / zn.length;
  const ze = standardize(zn.map((v, i) => v - proj * zx[i]));
  return zx.map((x, i) => ({ x: parseFloat(x.toFixed(3)), y: parseFloat((r * x + Math.sqrt(1 - r * r) * ze[i]).toFixed(3)) }));
}

export const CI_MU = 168;
export const CI_SIGMA = 6;

/** 母平均168、標準偏差6から n 個ずつ20回とり、95%信頼区間を作ったもの */
export function ciTrials(n: number, seed: number): { xbar: number; lo: number; hi: number; hit: boolean }[] {
  const draw = (k: number) => {
    let s = (k * 9301 + 49297) % 233280;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const u1 = Math.max(rnd(), 1e-9), u2 = rnd();
      sum += CI_MU + CI_SIGMA * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }
    return sum / n;
  };
  const half = 1.96 * CI_SIGMA / Math.sqrt(n);
  return Array.from({ length: 20 }, (_, i) => {
    const xbar = draw(seed * 1000 + i * 37 + 11);
    return { xbar, lo: xbar - half, hi: xbar + half, hit: xbar - half <= CI_MU && CI_MU <= xbar + half };
  });
}

/** サイコロを n 回振り、3以下が出た割合の途中経過 */
export function llnSeries(n: number, seed: number): { trial: number; ratio: number }[] {
  let x = seed * 7919 + 13;
  const rnd = () => { x = (1103515245 * x + 12345) % 2147483648; return x / 2147483648; };
  let hits = 0;
  const points: { trial: number; ratio: number }[] = [];
  const every = Math.max(1, Math.floor(n / 60));
  for (let i = 1; i <= n; i++) {
    if (Math.floor(rnd() * 6) + 1 <= 3) hits++;
    if (i % every === 0 || i === n) points.push({ trial: i, ratio: parseFloat((hits / i).toFixed(3)) });
  }
  return points;
}

/** 母比率の95%信頼区間の幅の半分 */
export const proportionHalf = (p: number, n: number) => 1.96 * Math.sqrt((p * (1 - p)) / n);
