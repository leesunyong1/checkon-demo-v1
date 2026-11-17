import type { Metadata, Viewport } from "next";
import { type ReactNode } from "react";
import "../styles.css";
import { Providers } from "./providers";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#10B981",
};

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "") ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
  "https://checkon-alpha.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    template: "%s | 체크온 (CheckOn)",
    default: "체크온 (CheckOn) — 24시간 실시간 예약 조율 파트너",
  },
  description:
    "고객 문의부터 실시간 예약 조건 조율까지, 24시간 잠들지 않는 대표님의 1인샵 예약 관리 파트너 CheckOn입니다. 노쇼 방지 예약금 관리와 매장 전용 예약 링크 제공.",
  applicationName: "체크온 (CheckOn)",
  authors: [{ name: "체크온 (CheckOn)", url: siteUrl }],
  creator: "체크온 (CheckOn)",
  publisher: "체크온 (CheckOn)",
  keywords: [
    "체크온",
    "CheckOn",
    "1인샵 예약관리",
    "뷰티샵 예약",
    "네일샵 예약",
    "헤어살롱 예약",
    "예약 전담 파트너",
    "실시간 예약 조율",
    "노쇼 방지",
    "예약금 자동 안내",
  ],
  openGraph: {
    title: "체크온 (CheckOn) — 24시간 실시간 예약 조율 파트너",
    description:
      "고객 문의부터 실시간 예약 조건 조율까지, 24시간 잠들지 않는 대표님의 1인샵 전담 파트너 CheckOn입니다.",
    url: siteUrl,
    siteName: "체크온 (CheckOn)",
    images: [
      {
        url: "/checkon-logo.png",
        width: 1024,
        height: 1024,
        alt: "체크온 (CheckOn) 공식 로고",
      },
    ],
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "체크온 (CheckOn) — 24시간 실시간 예약 조율 파트너",
    description:
      "고객 문의부터 실시간 예약 조건 조율까지, 24시간 잠들지 않는 대표님의 1인샵 전담 파트너 CheckOn입니다.",
    images: ["/checkon-logo.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=checkon2", sizes: "any" },
      { url: "/favicon-32x32.png?v=checkon2", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png?v=checkon2", type: "image/png", sizes: "16x16" },
      { url: "/icon.png?v=checkon2", type: "image/png", sizes: "512x512" },
    ],
    shortcut: "/favicon.ico?v=checkon2",
    apple: [{ url: "/apple-touch-icon.png?v=checkon2", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico?v=checkon2" sizes="any" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=checkon2" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=checkon2" />
        <link rel="shortcut icon" href="/favicon.ico?v=checkon2" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=checkon2" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@300;400;500;600;700&family=Manrope:wght@400;500;600;700&family=Sora:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-brand selection:text-white">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
