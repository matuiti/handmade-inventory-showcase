/**
 * ざっくり残量（StockLevel）の段階と表示文言（2026/09/29決定、docs/decisions/19・20参照）。
 *
 * シートには英語のコード（plenty/low/none）を保存し、画面に出す文言はここだけで決める。
 * クライアント確認で文言が変わっても、ここを書き換えるだけで過去の記録も新しい文言で表示される
 * （シートのデータを書き換える必要がない）。段階を増やす場合は末尾ではなく「多い→少ない」の
 * 順になるよう並べること（選択ボタンの並び順にそのまま使うため）。
 */
export const STOCK_LEVELS = ['plenty', 'low', 'none'] as const;

export type StockLevel = (typeof STOCK_LEVELS)[number];

// 2026/09/29：「たっぷり／少なめ／なし」から、より直感的な「多い／少ない／在庫切れ」に変更
// （docs/decisions/22）。保存値は変えていない
export const STOCK_LEVEL_LABELS: Record<StockLevel, string> = {
  plenty: '多い',
  low: '少ない',
  none: '在庫切れ',
};

export function isStockLevel(value: string): value is StockLevel {
  return (STOCK_LEVELS as readonly string[]).includes(value);
}
