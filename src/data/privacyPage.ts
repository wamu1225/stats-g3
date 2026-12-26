// プライバシーポリシーの本文。画面（App.tsx）と静的HTML（prerender.ts）の両方がここから出す。
// 広告の節は、AdSense の必須コンテンツ（https://support.google.com/adsense/answer/1348695）に合わせている。
import { PAGE_UPDATED, jaDate } from './pageInfo';

const ext = (url: string, label: string) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;

export const PRIVACY_HTML = `<div class="privacy-page">
  <h1>プライバシーポリシー</h1>
  <p class="privacy-updated">最終更新：${jaDate(PAGE_UPDATED.privacy)}</p>
  <section>
    <h2>学習の記録</h2>
    <p>クイズの得点と解いた日は、お使いのブラウザのローカルストレージにだけ保存します。どこにも送信しないので、運営者にも見えません。消したいときは、ブラウザの閲覧データ（サイトデータ）を削除します。</p>
  </section>
  <section>
    <h2>広告の配信</h2>
    <p>このサイトは Google AdSense を使い、Google などの第三者配信事業者の広告を載せます。</p>
    <ul>
      <li>第三者配信事業者は Cookie を使い、あなたがこのサイトや他のサイトに過去にアクセスした情報に基づいて、広告を配信します。</li>
      <li>Google と Google のパートナーは、広告 Cookie によって、このサイトや他のサイトへのアクセス情報に基づく広告を表示します。</li>
      <li>Google の${ext('https://www.google.com/settings/ads', '広告設定')}を開くと、パーソナライズ広告を無効にできます。</li>
      <li>Google 以外の事業者が Cookie をパーソナライズ広告に使うのは、${ext('https://www.aboutads.info/choices/', 'www.aboutads.info')}で無効にできます。</li>
    </ul>
    <p>無効にしても広告は出ますが、過去のアクセスに合わせた内容ではなくなります。全範囲クイズ、サイトについて、この頁には広告のコードを入れていません。</p>
  </section>
  <section>
    <h2>アクセスの計測</h2>
    <p>読まれている頁を調べ、改善に役立てるために、Google アナリティクスで計測しています。Cookie を使い、開いた頁の URL、どこから来たか、端末とブラウザの種類、おおよその地域、訪問が同じブラウザからかを区別する番号などが Google に送られます。運営者には、だれが見たのか（名前や連絡先）は分かりません。</p>
    <p>計測を断るには、${ext('https://tools.google.com/dlpage/gaoptout?hl=ja', 'Google アナリティクス オプトアウト アドオン')}をブラウザに入れます。送られた情報の使われ方は、Google の${ext('https://policies.google.com/technologies/partner-sites?hl=ja', '「Google のサービスを使用するサイトやアプリから収集した情報の Google による使用」')}で読めます。</p>
  </section>
  <section>
    <h2>書体の読み込み</h2>
    <p>画面の書体は Google Fonts から読み込みます。このとき、IP アドレスなど通信に必要な情報が Google に届きます。</p>
  </section>
  <section>
    <h2>もっと詳しく</h2>
    <p>study-apps.com 全体の方針は、${ext('https://study-apps.com/privacy/', 'トップのサイトのプライバシーポリシー')}にまとめています。この頁を書き換えたときは、上の「最終更新」の日付を直します。</p>
  </section>
</div>`;
