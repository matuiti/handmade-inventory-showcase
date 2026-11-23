/**
 * デモ環境の初期データ（すべて架空）。lib/data/demo/memory-sheets.ts が最初に読まれたときに読み込む。
 *
 * このアプリは本来、ダッシュボードのスプレッドシート（店舗・商品・ジャンル・ユーザー）を読み取り専用で参照し、
 * 自分のスプレッドシート（在庫チェックの記録）を読み書きする。デモでも同じく2つの表に分けて持つ。
 * ダッシュボード側の値は、ダッシュボードの公開用リポジトリ（handmade-dashboard-showcase）の
 * lib/data/demo/seed.ts と同じ店舗・商品・ジャンル・ユーザーにそろえている（別々にデプロイするため、
 * 実行時にデータを共有はしていない）。
 */

const DEMO_ADMIN_EMAIL = 'demo-admin@example.com';
const DEMO_MEMBER_EMAIL = 'demo-member@example.com';
const DEMO_DESIGNER_EMAIL = 'demo-designer@example.com';

export const DEMO_USERS = {
  admin: { email: DEMO_ADMIN_EMAIL, name: '作家（デモ）' },
  member: { email: DEMO_MEMBER_EMAIL, name: 'サポートメンバー（デモ）' },
} as const;

/** 今日から offset 日ずらした日時のISO文字列 */
function isoOf(offset: number, now: Date): string {
  return new Date(now.getTime() + offset * 24 * 60 * 60 * 1000).toISOString();
}

/** ダッシュボード側のスプレッドシートに相当する表（このアプリからは読み取りのみ） */
export function createDashboardSeedSheets(): Map<string, string[][]> {
  return new Map<string, string[][]>([
    [
      'Shops',
      [
        ['id', 'shopName'],
        ['demo-shop-a', '店舗A'],
        ['demo-shop-b', '店舗B'],
        ['demo-shop-c', '店舗C'],
        ['demo-shop-d', '店舗D'],
        ['demo-shop-e', '店舗E'],
      ],
    ],
    [
      'Genres',
      [
        ['id', 'name', 'imageUrl'],
        ['demo-genre-sticker', 'ステッカー', '/demo/genres/sticker.png'],
        ['demo-genre-seal', 'シール', '/demo/genres/seal.png'],
        ['demo-genre-acrylic', 'アクリルスタンド', '/demo/genres/acrylic_stand.png'],
        ['demo-genre-keyholder', 'キーホルダー', '/demo/genres/keyholder.png'],
        ['demo-genre-card', 'カード', '/demo/genres/card.png'],
        ['demo-genre-magnet', 'マグネット', '/demo/genres/magnet.png'],
      ],
    ],
    [
      'Items',
      [
        ['id', 'name', 'price', 'memo', 'thumbnailUrl', 'genreId'],
        ['demo-item-1', 'ねこのダイカットステッカー', '400', '耐水タイプ', '/test-thumbnails/sticker_s.png', 'demo-genre-sticker'],
        ['demo-item-2', '季節のステッカー（春）', '400', '2月から店頭に出す', '', 'demo-genre-sticker'],
        ['demo-item-3', 'フレークシール 小鳥', '500', '20枚入り', '', 'demo-genre-seal'],
        ['demo-item-4', 'うさぎのアクリルスタンド', '1500', '台座は透明', '/test-thumbnails/acrylic_stand.png', 'demo-genre-acrylic'],
        ['demo-item-5', 'しろくまのアクリルスタンド', '1500', '', '', 'demo-genre-acrylic'],
        ['demo-item-6', 'アクリルキーホルダー 星', '900', 'ボールチェーン付き', '/test-thumbnails/acrylic_keyholder.png', 'demo-genre-keyholder'],
        ['demo-item-7', 'ポストカード 3枚セット', '450', '', '', 'demo-genre-card'],
        ['demo-item-8', 'しおりカード', '300', '店舗Eで人気', '', 'demo-genre-card'],
        ['demo-item-9', '冷蔵庫マグネット ことり', '700', '', '', 'demo-genre-magnet'],
        ['demo-item-10', '缶バッジ 44mm', '350', 'ジャンル未設定の例', '/test-thumbnails/can_badge.png', ''],
        ['demo-item-11', 'クリアファイル A5', '400', 'ジャンル未設定の例', '/test-thumbnails/clear_file.png', ''],
      ],
    ],
    [
      'Users',
      [
        ['email', 'name', 'role'],
        [DEMO_ADMIN_EMAIL, DEMO_USERS.admin.name, 'admin'],
        [DEMO_MEMBER_EMAIL, DEMO_USERS.member.name, 'member'],
        [DEMO_DESIGNER_EMAIL, 'デザイン担当（デモ）', 'member'],
      ],
    ],
  ]);
}

/** このアプリ専用のスプレッドシートに相当する表（在庫チェックの記録。読み書きする） */
export function createInventorySeedSheets(now: Date = new Date()): Map<string, string[][]> {
  const checks: [string, string, string, number, string][] = [
    // [id, shopId, memo, 何日前, 記録した人]
    ['demo-check-1', 'demo-shop-a', 'ステッカーの棚が寂しくなってきた。次回は多めに納品', -2, DEMO_ADMIN_EMAIL],
    ['demo-check-2', 'demo-shop-e', '店長さんにしおりカードの追加を頼まれた', -6, DEMO_MEMBER_EMAIL],
    ['demo-check-3', 'demo-shop-c', '', -11, DEMO_ADMIN_EMAIL],
    ['demo-check-4', 'demo-shop-a', '', -19, DEMO_MEMBER_EMAIL],
    ['demo-check-5', 'demo-shop-b', 'アクリルスタンドが目立つ位置に移動していた', -25, DEMO_ADMIN_EMAIL],
  ];
  const checkItems: [string, string, string][] = [
    ['demo-check-1', 'demo-item-1', 'low'],
    ['demo-check-1', 'demo-item-2', 'none'],
    ['demo-check-1', 'demo-item-3', 'plenty'],
    ['demo-check-1', 'demo-item-4', 'plenty'],
    ['demo-check-2', 'demo-item-7', 'low'],
    ['demo-check-2', 'demo-item-8', 'none'],
    ['demo-check-3', 'demo-item-4', 'low'],
    ['demo-check-3', 'demo-item-5', 'plenty'],
    ['demo-check-3', 'demo-item-6', 'plenty'],
    ['demo-check-4', 'demo-item-1', 'plenty'],
    ['demo-check-4', 'demo-item-9', 'low'],
    ['demo-check-5', 'demo-item-4', 'plenty'],
    ['demo-check-5', 'demo-item-6', 'low'],
  ];

  return new Map<string, string[][]>([
    [
      'StockChecks',
      [
        ['id', 'shopId', 'memo', 'imageUrls', 'createdAt', 'createdBy', 'canceledAt', 'canceledBy'],
        ...checks.map(([id, shopId, memo, offset, by]) => [id, shopId, memo, '', isoOf(offset, now), by, '', '']),
      ],
    ],
    [
      'StockCheckItems',
      [
        ['checkId', 'itemId', 'level', 'canceledAt', 'canceledBy'],
        ...checkItems.map(([checkId, itemId, level]) => [checkId, itemId, level, '', '']),
      ],
    ],
  ]);
}
