import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';
import katex from 'katex';
import { renderToStaticMarkup } from 'react-dom/server';
import { modules } from '../src/data/modules';
import { comprehensiveQuizQuestions } from '../src/data/comprehensiveQuiz';
import { pageMeta, SITE_NAME, BASE_URL, type PageMeta } from '../src/data/pageMeta';
import { buildAboutHtml } from '../src/data/aboutPage';
import { cellWidth } from '../src/utils/tableCell';
import { chapterNames } from '../src/data/chapters';
import { FIGURES } from '../src/data/figures';
import { STATIC_GRAPHS } from '../src/data/staticGraphs';
import { renderFigure } from '../src/components/Figures';
import { buildExamGuideHtml } from '../src/data/examGuide';
import { PAGE_UPDATED, jaDate } from '../src/data/pageInfo';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');

const escHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// KaTeXでサーバーサイド描画（2026-07-30・O-2-6続報：$...$を除去すると地の文が破綻するため実描画に変更）。
// MathDisplay.tsx と同じオプション・同じクラス名を使い、ハイドレーション後との見た目の一致を狙う。
function renderMath(formula: string, block: boolean): string {
  try {
    const html = katex.renderToString(formula, { displayMode: block, throwOnError: false, output: 'htmlAndMathml' });
    return block ? `<div class="math-block-container" style="margin:1rem 0"><div class="katex-display">${html}</div></div>` : `<span class="katex-inline">${html}</span>`;
  } catch {
    return escHtml(formula);
  }
}

// [[...]]は図SVG埋め込み・term系マーカーのため除去。$$...$$/$...$はrenderMathでHTML化（escHtmlしない）。
const inlineHtml = (raw: string): string => {
  const s = raw.replace(/\[\[.*?\]\]/g, '');
  const tokens = s.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/g);
  // 太字（**…**）は数式をまたぐことがあるため、トークンをまたいで開閉を持ち越す
  let bold = false;
  const out = tokens
    .map((t) => {
      if (t.startsWith('$$') && t.endsWith('$$') && t.length >= 4) return renderMath(t.slice(2, -2), true);
      if (t.startsWith('$') && t.endsWith('$') && t.length >= 2) return renderMath(t.slice(1, -1), false);
      return escHtml(t)
        .split('**')
        .map((seg, i) => (i === 0 ? seg : (bold = !bold) ? '<strong>' + seg : '</strong>' + seg))
        .join('')
        // [ラベル](URL) は App.tsx と同じくリンクにする（escHtml 済みなのでラベルとURLはそのまま使える）
        .replace(/\[([^\]\n]+)\]\(([^)\n]+)\)/g, '<a href="$2" style="color:#2563eb">$1</a>');
    })
    .join('');
  return bold ? out + '</strong>' : out;
};

// 表・見出し・リストを静的HTMLへ変換（旧stripMarkdownは表を丸ごと削除していたため新設。
// 本サイトはApp.tsx側にコールアウト専用スタイルが無いため💡⚠️等は地の文としてそのまま出す）

// 図は画面と同じ部品から出す（ここに写しを作らない）。
// React の部品は renderToStaticMarkup で、動かせるグラフは静止図（staticGraphs.ts）で置く。
function figureHtml(key: string): string {
  const graph = key.match(/^interactive:(.+)$/);
  const html = graph ? STATIC_GRAPHS[graph[1]] : FIGURES[key] ?? (renderFigure(key) ? renderToStaticMarkup(renderFigure(key)!) : undefined);
  if (!html) throw new Error(`静的HTMLに出せない図があります: [[${key}]]`);
  return html;
}

// 行頭の絵文字マーカーは装飾でなくテキストラベルへ（2026-08-05・O-2-8：
// 生の絵文字グリフはOS/フォント依存で描画が不安定・アクセシビリティ上も弱い。
// 「識別に効くか」は保ったまま絵文字自体を落とす＝色彩系サイトが既に採用しているパターンに合わせる）。
const LINE_MARKERS: Record<string, string> = {
  '💡': 'ヒント',
  '🎯': '試験ポイント',
  '⚠️': '注意',
  '📌': 'まとめ',
  '📖': '発展',
};
// 見出し（### ⚠️ よくある誤解 等）は見出し文自体が既に意味を伝えるため、絵文字だけ剥がす（ラベル追加はしない）。
function stripLeadingMarker(text: string): string {
  const markerKey = Object.keys(LINE_MARKERS).find((mk) => text.startsWith(mk));
  return markerKey ? text.slice(markerKey.length).trim() : text;
}

const cellCss = (c: string, col: number) => {
  const w = cellWidth(c, col);
  return w.nowrap ? ';white-space:nowrap' : `;min-width:${w.minWidth}`;
};

// head の title、description、canonical などを頁のものに差し替える。値は pageMeta.ts（画面と共通）
function withMeta(html: string, meta: PageMeta): string {
  const d = escHtml(meta.description), n = escHtml(meta.title);
  const rules: [RegExp, string][] = [
    [/<title>[^<]*<\/title>/, `<title>${n}</title>`],
    [/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${d}" />${meta.noindex ? '\n    <meta name="robots" content="noindex" />' : ''}`],
    [/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${meta.url}" />`],
    [/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${meta.url}" />`],
  ];
  for (const [k, a] of [['og', 'property'], ['twitter', 'name']]) {
    rules.push([new RegExp(`<meta ${a}="${k}:title" content="[^"]*" />`), `<meta ${a}="${k}:title" content="${n}" />`]);
    rules.push([new RegExp(`<meta ${a}="${k}:description" content="[^"]*" />`), `<meta ${a}="${k}:description" content="${d}" />`]);
  }
  for (const [re, to] of rules) {
    if (!re.test(html)) throw new Error(`index.html に差し替え先がありません: ${re}`);
    html = html.replace(re, () => to);
  }
  return html;
}

const HUB_BAR = '<div style="background:#eff6ff;border-bottom:1px solid #bfdbfe;padding:10px 16px;font-size:0.88rem;text-align:center;margin-bottom:16px;border-radius:6px;max-width:860px;margin-left:auto;margin-right:auto"><a href="https://study-apps.com/" style="color:#1e3a8a;text-decoration:none;font-weight:600">← study-apps.com 学習サイト集トップへ</a></div>';
const shell = (body: string) => `${HUB_BAR}<article id="static-fallback" style="font-family:sans-serif;line-height:1.7;max-width:860px;margin:0 auto;padding:24px 16px">
  <nav style="margin-bottom:16px"><a href="/stats-g3/" style="color:#2563eb;text-decoration:none">← ホームへ戻る</a></nav>
  ${body}
</article>`;

function mdToHtml(content: string): string {
  const lines = content.split('\n');
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const t = lines[i].trim();
    const figKey = t.match(/^\[\[([a-z0-9:-]+)\]\]$/);
    if (figKey) { out.push(figureHtml(figKey[1])); i++; continue; }
    if (t === '') { i++; continue; }
    if (/^---+$/.test(t)) { out.push('<hr style="border:0;border-top:1px solid #ddd;margin:18px 0">'); i++; continue; }
    if (t.startsWith('#### ')) { out.push(`<h3 style="font-size:1rem;margin:16px 0 6px">${inlineHtml(stripLeadingMarker(t.slice(5)))}</h3>`); i++; continue; }
    if (t.startsWith('### ')) { out.push(`<h2 style="font-size:1.1rem;margin:22px 0 8px;border-left:4px solid var(--primary);padding-left:10px">${inlineHtml(stripLeadingMarker(t.slice(4)))}</h2>`); i++; continue; }
    if (t.startsWith('## ')) { out.push(`<h2 style="font-size:1.2rem;margin:22px 0 8px;border-left:4px solid #2563eb;padding-left:10px">${inlineHtml(stripLeadingMarker(t.slice(3)))}</h2>`); i++; continue; }
    if (t.startsWith('|')) {
      const rows: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(lines[i].trim()); i++; }
      const parsed = rows.map((r) => r.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
        .filter((cells) => !cells.every((c) => /^:?-+:?$/.test(c) || c === ''));
      if (parsed.length) {
        const [head, ...body] = parsed;
        const th = head.map((c, ci) => `<th style="text-align:left;padding:6px 10px;background:#eff6ff;border-bottom:2px solid #bfdbfe${cellCss(c, ci)}">${inlineHtml(c)}</th>`).join('');
        const trs = body.map((cells) => '<tr>' + cells.map((c, ci) => `<td style="padding:6px 10px;border-bottom:1px solid #e5e7eb;vertical-align:top${cellCss(c, ci)}">${inlineHtml(c)}</td>`).join('') + '</tr>').join('');
        out.push(`<div style="overflow-x:auto;margin:14px 0"><table style="border-collapse:collapse;width:100%;font-size:0.92rem"><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table></div>`);
      }
      continue;
    }
    if (/^\d+\.\s/.test(t)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) { items.push(lines[i].trim().replace(/^\d+\.\s/, '')); i++; }
      out.push('<ol style="padding-left:20px">' + items.map((it) => `<li>${inlineHtml(it)}</li>`).join('') + '</ol>');
      continue;
    }
    if (/^[-*]\s/.test(t)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s/.test(lines[i].trim())) { items.push(lines[i].trim().replace(/^[-*]\s/, '')); i++; }
      out.push('<ul style="padding-left:20px">' + items.map((it) => `<li>${inlineHtml(it)}</li>`).join('') + '</ul>');
      continue;
    }
    const markerKey = Object.keys(LINE_MARKERS).find((mk) => t.startsWith(mk));
    if (markerKey) {
      const rest = t.slice(markerKey.length).trim();
      // App.tsx と同じ規則：本文が自前の太字ラベルで始まるならそちらを優先し、ラベルの二重表示を防ぐ。
      const own = rest.match(/^\*\*([^*]+[：:])\*\*\s*/);
      const label = own ? own[1].replace(/[：:]$/, '') : LINE_MARKERS[markerKey];
      const body = own ? rest.slice(own[0].length) : rest;
      out.push(`<p style="margin:0 0 12px"><strong style="color:#2563eb">${inlineHtml(label)}：</strong>${inlineHtml(body)}</p>`); i++; continue;
    }
    out.push(`<p style="margin:0 0 12px">${inlineHtml(t)}</p>`); i++;
  }
  return out.join('\n');
}

console.log('--- Starting Static Site Generation (SSG) Pre-rendering ---');

if (!fs.existsSync(INDEX_HTML_PATH)) {
  console.error('Error: dist/index.html not found. Run "npm run build" first.');
  process.exit(1);
}

const templateHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');

// ── ルートindex.htmlに静的コンテンツを注入 ──────────
const moduleListHtml = modules.map(m =>
  `<li style="margin-bottom:12px"><a href="/stats-g3/${m.id}/" style="color:#2563eb;font-weight:600;text-decoration:none">${m.title}</a><br><span style="color:#555;font-size:0.9rem">${m.description}</span></li>`
).join('\n');

const rootStaticContent = `<div style="background:#eff6ff;border-bottom:1px solid #bfdbfe;padding:10px 16px;font-size:0.88rem;text-align:center;margin-bottom:16px;border-radius:6px;max-width:860px;margin-left:auto;margin-right:auto"><a href="https://study-apps.com/" style="color:#1e3a8a;text-decoration:none;font-weight:600">← study-apps.com 学習サイト集トップへ</a></div><article id="static-fallback" style="font-family:sans-serif;line-height:1.7;max-width:860px;margin:0 auto;padding:24px 16px">
  <h1 style="font-size:1.8rem;font-weight:700;border-bottom:2px solid #2563eb;padding-bottom:8px;margin-bottom:16px">統計検定 3級 学習リファレンス</h1>
  <p style="color:#444;margin-bottom:24px">${escHtml(pageMeta(null).description)}</p>
  <h2 style="font-size:1.3rem;font-weight:700;margin-bottom:12px">学習モジュール一覧</h2>
  <ul style="list-style:none;padding:0">
${moduleListHtml}
  </ul>
  <nav style="margin-top:32px;border-top:1px solid #ddd;padding-top:16px;display:flex;gap:16px;flex-wrap:wrap">
    <a href="/stats-g3/guide/" style="color:#2563eb">試験ガイドと公式集</a>
    <a href="/stats-g3/randomquiz/" style="color:#2563eb">全範囲クイズ</a>
    <a href="/stats-g3/about/" style="color:#2563eb">サイトについて</a>
    <a href="/stats-g3/privacy/" style="color:#2563eb;font-size:0.85rem">プライバシーポリシー</a>
  </nav>
  <p style="font-size:0.8rem;color:#888;margin-top:20px;border-top:1px solid #eee;padding-top:12px">※本サイトは個人による学習支援サイトであり、統計質保証推進協会・日本統計学会の公式サイトではありません。</p>
</article>`;

let rootIndexHtml = withMeta(templateHtml, pageMeta(null)).replace('<div id="root"></div>', `<div id="root">${rootStaticContent}</div>`);
const homeJsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  'name': '統計検定 3級 学習リファレンス',
  'url': `${BASE_URL}/`,
  'description': pageMeta(null).description,
  'inLanguage': 'ja'
});
rootIndexHtml = rootIndexHtml.replace('</head>', `<script type="application/ld+json">${homeJsonLd}</script>\n  </head>`);
fs.writeFileSync(INDEX_HTML_PATH, rootIndexHtml);

// base: './' generates relative paths — convert for subdirectory pages
const subDirTemplateHtml = templateHtml
  .replace(/href="\.\/assets\//g, 'href="../assets/')
  .replace(/src="\.\/assets\//g, 'src="../assets/')
  .replace(/href="\.\/favicon.svg"/g, 'href="../favicon.svg"')
  .replace(/href="\.\/icons.svg"/g, 'href="../icons.svg"');

let generatedCount = 0;

for (const mod of modules) {
  const modDir = path.join(DIST_DIR, mod.id);
  if (!fs.existsSync(modDir)) {
    fs.mkdirSync(modDir, { recursive: true });
  }

  const seoText = mdToHtml(mod.content);
  const pageUrl = `${BASE_URL}/${mod.id}/`;

  // クイズスニペット（最初の3問・静的HTMLにも本文として出す）。数式はrenderMathで実描画
  // （2026-08-04・stats-pre1/g2で同型の欠落=$...$未対応を発見・本サイトは現状該当データ無しだが同じ穴を予防）
  const quizSnippet = mod.quiz.slice(0, 3).map((q, qi) => {
    const renderInline = (t: string) => t.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/g).map((tok) => {
      if (tok.startsWith('$$') && tok.endsWith('$$') && tok.length >= 4) return renderMath(tok.slice(2, -2), true);
      if (tok.startsWith('$') && tok.endsWith('$') && tok.length >= 2) return renderMath(tok.slice(1, -1), false);
      return escHtml(tok);
    }).join('').replace(/\*\*(.*?)\*\*/g, '$1');
    return `<div style="margin-bottom:12px;padding:12px;background:#f8fafc;border-radius:6px;border-left:3px solid #2563eb">
  <p style="margin:0 0 6px;font-weight:600;color:#1e3a5f">Q${qi + 1}. ${q.question.split('\n').map(renderInline).join('<br>')}</p>
  <ol style="margin:0 0 8px;padding-left:24px;color:#444;font-size:0.92rem">${q.options.map((o) => `<li>${renderInline(o)}</li>`).join('')}</ol>
  <p style="margin:0;color:#444;font-size:0.92rem"><strong>正解：${q.correctAnswer + 1}番。</strong>${renderInline(q.explanation)}</p>
</div>`;
  }).join('\n');
  const quizSnippetHtml = `<section style="margin-top:28px">
  <h2 style="font-size:1.1rem;font-weight:700;margin-bottom:12px;color:#1e3a5f">確認クイズ（抜粋）</h2>
  ${quizSnippet}
  <p style="margin-top:12px;font-size:0.9rem;color:#555">このモジュールのクイズは全${mod.quiz.length}問です。</p>
</section>`;

  let modHtml = withMeta(subDirTemplateHtml, pageMeta(mod.id));

  const seoContentHtml = `<div style="background:#eff6ff;border-bottom:1px solid #bfdbfe;padding:10px 16px;font-size:0.88rem;text-align:center;margin-bottom:16px;border-radius:6px;max-width:860px;margin-left:auto;margin-right:auto"><a href="https://study-apps.com/" style="color:#1e3a8a;text-decoration:none;font-weight:600">← study-apps.com 学習サイト集トップへ</a></div><article id="static-fallback" style="font-family:sans-serif;line-height:1.7;max-width:860px;margin:0 auto;padding:24px 16px">
  <nav style="margin-bottom:16px"><a href="/stats-g3/" style="color:#2563eb;text-decoration:none">← 学習リファレンス ホーム</a></nav>
  <h1 style="font-size:1.6rem;font-weight:700;border-bottom:2px solid #2563eb;padding-bottom:8px;margin-bottom:12px">${mod.title}</h1>
  <p style="color:#555;margin-bottom:20px;font-size:1.05rem">${mod.description}</p>
  <div style="color:#333">${seoText}</div>
  <div class="page-sources">
    <p class="page-updated">最終更新：${jaDate(mod.updatedAt)}</p>
    <p class="page-sources-title">出典</p>
    <ul>${mod.sources.map((src) => `<li><a href="${escHtml(src.url)}" target="_blank" rel="noopener noreferrer">${escHtml(src.label)}</a>：${escHtml(src.note)}</li>`).join('')}</ul>
  </div>
  ${quizSnippetHtml}
  <nav style="margin-top:32px;border-top:1px solid #ddd;padding-top:16px">
    <a href="/stats-g3/" style="color:#2563eb;text-decoration:none">← ホームへ戻る</a>
  </nav>
  <p style="font-size:0.8rem;color:#888;margin-top:20px;border-top:1px solid #eee;padding-top:12px">※本サイトは個人による学習支援サイトであり、統計質保証推進協会・日本統計学会の公式サイトではありません。</p>
</article>`;

  modHtml = modHtml.replace('<div id="root"></div>', `<div id="root">${seoContentHtml}</div>`);
  // O-2-10（2026-08-05）：下層ページにBreadcrumbListが欠落していた（LearningResourceのみ）。
  const modJsonLd = JSON.stringify([
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      'itemListElement': [
        { '@type': 'ListItem', 'position': 1, 'name': 'ホーム', 'item': `${BASE_URL}/` },
        { '@type': 'ListItem', 'position': 2, 'name': chapterNames[mod.chapter] ?? `第${mod.chapter}章`, 'item': `${BASE_URL}/` },
        { '@type': 'ListItem', 'position': 3, 'name': mod.title, 'item': pageUrl }
      ]
    },
    {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      'name': mod.title,
      'description': mod.description,
      'url': pageUrl,
      'inLanguage': 'ja',
      'learningResourceType': 'Article',
      'provider': { '@type': 'Organization', 'name': 'study-apps.com', 'url': 'https://study-apps.com' }
    }
  ]);
  modHtml = modHtml.replace('</head>', `<script type="application/ld+json">${modJsonLd}</script>\n  </head>`);

  fs.writeFileSync(path.join(modDir, 'index.html'), modHtml);
  generatedCount++;
}

const staticPageContents: Record<string, string> = {
  guide: shell(buildExamGuideHtml('/stats-g3', (f) => renderMath(f, false))),
  about: shell(buildAboutHtml('/stats-g3')),
  randomquiz: shell(`<h1 style="font-size:1.6rem;font-weight:700;border-bottom:2px solid #2563eb;padding-bottom:8px;margin-bottom:20px">全範囲クイズ</h1>
  <p style="color:#555;margin-bottom:20px">統計検定3級の範囲の${comprehensiveQuizQuestions.length}問を、頁をまたいでランダムな順で出題します。始めるには、JavaScript を有効にしてこのページを開いてください。</p>
  <h2 style="font-size:1.2rem;font-weight:700;margin:24px 0 12px">出題する頁</h2>
  <ul style="list-style:none;padding:0">
    ${modules.map(m => `<li style="margin-bottom:6px"><a href="/stats-g3/${m.id}/" style="color:#2563eb;text-decoration:none;font-size:0.95rem">${escHtml(m.title)}</a></li>`).join('\n    ')}
  </ul>`),
  privacy: shell(`<h1 style="font-size:1.6rem;font-weight:700;border-bottom:2px solid #2563eb;padding-bottom:8px;margin-bottom:8px">プライバシーポリシー</h1>
  <p style="color:#888;font-size:0.9rem;margin-bottom:24px">最終更新：${jaDate(PAGE_UPDATED.privacy)}</p>
  <section style="margin-bottom:24px">
    <h2 style="font-size:1.15rem;font-weight:700;margin-bottom:8px">1. サイトについて</h2>
    <p style="color:#444">本サイト「統計検定 3級 学習リファレンス」は、統計検定3級の学習を支援することを目的とした個人運営のサイトです。</p>
    <p style="color:#444">本サイトは、統計質保証推進協会および日本統計学会の公式サイトではありません。試験の出題範囲・申込方法・合否については、必ず公式サイトをご確認ください。本サイトのコンテンツは学習目的で作成されたものであり、内容の正確性・完全性を保証するものではありません。</p>
  </section>
  <section style="margin-bottom:24px">
    <h2 style="font-size:1.15rem;font-weight:700;margin-bottom:8px">2. Google Analytics の利用について</h2>
    <p style="color:#444">本サイトでは、アクセス状況を把握するために <strong>Google Analytics</strong>（Google LLC 提供）を使用しています。</p>
    <p style="color:#444"><strong>送信される情報の例：</strong>閲覧したページのURL・滞在時間・使用デバイス・おおまかな地域情報（IPアドレスから推定）など。これらの情報はCookieを通じてGoogleのサーバーに送信されます。個人を特定する情報は収集しません。</p>
    <p style="color:#444"><strong>利用目的：</strong>コンテンツ改善のためのアクセス分析</p>
    <p style="color:#444"><strong>オプトアウト：</strong><a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" style="color:#2563eb">Google アナリティクス オプトアウト アドオン</a>をインストールすることで、データ送信を無効にできます。</p>
    <p style="color:#444">Googleのプライバシーポリシーは<a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" style="color:#2563eb">こちら</a>をご参照ください。</p>
  </section>
  <section style="margin-bottom:24px">
    <h2 style="font-size:1.15rem;font-weight:700;margin-bottom:8px">3. Google AdSense の利用について</h2>
    <p style="color:#444">本サイトでは、広告配信のために <strong>Google AdSense</strong>（Google LLC 提供）を使用しています。</p>
    <p style="color:#444"><strong>送信される情報の例：</strong>閲覧履歴・Cookieに保存された識別情報など。これらは広告のパーソナライズ（行動ターゲティング）に使用されます。</p>
    <p style="color:#444"><strong>利用目的：</strong>サイト運営費用の確保</p>
    <p style="color:#444"><strong>オプトアウト：</strong><a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" style="color:#2563eb">広告設定ページ</a>でパーソナライズ広告を無効にできます。また、<a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" style="color:#2563eb">Digital Advertising Alliance</a> のオプトアウトツールもご利用いただけます。</p>
  </section>
  <section style="margin-bottom:24px">
    <h2 style="font-size:1.15rem;font-weight:700;margin-bottom:8px">4. Cookieについて</h2>
    <p style="color:#444">本サイトでは、Google Analytics および Google AdSense の機能提供のためにCookieを使用しています。ブラウザの設定からCookieを無効にすることができますが、一部機能が正常に動作しない場合があります。</p>
  </section>
  <section style="margin-bottom:24px">
    <h2 style="font-size:1.15rem;font-weight:700;margin-bottom:8px">5. 学習進捗データについて</h2>
    <p style="color:#444">クイズの得点・完了状況は、お使いのブラウザの <strong>ローカルストレージ</strong> にのみ保存されます。このデータは外部サーバーへ送信されることはなく、運営者も閲覧できません。ブラウザのデータ削除により消去されます。</p>
  </section>
  <section style="margin-bottom:24px">
    <h2 style="font-size:1.15rem;font-weight:700;margin-bottom:8px">6. コンテンツの免責事項</h2>
    <p style="color:#444">本サイトの解説・問題・公式は学習目的で作成されており、内容の正確性を保証するものではありません。本サイトの情報を利用したことによるいかなる損害についても、運営者は責任を負いかねます。また、本サイトは統計検定への合格を保証するものではありません。</p>
  </section>
  <section>
    <h2 style="font-size:1.15rem;font-weight:700;margin-bottom:8px">7. 本ポリシーの変更</h2>
    <p style="color:#444">本ポリシーは予告なく変更される場合があります。変更後のポリシーはこのページへの掲載をもって効力を生じます。</p>
  </section>`),
};

for (const [page, bodyHtml] of Object.entries(staticPageContents)) {
  const meta = pageMeta(page);
  const pageDir = path.join(DIST_DIR, page);
  fs.mkdirSync(pageDir, { recursive: true });
  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: meta.name,
    description: meta.description,
    url: meta.url,
    inLanguage: 'ja',
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: `${BASE_URL}/` },
  };
  const pageHtml = withMeta(subDirTemplateHtml, meta)
    .replace('<div id="root"></div>', () => `<div id="root">${bodyHtml}</div>`)
    .replace('</head>', () => `<script type="application/ld+json">${JSON.stringify(pageJsonLd)}</script>\n  </head>`);
  fs.writeFileSync(path.join(pageDir, 'index.html'), pageHtml);
  generatedCount++;
}

// ── 旧URLの転送頁（noindex。sitemap には入れない） ──────────────
const REDIRECTS: Record<string, { to: string; canonical: string; text: string }> = {
  cheatsheet: { to: '/stats-g3/guide/#formulas', canonical: `${BASE_URL}/guide/`, text: '公式集は試験ガイドの頁に移りました' },
  usecase: { to: '/stats-g3/guide/#purpose', canonical: `${BASE_URL}/guide/`, text: '目的から頁を選ぶ表は試験ガイドの頁に移りました' },
  glossary: { to: '/stats-g3/', canonical: `${BASE_URL}/`, text: '用語の説明は各頁の本文に移りました' },
};
for (const [slug, r] of Object.entries(REDIRECTS)) {
  fs.mkdirSync(path.join(DIST_DIR, slug), { recursive: true });
  fs.writeFileSync(path.join(DIST_DIR, slug, 'index.html'), `<!doctype html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${r.text} | ${SITE_NAME}</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${r.canonical}">
<meta http-equiv="refresh" content="0; url=${r.to}">
</head>
<body>
<p>${r.text}。<a href="${r.to}">移った先を開く</a></p>
</body>
</html>
`);
}

// ── sitemap.xml の生成 ──────────────────────────────
// lastmod はページ単位の実更新日（O-2-27）。モジュールは m.updatedAt、それ以外は pageInfo.ts の日付を使う。

const moduleUrls = modules.map(m =>
  `  <url>\n    <loc>${BASE_URL}/${m.id}/</loc>\n    <lastmod>${m.updatedAt}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`
).join('\n');

const STATIC_PAGES = ['guide', 'about', 'privacy'] as const;
const staticUrls = STATIC_PAGES.map(p =>
  `  <url>\n    <loc>${BASE_URL}/${p}/</loc>\n    <lastmod>${PAGE_UPDATED[p]}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`
).join('\n');

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${BASE_URL}/</loc>
    <lastmod>${PAGE_UPDATED.home}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
${moduleUrls}
${staticUrls}
</urlset>`;

fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml);

console.log(`✅ Generated ${generatedCount} static HTML files successfully!`);
console.log(`✅ Generated sitemap.xml with ${modules.length + STATIC_PAGES.length + 1} URLs.`);

// ── OGP Image Generation ─────────────────────────
const ogpSvg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#f8fafc"/>
  <rect width="1200" height="12" fill="#0075de"/>
  <rect x="0" y="0" width="360" height="630" fill="#0075de" fill-opacity="0.05"/>
  <rect x="80" y="230" width="8" height="160" rx="4" fill="#0075de"/>
  <text x="112" y="300" font-family="Yu Gothic UI,Yu Gothic,Meiryo,Hiragino Sans,sans-serif" font-size="52" font-weight="700" fill="#0f172a">統計検定 3級</text>
  <text x="112" y="368" font-family="Yu Gothic UI,Yu Gothic,Meiryo,Hiragino Sans,sans-serif" font-size="52" font-weight="700" fill="#0f172a">学習リファレンス</text>
  <text x="112" y="430" font-family="Yu Gothic UI,Yu Gothic,Meiryo,Hiragino Sans,sans-serif" font-size="26" fill="#64748b">データの整理・確率・確率分布・統計的推測</text>
  <text x="1120" y="600" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-size="22" fill="#94a3b8">study-apps.com</text>
</svg>`;

const ogpBuffer = await sharp(Buffer.from(ogpSvg)).png().toBuffer();
fs.writeFileSync(path.join(DIST_DIR, 'ogp.png'), ogpBuffer);
console.log('✅ Generated ogp.png');
