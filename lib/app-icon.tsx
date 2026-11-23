import { ImageResponse } from 'next/og';

/**
 * ホーム画面・タブ用のアイコン画像（仮デザイン。docs/decisions/27）。
 * パステルピンクの背景に、お店カードに見立てた白いカードを置き、
 * 残量の色の粒（多い＝緑・少ない＝黄・在庫切れ＝赤。stock-level-dots.tsxと同じ色）を並べる。
 * 正式な画像素材が届いたら、この関数の中身（またはファイル規約の画像）を差し替える。
 *
 * 絵柄はAndroidのマスカブルアイコンの安全領域（中央80%の円）に収まるよう、中央寄せにしている。
 */
export function renderAppIcon(size: number) {
  const u = size / 100;
  const rows = [
    { dot: '#6cc073', border: 'none', bar: 34 },
    { dot: '#ffd166', border: 'none', bar: 26 },
    // Tailwindのred-500（oklch(63.7% 0.237 25.331)）をsRGBにしたもの
    { dot: '#fb2c36', border: 'none', bar: 30 },
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#ffe4eb',
        }}
      >
        <div
          style={{
            width: 56 * u,
            height: 56 * u,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 7 * u,
            padding: `0 ${9 * u}px`,
            background: '#ffffff',
            borderRadius: 12 * u,
            border: `${2.5 * u}px solid #ff8fa3`,
          }}
        >
          {rows.map((row, i) => (
            <div
              key={i}
              style={{ display: 'flex', alignItems: 'center', gap: 5 * u }}
            >
              <div
                style={{
                  width: 9 * u,
                  height: 9 * u,
                  borderRadius: 9999,
                  background: row.dot,
                  border: row.border,
                }}
              />
              <div
                style={{
                  width: row.bar * u,
                  height: 4 * u,
                  borderRadius: 9999,
                  background: '#ebe4e0',
                }}
              />
            </div>
          ))}
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
