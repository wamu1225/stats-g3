// 実データの図。App.tsx（描画後）と prerender.ts（静的HTML）の両方が同じ文字列を使う。
// viewBox の幅は 320。390px の画面で文字が 11px を下回らないよう、文字は 12.5 以上にする。
// 数値の出典は各モジュールの sources（modules.ts）に書く。

export const INK = '#334155';
export const SUB = '#64748b';
export const GRID = '#e2e8f0';
export const RED = '#b91c1c';
export const MAIN = 'var(--primary)';

export const n1 = (v: number) => v.toFixed(1);
export const text = (x: number, y: number, s: string, o: { a?: string; c?: string; b?: boolean; z?: number } = {}) =>
  `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${o.a ?? 'middle'}" font-size="${o.z ?? 12.5}" fill="${o.c ?? SUB}"${o.b ? ' font-weight="700"' : ''}>${s}</text>`;
export const line = (x1: number, y1: number, x2: number, y2: number, c = GRID, w = 1, dash = '') =>
  `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} />`;
export const figure = (h: number, label: string, body: string, cap: string) =>
  `<figure class="g3-figure"><svg viewBox="0 0 320 ${h}" role="img" aria-label="${label}" class="g3-fig-svg">${body}</svg><figcaption class="g3-fig-cap">${cap}</figcaption></figure>`;

// 1.1 世帯所得の分布（2000万円以上の1.6%は右端の注記）
function income(): string {
  const p = [5.8, 12.2, 13.5, 13.0, 9.6, 9.1, 7.5, 6.2, 4.9, 4.3, 3.1, 2.3, 1.9, 1.4, 1.0, 0.7, 0.7, 0.3, 0.5, 0.3];
  const x0 = 34, w = 13.6, yb = 196, k = 10;
  const X = (man: number) => x0 + (man / 100) * w;
  let s = '';
  for (const g of [0, 5, 10]) s += line(x0, yb - g * k, x0 + 20 * w, yb - g * k) + text(x0 - 5, yb - g * k + 4, `${g}%`, { a: 'end' });
  p.forEach((v, i) => { s += `<rect x="${n1(x0 + i * w)}" y="${n1(yb - v * k)}" width="${n1(w - 1)}" height="${n1(v * k)}" fill="${MAIN}" fill-opacity="${i === 2 ? 0.85 : 0.4}" />`; });
  s += line(x0, yb, x0 + 20 * w, yb, '#94a3b8');
  for (const t of [0, 500, 1000, 1500, 2000]) s += text(X(t), yb + 17, `${t}`);
  s += text(170, yb + 36, '1世帯の1年間の所得（万円）');
  s += line(X(451), 40, X(451), yb, INK, 1.8) + text(X(451) + 5, 24, '中央値 451万円', { a: 'start', c: INK, b: true });
  s += line(X(575.2), 62, X(575.2), yb, RED, 1.8, '5 3') + text(X(575.2) + 6, 66, '平均 575万2千円', { a: 'start', c: RED, b: true });
  s += text(X(960), 92, '平均以下の世帯が61.5%', { a: 'start' });
  return figure(238, '2024年の世帯所得の分布。200万円台が最も多く、中央値451万円、平均575万2千円', s,
    '2024年の世帯所得の分布。棒1本が100万円の幅です。濃い棒が最も割合の大きい200万円台（13.5%）で、2000万円以上の1.6%は描いていません。厚生労働省「2025年 国民生活基礎調査」の数値から作成。');
}

// 1.6 那覇と札幌の月平均気温の箱ひげ図
function citybox(): string {
  const X = (t: number) => 40 + (t + 5) * 6.8;
  const box = (y: number, v: number[], name: string, c: string) => {
    const [a, q1, q2, q3, b] = v;
    return text(X(q2), y - 26, name, { c: INK, b: true, z: 13.5 })
      + line(X(a), y, X(q1), y, SUB, 1.5) + line(X(q3), y, X(b), y, SUB, 1.5)
      + line(X(a), y - 9, X(a), y + 9, SUB, 1.5) + line(X(b), y - 9, X(b), y + 9, SUB, 1.5)
      + `<rect x="${n1(X(q1))}" y="${y - 16}" width="${n1(X(q3) - X(q1))}" height="32" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="1.6" />`
      + line(X(q2), y - 16, X(q2), y + 16, c, 2.8);
  };
  let s = '';
  for (const t of [0, 10, 20, 30]) s += line(X(t), 14, X(t), 176) + text(X(t), 193, `${t}℃`);
  s += box(56, [17.3, 19.05, 23.35, 27.55, 29.1], '那覇', '#c2570c') + box(136, [-3.2, 0.1, 9.7, 17.8, 22.3], '札幌', MAIN);
  return figure(204, '那覇と札幌の月平均気温の箱ひげ図。札幌の箱の長さは那覇の約2倍', s,
    '月平均気温12か月分の箱ひげ図。箱の長さ（四分位範囲）は那覇が8.5℃、札幌が17.7℃です。気象庁の平年値（1991〜2020年）から作成。');
}

// 1.2 東京 2025年8月の日最高気温のヒストグラム
function augtemp(): string {
  const f = [1, 2, 5, 5, 14, 4];
  const x0 = 38, w = 44, yb = 178, k = 10;
  const X = (t: number) => x0 + ((t - 27) / 2) * w;
  let s = '';
  for (const g of [0, 5, 10, 15]) s += line(x0, yb - g * k, x0 + 6 * w, yb - g * k) + text(x0 - 6, yb - g * k + 4, `${g}`, { a: 'end' });
  f.forEach((v, i) => { s += `<rect x="${x0 + i * w}" y="${yb - v * k}" width="${w}" height="${v * k}" fill="${MAIN}" fill-opacity="0.35" stroke="${MAIN}" stroke-width="1.2" />` + text(x0 + i * w + (i === 3 ? 15 : w / 2), yb - v * k - 5, `${v}日`, { c: INK }); });
  s += line(x0, yb, x0 + 6 * w, yb, '#94a3b8');
  for (let t = 27; t <= 39; t += 2) s += text(X(t), yb + 17, `${t}`);
  s += text(x0 + 3 * w, yb + 36, '日最高気温（℃）');
  s += line(X(34.45), 20, X(34.45), yb, RED, 1.8, '5 3') + text(X(34.45) - 6, 30, '平均 34.4℃', { a: 'end', c: RED, b: true });
  return figure(222, '東京の2025年8月の日最高気温のヒストグラム。35度以上37度未満が14日で最も多い', s,
    '東京の2025年8月の日最高気温31日分。階級は「27℃以上29℃未満」のように、下の端を含み上の端を含みません。気象庁の観測値から作成。');
}

// 1.5 と 5.1 気温とアイスクリーム支出（2025年1〜12月）
const TEMP = [6.6, 6.5, 10.7, 15.6, 19.2, 24.7, 28.4, 29.6, 26.5, 18.5, 12.8, 8.4];
const ICE = [643, 581, 781, 930, 1127, 1423, 1854, 1906, 1324, 902, 740, 834];
function ice(fit: boolean): string {
  const X = (t: number) => 48 + t * 8, Y = (v: number) => 214 - v * 0.095;
  let s = '';
  for (const g of [0, 500, 1000, 1500, 2000]) s += line(48, Y(g), 304, Y(g)) + text(43, Y(g) + 4, `${g}`, { a: 'end' });
  for (const t of [0, 10, 20, 30]) s += text(X(t), 231, `${t}`);
  s += text(172, 250, '東京の月平均気温（℃）') + text(6, 14, '1世帯の支出（円）', { a: 'start' });
  if (fit) s += line(X(6.6), Y(226.8 + 49.02 * 6.6), X(28.4), Y(226.8 + 49.02 * 28.4), RED, 2);
  // [dx, dy, anchor]：点と重ならない位置に月を書く
  const pos: Record<number, [number, number, string]> = { 1: [-7, -4, 'end'], 2: [-7, 13, 'end'], 3: [-2, 19, 'middle'], 4: [2, 19, 'middle'], 5: [-7, -7, 'end'], 6: [-9, 0, 'end'], 7: [-9, 1, 'end'], 8: [8, 2, 'start'], 9: [9, 8, 'start'], 10: [9, 8, 'start'], 11: [7, 14, 'start'], 12: [0, -10, 'middle'] };
  TEMP.forEach((t, i) => {
    const m = i + 1, used = m % 2 === 1;
    s += `<circle cx="${n1(X(t))}" cy="${n1(Y(ICE[i]))}" r="4.6" fill="${fit && !used ? '#fff' : MAIN}" stroke="${MAIN}" stroke-width="1.8" />`;
    const [dx, dy, a] = pos[m] ?? [8, 12, 'start'];
    s += text(X(t) + dx, Y(ICE[i]) + dy, `${m}月`, { a, c: INK });
  });
  return s;
}
const ICE_SRC = '気象庁の観測値と、総務省「家計調査」（二人以上の世帯）の月別支出から作成。';

// 3.2 17歳男子の身長と正規分布
function height(): string {
  const v: Record<number, number> = { 150: .3, 151: .5, 152: .4, 153: .8, 154: 1.8, 155: 2.2, 156: 4, 157: 4.2, 158: 6.2, 159: 9, 160: 14.2, 161: 19.6, 162: 21.7, 163: 27.7, 164: 35.1, 165: 44.2, 166: 51.9, 167: 54.8, 168: 58.8, 169: 66.1, 170: 71.3, 171: 70.4, 172: 66.6, 173: 56.3, 174: 56.3, 175: 50.2, 176: 46, 177: 36.5, 178: 28.7, 179: 24.9, 180: 18.3, 181: 13.4, 182: 11.8, 183: 8.2, 184: 5, 185: 4.9, 186: 3, 187: 1.2, 188: 1.5, 189: .8, 190: .2 };
  const w = 6.8, X = (h: number) => 34 + (h - 149.5) * w, yb = 176, k = 20;
  let s = '';
  for (const g of [0, 2, 4, 6]) s += line(34, yb - g * k, X(190.5), yb - g * k) + text(29, yb - g * k + 4, `${g}%`, { a: 'end' });
  for (const [h, p] of Object.entries(v)) s += `<rect x="${n1(X(+h - 0.5))}" y="${n1(yb - (p / 10) * k)}" width="${n1(w - 0.8)}" height="${n1((p / 10) * k)}" fill="${+h >= 180 ? '#c2570c' : MAIN}" fill-opacity="${+h >= 180 ? 0.8 : 0.35}" />`;
  let pts = '';
  for (let h = 149.5; h <= 190.5; h += 0.5) pts += `${n1(X(h))},${n1(yb - (100 / (Math.sqrt(2 * Math.PI) * 5.99)) * Math.exp(-((h - 170.6) ** 2) / (2 * 5.99 ** 2)) * k)} `;
  s += `<polyline points="${pts.trim()}" fill="none" stroke="${INK}" stroke-width="2" />` + line(34, yb, X(190.5), yb, '#94a3b8');
  for (const h of [150, 160, 170, 180, 190]) s += text(X(h), yb + 17, `${h}`);
  s += text(174, yb + 36, '身長（cm）') + text(X(170.6), 18, '平均 170.6cm', { c: INK, b: true });
  s += text(X(181), 118, '180cm以上', { a: 'start', c: '#9a3412', b: true }) + text(X(181), 134, '6.9%', { a: 'start', c: '#9a3412', b: true });
  return figure(220, '17歳男子の身長の分布と、平均170.6cm、標準偏差5.99cmの正規分布', s,
    '棒は1cmごとの割合、曲線は平均170.6cm、標準偏差5.99cmの正規分布です。端のほうの、ごくわずかな割合は省いています。文部科学省「令和7年度 学校保健統計調査」の数値から作成。');
}

// 1.4 消費者物価指数と3項移動平均
function cpi(): string {
  const c = [99.3, 98.9, 99.2, 99.7, 100.0, 99.9, 100.1, 100.3, 100.1, 100.7, 101.0, 100.9];
  const X = (m: number) => 52 + (m - 1) * 23, Y = (v: number) => 176 - (v - 98.5) * 54;
  let s = '';
  for (const g of [98.5, 99, 99.5, 100, 100.5, 101]) s += line(44, Y(g), 312, Y(g)) + text(39, Y(g) + 4, g.toFixed(1), { a: 'end' });
  for (const m of [1, 3, 5, 7, 9, 11]) s += text(X(m), 194, `${m}月`);
  s += `<polyline points="${c.map((v, i) => `${X(i + 1)},${n1(Y(v))}`).join(' ')}" fill="none" stroke="#94a3b8" stroke-width="1.8" />`;
  c.forEach((v, i) => { s += `<circle cx="${X(i + 1)}" cy="${n1(Y(v))}" r="3.2" fill="#94a3b8" />`; });
  const ma = c.slice(1, -1).map((_, i) => (c[i] + c[i + 1] + c[i + 2]) / 3);
  s += `<polyline points="${ma.map((v, i) => `${X(i + 2)},${n1(Y(v))}`).join(' ')}" fill="none" stroke="${MAIN}" stroke-width="3" />`;
  s += line(54, 216, 76, 216, '#94a3b8', 1.8) + text(81, 220, '各月の指数', { a: 'start' });
  s += line(170, 216, 192, 216, MAIN, 3) + text(197, 220, '3項移動平均', { a: 'start', c: MAIN });
  return figure(228, '2025年の消費者物価指数の月別の値と3項移動平均', s,
    '2025年の消費者物価指数（全国、総合、2025年=100）。変化が見えるように縦軸を98.5から始めているので、傾きは実際より急に見えます。総務省統計局の公表値から作成。');
}

export const FIGURES: Record<string, string> = {
  income: income(),
  citybox: citybox(),
  augtemp: augtemp(),
  icescatter: figure(258, '2025年の月平均気温とアイスクリーム支出の散布図。右上がりに並ぶ', ice(false),
    `2025年1月から12月までの12点。横が東京の月平均気温、縦がアイスクリームとシャーベットの支出です。${ICE_SRC}`),
  iceline: figure(258, '気温とアイスクリーム支出の散布図と回帰直線', ice(true),
    `塗った点は直線を求めるのに使った奇数月、白い点は使わなかった偶数月です。直線は使った6か月の気温の範囲だけに引いています。${ICE_SRC}`),
  height: height(),
  cpi: cpi(),
};
