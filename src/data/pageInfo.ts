// モジュール以外の頁の更新日。中身を実際に変えた日だけを書く（見た目だけの変更では動かさない）。
// 画面の「最終更新」と sitemap の lastmod の両方がここを見る。モジュールは modules.ts の updatedAt。
export const PAGE_UPDATED = {
  home: '2026-12-26',
  glossary: '2026-12-26',
  guide: '2026-12-26',
  usecase: '2026-12-22',
  about: '2026-12-26',
  privacy: '2026-08-06',
} as const;

/** '2026-12-26' → '2026年12月26日' */
export const jaDate = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y}年${m}月${d}日`;
};
