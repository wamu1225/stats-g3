// 試験ガイドと公式集。本文は src/data/examGuide.ts（静的HTMLと共通の単一ソース）。
import React, { useEffect, useMemo, useRef } from 'react';
import katex from 'katex';
import { buildExamGuideHtml } from '../data/examGuide';

const math = (formula: string) =>
  `<span class="katex-inline">${katex.renderToString(formula, { throwOnError: false, output: 'html' })}</span>`;

export const ExamGuide: React.FC<{ base: string }> = ({ base }) => {
  const ref = useRef<HTMLDivElement>(null);
  const html = useMemo(() => buildExamGuideHtml(base, math), [base]);

  // 旧 /cheatsheet/ からは /guide/#formulas で来る。本文は描画後に差し替わるので、ここで位置を合わせる。
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const go = () => ref.current?.querySelector(`#${CSS.escape(id)}`)?.scrollIntoView();
    go();
    // 数式フォントの読み込みで高さが変わるため、読み込み後にもう一度合わせる
    document.fonts?.ready.then(go);
  }, []);

  return <div ref={ref} dangerouslySetInnerHTML={{ __html: html }} />;
};
