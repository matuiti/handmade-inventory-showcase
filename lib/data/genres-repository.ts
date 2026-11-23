/**
 * 商品ジャンル（Genre）マスタの読み取り専用アクセス層（2026/09/29追加）。
 * 登録・更新・削除・並べ替えはhandmade-dashboardリポジトリ（商品ページ）の役割
 * （handmade-dashboard側docs/decisions/43参照）。
 *
 * 「在庫を記録する」画面のアイテム選択を、ジャンル別のタイルに分けるために使う
 * （docs/decisions/17参照）。商品側はItemsシートのF列（genreId）でこのidを参照する。
 *
 * スプレッドシート「Genres」シートの列構成（handmade-dashboardと共通。1行目はヘッダー行）:
 * A:id  B:name  C:imageUrl
 *
 * 並び順の列は持たず、シート上の行の順番＝タイルの並び順。このアプリでも並べ替えずにそのまま使う。
 * imageUrlはタイル背景画像（Google Driveの公開URL。未設定は空文字）。
 */
import { unstable_cache } from 'next/cache';
import { getDashboardRange } from './dashboard-sheets-client';

const DATA_RANGE = 'Genres!A2:C';

export type Genre = {
  id: string;
  name: string;
  imageUrl: string;
};

function rowToGenre(row: string[]): Genre {
  const [id, name, imageUrl] = row;
  return { id: id ?? '', name: name ?? '', imageUrl: imageUrl ?? '' };
}

// マスタデータは更新頻度が低いため短時間キャッシュする（docs/decisions/12参照）。
export const listGenres = unstable_cache(
  async (): Promise<Genre[]> => {
    const rows = await getDashboardRange(DATA_RANGE);
    return rows.filter((row) => row.some((cell) => cell)).map(rowToGenre);
  },
  ['genres-repository', 'listGenres'],
  { revalidate: 300 },
);
