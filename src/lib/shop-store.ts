"use client";

import { useState, useEffect, useCallback } from "react";

export interface ShopMenuItem {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
  description: string;
}

export interface ShopProfile {
  id: string;
  name: string; // 매장 상호명 (예: 모모네일 신사본점)
  slug: string; // 고유 예약 링크 슬러그 (예: momo-nail -> checkon.kr/momo-nail)
  category: string; // 업종 (예: 프리미엄 네일샵, 1인 헤어살롱 등)
  phone: string; // 대표 연락처
  address: string; // 매장 상세 주소
  hours: string; // 운영 시간 안내
  breakTime?: string; // 브레이크 타임
  closedDays: string[]; // 정기 휴무 요일 (예: ["일"])
  bio: string; // 매장 한 줄 소개
  imageUrl?: string; // 대표 이미지 URL
  instagram?: string; // 인스타그램 계정 (@...)
  menuItems: ShopMenuItem[]; // 시술 메뉴 & 가격표
  isRegistered?: boolean; // 매장 정식 등록 여부
  updatedAt?: string;
}

export const DEFAULT_MENU_ITEMS: ShopMenuItem[] = [
  {
    id: "m-1",
    name: "기본 젤네일 (원톤)",
    price: 50000,
    durationMinutes: 60,
    description: "컬러 2회 도포 + 큐티클 오버레이 케어 포함",
  },
  {
    id: "m-2",
    name: "이달의 아트",
    price: 70000,
    durationMinutes: 90,
    description: "시즌 맞춤 디자인 아트 10종 중 택1",
  },
  {
    id: "m-3",
    name: "프렌치 / 그라데이션",
    price: 65000,
    durationMinutes: 80,
    description: "깔끔하고 세련된 프렌치 또는 그러데이션",
  },
  {
    id: "m-4",
    name: "기본 네일 케어",
    price: 30000,
    durationMinutes: 40,
    description: "쉐입 정리 + 큐티클 제거 + 프리미엄 영양제",
  },
];

export const CATEGORY_MENU_PRESETS: Record<string, ShopMenuItem[]> = {
  "네일아트": [
    { id: "p-n1", name: "기본 젤네일 (원톤)", price: 50000, durationMinutes: 60, description: "컬러 2회 + 기본 케어" },
    { id: "p-n2", name: "이달의 아트", price: 70000, durationMinutes: 90, description: "시즌 맞춤 트렌디 아트 10종 택1" },
    { id: "p-n3", name: "타샵 쏙오프 (젤 제거)", price: 15000, durationMinutes: 30, description: "손톱 손상 최소화 프리미엄 쏙오프" },
    { id: "p-n4", name: "프리미엄 네일 케어", price: 30000, durationMinutes: 40, description: "큐티클 정리 + 쉐입 + 단백질 영양제" },
  ],
  "헤어살롱": [
    { id: "p-h1", name: "디자인 컷 (샴푸 포함)", price: 35000, durationMinutes: 50, description: "얼굴형 맞춤 퍼스널 디자인 커트" },
    { id: "p-h2", name: "시그니처 열펌 (셋팅/디지털)", price: 140000, durationMinutes: 150, description: "손상 최소화 수분 탄력 펌" },
    { id: "p-h3", name: "트렌드 컬러 & 염색", price: 95000, durationMinutes: 100, description: "밀크브라운/애쉬 톤다운 퍼스널 컬러" },
    { id: "p-h4", name: "모발 집중 클리닉 (5단계)", price: 70000, durationMinutes: 60, description: "유수분 밸런스 복구 케어" },
  ],
  "에스테틱 / 피부": [
    { id: "p-a1", name: "물광 수분 리프팅 케어", price: 80000, durationMinutes: 70, description: "초음파 수분 침투 + 진정 모델링 팩" },
    { id: "p-a2", name: "윤곽 밸런스 페이스 관리", price: 110000, durationMinutes: 90, description: "비대칭 완화 및 붓기 제거 집중 케어" },
    { id: "p-a3", name: "모공 청정 아쿠아필", price: 65000, durationMinutes: 50, description: "피지 및 각질 딥클렌징 솔루션" },
  ],
  "속눈썹 & 왁싱": [
    { id: "p-l1", name: "노글루 수분 영양 펌", price: 40000, durationMinutes: 50, description: "눈매 맞춤 컬링 + 케라틴 영양" },
    { id: "p-l2", name: "플랫모 속눈썹 연장 (100%)", price: 60000, durationMinutes: 70, description: "가볍고 이물감 없는 프리미엄 모" },
    { id: "p-l3", name: "브로우 디자인 왁싱", price: 30000, durationMinutes: 30, description: "황금비율 맞춤 눈썹 라인 정리" },
  ],
  "바버샵": [
    { id: "p-b1", name: "바버 시그니처 컷 & 스타일링", price: 45000, durationMinutes: 60, description: "페이드 컷 + 라인 쉐이빙 + 포마드" },
    { id: "p-b2", name: "정통 핫타월 웻 쉐이빙", price: 35000, durationMinutes: 40, description: "스팀 타월 + 프리미엄 면도" },
    { id: "p-b3", name: "사이드 다운펌 + 컷", price: 75000, durationMinutes: 80, description: "뜨는 옆머리 밀착 다운펌" },
  ],
};

export const SAMPLE_STORE_IMAGES = [
  {
    id: "img-nail-1",
    label: "화이트 감성 네일샵",
    url: "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "img-hair-1",
    label: "모던 헤어살롱",
    url: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "img-aesthetic-1",
    label: "프라이빗 에스테틱",
    url: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "img-barber-1",
    label: "클래식 바버샵",
    url: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80",
  },
];

export const DEFAULT_SHOP_PROFILE: ShopProfile = {
  id: "shop-default",
  name: "모모네일 신사본점",
  slug: "momo-nail",
  category: "네일아트",
  phone: "02-540-1234",
  address: "서울 강남구 신사동 540-1 2층 (신사역 8번 출구 도보 3분)",
  hours: "10:00 ~ 20:00 (마지막 시술 18:30)",
  breakTime: "13:00 ~ 14:00",
  closedDays: ["일"],
  bio: "1:1 꼼꼼 시술을 위해 100% 예약제로 운영되며, 예약 슬롯 단위로 조율됩니다.",
  imageUrl: SAMPLE_STORE_IMAGES[0]?.url,
  instagram: "@momo_nail_official",
  menuItems: DEFAULT_MENU_ITEMS,
  isRegistered: true,
  updatedAt: new Date().toISOString(),
};

const STORAGE_KEY = "checkon_shop_profile";
const ALL_SHOPS_KEY = "checkon_all_shops";
const RESERVATIONS_KEY = "checkon_customer_reservations";
const EVENT_KEY = "checkon_shop_updated";
export const RESERVATIONS_EVENT = "checkon_reservations_updated";

/**
 * 로컬 스토리지에서 매장 프로필 불러오기 (SSR 안전)
 */
export function getStoredShopProfile(): ShopProfile {
  if (typeof window === "undefined") return DEFAULT_SHOP_PROFILE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SHOP_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SHOP_PROFILE,
      ...parsed,
      menuItems: parsed.menuItems?.length ? parsed.menuItems : DEFAULT_MENU_ITEMS,
    };
  } catch {
    return DEFAULT_SHOP_PROFILE;
  }
}

/**
 * 슬러그(slug)로 특정 매장 정보 조회 (고유 URL 전용)
 */
export function getShopBySlug(slug: string): ShopProfile {
  if (typeof window === "undefined") {
    return { ...DEFAULT_SHOP_PROFILE, slug };
  }
  try {
    // 1. Check all shops dictionary
    const allRaw = localStorage.getItem(ALL_SHOPS_KEY);
    if (allRaw) {
      const allShops: Record<string, ShopProfile> = JSON.parse(allRaw);
      if (allShops[slug]) {
        return allShops[slug];
      }
    }

    // 2. Check current active profile
    const current = getStoredShopProfile();
    if (current.slug === slug) {
      return current;
    }

    // 3. Fallback to default if slug is momo-nail
    if (slug === "momo-nail") {
      return DEFAULT_SHOP_PROFILE;
    }

    // 4. Return shop with this slug based on current or default
    return {
      ...current,
      slug,
      name: current.name || `매장 (${slug})`,
    };
  } catch {
    return { ...DEFAULT_SHOP_PROFILE, slug };
  }
}

/**
 * 매장 프로필 저장 및 모든 컴포넌트에 즉시 이벤트 브로드캐스트
 */
export function setStoredShopProfile(updates: Partial<ShopProfile>): ShopProfile {
  if (typeof window === "undefined") {
    return { ...DEFAULT_SHOP_PROFILE, ...updates };
  }
  try {
    const current = getStoredShopProfile();
    const updated: ShopProfile = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    // Also persist to all shops dictionary by slug
    if (updated.slug) {
      const allRaw = localStorage.getItem(ALL_SHOPS_KEY);
      const allShops: Record<string, ShopProfile> = allRaw ? JSON.parse(allRaw) : {};
      allShops[updated.slug] = updated;
      localStorage.setItem(ALL_SHOPS_KEY, JSON.stringify(allShops));
    }

    window.dispatchEvent(new Event(EVENT_KEY));
    return updated;
  } catch (e) {
    console.error("Failed to save shop profile", e);
    return { ...DEFAULT_SHOP_PROFILE, ...updates };
  }
}

/**
 * 고객이 고유 매장 링크에서 신청한 신규 예약 저장 (관리자 캘린더와 실시간 연동)
 */
export function saveCustomerBooking(booking: any) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(booking);
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(RESERVATIONS_EVENT));
  } catch (e) {
    console.error("Failed to save customer booking", e);
  }
}

/**
 * 저장된 고객 예약 목록 가져오기
 */
export function getCustomerBookings(): any[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * 고유 예약 링크 URL 문자열 생성
 */
export function getShopBookingUrl(slug: string): string {
  if (typeof window !== "undefined" && window.location.origin) {
    return `${window.location.origin}/${slug}`;
  }
  return `https://checkon.kr/${slug}`;
}

/**
 * 슬러그 유효성 정제 함수 (소문자, 숫자, 하이픈만 허용)
 */
export function sanitizeShopSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-") // 공백 -> 하이픈
    .replace(/[^a-z0-9-]/g, "") // 특수문자 제거
    .replace(/-+/g, "-"); // 연속 하이픈 단일화
}

/**
 * 매장 프로필 상태 구독 React Hook
 */
export function useShopProfile() {
  const [shop, setShop] = useState<ShopProfile>(DEFAULT_SHOP_PROFILE);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setShop(getStoredShopProfile());

    const handleUpdate = () => {
      setShop(getStoredShopProfile());
    };

    window.addEventListener(EVENT_KEY, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener(EVENT_KEY, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const updateShop = useCallback((updates: Partial<ShopProfile>) => {
    const result = setStoredShopProfile(updates);
    setShop(result);
    return result;
  }, []);

  return {
    shop,
    updateShop,
    mounted,
  };
}

/**
 * 특정 슬러그에 해당하는 매장 정보 구독 React Hook
 */
export function useShopBySlug(slug: string) {
  const [shop, setShop] = useState<ShopProfile>(() => getShopBySlug(slug));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setShop(getShopBySlug(slug));

    const handleUpdate = () => {
      setShop(getShopBySlug(slug));
    };

    window.addEventListener(EVENT_KEY, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener(EVENT_KEY, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [slug]);

  return {
    shop,
    mounted,
  };
}

