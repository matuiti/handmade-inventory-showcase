import type { MetadataRoute } from 'next';

// スマホの「ホーム画面に追加」用（docs/decisions/27）。
// displayは'browser'：ホーム画面から開いても普段のブラウザで開く。アプリ風の独立画面（standalone）にすると、
// iPhoneでGoogleログインの戻り先やログイン状態がブラウザと分かれてしまうため
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '在庫チェックアプリ',
    short_name: '在庫チェック',
    description:
      'ハンドメイド作家向け：各店舗にちゃんと商品があるかを記録・確認するアプリ',
    start_url: '/',
    display: 'browser',
    background_color: '#ffe4eb',
    theme_color: '#ffe4eb',
    icons: [
      { src: '/icon/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/icon/512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
