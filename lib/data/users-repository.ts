/**
 * ログイン許可・権限確認用。ユーザーの登録・編集・削除はダッシュボードアプリ側
 * （/users画面）の役割のため、ここでは読み取りのみを提供する。
 *
 * スプレッドシート「Users」シートの列構成（handmade-dashboardと共通。1行目はヘッダー行）:
 * A:email  B:name  C:role
 */
import { getDashboardRange } from './dashboard-sheets-client';

const DATA_RANGE = 'Users!A2:C';

export type Role = 'admin' | 'member';

export type UserRecord = {
  email: string;
  name: string;
  role: Role;
};

function rowToUser(row: string[]): UserRecord {
  const [email, name, role] = row;
  return {
    email: email ?? '',
    name: name ?? '',
    role: role === 'admin' ? 'admin' : 'member',
  };
}

export async function findUserByEmail(
  email: string,
): Promise<UserRecord | null> {
  const rows = await getDashboardRange(DATA_RANGE);
  const row = rows.find((r) => r[0] === email);
  return row ? rowToUser(row) : null;
}
