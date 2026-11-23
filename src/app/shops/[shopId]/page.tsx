import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppFooter } from '@/components/app-footer';
import { PageHeader } from '@/components/page-header';
import { RelativeTime } from '@/components/relative-time';
import { StockLevelDot } from '@/components/stock-level-dots';
import { buttonVariants } from '@/components/ui/button';
import { listShops } from '@/lib/data/shops-repository';
import { listItems } from '@/lib/data/items-repository';
import {
  listStockChecks,
  type StockCheck,
} from '@/lib/data/stock-checks-repository';
import { latestItemRecords } from '@/lib/domain/shop-stock-status';
import {
  STOCK_LEVELS,
  STOCK_LEVEL_LABELS,
  type StockLevel,
} from '@/lib/domain/stock-level';
import { CancelCheckButton } from './cancel-check-button';
import {
  CurrentStockGrid,
  type CurrentStockEntry,
} from './current-stock-grid';
import { MemoEntry } from './memo-entry';

export const dynamic = 'force-dynamic';

// 今の在庫は「補充が要るもの」から目に入るよう、在庫切れ→少ない→多いの順に並べる
const STATUS_ORDER: StockLevel[] = [...STOCK_LEVELS].reverse();

// 日時の表示。サーバー（Vercel）はUTCで動くため、タイムゾーンを明示する
const TIME_ZONE = 'Asia/Tokyo';
const dateTimeFormat = new Intl.DateTimeFormat('ja-JP', {
  timeZone: TIME_ZONE,
  month: 'numeric',
  day: 'numeric',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
const monthFormat = new Intl.DateTimeFormat('ja-JP', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: 'long',
});

/**
 * お店ページ（docs/decisions/20・22）。上から「今の在庫」「メモ履歴」、画面下に「在庫をチェックする」。
 * ホームのお店カードからここへ来て、「在庫をチェックする」で記録画面へ進む。
 */
export default async function ShopPage({
  params,
}: {
  params: Promise<{ shopId: string }>;
}) {
  const { shopId } = await params;
  const [shops, items, checks] = await Promise.all([
    listShops(),
    listItems(),
    listStockChecks(),
  ]);
  const shop = shops.find((s) => s.id === shopId);
  if (!shop) notFound();

  // 新しい順（listStockChecksの並び）
  const shopChecks = checks.filter(
    (check) => check.shopId === shop.id && !check.canceledAt,
  );
  const latestCheck = shopChecks[0];
  const records = latestItemRecords(shopChecks);

  // 残量ごとのアイテム。itemsは名前順なので、その順のまま振り分ける
  // （マスタから削除された商品・一度も記録していない商品は出さない）
  const levelGroups = STATUS_ORDER.map((level) => ({
    level,
    entries: items.flatMap((item): CurrentStockEntry[] => {
      const record = records.get(item.id);
      if (record?.level !== level) return [];
      return [
        {
          item,
          checkId: record.checkId,
          level: record.level,
          dateLabel: dateTimeFormat.format(new Date(record.createdAt)),
          previousLevel: record.previousLevel,
        },
      ];
    }),
  })).filter((group) => group.entries.length > 0);

  // 履歴はメモ・写真のある記録だけを、月ごとにまとめる（残量の移り変わりは今の在庫で足りる）
  const historyMonths = groupByMonth(
    shopChecks.filter((check) => check.memo || check.imageUrls.length > 0),
  );

  return (
    <div className='mx-auto flex w-full max-w-lg flex-col gap-8 p-6'>
      <PageHeader title={shop.shopName} backHref='/' />

      <section className='flex flex-col gap-3'>
        <div className='flex items-baseline justify-between gap-2'>
          <h2 className='text-base font-bold text-gray-800'>今の在庫</h2>
          {latestCheck && (
            <p className='flex items-center gap-1 text-xs text-gray-400'>
              <span>
                <RelativeTime iso={latestCheck.createdAt} />
                にチェック
              </span>
              <span>·</span>
              <CancelCheckButton checkId={latestCheck.id} shopId={shop.id} />
            </p>
          )}
        </div>
        {levelGroups.length === 0 ? (
          <p className='text-sm text-gray-400'>まだチェックしていません</p>
        ) : (
          levelGroups.map((group) => (
            <LevelGroup
              key={group.level}
              shopId={shop.id}
              level={group.level}
              entries={group.entries}
            />
          ))
        )}
      </section>

      {historyMonths.length > 0 && (
        <section className='flex flex-col gap-3'>
          <h2 className='text-base font-bold text-gray-800'>メモ履歴</h2>
          {/* 直近の月だけ開いておき、それより前は月の見出しだけにする */}
          {historyMonths.map((month, index) => (
            <details key={month.label} open={index === 0} className='group'>
              <summary className='flex cursor-pointer list-none items-center gap-1.5 py-1 text-sm font-semibold text-gray-600'>
                <Chevron />
                {month.label}
                <span className='text-xs font-normal tabular-nums text-gray-400'>
                  {month.checks.length}
                </span>
              </summary>
              {/* 1件ずつ白いカードにして間を空ける（1枚のカードを線で区切る形だと、
                  メモとメモがくっついて見えたため。docs/decisions/24） */}
              <ul className='mt-2 flex flex-col gap-3'>
                {month.checks.map((check) => (
                  <MemoEntry
                    key={check.id}
                    checkId={check.id}
                    shopId={shop.id}
                    memo={check.memo}
                    imageUrls={check.imageUrls}
                    createdAt={check.createdAt}
                    dateLabel={dateTimeFormat.format(new Date(check.createdAt))}
                  />
                ))}
              </ul>
            </details>
          ))}
        </section>
      )}

      {/* 履歴が長くなっても、いつでも押せるよう画面下に固定する */}
      <div className='sticky bottom-0 -mx-6 bg-background/95 px-6 pt-2 pb-4'>
        <Link
          href={`/shops/${shop.id}/record`}
          className={buttonVariants({
            className: 'h-12 w-full rounded-2xl text-base font-bold',
          })}
        >
          在庫をチェックする
        </Link>
      </div>

      {/* 固定ボタンの後ろに置くので、一番下までスクロールしたときだけ見える */}
      <AppFooter />
    </div>
  );
}

function Chevron() {
  return (
    <span className='inline-block text-sm text-gray-400 transition-transform group-open:rotate-90'>
      ▸
    </span>
  );
}

/** 新しい順の記録を、日本時間の「2026年9月」ごとにまとめる（並びは保ったまま） */
function groupByMonth(
  checks: StockCheck[],
): { label: string; checks: StockCheck[] }[] {
  const months: { label: string; checks: StockCheck[] }[] = [];
  for (const check of checks) {
    const label = monthFormat.format(new Date(check.createdAt));
    const last = months.at(-1);
    if (last?.label === label) {
      last.checks.push(check);
    } else {
      months.push({ label, checks: [check] });
    }
  }
  return months;
}

/**
 * 残量1段階ぶん。ふだんは「● 在庫切れ 4点」の帯だけを見せて畳み、タップすると
 * 記録画面と同じアイテムのタイル（3列）が開く。タイルをタップすると、その記録を取り消せる
 */
function LevelGroup({
  shopId,
  level,
  entries,
}: {
  shopId: string;
  level: StockLevel;
  entries: CurrentStockEntry[];
}) {
  return (
    <details className='group rounded-2xl bg-white shadow-sm'>
      <summary className='flex cursor-pointer list-none items-center gap-2 px-4 py-3'>
        <StockLevelDot level={level} />
        <span className='text-base font-bold text-gray-800'>
          {STOCK_LEVEL_LABELS[level]}
        </span>
        <span className='text-sm tabular-nums text-gray-500'>
          {entries.length}点
        </span>
        <span className='ml-auto'>
          <Chevron />
        </span>
      </summary>
      <CurrentStockGrid shopId={shopId} entries={entries} />
    </details>
  );
}
