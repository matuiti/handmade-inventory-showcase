'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import {
  cancelStockCheck,
  cancelStockCheckItem,
  listStockChecks,
  updateStockCheckMemo,
} from '@/lib/data/stock-checks-repository';
import { deleteMemoImages, isMemoImageUrl } from '@/lib/data/drive-client';
import { MAX_MEMO_IMAGES } from '@/lib/domain/memo-images';

export type ShopActionResult = { ok: true } | { ok: false; message: string };

const errorMessage = (prefix: string, error: unknown) =>
  `${prefix}：${error instanceof Error ? error.message : String(error)}`;

/**
 * お店ページの履歴の「取り消す」（docs/decisions/22）。行は消さずcanceledAtを立てるだけで、
 * 取り消した記録は今の状態・履歴のどちらからも外れる（docs/decisions/14と同じ方式）。
 */
export async function cancelStockCheckAction(
  checkId: string,
  shopId: string,
): Promise<ShopActionResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { ok: false, message: 'ログインが必要です。' };
  }

  try {
    await cancelStockCheck(checkId, email);
  } catch (error) {
    return { ok: false, message: errorMessage('取り消せませんでした', error) };
  }

  revalidatePath('/');
  revalidatePath(`/shops/${shopId}`);
  return { ok: true };
}

/**
 * 「今の在庫」のタイルからの「この記録を取り消す」（docs/decisions/26）。
 * その記録の中の1アイテムの残量だけを取り消し、そのアイテムは1つ前の残量（無ければ未記録）に戻る。
 * 取り消した結果、残量もメモ・写真も無くなった記録は、記録ごと取り消す
 * （空の記録が「◯分前にチェック」に出続けないように。メモの削除と同じ考え方）。
 */
export async function cancelItemRecordAction(
  checkId: string,
  itemId: string,
  shopId: string,
): Promise<ShopActionResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { ok: false, message: 'ログインが必要です。' };
  }

  const check = (await listStockChecks()).find(
    (c) => c.id === checkId && c.shopId === shopId && !c.canceledAt,
  );
  if (!check || !check.items.some((item) => item.itemId === itemId)) {
    return { ok: false, message: '記録が見つかりません。' };
  }

  try {
    await cancelStockCheckItem(checkId, itemId, email);
    const isEmpty =
      check.items.length === 1 && !check.memo && check.imageUrls.length === 0;
    if (isEmpty) {
      await cancelStockCheck(checkId, email);
    }
  } catch (error) {
    return { ok: false, message: errorMessage('取り消せませんでした', error) };
  }

  revalidatePath('/');
  revalidatePath(`/shops/${shopId}`);
  return { ok: true };
}

/**
 * メモ履歴の「編集」の保存（docs/decisions/24）。メモと写真だけを書き換え、残量はそのまま。
 * 写真は、新しく足した分を先に /api/stock-checks/images でアップロードしておき、
 * 残した写真と合わせたURLを受け取る。外した写真はDriveからも消す。
 * メモも写真も空になったら「削除」と同じ扱いにする。
 */
export async function updateMemoAction(
  checkId: string,
  shopId: string,
  memo: string,
  imageUrls: string[],
): Promise<ShopActionResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { ok: false, message: 'ログインが必要です。' };
  }

  const check = (await listStockChecks()).find(
    (c) => c.id === checkId && c.shopId === shopId && !c.canceledAt,
  );
  if (!check) {
    return { ok: false, message: 'メモが見つかりません。' };
  }
  const newUrls = imageUrls.filter((url) => !check.imageUrls.includes(url));
  if (imageUrls.length > MAX_MEMO_IMAGES || !newUrls.every(isMemoImageUrl)) {
    return { ok: false, message: '写真の指定が正しくありません。' };
  }

  if (!memo.trim() && imageUrls.length === 0) {
    return deleteMemoAction(checkId, shopId);
  }

  try {
    await updateStockCheckMemo(checkId, memo, imageUrls);
  } catch (error) {
    await deleteMemoImages(newUrls);
    return { ok: false, message: errorMessage('保存できませんでした', error) };
  }
  await deleteMemoImages(
    check.imageUrls.filter((url) => !imageUrls.includes(url)),
  );

  revalidatePath(`/shops/${shopId}`);
  return { ok: true };
}

/**
 * メモ履歴の「削除」（docs/decisions/24）。消すのはメモと写真だけで、残量の記録は残す。
 * 残量の無い（メモ・写真だけの）記録は、中身が無くなるので記録ごと取り消す
 * （空の記録が「◯分前にチェック」に出続けないように）。写真はDriveからも消す。
 */
export async function deleteMemoAction(
  checkId: string,
  shopId: string,
): Promise<ShopActionResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { ok: false, message: 'ログインが必要です。' };
  }

  const check = (await listStockChecks()).find(
    (c) => c.id === checkId && c.shopId === shopId && !c.canceledAt,
  );
  if (!check) {
    return { ok: false, message: 'メモが見つかりません。' };
  }

  try {
    if (check.items.length === 0) {
      await cancelStockCheck(checkId, email);
    } else {
      await updateStockCheckMemo(checkId, '', []);
    }
  } catch (error) {
    return { ok: false, message: errorMessage('削除できませんでした', error) };
  }
  await deleteMemoImages(check.imageUrls);

  revalidatePath('/');
  revalidatePath(`/shops/${shopId}`);
  return { ok: true };
}
