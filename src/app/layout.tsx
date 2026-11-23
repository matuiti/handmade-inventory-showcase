import type { Metadata } from "next";
import { Geist, Geist_Mono, Zen_Maru_Gothic } from "next/font/google";
import { demoMode } from "@/lib/demo-mode";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 見出し用の丸みのある日本語フォント（handmade-dashboardと同じ。docs/decisions/18）。
// 日本語グリフは分割配信されるため事前読み込みはしない
const zenMaruGothic = Zen_Maru_Gothic({
  variable: "--font-zen-maru",
  weight: ["500", "700"],
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: "在庫チェックアプリ",
  description: "ハンドメイド作家向け：各店舗にちゃんと商品があるかを記録・確認するアプリ",
  // iPhoneの「ホーム画面に追加」で付くアイコン下の名前（docs/decisions/27）
  appleWebApp: { title: "在庫チェック" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} ${zenMaruGothic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {demoMode && (
          <div className="bg-amber-50 px-4 py-1 text-center text-xs text-amber-800">
            デモ版：データはすべて架空です
          </div>
        )}
        {children}
      </body>
    </html>
  );
}
