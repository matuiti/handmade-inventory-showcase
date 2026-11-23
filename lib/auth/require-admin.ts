import { NextResponse } from 'next/server';
import { auth } from '@/auth';

/**
 * APIルートで使う、サーバー側の管理者チェック（handmade-dashboardの同名ファイルと同じ）。
 * admin以外なら403のNextResponseを返し、adminなら呼び出し元にnullを返す。
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await auth();
  if (session?.user?.role !== 'admin') {
    return NextResponse.json(
      { ok: false, message: '権限がありません。' },
      { status: 403 },
    );
  }
  return null;
}
