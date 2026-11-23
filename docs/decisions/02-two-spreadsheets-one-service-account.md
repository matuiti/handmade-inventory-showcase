# 2. データ連携アーキテクチャ：スプレッドシート2枚・サービスアカウント1つ

## 背景

商品・材料マスタはhandmade-dashboardリポジトリ側が引き続き管理し、このリポジトリはそれを読み取り専用で使う（[decisions/01](./01-inherited-spec-from-dashboard-repo.md)）。両リポジトリが同時並行で開発され続けることを踏まえ、「片方のスキーマ変更でもう片方が気づかず壊れる」「片方のバグでもう片方のマスタデータを書き換えてしまう」というリスクをどう抑えるかを、handmade-dashboardリポジトリ側での会話で討議した。

## 決定

- **新しいGoogle Cloudプロジェクトを1つ作成**し、その中に**新しいサービスアカウントを1つ作成**する（このリポジトリ専用）
- 同じ1つのサービスアカウントに、**ファイルごとに異なる権限**を与える（Googleの共有権限はサービスアカウント単位ではなくファイル単位で設定できるため、1つのアカウントで両立できる）：
  - handmade-dashboard側の既存スプレッドシート → **閲覧者（Viewer）**として共有。読み取り専用
  - このリポジトリ専用の新しいスプレッドシート → **編集者（Editor）**として共有。読み書き両方
- コード側でも、`lib/data/dashboard-sheets-client.ts`は`getRange`のみを公開し、書き込み関数を一切持たせない（Google側の権限だけでなく、コード上の関数の有無でも書き込みを構造的に不可能にする）

## なぜ1枚のスプレッドシートに新しいタブを追加するだけではダメなのか

Googleスプレッドシートの共有権限は**タブ単位ではなくファイル単位**でしか設定できない。在庫管理アプリの新しいログ用タブを既存スプレッドシートの中に作ると、そのタブへの書き込みのためにサービスアカウントへ「ファイル全体への編集権限」を与えるしかなく、結果的にItems/Materialsタブにも書き込める状態に戻ってしまう。そのため書く場所は別ファイルに分離する。

## なぜ新しいGoogle Cloudプロジェクトも作るのか

Google Sheets APIの呼び出し回数上限（クォータ）は、Googleのプロジェクト単位でカウントされる。同じプロジェクトに新しいサービスアカウントを作るだけだと、2つのアプリの通信が同じ上限を奪い合うことになる。プロジェクトごと分けておけば、お互いのアクセス量に影響しない。

## 環境変数

`.env.local.example`参照。要点は：

- `GOOGLE_SHEETS_CLIENT_EMAIL` / `GOOGLE_SHEETS_PRIVATE_KEY`：新しいサービスアカウント1つ分の資格情報（読み書き両方の接続で共用する）
- `DASHBOARD_SPREADSHEET_ID`：handmade-dashboard側の既存スプレッドシートID（読み取り専用）
- `INVENTORY_SPREADSHEET_ID`：このアプリ専用の新しいスプレッドシートID（読み書き）

## ログイン（Auth.js）まわり

- OAuthクライアント（`AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET`）はhandmade-dashboardと**同じものを流用**する（OAuth同意画面の管理を1箇所に保てる）
  - 「承認済みのリダイレクトURI」はドメイン＋パスの文字列そのものを許可する仕組みで、どのアプリからのアクセスかは区別しない。開発時はどちらのアプリも`http://localhost:3000/api/auth/callback/google`を使うため、**handmade-dashboard側で登録済みのURIがそのまま使え、追加登録は不要**（2026/08/09に気づいて訂正。当初は追加登録が必要と誤って書いていた）
  - 例外：両方のdevサーバーを同時起動すると、後から起動した方がポート被りで3001等にずれる。その場合だけ`http://localhost:3001/api/auth/callback/google`を追加登録する（頻発しない限り対応は不要。同時起動を避ける運用でもよい）
  - 本番デプロイ時（Vercel）は、このアプリの本番ドメイン用のリダイレクトURIを新規登録する必要がある（handmade-dashboardリポジトリの`docs/decisions/24`のパターンと同じ）
- `AUTH_SECRET`は使い回さず、このリポジトリ専用の値を生成する
- ログイン許可判定（Usersシート照合）は、`lib/data/users-repository.ts`経由でhandmade-dashboard側スプレッドシートを読み取り専用で参照する。ユーザーの登録・編集はhandmade-dashboard側（`/users`）で行う
- 開発用ログインバイパス（`ENABLE_DEV_LOGIN_BYPASS`）はhandmade-dashboardの`decisions/17`と同じパターンをそのまま移植した
- **Google Drive OAuthのセットアップは不要**。商品サムネイルはhandmade-dashboard側が既に公開URL（`https://lh3.googleusercontent.com/d/{fileId}`）としてアップロード済みのものを、このリポジトリは`<img>`で表示するだけだから（アップロード・削除はhandmade-dashboard側の役割のまま）

## 手作業で必要になること（このリポジトリのコードでは自動化できない）

1. 新しいGoogle Cloudプロジェクトの作成
2. その中に新しいサービスアカウントを作成し、鍵（JSON）をダウンロード
3. handmade-dashboard側の既存スプレッドシートの共有設定に、このサービスアカウントを「閲覧者」として追加
4. このアプリ専用の新しいスプレッドシートを作成し、同じサービスアカウントを「編集者」として追加

開発時のOAuthリダイレクトURI登録は**不要**（上記「ログイン（Auth.js）まわり」参照。handmade-dashboard側の登録がそのまま使える）。

いずれも開発用のテスト環境の中で完結する作業で、作家側の作業は発生しない（本番移行時は別途、handmade-dashboardリポジトリの`docs/decisions/24`のチェックリストに1項目追加する想定）。

## 関連
- handmade-dashboardリポジトリ `docs/decisions/03-why-not-separate-api-yet.md`（スプレッドシートDB自体の設計方針）
- handmade-dashboardリポジトリ `docs/decisions/24-production-migration-checklist-sheets-and-drive.md`（本番移行チェックリスト）
- [decisions/01](./01-inherited-spec-from-dashboard-repo.md)
- [目次に戻る](../README.md)
