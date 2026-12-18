# このリポジトリについて

> 公開版について：このリポジトリはポートフォリオ用の公開版で、作業日誌（`docs/CONTEXT.md`）は含めていません。以下は開発時に使っていた作業ルールをそのまま載せています。`docs/CONTEXT.md` に触れている箇所は、公開版にはないファイルを指しています。

作業を始める前に、必ず作業日誌 `docs/CONTEXT.md` に目を通してください。現在のフェーズ、直近の決定事項、積み残しの課題がまとまっています。

このリポジトリは、姉妹リポジトリ「handmade-dashboard」（公開版はhandmade-dashboard-showcase。ハンドメイド作家向けの売上ダッシュボード）とは別のアプリ「**在庫チェックアプリ**」です。各店舗に商品がちゃんとあるかを確かめるため、店・アイテム（ジャンル別のタイル）・ざっくりした残量・メモ（画像を添付できる）を記録し、履歴で振り返ります。2026/09/29に仕様を見直し、今の形に作り直しました（経緯は`docs/decisions/17`〜`25`）。商品・店舗・ユーザーのマスタ登録はhandmade-dashboard側の役割で、このリポジトリは読み取り専用で参照します。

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

> 以下の英語の段落は、Next.jsの開発サーバー（`next dev`）が自動で書き足したものです。

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
