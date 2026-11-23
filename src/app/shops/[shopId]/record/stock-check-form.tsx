'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ITEM_TILE_CLASS, ItemTileBody } from '@/components/item-tile';
import { StockLevelDot, StockLevelDots } from '@/components/stock-level-dots';
import type { Item } from '@/lib/data/items-repository';
import {
  STOCK_LEVELS,
  STOCK_LEVEL_LABELS,
  type StockLevel,
} from '@/lib/domain/stock-level';
import { MemoPhotoPicker, useMemoPhotos } from '@/components/memo-photos/picker';
import { recordStockCheck } from './actions';

export type GenreSection = {
  key: string;
  name: string;
  imageUrl: string; // 未分類は空文字
  items: Item[];
};

// 大きな色ボタン。粒の色（stock-level-dots.tsx）と同じ系統の淡い色を敷き、
// 文字は白地でも読める濃さにする（docs/design-direction.md の「文字は600以上」）
const LEVEL_BUTTON_CLASS: Record<StockLevel, string> = {
  plenty: 'border-leaf-300 bg-leaf-100 text-leaf-800',
  low: 'border-chart-4 bg-pastel-cream text-gray-800',
  none: 'border-red-300 bg-red-50 text-red-700',
};

/**
 * 記録画面のフォーム（docs/decisions/21）。
 * 最初はジャンルのタイルだけを並べ（ダッシュボードの商品ページと同じ形）、タップすると
 * そのジャンルのアイテムのタイルに切り替わる。切り替えはこのコンポーネントの中だけで行い
 * ページ移動はしないので、ジャンルを行き来しても選んだ残量は消えない。
 *
 * アイテムのタイルをタップすると、そのすぐ下に大きな色ボタン3つが出て残量を選ぶ。
 * 選ぶとボタンは閉じ、タイルに選んだ残量が付く。同じ残量をもう一度押すと選択を外せる。
 * 残量を選ばなかったアイテムは記録しない（全部に答えなくてよい）。
 * メモ・写真と保存ボタンはジャンル一覧にだけ出す（アイテム一覧にあると、ジャンルごとに保存が
 * 必要だと勘違いしやすいため）。保存せずに離れようとしたら確認する。
 *
 * currentLevels（前回までの残量＝今の状態）はタイルに小さく出すだけで、初期値にはしない
 * （今回見ていないアイテムまで記録に残ってしまうため）。
 */
export function StockCheckForm({
  shopId,
  sections,
  currentLevels,
}: {
  shopId: string;
  sections: GenreSection[];
  currentLevels: Record<string, StockLevel>; // itemId → 前回までの残量
}) {
  const router = useRouter();
  // 選んだ順を保つためMapで持つ（StockCheck.itemsは「選んだ順」で保存する）
  const [levels, setLevels] = useState<Map<string, StockLevel>>(new Map());
  const [openGenreKey, setOpenGenreKey] = useState<string | null>(null);
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [memo, setMemo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openSection = sections.find((section) => section.key === openGenreKey);

  const pickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // 最後の行のタイルを開いたとき、色ボタンが画面外に隠れないようにする
    pickerRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [openItemId]);

  const switchGenre = (key: string | null) => {
    setOpenGenreKey(key);
    setOpenItemId(null);
    window.scrollTo({ top: 0 });
  };

  const chooseLevel = (itemId: string, level: StockLevel) => {
    setLevels((prev) => {
      const next = new Map(prev);
      if (next.get(itemId) === level) {
        next.delete(itemId);
      } else {
        next.set(itemId, level);
      }
      return next;
    });
    setOpenItemId(null);
  };

  const photoState = useMemoPhotos();
  const { photos, isShrinking } = photoState;

  const canSubmit =
    levels.size > 0 || memo.trim() !== '' || photos.length > 0;
  useConfirmLeaveWithUnsaved(canSubmit && !isSubmitting);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isSubmitting || isShrinking) return;
    setError(null);
    setIsSubmitting(true);

    let imageUrls: string[];
    try {
      imageUrls = await photoState.uploadPhotos();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : '写真を送れませんでした',
      );
      setIsSubmitting(false);
      return;
    }

    const result = await recordStockCheck({
      shopId,
      items: [...levels].map(([itemId, level]) => ({ itemId, level })),
      memo,
      imageUrls,
    });
    if (!result.ok) {
      setError(result.message);
      setIsSubmitting(false);
      return;
    }
    // pushだと、保存後にブラウザの「戻る」で空の記録画面へ戻ってしまうのでreplaceにする
    router.replace(`/shops/${shopId}`);
  };

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-6'>
      {sections.length === 0 && (
        <p className='text-sm text-gray-400'>商品が登録されていません</p>
      )}

      {openSection ? (
        <section className='flex flex-col gap-3'>
          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={() => switchGenre(null)}
              className='-my-2 -ml-2 rounded-md px-2 py-2 text-sm font-semibold text-ocean-600 transition-colors hover:text-ocean-800 active:bg-ocean-50'
            >
              ← ジャンル
            </button>
            <h2 className='text-base font-bold text-gray-800'>
              {openSection.name}
            </h2>
          </div>
          {/* 開いたタイルの直後に色ボタンの行（col-span-full）を差し込む。
              grid-flow-row-denseで、後ろのタイルが同じ行の空きを埋めるので、
              色ボタンは「タップしたタイルの行のすぐ下」に出る */}
          <div className='grid grid-flow-row-dense grid-cols-3 gap-2'>
            {openSection.items.map((item) => {
              const level = levels.get(item.id);
              const isOpen = openItemId === item.id;
              return [
                <ItemTile
                  key={item.id}
                  item={item}
                  level={level}
                  currentLevel={currentLevels[item.id]}
                  isOpen={isOpen}
                  onClick={() => setOpenItemId(isOpen ? null : item.id)}
                />,
                isOpen && (
                  <div
                    key={`${item.id}-picker`}
                    ref={pickerRef}
                    className='col-span-full flex gap-2 rounded-2xl bg-brand-50 p-2'
                  >
                    {STOCK_LEVELS.map((option) => (
                      <button
                        key={option}
                        type='button'
                        onClick={() => chooseLevel(item.id, option)}
                        aria-pressed={level === option}
                        className={`flex h-16 flex-1 items-center justify-center gap-2 rounded-2xl border-2 text-base font-bold shadow-sm transition-transform active:scale-95 ${LEVEL_BUTTON_CLASS[option]} ${
                          level === option
                            ? 'ring-3 ring-brand-400 ring-offset-2'
                            : ''
                        }`}
                      >
                        <StockLevelDot level={option} />
                        {STOCK_LEVEL_LABELS[option]}
                      </button>
                    ))}
                  </div>
                ),
              ];
            })}
          </div>
          {/* 保存はジャンル一覧でだけできるようにする（ここに保存ボタンがあると、
              ジャンルごとに保存しないといけないと勘違いしやすいため）。
              下までスクロールしたときのために、戻るボタンを下にも置く */}
          <div className='sticky bottom-0 -mx-6 bg-background/95 px-6 pt-2 pb-4'>
            <Button
              type='button'
              variant='outline'
              onClick={() => switchGenre(null)}
              className='h-12 w-full rounded-2xl text-base font-bold'
            >
              ← ジャンルに戻る
            </Button>
          </div>
        </section>
      ) : (
        <>
          <div className='grid grid-cols-2 gap-3'>
            {sections.map((section) => (
              <GenreTile
                key={section.key}
                section={section}
                recordedCount={
                  section.items.filter((item) => levels.has(item.id)).length
                }
                currentLevels={section.items.flatMap((item) =>
                  currentLevels[item.id] ? [currentLevels[item.id]] : [],
                )}
                onClick={() => switchGenre(section.key)}
              />
            ))}
          </div>

          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder='メモ'
            rows={3}
            className='w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-base focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200'
          />

          {/* 写真（最大4枚）。選んだ時点でブラウザ側で縮小し、保存時にまとめて送る */}
          <div className='-mt-3'>
            <MemoPhotoPicker state={photoState} disabled={isSubmitting} />
          </div>

          <div className='sticky bottom-0 -mx-6 flex flex-col gap-2 bg-background/95 px-6 pt-2 pb-4'>
            {error && <p className='text-sm text-red-600'>{error}</p>}
            <Button
              type='submit'
              disabled={!canSubmit || isSubmitting || isShrinking}
              className='h-12 w-full rounded-2xl text-base font-bold'
            >
              {isSubmitting ? '保存中…' : '保存する'}
            </Button>
          </div>
        </>
      )}
    </form>
  );
}

const LEAVE_CONFIRM_MESSAGE =
  'まだ保存していません。保存せずにこの画面を離れますか？';

/**
 * 残量やメモを入れたまま保存せずに画面を離れようとしたら確認する。
 * - 画面内のリンク（見出しの「戻る」「ホームへ」など）：クリックをdocumentのキャプチャ段階で
 *   先に受け取り、キャンセルされたらLinkまで届かせない（Linkの遷移を止める）
 * - 再読み込み・タブを閉じる：ブラウザ標準の確認（beforeunload）
 * ブラウザ（スマホ）の「戻る」は、Next.jsのクライアント側の遷移で止められないため対象外
 * （docs/decisions/21の既知の制限）。
 */
function useConfirmLeaveWithUnsaved(hasUnsaved: boolean) {
  useEffect(() => {
    if (!hasUnsaved) return;
    const onClick = (e: MouseEvent) => {
      const anchor = (e.target as Element | null)?.closest('a[href]');
      if (!anchor) return;
      if (!window.confirm(LEAVE_CONFIRM_MESSAGE)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    document.addEventListener('click', onClick, true);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [hasUnsaved]);
}

/**
 * ジャンルのタイル。ダッシュボードの商品ページのジャンルタイルと同じ見た目
 * （画像は暗くせず、名前とアイテムの種類の数「◯種」を白いステッカー風の札に載せる）。未分類は点線の枠。
 * 左上にこのジャンルの今の状態（前回までの残量）をホームと同じ色の粒で出し、
 * 今回残量を選んだアイテムがあれば、右上にその数をピンクの札で出す
 * （どこを見るべきか・どこまで記録したかが、ジャンルに入らなくても分かるように）。
 */
function GenreTile({
  section,
  recordedCount,
  currentLevels,
  onClick,
}: {
  section: GenreSection;
  recordedCount: number;
  currentLevels: StockLevel[];
  onClick: () => void;
}) {
  const isUnassigned = section.key === 'unassigned';
  return (
    <button
      type='button'
      onClick={onClick}
      className={`relative aspect-4/3 overflow-hidden rounded-2xl text-left shadow-sm transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
        isUnassigned
          ? 'border-2 border-dashed border-brand-200 bg-white'
          : 'border-4 border-white bg-linear-to-br from-pastel-pink to-pastel-lavender'
      }`}
    >
      {section.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={section.imageUrl}
          alt=''
          className='absolute inset-0 size-full object-cover'
        />
      )}
      {currentLevels.length > 0 && (
        <div className='absolute top-1.5 left-1.5 max-w-[65%] rounded-full bg-white/95 px-1.5 py-1 shadow-sm'>
          <StockLevelDots levels={currentLevels} />
        </div>
      )}
      {recordedCount > 0 && (
        <span className='absolute top-1.5 right-1.5 rounded-full bg-brand-500 px-2 py-0.5 text-xs font-bold text-white shadow-sm'>
          ✓{recordedCount}
        </span>
      )}
      <div
        className={`relative flex size-full flex-col items-center p-2 text-center ${
          isUnassigned ? 'justify-center text-gray-600' : 'justify-end'
        }`}
      >
        <span
          className={`inline-flex max-w-full flex-wrap items-baseline justify-center gap-x-1.5 ${
            isUnassigned ? '' : 'rounded-full bg-white/95 px-3 py-1 shadow-sm'
          }`}
        >
          <span className='text-sm font-bold leading-snug break-all text-gray-800'>
            {section.name}
          </span>
          <span className='text-xs tabular-nums text-gray-500'>
            {section.items.length}種
          </span>
        </span>
      </div>
    </button>
  );
}

/**
 * アイテムのタイル（見た目はお店ページと共通のItemTileBody）。
 * 今回選んだ残量は左上に札で、前回までの残量（今の状態）は右上に小さな色の粒で出す。
 */
function ItemTile({
  item,
  level,
  currentLevel,
  isOpen,
  onClick,
}: {
  item: Item;
  level: StockLevel | undefined;
  currentLevel: StockLevel | undefined;
  isOpen: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type='button'
      onClick={onClick}
      aria-expanded={isOpen}
      className={`${ITEM_TILE_CLASS} transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
        isOpen ? 'ring-3 ring-brand-400' : ''
      }`}
    >
      <ItemTileBody
        item={item}
        topLeft={
          level && (
            <span className='inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs font-bold text-gray-700 shadow-sm'>
              <StockLevelDot level={level} />
              {STOCK_LEVEL_LABELS[level]}
            </span>
          )
        }
        topRight={
          currentLevel && (
            <span
              className='flex rounded-full bg-white/95 p-1 shadow-sm'
              aria-label={`前回：${STOCK_LEVEL_LABELS[currentLevel]}`}
            >
              <StockLevelDot level={currentLevel} />
            </span>
          )
        }
      />
    </button>
  );
}
