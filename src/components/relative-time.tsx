/**
 * ISO 8601文字列を「3分前」のような相対時刻表示にする。
 * 対象ページはforce-dynamicで毎回サーバー再描画されるため、サーバー
 * コンポーネントのままレンダー時に計算すればよく、クライアント化は不要。
 */
function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffSec = Math.round(diffMs / 1000);

  if (diffSec < 60) return 'たった今';

  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}分前`;

  const diffHour = Math.round(diffMin / 60);
  if (diffHour < 24) return `${diffHour}時間前`;

  const diffDay = Math.round(diffHour / 24);
  if (diffDay < 30) return `${diffDay}日前`;

  const diffMonth = Math.round(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth}ヶ月前`;

  const diffYear = Math.round(diffMonth / 12);
  return `${diffYear}年前`;
}

export function RelativeTime({ iso }: { iso: string }) {
  return <time dateTime={iso}>{formatRelative(iso)}</time>;
}
