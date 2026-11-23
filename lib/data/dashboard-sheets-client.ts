/**
 * handmade-dashboardリポジトリのスプレッドシート（商品・材料・仕入先・ユーザーの
 * マスタデータ）への読み取り専用アクセス層。
 *
 * このファイルは意図的に getRange のみを公開し、appendRow/setRange/clearRange の
 * ような書き込み関数を一切持たない。マスタデータの登録・更新・削除はダッシュボード
 * アプリ側の役割であり、このアプリからは触らない、という境界をコード上でも表現する
 * ため（Google側の共有設定＝Viewerのみ、と合わせた二重の防御）。
 *
 * 詳細: handmade-dashboardリポジトリの
 * docs/decisions/27-inventory-management-app-terminology-and-priority-shift.md
 * docs/decisions/28-inventory-app-item-material-recording-design.md
 */
import { getSheetsClient } from './sheets-auth';
import { demoMode } from '@/lib/demo-mode';
import { createMemorySheets } from './demo/memory-sheets';
import { createDashboardSeedSheets } from './demo/seed';

// デモ環境（DEMO_MODE=true）では、Googleに接続せずメモリ上の架空データを読む
const demoDashboardSheets = createMemorySheets(
  createDashboardSeedSheets,
  'デモ用データ（ダッシュボード側・メモリ上）',
);

function getDashboardSpreadsheetId(): string {
  const id = process.env.DASHBOARD_SPREADSHEET_ID;
  if (!id) {
    throw new Error(
      '環境変数 DASHBOARD_SPREADSHEET_ID が設定されていません。.env.local を確認してください（handmade-dashboardのスプレッドシートID）。',
    );
  }
  return id;
}

/**
 * ダッシュボード側スプレッドシートの指定範囲を読み取る。
 * シート未作成時は「範囲を解析できない」エラーを空配列にフォールバックする
 * （handmade-dashboard の sheets-client.ts と同じ挙動）。
 */
export async function getDashboardRange(range: string): Promise<string[][]> {
  if (demoMode) return demoDashboardSheets.getRange(range);
  const sheets = getSheetsClient();
  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: getDashboardSpreadsheetId(),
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
