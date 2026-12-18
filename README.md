# 在庫チェックアプリ

個人事業主のハンドメイド作家さん向けに、提案から設計・実装・運用までを一人で担当した業務支援システムのうちの1つです。委託先の店舗を訪れたときに「商品がちゃんと置いてあるか」をスマホでさっと記録し、お店ごとの状態をひと目で確認できます。

店舗・商品のデータは、姉妹アプリのダッシュボードと共通です（読み取り専用で参照）：[handmade-dashboard-showcase](https://github.com/matuiti/handmade-dashboard-showcase)

> このリポジトリは、実際に運用中のアプリのコードを、ポートフォリオ用に匿名化して公開したものです。開発時のコミット履歴（マージ済みのPR 48件、2026年11月末時点）は非公開のリポジトリにあり、ここには1つのコミットにまとめて載せています。公開しているのは2026年10月初めの時点のコードで、その後の変更（本番への切り替えなど）は含まれていません。

## デモ

デモ版：https://handmade-inventory-showcase.vercel.app/

スマホでの表示を想定しています。ログイン画面の「作家（管理者）として見る」「サポートメンバーとして見る」から、Googleアカウントなしで触れます。表示されるデータはすべて架空で、店舗・商品はダッシュボードのデモと同じものです。閲覧専用で、記録の画面は操作できますが、保存しようとすると「保存されません」と表示されます。

デモ版は環境変数 `DEMO_MODE=true` で切り替えています。スプレッドシートへのアクセスを `lib/data/dashboard-sheets-client.ts`・`lib/data/inventory-sheets-client.ts` に集めてあるので、デモではこの2つのファイルの中だけで、読み込み先をメモリ上の架空データ（[lib/data/demo/](lib/data/demo/)）に差し替えています。閲覧専用にした理由はダッシュボード側のREADMEに書いています。

## 主な機能

- **ホーム**：お店の一覧と、それぞれのお店の今の状態を色で表示
- **記録**：お店を選び、ジャンル別のタイルから商品を選んで、残量を「多い／少ない／在庫切れ」の段階で記録。写真付きのメモも残せる
- **お店ごとの履歴**：記録の取り消し・メモの編集と削除
- スマホのホーム画面に追加できるアイコン

## 作り直しの経緯

最初は、在庫の増減を正確に追う「在庫管理アプリ」として作り始めました。実際に使ってもらったあとの打ち合わせで、必要なのは「各お店に商品がちゃんとあるか」を確かめることだと分かったため、正確な在庫数の計算と材料の管理はやめ、数タップで記録できるアプリに作り直しています。

- [decisions/17](docs/decisions/17-rescope-to-stock-check-app.md)：在庫チェックアプリへの改称と大幅な縮小
- [decisions/20](docs/decisions/20-shallow-ui-shop-first-home.md)：階層を浅くし、ホームを「お店の一覧＋今の状態」にした

作り直す前の版の設計判断（decisions/01〜16）も、経緯として残しています。

## 構成

- ダッシュボードのスプレッドシート（店舗・商品・ジャンル）を読み取り専用で参照し、記録は在庫チェック用の別のスプレッドシートに書き込む。1つのサービスアカウントで2つのファイルを扱う（[decisions/02](docs/decisions/02-two-spreadsheets-one-service-account.md)）
- ログイン（Googleアカウント）と利用者の管理はダッシュボード側と共通
- メモの画像はGoogleドライブに保存（[decisions/23](docs/decisions/23-memo-image-upload.md)）

全体の構成図はダッシュボード側のREADMEにあります。

## 技術スタック

Next.js（App Router） / TypeScript / Tailwind CSS v4 / shadcn/ui / Auth.js v5（Google Provider） / Google Sheets API / Google Drive API / Vercel（本番は2026年11月にNetlifyへ移行）

## ドキュメント

| 場所 | 中身 |
|---|---|
| [docs/README.md](docs/README.md) | ドキュメント全体の目次 |
| [docs/decisions/](docs/decisions/) | 設計判断の記録（ADR、28件） |
| [CLAUDE.md](CLAUDE.md) | AIコーディングエージェント（Claude Code）向けの作業ルール |

## ローカルで動かす

```bash
npm install
cp .env.local.example .env.local   # 値を埋める
npm run dev
```

Google Cloud側の準備は、ダッシュボード側の `docs/setup-and-deploy.md` と、このリポジトリの [decisions/02](docs/decisions/02-two-spreadsheets-one-service-account.md)・[decisions/23](docs/decisions/23-memo-image-upload.md) を参照してください。

Googleの準備なしで動かすだけなら、デモ版として起動できます（`.env.local` に設定するのは次の2つだけ）。

```bash
DEMO_MODE=true
AUTH_SECRET=（npx auth secret などで生成したランダムな文字列）
```
