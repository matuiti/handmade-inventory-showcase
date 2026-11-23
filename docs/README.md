# 在庫チェックアプリ（旧：在庫管理アプリ）

> **2026/09/29 仕様変更（ドキュメント反映済み・実装未着手）**
> クライアント打ち合わせを受け、アプリ名を「在庫チェックアプリ」に変更し、「各店舗にちゃんと商品があるか」を確認するためだけのアプリに大幅縮小する方針に決定した。ホーム画面は「在庫を記録する」「履歴」「ダッシュボードアプリへのリンク」のみ、記録は1画面（店・ジャンル別タイルからのアイテム選択・ざっくり残量・画像付きメモ）、履歴は月別／すべてのセレクト方式。詳細は[decisions/17](./decisions/17-rescope-to-stock-check-app.md)。

**旧仕様（廃止予定）の説明**：ハンドメイド作家向けの在庫管理アプリ。姉妹リポジトリ「handmade-dashboard」（売上ダッシュボード）とは別アプリとして開発する。商品・材料のマスタ登録はhandmade-dashboard側の役割で、このリポジトリは在庫の動き（作った/納品した/持ち帰る、材料の増減）の記録に専念する。

> **別のAI・メンバーに現状を引き継ぐとき**
> 開発時は、作業日誌（`CONTEXT.md`）で現状のフェーズ・直近の決定・今の悩みを引き継いでいました（公開版には含めていません）。

## 📌 基本情報
- [用語集](./glossary.md)

## 🤔 なぜこうしたか（決定メモ）
- [handmade-dashboardリポジトリから引き継いだ機能仕様](./decisions/01-inherited-spec-from-dashboard-repo.md)
- [データ連携アーキテクチャ：スプレッドシート2枚・サービスアカウント1つ](./decisions/02-two-spreadsheets-one-service-account.md)
- [導入時点の在庫初期値：専用画面は作らず「作った」ログ1回で対応](./decisions/03-initial-stock-seed-log.md)
- [商品在庫記録画面：ItemStockLogsのスキーマと在庫計算方針](./decisions/04-item-stock-log-schema.md)
- [「作った」時の材料消費：MaterialStockLogsのスキーマとItemRecipes連携](./decisions/05-material-consumption-on-production.md)
- [棚卸しアクションの独立化：商品・材料共通の「残りの数を数えた」](./decisions/06-unified-stocktake-action.md)
- [記録画面の入口を「手持ち在庫／委託在庫」の場所ファースト階層に再設計](./decisions/07-location-first-recording-navigation.md)
- [devサーバークラッシュの真因はバンドラー選択ではなく異常終了の運用（handmade-dashboardから引き継ぎ）](./decisions/08-dev-server-crash-root-cause-is-abnormal-termination-not-bundler.md)
- [記録画面のルーティング構成と、棚卸しの位置づけの実装確定](./decisions/09-record-route-structure.md)
- [Fieldコンポーネントは`<label>`ではなく`<div>`にする（複数labelable要素のクリック転送バグ）](./decisions/10-label-wrapping-multiple-buttons-caused-click-forwarding-bug.md)
- [ページラッパーのdivには明示的に`w-full`が必要（入れ子flex-columnでの幅ゆらぎ）](./decisions/11-page-wrapper-needs-explicit-w-full-in-nested-flex-column.md)
- [マスタデータの短時間キャッシュ導入（画面遷移の速度改善）](./decisions/12-master-data-caching-for-navigation-speed.md)
- [アクションログ機能まわりの実装ロードマップ（4フェーズ分割）](./decisions/13-activity-log-features-roadmap.md)
- [ログの取り消し（訂正の土台）＋ 直後Undoの実装](./decisions/14-cancel-log-and-undo.md)
- [本番移行を待たず、テスト用データをクリーンアップして作家に使い始めてもらう](./decisions/15-test-data-cleanup-before-first-real-use.md)
- [作家FB（2026/08/12）：姉妹アプリ間ナビゲーション・名前順ソート・未登録時の登録誘導リンク](./decisions/16-artist-feedback-2026-08-12-sister-app-nav-name-sort-register-hint.md)
- [「在庫チェックアプリ」への改称と大幅縮小（2026/09/29）](./decisions/17-rescope-to-stock-check-app.md)
- [見た目（色合い・トーン）をhandmade-dashboardに揃える（2026/09/29）](./decisions/18-align-look-and-feel-with-dashboard.md)
- [在庫チェックアプリのデータ設計（未決事項の仮案）（2026/09/29）](./decisions/19-stock-check-data-design-provisional.md)
- [画面は浅く・文字は少なく：ホーム＝お店の一覧＋今の状態（2026/09/29）](./decisions/20-shallow-ui-shop-first-home.md)
- [記録画面：ジャンルのタイル→アイテムのタイル＋すぐ下に出る色ボタン（2026/09/29）](./decisions/21-record-screen-tiles-and-level-picker.md)
- [お店ページ：「今の在庫」は残量ごとに畳んだ帯、履歴はメモだけを月ごとに、残量の文言は「多い／少ない／在庫切れ」（2026/09/29）](./decisions/22-shop-page-status-history-cancel.md)
- [記録のメモに写真を添付する（Drive OAuthをこのアプリ用にセットアップ）（2026/09/29）](./decisions/23-memo-image-upload.md)
- [メモ履歴のメモを編集・削除できるようにする（残量の記録は残す）（2026/09/29）](./decisions/24-edit-delete-memo.md)
- [「ダッシュボードへ」をお店ページの下にも置く（記録画面には置かない）（2026/09/29）](./decisions/25-dashboard-link-on-shop-page.md)
- [「今の在庫」のタイルから、1アイテムの記録だけを取り消せるようにする（2026/09/29）](./decisions/26-cancel-single-item-record.md)
- [スマホのホーム画面に追加できるアイコン（仮デザイン）（2026/09/29）](./decisions/27-home-screen-shortcut-icon.md)
- [在庫切れを赤に・長いメモは省略して開閉・編集／削除は枠付きボタンに（2026/10/01）](./decisions/28-stock-out-red-expandable-memo-bordered-actions.md)

---

### このディレクトリの使い方
- 新しく決めごとが出てきたら、`decisions/` に連番をつけて追記していく（古いメモは消さない）。
- CLAUDE.md（リポジトリルート）から、このディレクトリの作業日誌（`CONTEXT.md`。公開版には含めていない）を読むように案内しておくこと。
