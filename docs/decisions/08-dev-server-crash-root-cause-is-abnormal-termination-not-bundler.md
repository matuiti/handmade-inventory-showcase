---
status: 決定（handmade-dashboard側から引き継ぎ）
---

# devサーバークラッシュの真因はバンドラー選択ではなく異常終了の運用（handmade-dashboardから引き継ぎ）

## 背景

このリポジトリは立ち上げ当初から、姉妹リポジトリ「handmade-dashboard」の`docs/decisions/15-switch-dev-server-from-turbopack-to-webpack.md`相当の教訓（Turbopackのキャッシュ破損バグ）を踏まえ、`package.json`の`dev`スクリプトを最初から`next dev --webpack`にしていた（[decisions/01](./01-inherited-spec-from-dashboard-repo.md)参照）。

しかし、handmade-dashboard側では2026/08/07に**Webpackへ切り替えた後も同じ症状（`.next`肥大化、Jest workerエラー、APIがJSONの代わりにHTMLエラーを返す）が再発**しており、根本原因はバンドラーの種類ではなく「devサーバーの異常終了（重複起動・強制kill・ポート競合など）」そのものだと判明していた（handmade-dashboard `docs/decisions/18`）。この結論は、このリポジトリの立ち上げ時（2026/08/09）には引き継がれておらず、「Webpackにしてあるから大丈夫」という前提のまま止まっていた。本ファイルはその結論をこのリポジトリにも明記するために追記する。

## 決定

- このリポジトリでも、`next dev --webpack`はあくまで緩和策であり、根本対策ではないと理解する。バンドラーを変更しても油断しない。
- 動作確認・スモークテストのために新規に`npm run dev`を起動する前に、既存のdevサーバーが動いていないか必ず確認する（`tasklist`でnode.exeを確認する、対象ポートへの疎通を確認する等）。
- 動作確認後はプロセスを正常終了させ、放置・重複起動しない。
- 症状（Jest workerエラー、APIがJSONの代わりにHTMLエラーを返す、OOMクラッシュ等）が出た場合は、まず`.next`のサイズを確認し（`du -sh .next`）、明らかに肥大化していれば「プロセスkill→`.next`削除→再起動」で切り分ける。コード側のロジックバグを疑う前にこれを試す価値がある。

## 影響・トレードオフ

- メリット：handmade-dashboard側で実際に発生した実害（OOMクラッシュ、権限バグに見えるキャッシュ破損）をこのリポジトリで再発させずに済む。
- デメリット：運用（AIエージェント含む）側の注意に依存するため、確認を怠れば再発しうる。完全な自動防止策ではない。

## 関連
- handmade-dashboardリポジトリ `docs/decisions/15-switch-dev-server-from-turbopack-to-webpack.md`
- handmade-dashboardリポジトリ `docs/decisions/18-dev-server-crash-root-cause-is-abnormal-termination-not-bundler.md`
- [decisions/01](./01-inherited-spec-from-dashboard-repo.md)
- [目次に戻る](../README.md)
