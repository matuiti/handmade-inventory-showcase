'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { listShops } from '@/lib/data/shops-repository';
import {
  createStockCheck,
  type StockCheckItem,
} from '@/lib/data/stock-checks-repository';
import { deleteMemoImages, isMemoImageUrl } from '@/lib/data/drive-client';
import { MAX_MEMO_IMAGES } from '@/lib/domain/memo-images';

export type RecordStockCheckInput = {
  shopId: string;
  items: StockCheckItem[];
  memo: string;
  imageUrls: string[]; // /api/stock-checks/images でアップロード済みのURL
};

export type RecordStockCheckResult =
  | { ok: true }
  | { ok: false; message: string };

/**
 * 記録画面の「保存」。1回の保存＝1件のStockCheck（docs/decisions/19）。
 * 写真は先に /api/stock-checks/images でアップロードしておき、そのURLを受け取る。
 * 保存に失敗したら、アップロード済みの写真はDriveから消す（宙に浮いた公開ファイルを残さない）。
 */
export async function recordStockCheck(
  input: RecordStockCheckInput,
): Promise<RecordStockCheckResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { ok: false, message: 'ログインが必要です。' };
  }

  const fail = async (message: string): Promise<RecordStockCheckResult> => {
    await deleteMemoImages(input.imageUrls);
    return { ok: false, message };
  };

  if (
    input.imageUrls.length > MAX_MEMO_IMAGES ||
    !input.imageUrls.every(isMemoImageUrl)
  ) {
    return { ok: false, message: '写真の指定が正しくありません。' };
  }

  const shops = await listShops();
  if (!shops.some((shop) => shop.id === input.shopId)) {
    return fail('お店が見つかりません。');
  }

  try {
    await createStockCheck({
      shopId: input.shopId,
      items: input.items,
      memo: input.memo,
      imageUrls: input.imageUrls,
      createdBy: email,
    });
  } catch (error) {
    return fail(
      `保存できませんでした：${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }

  revalidatePath('/');
  revalidatePath(`/shops/${input.shopId}`);
  return { ok: true };
}
