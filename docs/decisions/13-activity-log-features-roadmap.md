# 13. アクションログ機能まわりの実装ロードマップ

## 背景

作家本人にアプリを使ってもらう中で、以下3点があると便利という意見が出て、ユーザーも同意した。

1. アクションログ機能（一箇所に集約する画面 or 見たい場面で必要な分だけ表示）
2. 各アクション後に訂正・削除ができるようにする
3. 各場面で「直近いつ更新されたか」が分かるようにする

このアプリは`ItemStockLogs`/`MaterialStockLogs`への追記のみを正とするイベントソーシング設計（[decisions/04](./04-item-stock-log-schema.md)）。上記3機能はこの設計を壊さない形で足す必要がある。

全部実装したいが、まとめて1セッションではなく機能ごとに分割し、それぞれ別セッション・別ブランチで進める方針とした。このドキュメントは、そのロードマップと各フェーズ着手時に必要な前提知識を後続セッションに引き継ぐためのもの。

その後、追加のアイデアとして「『在庫を見る』階層の各画面に、その場面での在庫数の合計を表記する」案が出て、フェーズ5として同じロードマップに合流させた（2026/08/11）。

## 決定：5フェーズに分割し、③→②→①→⑤の順で着手する（フェーズ5は他フェーズと依存関係が無く、順番の前後は自由）

各フェーズは独立したブランチ・独立したセッションで実施する想定。**フェーズ2で作る「取り消し」の仕組み（列追加・repository関数）をフェーズ3・4が再利用するため、この順序を崩さないこと。**

### 前提となる合意事項

- 訂正は**in-place編集ではなく「取り消し＆再入力」方式**を採る。イベントソーシング設計（ログだけを正とする）を維持するため。取り消したログは行ごと残し、`canceledAt`等のフラグで在庫計算から除外する
- 取り消しは**誰でも・いつのログでも可**とする。現状「記録はログインしているメンバーなら誰でも制限なし」という`decisions/04`の方針をそのまま踏襲する

### フェーズ1：「最終更新日時」表示（最も軽い・依存なし）

- `lib/domain/`に`latestLogTimestamp(logs: {createdAt: string}[]): string | null`のような小さい純粋関数を追加する（既存の`localeCompare`によるISO 8601比較の流儀を踏襲）
- 表示用に`src/components/relative-time.tsx`（`RelativeTime({iso})`）を新設する。対象ページはすべて`export const dynamic = 'force-dynamic'`で毎回サーバー再描画されるため、サーバーコンポーネントのままレンダー時に相対時刻を計算すればよく、クライアント化は不要
- 適用箇所：`src/app/stock/home/page.tsx`（商品セクション・材料セクションそれぞれの最新`createdAt`）、`src/app/stock/shop/[shopId]/page.tsx`（その店舗のログの最新`createdAt`）。余力があれば`src/app/stock/shop/page.tsx`の店舗一覧`HubLink`にも各店舗の最終更新を添えると一覧性が上がる

### フェーズ2：取り消し（訂正の土台）＋ 直後Undo

- **スキーマ変更**：`ItemStockLogs`に列`J:canceledAt K:canceledBy`、`MaterialStockLogs`に列`H:canceledAt I:canceledBy`を追加する（Google Sheets側の実列追加が必要。過去にタブ新規作成をSheets APIで行った時と同様の作業）。このフェーズ着手時に、実施内容を新しい決定ドキュメントとして追記すること
- `lib/data/item-stock-logs-repository.ts`/`material-stock-logs-repository.ts`：型に`canceledAt: string | null`・`canceledBy: string | null`を追加し、`DATA_RANGE`を`A2:I`→`A2:K`（items）／`A2:G`→`A2:I`（materials）に拡張する。新規関数`cancelItemStockLog(id, canceledBy)`/`cancelMaterialStockLog(id, canceledBy)`：`getRange`で全件取得→idに一致する行のインデックスを特定（ヘッダー分オフセット）→`setRange`でその行の`canceledAt`/`canceledBy`セルだけ更新する（`lib/data/inventory-sheets-client.ts`の`setRange`は既存だが現状未使用。今回が初の利用箇所になる）
- `lib/domain/item-stock.ts`/`material-stock.ts`：畳み込み前に`logs.filter(l => !l.canceledAt)`を追加する1行変更で対応できる（`stocktake`チェックポイントを取り消した場合も、フィルタ後の残りログで再計算されるので自然に正しい結果になる）
- `src/app/record/actions.ts`：`RecordResult`の成功時に`logId?: string`（単発）/`logIds?: string[]`（棚卸し一括）を追加する。新規Server Action `cancelItemStockLogAction` / `cancelMaterialStockLogAction`（`auth()`でcanceledByを取得し、上記repository関数を呼ぶ→`revalidatePath`）
- UI：`single-item-form.tsx`/`single-material-form.tsx`で送信成功時に返ってきた`logId`をstateに保持し、「記録しました。」の隣に「元に戻す」ボタンを表示する。押すとcancel actionを呼び「取り消しました。」に切り替える。**このフェーズのUndo UIは単発フォーム（作った/納品した/回収した/買った/返品/捨てた）のみを対象とし、棚卸し（一括）フォームへの導線は次フェーズ以降で扱う**（複数id分のUndo UXは複雑になるため、集約ログ画面側の「取り消す」ボタンに任せる）

### フェーズ3：文脈表示（フォーム内の「最近の動き」）

- `lib/domain/log-display.ts`：`formatItemStockLogLine(log, item, shop?)` / `formatMaterialStockLogLine(log, material)`のような純粋フォーマッタを追加する
- `src/components/log-entry-list.tsx`：`LogEntryList({entries, onCancel?})`。フェーズ1の`RelativeTime`とフェーズ2の取り消し導線（`canceledAt`があれば取り消し線表示、無ければ`onCancel`があれば「取り消す」ボタン）を組み込んだ共通表示部品とし、フェーズ4でもそのまま再利用する
- `single-item-form.tsx`（選択中itemId・shopIdで絞り込み）、`single-material-form.tsx`（選択中materialIdで絞り込み）に、直近数件（例：5件）の`LogEntryList`を追加する。`logs`は既にprops経由で全件渡っているのでフィルタするだけでよい。棚卸しフォームへの追加は今回は見送り（フォームの速さを優先）

### フェーズ4：集約ログ画面

- 新ルート`/history`。`src/app/history/page.tsx`：商品ログ・材料ログを取得しマージ、`createdAt`降順で直近N件（例：50件、または直近7日）を`LogEntryList`（フェーズ3の部品）で表示する。各行の「取り消す」はフェーズ2のcancel Server Actionをそのまま呼ぶ
- `src/app/page.tsx`のホーム画面に3枚目のカード「履歴を見る」を追加する（既存の「在庫を記録する」「在庫を見る」と同じスタイル）

### フェーズ5：「在庫を見る」階層への在庫数合計の表記

- **商品と材料は合算せず、別々に合計を出す**。単位も性質も違うものを1つの数字に混ぜると、パッと見て何を表しているか分かりにくくなるため（例：`/stock/home`なら「商品：◯点」「材料：◯点」を別々に表示する）
- **対象範囲は「元々そのページがログを全件読んで集計している場所」に限定する**：
  - `src/app/stock/home/page.tsx`：既存の`itemStocks`/`materialStocks`（`summarizeItemStock`/`summarizeMaterialStock`の結果）をそれぞれ`reduce`で合計し、「商品」「材料」の見出し付近に「合計◯点」のように添える
  - `src/app/stock/shop/[shopId]/page.tsx`：その店舗の商品理論在庫の合計を同様に添える
  - `src/app/stock/shop/page.tsx`：店舗一覧の各`HubLink`に、その店舗の商品理論在庫の合計を添えると一覧性が上がる（この画面は今`listItemStockLogs()`を呼んでいないので新規に全ログ取得が必要になる点に注意。実装コストと見比べて要否を判断すること）
- **トップの`/stock`ハブ画面、およびホーム画面（`src/app/page.tsx`）の「在庫を見る」カードへの合計表示は今回のスコープ外とし、見送る**。これらは現状データ取得を一切行わない軽い画面であり、ここに「全店舗合算」のような数字を出そうとすると新たに全店舗分のログをまとめて読みに行く処理が必要になり、[decisions/12](./12-master-data-caching-for-navigation-speed.md)で改善した画面遷移速度が再び悪化しかねない。将来本当に必要になった時点で、キャッシュ戦略込みで改めて設計する
- 型・スキーマの変更は不要（既存の集計ロジックをそのまま`reduce`するだけ）。フェーズ1〜4のいずれとも依存関係が無いため、単独でいつ着手してもよい

## 各フェーズ着手時に踏まえておくべき既存実装の要点

- `lib/domain/item-stock.ts` / `material-stock.ts`：`createdAt`昇順でソートしてから単一の`for`ループで畳み込む。`stocktake`は絶対値で上書きするチェックポイント。新アクション種別を足す場合はこのswitch/if-elseに分岐を足す必要がある（`material-stock.ts`側は`bought`以外が全部`else`で減算に落ちるため要注意）
- ログの列構成：`ItemStockLogs`＝`A:id B:itemId C:action D:shopId E:quantity F:confirmedCount G:memo H:createdAt I:createdBy`、`MaterialStockLogs`＝`A:id B:materialId C:action D:quantity E:memo F:createdAt G:createdBy`（材料は`shopId`/`confirmedCount`列自体が無い）
- `lib/data/inventory-sheets-client.ts`には`getRange`/`appendRow`/`appendRows`に加えて`setRange`（範囲更新）・`clearRange`（範囲クリア）が既に存在するが未使用。ただしid→行番号のルックアップ機構はどこにも無い（フェーズ2で新規に作る必要がある）
- `src/app/record/actions.ts`の各Server Actionは`{ok, warning?, message?}`のみ返し、作成したログのidを一切返していない（Undo機能にはid返却の追加が必須）。`createdBy`は`(await auth()).user.email`
- 再利用できる部品：`PageHeader`（`src/components/page-header.tsx`）、`HubLink`（`src/components/hub-link.tsx`、sessionStorageで直近選択をハイライト）、`Field`/`ItemPicker`/`QuantityStepper`/`StickyFormFooter`/`MaterialUsageTable`（`src/app/record/_components/shared.tsx`）
- `single-item-form.tsx`/`single-material-form.tsx`は送信成功時に`StickyFormFooter`内へ「記録しました。」を出すだけで、フォームに留まる（ページ遷移なし）。ここがUndoボタンの差し込み先になる

## 関連

- [decisions/04](./04-item-stock-log-schema.md)（イベントソーシング方針・ItemStockLogsのスキーマ）
- [decisions/06](./06-unified-stocktake-action.md)（stocktakeチェックポイントの考え方）
- [目次に戻る](../README.md)
