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
import { FIGURES } from './data/figures';
import { renderFigure } from './components/Figures';
import { PAGE_UPDATED, jaDate } from './data/pageInfo';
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

type View = 'dashboard' | 'glossary' | 'randomquiz' | 'privacy' | 'about' | 'guide' | 'usecase';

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
      
      const isCustomView = ['glossary', 'privacy', 'about', 'guide', 'usecase'].includes(lastSegment || '');
      
      if (lastSegment === 'cheatsheet') {
        // 公式集は試験ガイドへまとめた。配信上は転送頁が受けるが、直接描画された場合もここで送る。
        window.history.replaceState(null, '', window.location.pathname.replace(/cheatsheet\/?$/, 'guide/#formulas'));
        setView('guide');
        setActiveModuleId(null);
        document.title = '試験ガイドと公式集 | 統計検定 3級 学習リファレンス';
      } else if (lastSegment === 'randomquiz') {
        setActiveModuleId(null);
        startRandomQuiz();
        document.title = '全範囲クイズ | 統計検定 3級 学習リファレンス';
      } else if (isCustomView) {
        setView(lastSegment as View);
        setActiveModuleId(null);
        if (lastSegment === 'privacy') document.title = 'プライバシーポリシー | 統計検定 3級 学習リファレンス';
        else if (lastSegment === 'about') document.title = 'サイトについて | 統計検定 3級 学習リファレンス';
        else if (lastSegment === 'guide') document.title = '試験ガイドと公式集 | 統計検定 3級 学習リファレンス';
        else if (lastSegment === 'glossary') document.title = '用語集 | 統計検定 3級 学習リファレンス';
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
  }, [startRandomQuiz]);

  const parseInlineContent = useCallback((text: string): React.ReactNode => {
    function parseInline(t: string): React.ReactNode {
      const regex = /(\$\$[\s\S]*?\$\$|\$[\s\S]*?\$|\*\*[\s\S]*?\*\*|\[\[term:.*?\]\][\s\S]*?\[\[\/term\]\]|\[\[translate:.*?\]\][\s\S]*?\[\[\/translate\]\]|\[\[practical:.*?\]\][\s\S]*?\[\[\/practical\]\]|\[\[interactive:.*?\]\]|\[\[[a-z-]+\]\]|\[[^\]\n]+\]\([^)\n]+\))/g;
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
            const own = part.match(/^\[\[([a-z-]+)\]\]$/);
            const ownFig = own ? renderFigure(own[1]) : null;
            if (ownFig) return <React.Fragment key={key}>{ownFig}</React.Fragment>;
            const fig = part.match(/^\[\[([a-z]+)\]\]$/);
            if (fig && FIGURES[fig[1]]) return <div key={key} dangerouslySetInnerHTML={{ __html: FIGURES[fig[1]] }} />;
            if (part.startsWith('[[interactive:')) {
              const typeMatch = part.match(/\[\[interactive:(.*?)\]\]/);
              if (typeMatch) {
                const type = typeMatch[1];
                return <InteractiveGraph key={key} type={type} renderContent={parseInline} />;
              }
            }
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
      // 「平均」「1月」のような短い項目が1文字ずつ縦に折れないようにする
      const keep = (c: string): React.CSSProperties => c.length <= 4 ? { whiteSpace: 'nowrap' } : {};
      const td: React.CSSProperties = { border: '1px solid #e2e8f0', padding: '7px 10px', verticalAlign: 'top' };
      result.push(
        <div key={`tbl-${key}`} style={{ overflowX: 'auto', margin: '16px 0' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.92rem', lineHeight: 1.7 }}>
            <thead><tr>{header.map((c, i) => <th key={i} style={{ ...th, whiteSpace: header[i].length <= 4 ? 'nowrap' : 'normal' }}>{parseInlineContent(c)}</th>)}</tr></thead>
            <tbody>{body.map((r, ri) => <tr key={ri} style={ri % 2 ? { background: 'rgba(0,0,0,0.025)' } : undefined}>{r.map((c, ci) => <td key={ci} style={{ ...td, ...keep(c) }}>{parseInlineContent(c)}</td>)}</tr>)}</tbody>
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
          <a href={sitePath('randomquiz')} onClick={spaClick(startRandomQuiz)} className={`nav-tab ${view === 'randomquiz' ? 'active' : ''}`}>
            <Shuffle size={18} /> 全範囲クイズ
          </a>
          <a href={sitePath('guide')} onClick={spaClick(() => switchView('guide'))} className={`nav-tab ${view === 'guide' ? 'active' : ''}`}>
            <Target size={18} /> 試験ガイド・公式集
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
                {activeModule && (
                  <div className="page-sources">
                    <p className="page-updated">最終更新：{jaDate(activeModule.updatedAt)}</p>
                    <p className="page-sources-title">出典</p>
                    <ul>
                      {activeModule.sources.map((src) => (
                        <li key={src.url}><a href={src.url} target="_blank" rel="noopener noreferrer">{src.label}</a>：{src.note}</li>
                      ))}
                    </ul>
                  </div>
                )}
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
                      <span className="module-desc">全{modules.length}分野から{comprehensiveQuizQuestions.length}問をランダムな順で出題。</span>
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
                    <li><strong>学習モジュール（全{new Set(modules.map(m => m.chapter)).size}章、{modules.length}モジュール）</strong>：データの記述、確率の基礎、確率分布、統計的推測、回帰分析</li>
                    <li><strong>用語集</strong>：3級で出会う用語{Object.keys(glossary).length}語の解説</li>
                    <li><strong>試験ガイドと公式集</strong>：試験の形式、出題範囲と解説の対応、公式の一覧</li>
                    <li><strong>確認クイズと全範囲クイズ</strong>：モジュールごとのクイズと、全モジュールから出題する{comprehensiveQuizQuestions.length}問</li>
                    <li><strong>使い分けガイド</strong>：目的から手法を選ぶ早見表</li>
                  </ul>
                </section>

                <section>
                  <h3>編集・制作方針</h3>
                  <p>本サイトのコンテンツは、統計検定の公式の出題範囲（試験要項）や、一般に流通している統計学の教科書・参考書を参照しつつ、高校生など初学者がつまずきやすい点を補う形で解説しています。他サイトの文章をそのまま転載することはありません。</p>
                  <p>内容の誤りや古くなった情報に気づいた場合は、お問い合わせを受けて随時見直し・修正します。</p>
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
              <ExamGuide base={window.location.pathname.startsWith('/stats-g3/') ? '/stats-g3' : ''} />
            </motion.div>
          ) : view === 'usecase' ? (
            <motion.div key="usecase" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div dangerouslySetInnerHTML={{ __html: buildUsecaseHtml(window.location.pathname.startsWith('/stats-g3/') ? '/stats-g3' : '') }} />
            </motion.div>
          ) : view === 'privacy' ? (
            <motion.div key="privacy" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="privacy-page">
                <h2>プライバシーポリシー</h2>
                <p className="privacy-updated">最終更新：{jaDate(PAGE_UPDATED.privacy)}</p>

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
                                  {parseContent(glossary[rtId].term)} <ArrowRight size={12} />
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
