import { auth, signOut } from '@/auth';
import { Button } from '@/components/ui/button';

/**
 * 画面の一番下の行（ログイン中のユーザー／ダッシュボードへ／ログアウト）。
 * ホームとお店ページで共通（docs/decisions/25）。見出しの「戻る」「ホームへ」はアプリの中の移動、
 * この行はアプリの外へ出るリンク、と分けている。
 * 記録画面には置かない（チェックの途中で外へ出ることはまずなく、固定の「保存する」の近くに
 * 外へ出るリンクがあると押し間違えやすいため）。
 */
export async function AppFooter() {
  const session = await auth();
  return (
    <div className='mt-4 flex items-center justify-between gap-3 text-xs text-gray-400'>
      <span>{session?.user?.name ?? session?.user?.email}</span>
      <div className='flex items-center gap-2'>
        {process.env.NEXT_PUBLIC_DASHBOARD_APP_URL && (
          <a
            href={process.env.NEXT_PUBLIC_DASHBOARD_APP_URL}
            className='font-semibold text-ocean-600 hover:text-ocean-800'
          >
            ダッシュボードへ
          </a>
        )}
        <form
          action={async () => {
            'use server';
            await signOut({ redirectTo: '/login' });
          }}
        >
          <Button type='submit' variant='ghost' size='sm'>
            ログアウト
          </Button>
        </form>
      </div>
    </div>
  );
}
