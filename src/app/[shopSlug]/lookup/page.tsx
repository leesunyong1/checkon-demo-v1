import { Suspense } from "react";
import type { Metadata } from "next";
import { getShopMetadata } from "@/lib/shop-metadata";
import LookupClientPage from "./LookupClientPage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shopSlug: string }>;
}): Promise<Metadata> {
  const resolved = await params;
  const slug = resolved?.shopSlug || "momo-nail";
  const shop = getShopMetadata(slug);

  const title = `[${shop.name}] 내 예약 간편 조회 & 실시간 모바일 예약증`;
  const description = `${shop.name} 실시간 모바일 예약증 확인 · 예약금 계좌 안내 · 24시간 간편 일정 변경 및 취소`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://checkon.kr/${slug}/lookup`,
      siteName: "체크온 CheckOn",
      images: [
        {
          url:
            shop.imageUrl ||
            "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1200&q=80",
          width: 1200,
          height: 630,
          alt: `${shop.name} 모바일 예약증`,
        },
      ],
      locale: "ko_KR",
      type: "website",
    },
  };
}

export default async function LookupPage({
  params,
}: {
  params: Promise<{ shopSlug: string }>;
}) {
  const resolved = await params;
  const slug = resolved?.shopSlug || "momo-nail";

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] dark:bg-[#09090b] text-xs text-zinc-400">
          모바일 예약증을 불러오는 중입니다...
        </div>
      }
    >
      <LookupClientPage slug={slug} />
    </Suspense>
  );
}

