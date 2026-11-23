# 14. ログの取り消し（訂正の土台）＋ 直後Undoの実装

## 背景

[decisions/13](./13-activity-log-features-roadmap.md)のロードマップのフェーズ2にあたる。訂正は`ItemStockLogs`/`MaterialStockLogs`のin-place編集ではなく「取り消し＆再入力」方式を採り、イベントソーシング設計（[decisions/04](./04-item-stock-log-schema.md)）を維持する。取り消しは誰でも・いつのログでも可（現状の「記録は誰でも制限なし」方針を踏襲）。

## スキーマ変更

Google Sheets APIで、INVENTORYスプレッドシートの両シートのヘッダー行にのみ列を追加した（既存データ行は無変更）。

- `ItemStockLogs`：`J:canceledAt K:canceledBy`
- `MaterialStockLogs`：`H:canceledAt I:canceledBy`

いずれもISO 8601文字列（`canceledAt`）とメールアドレス（`canceledBy`）。未取り消しは空文字＝`null`として扱う。

## 実装内容

- `lib/data/item-stock-logs-repository.ts` / `material-stock-logs-repository.ts`：`ItemStockLog`/`MaterialStockLog`型に`canceledAt`/`canceledBy`を追加し、`DATA_RANGE`を拡張（items: `A2:I`→`A2:K`、materials: `A2:G`→`A2:I`）。新規関数`cancelItemStockLog(id, canceledBy)`/`cancelMaterialStockLog(id, canceledBy)`を追加：`getRange`で全件取得→idに一致する行のインデックスを特定（ヘッダー分+2のオフセット）→`setRange`でその行のcanceledAt/canceledByセルだけ更新する。該当idが見つからない場合は何もしない（サイレント）
- `lib/domain/item-stock.ts` / `material-stock.ts`：畳み込み前に`logs.filter(l => !l.canceledAt)`を追加。`stocktake`チェックポイントを取り消した場合も、フィルタ後の残りログで再計算されるので自然に正しい結果になる
- `src/app/record/actions.ts`：`RecordResult`の成功時に`logId?: string`を追加（`recordItemStock`/`recordMaterialStock`のみ。棚卸し一括系は対象外）。新規Server Action `cancelItemStockLogAction` / `cancelMaterialStockLogAction`：`auth()`でcanceledByを取得しrepository関数を呼ぶ→`/record`・`/stock`両方を`revalidatePath`
- UI：`single-item-form.tsx`/`single-material-form.tsx`で送信成功時に返ってきた`logId`をstateに保持し、「記録しました。」の隣に「元に戻す」ボタンを表示する。押すとcancel actionを呼び、「取り消しました。」に切り替える。フォームに留まったまま次の記録にすぐ移れるよう、新規送信時はUndo関連stateをリセットする

## スコープ外・既知の制限

- **このフェーズのUndo UIは単発フォーム（作った/納品した/回収した/買った/返品/捨てた）のみ対象**。棚卸し（一覧一括入力）フォームへの導線は次フェーズ以降（集約ログ画面`/history`側の「取り消す」ボタンに任せる、[decisions/13](./13-activity-log-features-roadmap.md)参照）
- 「作った」を取り消しても、連動して記録された材料消費ログ（`usedInProduction`、[decisions/05](./05-material-consumption-on-production.md)）は自動では取り消されない。もともと2シートへの書き込みは完全なトランザクションではないため（decisions/05の既知の制限）、材料側を戻したい場合は別途材料の記録画面から手動で調整するか、フェーズ4の集約ログ画面で該当ログを個別に取り消す必要がある
- Undoボタンは「直前にこのフォームで記録した1件」のみを対象とし、過去の任意のログを取り消すUIはまだ無い（それは集約ログ画面`/history`の役割、[decisions/13](./13-activity-log-features-roadmap.md)のフェーズ4）

## 関連

- [decisions/13](./13-activity-log-features-roadmap.md)（ロードマップ全体・訂正方式の合意事項）
- [decisions/04](./04-item-stock-log-schema.md)（イベントソーシング方針）
- [目次に戻る](../README.md)
