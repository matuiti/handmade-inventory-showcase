'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { cancelStockCheckAction } from './actions';

/**
 * 履歴の1件を取り消す小さなボタン（docs/decisions/22）。
 * 押し間違いで消えないよう確認を出す。赤は削除にだけ使う方針（docs/decisions/18）だが、
 * 目立たせる必要はないので、ふだんは灰色の文字にしておく。
 */
export function CancelCheckButton({
  checkId,
  shopId,
}: {
  checkId: string;
  shopId: string;
}) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  const handleClick = async () => {
    if (!window.confirm('最後のチェックを取り消しますか？（今の在庫が1つ前の状態に戻ります）')) return;
    setIsPending(true);
    const result = await cancelStockCheckAction(checkId, shopId);
    if (!result.ok) {
      window.alert(result.message);
      setIsPending(false);
      return;
    }
    router.refresh();
  };

  return (
    <button
      type='button'
      onClick={handleClick}
      disabled={isPending}
      className='-my-2 -mr-2 shrink-0 rounded-md px-2 py-2 text-xs text-gray-400 transition-colors hover:text-red-600 active:bg-red-50 disabled:opacity-50'
    >
      {isPending ? '取り消し中…' : '取り消す'}
    </button>
  );
}
