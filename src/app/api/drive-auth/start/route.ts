import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import { requireAdmin } from '@/lib/auth/require-admin';
import { requireDriveAuthSetupEnabled } from '@/lib/auth/require-drive-auth-setup-enabled';

/**
 * メモの写真をこのアプリ用のDriveフォルダへアップロードできるよう、一度だけ認可するための入口
 * （handmade-dashboardの同じルートの移植。docs/decisions/19・23）。/api/drive-auth/callback とセットで使う。
 *
 * 使い方: ENABLE_DRIVE_AUTH_SETUP=true を一時的に設定し、管理者としてログインした状態で
 * /api/drive-auth/start を開くとGoogleの同意画面に移る。同意後、callbackにrefresh tokenが
 * 表示されるので .env.local（とVercel）の GOOGLE_DRIVE_REFRESH_TOKEN に貼り付ける。
 * 終わったら ENABLE_DRIVE_AUTH_SETUP を外して塞いでおくこと。
 */
export async function GET(request: NextRequest) {
  const setupDisabled = requireDriveAuthSetupEnabled();
  if (setupDisabled) return setupDisabled;

  const denied = await requireAdmin();
  if (denied) return denied;

  const clientId = process.env.AUTH_GOOGLE_ID;
  if (!clientId) {
    return NextResponse.json(
      { ok: false, message: '環境変数 AUTH_GOOGLE_ID が設定されていません。' },
      { status: 500 },
    );
  }

  const redirectUri = new URL('/api/drive-auth/callback', request.url).toString();
  const oauth2Client = new google.auth.OAuth2(clientId, undefined, redirectUri);

  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent', // 毎回refresh tokenを発行させるため必須
    scope: ['https://www.googleapis.com/auth/drive'],
  });

  return NextResponse.redirect(url);
}
