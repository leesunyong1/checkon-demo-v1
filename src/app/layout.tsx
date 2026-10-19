import type { Metadata, Viewport } from "next";
import { type ReactNode } from "react";
import "../styles.css";
import { Providers } from "./providers";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    template: "%s — CheckOn",
    default: "CheckOn — 예약이 필요한 모든 순간, 체크온",
  },
  description:
    "고객 문의부터 예약 조건 조율까지, 사장님의 전문 파트너 CheckOn입니다. 1인샵을 위한 스마트 예약 관리 솔루션.",
  openGraph: {
    title: "CheckOn — 예약이 필요한 모든 순간, 체크온",
    description: "고객 문의부터 예약 조건 조율까지, 사장님의 전문 파트너 CheckOn입니다.",
    type: "website",
    locale: "ko_KR",
    siteName: "CheckOn",
  },
  twitter: {
    card: "summary_large_image",
    title: "CheckOn — 예약이 필요한 모든 순간, 체크온",
    description: "고객 문의부터 예약 조건 조율까지, 사장님의 전문 파트너 CheckOn입니다.",
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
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
