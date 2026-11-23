'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ITEM_TILE_CLASS, ItemTileBody } from '@/components/item-tile';
import { RowActionButton } from '@/components/row-action-button';
import type { Item } from '@/lib/data/items-repository';
import {
  STOCK_LEVEL_LABELS,
  type StockLevel,
} from '@/lib/domain/stock-level';
import { cancelItemRecordAction } from './actions';

export type CurrentStockEntry = {
  item: Item;
  checkId: string; // 今の残量の元になっている記録
  level: StockLevel;
  dateLabel: string; // 記録した日時（サーバー側で日本時間に整形済み）
  previousLevel: StockLevel | null; // 取り消したら戻る残量。nullは未記録に戻る
};

/**
 * 「今の在庫」の残量1段階ぶんのタイル（docs/decisions/22・26）。
 * タイルをタップすると、そのすぐ下に「いつ記録したか」と「この記録を取り消す」が出る
 * （記録画面の色ボタンと同じ出し方）。取り消すとそのアイテムだけ1つ前の残量に戻る。
 */
export function CurrentStockGrid({
  shopId,
  entries,
}: {
  shopId: string;
  entries: CurrentStockEntry[];
}) {
  const router = useRouter();
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);

  const handleCancel = async (entry: CurrentStockEntry) => {
    const after = entry.previousLevel
      ? `「${STOCK_LEVEL_LABELS[entry.previousLevel]}」に戻ります`
      : 'まだチェックしていない状態に戻ります';
    if (
      !window.confirm(
        `「${entry.item.name}」の${entry.dateLabel}の記録を取り消しますか？（${after}）`,
      )
    ) {
      return;
    }
    setPendingItemId(entry.item.id);
    const result = await cancelItemRecordAction(
      entry.checkId,
      entry.item.id,
      shopId,
    );
    setPendingItemId(null);
    if (!result.ok) {
      window.alert(result.message);
      return;
    }
    setOpenItemId(null);
    router.refresh();
  };

  // 開いたタイルの直後に行（col-span-full）を差し込む。grid-flow-row-denseで、
  // 後ろのタイルが同じ行の空きを埋めるので、「タップしたタイルの行のすぐ下」に出る
  return (
    <div className='grid grid-flow-row-dense grid-cols-3 gap-2 px-3 pb-3'>
      {entries.map((entry) => {
        const isOpen = openItemId === entry.item.id;
        const isPending = pendingItemId === entry.item.id;
        return [
          <button
            key={entry.item.id}
            type='button'
            onClick={() => setOpenItemId(isOpen ? null : entry.item.id)}
            aria-expanded={isOpen}
            className={`${ITEM_TILE_CLASS} transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
              isOpen ? 'ring-3 ring-brand-400' : ''
            }`}
          >
            <ItemTileBody item={entry.item} />
          </button>,
          isOpen && (
            <div
              key={`${entry.item.id}-record`}
              className='col-span-full flex items-center justify-between gap-2 rounded-2xl bg-brand-50 px-3 py-2'
            >
              <p className='text-xs text-gray-600'>
                {entry.dateLabel}に「{STOCK_LEVEL_LABELS[entry.level]}」と記録
              </p>
              <RowActionButton
                variant='delete'
                onClick={() => handleCancel(entry)}
                disabled={isPending}
              >
                {isPending ? '取り消し中…' : 'この記録を取り消す'}
              </RowActionButton>
            </div>
          ),
        ];
      })}
    </div>
  );
}
