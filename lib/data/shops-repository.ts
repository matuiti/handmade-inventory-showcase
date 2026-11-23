/**
 * 店舗（Shop）マスタの読み取り専用アクセス層。
 * 登録・更新・削除はhandmade-dashboardリポジトリ（/shops）の役割。
 *
 * handmade-dashboard側の「Shops」シートはA〜O列まであるが（契約条件・訪問メモ等）、
 * このアプリが必要とするのはid・shopNameだけなので、その2列のみを読む
 * （1行目はヘッダー行）:
 * A:id  B:shopName
 */
import { unstable_cache } from 'next/cache';
import { getDashboardRange } from './dashboard-sheets-client';

const DATA_RANGE = 'Shops!A2:B';

export type Shop = {
  id: string;
  shopName: string;
};

function rowToShop(row: string[]): Shop {
  const [id, shopName] = row;
  return {
    id: id ?? '',
    shopName: shopName ?? '',
  };
}

// マスタデータは更新頻度が低いため短時間キャッシュする（docs/decisions/12参照）。
export const listShops = unstable_cache(
  async (): Promise<Shop[]> => {
    const rows = await getDashboardRange(DATA_RANGE);
    return rows.filter((row) => row.some((cell) => cell)).map(rowToShop);
  },
  ['shops-repository', 'listShops'],
  { revalidate: 300 },
);
