"use client";

import { useState, useEffect, useCallback } from "react";
import {
  cleanReservationSummaryText,
  cleanReservationNoteText,
  cleanReservationTagsList,
  getReservationTags,
  type Reservation,
  type Customer,
  type CustomerTier,
  todayReservations,
  upcomingReservations,
} from "./demo-data";
import { addAdminNotification } from "./admin-notifications";
import {
  insertReservationToSupabase,
  updateReservationInSupabase,
  upsertConversationToSupabase,
  deleteConversationFromSupabase,
  upsertShopToSupabase,
  fetchShopBySlugFromSupabase,
  fetchShopByOwnerFromSupabase,
  upsertCustomerToSupabase,
  findCustomerByPhone,
} from "./supabase-db";

export interface ShopMenuItem {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
  description: string;
  category?: string; // 카테고리 (예: 페이스 케어, 바디 관리, 왁싱, 손 젤, 발 패디 등)
  isSoldOut?: boolean; // [9단계] 품절 여부 (고객 화면에서 '품절' 뱃지 표시 및 예약 선택 불가)
  isHidden?: boolean; // [9단계] 숨김 여부 (고객 화면 목록에서 노출 제외)
  isPopular?: boolean; // [9단계] 인기/대표 시술 뱃지 (고객 화면 상단 강조)
}

export interface DepositSettings {
  enabled: boolean; // 노쇼 방지 예약금 적용 여부
  amount: string; // 예약금 금액 (예: "20,000")
  target: string; // 대상 (예: "신규 고객", "모든 고객")
  account: string; // 입금 계좌번호 (예: "카카오뱅크 3333-12-3456789 (체크온)")
  message: string; // 예약금 안내 및 환불 규정 문구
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

  // 매장 운영 규칙 & 개별 기능 토글 설정
  openTime?: string; // 영업 시작 시간 (예: "10:00")
  closeTime?: string; // 영업 종료 시간 (예: "20:00")
  breakTimeEnabled?: boolean; // 브레이크 타임 사용 여부
  breakTimeStart?: string; // 브레이크 시작 (예: "13:00")
  breakTimeEnd?: string; // 브레이크 종료 (예: "14:00")
  slotIntervalMinutes?: number; // 예약 간격 (15분, 30분, 60분)
  bufferTimeEnabled?: boolean; // 버퍼타임 사용 여부 토글 (시술 직후 위생/정리)
  bufferTimeMinutes?: number; // 버퍼타임 (10분, 15분, 20분, 30분)
  leadTimeEnabled?: boolean; // 당일 직전 예약 제한 토글
  leadTimeHours?: number; // 당일 최소 N시간 전 마감

  // 이달의 스페셜 이벤트 (Monthly Event / Promotion)
  hasEvent?: boolean;
  eventTitle?: string; // 예: "✨ 10월 첫 방문 10,000원 즉시 할인 & 영양 오일 증정"
  eventDescription?: string; // 예: "체크온 링크로 첫 예약 시 전 시술 10% 추가 할인 & 홈케어 오일 증정"
  eventBadge?: string; // 예: "이달의 스페셜 혜택" / "선착순 이벤트"

  // 노쇼 방지 예약금 설정 (Deposit Settings)
  depositSettings?: DepositSettings;
}

export interface CustomerChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface CustomerConversation {
  id: string;
  customer: string;
  customerPhone?: string;
  shopSlug: string;
  lastMessage: string;
  timestamp: string;
  date: string;
  status: "done" | "ai-coordinating" | "owner-review" | "confirmed" | "coordinated";
  statusLabel: string;
  messages: CustomerChatMessage[];
  reservationId?: string;
  depositStatus?: "pending" | "paid" | "waived";
  depositAmount?: string;
  summary?: {
    menuName?: string;
    date?: string;
    time?: string;
    totalPrice?: number;
    durationMinutes?: number;
    addons?: string[];
    notes?: string;
  };
}

export const DEFAULT_MENU_ITEMS: ShopMenuItem[] = [
  {
    id: "m-1",
    name: "기본 젤네일 (원톤)",
    price: 50000,
    durationMinutes: 60,
    description: "컬러 2회 도포 + 큐티클 오버레이 케어 포함",
    category: "손 젤",
  },
  {
    id: "m-2",
    name: "이달의 아트 (10종)",
    price: 70000,
    durationMinutes: 90,
    description: "시즌 맞춤 디자인 아트 10종 중 택1",
    category: "손 젤",
  },
  {
    id: "m-3",
    name: "프렌치 / 그라데이션",
    price: 65000,
    durationMinutes: 80,
    description: "깔끔하고 세련된 프렌치 또는 그러데이션",
    category: "손 젤",
  },
  {
    id: "m-4",
    name: "기본 젤 패디 (원톤)",
    price: 60000,
    durationMinutes: 60,
    description: "풋 스파 큐티클 정리 + 원톤 젤 패디",
    category: "발 패디",
  },
  {
    id: "m-5",
    name: "타샵 쏙오프 (젤 제거)",
    price: 15000,
    durationMinutes: 30,
    description: "손톱 손상 최소화 프리미엄 쏙오프",
    category: "케어 & 쏙오프",
  },
  {
    id: "m-6",
    name: "프리미엄 네일 영양 케어",
    price: 30000,
    durationMinutes: 40,
    description: "쉐입 정리 + 큐티클 제거 + 프리미엄 영양제",
    category: "케어 & 쏙오프",
  },
];

export const CATEGORY_MENU_PRESETS: Record<string, ShopMenuItem[]> = {
  네일아트: [
    {
      id: "p-n1",
      name: "기본 젤네일 (원톤)",
      price: 50000,
      durationMinutes: 60,
      description: "컬러 2회 + 기본 케어",
      category: "손 젤",
    },
    {
      id: "p-n2",
      name: "이달의 아트 (10종)",
      price: 70000,
      durationMinutes: 90,
      description: "시즌 맞춤 트렌디 아트 10종 택1",
      category: "손 젤",
    },
    {
      id: "p-n3",
      name: "기본 젤 패디 (원톤)",
      price: 60000,
      durationMinutes: 60,
      description: "풋 스파 케어 + 젤 패디",
      category: "발 패디",
    },
    {
      id: "p-n4",
      name: "스파 각질 스케일링 패디",
      price: 80000,
      durationMinutes: 80,
      description: "보습 풋스파 + 각질 제거 + 젤 패디",
      category: "발 패디",
    },
    {
      id: "p-n5",
      name: "타샵 쏙오프 (젤 제거)",
      price: 15000,
      durationMinutes: 30,
      description: "손톱 손상 최소화 프리미엄 쏙오프",
      category: "케어 & 쏙오프",
    },
    {
      id: "p-n6",
      name: "프리미엄 네일 케어",
      price: 30000,
      durationMinutes: 40,
      description: "큐티클 정리 + 쉐입 + 단백질 영양제",
      category: "케어 & 쏙오프",
    },
  ],
  헤어살롱: [
    {
      id: "p-h1",
      name: "디자인 컷 (샴푸 포함)",
      price: 35000,
      durationMinutes: 50,
      description: "얼굴형 맞춤 퍼스널 디자인 커트",
      category: "커트",
    },
    {
      id: "p-h2",
      name: "앞머리 컷 & 스타일링",
      price: 15000,
      durationMinutes: 20,
      description: "앞머리 라인 교정 및 질감 정리",
      category: "커트",
    },
    {
      id: "p-h3",
      name: "시그니처 열펌 (셋팅/디지털)",
      price: 140000,
      durationMinutes: 150,
      description: "손상 최소화 수분 탄력 펌",
      category: "펌 & 매직",
    },
    {
      id: "p-h4",
      name: "볼륨 매직 & 뿌리 교정",
      price: 160000,
      durationMinutes: 160,
      description: "찰랑이는 곱슬 교정 및 C컬",
      category: "펌 & 매직",
    },
    {
      id: "p-h5",
      name: "트렌드 퍼스널 컬러 & 염색",
      price: 95000,
      durationMinutes: 100,
      description: "밀크브라운/애쉬 톤다운 퍼스널 컬러",
      category: "염색 & 클리닉",
    },
    {
      id: "p-h6",
      name: "모발 집중 클리닉 (5단계)",
      price: 70000,
      durationMinutes: 60,
      description: "유수분 밸런스 복구 케어",
      category: "염색 & 클리닉",
    },
  ],
  "에스테틱 / 피부": [
    {
      id: "p-a1",
      name: "물광 수분 리프팅 케어",
      price: 80000,
      durationMinutes: 70,
      description: "초음파 수분 침투 + 진정 모델링 팩",
      category: "페이스 케어",
    },
    {
      id: "p-a2",
      name: "모공 청정 아쿠아필",
      price: 65000,
      durationMinutes: 50,
      description: "피지 및 각질 딥클렌징 솔루션",
      category: "페이스 케어",
    },
    {
      id: "p-a3",
      name: "윤곽 밸런스 페이스 & 림프",
      price: 110000,
      durationMinutes: 90,
      description: "비대칭 완화 및 붓기 제거 집중 케어",
      category: "바디 관리",
    },
    {
      id: "p-a4",
      name: "등 & 어깨 힐링 릴렉스 케어",
      price: 85000,
      durationMinutes: 60,
      description: "뭉친 근육 이완 및 아로마 테라피",
      category: "바디 관리",
    },
    {
      id: "p-a5",
      name: "페이스 솜털 & 인중 왁싱",
      price: 30000,
      durationMinutes: 30,
      description: "피부결 정돈 및 솜털 제거 저자극 왁싱",
      category: "왁싱",
    },
  ],
  "속눈썹 & 왁싱": [
    {
      id: "p-l1",
      name: "노글루 수분 영양 펌",
      price: 40000,
      durationMinutes: 50,
      description: "눈매 맞춤 컬링 + 케라틴 영양",
      category: "속눈썹",
    },
    {
      id: "p-l2",
      name: "플랫모 속눈썹 연장 (100%)",
      price: 60000,
      durationMinutes: 70,
      description: "가볍고 이물감 없는 프리미엄 모",
      category: "속눈썹",
    },
    {
      id: "p-l3",
      name: "브로우 디자인 왁싱",
      price: 30000,
      durationMinutes: 30,
      description: "황금비율 맞춤 눈썹 라인 정리",
      category: "페이스 왁싱",
    },
    {
      id: "p-l4",
      name: "인중 & 턱 라인 왁싱",
      price: 25000,
      durationMinutes: 20,
      description: "깔끔하고 매끄러운 페이스 왁싱",
      category: "페이스 왁싱",
    },
    {
      id: "p-l5",
      name: "팔 / 다리 하프 왁싱",
      price: 45000,
      durationMinutes: 40,
      description: "천연 왁스로 자극 없는 바디 왁싱",
      category: "바디 왁싱",
    },
  ],
  바버샵: [
    {
      id: "p-b1",
      name: "바버 시그니처 컷 & 스타일링",
      price: 45000,
      durationMinutes: 60,
      description: "페이드 컷 + 라인 쉐이빙 + 포마드",
      category: "커트 & 쉐이빙",
    },
    {
      id: "p-b2",
      name: "정통 핫타월 웻 쉐이빙",
      price: 35000,
      durationMinutes: 40,
      description: "스팀 타월 + 프리미엄 면도",
      category: "커트 & 쉐이빙",
    },
    {
      id: "p-b3",
      name: "사이드 다운펌 + 컷",
      price: 75000,
      durationMinutes: 80,
      description: "뜨는 옆머리 밀착 다운펌",
      category: "펌 & 다운펌",
    },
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
  openTime: "10:00",
  closeTime: "20:00",
  breakTime: "13:00 ~ 14:00",
  breakTimeEnabled: true,
  breakTimeStart: "13:00",
  breakTimeEnd: "14:00",
  slotIntervalMinutes: 30,
  bufferTimeEnabled: true,
  bufferTimeMinutes: 15,
  leadTimeEnabled: false,
  leadTimeHours: 1,
  closedDays: ["일"],
  bio: "1:1 꼼꼼 시술을 위해 100% 예약제로 운영되며, 예약 슬롯 단위로 조율됩니다.",
  imageUrl: SAMPLE_STORE_IMAGES[0]?.url,
  instagram: "@momo_nail_official",
  menuItems: DEFAULT_MENU_ITEMS,
  isRegistered: false,
  hasEvent: true,
  eventTitle: "✨ 10월 첫 방문 10,000원 즉시 할인 & 영양 오일 증정",
  eventDescription:
    "체크온 전용 링크로 첫 예약 시 전 시술 10,000원 즉시 할인과 함께 시술 맞춤형 프리미엄 영양 오일을 무료로 증정해 드립니다.",
  eventBadge: "이달의 스페셜 혜택",
  depositSettings: {
    enabled: true,
    amount: "20,000",
    target: "신규 고객",
    account: "카카오뱅크 3333-12-3456789 (모모네일)",
    message:
      "안녕하세요, 고객님! 원활한 예약 진행과 노쇼 방지를 위해 예약금 20,000원 입금 확인 후 예약이 최종 확정됩니다.\n• 입금 계좌: 카카오뱅크 3333-12-3456789 (모모네일)\n• 환불 규정: 예약 24시간 전 취소 시 100% 환불 / 당일 취소 시 환불 불가",
  },
  updatedAt: new Date().toISOString(),
};

const STORAGE_KEY = "checkon_shop_profile";
const ALL_SHOPS_KEY = "checkon_all_shops";
const RESERVATIONS_KEY = "checkon_customer_reservations";
const CONVERSATIONS_KEY = "checkon_customer_conversations";
const BLOCKED_SLOTS_KEY = "checkon_blocked_slots";
const EVENT_KEY = "checkon_shop_updated";
export const RESERVATIONS_EVENT = "checkon_reservations_updated";
export const CONVERSATIONS_EVENT = "checkon_conversations_updated";
export const CUSTOMERS_EVENT = "checkon_customers_updated";
export const BLOCKED_SLOTS_EVENT = "checkon_blocked_slots_updated";

export interface BlockedSlot {
  id: string;
  date: string; // "9월 30일" or "2026-09-30"
  isoDate: string; // "2026-09-30"
  startTime: string; // "16:00"
  endTime: string; // "17:30"
  reason: string; // "외출 / 미팅", "병원 진료", "개인 사정", "세미나" 등
  createdAt: string;
  shopSlug?: string;
}

/**
 * [4단계] 원장님이 임의로 차단한 스케줄 슬롯 목록 가져오기
 */
export function getBlockedSlots(shopSlug?: string): BlockedSlot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(BLOCKED_SLOTS_KEY);
    const list: BlockedSlot[] = raw ? JSON.parse(raw) : [];
    if (shopSlug) {
      return list.filter((s) => !s.shopSlug || s.shopSlug === shopSlug);
    }
    return list;
  } catch {
    return [];
  }
}

/**
 * [4단계] 원장님 커스텀 스케줄 슬롯 차단 추가 (즉시 고객 예약창 슬롯 잠금)
 */
export function saveBlockedSlot(
  slot: Omit<BlockedSlot, "id" | "createdAt"> & { id?: string },
): BlockedSlot {
  const newSlot: BlockedSlot = {
    id: slot.id || `block-${Date.now()}`,
    date: slot.date,
    isoDate:
      slot.isoDate ||
      (slot.date.includes("10-01") || slot.date.includes("10월 1일") ? "2026-10-01" : "2026-09-30"),
    startTime: slot.startTime,
    endTime: slot.endTime,
    reason: slot.reason || "개인 일정",
    createdAt: new Date().toISOString(),
    shopSlug: slot.shopSlug,
  };

  if (typeof window !== "undefined") {
    try {
      const list = getBlockedSlots();
      list.push(newSlot);
      localStorage.setItem(BLOCKED_SLOTS_KEY, JSON.stringify(list));
      window.dispatchEvent(new Event(BLOCKED_SLOTS_EVENT));
      window.dispatchEvent(new Event(RESERVATIONS_EVENT)); // 예약 슬롯 즉시 재계산 트리거
    } catch (e) {
      console.error("Failed to save blocked slot", e);
    }
  }
  return newSlot;
}

/**
 * [4단계] 원장님 커스텀 스케줄 슬롯 차단 해제 (즉시 고객 예약창 슬롯 복구/오픈)
 */
export function deleteBlockedSlot(id: string): void {
  if (typeof window === "undefined" || !id) return;
  try {
    const list = getBlockedSlots();
    const filtered = list.filter((s) => s.id !== id);
    localStorage.setItem(BLOCKED_SLOTS_KEY, JSON.stringify(filtered));
    window.dispatchEvent(new Event(BLOCKED_SLOTS_EVENT));
    window.dispatchEvent(new Event(RESERVATIONS_EVENT)); // 예약 슬롯 즉시 재계산 트리거
  } catch (e) {
    console.error("Failed to delete blocked slot", e);
  }
}

// -------------------------------------------------------------
// [5단계] 노쇼 방지 알림톡 / 문자 리마인더 발송 시뮬레이터 & 타임라인
// -------------------------------------------------------------
export type ReminderType = "confirmed" | "d-1" | "d-day";
export type ReminderChannel = "kakao_alimtalk" | "sms";

export interface ReminderNotification {
  id: string;
  reservationId: string;
  customerName: string;
  customerPhone?: string;
  type: ReminderType;
  channel: ReminderChannel;
  sentAt: string; // ISO
  status: "sent" | "delivered" | "failed";
  title: string;
  body: string;
  actions: { label: string; url?: string; type?: "link" | "tel" }[];
  shopName?: string;
}

const REMINDERS_KEY = "checkon_reminder_notifications";
export const REMINDERS_EVENT = "checkon_reminders_updated";

/**
 * 특정 예약(또는 전체)의 리마인더 발송 이력 조회
 */
export function getReminderNotifications(reservationId?: string): ReminderNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    const list: ReminderNotification[] = raw ? JSON.parse(raw) : [];
    if (reservationId) {
      return list.filter((r) => r.reservationId === reservationId);
    }
    return list;
  } catch {
    return [];
  }
}

/**
 * 리마인더 메시지 템플릿 생성기 (카카오 알림톡 및 문자 공통 규격)
 */
export function generateReminderTemplate(
  type: ReminderType,
  reservation: {
    id: string;
    customer: string;
    date: string;
    time: string;
    menu?: string;
    treatment?: string;
    customerPhone?: string;
    depositAmount?: string;
    shopName?: string;
    shopAddress?: string;
    shopPhone?: string;
    shopSlug?: string;
  },
): {
  title: string;
  body: string;
  actions: { label: string; url?: string; type?: "link" | "tel" }[];
} {
  const shopName = reservation.shopName || "체크온 헤어&네일";
  const shopAddress = reservation.shopAddress || "서울 강남구 역삼로 123 2층";
  const shopPhone = reservation.shopPhone || "02-555-0199";
  const menuName = reservation.treatment || reservation.menu || "기본 시술";
  const depositText = reservation.depositAmount ? `${reservation.depositAmount}원` : "20,000원";
  const phoneParam = reservation.customerPhone
    ? `?phone=${encodeURIComponent(reservation.customerPhone)}`
    : "";
  const bookingUrl =
    typeof window !== "undefined" && reservation.shopSlug
      ? `${window.location.origin}/${reservation.shopSlug}`
      : `https://checkon.kr/${reservation.shopSlug || "nail-flow"}`;
  const lookupUrl =
    typeof window !== "undefined" && reservation.shopSlug
      ? `${window.location.origin}/${reservation.shopSlug}/lookup${phoneParam}`
      : `https://checkon.kr/${reservation.shopSlug || "nail-flow"}/lookup${phoneParam}`;

  if (type === "confirmed") {
    return {
      title: `[체크온] ${shopName} 예약이 최종 확정되었습니다 🎉`,
      body: `[체크온 예약 확정 안내]\n${reservation.customer} 고객님, ${shopName} 예약이 안전하게 최종 확정되었습니다!\n\n• 방문 일시: ${reservation.date} ${reservation.time}\n• 예약 시술: ${menuName}\n• 예약금 확인: ${depositText} (입금 완료)\n• 매장 주소: ${shopAddress}\n• 주차 안내: 매장 건물 뒤편 무료 주차 가능 (만차 시 인근 공영주차장)\n\n📌 안내사항\n• 1:1 맞춤 예약제로 운영되오니 원활한 시술을 위해 예약 시간을 꼭 지켜주시기 바랍니다.\n• 예약 변경 및 취소는 예약 일시 24시간 전까지 체크온 링크를 통해 100% 무료로 가능합니다.`,
      actions: [
        { label: "🎫 실시간 모바일 예약증 확인", url: lookupUrl, type: "link" },
        {
          label: "📍 매장 길찾기 / 주차 안내",
          url: `https://map.kakao.com/link/search/${encodeURIComponent(shopAddress)}`,
          type: "link",
        },
        { label: "📅 내 예약 일정 변경/취소", url: lookupUrl, type: "link" },
      ],
    };
  }

  if (type === "d-1") {
    return {
      title: `[체크온] 내일 예약 방문 안내 (D-1) ⏰`,
      body: `[체크온 방문 D-1 알림]\n${reservation.customer} 고객님, 내일 ${shopName} 방문 예정일입니다!\n\n• 방문 일시: 내일 ${reservation.time} (${reservation.date})\n• 시술 내용: ${menuName}\n• 매장 위치: ${shopAddress}\n• 주차 정보: 매장 건물 뒤편 전용 주차장\n\n💡 원장님 안내 팁:\n쏙오프(기존 젤 제거)나 연장이 필요하신 경우, 방문 시 원장님께 편하게 말씀해 주시면 더욱 만족스러운 시술을 도와드립니다.\n\n⚠️ 일정 변경 필요 시:\n예약 24시간 전까지는 위약금 없이 일정 변경이 가능합니다. 방문이 어려우실 경우 지금 바로 일정을 조정해 주세요!`,
      actions: [
        { label: "🎫 내 모바일 예약증 보기", url: lookupUrl, type: "link" },
        {
          label: "📍 매장 오시는 길 보기",
          url: `https://map.kakao.com/link/search/${encodeURIComponent(shopAddress)}`,
          type: "link",
        },
        { label: "⚡ 일정 변경 및 취소", url: lookupUrl, type: "link" },
      ],
    };
  }

  // d-day
  return {
    title: `[체크온] 오늘 방문 리마인더 (D-Day) 🚗`,
    body: `[체크온 오늘 출발 리마인더]\n${reservation.customer} 고객님, 오늘 ${reservation.time}에 뵙겠습니다!\n\n• 예약 시간: 오늘 ${reservation.time}\n• 매장 주소: ${shopAddress}\n• 매장 전화: ${shopPhone}\n\n🚨 노쇼 및 지각 예방 안내:\n• 100% 1:1 집중 시술로 진행되어, 15분 이상 지각 시 다음 고객님을 위해 당일 시술이 제한되거나 취소될 수 있습니다.\n• 교통 정체 등으로 지각이 예상되실 경우, 매장으로 미리 꼭 연락 부탁드립니다!`,
    actions: [
      { label: "🎫 오늘 방문 모바일 예약증", url: lookupUrl, type: "link" },
      {
        label: "🚗 빠른 길찾기 (카카오맵)",
        url: `https://map.kakao.com/link/search/${encodeURIComponent(shopAddress)}`,
        type: "link",
      },
      {
        label: "📞 매장 원장님 전화하기",
        url: `tel:${shopPhone.replace(/[^0-9]/g, "")}`,
        type: "tel",
      },
    ],
  };
}

/**
 * [5단계] 리마인더 알림톡/문자 발송 (실제 전송 시뮬레이션 및 로컬/DB 기록)
 */
export function sendReminderNotification(params: {
  reservation: Reservation;
  type: ReminderType;
  channel?: ReminderChannel;
  shopProfile?: { name?: string; address?: string; phone?: string; slug?: string };
}): ReminderNotification {
  const channel = params.channel || "kakao_alimtalk";
  const shopName = params.shopProfile?.name || "체크온 네일앤헤어";
  const shopAddress = params.shopProfile?.address || "서울 강남구 역삼로 123 2층";
  const shopPhone = params.shopProfile?.phone || "02-555-0199";
  const shopSlug = params.shopProfile?.slug || "nail-flow";

  const template = generateReminderTemplate(params.type, {
    id: params.reservation.id,
    customer: params.reservation.customer,
    date: params.reservation.date,
    time: params.reservation.time,
    treatment: params.reservation.menu,
    customerPhone: params.reservation.customerPhone,
    depositAmount: params.reservation.depositAmount,
    shopName,
    shopAddress,
    shopPhone,
    shopSlug,
  });

  const notification: ReminderNotification = {
    id: `remind-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    reservationId: params.reservation.id,
    customerName: params.reservation.customer,
    customerPhone: params.reservation.customerPhone || "010-0000-0000",
    type: params.type,
    channel,
    sentAt: new Date().toISOString(),
    status: "sent",
    title: template.title,
    body: template.body,
    actions: template.actions,
    shopName,
  };

  if (typeof window !== "undefined") {
    try {
      const list = getReminderNotifications();
      list.push(notification);
      localStorage.setItem(REMINDERS_KEY, JSON.stringify(list));
      window.dispatchEvent(new Event(REMINDERS_EVENT));
    } catch (e) {
      console.error("Failed to save reminder notification", e);
    }
  }

  return notification;
}

export function getUserStorageKey(userUid?: string): string {
  if (userUid) return `checkon_shop_profile_${userUid}`;
  if (typeof window !== "undefined") {
    try {
      const rawUser = localStorage.getItem("checkon_auth_user");
      if (rawUser) {
        const u = JSON.parse(rawUser);
        if (u?.uid) return `checkon_shop_profile_${u.uid}`;
      }
    } catch {
      // ignore
    }
  }
  return "checkon_shop_profile";
}

/**
 * 로컬 스토리지에서 매장 프로필 불러오기 (SSR 안전 & 계정별 분리)
 */
export function getStoredShopProfile(userUid?: string): ShopProfile {
  if (typeof window === "undefined") return DEFAULT_SHOP_PROFILE;
  try {
    const key = getUserStorageKey(userUid);
    const raw = localStorage.getItem(key);
    if (!raw) {
      return {
        ...DEFAULT_SHOP_PROFILE,
        isRegistered: false,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SHOP_PROFILE,
      ...parsed,
      menuItems: parsed.menuItems?.length ? parsed.menuItems : DEFAULT_MENU_ITEMS,
    };
  } catch {
    return {
      ...DEFAULT_SHOP_PROFILE,
      isRegistered: false,
    };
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

    // 4. Fallback for unspecified slug: use clean default profile with slug identifier
    return {
      ...DEFAULT_SHOP_PROFILE,
      slug,
      name: `매장 (${slug})`,
    };
  } catch {
    return { ...DEFAULT_SHOP_PROFILE, slug };
  }
}

/**
 * 매장 프로필 저장 및 모든 컴포넌트에 즉시 이벤트 브로드캐스트 (계정별 분리 저장)
 */
export function setStoredShopProfile(updates: Partial<ShopProfile>, userUid?: string): ShopProfile {
  if (typeof window === "undefined") {
    return { ...DEFAULT_SHOP_PROFILE, ...updates };
  }
  try {
    const current = getStoredShopProfile(userUid);
    const updated: ShopProfile = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    const key = getUserStorageKey(userUid);
    localStorage.setItem(key, JSON.stringify(updated));
    // Global fallback for direct customer link views
    localStorage.setItem("checkon_shop_profile", JSON.stringify(updated));

    // Also persist to all shops dictionary by slug
    if (updated.slug) {
      const allRaw = localStorage.getItem(ALL_SHOPS_KEY);
      const allShops: Record<string, ShopProfile> = allRaw ? JSON.parse(allRaw) : {};
      allShops[updated.slug] = updated;
      localStorage.setItem(ALL_SHOPS_KEY, JSON.stringify(allShops));
    }

    window.dispatchEvent(new Event(EVENT_KEY));
    // Asynchronously sync to Supabase DB
    upsertShopToSupabase(updated, userUid).catch(() => {});
    return updated;
  } catch (e) {
    console.error("Failed to save shop profile", e);
    return { ...DEFAULT_SHOP_PROFILE, ...updates };
  }
}

/**
 * [9단계 핵심] 원장님 시술 메뉴 추가
 */
export function addShopMenuItem(item: Omit<ShopMenuItem, "id">, userUid?: string): ShopMenuItem {
  const current = getStoredShopProfile(userUid);
  const newItem: ShopMenuItem = {
    ...item,
    id: `menu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  };
  const updatedList = [...(current.menuItems || []), newItem];
  setStoredShopProfile({ menuItems: updatedList }, userUid);
  return newItem;
}

/**
 * [9단계 핵심] 원장님 시술 메뉴 수정 (이름, 가격, 소요시간(분), 설명, 카테고리, 품절, 숨김)
 */
export function updateShopMenuItem(
  id: string,
  updates: Partial<ShopMenuItem>,
  userUid?: string,
): ShopMenuItem | null {
  const current = getStoredShopProfile(userUid);
  const list = current.menuItems || [];
  const index = list.findIndex((m) => m.id === id);
  if (index === -1) return null;

  const updatedItem = { ...list[index], ...updates };
  const updatedList = [...list];
  updatedList[index] = updatedItem;

  setStoredShopProfile({ menuItems: updatedList }, userUid);
  return updatedItem;
}

/**
 * [9단계 핵심] 원장님 시술 메뉴 삭제
 */
export function deleteShopMenuItem(id: string, userUid?: string): boolean {
  const current = getStoredShopProfile(userUid);
  const list = current.menuItems || [];
  const filtered = list.filter((m) => m.id !== id);
  if (filtered.length === list.length) return false;

  setStoredShopProfile({ menuItems: filtered }, userUid);
  return true;
}

/**
 * [9단계 핵심] 메뉴 품절(Sold-Out) 원클릭 토글
 */
export function toggleMenuItemSoldOut(id: string, userUid?: string): boolean {
  const current = getStoredShopProfile(userUid);
  const list = current.menuItems || [];
  const item = list.find((m) => m.id === id);
  if (!item) return false;

  const nextState = !item.isSoldOut;
  updateShopMenuItem(id, { isSoldOut: nextState }, userUid);
  return nextState;
}

/**
 * [9단계 핵심] 메뉴 고객 노출 숨김(Hidden) 원클릭 토글
 */
export function toggleMenuItemHidden(id: string, userUid?: string): boolean {
  const current = getStoredShopProfile(userUid);
  const list = current.menuItems || [];
  const item = list.find((m) => m.id === id);
  if (!item) return false;

  const nextState = !item.isHidden;
  updateShopMenuItem(id, { isHidden: nextState }, userUid);
  return nextState;
}

/**
 * [9단계] 기본 메뉴 템플릿으로 복원 (업종별 추천 메뉴 복구)
 */
export function resetShopMenuItemsToDefault(userUid?: string): ShopMenuItem[] {
  setStoredShopProfile({ menuItems: DEFAULT_MENU_ITEMS }, userUid);
  return DEFAULT_MENU_ITEMS;
}

/**
 * 고객이 고유 매장 링크에서 신청한 신규 예약 저장 (관리자 캘린더와 실시간 연동)
 */
export function saveCustomerBooking(
  booking: Reservation | (Record<string, unknown> & { id: string }),
) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    const list = raw ? JSON.parse(raw) : [];

    // 불필요한 예약 방식 표기(캘린더 직접 예약, 파트너 조율 등) 제거 및 정제
    const cleanedBooking = {
      ...booking,
      summary: cleanReservationSummaryText((booking as Record<string, unknown>).summary as string),
      note: cleanReservationNoteText((booking as Record<string, unknown>).note as string),
      tags: cleanReservationTagsList((booking as Record<string, unknown>).tags as string[]),
    };

    list.unshift(cleanedBooking);
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(RESERVATIONS_EVENT));

    // [6단계] 원장님 상단 알림 센터 실시간 알림 등록
    try {
      const resBooking = cleanedBooking as Reservation;
      addAdminNotification({
        type: "new_booking",
        title: "새 예약 신청 접수",
        description: `${resBooking.customer || "고객"} 님 (${resBooking.menu || "시술"} · ${resBooking.date} ${resBooking.time})`,
        link: "/admin/reservations",
        customerName: resBooking.customer,
        customerPhone: resBooking.customerPhone,
        customerTier: resBooking.customerTier || "new",
        reservationId: resBooking.id,
      });
    } catch {
      /* ignore notification error */
    }

    // Asynchronously sync to Supabase DB
    const targetSlug =
      ((cleanedBooking as Record<string, unknown>).shopSlug as string) || "momo-nail";
    insertReservationToSupabase(cleanedBooking as Reservation, targetSlug).catch(() => {});
  } catch (e) {
    console.error("Failed to save customer booking", e);
  }
}

/**
 * 저장된 고객 예약 목록 가져오기 (기존 데이터의 불필요한 예약방식 문구 자동 정제)
 */
export function getCustomerBookings<T = Reservation>(): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    if (!raw) return [];
    const list: Array<Reservation | (Record<string, unknown> & { id: string })> = JSON.parse(raw);
    let changed = false;

    const sanitized = list.map((item) => {
      let itemChanged = false;
      const originalSummary = (item as Record<string, unknown>).summary as string | undefined;
      const cleanSummary = cleanReservationSummaryText(originalSummary);
      if (originalSummary !== cleanSummary) itemChanged = true;

      const originalNote = (item as Record<string, unknown>).note as string | undefined;
      const cleanNote = cleanReservationNoteText(originalNote);
      if (originalNote !== cleanNote) itemChanged = true;

      const originalTags = (item as Record<string, unknown>).tags as string[] | undefined;
      let cleanTags = cleanReservationTagsList(originalTags);
      if (cleanTags.length === 0) {
        cleanTags = getReservationTags(item as Reservation);
      }
      if (JSON.stringify(originalTags) !== JSON.stringify(cleanTags)) itemChanged = true;

      if (itemChanged) {
        changed = true;
        return {
          ...item,
          summary: cleanSummary,
          note: cleanNote,
          tags: cleanTags,
        };
      }
      return item;
    });

    if (changed) {
      localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(sanitized));
    }
    return sanitized as unknown as T[];
  } catch {
    return [];
  }
}

/**
 * 고객 예약 상태/내용 업데이트 (승인, 상태 변경 등 관리자 액션 동기화)
 */
export function updateCustomerBooking(
  booking: Reservation | (Record<string, unknown> & { id: string }),
) {
  if (typeof window === "undefined" || !booking?.id) return;
  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    const list: Array<Reservation | (Record<string, unknown> & { id: string })> = raw
      ? JSON.parse(raw)
      : [];
    const index = list.findIndex((item) => item.id === booking.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...booking };
    } else {
      const demoItem = [...todayReservations, ...upcomingReservations].find(
        (r) => r.id === booking.id,
      );
      list.push({ ...(demoItem || {}), ...booking });
    }
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(RESERVATIONS_EVENT));

    // Asynchronously sync to Supabase DB
    updateReservationInSupabase(booking as Reservation).catch(() => {});
  } catch (e) {
    console.error("Failed to update customer booking", e);
  }
}

/**
 * [2단계 핵심] 원장님 예약금 입금 확인 및 원클릭 최종 확정 처리
 */
export function confirmReservationDeposit(
  reservationId: string,
  options?: {
    waived?: boolean;
    note?: string;
  },
): { success: boolean; reservation?: Reservation } {
  if (typeof window === "undefined" || !reservationId) return { success: false };

  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    const list: Reservation[] = raw ? JSON.parse(raw) : [];
    const index = list.findIndex((item) => item.id === reservationId);

    let target: Reservation | undefined = index >= 0 ? list[index] : undefined;
    if (!target) {
      target = [...todayReservations, ...upcomingReservations].find((r) => r.id === reservationId);
    }

    if (!target) return { success: false };

    const nowStr = new Date().toLocaleString("ko-KR", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

    const isWaived = options?.waived ?? false;
    const depositStatus = isWaived ? "waived" : "paid";
    const depositLabel = isWaived
      ? "예약금 면제(원장님 확인)"
      : `예약금 입금 확인(${target.depositAmount || "20,000"}원)`;

    const updated: Reservation = {
      ...target,
      status: "confirmed",
      depositStatus,
      depositConfirmedAt: nowStr,
      confirmedAt: nowStr,
      note: options?.note
        ? `${target.note ? `${target.note} / ` : ""}${options.note}`
        : target.note
          ? `${target.note} [${depositLabel}]`
          : `[${depositLabel}]`,
    };

    if (index >= 0) {
      list[index] = updated;
    } else {
      list.push(updated);
    }
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(RESERVATIONS_EVENT));

    // [5단계 연동] 예약 확정 즉시 1차 알림톡(확정 안내) 자동 발송 기록
    try {
      sendReminderNotification({
        reservation: updated,
        type: "confirmed",
        channel: "kakao_alimtalk",
      });
    } catch (e) {
      console.warn("Failed to send initial confirmation reminder", e);
    }

    // [6단계] 원장님 상단 알림 센터 알림 추가
    try {
      addAdminNotification({
        type: "deposit_confirmed",
        title: "예약금 확인 & 최종 확정",
        description: `${updated.customer} 님 (${updated.menu} · ${updated.date} ${updated.time}) 예약이 최종 확정되었습니다.`,
        link: "/admin/reservations",
        customerName: updated.customer,
        customerPhone: updated.customerPhone,
        customerTier: updated.customerTier || "regular",
        reservationId: updated.id,
      });
    } catch {
      /* ignore notification error */
    }

    // Asynchronously sync to Supabase DB
    updateReservationInSupabase(updated).catch(() => {});

    // 연동된 고객 대화가 있다면 대화 세션도 'done' 및 확정 안내 메시지 추가
    try {
      const rawConv = localStorage.getItem(CONVERSATIONS_KEY);
      const convList: CustomerConversation[] = rawConv ? JSON.parse(rawConv) : [];
      const convIndex = convList.findIndex(
        (c) =>
          c.id === target.conversationId ||
          c.reservationId === target.id ||
          (c.customer === target.customer &&
            (!c.customerPhone || c.customerPhone === target.customerPhone)),
      );

      if (convIndex >= 0) {
        const c = convList[convIndex];
        const confirmMessage: CustomerChatMessage = {
          id: `sys-deposit-confirm-${Date.now()}`,
          role: "assistant",
          content: `🎉 원장님께서 ${
            isWaived
              ? "예약금을 면제하고"
              : `예약금(${target.depositAmount || "20,000"}원) 입금을 확인하여`
          } 예약을 최종 확정하셨습니다!\n\n• 일정: ${target.date} ${target.time}\n• 시술: ${target.menu}\n\n예약 일시에 매장에서 뵙겠습니다. 감사합니다 😊`,
          timestamp: nowStr,
        };

        convList[convIndex] = {
          ...c,
          status: "done",
          statusLabel: "예약확정",
          depositStatus,
          reservationId: target.id,
          lastMessage: `🎉 예약 최종 확정 완료 (${target.date} ${target.time})`,
          messages: [...(c.messages || []), confirmMessage],
        };

        localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(convList));
        window.dispatchEvent(new Event(CONVERSATIONS_EVENT));
        upsertConversationToSupabase(convList[convIndex]).catch(() => {});
      }
    } catch (err) {
      console.warn("Failed to update linked conversation on deposit confirmation:", err);
    }

    return { success: true, reservation: updated };
  } catch (e) {
    console.error("Failed to confirm reservation deposit", e);
    return { success: false };
  }
}

/**
 * [7단계 핵심] 원장님 특이사항 승인 및 시술 소요시간 / 추가 요금 원클릭 자동 연장 파이프라인
 */
export function approveReservationWithAdjustment(
  reservationId: string,
  options: {
    durationMinutes?: number;
    extraPrice?: number;
    approvalNote?: string;
    waiveDeposit?: boolean;
    tags?: string[];
  },
): { success: boolean; reservation?: Reservation } {
  if (typeof window === "undefined" || !reservationId) return { success: false };

  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    const list: Reservation[] = raw ? JSON.parse(raw) : [];
    const index = list.findIndex((item) => item.id === reservationId);

    let target: Reservation | undefined = index >= 0 ? list[index] : undefined;
    if (!target) {
      target = [...todayReservations, ...upcomingReservations].find((r) => r.id === reservationId);
    }

    if (!target) return { success: false };
    const nowStr = new Date().toLocaleString("ko-KR", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

    const isWaived = options.waiveDeposit ?? target.depositStatus === "waived";
    const depositStatus = isWaived ? "waived" : "paid";

    const newDuration = options.durationMinutes
      ? `${options.durationMinutes}분`
      : target.duration || "60분";
    const newPrice = options.extraPrice ? target.price + options.extraPrice : target.price;

    const mergedTags = options.tags
      ? cleanReservationTagsList([...(target.tags || []), ...options.tags])
      : target.tags;

    const updated: Reservation = {
      ...target,
      status: "confirmed",
      depositStatus,
      duration: newDuration,
      price: newPrice,
      tags: mergedTags,
      depositConfirmedAt: target.depositConfirmedAt || nowStr,
      confirmedAt: nowStr,
      note: options.approvalNote
        ? `${target.note ? `${target.note} / ` : ""}${options.approvalNote}`
        : target.note
          ? `${target.note} [원장 승인 완료]`
          : `[원장 승인 완료]`,
    };

    if (index >= 0) {
      list[index] = updated;
    } else {
      list.push(updated);
    }
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(RESERVATIONS_EVENT));

    // [5단계 연동] 1차 알림톡(확정 안내) 자동 무인 발송
    try {
      sendReminderNotification({
        reservation: updated,
        type: "confirmed",
        channel: "kakao_alimtalk",
      });
    } catch {
      /* ignore notification error */
    }

    // [6단계] 원장님 상단 알림 센터 알림 추가
    try {
      addAdminNotification({
        type: "deposit_confirmed",
        title: "특이사항 승인 및 예약 확정",
        description: `${updated.customer} 님 (${updated.menu} · ${updated.date} ${updated.time} · ${updated.duration || "60분"}) 승인 완료!`,
        link: "/admin/reservations",
        customerName: updated.customer,
        customerPhone: updated.customerPhone,
        customerTier: updated.customerTier || "regular",
        reservationId: updated.id,
      });
    } catch {
      /* ignore notification error */
    }

    // Asynchronously sync to Supabase DB
    updateReservationInSupabase(updated).catch(() => {});

    // 연동된 고객 대화가 있다면 대화 세션도 'done' 및 확정 안내 메시지 추가
    try {
      const rawConv = localStorage.getItem(CONVERSATIONS_KEY);
      const convList: CustomerConversation[] = rawConv ? JSON.parse(rawConv) : [];
      const convIndex = convList.findIndex(
        (c) =>
          c.id === target.conversationId ||
          c.reservationId === target.id ||
          (c.customer === target.customer &&
            (!c.customerPhone || c.customerPhone === target.customerPhone)),
      );

      if (convIndex >= 0) {
        const c = convList[convIndex];
        const confirmMessage: CustomerChatMessage = {
          id: `sys-approval-confirm-${Date.now()}`,
          role: "assistant",
          content: `🎉 원장님께서 고객님의 예약 특이사항을 확인하고 최종 승인하셨습니다!\n\n• 일정: ${target.date} ${target.time}\n• 시술: ${target.menu} (${newDuration})\n• 결제 금액: ${newPrice.toLocaleString()}원\n\n꼼꼼하고 정성스럽게 준비하여 맞이하겠습니다. 당일 뵙겠습니다! 😊`,
          timestamp: nowStr,
        };

        convList[convIndex] = {
          ...c,
          status: "done",
          statusLabel: "예약확정",
          depositStatus,
          reservationId: target.id,
          lastMessage: `🎉 예약 최종 확정 완료 (${target.date} ${target.time})`,
          messages: [...(c.messages || []), confirmMessage],
        };

        localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(convList));
        window.dispatchEvent(new Event(CONVERSATIONS_EVENT));
        upsertConversationToSupabase(convList[convIndex]).catch(() => {});
      }
    } catch (err) {
      console.warn("Failed to update linked conversation on approval:", err);
    }

    return { success: true, reservation: updated };
  } catch (e) {
    console.error("Failed to approve reservation with adjustment", e);
    return { success: false };
  }
}

/**
 * [7단계 파이프라인] 뒤 예약 충돌 시 고객에게 대안 시간 제안 및 대화창 동기화
 */
export function proposeAlternativeTimeForReservation(
  reservationId: string,
  options: {
    proposedTime: string;
    proposedDate?: string;
    reasonText?: string;
  },
): { success: boolean; reservation?: Reservation; proposalMessage?: string } {
  if (typeof window === "undefined" || !reservationId) return { success: false };

  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    const list: Reservation[] = raw ? JSON.parse(raw) : [];
    const index = list.findIndex((item) => item.id === reservationId);

    let target: Reservation | undefined = index >= 0 ? list[index] : undefined;
    if (!target) {
      target = [...todayReservations, ...upcomingReservations].find((r) => r.id === reservationId);
    }

    if (!target) return { success: false };
    const nowStr = new Date().toLocaleString("ko-KR", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

    const targetDate = options.proposedDate || target.date;
    const proposalMsg = options.reasonText
      ? options.reasonText
      : `안녕하세요 ${target.customer} 고객님! 요청해주신 추가 시술(쏙오프/연장/아트 등)을 꼼꼼히 진행해 드리기 위해 약 20~30분의 추가 시술 시간이 필요합니다. 기존 예약 시간(${target.time}) 뒤에 예약이 이어져 있어, [${targetDate} ${options.proposedTime}]으로 시간을 조정해 드려도 괜찮으실까요? 편하신 시간에 맞춰 안내해 드리겠습니다.`;

    const updated: Reservation = {
      ...target,
      status: "owner-review",
      note: `[대안 시간 제안중: ${targetDate} ${options.proposedTime}] ${target.note ? `${target.note}` : ""}`.trim(),
    };

    if (index >= 0) {
      list[index] = updated;
    } else {
      list.push(updated);
    }
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(RESERVATIONS_EVENT));

    // [6단계] 원장님 상단 알림 센터 알림 추가
    try {
      addAdminNotification({
        type: "rescheduled",
        title: "고객 대안 시간 제안 발송",
        description: `${updated.customer} 님께 [${targetDate} ${options.proposedTime}] 시간 변경 조율 메시지를 전송했습니다.`,
        link: "/admin/conversations",
        customerName: updated.customer,
        customerPhone: updated.customerPhone,
        customerTier: updated.customerTier || "regular",
        reservationId: updated.id,
      });
    } catch {
      /* ignore notification error */
    }

    // Asynchronously sync to Supabase DB
    updateReservationInSupabase(updated).catch(() => {});

    // 연동된 고객 대화에 대안 시간 제안 메시지 추가
    try {
      const rawConv = localStorage.getItem(CONVERSATIONS_KEY);
      const convList: CustomerConversation[] = rawConv ? JSON.parse(rawConv) : [];
      const convIndex = convList.findIndex(
        (c) =>
          c.id === target.conversationId ||
          c.reservationId === target.id ||
          (c.customer === target.customer &&
            (!c.customerPhone || c.customerPhone === target.customerPhone)),
      );

      if (convIndex >= 0) {
        const c = convList[convIndex];
        const msgObj: CustomerChatMessage = {
          id: `sys-time-proposal-${Date.now()}`,
          role: "assistant",
          content: proposalMsg,
          timestamp: nowStr,
        };

        convList[convIndex] = {
          ...c,
          status: "owner-review",
          statusLabel: "시간조율중",
          lastMessage: `[시간 제안] ${targetDate} ${options.proposedTime} 조율 요청`,
          timestamp: "방금 전",
          messages: [...(c.messages || []), msgObj],
        };

        localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(convList));
        window.dispatchEvent(new Event(CONVERSATIONS_EVENT));
        upsertConversationToSupabase(convList[convIndex]).catch(() => {});
      }
    } catch (err) {
      console.warn("Failed to update linked conversation on proposal:", err);
    }

    return { success: true, reservation: updated, proposalMessage: proposalMsg };
  } catch (e) {
    console.error("Failed to propose alternative time", e);
    return { success: false };
  }
}

export interface CancellationPolicyResult {
  canCancelFree: boolean;
  hoursRemaining: number;
  refundAmount: number;
  penaltyAmount: number;
  refundPercentage: number;
  depositAmount: number;
  policyDescription: string;
  isSameDay: boolean;
}

/**
 * [3단계 룰 엔진] 뷰티샵 표준 취소/환불 규정 실시간 계산
 * - 방문 24시간 전: 100% 전액 환불 및 무료 취소/변경
 * - 방문 24시간 이내 / 당일: 노쇼 방지 규정에 따라 예약금 위약금 처리 (환불 불가)
 */
export function calculateCancellationPolicy(
  targetDate: string,
  targetTime: string,
  depositAmountStr = "20,000",
  currentDateTime?: Date,
): CancellationPolicyResult {
  const depositNum =
    typeof depositAmountStr === "number"
      ? depositAmountStr
      : parseInt(String(depositAmountStr).replace(/[^\d]/g, ""), 10) || 20000;

  // 데모 기준 기준 시점: 2026-09-30 10:00:00 (또는 실제 실행 시각)
  const now = currentDateTime || new Date(2026, 8, 30, 10, 0, 0);

  let apptMonth = 8; // Sept (0-based)
  let apptDay = 30;

  const monthMatch = targetDate.match(/(\d{1,2})월\s*(\d{1,2})일/);
  if (monthMatch) {
    apptMonth = parseInt(monthMatch[1], 10) - 1;
    apptDay = parseInt(monthMatch[2], 10);
  } else if (
    targetDate.includes("10-01") ||
    targetDate.includes("10.01") ||
    targetDate.includes("10/01") ||
    targetDate.includes("10/1") ||
    targetDate.includes("내일")
  ) {
    apptMonth = 9; // Oct
    apptDay = 1;
  } else if (
    targetDate.includes("10-02") ||
    targetDate.includes("10.02") ||
    targetDate.includes("모레")
  ) {
    apptMonth = 9;
    apptDay = 2;
  } else if (
    targetDate.includes("10-04") ||
    targetDate.includes("10.04") ||
    targetDate.includes("토")
  ) {
    apptMonth = 9;
    apptDay = 4;
  }

  const [hStr, mStr] = targetTime.split(":");
  const apptH = parseInt(hStr || "14", 10);
  const apptM = parseInt(mStr || "0", 10);

  const apptDate = new Date(2026, apptMonth, apptDay, apptH, apptM, 0);
  const diffMs = apptDate.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  const isSameDay =
    now.getFullYear() === apptDate.getFullYear() &&
    now.getMonth() === apptDate.getMonth() &&
    now.getDate() === apptDate.getDate();

  if (diffHours >= 24) {
    return {
      canCancelFree: true,
      hoursRemaining: Math.max(0, Math.round(diffHours)),
      refundAmount: depositNum,
      penaltyAmount: 0,
      refundPercentage: 100,
      depositAmount: depositNum,
      policyDescription: `방문 약 ${Math.round(diffHours)}시간 전 취소로 예약금(${depositNum.toLocaleString()}원) 100% 전액 환불 대상입니다.`,
      isSameDay: false,
    };
  } else {
    return {
      canCancelFree: false,
      hoursRemaining: Math.max(0, Math.round(diffHours)),
      refundAmount: 0,
      penaltyAmount: depositNum,
      refundPercentage: 0,
      depositAmount: depositNum,
      policyDescription: isSameDay
        ? `방문 당일(시술 ${Math.max(1, Math.round(diffHours))}시간 전) 취소는 노쇼 방지 규정에 따라 예약금(${depositNum.toLocaleString()}원)이 위약금으로 공제됩니다.`
        : `방문 24시간 이내 취소는 매장 운영 규정에 따라 예약금(${depositNum.toLocaleString()}원)이 위약금으로 공제됩니다.`,
      isSameDay,
    };
  }
}

/**
 * [3단계 핵심] 고객 예약 취소 및 원자적 슬롯 즉시 반환(Slot Release)
 */
export function cancelCustomerBooking(
  reservationId: string,
  options?: {
    reason?: string;
    cancelledBy?: "customer" | "owner";
    skipPenalty?: boolean;
  },
): {
  success: boolean;
  policy?: CancellationPolicyResult;
  reservation?: Reservation;
} {
  if (typeof window === "undefined" || !reservationId) return { success: false };

  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    const list: Reservation[] = raw ? JSON.parse(raw) : [];
    const index = list.findIndex((item) => item.id === reservationId);

    let target: Reservation | undefined = index >= 0 ? list[index] : undefined;
    if (!target) {
      target = [...todayReservations, ...upcomingReservations].find((r) => r.id === reservationId);
    }

    if (!target) return { success: false };
    const nowStr = new Date().toLocaleString("ko-KR", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

    const policy = calculateCancellationPolicy(
      target.date,
      target.time,
      target.depositAmount || "20,000",
    );

    const isOwner = options?.cancelledBy === "owner";
    const cancelReason =
      options?.reason || (isOwner ? "매장 원장님 사정 취소" : "고객 일정 변경 취소");
    const refundAmount = options?.skipPenalty ? policy.depositAmount : policy.refundAmount;
    const penaltyAmount = options?.skipPenalty ? 0 : policy.penaltyAmount;

    const updated: Reservation = {
      ...target,
      status: "failed", // 취소 상태 -> additionalBookedIntervals에서 자동 제외되어 슬롯이 즉시 반환됨!
      cancelledAt: nowStr,
      cancellationReason: cancelReason,
      refundAmount,
      penaltyAmount,
      note: target.note
        ? `${target.note} / [취소: ${cancelReason} (환불 ${refundAmount.toLocaleString()}원)]`
        : `[취소: ${cancelReason} (환불 ${refundAmount.toLocaleString()}원)]`,
    };

    if (index >= 0) {
      list[index] = updated;
    } else {
      list.push(updated);
    }
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(RESERVATIONS_EVENT));

    // [6단계] 원장님 상단 알림 센터 알림 추가
    try {
      addAdminNotification({
        type: "cancelled",
        title: "고객 예약 취소 및 슬롯 반환",
        description: `${target.customer} 님 (${target.menu} · ${target.date} ${target.time}) 취소 접수 (사유: ${cancelReason})`,
        link: "/admin/reservations",
        customerName: target.customer,
        customerPhone: target.customerPhone,
        customerTier: target.customerTier || "regular",
        reservationId: target.id,
      });
    } catch {
      /* ignore notification error */
    }

    // Asynchronously sync to Supabase DB
    updateReservationInSupabase(updated).catch(() => {});

    // 연동된 대화방 업데이트 및 취소 안내 발송
    try {
      const rawConv = localStorage.getItem(CONVERSATIONS_KEY);
      const convList: CustomerConversation[] = rawConv ? JSON.parse(rawConv) : [];
      const convIndex = convList.findIndex(
        (c) =>
          c.id === target.conversationId ||
          c.reservationId === target.id ||
          (c.customer === target.customer &&
            (!c.customerPhone || c.customerPhone === target.customerPhone)),
      );

      if (convIndex >= 0) {
        const c = convList[convIndex];
        const cancelMsg: CustomerChatMessage = {
          id: `sys-cancel-${Date.now()}`,
          role: "assistant",
          content: `⚠️ 고객님의 예약 취소가 정상적으로 접수되었습니다.\n\n• 취소 일정: ${target.date} ${target.time}\n• 시술: ${target.menu}\n• 취소 사유: ${cancelReason}\n• 환불 규정: ${policy.policyDescription}\n\n해당 시간대 슬롯은 정상 반환되었습니다. 다음 기회에 매장에서 다시 뵙기를 기대하겠습니다 😊`,
          timestamp: nowStr,
        };

        convList[convIndex] = {
          ...c,
          status: "done",
          statusLabel: "예약취소",
          lastMessage: `⚠️ 예약 취소 완료 (${target.date} ${target.time})`,
          messages: [...(c.messages || []), cancelMsg],
        };

        localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(convList));
        window.dispatchEvent(new Event(CONVERSATIONS_EVENT));
        upsertConversationToSupabase(convList[convIndex]).catch(() => {});
      }
    } catch (err) {
      console.warn("Failed to update linked conversation on cancellation:", err);
    }

    return { success: true, policy, reservation: updated };
  } catch (e) {
    console.error("Failed to cancel customer booking", e);
    return { success: false };
  }
}

/**
 * [3단계 핵심] 고객 예약 일정 변경(Reschedule) 및 기존 슬롯 원자적 반환 ➜ 신규 슬롯 잠금
 */
export function rescheduleCustomerBooking(
  reservationId: string,
  newDate: string,
  newTime: string,
  options?: {
    newIsoDate?: string;
    reason?: string;
  },
): {
  success: boolean;
  reservation?: Reservation;
} {
  if (typeof window === "undefined" || !reservationId) return { success: false };

  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    const list: Reservation[] = raw ? JSON.parse(raw) : [];
    const index = list.findIndex((item) => item.id === reservationId);

    let target: Reservation | undefined = index >= 0 ? list[index] : undefined;
    if (!target) {
      target = [...todayReservations, ...upcomingReservations].find((r) => r.id === reservationId);
    }

    if (!target) return { success: false };
    const oldSchedule = `${target.date} ${target.time}`;
    const nowStr = new Date().toLocaleString("ko-KR", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

    const isTomorrow =
      newDate.includes("10-01") ||
      newDate.includes("10.01") ||
      newDate.includes("10/01") ||
      newDate.includes("내일");
    const targetIsoDate = options?.newIsoDate || (isTomorrow ? "2026-10-01" : "2026-09-30");

    const updated: Reservation = {
      ...target,
      date: newDate,
      time: newTime,
      isoDate: targetIsoDate,
      rescheduledAt: nowStr,
      note: target.note
        ? `${target.note} / [일정 변경: ${oldSchedule} ➜ ${newDate} ${newTime}]`
        : `[일정 변경: ${oldSchedule} ➜ ${newDate} ${newTime}]`,
    };

    if (index >= 0) {
      list[index] = updated;
    } else {
      list.push(updated);
    }
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(RESERVATIONS_EVENT));

    // [5단계 연동] 일정 변경 즉시 신규 일정 알림톡 자동 발송 기록
    try {
      sendReminderNotification({
        reservation: updated,
        type: "confirmed",
        channel: "kakao_alimtalk",
      });
    } catch (e) {
      console.warn("Failed to send rescheduled reminder", e);
    }

    // [6단계] 원장님 상단 알림 센터 알림 추가
    try {
      addAdminNotification({
        type: "rescheduled",
        title: "고객 일정 변경",
        description: `${target.customer} 님이 [${oldSchedule}] ➜ [${newDate} ${newTime}]으로 일정을 변경했습니다.`,
        link: "/admin/reservations",
        customerName: target.customer,
        customerPhone: target.customerPhone,
        customerTier: target.customerTier || "regular",
        reservationId: target.id,
      });
    } catch {
      /* ignore notification error */
    }

    // Asynchronously sync to Supabase DB
    updateReservationInSupabase(updated).catch(() => {});

    // 연동된 대화방 업데이트 및 일정 변경 알림 발송
    try {
      const rawConv = localStorage.getItem(CONVERSATIONS_KEY);
      const convList: CustomerConversation[] = rawConv ? JSON.parse(rawConv) : [];
      const convIndex = convList.findIndex(
        (c) =>
          c.id === target.conversationId ||
          c.reservationId === target.id ||
          (c.customer === target.customer &&
            (!c.customerPhone || c.customerPhone === target.customerPhone)),
      );

      if (convIndex >= 0) {
        const c = convList[convIndex];
        const rescheduleMsg: CustomerChatMessage = {
          id: `sys-reschedule-${Date.now()}`,
          role: "assistant",
          content: `✨ 고객님의 예약 일정이 정상적으로 변경되었습니다.\n\n• 변경 전: ${oldSchedule}\n• 변경 후: ${newDate} ${newTime}\n• 시술: ${target.menu}\n\n기존 슬롯은 즉시 반환되었으며 새 일정으로 정상 확정되었습니다. 새로운 예약 일시에 매장에서 뵙겠습니다 😊`,
          timestamp: nowStr,
        };

        convList[convIndex] = {
          ...c,
          lastMessage: `✨ 예약 일정 변경 완료 (${newDate} ${newTime})`,
          summary: c.summary
            ? {
                ...c.summary,
                date: newDate,
                time: newTime,
              }
            : undefined,
          messages: [...(c.messages || []), rescheduleMsg],
        };

        localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(convList));
        window.dispatchEvent(new Event(CONVERSATIONS_EVENT));
        upsertConversationToSupabase(convList[convIndex]).catch(() => {});
      }
    } catch (err) {
      console.warn("Failed to update linked conversation on reschedule:", err);
    }

    return { success: true, reservation: updated };
  } catch (e) {
    console.error("Failed to reschedule customer booking", e);
    return { success: false };
  }
}

/**
 * 고객과 AI의 실시간 채팅 대화 세션 저장 (어드민 대화 관리와 실시간 동기화)
 */
export function saveCustomerConversation(conv: CustomerConversation) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    const list: CustomerConversation[] = raw ? JSON.parse(raw) : [];
    const existingIndex = list.findIndex((c) => c.id === conv.id);

    if (existingIndex >= 0) {
      list[existingIndex] = {
        ...list[existingIndex],
        ...conv,
        messages: conv.messages,
        lastMessage: conv.lastMessage,
        timestamp: conv.timestamp,
        status: conv.status,
        statusLabel: conv.statusLabel,
      };
    } else {
      list.unshift(conv);
    }

    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(CONVERSATIONS_EVENT));

    // Asynchronously sync to Supabase DB
    upsertConversationToSupabase(conv).catch(() => {});
  } catch (e) {
    console.error("Failed to save customer conversation", e);
  }
}

/**
 * 저장된 고객 대화 목록 가져오기
 */
export function getCustomerConversations(shopSlug?: string): CustomerConversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    const list: CustomerConversation[] = raw ? JSON.parse(raw) : [];
    if (shopSlug) {
      return list.filter((c) => !c.shopSlug || c.shopSlug === shopSlug);
    }
    return list;
  } catch {
    return [];
  }
}

/**
 * 고객 대화 상태 변경 (조율완료, 확인필요, 대기중 등)
 */
export function updateCustomerConversationStatus(
  id: string,
  status: "done" | "ai-coordinating" | "owner-review",
  statusLabel?: string,
) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    const list: CustomerConversation[] = raw ? JSON.parse(raw) : [];
    const target = list.find((c) => c.id === id);
    if (target) {
      target.status = status;
      if (statusLabel) target.statusLabel = statusLabel;
      localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(list));
      window.dispatchEvent(new Event(CONVERSATIONS_EVENT));

      // Asynchronously sync to Supabase DB
      upsertConversationToSupabase(target).catch(() => {});
    }
  } catch (e) {
    console.error("Failed to update conversation status", e);
  }
}

/**
 * 고객 대화 삭제 (로컬스토리지 및 Supabase DB 동시 반영)
 */
export function deleteCustomerConversation(id: string) {
  if (typeof window === "undefined" || !id) return;
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    const list: CustomerConversation[] = raw ? JSON.parse(raw) : [];
    const filtered = list.filter((c) => c.id !== id);
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(filtered));
    window.dispatchEvent(new Event(CONVERSATIONS_EVENT));

    // Asynchronously delete from Supabase DB
    deleteConversationFromSupabase(id).catch(() => {});
  } catch (e) {
    console.error("Failed to delete customer conversation", e);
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
 * 시스템 예약어 목록 (해당 슬러그는 매장 링크로 사용 불가)
 */
export const RESERVED_SLUGS = [
  "admin",
  "api",
  "about",
  "guide",
  "experience",
  "beta",
  "booking",
  "intro",
  "login",
  "register-shop",
  "settings",
  "reservations",
  "pricing",
  "terms",
  "privacy",
  "auth",
  "static",
  "favicon",
  "robots",
];

export interface SlugCheckResult {
  available: boolean;
  reason?: string;
  suggestion?: string;
}

/**
 * 영문 예약 링크 슬러그 실시간 중복 및 유효성 검사
 */
export function checkSlugAvailability(rawSlug: string, currentShopSlug?: string): SlugCheckResult {
  const slug = sanitizeShopSlug(rawSlug);
  if (!slug) {
    return { available: false, reason: "영문 주소를 입력해 주세요." };
  }
  if (slug.length < 3) {
    return { available: false, reason: "최소 3글자 이상이어야 합니다." };
  }
  if (RESERVED_SLUGS.includes(slug)) {
    return {
      available: false,
      reason: `'${slug}'는 시스템 예약 주소로 사용할 수 없습니다.`,
      suggestion: `${slug}-shop`,
    };
  }

  // Check client-side collision in checkon_all_shops
  if (typeof window !== "undefined") {
    try {
      const allRaw = localStorage.getItem("checkon_all_shops");
      if (allRaw) {
        const allShops: Record<string, ShopProfile> = JSON.parse(allRaw);
        if (allShops[slug] && (!currentShopSlug || currentShopSlug !== slug)) {
          return {
            available: false,
            reason: `'${slug}' 주소는 이미 등록된 매장이 사용 중입니다.`,
            suggestion: `${slug}2`,
          };
        }
      }
    } catch {
      // ignore
    }
  }

  return { available: true };
}

/**
 * 서버 사이드 메타데이터 생성용 ShopProfile 추출
 */
export function getShopMetadata(slug: string): ShopProfile {
  if (slug === "momo-nail") {
    return DEFAULT_SHOP_PROFILE;
  }
  return {
    ...DEFAULT_SHOP_PROFILE,
    slug,
    name: `매장 (${slug})`,
  };
}

/**
 * 매장 프로필 상태 구독 React Hook
 */
export function useShopProfile(explicitUid?: string) {
  const [shop, setShop] = useState<ShopProfile>(DEFAULT_SHOP_PROFILE);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setShop(getStoredShopProfile(explicitUid));

    // Asynchronously fetch remote profile from Supabase if ownerUid is present
    if (explicitUid) {
      fetchShopByOwnerFromSupabase(explicitUid).then((remoteShop) => {
        if (remoteShop) {
          setShop(remoteShop);
          try {
            const key = getUserStorageKey(explicitUid);
            localStorage.setItem(key, JSON.stringify(remoteShop));
          } catch {
            // ignore
          }
        }
      });
    }

    const handleUpdate = () => {
      setShop(getStoredShopProfile(explicitUid));
    };

    window.addEventListener(EVENT_KEY, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener(EVENT_KEY, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [explicitUid]);

  const updateShop = useCallback(
    (updates: Partial<ShopProfile>) => {
      const result = setStoredShopProfile(updates, explicitUid);
      setShop(result);
      return result;
    },
    [explicitUid],
  );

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
  // Always initialize with deterministic baseline on both SSR and client first render
  const [shop, setShop] = useState<ShopProfile>(() => ({
    ...DEFAULT_SHOP_PROFILE,
    slug,
  }));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setShop(getShopBySlug(slug));

    // Asynchronously fetch fresh remote shop from Supabase DB
    fetchShopBySlugFromSupabase(slug).then((remoteShop) => {
      if (remoteShop) {
        setShop(remoteShop);
      }
    });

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

/**
 * 고객 예약 신청 완료 시 회원 관리(CRM) 자동 등록 및 업데이트
 */
export async function recordCustomerBookingCRM(params: {
  shopSlug: string;
  name: string;
  phone: string;
  menuName: string;
  price: number;
  date: string;
}): Promise<Customer> {
  const { shopSlug, name, phone, menuName, price, date } = params;
  const cleanPhone = (phone || "").trim();
  const cleanDigits = cleanPhone.replace(/[^0-9]/g, "");

  // 1. Supabase 원격 DB에서 기존 회원 조회
  let existingCust: Customer | null = null;
  if (cleanDigits) {
    existingCust = await findCustomerByPhone(cleanPhone, shopSlug);
  }

  // 2. LocalStorage에서 기존 회원 조회
  const localKeys = ["checkon_customers_data"];
  if (typeof window !== "undefined") {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("checkon_customers_data")) {
          if (!localKeys.includes(k)) localKeys.push(k);
        }
      }
    } catch {
      // ignore
    }
  }

  if (!existingCust && typeof window !== "undefined") {
    for (const key of localKeys) {
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const list: Customer[] = JSON.parse(raw);
          const found = list.find((c) => {
            const cDigits = (c.phone || "").replace(/[^0-9]/g, "");
            return cleanDigits && cDigits ? cDigits === cleanDigits : c.name === name;
          });
          if (found) {
            existingCust = found;
            break;
          }
        }
      } catch {
        // ignore
      }
    }
  }

  // 3. 기존 회원이면 방문 횟수 및 이용 금액 누적 갱신, 신규면 첫 등록
  let updatedCust: Customer;
  if (existingCust) {
    const nextVisitCount = (existingCust.visitCount || 1) + 1;
    const nextTotalSpent = (existingCust.totalSpent || 0) + (price || 0);
    const recentMenus = Array.from(
      new Set([menuName, ...(existingCust.recentMenus || [])].filter(Boolean)),
    ).slice(0, 5);

    // 단골/VIP 자동 등급 상향
    let nextTier: CustomerTier = existingCust.tier;
    if (existingCust.isBlacklisted) {
      nextTier = "blacklisted";
    } else if (nextVisitCount >= 5 || nextTotalSpent >= 300000) {
      nextTier = "vip";
    } else if (nextVisitCount >= 2) {
      nextTier = "regular";
    } else {
      nextTier = "new";
    }

    const aiTags = cleanReservationTagsList(
      Array.from(new Set([...(existingCust.aiTags || []), menuName])).slice(0, 3),
    );

    updatedCust = {
      ...existingCust,
      name: name || existingCust.name,
      phone: cleanPhone || existingCust.phone,
      tier: nextTier,
      visitCount: nextVisitCount,
      totalSpent: nextTotalSpent,
      lastVisitDate: date || existingCust.lastVisitDate,
      recentMenus,
      aiTags,
      aiSummary: existingCust.aiSummary
        ? `${existingCust.aiSummary.slice(0, 180)} · [${date || "최근"}] ${menuName} 예약 접수`
        : `총 ${nextVisitCount}회 방문. 최근 희망 시술: ${menuName}`,
    };
  } else {
    // 신규 고객 최초 자동 등록
    const custId = `c-auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const avatar = (name || "고").slice(0, 1);
    updatedCust = {
      id: custId,
      name: name || "고객",
      phone: cleanPhone,
      tier: "new",
      avatarText: avatar,
      visitCount: 1,
      totalSpent: price || 0,
      lastVisitDate: date || new Date().toISOString().slice(0, 10),
      aiSummary: `첫 방문 접수 고객. 희망 시술: ${menuName}`,
      aiTags: cleanReservationTagsList([menuName]).slice(0, 3),
      managerNotes: "",
      managerTags: [],
      isBlacklisted: false,
      recentMenus: [menuName],
    };
  }

  // 4. 로컬스토리지 저장 및 실시간 이벤트 발생
  if (typeof window !== "undefined") {
    for (const key of localKeys) {
      try {
        const raw = localStorage.getItem(key);
        const list: Customer[] = raw ? JSON.parse(raw) : [];
        const idx = list.findIndex((c) => c.id === updatedCust.id);
        if (idx >= 0) {
          list[idx] = updatedCust;
        } else {
          list.unshift(updatedCust);
        }
        localStorage.setItem(key, JSON.stringify(list));
      } catch {
        // ignore
      }
    }
    window.dispatchEvent(new Event(CUSTOMERS_EVENT));
  }

  // 5. Supabase 클라우드 DB 비동기 동기화
  try {
    await upsertCustomerToSupabase(updatedCust, shopSlug);
  } catch (err) {
    console.warn("Failed to auto-upsert customer to Supabase:", err);
  }

  return updatedCust;
}
