'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ExpandableText } from '@/components/expandable-text';
import { RowActionButton } from '@/components/row-action-button';
import {
  MemoPhotoPicker,
  useMemoPhotos,
} from '@/components/memo-photos/picker';
import { deleteMemoAction, updateMemoAction } from './actions';

type Props = {
  checkId: string;
  shopId: string;
  memo: string;
  imageUrls: string[];
  createdAt: string; // ISO
  dateLabel: string; // サーバー側で日本時間に整形したもの
};

/**
 * メモ履歴の1件（docs/decisions/22・24）：日時・メモ・写真（タップで原寸を開く）。
 * 日時の右の「編集」で、その場でメモと写真を書き換えられる（編集中に「削除」も出す）。
 */
export function MemoEntry(props: Props) {
  const [isEditing, setIsEditing] = useState(false);
  return (
    <li className='flex flex-col gap-1.5 rounded-xl bg-white px-4 py-3 shadow-sm'>
      <div className='flex items-center justify-between gap-2'>
        <time dateTime={props.createdAt} className='text-xs text-gray-400'>
          {props.dateLabel}
        </time>
        {!isEditing && (
          <RowActionButton variant='edit' onClick={() => setIsEditing(true)}>
            編集
          </RowActionButton>
        )}
      </div>
      {isEditing ? (
        <MemoEditor {...props} onClose={() => setIsEditing(false)} />
      ) : (
        <>
          {/* 長いメモでカードが縦に伸びすぎないよう、3行で省略して「続きを見る」で開く */}
          {props.memo && (
            <ExpandableText text={props.memo} className='text-sm text-gray-800' />
          )}
          {props.imageUrls.length > 0 && (
            <div className='grid grid-cols-3 gap-2'>
              {props.imageUrls.map((url) => (
                <a key={url} href={url} target='_blank' rel='noreferrer'>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt=''
                    className='aspect-square w-full rounded-lg object-cover'
                  />
                </a>
              ))}
            </div>
          )}
        </>
      )}
    </li>
  );
}

function MemoEditor({
  checkId,
  shopId,
  memo: initialMemo,
  imageUrls,
  onClose,
}: Props & { onClose: () => void }) {
  const router = useRouter();
  const [memo, setMemo] = useState(initialMemo);
  const photoState = useMemoPhotos(imageUrls);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasChanges = memo.trim() !== initialMemo || photoState.hasChanges;

  const finish = async (run: () => Promise<{ ok: boolean; message?: string }>) => {
    setError(null);
    setIsPending(true);
    try {
      const result = await run();
      if (!result.ok) {
        setError(result.message ?? '保存できませんでした');
        setIsPending(false);
        return;
      }
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : String(runError));
      setIsPending(false);
      return;
    }
    onClose();
    router.refresh();
  };

  const handleSave = () =>
    finish(async () => {
      const urls = await photoState.uploadPhotos();
      return updateMemoAction(checkId, shopId, memo, urls);
    });

  const handleDelete = () => {
    if (!window.confirm('このメモと写真を削除しますか？（在庫の記録はそのまま残ります）')) {
      return;
    }
    void finish(() => deleteMemoAction(checkId, shopId));
  };

  return (
    <div className='flex flex-col gap-3'>
      <textarea
        value={memo}
        onChange={(e) => setMemo(e.target.value)}
        placeholder='メモ'
        rows={3}
        disabled={isPending}
        className='w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-base focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200'
      />
      <MemoPhotoPicker state={photoState} disabled={isPending} />
      {error && <p className='text-sm text-red-600'>{error}</p>}
      <div className='flex items-center gap-2'>
        <RowActionButton
          variant='delete'
          onClick={handleDelete}
          disabled={isPending}
        >
          削除
        </RowActionButton>
        <Button
          type='button'
          variant='outline'
          onClick={onClose}
          disabled={isPending}
          className='ml-auto h-10 rounded-xl px-4'
        >
          やめる
        </Button>
        <Button
          type='button'
          onClick={handleSave}
          disabled={!hasChanges || isPending || photoState.isShrinking}
          className='h-10 rounded-xl px-5 font-bold'
        >
          {isPending ? '保存中…' : '保存'}
        </Button>
      </div>
    </div>
  );
}
