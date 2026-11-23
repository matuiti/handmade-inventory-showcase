/**
 * このアプリ専用の新しいスプレッドシート（作った/納品/持ち帰る等のログ）への
 * 読み書きアクセス層。handmade-dashboardリポジトリの lib/data/sheets-client.ts と
 * 同じ形の薄いプリミティブを提供する（詳細はそちらのファイルコメント参照）。
 *
 * デモ環境（DEMO_MODE=true）では、各関数がGoogleに接続せず lib/data/demo/memory-sheets.ts の
 * メモリ上の架空データを読み書きする。
 */
import { getSheetsClient } from './sheets-auth';
import { demoMode } from '@/lib/demo-mode';
import { createMemorySheets } from './demo/memory-sheets';
import { createInventorySeedSheets } from './demo/seed';

const memorySheets = createMemorySheets(
  createInventorySeedSheets,
  'デモ用データ（在庫チェック側・メモリ上）',
);

function getInventorySpreadsheetId(): string {
  const id = process.env.INVENTORY_SPREADSHEET_ID;
  if (!id) {
    throw new Error(
      '環境変数 INVENTORY_SPREADSHEET_ID が設定されていません。.env.local を確認してください（このアプリ専用の新しいスプレッドシートID）。',
    );
  }
  return id;
}

export async function getRange(range: string): Promise<string[][]> {
  if (demoMode) return memorySheets.getRange(range);
  const sheets = getSheetsClient();
  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: getInventorySpreadsheetId(),
      range,
    });
    return (res.data.values as string[][]) ?? [];
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('Unable to parse range')
    ) {
      return [];
    }
    throw error;
  }
}

export async function appendRow(
  range: string,
  row: (string | number)[],
): Promise<void> {
  if (demoMode) return memorySheets.appendRow(range, row);
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: getInventorySpreadsheetId(),
    range,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [row] },
  });
}

/**
 * 複数行を1回のAPI呼び出しでまとめて追記する。material-stock-logs-repository.tsの
 * usedInProduction一括記録のように、N回のappendRow呼び出しに分けると途中失敗時の
 * ズレの窓が広がってしまうケースで使う（docs/decisions/05参照）。
 */
export async function appendRows(
  range: string,
  rows: (string | number)[][],
): Promise<void> {
  if (demoMode) return memorySheets.appendRows(range, rows);
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: getInventorySpreadsheetId(),
    range,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: rows },
  });
}

export async function setRange(
  range: string,
  values: (string | number)[][],
): Promise<void> {
  if (demoMode) return memorySheets.setRange(range, values);
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getInventorySpreadsheetId(),
    range,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values },
  });
}

export async function clearRange(range: string): Promise<void> {
  if (demoMode) return memorySheets.clearRange(range);
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.clear({
    spreadsheetId: getInventorySpreadsheetId(),
    range,
  });
}

/**
 * シートが無ければ作成し、1行目にヘッダーを書く（既にあれば何もしない）。
 * handmade-dashboardのsheets-client.tsのensureSheetと同じ。新しいシートを手作業で
 * 用意しなくても、初回の書き込み時に自動で作られるようにするために使う。
 */
export async function ensureSheet(
  sheetName: string,
  headers: string[],
): Promise<void> {
  if (demoMode) return memorySheets.ensureSheet(sheetName, headers);
  const { sheetNames } = await getSpreadsheetMeta();
  if (sheetNames.includes(sheetName)) return;

  const sheets = getSheetsClient();
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: getInventorySpreadsheetId(),
    requestBody: {
      requests: [{ addSheet: { properties: { title: sheetName } } }],
    },
  });
  await setRange(`${sheetName}!A1`, [headers]);
}

/**
 * 接続確認用：スプレッドシートのタイトルとシート名一覧を取得する。
 */
export async function getSpreadsheetMeta(): Promise<{
  title: string;
  sheetNames: string[];
}> {
  if (demoMode) return memorySheets.getSpreadsheetMeta();
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.get({
    spreadsheetId: getInventorySpreadsheetId(),
  });
  return {
    title: res.data.properties?.title ?? '(タイトル不明)',
    sheetNames: (res.data.sheets ?? []).map(
      (s) => s.properties?.title ?? '(無題)',
    ),
  };
}
