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
    <h2>このサイトについて</h2>
    <p>「統計検定 3級 学習リファレンス」は、統計検定3級の範囲を学ぶ人のための、個人運営の学習サイトです。中学から高校の数学で読める解説と、動かせるグラフ、確認クイズを載せています。</p>
    <p class="privacy-disclaimer">本サイトは、統計質保証推進協会および日本統計学会の公式サイトではありません。試験の最新情報、申し込み方法、合否については、公式サイトをご確認ください。</p>
  </section>
  <section>
    <h2>載せているもの</h2>
    <ul>
      <li><strong>学習頁（全${Object.keys(chapterNames).length}章、${modules.length}頁）</strong>：${Object.values(chapterNames).join('、')}</li>
      <li><strong><a href="${base}/guide/">試験ガイドと公式集</a></strong>：試験の形式、出題範囲と目的から頁を選ぶ表、公式の一覧</li>
      <li><strong>確認クイズと全範囲クイズ</strong>：学習頁ごとのクイズと、全部の頁から出題する${comprehensiveQuizQuestions.length}問</li>
    </ul>
  </section>
  <section>
    <h2>出典にしている資料</h2>
    <ul>
      <li>${ext('https://www.toukei-kentei.jp/hubfs/files/grade_range/grade3_hani_20181214.pdf', '統計検定 3級 出題範囲表')}と、統計検定の公式サイト</li>
      <li>気象庁の気象データと平年値</li>
      <li>厚生労働省の国民生活基礎調査と人口動態統計</li>
      <li>総務省の消費者物価指数、家計調査、国勢調査</li>
      <li>文部科学省の学校保健統計調査</li>
    </ul>
    <p>使った資料と数値は、各頁の末尾の「出典」に書いています。出典を書いていない例の数値は、計算の練習用に作ったものです。出題範囲表に無い内容を入れたところは、${`<a href="${base}/guide/#outside">試験ガイドの表</a>`}にまとめています。</p>
  </section>
  <section>
    <h2>運営者と問い合わせ先</h2>
    <p>個人が運営しています。広告（Google AdSense）を掲載しています。内容の誤りやご意見は、${ext('https://forms.gle/ccMv7oKwz6ysDHBe6', 'お問い合わせフォーム')}からお知らせください。</p>
  </section>
  <section>
    <h2>免責事項</h2>
    <p>本サイトの解説、問題、公式は学習目的で作成しており、内容の正確性や完全性を保証するものではありません。本サイトの情報を利用したことによる損害について、運営者は責任を負いかねます。また、統計検定への合格を保証するものではありません。</p>
  </section>
</div>`;
}
