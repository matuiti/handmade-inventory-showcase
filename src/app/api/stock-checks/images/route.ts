import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { uploadMemoImage } from '@/lib/data/drive-client';

/**
 * 記録のメモに添付する写真のアップロード専用エンドポイント（1リクエスト1枚）。
 * 記録画面の「保存」で、まず写真をここへ1枚ずつ送り、返ってきたURLを
 * 記録本体の保存（recordStockCheck）に含める（ダッシュボードのイベント画像と同じ流れ）。
 * 記録は誰でもできる方針なので、adminに限らずログインしていればよい。
 */
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json(
      { ok: false, message: 'ログインが必要です。' },
      { status: 401 },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, message: '画像ファイルが見つかりません。' },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await uploadMemoImage(
      `${Date.now()}_${file.name}`,
      file.type,
      buffer,
    );

    return NextResponse.json({ ok: true, url });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : '不明なエラー',
      },
      { status: 500 },
    );
  }
}
