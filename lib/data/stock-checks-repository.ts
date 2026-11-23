/**
 * 在庫チェックの記録（StockCheck）のデータアクセス層（2026/09/29追加、docs/decisions/19参照）。
 *
 * 「在庫を記録する」画面の1回の保存＝1件のStockCheck。1件は1つの店に対する記録で、
 * 0〜複数のアイテムのざっくり残量（StockCheckItem）と、メモ・画像を持つ。
 * 親子2シートに分けて保存する（handmade-dashboardのEvents／EventImagesと同じ1:多の構成）。
 *
 * スプレッドシート「StockChecks」シート（このアプリ専用、読み書き。1行目はヘッダー行）:
 * A:id  B:shopId  C:memo  D:imageUrls  E:createdAt  F:createdBy  G:canceledAt  H:canceledBy
 *   - imageUrlsはGoogle Driveの公開URLを改行区切りで並べたもの（未添付は空欄）
 *   - canceledAt/canceledByは取り消し用（旧ItemStockLogsと同じ「取り消し＆再入力」方式を
 *     新仕様でも使えるよう、列だけ先に用意しておく。docs/decisions/14参照）
 *
 * スプレッドシート「StockCheckItems」シート（同上）:
 * A:checkId  B:itemId  C:level  D:canceledAt  E:canceledBy
 *   - levelはlib/domain/stock-level.tsのコード（plenty/low/none）
 *   - canceledAt/canceledByは、1アイテムの記録だけを取り消す用（docs/decisions/26）。
 *     D・E列はあとから足したので、既存のシートでは最初の取り消し時に見出しを書く
 *
 * どちらのシートも、初回の保存時に無ければ自動で作成する。
 * 旧仕様のItemStockLogs・MaterialStockLogsシートとは別物で、そちらは読み書きしない。
 */
import {
  getRange,
  appendRow,
  appendRows,
  setRange,
  ensureSheet,
} from './inventory-sheets-client';
import { isStockLevel, type StockLevel } from '@/lib/domain/stock-level';

const CHECKS_SHEET = 'StockChecks';
const CHECKS_HEADERS = [
  'id',
  'shopId',
  'memo',
  'imageUrls',
  'createdAt',
  'createdBy',
  'canceledAt',
  'canceledBy',
];
const CHECKS_RANGE = `${CHECKS_SHEET}!A2:H`;

const ITEMS_SHEET = 'StockCheckItems';
const ITEMS_HEADERS = ['checkId', 'itemId', 'level', 'canceledAt', 'canceledBy'];
const ITEMS_RANGE = `${ITEMS_SHEET}!A2:E`;

export type StockCheckItem = {
  itemId: string;
  level: StockLevel;
};

export type StockCheck = {
  id: string;
  shopId: string;
  memo: string;
  imageUrls: string[];
  items: StockCheckItem[]; // 記録画面で選んだ順。1アイテムだけ取り消したものは含めない
  createdAt: string; // ISO 8601文字列。サーバー側で採番
  createdBy: string; // 記録した人のメールアドレス
  canceledAt: string | null; // 取り消された日時（ISO 8601）。未取り消しはnull
  canceledBy: string | null; // 取り消した人のメールアドレス
};

export type StockCheckInput = {
  shopId: string;
  memo: string;
  imageUrls: string[];
  items: StockCheckItem[];
  createdBy: string;
};

function parseImageUrls(cell: string | undefined): string[] {
  return (cell ?? '')
    .split('\n')
    .map((url) => url.trim())
    .filter((url) => url);
}

/**
 * 全件を新しい順に取得する（取り消し済みも含む。表示するかは呼び出し側で決める）。
 * シートが未作成、またはヘッダーしかない場合は空配列を返す。
 *
 * 親（StockChecks）に行が無い子（StockCheckItems）の行は無視する。保存は子→親の順に
 * 書くので、途中で失敗して子だけ残った記録は、履歴には出てこない（createStockCheck参照）。
 * 1アイテムだけ取り消した子の行（canceledAtあり）も、最初から無かったものとして扱う。
 */
export async function listStockChecks(): Promise<StockCheck[]> {
  const [checkRows, itemRows] = await Promise.all([
    getRange(CHECKS_RANGE),
    getRange(ITEMS_RANGE),
  ]);

  const itemsByCheckId = new Map<string, StockCheckItem[]>();
  for (const [checkId, itemId, level, canceledAt] of itemRows) {
    if (!checkId || !itemId || !isStockLevel(level ?? '')) continue;
    if (canceledAt) continue;
    const items = itemsByCheckId.get(checkId) ?? [];
    items.push({ itemId, level: level as StockLevel });
    itemsByCheckId.set(checkId, items);
  }

  return checkRows
    .filter((row) => row[0])
    .map((row) => {
      const [
        id,
        shopId,
        memo,
        imageUrls,
        createdAt,
        createdBy,
        canceledAt,
        canceledBy,
      ] = row;
      return {
        id,
        shopId: shopId ?? '',
        memo: memo ?? '',
        imageUrls: parseImageUrls(imageUrls),
        items: itemsByCheckId.get(id) ?? [],
        createdAt: createdAt ?? '',
        createdBy: createdBy ?? '',
        canceledAt: canceledAt || null,
        canceledBy: canceledBy || null,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * 入力値の最低限のチェック。店は必須、アイテム・メモ・画像のうち少なくとも1つは必要
 * （「店長さんに次回の納品を頼まれた」のようなメモだけの記録も残せるようにする）。
 */
function validateInput(input: StockCheckInput): void {
  if (!input.shopId) {
    throw new Error('店を選んでください。');
  }
  const itemIds = input.items.map((item) => item.itemId);
  if (new Set(itemIds).size !== itemIds.length) {
    throw new Error('同じアイテムが2回選ばれています。');
  }
  if (input.items.some((item) => !isStockLevel(item.level))) {
    throw new Error('残量の選び方が正しくありません。');
  }
  if (
    input.items.length === 0 &&
    !input.memo.trim() &&
    input.imageUrls.length === 0
  ) {
    throw new Error('アイテムの残量・メモ・画像のどれかを入力してください。');
  }
}

/**
 * 記録を1件保存する。idはcrypto.randomUUID()、createdAtはサーバー側の現在時刻で採番する。
 *
 * 子（StockCheckItems）→親（StockChecks）の順に書く。親の行があって初めて履歴に出るため、
 * 子を書いた後に失敗しても「アイテムが欠けた記録」が履歴に出ることはない（残った子の行は
 * listStockChecksで無視される）。
 */
export async function createStockCheck(
  input: StockCheckInput,
): Promise<StockCheck> {
  validateInput(input);
  await Promise.all([
    ensureSheet(CHECKS_SHEET, CHECKS_HEADERS),
    ensureSheet(ITEMS_SHEET, ITEMS_HEADERS),
  ]);

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const memo = input.memo.trim();

  if (input.items.length > 0) {
    await appendRows(
      ITEMS_RANGE,
      input.items.map((item) => [id, item.itemId, item.level, '', '']),
    );
  }
  await appendRow(CHECKS_RANGE, [
    id,
    input.shopId,
    memo,
    input.imageUrls.join('\n'),
    createdAt,
    input.createdBy,
    '',
    '',
  ]);

  return {
    id,
    shopId: input.shopId,
    memo,
    imageUrls: input.imageUrls,
    items: input.items,
    createdAt,
    createdBy: input.createdBy,
    canceledAt: null,
    canceledBy: null,
  };
}

/**
 * 記録のメモと写真だけを書き換える（お店ページのメモ履歴の「編集」「削除」、docs/decisions/24）。
 * 残量（StockCheckItems）・日時・記録した人は変えない。該当idが見つからなければエラー。
 */
export async function updateStockCheckMemo(
  id: string,
  memo: string,
  imageUrls: string[],
): Promise<void> {
  const rows = await getRange(CHECKS_RANGE);
  const rowIndex = rows.findIndex((row) => row[0] === id);
  if (rowIndex === -1) {
    throw new Error('記録が見つかりません。');
  }
  const sheetRow = rowIndex + 2; // ヘッダー行(1行目)+ CHECKS_RANGEがA2始まりの分のオフセット
  await setRange(`${CHECKS_SHEET}!C${sheetRow}:D${sheetRow}`, [
    [memo.trim(), imageUrls.join('\n')],
  ]);
}

/**
 * 記録を1件取り消す（行は消さず、canceledAt/canceledByを立てるだけ。docs/decisions/14と同じ方式）。
 * 該当idが見つからない場合は何もしない。
 */
export async function cancelStockCheck(
  id: string,
  canceledBy: string,
): Promise<void> {
  const rows = await getRange(CHECKS_RANGE);
  const rowIndex = rows.findIndex((row) => row[0] === id);
  if (rowIndex === -1) return;

  const sheetRow = rowIndex + 2; // ヘッダー行(1行目)+ CHECKS_RANGEがA2始まりの分のオフセット
  const canceledAt = new Date().toISOString();
  await setRange(`${CHECKS_SHEET}!G${sheetRow}:H${sheetRow}`, [
    [canceledAt, canceledBy],
  ]);
}

/**
 * 記録の中の1アイテムの残量だけを取り消す（お店ページの「今の在庫」のタイルから、docs/decisions/26）。
 * 子の行のcanceledAt/canceledByを立てるだけで、行は消さない。該当の行が無ければエラー。
 * 同じ記録で同じアイテムは1回しか選べない（validateInput）ので、checkId＋itemIdで行が決まる。
 */
export async function cancelStockCheckItem(
  checkId: string,
  itemId: string,
  canceledBy: string,
): Promise<void> {
  const rows = await getRange(ITEMS_RANGE);
  const rowIndex = rows.findIndex(
    (row) => row[0] === checkId && row[1] === itemId && !row[3],
  );
  if (rowIndex === -1) {
    throw new Error('記録が見つかりません。');
  }
  const sheetRow = rowIndex + 2; // ヘッダー行(1行目)+ ITEMS_RANGEがA2始まりの分のオフセット
  const canceledAt = new Date().toISOString();
  await Promise.all([
    // D・E列はあとから足したので、既存のシートにも見出しを書いておく（何度書いても同じ）
    setRange(`${ITEMS_SHEET}!D1:E1`, [ITEMS_HEADERS.slice(3)]),
    setRange(`${ITEMS_SHEET}!D${sheetRow}:E${sheetRow}`, [
      [canceledAt, canceledBy],
    ]),
  ]);
}
