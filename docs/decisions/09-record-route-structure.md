# 9. 記録画面のルーティング構成と、棚卸しの位置づけの実装確定

## 背景

[decisions/07](./07-location-first-recording-navigation.md)は「手持ち在庫／委託在庫」の場所ファースト階層を決めたが、実際のルーティング構成と、階層図中の棚卸しの扱い（「商品を選択 → [作った／棚卸し]」という図の表記と、「棚卸しは一覧一括入力」という本文の説明が字面上ズレて見える点）は実装時に決めるとしていた。実装にあたり、この2点を確定する。

## 決定：ルーティング構成

```
/record                              手持ち在庫／委託在庫の選択
/record/home                         商品／材料の選択（材料は未実装）
/record/home/items                   アクション選択（作った／棚卸し）
/record/home/items/made              作った（1商品選択→数量→材料消費）
/record/home/items/stocktake         棚卸し（一覧一括入力）

/record/shop                         店舗を選択
/record/shop/[shopId]/items          アクション選択（納品した／回収した／棚卸し）
/record/shop/[shopId]/items/deliver  納品した（1商品選択→数量）
/record/shop/[shopId]/items/collect  回収した（1商品選択→数量）
/record/shop/[shopId]/items/stocktake 棚卸し（一覧一括入力）
```

旧`/items/record`（アクションファーストの1画面完結UI）は削除し、この階層に置き換えた。

## 決定：棚卸しは「アクション選択画面の1つの選択肢」として置き、選んだ先だけ一覧一括入力にする

[decisions/07](./07-location-first-recording-navigation.md)の階層図「商品を選択 → [作った／棚卸し]」という表記と、本文の「棚卸しは一覧表示してまとめて入力する」という説明を、以下のように両立させた。

- `/record/home/items`・`/record/shop/[shopId]/items`は、他のアクション（作った／納品した／回収した）と棚卸しを**並列の選択肢**として見せる（図の見た目通り）
- ただし棚卸しを選んだ場合のみ、「1商品を選ぶ」ステップを経由せず、その場所にある商品を一覧表示して各行に数を入力する画面（`.../stocktake`）に直接進む
- つまり「商品を選択」ステップは、棚卸し以外のアクションにのみ存在する。図の「商品を選択 →」は棚卸し以外の3アクションにのみかかる、という読み方で実装した

## 決定：フォーム・Server Actionsの共通化

- `src/app/record/actions.ts`：`recordItemStock`（作った／納品した／回収した共通の単一商品記録）、`recordItemStocktake`（棚卸しの一括記録）の2つのServer Actionsに集約。旧`src/app/items/record/actions.ts`から移設・統合した
- `src/app/record/_components/single-item-form.tsx`：作った／納品した／回収した共通の1商品記録フォーム。アクションと場所（`shopId`。自宅なら空文字）をpropsで固定し、画面内では選び直せない（decisions/07の場所ファースト方針通り）
- `src/app/record/_components/stocktake-form.tsx`：棚卸しの一覧一括入力フォーム。空欄のまま提出した商品は記録しない（「訪問したが持ち帰らなかった」等を表現するため、decisions/06参照）
- 旧`confirmedCount`（「持ち帰る」の任意項目）の入力欄は新フォームから削除した。新規ログでは使わない方針（decisions/06）のため

## 未確定・今後決めること

- 材料（自宅在庫のみ）の記録画面（買った／返す／捨てる／棚卸し）はまだ未実装。`/record/home`の「材料」は disabled 表示のプレースホルダーのまま
- 「最近使った商品」等のショートカット（decisions/07の「認識している欠点」参照）は、実際に使ってみて手数が負担になるようなら検討する

## 関連

- [decisions/06](./06-unified-stocktake-action.md)
- [decisions/07](./07-location-first-recording-navigation.md)
- [目次に戻る](../README.md)
