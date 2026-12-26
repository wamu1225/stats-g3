// 「サイトについて」の本文。画面（App.tsx）と静的HTML（prerender.ts）の両方がここから出す。
import { modules } from './modules';
import { comprehensiveQuizQuestions } from './comprehensiveQuiz';
import { chapterNames } from './chapters';
import { PAGE_UPDATED, jaDate } from './pageInfo';

const ext = (url: string, label: string) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;

export function buildAboutHtml(base: string): string {
  return `<div class="privacy-page">
  <h1>サイトについて</h1>
  <p class="privacy-updated">最終更新：${jaDate(PAGE_UPDATED.about)}</p>
  <section>
    <h2>だれのためのサイトか</h2>
    <p>統計をはじめて学ぶ人が、統計検定3級の範囲を中学から高校の数学で読めるように作っています。中身は次の3つです。</p>
    <ul>
      <li><strong>${modules.length}の学習頁</strong>：${Object.values(chapterNames).join('、')}の${Object.keys(chapterNames).length}章です。頁ごとに確認クイズがあります。</li>
      <li><strong><a href="${base}/guide/">試験ガイドと公式集</a></strong>：試験の形式、目的から頁を選ぶ表、公式の一覧です。</li>
      <li><strong><a href="${base}/randomquiz/">全範囲クイズ</a></strong>：学習頁とは別に作った${comprehensiveQuizQuestions.length}問です。</li>
    </ul>
  </section>
  <section>
    <h2>もとにした資料</h2>
    <p>どこまで扱うかは、${ext('https://www.toukei-kentei.jp/hubfs/files/grade_range/grade3_hani_20181214.pdf', '3級の出題範囲表')}で決めました。t分布のように表に無い内容も一部で扱い、<a href="${base}/guide/#outside">範囲の外の内容の表</a>に分けてあります。</p>
    <p>実データの例には、国や気象庁の統計を使っています。</p>
    <ul>
      <li>気象庁の気温の観測値と平年値</li>
      <li>厚生労働省の国民生活基礎調査、人口動態統計</li>
      <li>総務省の消費者物価指数、家計調査、国勢調査</li>
      <li>文部科学省の学校保健統計調査</li>
    </ul>
    <p>調査の年と元の頁へのリンクは、学習頁の終わりの「出典」にあります。出典の無い数値は、練習用に作ったものです。</p>
  </section>
  <section>
    <h2>計算をどう確かめているか</h2>
    <p>公的統計から求めた割合や平均は、元の数値と式を一緒に載せているので、電卓で同じ計算ができます。検定と推定で使う t 分布の値と p 値は、Python の SciPy でも計算して、同じになることを確かめました。</p>
  </section>
  <section>
    <h2>間違いを直すとき</h2>
    <p>本文を直したときは、その頁の「最終更新」を直した日に変えます。色や配置だけの変更では、日付を変えません。</p>
  </section>
  <section>
    <h2>作っている人と連絡先</h2>
    <p>wamu が個人で作り、運営しています。間違いや分かりにくい所は、${ext('https://study-apps.com/contact/', '連絡先の頁')}から知らせてください。</p>
  </section>
</div>`;
}
