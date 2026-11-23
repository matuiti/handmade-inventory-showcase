'use server';

import { auth } from '@/auth';
import { deleteMemoImages } from '@/lib/data/drive-client';
import { MAX_MEMO_IMAGES } from '@/lib/domain/memo-images';

/**
 * 写真の一部だけアップロードに成功して保存まで進めなかったとき、成功した分をDriveから消す。
 * 消すのは保存先フォルダの中のファイルだけ（deleteMemoImages側で確認している）。
 */
export async function discardMemoImages(imageUrls: string[]): Promise<void> {
  const session = await auth();
  if (!session?.user?.email) return;
  await deleteMemoImages(imageUrls.slice(0, MAX_MEMO_IMAGES));
}
