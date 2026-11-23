# このリポジトリについて

作業を始める前に、必ず作業日誌 `docs/CONTEXT.md` に目を通してください。現在のフェーズ、直近の決定事項、積み残しの課題がまとまっています。

> 公開版について：このリポジトリはポートフォリオ用の公開版で、作業日誌（`docs/CONTEXT.md`）は含めていません。以下は開発時に使っていた作業ルールをそのまま載せています。

このリポジトリは、姉妹リポジトリ「handmade-dashboard」（ハンドメイド作家向け売上ダッシュボード）とは別アプリの「**在庫チェックアプリ**」です。**2026/09/29の仕様変更**により、各店舗にちゃんと商品があるかを確認するため、店・アイテム（ジャンル別タイル）・ざっくり残量・メモ（画像添付可）を記録し履歴で振り返るだけのアプリに大幅縮小する方針になりました（実装中。データ設計の仮案は`docs/decisions/19`、方針の詳細は`docs/decisions/17`）。商品・店舗・ユーザーのマスタ登録はhandmade-dashboard側の役割で、このリポジトリは読み取り専用で参照します。

**旧仕様（廃止予定）の説明**：商品・材料のマスタ登録はhandmade-dashboard側の役割で、このリポジトリはそのマスタデータを読み取り専用で参照しつつ、在庫の動き（作った/納品した/持ち帰る、材料の増減）を記録する専用アプリです。経緯はhandmade-dashboardリポジトリの`docs/decisions/27`・`28`、および本リポジトリの`docs/decisions/01`参照。

- プロジェクト全体の目次：`docs/README.md`
- データ型定義：実装済みの型は`lib/data/`を正として参照すること
- 設計判断の経緯（なぜこうしたか）：`docs/decisions/`

## ルール

- `docs/`配下のドキュメントと実際のコード（`lib/data/`など）で内容がズレていることに気づいたら、コードを正として`docs/`側を更新すること。
- 新しく大きな設計判断をしたら、`docs/decisions/`に連番でファイルを追記すること（既存のファイルは消さない）。
- 作業が一区切りついたら、`docs/CONTEXT.md`の「今どのフェーズか」「今の悩み・次にやること」を更新すること。
- 商品・店舗・ユーザー（旧仕様では材料・仕入先も）のマスタデータは読み取り専用（`lib/data/dashboard-sheets-client.ts`経由）。このリポジトリから書き込み関数を追加しないこと（handmade-dashboard側の役割との境界を守るため）。

## Git運用

- 実装作業は必ずfeatureブランチを切って行い、`main`に直接コミットしないこと。作業が完了したらpushしてPRを作成するところまでを担当する。
- PRのマージ、およびマージ後のリモート作業ブランチの削除はユーザーが行う。ユーザーから「マージ完了」の報告を受けたら、ローカルの後片付け（`main`を最新化し、不要になったローカルのfeatureブランチを削除するなど）を行うこと。
- セッション内の作業がすべて一段落したら、そのセッションの内容にふさわしいタイトル候補を3つ挙げること。

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
