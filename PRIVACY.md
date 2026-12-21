# Site Tab Groups プライバシーポリシー

最終更新日 2026-12-21

Site Tab Groups はタブを整理するためにブラウザ内で URL を読み取ります。開発者は閲覧したページの URL や設定を受け取りません。

## 扱う情報

- **タブの URL**　グループに振り分けるために、開いたページのホスト名をルールと照合します。重複タブの整理が有効な場合は、ルールにないサイトも含め、同じページを開いているタブがあるかを調べます。この機能は初期設定で有効です。拡張機能は読み取った URL を保存・送信しません。ページ本文は読み取りません。
- **設定**　利用者が入力したホスト名、グループ名、色、クエリの扱い、重複タブの整理の設定をブラウザの同期ストレージ（storage.sync）に保存します。同期が有効な場合、ブラウザが Google アカウント（Chrome）または Mozilla アカウント（Firefox）を通じて、設定をほかの端末に同期することがあります。
- **一時的な情報**　新しいタブの ID とブラウザの起動時刻を storage.session に保存します。新しく開いたタブと起動時に復元したタブを区別するために使い、ブラウザのセッションが終了すると消えます。

## 情報の利用と管理

拡張機能自体はネットワーク通信を行いません。広告やアクセス解析の仕組みはありません。開発者は利用者の情報を販売したり、第三者に提供したりしません。

設定画面でルールを削除したり、重複タブの整理を無効にしたりしてから保存できます。同期の管理にはブラウザの同期設定を使ってください。

## 問い合わせ

[GitHub Issues](https://github.com/asonas/site-tab-groups/issues) は公開されています。閲覧中の URL や個人情報を書き込まないでください。

---

# Site Tab Groups Privacy Policy

Last updated 2026-12-21

Site Tab Groups reads tab URLs in your browser to organize tabs. The developer does not receive your browsing history or settings.

## Information used

- **Tab URLs.** The extension compares hostnames with your rules to group tabs. When duplicate handling is enabled (the default), it also compares URLs across all sites, including sites without rules, to find an existing tab for the same page. The extension neither saves nor transmits the URLs it reads. It does not read page content.
- **Settings.** The hostnames, group names, colors, query preferences and duplicate setting you enter are saved in the browser’s storage.sync area. If sync is enabled, your browser may sync these settings to your other devices through your Google account (Chrome) or Mozilla account (Firefox).
- **Temporary information.** The extension keeps new tab IDs and the browser startup time in storage.session to distinguish new tabs from restored tabs. This information is cleared when the browser session ends.

## Use and controls

The extension makes no network requests and includes no ads or analytics. The developer does not sell or share user data with third parties.

To delete rules or disable duplicate handling, make your changes in the extension settings and save them. Use your browser settings to manage sync.

## Contact

[GitHub Issues](https://github.com/asonas/site-tab-groups/issues) is public. Please leave out personal information and private URLs.
