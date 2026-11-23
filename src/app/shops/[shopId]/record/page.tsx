import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { listShops } from '@/lib/data/shops-repository';
import { listItems } from '@/lib/data/items-repository';
import { listGenres } from '@/lib/data/genres-repository';
import { listStockChecks } from '@/lib/data/stock-checks-repository';
import { summarizeShopStockStatus } from '@/lib/domain/shop-stock-status';
import { StockCheckForm, type GenreSection } from './stock-check-form';

export const dynamic = 'force-dynamic';

// 記録画面（docs/decisions/20・21）。お店は選択済みの状態で始め、
// ジャンルのタイル→アイテムのタイル→残量→メモ→保存、をこの1ページの中で終わらせる。
// お店ページの「記録する」からここへ来て、保存したらお店ページへ戻る。
export default async function RecordStockCheckPage({
  params,
}: {
  params: Promise<{ shopId: string }>;
}) {
  const { shopId } = await params;
  const [shops, items, genres, checks] = await Promise.all([
    listShops(),
    listItems(),
    listGenres(),
    listStockChecks(),
  ]);
  const shop = shops.find((s) => s.id === shopId);
  if (!shop) notFound();

  // 今の状態（前回までの残量）。タイルに小さく出して、どこを見るべきか分かるようにする
  const currentLevels = Object.fromEntries(
    summarizeShopStockStatus(checks).get(shop.id)?.levels ?? [],
  );

  // ジャンルはシートの行順どおり。アイテムの無いジャンルは出さない。
  // ジャンル未設定・削除済みジャンルのアイテムは最後に「未分類」としてまとめる
  const genreIds = new Set(genres.map((genre) => genre.id));
  const sections: GenreSection[] = [
    ...genres.map((genre) => ({
      key: genre.id,
      name: genre.name,
      imageUrl: genre.imageUrl,
      items: items.filter((item) => item.genreId === genre.id),
    })),
    {
      key: 'unassigned',
      name: '未分類',
      imageUrl: '',
      items: items.filter((item) => !genreIds.has(item.genreId)),
    },
  ].filter((section) => section.items.length > 0);

  return (
    <div className='mx-auto flex w-full max-w-lg flex-col gap-5 p-6'>
      <PageHeader title={shop.shopName} backHref={`/shops/${shop.id}`} />
      <StockCheckForm
        shopId={shop.id}
        sections={sections}
        currentLevels={currentLevels}
      />
    </div>
  );
}
