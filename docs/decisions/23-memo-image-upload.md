# 23. 記録のメモに写真を添付する（Drive OAuthをこのアプリ用にセットアップ）

- 日付：2026/09/29
- 状態：**決定**（実装済み・Google Cloud側のセットアップ済み・写真の添付と表示はユーザーが実機で確認済み。写真の選択まわりは[decisions/24](./24-edit-delete-memo.md)で`src/components/memo-photos/`に共通化した）
- 前提：[decisions/19](./19-stock-check-data-design-provisional.md)（画像の保存先の仮決め）、[decisions/21](./21-record-screen-tiles-and-level-picker.md)（記録画面）、[decisions/22](./22-shop-page-status-history-cancel.md)（メモ履歴に写真を出す形は実装済み）

## 背景

decisions/19で、メモに添付する写真は「ダッシュボードと同じGoogle Drive＋OAuth方式を、このアプリ用に別途セットアップ。1記録最大4枚。ブラウザ側で縮小」と仮決めしていた。記録画面（decisions/21）とお店ページ（decisions/22）は写真なしで先に作ったので、残っていた写真の添付を足す。

## 決定

### 画面（記録画面のジャンル一覧、メモ欄のすぐ下）

- 点線の「＋ 写真」の枠をタップ → スマホの写真選択（カメラ撮影も選べる）。複数枚まとめて選べる
- 選んだ写真は4列の小さな正方形で並び、右上の「×」で外せる。4枚になると「＋ 写真」は消える（5枚以上選んだら4枚目までを使い、「写真は4枚までです」と出す）
- 写真だけでも保存できる（アイテム0件・メモなしでも、写真があれば保存ボタンが押せる）。写真を入れたまま離れようとしたら、残量・メモと同じく確認を出す
- `<label>`で`<input type=file>`を包まず、ボタンから`input.click()`する（[decisions/10](./10-label-wrapping-multiple-buttons-caused-click-forwarding-bug.md)の誤作動を避けるため）

### 送り方

- 写真は**選んだ時点でブラウザ側で縮小**する（長辺1600pxのJPEG・画質0.85。`createImageBitmap`で写真の向きも反映）。スマホの写真はそのままだと5MBを超えやすく、Vercelのリクエストの上限（約4.5MB）にも当たるため。縮小できない形式はそのまま送り、サーバー側の形式チェック（png/jpeg/webp/gif・5MB以下）に任せる
- 「保存する」を押したら、まず写真を`POST /api/stock-checks/images`へ**1枚ずつ並行して**送り、返ってきた公開URLを付けて記録本体（`recordStockCheck`）を保存する（ダッシュボードのイベント画像と同じ流れ）
  - 選んだ時点でアップロードしないのは、写真を外したり保存せずに離れたりしたときに、Driveに不要な公開ファイルが残るため
- アップロードAPIはadminに限らず**ログインしていれば使える**（記録は誰でもできる方針のため）

### 宙に浮いた写真の後片付け

- 一部の写真だけ送れなかった → 保存はせずにエラーを出し、送れた分はDriveから消す（写真が欠けたまま保存しない）
- 写真は送れたが記録の保存に失敗した → 送れた分をDriveから消す
- 消すときは、**このアプリの保存先フォルダの中のファイルかを確かめてから**消す。URLはブラウザから届くうえ、Driveの認可（`drive`スコープ）はドライブ全体に効くため、別のファイルのURLを渡されても消さないようにした
- 記録の保存時にも、URLが`https://lh3.googleusercontent.com/d/{fileId}`の形か・4枚以内かを確かめる（任意のURLを書き込ませない）
- 取り消した記録（decisions/22）の写真はDriveに残す。取り消しは記録を消さず`canceledAt`を付けるだけなので、写真も同じ扱いにした

### Driveの認可（一度きりの手作業）

- ダッシュボードの`/api/drive-auth/start`・`/callback`を移植した。`ENABLE_DRIVE_AUTH_SETUP=true`のときだけ動き、さらに管理者（Usersシートでadmin）でないと使えない（ダッシュボードの`docs/decisions/25`・`26`と同じ二重のガード）
- 認可に使うOAuthクライアントは、**このアプリのログインと同じもの**（`AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET`）。refresh token（`GOOGLE_DRIVE_REFRESH_TOKEN`）と保存先フォルダ（`GOOGLE_DRIVE_FOLDER_ID`）はダッシュボードと別に用意する
  - このOAuthクライアントはダッシュボードと共用で（[decisions/02](./02-two-spreadsheets-one-service-account.md)）、**ダッシュボード側のGoogle Cloudプロジェクト**にある。Drive APIの有効化・OAuth同意画面・リダイレクトURIの設定はそのプロジェクトで行う（在庫アプリのプロジェクトにはサービスアカウントしかない）。decisions/19で「このアプリのプロジェクトでDrive APIを有効化」と書いていたのは誤りだった
  - 認可の入口のURL（`http://localhost:3000/api/drive-auth/callback`）はダッシュボードとまったく同じなので、ダッシュボードのセットアップ時に登録したリダイレクトURIがそのまま使える
  - 注意：OAuthクライアントが共用なので、Googleアカウントの「サードパーティのアクセス」からこのアプリのアクセス権を取り消すと、**同じアカウントで認可したダッシュボードのrefresh tokenも無効になる**。refresh tokenが発行されないときも、取り消しはせず、まず`prompt=consent`で出し直せているかを確認する
- 保存先フォルダを作るGoogleアカウントは、ダッシュボードのサムネイルと同じ**Drive専用アカウント**（普段使いしていないアカウント。ダッシュボードの`docs/setup-and-deploy.md`）をおすすめとした。フォルダはダッシュボードの画像フォルダとは分ける（例：「在庫チェックアプリ_メモ画像」）

## 追加した環境変数

| 変数 | 内容 |
|---|---|
| `GOOGLE_DRIVE_FOLDER_ID` | 写真の保存先フォルダのID |
| `GOOGLE_DRIVE_REFRESH_TOKEN` | `/api/drive-auth/callback`に表示されるrefresh token |
| `ENABLE_DRIVE_AUTH_SETUP` | 認可するときだけ一時的に`true`。終わったら必ず消す |

## 実装したもの

- `lib/data/drive-client.ts`：`uploadMemoImage`・`isMemoImageUrl`・`deleteMemoImages`
- `lib/auth/require-admin.ts`・`lib/auth/require-drive-auth-setup-enabled.ts`
- `src/app/api/drive-auth/start`・`callback`（認可）、`src/app/api/stock-checks/images`（アップロード）
- `lib/domain/memo-images.ts`：上限4枚・縮小の長辺1600px
- `src/app/shops/[shopId]/record/`：`memo-image-upload.ts`（縮小・送信）、`stock-check-form.tsx`（写真の選択・プレビュー・保存時の送信）、`actions.ts`（`imageUrls`の受け取りと確認、`discardMemoImages`）

## 関連

- handmade-dashboard：`docs/decisions/23`（Drive OAuth方式）、`25`・`26`（Driveのセキュリティ対応）、`docs/setup-and-deploy.md`（Drive専用アカウント）
- [decisions/19](./19-stock-check-data-design-provisional.md)
