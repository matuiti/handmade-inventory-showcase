import { NextResponse } from 'next/server';
import { demoMode } from '@/lib/demo-mode';

/**
 * Drive OAuthの一度きりの認可用エンドポイント（/api/drive-auth/start・/callback）専用のガード。
 * handmade-dashboardの同名ファイルと同じ（同リポジトリ docs/decisions/25・26）。
 * 初回セットアップ後は塞いでおき、本番移行時など再度必要になったときだけ
 * 環境変数 ENABLE_DRIVE_AUTH_SETUP=true を一時的に設定して使う。作業後は必ず外すこと。
 */
export function requireDriveAuthSetupEnabled(): NextResponse | null {
  // デモ環境ではDriveを使わないため、設定にかかわらず常に塞ぐ
  if (demoMode || process.env.ENABLE_DRIVE_AUTH_SETUP !== 'true') {
    return NextResponse.json(
      {
        ok: false,
        message:
          'このエンドポイントは現在無効化されています。再度有効化する場合は ENABLE_DRIVE_AUTH_SETUP=true を一時的に設定してください。',
      },
      { status: 404 },
    );
  }
  return null;
}
