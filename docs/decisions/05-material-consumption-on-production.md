# 5. 「作った」時の材料消費：MaterialStockLogsのスキーマとItemRecipes連携

## 背景

「作った」記録画面の実装検討中、材料在庫が「買った（＋）／返す（－）／捨てる（－）」の3アクション（[decisions/01](./01-inherited-spec-from-dashboard-repo.md)）だけでは、「商品を作る時に材料を消費する」操作を表現できないことに気づいた。これを解決するレシピ（BOM）データについてhandmade-dashboard側に問い合わせたところ、既存の`ItemRecipe`（`itemId/materialId/requiredQuantity`）がそのまま使えると判明した（handmade-dashboardリポジトリ[decisions/29](https://github.com/matuiti/handmade-dashboard-showcase/blob/main/docs/decisions/29-item-recipe-already-satisfies-inventory-consumption-request.md)）。本メモはその連携の実装方針を確定する。

## 決定：MaterialStockLogsシートの列構成

`ItemStockLogs`と同じ`INVENTORY_SPREADSHEET_ID`に新しいタブ`MaterialStockLogs`を作る。列構成（1行目はヘッダー行）：

```
A:id  B:materialId  C:action  D:quantity  E:memo  F:createdAt  G:createdBy
```

- `action`：`'bought' | 'returned' | 'discarded' | 'usedInProduction'`
  - `bought`（買った）＋、`returned`（返す）／`discarded`（捨てる）／`usedInProduction`（商品制作による消費）－
  - `bought`・`returned`・`discarded`を記録する画面はまだ実装しない（材料記録画面は次フェーズ、[decisions/01](./01-inherited-spec-from-dashboard-repo.md)参照）。今回実装するのは`usedInProduction`の自動記録のみ
- 商品側（`ItemStockLogs`）のような`shopId`・`confirmedCount`は持たない。材料は自宅在庫のみが対象で棚卸しの概念がないため（[decisions/01](./01-inherited-spec-from-dashboard-repo.md)）
- `quantity`はNumber型で整数制約なし（小数許容）。`ItemRecipe.requiredQuantity`が小数を許容するため、消費量も小数になりうる（例：紐0.5m）

在庫数の計算（`lib/domain/material-stock.ts`）は単純合算：`bought`の合計 − (`returned` + `discarded` + `usedInProduction`の合計)。商品と違って店舗の概念がないため、[decisions/04](./04-item-stock-log-schema.md)の店舗在庫のような時系列の畳み込み・補正は不要。

## 決定：「作った」記録との連携方式

「作った」フォームで商品と個数を選ぶと、`ItemRecipes`から`itemId`に紐づく行を引き、`requiredQuantity × 個数`で消費材料欄を自動生成する。この欄は手直し・行の追加削除が自由にできる（レシピはあくまで初期値の提案であり、実際の消費量は都度変わりうるため）。

送信時の処理順序：
1. `ItemStockLogs`に`made`のログを1件書き込む（商品を作った事実。最優先で確定させたい情報）
2. 消費材料欄の内容（フォームで編集済みの最終値）を`MaterialStockLogs`に`usedInProduction`として書き込む（`appendRows`で複数行を1回のAPI呼び出しにまとめる。詳細は`lib/data/inventory-sheets-client.ts`）

## 既知の制限：完全なトランザクションではない

上記1と2は別シート（別タブ）への書き込みのため、Google Sheets APIレベルで1つのトランザクションにはできない。1が成功し2が失敗した場合、「商品は作った記録が残るが、材料消費だけ記録されない」というズレが起きうる。

この制限は許容する。理由：
- 個人利用規模のアプリであり、失敗時は打ち手（スプレッドシートを直接見て手で追記する）が現実的にとれる
- 1（作った事実）と2（材料消費）のどちらかしか記録できないなら、1を優先して確定させる方が実害が小さい（材料消費は後から手で直しやすいが、「作った」記録の欠落は生産数の把握そのものに関わる）
- 2が失敗した場合はフォーム側にエラーメッセージ（警告）を表示し、手動で確認・追記できるようにする

## 関連

- [decisions/01](./01-inherited-spec-from-dashboard-repo.md)（材料記録の方針、画面仕様は未確定）
- [decisions/04](./04-item-stock-log-schema.md)（ItemStockLogsのスキーマ・在庫計算方針）
- handmade-dashboardリポジトリ[decisions/29](https://github.com/matuiti/handmade-dashboard-showcase/blob/main/docs/decisions/29-item-recipe-already-satisfies-inventory-consumption-request.md)（ItemRecipe連携の経緯）
- [目次に戻る](../README.md)
