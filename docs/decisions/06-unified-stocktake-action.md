# 6. 棚卸しアクションの独立化：商品・材料共通の「残りの数を数えた」

## 背景

[decisions/03](./03-initial-stock-seed-log.md)は、導入時点の在庫初期値を「作った」ログ（材料は「買った」ログ）を1回流し込むことで対応する、と決めていた。しかしこの前提を見直す議論になった。

- decisions/03の決定内容は、実は自宅在庫の初期値にしか対応できていなかった。「作った」は自宅在庫にしか効かない（[decisions/04](./04-item-stock-log-schema.md)）ため、導入時点で既に店舗に置かれている在庫（委託在庫）をどう入れるかは、decisions/03の背景で課題として挙げられていたにもかかわらず、決定内容では説明されていなかった
- [decisions/01](./01-inherited-spec-from-dashboard-repo.md)・[04](./04-item-stock-log-schema.md)では「棚卸し（実際に数える）」を独立アクションにせず、「持ち帰る」の任意項目「確認した数」として統合していた。この結果、店舗を訪問して数えるだけで何も持ち帰らない場合を記録する手段がない（記録画面の個数バリデーションが「持ち帰る」でも1以上を要求するため）
- 自宅在庫・材料在庫には、そもそも実測で補正する手段が一切ない（`lib/domain/item-stock.ts`・`lib/domain/material-stock.ts`は単純合算のみ）。作家本人がすべての動きを記録するため理論上ズレないという前提だったが、破損・紛失・数え間違い等で実際にはズレうる

これらを踏まえ、「導入時点の初期登録」を特別な一度きりの問題として扱うのをやめ、「棚卸し（実際に数える行為）の1回目」という捉え方に変える。棚卸しを商品（自宅・店舗ごと）・材料（自宅のみ）に共通する独立アクションとして用意すれば、初期登録・その後の定期的なズレ補正の両方を同じ仕組みで解決できる。

## 決定：対象範囲とスキーマ

- `ItemStockLogs`のactionに`stocktake`を追加する。`shopId`が空文字なら自宅在庫の棚卸し、指定があればその店舗の理論在庫の棚卸しを表す（`made`が`shopId`空文字を自宅の意味で使っている慣習を踏襲する）
- `MaterialStockLogs`のactionにも`stocktake`を追加する（材料は自宅のみが対象のため、shopId相当の列は不要）
- `stocktake`の`quantity`は他アクションと異なり「差分」ではなく「数えた絶対値」を表す。他アクション（made/delivered/broughtBack/bought/returned/discarded/usedInProduction）は今まで通り差分のまま
- 商品側の`confirmedCount`列（「持ち帰る」の任意項目）は、新規ログでは使わない。棚卸しは独立したログ行として記録する。ただし過去に書き込まれた`confirmedCount`付きの`broughtBack`ログは読み取り互換のため列ごと残し、マイグレーションはしない
- 集計ロジック（`lib/domain/item-stock.ts`・`lib/domain/material-stock.ts`）は、自宅在庫・材料在庫についても店舗の理論在庫と同様に「`createdAt`の時系列順に畳み込み、`stocktake`に出会ったらその値をチェックポイントとして採用し、以降はそこからの差分を積み上げる」方式に変更する（現状は自宅・材料は単純合算、店舗のみ畳み込み）
- [decisions/03](./03-initial-stock-seed-log.md)の「初期登録は作った/買ったログを1回」という決定は、本メモにより置き換える。導入時点の在庫は「1回目の棚卸し」として記録する（商品は自宅・店舗ごと、材料は自宅、それぞれ`stocktake`ログを1回ずつ）

## 決定：アクション名・表示文言

- 商品の「持ち帰る」は「回収した」に改称する（`作った`・`納品した`との過去形の表記統一、[decisions/07](./07-location-first-recording-navigation.md)の「委託在庫」という言葉との対応、店舗から商品を回収するという実態に合わせるため）
- 棚卸しのアクション名（ボタン等の表示）は「棚卸し」を使い、実際に数えた値を入力する項目のラベルには「残りの数を数えた」を使う。「確認した数」の文言決定時（[decisions/01](./01-inherited-spec-from-dashboard-repo.md)）と同様、平易さを優先して選んだ暫定案であり、最終的な文言は作家のフィードバックで変わりうる

## 理由

- イベントソーシングの原則（[decisions/01](./01-inherited-spec-from-dashboard-repo.md)）を崩さずに、自宅在庫・材料在庫にも実測補正の手段を持たせられる
- 「持ち帰る」から独立させることで、「訪問して数えるだけで何も持ち帰らない」ケースを表現できる（現状の個数≥1バリデーションの制約を回避できる）
- 店舗の初期在庫も、他の棚卸しと全く同じ仕組み（stocktakeログ1件）で表現できる。decisions/03には無かった「店舗側の初期登録手段」が自然に手に入る
- 導入時のみに使う専用UIではなく、導入時だけでなくその後も繰り返し使う機能として棚卸しを作るため、UI投資のコストに見合う（decisions/03が「一度きりのイベントに専用UIは見合わない」とした前提が変わる）
- 本番用スプレッドシートに`ItemStockLogs`・`MaterialStockLogs`タブすらまだ無く、実運用データが実質ゼロの現時点で変更する方が、後からログ形式を変えるより移行コストが低い

## 未確定・今後決めること

- 「棚卸し」「残りの数を数えた」「回収した」等、具体的な文言は作家に見てもらって変わる可能性がある
- `confirmedCount`列を将来的にどう扱うか（読み取り専用のレガシー列として残し続けるか等）は未定
- 実装はまだ着手していない（2026/08/10時点、当セッションは設計討議のみ）。着手順はまず本メモのスキーマ・集計ロジック変更から始め、画面については[decisions/07](./07-location-first-recording-navigation.md)を参照

## 関連

- [decisions/01](./01-inherited-spec-from-dashboard-repo.md)（棚卸しを独立アクションにしない、という従来方針）
- [decisions/03](./03-initial-stock-seed-log.md)（本メモにより置き換えられる、初期登録の従来方針）
- [decisions/04](./04-item-stock-log-schema.md)（ItemStockLogsのスキーマ・confirmedCountの元の位置づけ）
- [decisions/05](./05-material-consumption-on-production.md)（MaterialStockLogsのスキーマ）
- [decisions/07](./07-location-first-recording-navigation.md)（この棚卸しアクションを組み込む画面階層）
- [glossary.md](../glossary.md)（実装時に「棚卸し」等の定義を更新する必要あり）
- [目次に戻る](../README.md)
