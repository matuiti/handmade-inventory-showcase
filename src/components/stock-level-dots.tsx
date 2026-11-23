import {
  STOCK_LEVELS,
  STOCK_LEVEL_LABELS,
  type StockLevel,
} from '@/lib/domain/stock-level';

// 残量の色（docs/decisions/20・28）。多い＝緑、少ない＝黄、在庫切れ＝赤の塗りつぶし。
// 在庫切れは補充が要る「注意が必要なもの」なので、ひと目で目に入るよう赤にする
// （以前は中が空いたグレーの丸で目立たなかった。赤は削除と在庫切れにだけ使う）
const DOT_CLASS: Record<StockLevel, string> = {
  plenty: 'bg-leaf-400',
  low: 'bg-chart-4',
  none: 'bg-red-500',
};

export function StockLevelDot({ level }: { level: StockLevel }) {
  return (
    <span
      className={`inline-block size-3 shrink-0 rounded-full ${DOT_CLASS[level]}`}
    />
  );
}

/**
 * アイテムごとの残量を、多い順に色の粒として並べる。
 * 文字を読まなくても「緑が多い＝安心」「黄・赤が目立つ＝補充が要る」が分かるようにする。
 */
export function StockLevelDots({ levels }: { levels: StockLevel[] }) {
  const sorted = [...levels].sort(
    (a, b) => STOCK_LEVELS.indexOf(a) - STOCK_LEVELS.indexOf(b),
  );
  return (
    <div
      className='flex flex-wrap gap-1'
      aria-label={STOCK_LEVELS.map(
        (level) =>
          `${STOCK_LEVEL_LABELS[level]}${levels.filter((l) => l === level).length}点`,
      ).join('、')}
    >
      {sorted.map((level, index) => (
        <StockLevelDot key={index} level={level} />
      ))}
    </div>
  );
}

/** 色の意味の小さな凡例（ホームの一覧の上に1回だけ出す） */
export function StockLevelLegend() {
  return (
    <div className='flex gap-3 text-xs text-gray-500'>
      {STOCK_LEVELS.map((level) => (
        <span key={level} className='flex items-center gap-1'>
          <StockLevelDot level={level} />
          {STOCK_LEVEL_LABELS[level]}
        </span>
      ))}
    </div>
  );
}
