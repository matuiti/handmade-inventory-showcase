# 15. 本番移行を待たず、テスト用データをクリーンアップして作家に使い始めてもらう

## 背景

機能面はフェーズ1〜19、アクションログ機能ロードマップ（[decisions/13](./13-activity-log-features-roadmap.md)）①〜⑤まで一通り完了し、次の候補として「作家本人アカウントへの本番移行」（データの持ち主を開発用サービスアカウント・テスト用スプレッドシートから作家本人のGoogleアカウント・専用スプレッドシートに移す作業。handmade-dashboardの`decisions/24`相当）が挙がっていた。

これについて相談した結果、以下の判断になった。

- 本番移行をいきなり行うのではなく、今のデプロイ（Googleアカウントでログインできる状態）をしばらく作家に使ってもらい、フィードバックがあらかた出てから本番移行する方針にした
- 本番移行自体は`ItemStockLogs`/`MaterialStockLogs`のログをコピーするだけの軽い作業（イベントソーシング設計・[decisions/04](./04-item-stock-log-schema.md)のため）なので、先に使ってもらってフィードバックを反映してから移行しても手戻りは小さいと判断
- ただし、開発中に溜まったPlaywrightの動作確認用データ（取り消し済みの実データ含む）が混在したまま案内すると、作家が混乱する・自分の記録と区別できなくなる懸念があったため、案内前に`ItemStockLogs`・`MaterialStockLogs`のテストデータを全件削除することにした

## 実施内容

- 削除対象はINVENTORYスプレッドシート（`INVENTORY_SPREADSHEET_ID`、このアプリ専用）の`ItemStockLogs!A2:K`・`MaterialStockLogs!A2:I`（ヘッダー行は残す）。削除前に件数を確認：ItemStockLogs 17件、MaterialStockLogs 22件
- ダッシュボード側のスプレッドシート（`DASHBOARD_SPREADSHEET_ID`、商品・材料・仕入先・ユーザーのマスタ）とは別ファイルであり、このアプリからは読み取り専用でしか触っていない（[decisions/02](./02-two-spreadsheets-one-service-account.md)）ため、削除しても影響がないことを確認した上で実施
- コード変更は無し。`googleapis`の`spreadsheets.values.clear`を使った一時スクリプトをリポジトリ外（作業ディレクトリ直下に一時作成→実行後すぐ削除）で実行し、実行後に両シートとも0件になったことを確認した
- 作家への案内文（公開URL・使い方の簡単な説明）を作成して送付した（このドキュメントには含めない。カジュアルなトーンで、記録画面3種・取り消し機能・棚卸し機能を紹介する内容）

## スコープ外・今後

- 「本番移行」（作家本人のGoogleアカウントへのデータ移管）自体はまだ未着手のまま。作家が使い始めてフィードバックが出揃ってから着手する
- 作家のログイン権限は、ダッシュボード側のUsersマスタに既に登録済みのため今回の対応は不要だった

## 関連

- [decisions/13](./13-activity-log-features-roadmap.md)（アクションログ機能ロードマップ、完了）
- [decisions/04](./04-item-stock-log-schema.md)（イベントソーシング設計。移行がログコピーで済む前提）
- [decisions/02](./02-two-spreadsheets-one-service-account.md)（スプレッドシートが2枚に分かれている構成）
- [目次に戻る](../README.md)
