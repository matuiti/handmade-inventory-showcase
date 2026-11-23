/**
 * Google Driveへの画像アップロード（記録のメモに添付する写真）を一手に引き受ける層。
 * handmade-dashboardの lib/data/drive-client.ts と同じ方式（docs/decisions/19・23）。
 *
 * 認証方式: サービスアカウントではなくOAuth（refresh token）。サービスアカウントには
 * 保存容量がなく、個人の無料Googleアカウントのドライブに書き込めないため
 * （handmade-dashboardの docs/decisions/23）。ログインと同じOAuthクライアント
 * （AUTH_GOOGLE_ID/SECRET）で一度だけ認可し、発行されたrefresh tokenを使う
 * （認可フローは src/app/api/drive-auth/ を参照）。
 * 認可情報・保存先フォルダはダッシュボードとは別にこのアプリ用に用意する
 * （片方の設定変更がもう片方に波及しないようにするため）。
 *
 * デモ環境（DEMO_MODE=true）ではDriveに接続しない。アップロードはエラーで断り、削除は何もしない。
 */
import { Readable } from 'stream';
import { google, drive_v3 } from 'googleapis';
import { demoMode } from '@/lib/demo-mode';

let cachedClient: drive_v3.Drive | null = null;

function getDriveClient(): drive_v3.Drive {
  if (cachedClient) return cachedClient;

  const clientId = process.env.AUTH_GOOGLE_ID;
  const clientSecret = process.env.AUTH_GOOGLE_SECRET;
  const refreshToken = process.env.GOOGLE_DRIVE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      '環境変数 AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET / GOOGLE_DRIVE_REFRESH_TOKEN が設定されていません。/api/drive-auth/start から一度だけ認可してください。',
    );
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  cachedClient = google.drive({ version: 'v3', auth: oauth2Client });
  return cachedClient;
}

function getFolderId(): string {
  const id = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!id) {
    throw new Error(
      '環境変数 GOOGLE_DRIVE_FOLDER_ID が設定されていません。.env.local を確認してください。',
    );
  }
  return id;
}

// ブラウザ側で長辺1600pxのJPEGに縮小してから送る前提なので、通常は1MBもない。
// 縮小に失敗した元画像がそのまま届いた場合の上限
export const MAX_MEMO_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

const PUBLIC_URL_PREFIX = 'https://lh3.googleusercontent.com/d/';

/**
 * 画像をDriveの保存先フォルダにアップロードし、<img>で直接表示できる公開URLを返す。
 * アップロード後、ファイルを「リンクを知っている全員が閲覧可」にする。
 * 店頭の棚の写真という性質上、公開URLでよい前提（docs/decisions/19）。
 */
export async function uploadMemoImage(
  fileName: string,
  mimeType: string,
  buffer: Buffer,
): Promise<string> {
  if (demoMode) {
    throw new Error(
      'デモ環境では写真をアップロードできません。写真を外して保存してください。',
    );
  }
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    throw new Error(
      '画像ファイル（png / jpeg / webp / gif）のみアップロードできます。',
    );
  }
  if (buffer.byteLength > MAX_MEMO_IMAGE_BYTES) {
    throw new Error('画像サイズは5MB以下にしてください。');
  }

  const drive = getDriveClient();

  const res = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [getFolderId()],
    },
    media: {
      mimeType,
      body: Readable.from(buffer),
    },
    fields: 'id',
  });

  const fileId = res.data.id;
  if (!fileId) {
    throw new Error('Google Driveへのアップロードに失敗しました。');
  }

  await drive.permissions.create({
    fileId,
    requestBody: { role: 'reader', type: 'anyone' },
  });

  return `${PUBLIC_URL_PREFIX}${fileId}`;
}

/** uploadMemoImageが返す形のURLか（記録の保存時に、任意のURLを書き込ませないための確認） */
export function isMemoImageUrl(url: string): boolean {
  return /^https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]+$/.test(url);
}

/**
 * 写真はアップロードできたのに記録の保存に失敗したとき、宙に浮いた公開ファイルを消す。
 * URLはブラウザから届くので、保存先フォルダの中のファイルでなければ消さない
 * （Driveの認可はドライブ全体に効くため、他のファイルを指定されても消さないように）。
 * ベストエフォート：失敗しても呼び出し元のエラー表示を邪魔しないよう、警告ログだけ出す。
 */
export async function deleteMemoImages(urls: string[]): Promise<void> {
  if (demoMode) return;
  await Promise.all(
    urls.map(async (url) => {
      if (!isMemoImageUrl(url)) return;
      const fileId = url.slice(PUBLIC_URL_PREFIX.length);
      try {
        const drive = getDriveClient();
        const file = await drive.files.get({ fileId, fields: 'parents' });
        if (!file.data.parents?.includes(getFolderId())) return;
        await drive.files.delete({ fileId });
      } catch (error) {
        console.warn(
          `[drive-client] 画像の削除に失敗しました（fileId=${fileId}）:`,
          error,
        );
      }
    }),
  );
}
