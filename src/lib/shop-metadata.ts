export interface ServerShopMetadata {
  name: string;
  slug: string;
  bio: string;
  imageUrl?: string;
  category?: string;
}

export const DEFAULT_META_SHOP: ServerShopMetadata = {
  name: "모모네일 신사본점",
  slug: "momo-nail",
  category: "네일아트",
  bio: "1:1 꼼꼼 시술을 위해 100% 예약제로 운영되며, 24시간 실시간 파트너 일정 조율을 지원합니다.",
  imageUrl:
    "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1200&q=80",
};

/**
 * Server Component 및 generateMetadata 전용 안전한 메타데이터 생성기
 * ("use client" 종속성 없음)
 */
export function getShopMetadata(slug: string): ServerShopMetadata {
  if (slug === "momo-nail") {
    return DEFAULT_META_SHOP;
  }
  return {
    ...DEFAULT_META_SHOP,
    slug,
    name: `매장 (${slug})`,
  };
}
