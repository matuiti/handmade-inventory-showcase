# 16. 作家FB（2026/08/12）：姉妹アプリ間ナビゲーション・商品/材料一覧の名前順ソート・未登録時の登録誘導リンク

## 背景

2026/08/12、作家からhandmade-dashboard側に共有されたFB3件（詳細・検討経緯はhandmade-dashboard側
[docs/decisions/33](https://github.com/matuiti/handmade-dashboard-showcase/blob/main/docs/decisions/33-artist-feedback-2026-08-12-sister-app-nav-and-name-sort.md)参照）のうち、本リポジトリ側の対応をまとめる。

1. 姉妹アプリ共通：互いのアプリを行き来できるナビゲーションが欲しい（在庫管理アプリはHOMEに追加）
2. 姉妹アプリ共通：一覧系の名前順ソート（対象は商品・材料のみ。ユーザー判断で本アプリの記録画面にも同様に適用することにした）
3. 在庫管理アプリ固有：在庫管理しようとした時に未登録に気づき、登録作業をどうしたらいいのか分からなかった → 登録先（handmade-dashboard）へのリンクを近くに置く

## 決定・実装事項

### ①HOME画面からダッシュボードへのリンク

- `src/app/page.tsx`の既存3リンクカード（在庫を記録する／在庫を見る／履歴を見る）に続けて、「ダッシュボードを開く」カードを追加。
- 環境変数`NEXT_PUBLIC_DASHBOARD_APP_URL`が設定されている場合のみ表示。同タブ遷移（ユーザー判断。理由はhandmade-dashboard側decisions/33参照）。
- ローカル開発では、両アプリともデフォルトポートが3000で被り同時起動しづらいため、`.env.local`のデフォルト値はVercelのURL（`https://<本番ドメイン>`）にしている。

### ②商品/材料の名前順ソート

- `lib/data/items-repository.ts`の`listItems()`・`lib/data/materials-repository.ts`の`listMaterials()`（どちらも読み取り専用、`unstable_cache`でラップ済み）に`.sort((a, b) => a.name.localeCompare(b.name, 'ja'))`を追加。
- この2関数はアプリ内のすべての商品/材料一覧・選択UI（`ItemPicker`、材料の`<select>`、棚卸し一覧など）が最終的に必ず経由するため、これ1箇所の変更で全体に反映される。

### ③未登録時の登録誘導リンク

- `src/app/record/_components/shared.tsx`に共通コンポーネント`RegisterMasterHint({ kind: 'item' | 'material' })`を新規実装。`NEXT_PUBLIC_DASHBOARD_APP_URL`が設定されている場合のみ、「商品/材料が見つからない場合はダッシュボードで登録する ↗」リンクを表示する。マスタ登録はhandmade-dashboard側の役割（本リポジトリは読み取り専用）のため、リンク先は`{DASHBOARD_URL}/items`または`/materials`。
- **別タブで開く**（handmade-dashboard側[decisions/31](https://github.com/matuiti/handmade-dashboard-showcase/blob/main/docs/decisions/31-artist-feedback-2026-08-11-number-input-ab-shop-invoice-material-clarity.md)と同じ考え方。記録フォーム入力中に離脱してもフォーム内容を失わないようにするため。①のアプリ間ナビゲーション本体が同タブなのとは意図的に使い分けている）。
- 配置箇所：
  - `ItemPicker`（`shared.tsx`）：商品マスタが0件のときの空状態メッセージの下
  - `single-item-form.tsx`：「商品」フィールド（作った／納品した／回収した共通フォーム）
  - `single-material-form.tsx`：「材料」フィールド（買った／返す／捨てる共通フォーム）
  - `MaterialUsageTable`（`shared.tsx`）：「＋材料を追加」ボタンの隣（「作った」記録時の材料使用テーブル）
  - `stocktake-form.tsx`・`material-stocktake-form.tsx`：棚卸し一覧フォームの説明文の下

## 動作確認

- `tsc --noEmit`・`eslint`とも通過。
- [decisions/08](./08-dev-server-crash-root-cause-is-abnormal-termination-not-bundler.md)の方針通り、devサーバーはユーザーが起動（AI側では起動・停止していない）。その状態に対しPlaywright（`npm install --no-save --no-package-lock playwright`の一時installパターン→確認後`npm install`で復元）で実機確認済み（2026/08/12）：
  - HOME画面の「ダッシュボードを開く」リンクが表示され、`target`属性なし（同タブ遷移）で`NEXT_PUBLIC_DASHBOARD_APP_URL`の値を指していることを確認
  - `/record/home/items/made`の`ItemPicker`の選択肢が名前順で表示されることを確認
  - `/record/home/materials/bought`の材料`<select>`の選択肢が名前順で表示されることを確認
  - 上記両画面で「商品/材料が見つからない場合はダッシュボードで登録する ↗」リンクが表示され、`target="_blank"`（別タブ）で正しいURL（`{DASHBOARD_URL}/items`・`/materials`）を指していることを確認

## Vercel環境変数

- `NEXT_PUBLIC_DASHBOARD_APP_URL`（値：`https://<本番ドメイン>`）はユーザーが追加登録済み（2026/08/12）。
