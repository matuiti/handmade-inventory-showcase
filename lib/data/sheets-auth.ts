/**
 * このアプリ専用のサービスアカウント認証（Googleスプレッドシート用）。
 *
 * この1つのサービスアカウントで、2つの異なるスプレッドシートにアクセスする：
 * - ダッシュボード側のスプレッドシート（商品・材料・仕入先・ユーザーのマスタデータ）
 *   → 閲覧者(Viewer)として共有される想定。読み取り専用。
 * - このアプリ専用の新しいスプレッドシート（作った/納品/持ち帰る等のログ）
 *   → 編集者(Editor)として共有される想定。読み書き両方。
 *
 * 「ダッシュボード側は読み取り専用」という境界は、Google側の共有設定（Viewerのみ）で
 * 強制される。加えて、このリポジトリのコード上も
 * dashboard-sheets-client.ts は getRange のみを公開し、書き込み関数を一切持たせない
 * ことで二重に守っている（詳細は handmade-dashboard リポジトリの
 * docs/decisions/28-inventory-app-item-material-recording-design.md 参照）。
 */
import { google, sheets_v4 } from 'googleapis';

let cachedClient: sheets_v4.Sheets | null = null;

export function getSheetsClient(): sheets_v4.Sheets {
  if (cachedClient) return cachedClient;

  const clientEmail = process.env.GOOGLE_SHEETS_CLIENT_EMAIL;
  // .env の中で改行が \n という文字列として保存されるため、実際の改行に戻す
  const privateKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY?.replace(
    /\\n/g,
    '\n',
  );

  if (!clientEmail || !privateKey) {
    throw new Error(
      '環境変数 GOOGLE_SHEETS_CLIENT_EMAIL / GOOGLE_SHEETS_PRIVATE_KEY が設定されていません。.env.local を確認してください。',
    );
  }

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  cachedClient = google.sheets({ version: 'v4', auth });
  return cachedClient;
}
