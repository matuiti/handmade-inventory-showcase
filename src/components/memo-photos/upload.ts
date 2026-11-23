import { MEMO_IMAGE_MAX_EDGE } from '@/lib/domain/memo-images';

/**
 * スマホで撮った写真を、長辺MEMO_IMAGE_MAX_EDGEのJPEGに縮小する（docs/decisions/19・23）。
 * そのままだと5MBを超えやすく、Vercelのリクエストの大きさの上限（約4.5MB）にも当たるため。
 * 縮小できなかったとき（ブラウザが読めない形式など）は元のファイルを返し、
 * サーバー側の形式・大きさのチェックに任せる。
 */
export async function shrinkImage(file: File): Promise<Blob> {
  try {
    // createImageBitmapは写真の向き（EXIF）を反映して読み込む
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(
      1,
      MEMO_IMAGE_MAX_EDGE / Math.max(bitmap.width, bitmap.height),
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.85),
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

/** 写真1枚を /api/stock-checks/images に送り、Driveの公開URLを受け取る */
export async function uploadMemoImage(blob: Blob): Promise<string> {
  const formData = new FormData();
  const extension = blob.type === 'image/jpeg' ? 'jpg' : 'img';
  formData.append('file', blob, `memo.${extension}`);
  const res = await fetch('/api/stock-checks/images', {
    method: 'POST',
    body: formData,
  });
  const data: { ok: boolean; url?: string; message?: string } = await res
    .json()
    .catch(() => ({ ok: false }));
  if (!res.ok || !data.ok || !data.url) {
    throw new Error(data.message ?? `写真を送れませんでした（${res.status}）`);
  }
  return data.url;
}
