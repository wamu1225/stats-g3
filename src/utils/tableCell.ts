// 表のセルの幅の規則。短い語と数値は折らず、長い文は折る。
// 画面（App.tsx）と静的HTML（prerender.ts）で同じクラスを付け、見た目は App.css の .md-table で決める。
export function cellClass(raw: string, col: number, head: boolean): string {
  const text = raw.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\$[^$]+\$/g, 'xx').replace(/\*\*/g, '');
  // 数式が2つ以上あるセルは、間で折る
  if ((raw.match(/\$[^$]+\$/g) ?? []).length > 1) return 'cell-text';
  const limit = head ? 4 : col === 0 ? 8 : 6;
  return text.length <= limit ? 'cell-nowrap' : head ? 'cell-head' : 'cell-text';
}
