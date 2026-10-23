import type { Metadata } from "next";
import ShopCustomerPageClient from "./ShopCustomerPageClient";
import { getShopMetadata } from "@/lib/shop-metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shopSlug: string }>;
}): Promise<Metadata> {
  const resolved = await params;
  const slug = resolved?.shopSlug || "momo-nail";
  const shop = getShopMetadata(slug);

  const title = `[${shop.name}] 24시간 실시간 AI 예약하기`;
  const description = `${shop.name} 실시간 AI 예약 도우미 · ${shop.bio || "1:1 맞춤 예약제로 대표님이 직접 정성을 다해 시술합니다."} · 24시간 간편 일정 조율`;
  const pageUrl = `https://checkon.kr/${slug}`;
  const imageUrl =
    shop.imageUrl ||
    "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1200&q=80";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: pageUrl,
      siteName: "체크온 CheckOn",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `${shop.name} 대표 이미지`,
        },
      ],
      locale: "ko_KR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function ShopSlugPage({
  params,
}: {
  params: Promise<{ shopSlug: string }>;
}) {
  const resolved = await params;
  const slug = resolved?.shopSlug || "momo-nail";
  return <ShopCustomerPageClient slug={slug} />;
}
