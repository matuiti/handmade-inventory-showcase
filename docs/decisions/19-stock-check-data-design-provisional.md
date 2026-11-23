# 19. 在庫チェックアプリのデータ設計（未決事項の仮案）

- 日付：2026/09/29
- 状態：**仮決め**。データ層（`lib/`）と見た目の土台（[decisions/18](./18-align-look-and-feel-with-dashboard.md)）まで実装済み。画面は未実装。文言・段階数はクライアント確認後に変わりうる
- 前提：[decisions/17](./17-rescope-to-stock-check-app.md)（在庫チェックアプリへの縮小）

## 背景

decisions/17の作り直しに着手するにあたり、未決事項のうち**データの形を決めないと画面を作れないもの**（ざっくり残量の段階、画像の保存先、記録を保存するシート構成）に仮案を置いた。クライアント確認を待つと着手できないため、「あとから文言や段階を変えても、過去のデータを書き換えずに済む形」を優先して仮決めしている。

シート構成を決めるには「1回の記録で複数アイテムをまとめて記録できるか」（decisions/17の未決事項）も決める必要があったため、あわせて仮決めした。

## 決定（仮）

### 1. ざっくり残量：3段階

| シートに保存する値 | 画面の文言（仮） |
| --- | --- |
| `plenty` | たくさんある → **たっぷり**（2026/09/29確定） |
| `low` | 少ない → **少なめ**（同） |
| `none` | ない → **なし**（同） |

※文言は[decisions/20](./20-shallow-ui-shop-first-home.md)で確定し、`lib/domain/stock-level.ts`を更新済み（保存値は変更なし）

- 3段階にした理由：店頭でさっと選ぶには、迷わない粒度であることが一番大事。4段階以上にすると「普通」と「少ない」の境目で迷いやすい。目的が「ちゃんと商品があるか」の確認なので、「補充が要るか（少ない）」「欠品か（ない）」が区別できれば足りる
- シートには英語のコードを保存し、文言は`lib/domain/stock-level.ts`だけで決める。クライアント確認で文言が変わっても、過去の記録のデータを書き換えずに新しい文言で表示される
- 段階を増やす場合も、既存のコードはそのまま残して新しいコードを足す（例：`plenty`と`low`の間に`some`を足す）

### 2. 1回の記録＝1店舗・複数アイテム

- 「在庫を記録する」の1回の保存は、**1つの店**に対する記録で、**0〜複数のアイテム**それぞれにざっくり残量をつけられる。メモと画像は記録全体に1つ
- 理由：来店時は1つの店で複数のアイテムをまとめて確認するのが普通。1アイテムずつ保存させると同じ店を何度も選び直すことになる（旧仕様でも「納品した／回収した」が1商品ずつしか記録できない点が課題に挙がっていた）
- アイテム0件でも、メモか画像があれば保存できる（例：「店長さんに次回の納品を頼まれた」だけ残す）

### 3. 記録を保存するシート構成：新しい親子2シート

既存の`ItemStockLogs`は流用せず、新しいシートを2つ作る（このアプリ専用スプレッドシート内。初回保存時に自動作成する）。

**`StockChecks`**（1行＝1回の記録）

| 列 | 項目 | 内容 |
| --- | --- | --- |
| A | id | UUID |
| B | shopId | ダッシュボード`Shops`のid |
| C | memo | 自由文 |
| D | imageUrls | 画像の公開URLを改行区切りで並べたもの（未添付は空欄） |
| E | createdAt | 記録日時（ISO 8601、サーバー側で採番） |
| F | createdBy | 記録した人のメールアドレス |
| G | canceledAt | 取り消し日時（未取り消しは空欄） |
| H | canceledBy | 取り消した人のメールアドレス |

**`StockCheckItems`**（1行＝記録の中の1アイテム）

| 列 | 項目 | 内容 |
| --- | --- | --- |
| A | checkId | `StockChecks`のid |
| B | itemId | ダッシュボード`Items`のid |
| C | level | `plenty`／`low`／`none` |
| D | canceledAt | このアイテムの記録だけを取り消した日時（ISO 8601）。未取り消しは空欄（あとから追加、[decisions/26](./26-cancel-single-item-record.md)） |
| E | canceledBy | 取り消した人のメールアドレス（同上） |

- `ItemStockLogs`を流用しない理由：列の意味（`action`・`quantity`・`confirmedCount`）が新仕様と合わず、流用すると旧データと新データが同じシートに混ざって読み分けが必要になる。新しいシートにすれば、旧データは一切触らずに残せる
- 親子に分けた理由：メモ・画像は記録全体に1つ、残量はアイテムごと、という1:多の形をそのまま表せる。handmade-dashboardの`Events`／`EventImages`と同じ構成
- 保存は**子（`StockCheckItems`）→親（`StockChecks`）の順**に書く。親の行があって初めて履歴に出るので、途中で失敗しても「アイテムが欠けた記録」が履歴に出ることはない（残った子の行は読み込み時に無視する）
- 取り消し用の`canceledAt`／`canceledBy`は、旧仕様の取り消し（[decisions/14](./14-cancel-log-and-undo.md)）を新仕様でも使うかは未定だが、列だけ先に用意しておく（あとから列を足すより安全なため）。取り消し関数`cancelStockCheck`も用意済み
- 商品名・店名はシートに書かず、idだけを持つ（表示時にマスタから引く）。マスタから削除された商品・店は、履歴では「（削除された商品）」のように表示する想定
- 画像のURLを別シートに分けず改行区切りにした理由：画像ごとのメモは持たない（メモは記録全体に1つ）ので、別シートにするほどの構造がない。スプレッドシートを直接開いたときにも読みやすい

### 4. 画像の保存先：Google Drive（ダッシュボードと同じ方式）

- ダッシュボードの商品サムネイル・イベント画像と同じく、**Google DriveにOAuth（refresh token）でアップロードし、「リンクを知っている全員が閲覧可」にした公開URL**（`https://lh3.googleusercontent.com/d/{fileId}`）を`imageUrls`に保存する
  - サービスアカウントでは個人の無料Googleアカウントのドライブに書き込めない（handmade-dashboardの`docs/decisions/23`）ので、OAuth方式にする
- OAuthクライアント・refresh token・保存先フォルダは、**このアプリ用に別途用意する**（ログインと同じOAuthクライアントで一度だけ認可する。※2026/09/29訂正：当初「このアプリのGoogle CloudプロジェクトでDrive APIを有効化」と書いていたが、ログイン用のOAuthクライアントはダッシュボードと共用で〔[decisions/02](./02-two-spreadsheets-one-service-account.md)〕ダッシュボード側のプロジェクトにあり、Drive APIもそちらで有効化済みだった。[decisions/23](./23-memo-image-upload.md)参照）。ダッシュボードの認可情報を使い回さないのは、片方のアプリの設定変更がもう片方に波及しないようにするため
- 保存先フォルダはダッシュボードの画像フォルダとは分ける（例：「在庫チェックアプリ_メモ画像」）
- 1回の記録に添付できる画像は**最大4枚**（仮）。スマホで撮った写真は5MBを超えやすいので、アップロード前にブラウザ側で縮小する（長辺1600px程度のJPEGにする想定）
- 公開URLになる点について：店頭の棚の写真という性質上、公開URLでも問題ない前提（ダッシュボードの商品写真と同じ考え方）。個人が写り込んだ写真などは載せない運用とする
- 実装（Driveクライアント・認可フロー・アップロードAPI）は[decisions/23](./23-memo-image-upload.md)で行った

### 5. 既存の`ItemStockLogs`・`MaterialStockLogs`のデータ

（2026/09/29追記：旧仕様のコードは[decisions/20](./20-shallow-ui-shop-first-home.md)のPRで削除済み。シートは残している）

- シートもデータも**消さずにそのまま残す**。新しいコードからは読み書きしない（中身はテスト・お試しの記録。[decisions/15](./15-test-data-cleanup-before-first-real-use.md)参照）
- 旧仕様のコード（記録画面・在庫一覧・旧履歴と、それが使うリポジトリ）は、新しい画面に置き換えるセッションで削除する

## 実装したもの（このdecisionと同じPR）

- `lib/domain/stock-level.ts`：残量の段階・文言
- `lib/data/stock-checks-repository.ts`：`StockChecks`／`StockCheckItems`の読み書き（一覧・保存・取り消し）
- `lib/data/genres-repository.ts`：ダッシュボード`Genres!A2:C`の読み取り専用リポジトリ（行順＝並び順）
- `lib/data/items-repository.ts`：`Items!A2:F`まで読むように変更し、`genreId`を追加
- `lib/data/inventory-sheets-client.ts`：シートが無ければ作る`ensureSheet`を追加（ダッシュボードと同じ）
- 見た目の土台（[decisions/18](./18-align-look-and-feel-with-dashboard.md)）：`globals.css`のテーマ・`layout.tsx`の見出しフォント

## まだ決めていないこと（クライアントまたは実装時に確認）

- ~~残量の段階数・文言の最終版~~ → 3段階・たっぷり／少なめ／なしで確定（[decisions/20](./20-shallow-ui-shop-first-home.md)）
- 画像の枚数上限（仮に4枚）
- 取り消し・直後Undoを新仕様でも残すか（列と関数は用意済み。画面に出すかは履歴画面のセッションで決める）
- ~~履歴で残量をどんな色・形で見せるか~~ → 緑／黄／中が空いたグレーの丸で確定（[decisions/20](./20-shallow-ui-shop-first-home.md)。在庫切れは2026/10/01に赤の塗りつぶしへ変更、[decisions/28](./28-stock-out-red-expandable-memo-bordered-actions.md)）

## 関連

- [decisions/17](./17-rescope-to-stock-check-app.md)（在庫チェックアプリへの縮小）
- [decisions/18](./18-align-look-and-feel-with-dashboard.md)（見た目をダッシュボードに揃える）
- handmade-dashboard：`docs/decisions/23`（Drive OAuth方式）、`25`・`26`（Driveのセキュリティ対応）、`43`（ジャンル）
