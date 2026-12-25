// src/components/Figures.tsx
// 本文の [[key]] に入る図。画面（App.tsx）と静的HTML（scripts/prerender.ts）の両方がここから出す。
// 図の数値はこのファイルだけに置く（scripts 側に写しは無し）
import React from 'react';

export function renderFigure(name: string): React.ReactElement | null {
  if (name === 'rejection') {
    const cxc = 170, yb = 116, ph = 84, sc = 46; // x in ~[-3.4,3.4]
    const c = 2.064; // 本文の例：自由度24の両側5%
    const px = (x: number) => cxc + x * sc;
    const py = (y: number) => yb - y * ph;
    const f = (x: number) => Math.pow(1 + (x * x) / 24, -12.5); // 自由度24のt分布の形
    const build = (from: number, to: number) => {
      let pts = `${px(from).toFixed(1)},${yb} `;
      for (let x = from; x <= to + 1e-9; x += 0.1) pts += `${px(x).toFixed(1)},${py(f(x)).toFixed(1)} `;
      pts += `${px(to).toFixed(1)},${yb}`;
      return pts;
    };
    let curve = '';
    for (let x = -3.4; x <= 3.4001; x += 0.1) curve += `${px(x).toFixed(1)},${py(f(x)).toFixed(1)} `;
    return (
      <figure className="g3-figure">
        <svg viewBox="0 0 340 180" role="img" aria-label="本文の例の棄却域：自由度24のt分布で、±2.064より外側が棄却域。t=−2.5は左の棄却域に入る" className="g3-fig-svg">
          <polygon points={build(-3.4, -c)} fill="#dc2626" fillOpacity={0.45} />
          <polygon points={build(-c, c)} fill="var(--primary)" fillOpacity={0.12} />
          <polygon points={build(c, 3.4)} fill="#dc2626" fillOpacity={0.45} />
          <polyline points={curve.trim()} fill="none" stroke="#475569" strokeWidth={1.8} />
          <line x1={px(-3.4)} y1={yb} x2={px(3.4)} y2={yb} stroke="#94a3b8" strokeWidth={1} />
          <line x1={px(-c)} y1={yb} x2={px(-c)} y2={py(f(c)) - 4} stroke="#b91c1c" strokeWidth={1.3} strokeDasharray="3 2" />
          <line x1={px(c)} y1={yb} x2={px(c)} y2={py(f(c)) - 4} stroke="#b91c1c" strokeWidth={1.3} strokeDasharray="3 2" />
          <text x={cxc} y={py(0.42)} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--primary-hover)">採択域</text>
          <text x={cxc} y={py(0.42) + 16} textAnchor="middle" fontSize={12} fill="#64748b">H₀を棄却しない（95%）</text>
          <text x={px(-3.0)} y={py(0.05) - 5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#b91c1c">棄却域</text>
          <text x={px(2.7)} y={py(0.05) - 5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#b91c1c">棄却域</text>
          <text x={px(-c)} y={yb + 18} textAnchor="middle" fontSize={12} fill="#334155">−2.064</text>
          <text x={px(c)} y={yb + 18} textAnchor="middle" fontSize={12} fill="#334155">＋2.064</text>
          <text x={px(-2.7)} y={yb + 33} textAnchor="middle" fontSize={12} fill="#b91c1c">2.5%</text>
          <text x={px(2.7)} y={yb + 33} textAnchor="middle" fontSize={12} fill="#b91c1c">2.5%</text>
          <line x1={px(-2.5)} y1={yb} x2={px(-2.5)} y2={40} stroke="#0f172a" strokeWidth={1.8} />
          <circle cx={px(-2.5)} cy={yb} r={3.5} fill="#0f172a" />
          <text x={px(-2.5)} y={33} textAnchor="middle" fontSize={13} fontWeight={700} fill="#0f172a">t=−2.5</text>
          <text x={cxc} y={yb + 56} textAnchor="middle" fontSize={12} fill="#64748b">横軸：検定統計量 t</text>
        </svg>
        <figcaption className="g3-fig-cap">本文の例（自由度24、有意水準5%の両側検定）です。両裾の赤い部分が<strong>棄却域</strong>で、2.5%ずつあります。境目の値（臨界値）は±2.064です。検定統計量が赤い部分に入れば帰無仮説 H₀ を棄却し、中央の採択域に入れば棄却しません。t=−2.5 は左の赤い部分に入るので、H₀ を棄却します。</figcaption>
      </figure>
    );
  }
  if (name === 'graphtypes') {
    const cols = ['#12864b', '#f0913a', '#5b8def', '#e0607e'];
    // pie slices (棒: skip). build a 3-slice pie path
    const pie = (cx: number, cy: number, r: number) => {
      const segs = [0.45, 0.35, 0.2]; let a0 = -Math.PI / 2; const paths: React.ReactNode[] = [];
      segs.forEach((s, i) => { const a1 = a0 + s * 2 * Math.PI; const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1); const large = s > 0.5 ? 1 : 0; paths.push(<path key={i} d={`M${cx},${cy} L${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${large} 1 ${x1.toFixed(1)},${y1.toFixed(1)} Z`} fill={cols[i]} fillOpacity={0.75} />); a0 = a1; });
      return paths;
    };
    return (
      <figure className="g3-figure">
        <svg viewBox="0 0 344 208" role="img" aria-label="代表的なグラフ：棒グラフ・円グラフ・折れ線グラフ・散布図" className="g3-fig-svg">
          {/* 棒グラフ（左上） */}
          <g>
            {[26, 40, 32, 52].map((h, i) => <rect key={i} x={22 + i * 13} y={72 - h} width={9} height={h} rx={1.5} fill="var(--primary)" fillOpacity={0.75} />)}
            <line x1={20} y1={72} x2={80} y2={72} stroke="#cbd5e1" strokeWidth={1} />
            <text x={50} y={96} textAnchor="middle" fontSize={14} fontWeight={700} fill="#475569">棒グラフ</text>
            <text x={50} y={112} textAnchor="middle" fontSize={13} fill="#64748b">量の比較</text>
          </g>
          {/* 円グラフ（右上） */}
          <g>{pie(258, 46, 28)}<text x={258} y={96} textAnchor="middle" fontSize={14} fontWeight={700} fill="#475569">円グラフ</text><text x={258} y={112} textAnchor="middle" fontSize={13} fill="#64748b">構成比</text></g>
          {/* 折れ線（左下） */}
          <g>
            <polyline points="22,152 36,136 50,144 64,122 78,128" fill="none" stroke="var(--primary)" strokeWidth={2.2} />
            {[[22, 152], [36, 136], [50, 144], [64, 122], [78, 128]].map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={2.6} fill="var(--primary)" />)}
            <line x1={20} y1={164} x2={80} y2={164} stroke="#cbd5e1" strokeWidth={1} />
            <text x={50} y={188} textAnchor="middle" fontSize={14} fontWeight={700} fill="#475569">折れ線</text>
            <text x={50} y={204} textAnchor="middle" fontSize={13} fill="#64748b">時間の変化</text>
          </g>
          {/* 散布図（右下） */}
          <g>
            {[[228, 150], [238, 142], [242, 152], [250, 134], [258, 140], [264, 126], [272, 132], [234, 154], [254, 146]].map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={2.5} fill="var(--primary)" fillOpacity={0.7} />)}
            <line x1={224} y1={164} x2={278} y2={164} stroke="#cbd5e1" strokeWidth={1} />
            <line x1={224} y1={164} x2={224} y2={122} stroke="#cbd5e1" strokeWidth={1} />
            <text x={251} y={188} textAnchor="middle" fontSize={14} fontWeight={700} fill="#475569">散布図</text>
            <text x={251} y={204} textAnchor="middle" fontSize={13} fill="#64748b">2変数の関係</text>
          </g>
        </svg>
        <figcaption className="g3-fig-cap">グラフは「何を伝えたいか」で選びます。<strong>棒グラフ</strong>は量の大小、<strong>円グラフ</strong>は全体に占める割合、<strong>折れ線グラフ</strong>は時間による変化、<strong>散布図</strong>は2つの量の関係を見るのに向いています。</figcaption>
      </figure>
    );
  }
  if (name === 'boxplot') return (
    <figure className="g3-figure">
      <svg viewBox="0 0 400 130" role="img" aria-label="箱ひげ図：最小値・Q1・中央値・Q3・最大値と外れ値。箱の長さがIQR" className="g3-fig-svg">
        <line x1={50} y1={62} x2={112} y2={62} stroke="#64748b" strokeWidth={1.5} />
        <line x1={222} y1={62} x2={284} y2={62} stroke="#64748b" strokeWidth={1.5} />
        <line x1={50} y1={47} x2={50} y2={77} stroke="#64748b" strokeWidth={1.5} />
        <line x1={284} y1={47} x2={284} y2={77} stroke="#64748b" strokeWidth={1.5} />
        <rect x={112} y={40} width={110} height={44} fill="var(--primary)" fillOpacity={0.15} stroke="var(--primary)" strokeWidth={1.6} />
        <line x1={167} y1={40} x2={167} y2={84} stroke="var(--primary)" strokeWidth={2.6} />
        <circle cx={344} cy={62} r={4.5} fill="none" stroke="#dc2626" strokeWidth={1.6} />
        <line x1={112} y1={30} x2={222} y2={30} stroke="#94a3b8" strokeWidth={1} />
        <line x1={112} y1={30} x2={112} y2={36} stroke="#94a3b8" strokeWidth={1} />
        <line x1={222} y1={30} x2={222} y2={36} stroke="#94a3b8" strokeWidth={1} />
        <text x={167} y={22} textAnchor="middle" fontSize={15} fontWeight={700} fill="#475569">IQR=Q₃−Q₁</text>
        <text x={50} y={112} textAnchor="middle" fontSize={15} fill="#64748b">最小値</text>
        <text x={112} y={112} textAnchor="middle" fontSize={15} fontWeight={700} fill="var(--primary)">Q₁</text>
        <text x={167} y={112} textAnchor="middle" fontSize={15} fontWeight={700} fill="var(--primary)">中央値</text>
        <text x={222} y={112} textAnchor="middle" fontSize={15} fontWeight={700} fill="var(--primary)">Q₃</text>
        <text x={284} y={112} textAnchor="middle" fontSize={15} fill="#64748b">最大値</text>
        <text x={344} y={112} textAnchor="middle" fontSize={15} fill="#b91c1c">外れ値</text>
      </svg>
      <figcaption className="g3-fig-cap">箱ひげ図の読み方です。箱の左端が Q₁、右端が Q₃ で、箱の長さが四分位範囲（IQR）です。箱の中の線が中央値を表します。ひげは外れ値を除いた最小値と最大値まで伸び、その外側の赤い点が外れ値です。</figcaption>
    </figure>
  );
  if (name === 'histshapes') {
    const panels: { label: string; h: (i: number) => number }[] = [
      { label: '左右対称（山型）', h: (i) => Math.exp(-((i - 3.5) ** 2) / 4) },
      { label: '右裾が長い（右歪み）', h: (i) => Math.exp(-((i - 1.5) ** 2) / 2.2) + 0.15 * Math.exp(-((i - 5) ** 2) / 6) },
      { label: '左裾が長い（左歪み）', h: (i) => Math.exp(-((i - 5.5) ** 2) / 2.2) + 0.15 * Math.exp(-((i - 2) ** 2) / 6) },
      { label: '双峰型（2つの山）', h: (i) => Math.exp(-((i - 1.5) ** 2) / 1.6) + Math.exp(-((i - 5.5) ** 2) / 1.6) },
    ];
    const bins = 8, pw = 155, gap = 12, ph = 50, x0 = 6, rowGap = 90;
    const nodes: React.ReactNode[] = [];
    panels.forEach((p, pi) => {
      const col = pi % 2, row = Math.floor(pi / 2);
      const px = x0 + col * (pw + gap);
      const baseY = 60 + row * rowGap;
      const hs = Array.from({ length: bins }, (_, i) => p.h(i));
      const mx = Math.max(...hs);
      hs.forEach((hv, i) => {
        const bw = pw / bins;
        const bh = (hv / mx) * ph;
        nodes.push(<rect key={`${pi}-${i}`} x={px + i * bw + 0.8} y={baseY - bh} width={bw - 1.6} height={bh} fill="var(--primary)" fillOpacity={0.7} />);
      });
      nodes.push(<line key={`${pi}-b`} x1={px} y1={baseY} x2={px + pw} y2={baseY} stroke="#cbd5e1" strokeWidth={1} />);
      nodes.push(<text key={`${pi}-l`} x={px + pw / 2} y={baseY + 20} textAnchor="middle" fontSize={13} fill="#475569">{p.label}</text>);
    });
    return (
      <figure className="g3-figure">
        <svg viewBox="0 0 340 190" role="img" aria-label="ヒストグラムの4つの形：左右対称・右歪み・左歪み・双峰" className="g3-fig-svg">{nodes}</svg>
        <figcaption className="g3-fig-cap"><strong>左右対称</strong>なら平均の近くに集まっています。<strong>右歪み</strong>は少数の大きな値が裾を引く形で、所得が例です。<strong>左歪み</strong>はその逆で、やさしい試験の点が例です。<strong>双峰型</strong>は山が2つあり、性質の違う集団が混ざっている可能性があります。</figcaption>
      </figure>
    );
  }
  if (name === 'deviation') {
    const x0 = 30, x1 = 314, axisY = 62;
    const X = (v: number) => x0 + ((v - 6) / 8) * (x1 - x0);
    const vals = [6, 8, 10, 12, 14];
    const devs = ['−4', '−2', '0', '+2', '+4'];
    const mean = 10, Xm = X(mean);
    return (
      <figure className="g3-figure">
        <svg viewBox="0 0 344 100" role="img" aria-label="6,8,10,12,14 の各データと平均10との偏差" className="g3-fig-svg">
          <line x1={x0 - 6} y1={axisY} x2={x1 + 6} y2={axisY} stroke="#cbd5e1" strokeWidth={1.2} />
          <line x1={Xm} y1={24} x2={Xm} y2={axisY + 18} stroke="#64748b" strokeWidth={1.4} strokeDasharray="3 2" />
          <text x={Xm} y={17} textAnchor="middle" fontSize={13} fontWeight={700} fill="#64748b">平均10</text>
          {vals.map((v, i) => {
            const x = X(v); const zero = v === mean; const neg = v < mean;
            const col = zero ? '#64748b' : neg ? '#5b8def' : '#e0607e';
            return (<g key={i}>
              <circle cx={x} cy={axisY} r={3.4} fill="var(--primary)" />
              <text x={x} y={axisY + 19} textAnchor="middle" fontSize={13} fill="#475569">{v}</text>
              <text x={x} y={axisY - 11} textAnchor="middle" fontSize={13} fontWeight={700} fill={col}>{devs[i]}</text>
            </g>);
          })}
        </svg>
        <figcaption className="g3-fig-cap">点の上の数が、平均10との差である<strong>偏差</strong>です。平均より小さい側は負、大きい側は正で、打ち消し合うため<strong>偏差の合計は0</strong>になります。分散では、偏差を2乗してから平均します。</figcaption>
      </figure>
    );
  }
  if (name === 'ogive') {
    const x0 = 46, y0 = 90, pw = 268, ph = 62;
    const X = (s: number) => x0 + ((s - 40) / 60) * pw;
    const Y = (c: number) => y0 - c * ph;
    const data: [number, number][] = [[50, 0], [60, 0.20], [70, 0.60], [80, 0.90], [90, 1]];
    const line = data.map(([s, c]) => `${X(s).toFixed(1)},${Y(c).toFixed(1)}`).join(' ');
    const medS = 67.5;
    return (
      <figure className="g3-figure">
        <svg viewBox="0 0 344 122" role="img" aria-label="累積相対度数グラフ（オージャイブ）からの中央値の読み取り" className="g3-fig-svg">
          <line x1={x0} y1={y0} x2={x0 + pw} y2={y0} stroke="#cbd5e1" strokeWidth={1} />
          <line x1={x0} y1={y0} x2={x0} y2={y0 - ph - 4} stroke="#cbd5e1" strokeWidth={1} />
          <line x1={x0} y1={Y(0.5)} x2={X(medS)} y2={Y(0.5)} stroke="#e0607e" strokeWidth={1.3} strokeDasharray="3 2" />
          <line x1={X(medS)} y1={Y(0.5)} x2={X(medS)} y2={y0} stroke="#e0607e" strokeWidth={1.3} strokeDasharray="3 2" />
          <polyline points={line} fill="none" stroke="var(--primary)" strokeWidth={2} />
          {data.map(([s, c], i) => <circle key={i} cx={X(s)} cy={Y(c)} r={2.2} fill="var(--primary)" />)}
          <text x={x0 - 6} y={Y(0.5) + 4} textAnchor="end" fontSize={13} fontWeight={700} fill="#e0607e">0.5</text>
          <text x={x0 - 6} y={Y(1) + 4} textAnchor="end" fontSize={13} fill="#64748b">1.0</text>
          <text x={x0 - 6} y={y0 + 4} textAnchor="end" fontSize={13} fill="#64748b">0</text>
          <text x={X(medS)} y={y0 + 16} textAnchor="middle" fontSize={14} fontWeight={700} fill="#e0607e">中央値≈67.5</text>
          <text x={x0 + pw} y={y0 + 16} textAnchor="end" fontSize={13} fill="#64748b">点数 →</text>
          <text x={x0 - 8} y={y0 - ph - 10} textAnchor="start" fontSize={13} fill="#64748b">累積相対度数</text>
        </svg>
        <figcaption className="g3-fig-cap">累積相対度数のグラフです。横軸は階級の上限の点数、縦軸はその点までに全体の何割が入るかを表します。<strong>縦軸の0.5から水平にたどり、折れ線と交わった点の横軸が中央値</strong>で、上の度数分布表では約67.5点です。</figcaption>
      </figure>
    );
  }
  if (name === 'sampling') {
    const panels = [{ title: '単純無作為', cx: 8 }, { title: '層化', cx: 116 }, { title: 'クラスター', cx: 224 }];
    const pw = 96, py = 22, ph = 94;
    let seed = 3;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const nodes: React.ReactNode[] = [];
    panels.forEach((p) => {
      nodes.push(<text key={p.title + 't'} x={p.cx + pw / 2} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill="#334155">{p.title}</text>);
      nodes.push(<rect key={p.title + 'r'} x={p.cx} y={py} width={pw} height={ph} rx={6} fill="none" stroke="#cbd5e1" strokeWidth={1} />);
      if (p.title === '層化') for (let b = 0; b < 3; b++) nodes.push(<rect key={p.title + 'b' + b} x={p.cx} y={py + b * (ph / 3)} width={pw} height={ph / 3} fill={b % 2 ? 'var(--primary)' : '#f59e0b'} fillOpacity={0.16} />);
      // 選んだ集まりの枠。点の色も同じ枠で決めるので、枠の中は全員が濃い点、枠の外は灰色になる
      const frames = p.title === 'クラスター' ? [{ x: p.cx + 4, y: py + 6 }, { x: p.cx + pw / 2 + 4, y: py + ph / 2 - 2 }] : [];
      const FW = 40, FH = 42;
      frames.forEach((fr, k) => nodes.push(<rect key={p.title + 'k' + k} x={fr.x} y={fr.y} width={FW} height={FH} rx={4} fill="var(--primary)" fillOpacity={0.14} stroke="var(--primary)" strokeWidth={1.2} />));
      for (let i = 0; i < 26; i++) {
        const dx = p.cx + 8 + rnd() * (pw - 16), dy = py + 8 + rnd() * (ph - 16);
        let picked = false;
        if (p.title === '単純無作為') picked = rnd() < 0.28;
        else if (p.title === '層化') picked = rnd() < 0.28;
        else {
          // 枠からの距離（負なら内側）。枠線にかかる点は、内か外かが読めないので描かない
          const gap = Math.min(...frames.map((fr) => Math.max(fr.x - dx, dx - fr.x - FW, fr.y - dy, dy - fr.y - FH)));
          if (Math.abs(gap) < 3.2) continue;
          picked = gap < 0;
        }
        nodes.push(<circle key={p.title + 'd' + i} cx={dx.toFixed(1)} cy={dy.toFixed(1)} r={2.4} fill={picked ? 'var(--primary)' : '#cbd5e1'} />);
      }
    });
    return (
      <figure className="g3-figure">
        <svg viewBox="0 0 328 140" role="img" aria-label="標本抽出法：単純無作為・層化・クラスターの違い" className="g3-fig-svg">
          {nodes}
          <text x={164} y={135} textAnchor="middle" fontSize={12} fill="#64748b">濃い点＝標本に選ばれた個体</text>
        </svg>
        <figcaption className="g3-fig-cap"><strong>単純無作為抽出</strong>は母集団全体から同じ確率でばらばらに選びます。<strong>層化抽出</strong>は似た者どうしの層（年代など）に分け、どの層からも選びます。<strong>クラスター抽出</strong>（集落抽出）は学校や地区などの集まりを選び、選んだ集まりの全員を調べます。</figcaption>
      </figure>
    );
  }
  if (name === 'venn') return (
    <figure className="g3-figure">
      <svg viewBox="0 0 320 172" role="img" aria-label="加法定理のベン図：A∪B は A と B を足して重なり A∩B を引く" className="g3-fig-svg">
        <circle cx={124} cy={84} r={62} fill="var(--primary)" fillOpacity={0.16} stroke="var(--primary)" strokeWidth={1.8} />
        <circle cx={196} cy={84} r={62} fill="#f59e0b" fillOpacity={0.14} stroke="#d97706" strokeWidth={1.8} />
        <text x={86} y={62} textAnchor="middle" fontSize={17} fontWeight={800} fill="var(--primary)">A</text>
        <text x={234} y={62} textAnchor="middle" fontSize={17} fontWeight={800} fill="#b45309">B</text>
        <text x={160} y={80} textAnchor="middle" fontSize={12} fontWeight={700} fill="#334155">A∩B</text>
        <text x={160} y={96} textAnchor="middle" fontSize={12} fill="#64748b">（重なり）</text>
        <text x={160} y={162} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#334155">P(A∪B)＝P(A)＋P(B)−P(A∩B)</text>
      </svg>
      <figcaption className="g3-fig-cap">A と B の確率をそのまま足すと、重なりの A∩B を<strong>2回数えて</strong>しまいます。そこで重なりの分 P(A∩B) を1回引きます。A と B が同時に起こらない（排反）なら重なりが無いので、そのまま足せます。</figcaption>
    </figure>
  );
  if (name === 'bayes-tree') return (
    <figure className="g3-figure">
      <svg viewBox="0 0 380 310" role="img" aria-label="検査の樹形図：病気1%・検査の感度90%・偽陽性率5%から、陽性と出た人のうち本当に病気の人の割合を求める" className="g3-fig-svg">
        <circle cx={20} cy={115} r={4} fill="#334155" />
        <line x1={20} y1={115} x2={110} y2={45} stroke="#94a3b8" strokeWidth={1.5} />
        <line x1={20} y1={115} x2={110} y2={185} stroke="#94a3b8" strokeWidth={1.5} />
        <text x={60} y={70} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--primary)">病気 1%</text>
        <text x={60} y={168} textAnchor="middle" fontSize={14} fontWeight={700} fill="#475569">健康 99%</text>
        <circle cx={110} cy={45} r={4} fill="var(--primary)" />
        <circle cx={110} cy={185} r={4} fill="#94a3b8" />
        <line x1={110} y1={45} x2={230} y2={15} stroke="#94a3b8" strokeWidth={1.5} />
        <line x1={110} y1={45} x2={230} y2={75} stroke="#94a3b8" strokeWidth={1.5} />
        <line x1={110} y1={185} x2={230} y2={155} stroke="#94a3b8" strokeWidth={1.5} />
        <line x1={110} y1={185} x2={230} y2={215} stroke="#94a3b8" strokeWidth={1.5} />
        <text x={175} y={22} textAnchor="middle" fontSize={14} fill="#334155">陽性 90%</text>
        <text x={175} y={68} textAnchor="middle" fontSize={14} fill="#64748b">陰性 10%</text>
        <text x={175} y={162} textAnchor="middle" fontSize={14} fill="#334155">陽性 5%</text>
        <text x={175} y={208} textAnchor="middle" fontSize={14} fill="#64748b">陰性 95%</text>
        <circle cx={230} cy={15} r={5} fill="var(--primary)" />
        <text x={240} y={19} textAnchor="start" fontSize={14} fontWeight={800} fill="var(--primary)">0.9%（病気×陽性）</text>
        <circle cx={230} cy={75} r={4} fill="#cbd5e1" />
        <text x={240} y={79} textAnchor="start" fontSize={14} fill="#64748b">0.1%</text>
        <circle cx={230} cy={155} r={5} fill="var(--primary)" />
        <text x={240} y={159} textAnchor="start" fontSize={14} fontWeight={800} fill="var(--primary)">4.95%（健康×陽性）</text>
        <circle cx={230} cy={215} r={4} fill="#cbd5e1" />
        <text x={240} y={219} textAnchor="start" fontSize={14} fill="#64748b">94.05%</text>
        <text x={190} y={240} textAnchor="middle" fontSize={14} fontWeight={700} fill="#334155">検査結果が「陽性」だった人の内訳</text>
        <text x={190} y={257} textAnchor="middle" fontSize={14} fill="#334155">（全体の0.9%＋4.95%＝5.85%）</text>
        <rect x={40} y={264} width={46.2} height={22} fill="var(--primary)" />
        <rect x={86.2} y={264} width={253.8} height={22} fill="#fca5a5" />
        <text x={70} y={302} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--primary)">本当に病気 15.4%</text>
        <text x={253} y={302} textAnchor="middle" fontSize={14} fontWeight={700} fill="#b91c1c">偽陽性（健康） 84.6%</text>
      </svg>
      <figcaption className="g3-fig-cap">病気の人が1%、感度が90%、健康なのに陽性になる率（偽陽性率）が5%のときの樹形図です。<strong>「陽性」の枝は、病気からと健康からの2本</strong>あります。陽性と出た5.85%のうち、本当に病気なのは0.9%で、割合にすると15.4%です。残りの84.6%は健康な人です。</figcaption>
    </figure>
  );
  if (name === 'corr-panels') {
    // r別の散布図の並置：点の帯の太さの違いを見比べる（決定論的な擬似データ・実データではない）
    const xs = [0.5, 1.4, 2.3, 3.1, 3.8, 4.6, 5.4, 6.2, 6.9, 7.7, 8.6, 9.5];
    const noise = [0.3, -0.6, 0.8, -0.2, 0.5, -0.9, 0.1, 0.7, -0.4, 0.9, -0.7, 0.2];
    const rValues = [0.9, 0.5, 0, -0.5, -0.9];
    const panelW = 58, panelH = 58, gap = 8, x0 = 4, topY = 8;
    // x と noise を平均0・分散1にし、noise から x の成分を除く。こうすると各パネルの相関係数がラベルの r と一致する
    const std = (a: number[]) => { const m = a.reduce((s, v) => s + v, 0) / a.length; const d = Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); return a.map(v => (v - m) / d); };
    const zx = std(xs);
    const zn = std(noise);
    const proj = zn.reduce((s, v, i) => s + v * zx[i], 0) / zn.length;
    const ze = std(zn.map((v, i) => v - proj * zx[i]));
    const genPoints = (r: number) => zx.map((x, i) => ({ x: 5 + x * 2.5, y: 5 + (r * x + Math.sqrt(1 - r * r) * ze[i]) * 2.1 }));
    const toSx = (px: number, v: number) => px + (v / 10) * panelW;
    const toSy = (v: number) => topY + panelH - (v / 10) * panelH;
    return (
      <figure className="g3-figure">
        <svg viewBox={`0 0 ${x0 * 2 + rValues.length * panelW + (rValues.length - 1) * gap} ${topY + panelH + 26}`} role="img" aria-label="相関係数rの値ごとの散布図の見え方：r=0.9,0.5,0,-0.5,-0.9" className="g3-fig-svg">
          {rValues.map((r, ri) => {
            const px = x0 + ri * (panelW + gap);
            const pts = genPoints(r);
            return (
              <g key={ri}>
                <rect x={px} y={topY} width={panelW} height={panelH} fill="none" stroke="#e2e8f0" strokeWidth={1} />
                {pts.map((p, i) => (
                  <circle key={i} cx={toSx(px, p.x)} cy={toSy(p.y)} r={2.2} fill="var(--primary)" fillOpacity={0.75} />
                ))}
                <text x={px + panelW / 2} y={topY + panelH + 16} textAnchor="middle" fontSize={13} fontWeight={700} fill="#334155">r={String(r).replace('-', '−')}</text>
              </g>
            );
          })}
        </svg>
        <figcaption className="g3-fig-cap">相関係数がちょうど r になるように、計算で作った12点です。r=0.9 は右上がりの細い帯、r=0.5 は右上がりでも幅のある雲、r=0 は向きの見えない散らばりです。r=−0.5 と r=−0.9 は右下がりで、−1 に近いほど帯が細くなります。</figcaption>
      </figure>
    );
  }
  if (name === 'proportion-se') {
    // 母比率のSE使い分け：信頼区間はp̂中心、検定はp₀中心（本文の例 n=200, p̂=0.55, p0=0.50 と同じ数値を使う）
    const panelW = 150, panelH = 90, baseY = 118, topY = 20;
    const vMin = 0.30, vMax = 0.70;
    const toX = (px0: number, v: number) => px0 + ((v - vMin) / (vMax - vMin)) * panelW;
    const bell = (center: number, spread: number) => {
      const pts: string[] = [];
      for (let i = 0; i <= 40; i++) {
        const v = vMin + (i / 40) * (vMax - vMin);
        const h = Math.exp(-((v - center) ** 2) / (2 * spread ** 2));
        pts.push(`${vMin + (i / 40) * (vMax - vMin)},${h}`);
      }
      return pts;
    };
    const toPath = (px0: number, center: number, spread: number) => {
      const pts = bell(center, spread).map((p) => {
        const [v, h] = p.split(',').map(Number);
        return `${toX(px0, v)},${baseY - h * (baseY - topY)}`;
      });
      return `M ${toX(px0, vMin)},${baseY} L ${pts.join(' L ')} L ${toX(px0, vMax)},${baseY} Z`;
    };
    const pxA = 6, pxB = 184;
    const seSpread = 0.035; // 本文の例の SE（√(0.5×0.5/200)≒0.0354）
    return (
      <figure className="g3-figure">
        <svg viewBox="0 0 340 158" role="img" aria-label="信頼区間はp̂を中心に、検定はp0を中心に分布を考える" className="g3-fig-svg">
          {/* Panel A: 信頼区間 */}
          <path d={toPath(pxA, 0.55, seSpread)} fill="var(--primary)" fillOpacity={0.18} stroke="var(--primary)" strokeWidth={1.6} />
          <line x1={toX(pxA, 0.55)} y1={baseY} x2={toX(pxA, 0.55)} y2={topY} stroke="var(--primary)" strokeWidth={2} strokeDasharray="3,2" />
          <text x={toX(pxA, 0.55)} y={topY - 6} textAnchor="middle" fontSize={13} fontWeight={800} fill="var(--primary)">p̂=0.55</text>
          <line x1={pxA} y1={baseY} x2={pxA + panelW} y2={baseY} stroke="#94a3b8" strokeWidth={1} />
          <text x={pxA + panelW / 2} y={baseY + 17} textAnchor="middle" fontSize={12} fontWeight={700} fill="#334155">信頼区間：p̂が中心</text>
          <text x={pxA + panelW / 2} y={baseY + 33} textAnchor="middle" fontSize={12} fill="#64748b">SEには手元のp̂を使う</text>
          {/* Panel B: 検定 */}
          <path d={toPath(pxB, 0.50, seSpread)} fill="#f59e0b" fillOpacity={0.16} stroke="#d97706" strokeWidth={1.6} />
          <line x1={toX(pxB, 0.50)} y1={baseY} x2={toX(pxB, 0.50)} y2={topY} stroke="#d97706" strokeWidth={2} strokeDasharray="3,2" />
          <text x={toX(pxB, 0.50)} y={topY - 6} textAnchor="middle" fontSize={13} fontWeight={800} fill="#b45309">p₀=0.50</text>
          <line x1={toX(pxB, 0.55)} y1={baseY} x2={toX(pxB, 0.55)} y2={baseY - 40} stroke="#334155" strokeWidth={1.6} />
          <circle cx={toX(pxB, 0.55)} cy={baseY - 40} r={2.6} fill="#334155" />
          <text x={toX(pxB, 0.55) + 6} y={baseY - 48} fontSize={12} fontWeight={700} fill="#334155">観測値</text>
          <text x={toX(pxB, 0.55) + 6} y={baseY - 34} fontSize={12} fontWeight={700} fill="#334155">p̂=0.55</text>
          <line x1={pxB} y1={baseY} x2={pxB + panelW} y2={baseY} stroke="#94a3b8" strokeWidth={1} />
          <text x={pxB + panelW / 2} y={baseY + 17} textAnchor="middle" fontSize={12} fontWeight={700} fill="#334155">検定：p₀が中心</text>
          <text x={pxB + panelW / 2} y={baseY + 33} textAnchor="middle" fontSize={12} fill="#64748b">SEには仮定したp₀を使う</text>
        </svg>
        <figcaption className="g3-fig-cap">標本比率が同じ0.55でも、目的によって分布の中心が変わります。<strong>信頼区間</strong>では p がわからないので、手元の p̂ を中心に置きます（左）。<strong>検定</strong>では p=p₀ が正しいと仮定するので、p₀ を中心に置きます（右）。右の図で、p̂ が p₀ から標準誤差の何個分離れているかを表す数が、検定統計量 z です。</figcaption>
      </figure>
    );
  }
  if (name === 'clt-stages') {
    // CLT：母集団が歪んでいても n が増えると標本平均の分布が正規に近づき、幅も狭まる（イメージ図・実シミュレーションではない）
    // 母集団（0〜6の値の確率）を n 回たたみ込んで、標本平均の分布を計算する。横軸は4枚とも同じ 0〜6
    const w = [0.30, 0.60, 1.00, 0.70, 0.40, 0.25, 0.15];
    const tot = w.reduce((s, v) => s + v, 0);
    const pop = w.map(v => v / tot);
    const sumDist = (n: number) => { let d = [1]; for (let k = 0; k < n; k++) { const e = new Array(d.length + 6).fill(0); d.forEach((a, i) => pop.forEach((b, j) => { e[i + j] += a * b; })); d = e; } return d; };
    const stages = [{ label: '母集団', n: 1 }, { label: 'n=2', n: 2 }, { label: 'n=5', n: 5 }, { label: 'n=30', n: 30 }];
    const pw = 74, gap = 10, ph = 54, baseY = 68, x0 = 4;
    const nodes: React.ReactNode[] = [];
    stages.forEach((s, si) => {
      const px = x0 + si * (pw + gap);
      const d = sumDist(s.n);
      const mx = Math.max(...d);
      const step = pw / 7; // 値1つ分の幅
      const bw = step / s.n;
      d.forEach((v, i) => {
        const bh = (v / mx) * ph;
        if (bh < 0.3) return;
        const cx = px + (i / s.n + 0.5) * step;
        nodes.push(<rect key={`${si}-${i}`} x={cx - bw / 2} y={baseY - bh} width={s.n > 5 ? bw : bw * 0.8} height={bh} fill={si === 0 ? '#f59e0b' : 'var(--primary)'} fillOpacity={0.8} />);
      });
      nodes.push(<line key={`${si}-b`} x1={px} y1={baseY} x2={px + pw} y2={baseY} stroke="#cbd5e1" strokeWidth={1} />);
      nodes.push(<text key={`${si}-l`} x={px + pw / 2} y={baseY + 17} textAnchor="middle" fontSize={14} fontWeight={700} fill="#475569">{s.label}</text>);
    });
    return (
      <figure className="g3-figure">
        <svg viewBox="0 0 340 94" role="img" aria-label="歪んだ母集団でもnが増えると標本平均の分布は正規分布に近づき幅も狭まる" className="g3-fig-svg">{nodes}</svg>
        <figcaption className="g3-fig-cap">左端の橙は、右に歪んだ<strong>母集団</strong>です。ここから n 個ずつ取った平均の分布を、母集団の確率から計算しました。n が2、5、30と増えるほど<strong>左右対称の釣り鐘形に近づき</strong>、<strong>幅も標準誤差 σ/√n にしたがって狭く</strong>なります。横軸は4枚とも同じで、高さは図ごとにそろえてあります。</figcaption>
      </figure>
    );
  }
  if (name === 'residuals') {
    // 最小二乗法：残差（縦の距離）とその二乗が最小化の対象であることを可視化
    const toSx = (x: number) => 40 + (x / 10) * 260;
    const toSy = (y: number) => 130 - (y / 10) * 110;
    const points = [
      { x: 1, y: 4 }, { x: 2, y: 3 }, { x: 3.5, y: 6 }, { x: 5, y: 4.5 },
      { x: 6.5, y: 8 }, { x: 8, y: 6.5 }, { x: 9, y: 8.7 },
    ];
    // 直線は上の点の最小二乗直線を計算して引く
    const mx = points.reduce((s, p) => s + p.x, 0) / points.length;
    const my = points.reduce((s, p) => s + p.y, 0) / points.length;
    const slope = points.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / points.reduce((s, p) => s + (p.x - mx) ** 2, 0);
    const lineY = (x: number) => my + slope * (x - mx);
    // 最大の残差（絶対値）を1つ選び、二乗を表す正方形を添える
    const biggest = points.reduce((a, b) => (Math.abs(b.y - lineY(b.x)) > Math.abs(a.y - lineY(a.x)) ? b : a));
    const bigResid = biggest.y - lineY(biggest.x);
    const sqSizePx = Math.abs(toSy(0) - toSy(Math.abs(bigResid)));
    return (
      <figure className="g3-figure">
        <svg viewBox="0 0 340 160" role="img" aria-label="各点から回帰直線までの縦の距離（残差）を最小二乗法は二乗して合計し最小化する" className="g3-fig-svg">
          <line x1={40} y1={130} x2={310} y2={130} stroke="#94a3b8" strokeWidth={1} />
          <line x1={40} y1={130} x2={40} y2={15} stroke="#94a3b8" strokeWidth={1} />
          <text x={175} y={150} textAnchor="middle" fontSize={13} fill="#64748b">X（説明変数）</text>
          <text x={13} y={72} textAnchor="middle" fontSize={13} fill="#64748b" transform="rotate(-90 13 72)">Y（目的変数）</text>
          <line x1={toSx(0)} y1={toSy(lineY(0))} x2={toSx(10)} y2={toSy(lineY(10))} stroke="var(--primary)" strokeWidth={2} />
          {points.map((p, i) => {
            const py = lineY(p.x);
            const isBig = p === biggest;
            return (
              <g key={i}>
                <line x1={toSx(p.x)} y1={toSy(p.y)} x2={toSx(p.x)} y2={toSy(py)} stroke="#dc2626" strokeWidth={1.4} strokeDasharray="3,2" />
                <circle cx={toSx(p.x)} cy={toSy(p.y)} r={3.4} fill={isBig ? '#dc2626' : '#334155'} />
              </g>
            );
          })}
          {/* 最大残差の二乗を表す正方形（残差の長さを1辺とする面積） */}
          <rect
            x={toSx(biggest.x)}
            y={Math.min(toSy(biggest.y), toSy(lineY(biggest.x)))}
            width={sqSizePx}
            height={sqSizePx}
            fill="#dc2626" fillOpacity={0.14} stroke="#dc2626" strokeWidth={1} strokeDasharray="2,2"
          />
          <text x={40} y={13} fontSize={13} fill="#64748b">直線：予測値Ŷ</text>
          <text x={toSx(biggest.x) + sqSizePx + 4} y={toSy((biggest.y + lineY(biggest.x)) / 2)} fontSize={13} fontWeight={700} fill="#b91c1c">(Y−Ŷ)²</text>
        </svg>
        <figcaption className="g3-fig-cap">赤い点線が<strong>残差</strong>、つまり実測値 Y と直線上の予測値 Ŷ の縦の差です。最小二乗法は、残差を<strong>1つずつ2乗して足した合計</strong>が最も小さくなる直線を選びます。赤い正方形は、いちばん大きい残差の2乗を面積で表したものです。点は説明用に置いた7点です。</figcaption>
      </figure>
    );
  }
  return null;
}
