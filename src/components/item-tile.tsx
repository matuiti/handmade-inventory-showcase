import type { Item } from '@/lib/data/items-repository';

/**
 * アイテムのタイルの見た目（記録画面・お店ページで共通。docs/decisions/21・22）。
 * ダッシュボードのジャンルタイルと同じく、サムネイルを暗くせず、名前だけを白いステッカー風の
 * 札に載せる。外枠（ボタンにするか、ただの枠にするか）は使う側で決めるので、
 * 枠のクラスITEM_TILE_CLASSと中身ItemTileBodyを分けて渡す。
 */
export const ITEM_TILE_CLASS =
  'relative aspect-square overflow-hidden rounded-2xl border-4 border-white bg-linear-to-br from-pastel-pink to-pastel-lavender text-left shadow-sm';

export function ItemTileBody({
  item,
  topLeft,
  topRight,
}: {
  item: Item;
  topLeft?: React.ReactNode;
  topRight?: React.ReactNode;
}) {
  return (
    <>
      {item.thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.thumbnailUrl}
          alt=''
          className='absolute inset-0 size-full object-cover'
        />
      )}
      <div className='relative flex size-full flex-col justify-between p-1.5'>
        <div className='flex items-start justify-between gap-1'>
          {topLeft}
          {topRight && <span className='ml-auto'>{topRight}</span>}
        </div>
        <span className='self-center rounded-full bg-white/95 px-2 py-0.5 text-center text-xs leading-snug font-bold break-all text-gray-800 shadow-sm'>
          {item.name}
        </span>
      </div>
    </>
  );
}
