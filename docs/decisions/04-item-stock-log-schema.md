# 4. 商品在庫記録画面：ItemStockLogsのスキーマと在庫計算方針

## 背景

[decisions/01](./01-inherited-spec-from-dashboard-repo.md)で引き継いだ仕様（作った／納品した／持ち帰るの3アクション、イベントソーシング方式）を、実際に実装するためのスキーマと計算ロジックを確定する。

## 決定：ItemStockLogsシートの列構成

このアプリ専用スプレッドシート（`INVENTORY_SPREADSHEET_ID`）に新しいタブ`ItemStockLogs`を作る。列構成（1行目はヘッダー行）：

```
A:id  B:itemId  C:action  D:shopId  E:quantity  F:confirmedCount  G:memo  H:createdAt  I:createdBy
```

- `id`：`crypto.randomUUID()`で採番
- `action`：`'made' | 'delivered' | 'broughtBack'`（作った／納品した／持ち帰る）
- `shopId`：`made`では空文字（自宅在庫のみが動くため店舗と無関係）。`delivered`・`broughtBack`では必須（handmade-dashboard側`Shops`シートの`id`を参照）
- `quantity`：常に正の整数（そのアクションで動いた個数）
- `confirmedCount`：`broughtBack`の任意項目（「確認した数」）。未入力は空文字→読み込み時`null`
- `createdAt`：サーバー側で`new Date().toISOString()`を採番（クライアントの時計に依存しない）
- `createdBy`：記録したユーザーのメールアドレス（`auth()`のセッションから取得）

**管理者限定ガードは設けない**。ログインしているメンバーなら誰でも記録できる（`docs/decisions/01`に管理者/メンバーの区別自体はあるが、記録行為そのものを制限する要求はこれまでの討議に出ていないため）。

## 決定：在庫計算ロジック（`lib/domain/item-stock.ts`）

現在の在庫数は保存せず、`ItemStockLogs`を都度集計する（[decisions/01](./01-inherited-spec-from-dashboard-repo.md)のイベントソーシング方針通り）。

- **自宅在庫**：`made`の合計 − `delivered`の合計 + `broughtBack`の合計。作家本人がすべての動きを記録するため単純合算でよく、補正の概念はない（[glossary.md](../glossary.md)「自宅在庫／店舗の理論在庫」参照）
- **店舗の理論在庫**（店舗ごと）：`createdAt`の時系列順に`delivered`・`broughtBack`のログを畳み込む
  - `delivered`：理論在庫 += quantity
  - `broughtBack`：`confirmedCount`が入力されていれば「理論在庫 = confirmedCount − quantity」（先に実測値へ補正してから引く）。空欄なら「理論在庫 -= quantity」（補正なし）

この畳み込みは`createdAt`の昇順で行う必要がある（補正は「その時点までの理論値」を上書きする操作のため、順序を無視すると結果が変わる）。ISO 8601文字列は文字列比較でも時系列順になるため、`localeCompare`でソートすればよい。

## なぜ現在庫を別シート・別列に保存しないのか

イベントソーシング方式（[decisions/01](./01-inherited-spec-from-dashboard-repo.md)）を貫くため。現在庫を別途保持すると、ログとの二重管理になり、書き込み漏れ・計算ミスがあった時にズレの原因を追えなくなる。ログだけを正とし、表示のたびに計算する。

## 関連

- [decisions/01](./01-inherited-spec-from-dashboard-repo.md)（商品記録の仕様・棚卸し統合方針）
- [decisions/05](./05-material-consumption-on-production.md)（「作った」時の材料消費）
- [glossary.md](../glossary.md)
- [目次に戻る](../README.md)
