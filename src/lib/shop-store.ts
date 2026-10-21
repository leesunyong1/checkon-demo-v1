"use client";

import { useState, useEffect, useCallback } from "react";

export interface ShopProfile {
  id: string;
  name: string; // 매장 상호명 (예: 모모네일 신사본점)
  slug: string; // 고유 예약 링크 슬러그 (예: momo-nail -> checkon.kr/momo-nail)
  category: string; // 업종 (예: 프리미엄 네일샵, 1인 헤어살롱 등)
  phone: string; // 대표 연락처
  address: string; // 매장 상세 주소
  hours: string; // 운영 시간 안내
  closedDays: string[]; // 정기 휴무 요일 (예: ["일"])
  bio: string; // 매장 한 줄 소개
  instagram?: string; // 인스타그램 계정 (@...)
  updatedAt?: string;
}

export const DEFAULT_SHOP_PROFILE: ShopProfile = {
  id: "shop-default",
  name: "모모네일 신사본점",
  slug: "momo-nail",
  category: "1인 전담 프리미엄 네일샵",
  phone: "02-540-1234",
  address: "서울 강남구 신사동 540-1 2층 (신사역 8번 출구 도보 3분)",
  hours: "10:00 ~ 20:00 (마지막 시술 18:30)",
  closedDays: ["일"],
  bio: "1:1 꼼꼼 시술을 위해 100% 예약제로 운영되며, 예약 슬롯 단위로 조율됩니다.",
  instagram: "@momo_nail_official",
  updatedAt: new Date().toISOString(),
};

const STORAGE_KEY = "checkon_shop_profile";
const EVENT_KEY = "checkon_shop_updated";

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
    };
  } catch {
    return DEFAULT_SHOP_PROFILE;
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
    window.dispatchEvent(new Event(EVENT_KEY));
    return updated;
  } catch (e) {
    console.error("Failed to save shop profile", e);
    return { ...DEFAULT_SHOP_PROFILE, ...updates };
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
    .replace(/[^a-z0-9-]/g, "") // 특수문자 제거 (한글/기호 제외)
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
