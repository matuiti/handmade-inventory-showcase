/**
 * 商品（Item）マスタの読み取り専用アクセス層。
 * 登録・更新・削除はhandmade-dashboardリポジトリ（/items）の役割。
 *
 * スプレッドシート「Items」シートの列構成（handmade-dashboardと共通。1行目はヘッダー行）:
 * A:id  B:name  C:price  D:memo  E:thumbnailUrl  F:genreId
 *
 * thumbnailUrlはGoogle Driveの公開URL（https://lh3.googleusercontent.com/d/{fileId}）で、
 * 認証なしでそのまま<img>に使える（handmade-dashboardのdecisions/28参照）。
 * genreIdはGenresシートのid（2026/09/29にダッシュボード側でF列に追加。handmade-dashboard側
 * docs/decisions/43参照）。空欄、または削除済みジャンルのidは「未分類」として扱う。
 */
import { unstable_cache } from 'next/cache';
import { getDashboardRange } from './dashboard-sheets-client';

const DATA_RANGE = 'Items!A2:F';

export type Item = {
  id: string;
  name: string;
  price: number;
  memo: string;
  thumbnailUrl: string;
  genreId: string; // 未分類は空文字
};

function rowToItem(row: string[]): Item {
  const [id, name, price, memo, thumbnailUrl, genreId] = row;
  return {
    id: id ?? '',
    name: name ?? '',
    price: Number(price) || 0,
    memo: memo ?? '',
    thumbnailUrl: thumbnailUrl ?? '',
    genreId: genreId ?? '',
  };
}

// マスタデータは更新頻度が低いため短時間キャッシュする（docs/decisions/12参照）。
// 一覧・選択プルダウンどちらでも探しやすいよう、名前順（かな読み順）に並べて返す
// （handmade-dashboard側docs/decisions/33参照）。
export const listItems = unstable_cache(
  async (): Promise<Item[]> => {
    const rows = await getDashboardRange(DATA_RANGE);
    return rows
      .filter((row) => row.some((cell) => cell))
      .map(rowToItem)
      .sort((a, b) => a.name.localeCompare(b.name, 'ja'));
  },
  ['items-repository', 'listItems'],
  { revalidate: 300 },
);
