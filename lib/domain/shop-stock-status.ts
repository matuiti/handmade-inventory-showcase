/**
 * お店ごとの「今の状態」（2026/09/29追加、docs/decisions/20参照）。
 *
 * ホームのお店カード・お店ページで「どの商品がどのくらい残っているか」をひと目で見せるため、
 * 取り消されていない記録を新しい順にたどり、アイテムごとに一番新しい残量を採用する。
 * 記録の中で触れられなかったアイテムは、それより前の記録の残量がそのまま残る
 * （記録画面では「見たアイテムだけ残量をつける」運用のため）。
 */
import type { StockCheck } from '@/lib/data/stock-checks-repository';
import type { StockLevel } from './stock-level';

export type ShopStockStatus = {
  lastCheckedAt: string; // そのお店の一番新しい記録の日時（ISO 8601）
  levels: Map<string, StockLevel>; // itemId → 一番新しい残量
};

/**
 * 記録一覧（順不同でよい）から、shopId → 今の状態 のMapを作る。
 * 一度も記録がない（または全部取り消された）お店はMapに含まれない。
 */
export function summarizeShopStockStatus(
  checks: StockCheck[],
): Map<string, ShopStockStatus> {
  const active = checks
    .filter((check) => !check.canceledAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const statusByShop = new Map<string, ShopStockStatus>();
  for (const check of active) {
    let status = statusByShop.get(check.shopId);
    if (!status) {
      status = { lastCheckedAt: check.createdAt, levels: new Map() };
      statusByShop.set(check.shopId, status);
    }
    for (const item of check.items) {
      if (!status.levels.has(item.itemId)) {
        status.levels.set(item.itemId, item.level);
      }
    }
  }
  return statusByShop;
}

export type LatestItemRecord = {
  checkId: string; // 今の残量の元になっている記録
  level: StockLevel;
  createdAt: string;
  previousLevel: StockLevel | null; // 取り消したら戻る残量。それより前の記録が無ければnull（未記録）
};

/**
 * 1つのお店の記録一覧（順不同でよい）から、itemId → 今の残量の元になっている記録 のMapを作る
 * （お店ページの「今の在庫」のタイルから、1アイテムの記録だけを取り消すため。docs/decisions/26）。
 */
export function latestItemRecords(
  shopChecks: StockCheck[],
): Map<string, LatestItemRecord> {
  const active = shopChecks
    .filter((check) => !check.canceledAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const records = new Map<string, LatestItemRecord>();
  const hasPrevious = new Set<string>();
  for (const check of active) {
    for (const item of check.items) {
      const record = records.get(item.itemId);
      if (!record) {
        records.set(item.itemId, {
          checkId: check.id,
          level: item.level,
          createdAt: check.createdAt,
          previousLevel: null,
        });
      } else if (!hasPrevious.has(item.itemId)) {
        record.previousLevel = item.level;
        hasPrevious.add(item.itemId);
      }
    }
  }
  return records;
}
