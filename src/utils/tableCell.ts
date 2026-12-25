// 表のセルの最小幅。狭い画面で「範囲」「中央値」のような語が1字ずつ縦に折れるのを防ぐ。
// 画面（App.tsx）と静的HTML（prerender.ts）で同じ規則を使う。足りない分は表ごと横に動かせる。
export function cellWidth(raw: string, col: number): { nowrap: boolean; minWidth?: string } {
  const text = raw.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\$[^$]+\$/g, 'xx').replace(/\*\*/g, '');
  const limit = col === 0 ? 8 : 6;
  if (text.length <= limit) return { nowrap: true };
  return { nowrap: false, minWidth: col === 0 ? '7em' : '6em' };
}
