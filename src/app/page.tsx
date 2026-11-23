import Link from 'next/link';
import { AppFooter } from '@/components/app-footer';
import { RelativeTime } from '@/components/relative-time';
import {
  StockLevelDots,
  StockLevelLegend,
} from '@/components/stock-level-dots';
import { listShops } from '@/lib/data/shops-repository';
import { listItems } from '@/lib/data/items-repository';
import { listStockChecks } from '@/lib/data/stock-checks-repository';
import { summarizeShopStockStatus } from '@/lib/domain/shop-stock-status';

export const dynamic = 'force-dynamic';

// ホーム＝お店の一覧＋各お店の今の状態（docs/decisions/20）。
// 開いた瞬間に「どのお店も足りているか」が色で分かることを最優先にし、説明文は置かない。
// お店カードからお店ページ（今の状態・記録する・そのお店の履歴）へ進む。
export default async function HomePage() {
  const [shops, items, checks] = await Promise.all([
    listShops(),
    listItems(),
    listStockChecks(),
  ]);

  const itemIds = new Set(items.map((item) => item.id));
  const statusByShop = summarizeShopStockStatus(checks);

  return (
    <div className='mx-auto flex w-full max-w-lg flex-col gap-5 p-6'>
      <div className='flex items-baseline justify-between gap-3'>
        <h1 className='text-xl font-bold text-gray-900'>在庫チェック</h1>
        <StockLevelLegend />
      </div>

      {shops.length === 0 ? (
        <p className='text-sm text-gray-400'>お店が登録されていません</p>
      ) : (
        <div className='flex flex-col gap-3'>
          {shops.map((shop) => {
            const status = statusByShop.get(shop.id);
            // マスタから削除された商品の残量は粒に含めない
            const levels = status
              ? [...status.levels]
                  .filter(([itemId]) => itemIds.has(itemId))
                  .map(([, level]) => level)
              : [];
            return (
              <Link
                key={shop.id}
                href={`/shops/${shop.id}`}
                className='flex flex-col gap-2 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-shadow hover:shadow-md active:bg-brand-50'
              >
                <div className='flex items-baseline justify-between gap-2'>
                  <p className='text-base font-semibold text-gray-900'>
                    {shop.shopName}
                  </p>
                  <p className='shrink-0 text-xs text-gray-400'>
                    {status ? (
                      <RelativeTime iso={status.lastCheckedAt} />
                    ) : (
                      'まだ記録なし'
                    )}
                  </p>
                </div>
                {levels.length > 0 && <StockLevelDots levels={levels} />}
              </Link>
            );
          })}
        </div>
      )}

      <AppFooter />
    </div>
  );
}
