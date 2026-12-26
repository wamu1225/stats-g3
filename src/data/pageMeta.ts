// 頁ごとの title、description、canonical。画面（App.tsx）と静的HTML（prerender.ts）の両方がここを見る。
import { modules } from './modules';
import { comprehensiveQuizQuestions } from './comprehensiveQuiz';

export const SITE_NAME = '統計検定 3級 学習リファレンス';
export const BASE_URL = 'https://study-apps.com/stats-g3';

export interface PageMeta { name: string; title: string; description: string; url: string; noindex?: boolean }

/** 広告のコードを入れない頁。静的HTMLから外し、画面でも行き来のときに頁を読み込み直す */
export const AD_FREE: readonly string[] = ['randomquiz', 'about', 'privacy'];

const PAGES: Record<string, { name: string; description: string; noindex?: boolean }> = {
  guide: {
    name: '試験ガイドと公式集',
    description: '統計検定3級の試験形式、CBT方式の合格率の推移、出題範囲と目的から頁を選ぶ表、電卓だけで標準偏差を出す手順と、分野別の公式一覧です。',
  },
  randomquiz: {
    name: '全範囲クイズ',
    description: `統計検定3級の範囲から${comprehensiveQuizQuestions.length}問をランダムな順で出題するクイズです。`,
    noindex: true,
  },
  about: { name: 'サイトについて', description: '3級の出題範囲表と公的統計のうち何をもとに作ったか、計算の確かめ方、間違いを直すときの扱い、運営者の連絡先を載せています。' },
  privacy: { name: 'プライバシーポリシー', description: 'クイズの記録の保存先、Google AdSense の広告と Cookie、アクセスの計測と、それぞれを断る方法をまとめています。' },
};

/** slug が null ならトップ */
export function pageMeta(slug: string | null): PageMeta {
  const m = slug ? modules.find((x) => x.id === slug) ?? null : null;
  const p = m ? { name: m.title, description: m.description, noindex: false } : slug ? PAGES[slug] : null;
  if (!p) return {
    name: SITE_NAME, title: SITE_NAME, url: `${BASE_URL}/`,
    description: `統計検定3級の範囲を${modules.length}頁で解説。世帯所得、気温とアイスの支出、出生数などの公的統計を使い、図と計算の手順、確認クイズを載せています。`,
  };
  return { name: p.name, title: `${p.name} | ${SITE_NAME}`, description: p.description, url: `${BASE_URL}/${slug}/`, noindex: p.noindex };
}

/** 画面内の移動で head を頁に合わせる */
export function applyMeta(meta: PageMeta): void {
  document.title = meta.title;
  const set = (sel: string, attr: string, value: string) => document.head.querySelector(sel)?.setAttribute(attr, value);
  set('meta[name="description"]', 'content', meta.description);
  set('link[rel="canonical"]', 'href', meta.url);
  for (const p of ['og', 'twitter']) {
    const key = p === 'og' ? 'property' : 'name';
    set(`meta[${key}="${p}:title"]`, 'content', meta.title);
    set(`meta[${key}="${p}:description"]`, 'content', meta.description);
  }
  set('meta[property="og:url"]', 'content', meta.url);
  document.head.querySelector('meta[name="robots"]')?.remove();
  if (meta.noindex) {
    const el = document.createElement('meta');
    el.name = 'robots'; el.content = 'noindex';
    document.head.append(el);
  }
}
