import Link from 'next/link';

/**
 * 記録・在庫画面で共通の見出し。階層が深くなっても迷子にならないよう、
 * 1つ上の階層への「戻る」に加えて、常に「ホームへ」も表示する
 * （backHref='/'のトップ画面ではホームへ＝戻るなので重複表示しない）。
 */
export function PageHeader({
  title,
  backHref,
}: {
  title: React.ReactNode;
  backHref: string;
}) {
  return (
    <div className='flex items-center justify-between gap-3'>
      <h1 className='text-xl font-semibold text-gray-900'>{title}</h1>
      <div className='flex items-center gap-2 shrink-0'>
        <Link
          href={backHref}
          className='-my-2 -mx-1 rounded-md px-2 py-2 text-xs font-semibold text-ocean-600 transition-colors hover:text-ocean-800 active:bg-ocean-50'
        >
          戻る
        </Link>
        {backHref !== '/' && (
          <Link
            href='/'
            className='-my-2 -mx-1 rounded-md px-2 py-2 text-xs font-semibold text-gray-400 transition-colors hover:text-gray-600 active:bg-gray-100'
          >
            ホームへ
          </Link>
        )}
      </div>
    </div>
  );
}
