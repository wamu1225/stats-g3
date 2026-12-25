// stats-g3/src/App.tsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import './App.css';
import { modules } from './data/modules';
import { comprehensiveQuizQuestions } from './data/comprehensiveQuiz';
import { glossary } from './data/glossary';
import { chapterNames } from './data/chapters';
import { InteractiveGraph } from './components/InteractiveGraph';
import { MathDisplay } from './components/MathDisplay';
import { Quiz } from './components/Quiz';
import { TermText } from './components/TermGlossary';
import { DistributionSelector } from './components/DistributionSelector';
import { ExamGuide } from './components/ExamGuide';
import { buildUsecaseHtml } from './data/usecaseGuide';
import { ChevronLeft, ChevronRight, Book, LayoutDashboard, ArrowRight, Search as SearchIcon, X, Lightbulb, Target, ArrowDown, Dumbbell, Trash2, FileText, Shuffle, CheckCircle2, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { sitePath, spaClick } from './utils/spaLink';

const PROGRESS_KEY = 'stats-g3-progress';
const COMPREHENSIVE_KEY = '__comprehensive__';

// 行頭の絵文字マーカーは装飾でなくテキストラベルへ（2026-08-05・O-2-8）。prerender.ts と同じ変換。
const LINE_MARKERS: Record<string, string> = {
  '💡': 'ヒント',
  '🎯': '試験ポイント',
  '⚠️': '注意',
  '📌': 'まとめ',
  '📖': '発展',
};
// 見出しは見出し文自体が既に意味を伝えるため、絵文字だけ剥がす（ラベル追加はしない）。
function stripLeadingMarker(text: string): string {
  const markerKey = Object.keys(LINE_MARKERS).find((mk) => text.startsWith(mk));
  return markerKey ? text.slice(markerKey.length).trim() : text;
}

interface ProgressEntry { score: number; total: number; completedAt: string; }
type Progress = Record<string, ProgressEntry>;

function loadProgress(): Progress {
  try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}'); } catch { return {}; }
}
function saveProgress(p: Progress) {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
}

// Draw n random items from an array
function sampleN<T>(arr: T[], n: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

type View = 'dashboard' | 'glossary' | 'cheatsheet' | 'randomquiz' | 'privacy' | 'about' | 'guide' | 'usecase';

function App() {
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [view, setView] = useState<View>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [progress, setProgress] = useState<Progress>(loadProgress);
  // モジュール内で式ごとに繰り返されていた同一記号（x, n等）の解説重複を防ぐため、
  // モジュール表示中に既に解説した記号を記録し、切り替え時にリセットする。
  const shownSymbolsRef = useRef<Set<string>>(new Set());
  useEffect(() => { shownSymbolsRef.current = new Set(); }, [activeModuleId]);

  // Random quiz state
  const [rqQuestions, setRqQuestions] = useState<{ q: typeof modules[0]['quiz'][0]; moduleTitle: string; moduleId: string }[]>([]);
  const [rqIdx, setRqIdx] = useState(0);
  const [rqSelected, setRqSelected] = useState<number | null>(null);
  const [rqIsCorrect, setRqIsCorrect] = useState<boolean | null>(null);
  const [rqResults, setRqResults] = useState<{ moduleId: string; moduleTitle: string; correct: boolean }[]>([]);
  const [rqDone, setRqDone] = useState(false);

  const startRandomQuiz = useCallback(() => {
    // Use the dedicated comprehensive quiz question bank (shuffled)
    const qs = [...comprehensiveQuizQuestions]
      .sort(() => Math.random() - 0.5)
      .map(({ moduleId, moduleTitle, ...q }) => ({ q, moduleTitle, moduleId }));
    setRqQuestions(qs);
    setRqIdx(0);
    setRqSelected(null);
    setRqIsCorrect(null);
    setRqResults([]);
    setRqDone(false);
    setView('randomquiz');
    window.scrollTo(0, 0);
  }, []);

  const rqHandleSelect = (idx: number) => {
    if (rqSelected !== null) return;
    setRqSelected(idx);
    const correct = idx === rqQuestions[rqIdx].q.correctAnswer;
    setRqIsCorrect(correct);
  };

  const rqNext = () => {
    const cur = rqQuestions[rqIdx];
    const correct = rqSelected === cur.q.correctAnswer;
    const newResults = [...rqResults, { moduleId: cur.moduleId, moduleTitle: cur.moduleTitle, correct }];
    if (rqIdx + 1 < rqQuestions.length) {
      setRqResults(newResults);
      setRqIdx(rqIdx + 1);
      setRqSelected(null);
      setRqIsCorrect(null);
      window.scrollTo(0, 0);
    } else {
      setRqResults(newResults);
      setRqDone(true);
      const entry: ProgressEntry = { score: newResults.filter(r => r.correct).length, total: newResults.length, completedAt: new Date().toLocaleDateString('ja-JP') };
      const next = { ...loadProgress(), [COMPREHENSIVE_KEY]: entry };
      saveProgress(next);
      setProgress(next);
      window.scrollTo(0, 0);
    }
  };

  const updateModuleId = useCallback((id: string | null) => {
    const basePath = window.location.pathname.startsWith('/stats-g3/') ? '/stats-g3' : '';
    const newPath = id ? `${basePath}/${id}/` : `${basePath}/`;
    window.history.pushState(null, '', newPath);
    
    if (!id) {
      setActiveModuleId(null);
      setView('dashboard');
    } else {
      setActiveModuleId(id);
      setView('dashboard');
    }
    setQuizCompleted(false);
    window.scrollTo(0, 0);
  }, []);

  const switchView = useCallback((newView: View) => {
    setActiveModuleId(null);
    setView(newView);
    const basePath = window.location.pathname.startsWith('/stats-g3/') ? '/stats-g3' : '';
    const newPath = newView === 'dashboard' ? `${basePath}/` : `${basePath}/${newView}/`;
    window.history.pushState(null, '', newPath);
    window.scrollTo(0, 0);
  }, []);

  const handleQuizComplete = useCallback((moduleId: string, score: number, total: number) => {
    setQuizCompleted(true);
    const entry: ProgressEntry = { score, total, completedAt: new Date().toLocaleDateString('ja-JP') };
    const next = { ...loadProgress(), [moduleId]: entry };
    saveProgress(next);
    setProgress(next);
  }, []);

  useEffect(() => {
    const handlePath = () => {
      const segments = window.location.pathname.split('/').filter(Boolean);
      const lastSegment = segments[segments.length - 1];
      
      const isCustomView = ['glossary', 'cheatsheet', 'privacy', 'about', 'guide', 'usecase'].includes(lastSegment || '');
      
      if (isCustomView) {
        setView(lastSegment as View);
        setActiveModuleId(null);
        if (lastSegment === 'privacy') document.title = 'プライバシーポリシー | 統計検定 3級 学習リファレンス';
        else if (lastSegment === 'about') document.title = 'サイトについて | 統計検定 3級 学習リファレンス';
        else if (lastSegment === 'guide') document.title = '試験ガイド | 統計検定 3級 学習リファレンス';
        else if (lastSegment === 'usecase') document.title = '統計手法の使い分けガイド | 統計検定 3級 学習リファレンス';
      } else if (lastSegment && lastSegment !== 'stats-g3') {
        const found = modules.find(m => m.id === lastSegment);
        if (found) {
          setActiveModuleId(found.id);
          setView('dashboard');
          document.title = `${found.title} | 統計検定 3級`;
        } else {
          setActiveModuleId(null);
          setView('dashboard');
        }
      } else {
        setActiveModuleId(null);
        setView('dashboard');
        document.title = '統計検定 3級 学習リファレンス';
      }
    };
    handlePath();
    window.addEventListener('popstate', handlePath);
    return () => window.removeEventListener('popstate', handlePath);
  }, []);

  const parseInlineContent = useCallback((text: string): React.ReactNode => {
    function parseInline(t: string): React.ReactNode {
      const regex = /(\$\$[\s\S]*?\$\$|\$[\s\S]*?\$|\*\*[\s\S]*?\*\*|\[\[term:.*?\]\][\s\S]*?\[\[\/term\]\]|\[\[translate:.*?\]\][\s\S]*?\[\[\/translate\]\]|\[\[darts\]\]|\[\[practical:.*?\]\][\s\S]*?\[\[\/practical\]\]|\[\[conjugate\]\]|\[\[hierarchy\]\]|\[\[boxplot\]\]|\[\[venn\]\]|\[\[timeseries\]\]|\[\[histshapes\]\]|\[\[sampling\]\]|\[\[graphtypes\]\]|\[\[skewmean\]\]|\[\[ogive\]\]|\[\[deviation\]\]|\[\[rejection\]\]|\[\[ci\]\]|\[\[interactive:.*?\]\]|\[\[regularization-card\]\]|\[[^\]\n]+\]\([^)\n]+\))/g;
      const parts = t.split(regex);
      return (
        <>
          {parts.map((part, i) => {
            if (!part) return null;
            const key = `inline-${i}`;
            if (part.startsWith('$$') && part.endsWith('$$')) return <MathDisplay key={key} formula={part.slice(2, -2)} block={true} shownSymbols={shownSymbolsRef.current} />;
            if (part.startsWith('$') && part.endsWith('$')) return <MathDisplay key={key} formula={part.slice(1, -1)} />;
            if (part.startsWith('**') && part.endsWith('**')) return <strong key={key}>{parseInline(part.slice(2, -2))}</strong>;
            // [ラベル](URL) — 主に study-apps.com 内の姉妹サイトへ渡すための記法。
            // サイト内の移動は [[term:]] とモジュールナビが担うため、ここでは
            // preventDefault せずブラウザに通常遷移させる（SPA ルータに渡さない）。
            {
              const link = part.match(/^\[([^\]\n]+)\]\(([^)\n]+)\)$/);
              if (link) {
                const [, label, url] = link;
                const external = /^https?:\/\//.test(url);
                return <a key={key} href={url} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{parseInline(label)}</a>;
              }
            }
            if (part.startsWith('[[term:')) {
              const idMatch = part.match(/\[\[term:(.*?)\]\]/);
              const contentMatch = part.match(/\]\]([\s\S]*?)\[\[\/term\]\]/);
              if (idMatch && contentMatch) return <TermText key={key} termId={idMatch[1]} onNavigate={updateModuleId} renderMath={parseInline}>{contentMatch[1]}</TermText>;
            }
            if (part.startsWith('[[translate:')) {
              const transMatch = part.match(/\[\[translate:(.*?)\]\]/);
              const contentMatch = part.match(/\]\]([\s\S]*?)\[\[\/translate\]\]/);
              if (transMatch && contentMatch) return <span key={key} className="formula-wrapper">{parseInline(contentMatch[1])}<span className="formula-translation">{transMatch[1]}</span></span>;
            }
            if (part === '[[darts]]') return (
              <div key={key} className="darts-container">
                <div className="dart-target"><Target size={32} color="#22c55e" className="target-svg" /><div className="dart-label">不偏性あり</div><div className="dart-desc">中心が真値を射抜いている</div></div>
                <div className="dart-target"><Target size={32} color="#3b82f6" className="target-svg" /><div className="dart-label">一致性あり</div><div className="dart-desc">n増で一点に集中する</div></div>
              </div>
            );
            if (part === '[[conjugate]]') return (
              <div key={key} className="conjugate-card">
                <div className="pair-row">
                  <div className="dist-box"><strong>二項分布</strong><br/><small>成功確率 p</small></div>
                  <div className="update-arrow"><ArrowRight size={16}/><span>共役</span></div>
                  <div className="dist-box"><strong>ベータ分布</strong><br/><small>形状 α, β</small></div>
                </div>
                <div className="update-arrow" style={{ margin: '8px 0' }}><ArrowDown size={16}/><span>更新</span></div>
                <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 800 }}>α' = α + 成功数 , β' = β + 失敗数</div>
              </div>
            );
            if (part === '[[hierarchy]]') return (
              <div key={key} className="matryoshka-container">
                <div className="shell shell-outer"><span className="shell-label">集団の差 (学校)</span>
                  <div className="shell shell-mid"><span className="shell-label">個人の差 (クラス)</span><div className="shell shell-inner">データ</div></div>
                </div>
              </div>
            );
            if (part === '[[ci]]') {
              const muX = 150, n = 20, half = 30, top = 28, gap = 6.6;
              let seed = 13;
              const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
              const bars = Array.from({ length: n }, (_, i) => {
                let off = (rnd() - 0.5) * 52;
                if (i === 6) off = 42; // force one clear miss (~1/20)
                return { cx: muX + off, y: top + i * gap, miss: Math.abs(off) > half };
              });
              const H = top + n * gap + 8;
              return (
                <figure key={key} className="g3-figure">
                  <svg viewBox={`0 0 340 ${H + 20}`} role="img" aria-label="信頼区間の被覆：多数の95%信頼区間のうち約95%が母平均を含む" className="g3-fig-svg">
                    <line x1={muX} y1={top - 8} x2={muX} y2={H} stroke="#334155" strokeWidth={1.4} strokeDasharray="4 3" />
                    <text x={muX} y={14} textAnchor="middle" fontSize={13} fontWeight={700} fill="#334155">母平均 μ</text>
                    {bars.map((b, i) => {
                      const col = b.miss ? '#dc2626' : 'var(--primary)';
                      return (
                        <g key={i}>
                          <line x1={b.cx - half} y1={b.y} x2={b.cx + half} y2={b.y} stroke={col} strokeWidth={2} />
                          <line x1={b.cx - half} y1={b.y - 2.5} x2={b.cx - half} y2={b.y + 2.5} stroke={col} strokeWidth={1.5} />
                          <line x1={b.cx + half} y1={b.y - 2.5} x2={b.cx + half} y2={b.y + 2.5} stroke={col} strokeWidth={1.5} />
                          <circle cx={b.cx} cy={b.y} r={2} fill={col} />
                        </g>
                      );
                    })}
                    <text x={muX + 76} y={bars[6].y + 4} fontSize={12} fontWeight={700} fill="#b91c1c">← μを外した区間</text>
                  </svg>
                  <figcaption className="g3-fig-cap">
                    「95%信頼区間」の正しい意味。同じ調査を何度も行うと、標本ごとに少しずつ違う区間ができる。このうち<strong>約95%が母平均 μ を含み、約5%（20回に1回ほど）は外す（赤）</strong>。だから「この1本の区間に μ が入る確率が95%」ではなく「この作り方をくり返すと95%の区間が μ を含む」が正確な言い方。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[rejection]]') {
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
                <figure key={key} className="g3-figure">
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
                  <figcaption className="g3-fig-cap">
                    本文の例（自由度24、有意水準5%の両側検定）。分布の両裾にある赤い部分が<strong>棄却域</strong>（各2.5%）。検定統計量がこの赤い領域に入るほど「偶然では起こりにくい」ので、帰無仮説 H₀ を棄却する。中央の広い部分（採択域）に入れば「偶然の範囲」として H₀ を棄却しない。境目の値（臨界値）は±2.064。本文の t=−2.5 は左の赤い領域に入るので、H₀ を棄却する。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[graphtypes]]') {
              const cols = ['#12864b', '#f0913a', '#5b8def', '#e0607e'];
              // pie slices (棒: skip). build a 3-slice pie path
              const pie = (cx: number, cy: number, r: number) => {
                const segs = [0.45, 0.35, 0.2]; let a0 = -Math.PI / 2; const paths: React.ReactNode[] = [];
                segs.forEach((s, i) => { const a1 = a0 + s * 2 * Math.PI; const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1); const large = s > 0.5 ? 1 : 0; paths.push(<path key={i} d={`M${cx},${cy} L${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${large} 1 ${x1.toFixed(1)},${y1.toFixed(1)} Z`} fill={cols[i]} fillOpacity={0.75} />); a0 = a1; });
                return paths;
              };
              return (
                <figure key={key} className="g3-figure">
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
                  <figcaption className="g3-fig-cap">
                    グラフは「何を伝えたいか」で選ぶ。<strong>棒グラフ</strong>は量の大小をくらべる、<strong>円グラフ</strong>は全体に占める割合（構成比）、<strong>折れ線</strong>は時間による変化やトレンド、<strong>散布図</strong>は2つの量の関係を見るのに向く。目的に合わないグラフを選ぶと誤解のもとになる。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[boxplot]]') return (
              <figure key={key} className="g3-figure">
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
                <figcaption className="g3-fig-cap">
                  箱ひげ図の読み方。箱の左端が Q₁、右端が Q₃ で、箱の長さが四分位範囲 IQR ＝ Q₃−Q₁（中央50%の散らばり）。箱の中の線が中央値。ひげは外れ値を除いた最小値・最大値まで伸び、その外側の点（赤）が外れ値。平均と標準偏差では見えない「分布の形・外れ値」が一目でわかる。
                </figcaption>
              </figure>
            );
            if (part === '[[histshapes]]') {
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
                <figure key={key} className="g3-figure">
                  <svg viewBox="0 0 340 190" role="img" aria-label="ヒストグラムの4つの形：左右対称・右歪み・左歪み・双峰" className="g3-fig-svg">{nodes}</svg>
                  <figcaption className="g3-fig-cap">
                    ヒストグラムの形で分布の性質が読める。<strong>左右対称</strong>は平均付近に集中（標準的）。<strong>右歪み</strong>は少数の大きな値が裾を引く（年収など）。<strong>左歪み</strong>はその逆（簡単な試験）。<strong>双峰型</strong>は山が2つ＝別グループ（男女など）が混ざっているサイン。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[deviation]]') {
              const x0 = 30, x1 = 314, axisY = 62;
              const X = (v: number) => x0 + ((v - 6) / 8) * (x1 - x0);
              const vals = [6, 8, 10, 12, 14];
              const devs = ['−4', '−2', '0', '+2', '+4'];
              const mean = 10, Xm = X(mean);
              return (
                <figure key={key} className="g3-figure">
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
                  <figcaption className="g3-fig-cap">
                    各データと平均10との差が<strong>偏差</strong>（点の上の数）。平均より小さい側が負・大きい側が正で、左右にちょうど打ち消し合うため<strong>偏差の合計は0</strong>になる。だから二乗してから平均する。それが分散。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[skewmean]]') {
              const x0 = 22, pw = 300, baseY = 112, top = 50;
              const f = (t: number) => t * t * Math.exp(-1.1 * t);
              const N = 80, tmax = 7;
              const fs = Array.from({ length: N + 1 }, (_, k) => f((k / N) * tmax));
              const mx = Math.max(...fs);
              const X = (t: number) => x0 + (t / tmax) * pw;
              const Y = (v: number) => baseY - (v / mx) * (baseY - top);
              const pts = fs.map((v, k) => `${X((k / N) * tmax).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
              const vline = (t: number, color: string, label: string, ly: number) => {
                const x = X(t);
                return (<g key={label}><line x1={x} y1={ly + 4} x2={x} y2={baseY} stroke={color} strokeWidth={1.7} strokeDasharray="3 2" /><text x={x} y={ly} textAnchor="middle" fontSize={13} fontWeight={700} fill={color}>{label}</text></g>);
              };
              return (
                <figure key={key} className="g3-figure">
                  <svg viewBox="0 0 344 140" role="img" aria-label="右に歪んだ分布での最頻値・中央値・平均の位置関係" className="g3-fig-svg">
                    <polygon points={`${X(0).toFixed(1)},${baseY} ${pts} ${X(tmax).toFixed(1)},${baseY}`} fill="var(--primary)" fillOpacity={0.1} />
                    <polyline points={pts} fill="none" stroke="var(--primary)" strokeWidth={2} />
                    <line x1={x0} y1={baseY} x2={x0 + pw} y2={baseY} stroke="#cbd5e1" strokeWidth={1} />
                    {vline(1.82, '#12864b', '最頻値', 18)}
                    {vline(2.43, '#2563eb', '中央値', 36)}
                    {vline(2.73, '#be185d', '平均', 18)}
                    <text x={x0 + pw} y={132} textAnchor="end" fontSize={13} fill="#64748b">値 →（右に長い裾）</text>
                  </svg>
                  <figcaption className="g3-fig-cap">
                    右に歪んだ分布（少数の大きな値が右の裾を作る）では、山の頂上が<strong>最頻値</strong>、真ん中が<strong>中央値</strong>、裾に引っぱられて右に寄るのが<strong>平均</strong>。この順で「最頻値 ≤ 中央値 ≤ 平均」になる。左右対称の分布なら三つは同じ位置に重なる。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[ogive]]') {
              const x0 = 46, y0 = 90, pw = 268, ph = 62;
              const X = (s: number) => x0 + ((s - 40) / 60) * pw;
              const Y = (c: number) => y0 - c * ph;
              const data: [number, number][] = [[50, 0], [60, 0.20], [70, 0.60], [80, 0.90], [90, 1]];
              const line = data.map(([s, c]) => `${X(s).toFixed(1)},${Y(c).toFixed(1)}`).join(' ');
              const medS = 67.5;
              return (
                <figure key={key} className="g3-figure">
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
                  <figcaption className="g3-fig-cap">
                    累積相対度数グラフ（オージャイブ）。横軸は点数（階級の上限）、縦軸はそこまでに全体の何割が入るか。<strong>縦軸の 0.5 から水平にたどり、曲線と交わった点の横軸が中央値</strong>（上の度数分布表では約67.5点）。「70点以下は何％か」なども曲線から直接読み取れる。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[sampling]]') {
              const panels = [{ title: '単純無作為', cx: 8 }, { title: '層化', cx: 116 }, { title: 'クラスター', cx: 224 }];
              const pw = 96, py = 22, ph = 94;
              let seed = 3;
              const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
              const nodes: React.ReactNode[] = [];
              panels.forEach((p) => {
                nodes.push(<text key={p.title + 't'} x={p.cx + pw / 2} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill="#334155">{p.title}</text>);
                nodes.push(<rect key={p.title + 'r'} x={p.cx} y={py} width={pw} height={ph} rx={6} fill="none" stroke="#cbd5e1" strokeWidth={1} />);
                if (p.title === '層化') for (let b = 0; b < 3; b++) nodes.push(<rect key={p.title + 'b' + b} x={p.cx} y={py + b * (ph / 3)} width={pw} height={ph / 3} fill={b % 2 ? 'var(--primary)' : '#f59e0b'} fillOpacity={0.16} />);
                if (p.title === 'クラスター') { nodes.push(<rect key={p.title + 'k0'} x={p.cx + 4} y={py + 6} width={40} height={38} rx={4} fill="var(--primary)" fillOpacity={0.14} stroke="var(--primary)" strokeWidth={1.2} />); nodes.push(<rect key={p.title + 'k1'} x={p.cx + pw / 2 + 4} y={py + ph / 2 - 2} width={40} height={38} rx={4} fill="var(--primary)" fillOpacity={0.14} stroke="var(--primary)" strokeWidth={1.2} />); }
                for (let i = 0; i < 26; i++) {
                  const dx = p.cx + 8 + rnd() * (pw - 16), dy = py + 8 + rnd() * (ph - 16);
                  let picked = false;
                  if (p.title === '単純無作為') picked = rnd() < 0.28;
                  else if (p.title === '層化') picked = rnd() < 0.28;
                  else picked = (dx > p.cx + 4 && dx < p.cx + 44 && dy > py + 6 && dy < py + 44) || (dx > p.cx + pw / 2 + 4 && dy > py + ph / 2 - 2);
                  nodes.push(<circle key={p.title + 'd' + i} cx={dx.toFixed(1)} cy={dy.toFixed(1)} r={2.4} fill={picked ? 'var(--primary)' : '#cbd5e1'} />);
                }
              });
              return (
                <figure key={key} className="g3-figure">
                  <svg viewBox="0 0 328 140" role="img" aria-label="標本抽出法：単純無作為・層化・クラスターの違い" className="g3-fig-svg">
                    {nodes}
                    <text x={164} y={135} textAnchor="middle" fontSize={12} fill="#64748b">濃い点＝標本に選ばれた個体</text>
                  </svg>
                  <figcaption className="g3-fig-cap">
                    <strong>単純無作為抽出</strong>は母集団全体から等確率でばらばらに選ぶ。<strong>層化抽出</strong>は似た者どうしの層（例：年代）に分けて各層から選び、偏りを抑える。<strong>クラスター抽出</strong>は集団（例：学校・地区）に分け、選んだ集団を丸ごと調べる（コストは低いが精度は下がりやすい）。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[timeseries]]') {
              const N = 24, x0 = 30, y0 = 16, plotW = 288, plotH = 116;
              let seed = 7;
              const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
              const raw: number[] = [];
              for (let t = 0; t < N; t++) raw.push(1 + 0.05 * t + 0.6 * Math.sin((2 * Math.PI * t) / 12) + (rnd() - 0.5) * 0.7);
              const half = 2;
              // 5項移動平均。前後2点がそろわない両端は計算しない
              const ma = raw.slice(half, N - half).map((_, i) => raw.slice(i, i + 2 * half + 1).reduce((s, v) => s + v, 0) / (2 * half + 1));
              const all = raw.concat(ma), mn = Math.min(...all), mx = Math.max(...all);
              const sx = (t: number) => x0 + (t / (N - 1)) * plotW;
              const sy = (v: number) => y0 + plotH - ((v - mn) / (mx - mn)) * plotH;
              const rawPoly = raw.map((v, t) => `${sx(t).toFixed(1)},${sy(v).toFixed(1)}`).join(' ');
              const maPoly = ma.map((v, t) => `${sx(t + half).toFixed(1)},${sy(v).toFixed(1)}`).join(' ');
              return (
                <figure key={key} className="g3-figure">
                  <svg viewBox="0 0 328 220" role="img" aria-label="時系列：ぎざぎざの生データと、なめらかな移動平均のトレンド線" className="g3-fig-svg">
                    <line x1={x0} y1={y0 + plotH} x2={x0 + plotW} y2={y0 + plotH} stroke="#cbd5e1" strokeWidth={1} />
                    <polyline points={rawPoly} fill="none" stroke="#94a3b8" strokeWidth={1.3} />
                    {raw.map((v, t) => <circle key={t} cx={sx(t)} cy={sy(v)} r={1.7} fill="#94a3b8" />)}
                    <polyline points={maPoly} fill="none" stroke="var(--primary)" strokeWidth={2.8} />
                    <line x1={x0} y1={y0 + plotH} x2={x0} y2={y0} stroke="#cbd5e1" strokeWidth={1} />
                    <text x={x0 - 14} y={y0 + plotH / 2} textAnchor="middle" fontSize={13} fill="#64748b" transform={`rotate(-90 ${x0 - 14} ${y0 + plotH / 2})`}>値</text>
                    <text x={x0 + plotW} y={y0 + plotH + 16} textAnchor="end" fontSize={13} fill="#64748b">時間（月）→</text>
                    <line x1={x0} y1={y0 + plotH + 20} x2={x0 + 18} y2={y0 + plotH + 20} stroke="#94a3b8" strokeWidth={1.3} />
                    <text x={x0 + 22} y={y0 + plotH + 25} fontSize={13} fill="#64748b">生データ（ノイズ）</text>
                    <line x1={x0} y1={y0 + plotH + 44} x2={x0 + 18} y2={y0 + plotH + 44} stroke="var(--primary)" strokeWidth={2.8} />
                    <text x={x0 + 22} y={y0 + plotH + 49} fontSize={13} fill="var(--primary)">5項移動平均（両端は計算できない）</text>
                  </svg>
                  <figcaption className="g3-fig-cap">
                    生データ（灰）は短期のノイズで上下にぎざぎざ揺れて、長期の傾向が見えにくい。各点を「その点と前後2点ずつ、合わせて5点の平均」に置きかえる移動平均（色つき）を取ると、ノイズが打ち消し合ってなめらかになり、右肩上がりのトレンドがはっきり見える。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[venn]]') return (
              <figure key={key} className="g3-figure">
                <svg viewBox="0 0 320 172" role="img" aria-label="加法定理のベン図：A∪B は A と B を足して重なり A∩B を引く" className="g3-fig-svg">
                  <circle cx={124} cy={84} r={62} fill="var(--primary)" fillOpacity={0.16} stroke="var(--primary)" strokeWidth={1.8} />
                  <circle cx={196} cy={84} r={62} fill="#f59e0b" fillOpacity={0.14} stroke="#d97706" strokeWidth={1.8} />
                  <text x={86} y={62} textAnchor="middle" fontSize={17} fontWeight={800} fill="var(--primary)">A</text>
                  <text x={234} y={62} textAnchor="middle" fontSize={17} fontWeight={800} fill="#b45309">B</text>
                  <text x={160} y={80} textAnchor="middle" fontSize={12} fontWeight={700} fill="#334155">A∩B</text>
                  <text x={160} y={96} textAnchor="middle" fontSize={12} fill="#64748b">（重なり）</text>
                  <text x={160} y={162} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#334155">P(A∪B)＝P(A)＋P(B)−P(A∩B)</text>
                </svg>
                <figcaption className="g3-fig-cap">
                  「A または B」（A∪B）の確率は、A と B をそのまま足すと重なり A∩B を<strong>二重に数えて</strong>しまう。だから重なりの分 P(A∩B) を1回引く。これが加法定理。A と B が同時に起こらない（排反）なら重なりが無いので、そのまま足せる。
                </figcaption>
              </figure>
            );
            if (part === '[[bayes-tree]]') return (
              <figure key={key} className="g3-figure">
                <svg viewBox="0 0 380 310" role="img" aria-label="ベイズの定理の樹形図：病気1%・検査の感度90%・偽陽性率5%から、陽性と出た人のうち本当に病気の人の割合を求める" className="g3-fig-svg">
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
                <figcaption className="g3-fig-cap">
                  病気の人が1%・検査の感度（病気を正しく陽性にする率）が90%・偽陽性率（健康なのに陽性になる率）が5%のとき、<strong>「陽性」の枝は2本ある</strong>（病気から来た枝と健康から来た枝）。陽性と出た人 5.85% のうち、本当に病気なのは 0.9%（15.4%）だけで、残り 84.6% は健康なのに陽性が出た偽陽性。<strong>珍しい病気ほど、陽性でも大半は偽陽性になる</strong>というのが、ベイズの定理が教える核心。
                </figcaption>
              </figure>
            );
            if (part === '[[corr-panels]]') {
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
                <figure key={key} className="g3-figure">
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
                          <text x={px + panelW / 2} y={topY + panelH + 16} textAnchor="middle" fontSize={13} fontWeight={700} fill="#334155">r={r}</text>
                        </g>
                      );
                    })}
                  </svg>
                  <figcaption className="g3-fig-cap">
                    r が1（または−1）に近いほど点が細い帯に集まり、0に近いほど点がランダムな雲のように広がる。r=0.9 は右上がりの細い帯、r=0.5 は右上がりだが幅のある雲、r=0 は方向が見えない散らばり、r=−0.5・r=−0.9 は右下がりで同様に帯が細くなっていく。数値だけでなく、この「帯の太さ」の感覚をつかんでおくと散布図を見ただけで r のおおよその大きさが推測できる（イメージ図・実データではない）。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[proportion-se]]') {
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
                <figure key={key} className="g3-figure">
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
                  <figcaption className="g3-fig-cap">
                    同じ標本データ（p̂=0.55）でも、目的が違えば分布の中心が変わる。<strong>信頼区間</strong>は「p が何かわからないから推定する」ので、分布の中心を手元の p̂ に置く（左）。<strong>検定</strong>は「H₀: p=p₀ が正しいと仮定した世界」を考えるので、分布の中心を仮定した p₀ に置く（右）。右の図で観測値 p̂ が中心 p₀ からどれだけ離れているかを、標準誤差の何個分かで表したものが検定統計量 z。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[clt-stages]]') {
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
                <figure key={key} className="g3-figure">
                  <svg viewBox="0 0 340 94" role="img" aria-label="歪んだ母集団でもnが増えると標本平均の分布は正規分布に近づき幅も狭まる" className="g3-fig-svg">{nodes}</svg>
                  <figcaption className="g3-fig-cap">
                    左端（橙）は右に歪んだ<strong>母集団</strong>そのもの（n=1）。ここから n 個ずつ取って平均した標本平均の分布を並べると、n が増えるほど（1→2→5→30）<strong>形が左右対称の正規分布に近づき</strong>、同時に<strong>幅（ばらつき）も SE=σ/√n にしたがって狭まっていく</strong>のが分かる。分散が有限な母集団なら、形が歪んでいても同じことが起こる（4枚は左の母集団から計算した分布。横軸は共通で、高さは各図の最大をそろえてある）。
                  </figcaption>
                </figure>
              );
            }
            if (part === '[[residuals]]') {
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
                <figure key={key} className="g3-figure">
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
                  <figcaption className="g3-fig-cap">
                    赤い点線が<strong>残差</strong>＝実測値 Y と予測値 Ŷ（直線上の点）の縦の距離。最小二乗法はこの残差を<strong>1つずつ二乗してから全部足した合計</strong>（残差二乗和）を最小にするように直線を引く。二乗すると、プラスとマイナスの残差が打ち消し合わず、大きく外れた点（赤い正方形は、いちばん大きい残差の二乗の例）ほど強く効くようになる。
                  </figcaption>
                </figure>
              );
            }
            if (part.startsWith('[[interactive:')) {
              const typeMatch = part.match(/\[\[interactive:(.*?)\]\]/);
              if (typeMatch) {
                const type = typeMatch[1] as 'normal' | 'ci' | 't' | 'chi2' | 'f' | 'pca' | 'regression' | 'logistic' | 'mcmc' | 'gibbs' | 'update' | 'overfit' | 'outlier' | 'multico';
                return <InteractiveGraph key={key} type={type} renderContent={parseInline} />;
              }
            }
            if (part === '[[regularization-card]]') return (
              <div key={key} className="reg-card-container">
                <div className="reg-side lasso">
                  <div className="reg-header"><Trash2 size={20}/> <strong>Lasso (L1)</strong></div>
                  <div className="reg-metaphor">「断捨離」</div>
                  <ul className="reg-list">
                    <li>不要な係数を **完全に 0** にする</li>
                    <li>**変数選択** の機能がある</li>
                    <li>スパースな解を得やすい</li>
                  </ul>
                </div>
                <div className="reg-side ridge">
                  <div className="reg-header"><Dumbbell size={20}/> <strong>Ridge (L2)</strong></div>
                  <div className="reg-metaphor">「シェイプアップ」</div>
                  <ul className="reg-list">
                    <li>係数を **全体的に縮小** する</li>
                    <li>完全に 0 にはならない</li>
                    <li>マルチコに強く安定する</li>
                  </ul>
                </div>
              </div>
            );
            if (part.startsWith('[[practical:')) {
              const titleMatch = part.match(/\[\[practical:(.*?)\]\]/);
              const contentMatch = part.match(/\]\]([\s\S]*?)\[\[\/practical\]\]/);
              if (titleMatch && contentMatch) return <div key={key} className="column-practical"><div className="column-title"><Lightbulb size={16} /> 実務Tips: {titleMatch[1]}</div><div style={{ fontSize: '0.85rem' }}>{parseInline(contentMatch[1])}</div></div>;
            }
            return <span key={key} style={{ whiteSpace: 'pre-wrap' }}>{part}</span>;
          })}
        </>
      );
    }
    return parseInline(text);
  }, [updateModuleId]);

  const parseContent = useCallback((text: string): React.ReactNode => {
    if (!text) return null;
    const lines = text.split('\n');
    const result: React.ReactNode[] = [];
    let currentList: React.ReactNode[] = [];
    let currentTable: string[] = [];
    const flushList = (key: string) => {
      if (currentList.length > 0) {
        result.push(<ul key={`list-${key}`}>{currentList}</ul>);
        currentList = [];
      }
    };
    const isSep = (cells: string[]) => cells.length > 0 && cells.every(c => /^:?-{2,}:?$/.test(c));
    const flushTable = (key: string) => {
      if (currentTable.length === 0) return;
      const rows = currentTable.map(r => r.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map(c => c.trim()));
      currentTable = [];
      const header = rows[0];
      const bodyStart = rows[1] && isSep(rows[1]) ? 2 : 1;
      const body = rows.slice(bodyStart).filter(r => !isSep(r));
      const th: React.CSSProperties = { border: '1px solid #e2e8f0', padding: '7px 10px', background: 'var(--primary)', color: '#fff', textAlign: 'left', fontWeight: 700, whiteSpace: 'nowrap' };
      const td: React.CSSProperties = { border: '1px solid #e2e8f0', padding: '7px 10px', verticalAlign: 'top' };
      result.push(
        <div key={`tbl-${key}`} style={{ overflowX: 'auto', margin: '16px 0' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.92rem', lineHeight: 1.7 }}>
            <thead><tr>{header.map((c, i) => <th key={i} style={th}>{parseInlineContent(c)}</th>)}</tr></thead>
            <tbody>{body.map((r, ri) => <tr key={ri} style={ri % 2 ? { background: 'rgba(0,0,0,0.025)' } : undefined}>{r.map((c, ci) => <td key={ci} style={td}>{parseInlineContent(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    };
    const flushBlocks = (key: string) => { flushList(key); flushTable(key); };
    lines.forEach((line, lineIdx) => {
      const trimmedLine = line.trim();
      const key = `line-${lineIdx}`;
      if (trimmedLine.startsWith('|') && trimmedLine.endsWith('|') && trimmedLine.length > 1) { flushList(key); currentTable.push(trimmedLine); return; }
      if (trimmedLine.startsWith('#### ')) { flushBlocks(key); result.push(<h4 key={key} className="content-h4">{parseInlineContent(stripLeadingMarker(trimmedLine.slice(5)))}</h4>); return; }
      if (trimmedLine.startsWith('### ')) { flushBlocks(key); result.push(<h3 key={key} className="content-h3">{parseInlineContent(stripLeadingMarker(trimmedLine.slice(4)))}</h3>); return; }
      if (trimmedLine.startsWith('## ')) { flushBlocks(key); result.push(<h2 key={key} className="content-h2">{parseInlineContent(stripLeadingMarker(trimmedLine.slice(3)))}</h2>); return; }
      if (trimmedLine.startsWith('---')) { flushBlocks(key); result.push(<hr key={key} className="content-hr" />); return; }
      if (trimmedLine.startsWith('- ')) { flushTable(key); currentList.push(<li key={`li-${lineIdx}`}>{parseInlineContent(trimmedLine.slice(2))}</li>); return; }
      if (trimmedLine === '') { flushBlocks(key); return; }
      flushBlocks(key);
      const markerKey = Object.keys(LINE_MARKERS).find((mk) => trimmedLine.startsWith(mk));
      if (markerKey) {
        const rest = trimmedLine.slice(markerKey.length).trim();
        // 本文が自前の太字ラベルで始まっていれば、そちらを使いマーカー由来のラベルは出さない。
        // これを入れる前は「試験ポイント：試験ポイント：」「試験ポイント：試験頻出パターン：」のように
        // ラベルが二重に出ていた（全サイトで63か所）。本文側の方が具体的なので本文を優先する。
        const own = rest.match(/^\*\*([^*]+[：:])\*\*\s*/);
        const label = own ? own[1].replace(/[：:]$/, '') : LINE_MARKERS[markerKey];
        const body = own ? rest.slice(own[0].length) : rest;
        result.push(<p key={key} className="content-p"><strong style={{ color: '#2563eb' }}>{parseInlineContent(label)}：</strong>{parseInlineContent(body)}</p>);
        return;
      }
      result.push(<p key={key} className="content-p">{parseInlineContent(line)}</p>);
    });
    flushBlocks('final');
    return <>{result}</>;
  }, [parseInlineContent]);

  const filteredModules = useMemo(() => {
    if (!searchQuery) return modules;
    const q = searchQuery.toLowerCase();
    return modules.filter(m =>
      m.title.toLowerCase().includes(q) ||
      m.content.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const activeModule = useMemo(() => modules.find(m => m.id === activeModuleId), [activeModuleId]);
  const prevModule = useMemo(() => {
    if (!activeModuleId) return null;
    const idx = modules.findIndex(m => m.id === activeModuleId);
    return idx > 0 ? modules[idx - 1] : null;
  }, [activeModuleId]);
  const nextModule = useMemo(() => {
    if (!activeModuleId) return null;
    const idx = modules.findIndex(m => m.id === activeModuleId);
    return idx >= 0 && idx < modules.length - 1 ? modules[idx + 1] : null;
  }, [activeModuleId]);
  const findModulesByTerm = useCallback((termId: string) => modules.filter(m => m.content.includes(`[[term:${termId}]]`)), []);

  const completedCount = Object.keys(progress).filter(id => modules.some(m => m.id === id)).length;
  const totalModules = modules.length;

  return (
    <div className="container" style={{ maxWidth: activeModuleId ? '800px' : view === 'glossary' ? '1000px' : '800px' }}>
      <header className="header">
        <a className="masthead" href={sitePath(null)} onClick={spaClick(() => updateModuleId(null))}>
          <svg className="masthead-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
            <rect x={5} y={23} width={7.5} height={12} rx={2.2} fill="currentColor" fillOpacity={0.45} />
            <rect x={16.25} y={15} width={7.5} height={20} rx={2.2} fill="currentColor" fillOpacity={0.7} />
            <rect x={27.5} y={7} width={7.5} height={28} rx={2.2} fill="currentColor" />
            <path d="M6 13 L18 9 L28 5" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M23.5 4.5 L28.5 4.5 L28.5 9.5" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div>
            <h1 className="title">統計検定 <span className="title-lv">3級</span></h1>
            <p className="subtitle">はじめての統計・やさしい学習ノート</p>
          </div>
        </a>
        {!activeModuleId && view === 'dashboard' && (
          <div className="hero-banner">
            <p className="hero-lead">グラフと図解で、統計の「第一歩」をやさしく。</p>
            <div className="hero-chips">
              <span className="hero-chip">図解つき</span>
              <span className="hero-chip">動かせるグラフ</span>
              <span className="hero-chip">逆引き診断</span>
              <span className="hero-chip">全範囲クイズ</span>
            </div>
          </div>
        )}
      </header>

      {!activeModuleId && (
        <nav style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', flexWrap: 'wrap' }}>
          <a href={sitePath(null)} onClick={spaClick(() => switchView('dashboard'))} className={`nav-tab ${view === 'dashboard' ? 'active' : ''}`}>
            <LayoutDashboard size={18} /> ロードマップ
            {completedCount > 0 && <span className="nav-progress-badge">{completedCount}/{totalModules}</span>}
          </a>
          <a href={sitePath('glossary')} onClick={spaClick(() => switchView('glossary'))} className={`nav-tab ${view === 'glossary' ? 'active' : ''}`}>
            <Book size={18} /> 用語集
          </a>
          <a href={sitePath('cheatsheet')} onClick={spaClick(() => switchView('cheatsheet'))} className={`nav-tab ${view === 'cheatsheet' ? 'active' : ''}`}>
            <FileText size={18} /> 公式集
          </a>
          <a href={sitePath('randomquiz')} onClick={spaClick(startRandomQuiz)} className={`nav-tab ${view === 'randomquiz' ? 'active' : ''}`}>
            <Shuffle size={18} /> 全範囲クイズ
          </a>
          <a href={sitePath('guide')} onClick={spaClick(() => switchView('guide'))} className={`nav-tab ${view === 'guide' ? 'active' : ''}`}>
            <Target size={18} /> 試験ガイド
          </a>
          <a href={sitePath('usecase')} onClick={spaClick(() => switchView('usecase'))} className={`nav-tab ${view === 'usecase' ? 'active' : ''}`}>
            <Lightbulb size={18} /> 使い分けガイド
          </a>
        </nav>
      )}

      <main>
        <AnimatePresence mode="wait">
          {activeModuleId ? (
            <motion.div key={activeModuleId} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
              <a className="btn-back" href={sitePath(null)} onClick={spaClick(() => updateModuleId(null))}><ChevronLeft size={18} /> 一覧に戻る</a>
              <div className="card">
                <span className="badge-chapter">Chapter {activeModule?.chapter}</span>
                <h2 style={{ marginTop: '0.5rem' }}>{parseContent(activeModule?.title || '')}</h2>
                <div className="content-body">{activeModule && parseContent(activeModule.content)}</div>
                <nav className="module-pager" aria-label="前後のモジュール">
                  {prevModule && (
                    <a className="btn module-pager-prev" href={sitePath(prevModule.id)} onClick={spaClick(() => updateModuleId(prevModule.id))}>
                      <ChevronLeft size={16} /> 前のモジュール：{prevModule.title}
                    </a>
                  )}
                  <a className="btn module-pager-list" href={sitePath(null)} onClick={spaClick(() => updateModuleId(null))}>モジュール一覧へ</a>
                  {nextModule && (
                    <a className="btn module-pager-next" href={sitePath(nextModule.id)} onClick={spaClick(() => updateModuleId(nextModule.id))}>
                      次のモジュール：{nextModule.title} <ArrowRight size={16} />
                    </a>
                  )}
                </nav>
              </div>
              <div style={{ marginTop: '2rem' }}>
                <Quiz
                  key={activeModuleId}
                  questions={activeModule?.quiz || []}
                  onComplete={(score, total) => handleQuizComplete(activeModuleId, score, total)}
                  renderContent={parseContent}
                />
              </div>
              {quizCompleted && (
                <div style={{ marginTop: '1rem' }}>
                  {activeModuleId && progress[activeModuleId] && (
                    <div className="score-banner">
                      {progress[activeModuleId].score} / {progress[activeModuleId].total} 問正解
                      {progress[activeModuleId].score === progress[activeModuleId].total && ' 🎉 パーフェクト！'}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                    <a className="btn" href={sitePath(null)} onClick={spaClick(() => updateModuleId(null))} style={{ flex: 1, background: '#f1f5f9', color: 'var(--text)', border: '1px solid #e2e8f0' }}>
                      <ChevronLeft size={16} /> 一覧に戻る
                    </a>
                    {nextModule && (
                      <a className="btn" href={sitePath(nextModule.id)} onClick={spaClick(() => updateModuleId(nextModule.id))} style={{ flex: 2 }}>
                        次のモジュールへ：{nextModule.title} <ArrowRight size={16} />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          ) : view === 'randomquiz' ? (
            <motion.div key="rq" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <a className="btn-back" href={sitePath(null)} onClick={spaClick(() => switchView('dashboard'))}><ChevronLeft size={18} /> 一覧に戻る</a>
              {rqDone ? (
                /* Results screen */
                <div>
                  <div className="card" style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--primary)' }}>
                      {rqResults.filter(r => r.correct).length} <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/ {rqResults.length} 問正解</span>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>全範囲クイズ完了</p>
                  </div>
                  {/* Breakdown by module */}
                  {(() => {
                    const byModule: Record<string, { title: string; correct: number; total: number }> = {};
                    rqResults.forEach(r => {
                      if (!byModule[r.moduleId]) byModule[r.moduleId] = { title: r.moduleTitle, correct: 0, total: 0 };
                      byModule[r.moduleId].total++;
                      if (r.correct) byModule[r.moduleId].correct++;
                    });
                    const weak = Object.entries(byModule).filter(([, v]) => v.correct < v.total);
                    return (
                      <div className="card">
                        <h3 style={{ margin: '0 0 1rem', fontSize: '1rem' }}>モジュール別結果</h3>
                        {Object.entries(byModule).map(([id, v]) => (
                          <div key={id} className="rq-result-row">
                            <span className={`rq-result-dot ${v.correct === v.total ? 'ok' : 'ng'}`} />
                            <span style={{ flex: 1, fontSize: '0.85rem' }}>{v.title}</span>
                            <span style={{ fontSize: '0.8rem', color: v.correct === v.total ? '#16a34a' : '#dc2626', fontWeight: 700 }}>{v.correct}/{v.total}</span>
                          </div>
                        ))}
                        {weak.length > 0 && (
                          <div style={{ marginTop: '1.25rem' }}>
                            <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', margin: '0 0 0.5rem' }}>復習が必要なモジュール：</p>
                            <div className="links-row">
                              {weak.map(([id, v]) => (
                                <a key={id} className="btn-link" href={sitePath(id)} onClick={spaClick(() => updateModuleId(id))}>
                                  {v.title} <ArrowRight size={12} />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  <button className="btn" onClick={startRandomQuiz} style={{ marginTop: '0.5rem' }}>
                    <Shuffle size={16} /> もう一度
                  </button>
                </div>
              ) : rqQuestions.length > 0 ? (
                /* Quiz screen */
                <div className="card" style={{ border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.1rem' }}>全範囲クイズ</h3>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>{rqQuestions[rqIdx].moduleTitle}</span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {rqIdx + 1} / {rqQuestions.length}
                    </span>
                  </div>
                  <div style={{ marginBottom: '1.25rem', fontSize: '1rem', fontWeight: 600, lineHeight: 1.6 }}>
                    {parseContent(rqQuestions[rqIdx].q.question)}
                  </div>
                  <div className="quiz-options">
                    {rqQuestions[rqIdx].q.options.map((opt, i) => (
                      <button
                        key={`rq-${rqIdx}-${i}`}
                        className="btn"
                        style={{
                          background: rqSelected === i ? (i === rqQuestions[rqIdx].q.correctAnswer ? '#166534' : '#b91c1c') : '#ffffff',
                          color: rqSelected === i ? 'white' : 'var(--text)',
                          justifyContent: 'space-between',
                          border: rqSelected === i ? 'none' : '1px solid #e2e8f0',
                          textAlign: 'left',
                          padding: '0.75rem 1rem',
                          boxShadow: 'none',
                          fontWeight: 500,
                          fontSize: '0.9rem',
                        }}
                        onClick={() => rqHandleSelect(i)}
                      >
                        <div style={{ flex: 1 }}>{parseContent(opt)}</div>
                        {rqSelected === i && (i === rqQuestions[rqIdx].q.correctAnswer ? <CheckCircle2 size={18} /> : <XCircle size={18} />)}
                      </button>
                    ))}
                  </div>
                  <AnimatePresence>
                    {rqSelected !== null && (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        style={{ marginTop: '1.5rem', padding: '1rem', background: '#f8fafc', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
                        <p style={{ margin: 0, fontSize: '0.85rem', lineHeight: 1.6 }}>
                          <strong style={{ color: rqIsCorrect ? '#166534' : '#b91c1c' }}>{rqIsCorrect ? '正解！' : '不正解...'}</strong><br />
                          {parseContent(rqQuestions[rqIdx].q.explanation)}
                        </p>
                        <button className="btn" style={{ marginTop: '1rem', width: 'auto', padding: '0.5rem 1rem' }} onClick={rqNext}>
                          {rqIdx + 1 < rqQuestions.length ? '次の問題へ' : '結果を見る'} <ArrowRight size={16} />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : null}
            </motion.div>
          ) : view === 'cheatsheet' ? (
            <motion.div key="cs" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.25rem', fontWeight: 800 }}>公式集</h2>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>試験直前の確認用。各モジュールの重要公式をまとめました。</p>
              </div>
              {[1, 2, 3, 4, 5].map(ch => (
                <div key={ch}>
                  <div className="chapter-header">
                    <span className="badge-chapter" style={{ fontSize: '0.7rem' }}>Chapter {ch}</span>
                    <h3 className="content-h3" style={{ margin: '0.25rem 0 0' }}>{chapterNames[ch]}</h3>
                  </div>
                  {modules.filter(m => m.chapter === ch && m.keyFormulas && m.keyFormulas.length > 0).map(m => (
                    <div key={m.id} className="card cs-module-card card-linked">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800 }}><a className="card-link" href={sitePath(m.id)} onClick={spaClick(() => updateModuleId(m.id))}>{m.title}</a></h4>
                        {progress[m.id] && (
                          <span className="progress-badge-small">
                            {progress[m.id].score}/{progress[m.id].total}点
                          </span>
                        )}
                      </div>
                      <div className="cs-formulas">
                        {m.keyFormulas!.map((kf, i) => (
                          <div key={i} className="cs-formula-row">
                            <span className="cs-label">{kf.label}</span>
                            <div className="cs-formula"><MathDisplay formula={`\\displaystyle ${kf.formula}`} /></div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </motion.div>
          ) : view === 'dashboard' ? (
            <motion.div key="dash" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <DistributionSelector onSelect={updateModuleId} />
              <div className="search-container">
                <div className="search-input-wrapper">
                  <SearchIcon size={18} className="search-icon" />
                  <input type="text" placeholder="トピックを検索..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="search-input" />
                  {searchQuery && <button onClick={() => setSearchQuery('')} className="search-clear"><X size={16} /></button>}
                </div>
              </div>
              <div className="toc">
                {(() => {
                  const groups: { chapter: number; mods: typeof filteredModules }[] = [];
                  filteredModules.forEach((m) => {
                    const g = groups[groups.length - 1];
                    if (!g || g.chapter !== m.chapter) groups.push({ chapter: m.chapter, mods: [m] });
                    else g.mods.push(m);
                  });
                  return groups.map((g) => (
                    <section key={g.chapter} className="chapter-card">
                      <div className="chapter-card-head">
                        <span className="chapter-num">{g.chapter}</span>
                        <div>
                          <span className="chapter-kicker">第{g.chapter}章</span>
                          <h3 className="chapter-name">{chapterNames[g.chapter]}</h3>
                        </div>
                      </div>
                      <div className="toc-rows">
                        {g.mods.map((m) => {
                          const p = progress[m.id];
                          return (
                            <div key={m.id} className="toc-row card-linked">
                              <span className="toc-main">
                                <span className="toc-title"><a className="card-link" href={sitePath(m.id)} onClick={spaClick(() => updateModuleId(m.id))}>{parseContent(m.title)}</a></span>
                                <span className="module-desc">{parseContent(m.description)}</span>
                              </span>
                              {p && (
                                <span className={`progress-badge ${p.score === p.total ? 'perfect' : ''}`}>
                                  {p.score === p.total ? '✓ ' : ''}{p.score}/{p.total}
                                </span>
                              )}
                              <ChevronRight className="toc-chev" size={18} />
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ));
                })()}
                {!searchQuery && (
                  <button className="chapter-card quiz-card" onClick={startRandomQuiz}>
                    <span className="quiz-card-icon"><Shuffle size={20} /></span>
                    <span className="quiz-card-main">
                      <span className="toc-title">全範囲クイズ</span>
                      <span className="module-desc">全{modules.length}分野からランダム出題。総仕上げに。</span>
                    </span>
                    {progress[COMPREHENSIVE_KEY] && (
                      <span className={`progress-badge ${progress[COMPREHENSIVE_KEY].score === progress[COMPREHENSIVE_KEY].total ? 'perfect' : ''}`}>
                        {progress[COMPREHENSIVE_KEY].score === progress[COMPREHENSIVE_KEY].total ? '✓ ' : ''}{progress[COMPREHENSIVE_KEY].score}/{progress[COMPREHENSIVE_KEY].total}
                      </span>
                    )}
                    <ChevronRight className="toc-chev" size={18} />
                  </button>
                )}
              </div>
            </motion.div>
          ) : view === 'about' ? (
            <motion.div key="about" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="privacy-page">
                <h2>サイトについて</h2>

                <section>
                  <h3>このサイトについて</h3>
                  <p>「統計検定 3級 学習リファレンス」は、統計検定3級の合格を目指す方のために作られた、個人運営の学習支援サイトです。</p>
                  <p>数学的な素養が中学〜高校レベルの方でも理解できるよう、概念の直感的な説明・インタラクティブなグラフ・確認クイズを提供しています。</p>
                  <p className="privacy-disclaimer">⚠️ 本サイトは、統計質保証推進協会および日本統計学会の公式サイトではありません。試験の最新情報・申込方法・合否については、必ず公式サイトをご確認ください。</p>
                </section>

                <section>
                  <h3>コンテンツ構成</h3>
                  <ul>
                    <li><strong>学習モジュール（全10章）</strong>：確率分布・推定・検定・多変量解析・ベイズ統計・時系列分析など</li>
                    <li><strong>用語集</strong>：3級で出会う用語と、より先の用語の解説</li>
                    <li><strong>公式集</strong>：重要公式の一覧（印刷対応）</li>
                    <li><strong>全範囲クイズ</strong>：全モジュールからランダム出題</li>
                  </ul>
                </section>

                <section>
                  <h3>編集・制作方針</h3>
                  <p>本サイトのコンテンツは、統計検定の公式の出題範囲（試験要項）や、一般に流通している統計学の教科書・参考書を参照しつつ、運営者が内容を一から再構成し、高校生など初学者がつまずきやすい点を補う形で独自に解説しています。他サイトの文章をそのまま転載することはありません。</p>
                  <p>図解・確認クイズは、すべて本サイト向けに独自に制作したものです。内容の誤りや古くなった情報に気づいた場合は、お問い合わせを受けて随時見直し・修正します。</p>
                </section>

                <section>
                  <h3>運営者について</h3>
                  <p>本サイトは、統計学の学習を個人的に進める中で、同じように学んでいる方の助けになればと思い作成・公開しています。</p>
                  <p>お問い合わせは<a href="https://forms.gle/ccMv7oKwz6ysDHBe6" target="_blank" rel="noopener noreferrer">こちらのGoogleフォーム</a>からお願いします。</p>
                </section>

                <section>
                  <h3>免責事項</h3>
                  <p>本サイトの解説・問題・公式は学習目的で作成されており、内容の正確性・完全性を保証するものではありません。本サイトの情報を利用したことによるいかなる損害についても、運営者は責任を負いかねます。また、本サイトは統計検定への合格を保証するものではありません。</p>
                </section>
              </div>
            </motion.div>
          ) : view === 'guide' ? (
            <motion.div key="guide" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <ExamGuide />
            </motion.div>
          ) : view === 'usecase' ? (
            <motion.div key="usecase" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div dangerouslySetInnerHTML={{ __html: buildUsecaseHtml(window.location.pathname.startsWith('/stats-g3/') ? '/stats-g3' : '') }} />
            </motion.div>
          ) : view === 'privacy' ? (
            <motion.div key="privacy" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="privacy-page">
                <h2>プライバシーポリシー</h2>
                <p className="privacy-updated">最終更新：2025年4月</p>

                <section>
                  <h3>1. サイトについて</h3>
                  <p>本サイト「統計検定 3級 学習リファレンス」は、統計検定3級の学習を支援することを目的とした個人運営のサイトです。</p>
                  <p className="privacy-disclaimer">⚠️ 本サイトは、統計質保証推進協会および日本統計学会の公式サイトではありません。試験の出題範囲・申込方法・合否については、必ず公式サイトをご確認ください。本サイトのコンテンツは学習目的で作成されたものであり、内容の正確性・完全性を保証するものではありません。</p>
                </section>

                <section>
                  <h3>2. Google Analytics の利用について</h3>
                  <p>本サイトでは、アクセス状況を把握するために <strong>Google Analytics</strong>（Google LLC 提供）を使用しています。</p>
                  <p><strong>送信される情報の例：</strong>閲覧したページのURL・滞在時間・使用デバイス・おおまかな地域情報（IPアドレスから推定）など。これらの情報はCookieを通じてGoogleのサーバーに送信されます。個人を特定する情報は収集しません。</p>
                  <p><strong>利用目的：</strong>コンテンツ改善のためのアクセス分析</p>
                  <p><strong>オプトアウト：</strong><a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">Google アナリティクス オプトアウト アドオン</a>をインストールすることで、データ送信を無効にできます。</p>
                  <p>Googleのプライバシーポリシーは<a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">こちら</a>をご参照ください。</p>
                </section>

                <section>
                  <h3>3. Google AdSense の利用について</h3>
                  <p>本サイトでは、広告配信のために <strong>Google AdSense</strong>（Google LLC 提供）を使用しています。</p>
                  <p><strong>送信される情報の例：</strong>閲覧履歴・Cookieに保存された識別情報など。これらは広告のパーソナライズ（行動ターゲティング）に使用されます。</p>
                  <p><strong>利用目的：</strong>サイト運営費用の確保</p>
                  <p><strong>オプトアウト：</strong><a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">広告設定ページ</a>でパーソナライズ広告を無効にできます。また、<a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">Digital Advertising Alliance</a> のオプトアウトツールもご利用いただけます。</p>
                </section>

                <section>
                  <h3>4. Cookieについて</h3>
                  <p>本サイトでは、Google Analytics および Google AdSense の機能提供のためにCookieを使用しています。ブラウザの設定からCookieを無効にすることができますが、一部機能が正常に動作しない場合があります。</p>
                </section>

                <section>
                  <h3>5. 学習進捗データについて</h3>
                  <p>クイズの得点・完了状況は、お使いのブラウザの <strong>ローカルストレージ</strong> にのみ保存されます。このデータは外部サーバーへ送信されることはなく、運営者も閲覧できません。ブラウザのデータ削除により消去されます。</p>
                </section>

                <section>
                  <h3>6. コンテンツの免責事項</h3>
                  <p>本サイトの解説・問題・公式は学習目的で作成されており、内容の正確性を保証するものではありません。本サイトの情報を利用したことによるいかなる損害についても、運営者は責任を負いかねます。また、本サイトは統計検定への合格を保証するものではありません。</p>
                </section>

                <section>
                  <h3>7. 本ポリシーの変更</h3>
                  <p>本ポリシーは予告なく変更される場合があります。変更後のポリシーはこのページへの掲載をもって効力を生じます。</p>
                </section>
              </div>
            </motion.div>
          ) : (
            /* Glossary view */
            <motion.div key="glos" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="search-container" style={{ marginBottom: '2rem' }}>
                <div className="search-input-wrapper">
                  <SearchIcon size={18} className="search-icon" />
                  <input type="text" placeholder="用語を検索..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="search-input" />
                  {searchQuery && <button onClick={() => setSearchQuery('')} className="search-clear"><X size={16} /></button>}
                </div>
              </div>
              <div className="glossary-grid">
                {Object.values(glossary)
                  .filter(term => !searchQuery || term.term.toLowerCase().includes(searchQuery.toLowerCase()) || term.explanation.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map(term => {
                    const relatedModules = findModulesByTerm(term.id);
                    return (
                      <div key={term.id} id={`glossary-${term.id}`} className="card-glossary">
                        <div className="glossary-header">
                          <h4>{parseContent(term.term)}</h4>
                          <span className={`badge-level ${{ '基礎': 'basic', '中級': 'intermediate', '上級': 'advanced' }[term.level] ?? 'basic'}`}>{term.level}</span>
                        </div>
                        <div className="glossary-explanation">{parseContent(term.explanation)}</div>
                        {term.formula && (
                          <div className="glossary-formula">
                            <MathDisplay formula={term.formula} />
                          </div>
                        )}
                        {term.relatedTerms && term.relatedTerms.length > 0 && (
                          <div className="related-links">
                            <p className="label-related">関連用語：</p>
                            <div className="links-row">
                              {term.relatedTerms.map(rtId => glossary[rtId] && (
                                <button key={rtId} className="btn-link" onClick={() => {
                                  const el = document.getElementById(`glossary-${rtId}`);
                                  el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                }}>
                                  {glossary[rtId].term} <ArrowRight size={12} />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        {relatedModules.length > 0 && (
                          <div className="related-links">
                            <p className="label-related">解説ページ：</p>
                            <div className="links-row">
                              {relatedModules.map(m => (
                                <a key={m.id} className="btn-link" href={sitePath(m.id)} onClick={spaClick(() => updateModuleId(m.id))}>
                                  {parseContent(m.title)} <ArrowRight size={12} />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="site-footer">
        <p className="footer-disclaimer">
          本サイトは個人による学習支援サイトであり、統計質保証推進協会および日本統計学会の公式サイトではありません。掲載内容は個人の見解に基づくものであり、公式の情報を保証するものではありません。
        </p>
        <div className="footer-links">
          <a className="footer-link" href={sitePath('about')} onClick={spaClick(() => switchView('about'))}>サイトについて</a>
          <a className="footer-link" href={sitePath('privacy')} onClick={spaClick(() => switchView('privacy'))}>プライバシーポリシー</a>
          <a className="footer-link" href="https://study-apps.com/editorial-policy/">編集方針</a>
          <a className="footer-link" href="https://forms.gle/ccMv7oKwz6ysDHBe6" target="_blank" rel="noopener noreferrer">お問い合わせ</a>
        </div>
        <p className="footer-series">同じシリーズ：<a className="footer-link" href="https://study-apps.com/stats-g2/">統計検定 2級</a> <a className="footer-link" href="https://study-apps.com/stats-pre1/">統計検定 準1級</a></p>
        <p className="footer-copy">© {new Date().getFullYear()} 統計検定 3級 学習リファレンス</p>
      </footer>
    </div>
  );
}

export default App;
