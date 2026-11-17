"use client";

export type AdminNotificationType =
  | "new_booking"
  | "deposit_pending"
  | "deposit_confirmed"
  | "rescheduled"
  | "cancelled"
  | "customer_inquiry"
  | "reminder_sent";

export interface AdminNotification {
  id: string;
  type: AdminNotificationType;
  title: string;
  description: string;
  timestamp: string; // ISO string
  read: boolean;
  link: string; // navigation target
  customerName?: string;
  customerPhone?: string;
  customerTier?: string; // "vip" | "regular" | "new"
  reservationId?: string;
}

const STORAGE_KEY = "checkon_admin_notifications";
export const ADMIN_NOTIFICATIONS_EVENT = "checkon_admin_notifications_updated";

// Default realistic seed notifications
const DEFAULT_NOTIFICATIONS: AdminNotification[] = [
  {
    id: "seed-noti-1",
    type: "rescheduled",
    title: "고객 일정 변경",
    description: "이지은 고객님이 일정을 16:00 타임으로 변경했습니다.",
    timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(), // 12 mins ago
    read: false,
    link: "/admin/reservations",
    customerName: "이지은",
    customerTier: "vip",
  },
  {
    id: "seed-noti-2",
    type: "deposit_pending",
    title: "예약금 확인 대기",
    description: "박서현 고객님 (젤 네일 기본 케어 · 예약금 20,000원 입금대기)",
    timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(), // 45 mins ago
    read: false,
    link: "/admin/reservations",
    customerName: "박서현",
    customerTier: "regular",
  },
  {
    id: "seed-noti-3",
    type: "reminder_sent",
    title: "D-1 리마인더 자동 발송",
    description: "정수민 고객님께 내일 방문 D-1 알림이 자동 전송되었습니다.",
    timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2 hours ago
    read: true,
    link: "/admin/reservations",
    customerName: "정수민",
    customerTier: "regular",
  },
  {
    id: "seed-noti-4",
    type: "customer_inquiry",
    title: "대표님 확인 필요 문의",
    description: "한가인 고객님이 특이사항 상담을 요청했습니다.",
    timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(), // 4 hours ago
    read: true,
    link: "/admin/conversations?filter=owner-review",
    customerName: "한가인",
    customerTier: "new",
  },
];

export function getAdminNotifications(): AdminNotification[] {
  if (typeof window === "undefined") return DEFAULT_NOTIFICATIONS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_NOTIFICATIONS));
      return DEFAULT_NOTIFICATIONS;
    }
    const list: AdminNotification[] = JSON.parse(raw);
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

export function addAdminNotification(
  params: Omit<AdminNotification, "id" | "timestamp" | "read"> & {
    id?: string;
    timestamp?: string;
  },
): AdminNotification {
  const newNoti: AdminNotification = {
    id: params.id || `admin-noti-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: params.type,
    title: params.title,
    description: params.description,
    timestamp: params.timestamp || new Date().toISOString(),
    read: false,
    link: params.link,
    customerName: params.customerName,
    customerPhone: params.customerPhone,
    customerTier: params.customerTier,
    reservationId: params.reservationId,
  };

  if (typeof window !== "undefined") {
    try {
      const list = getAdminNotifications();
      // 중복 방지 (동일 ID 또는 30초 이내 동일 내용)
      const isDuplicate = list.some(
        (n) =>
          n.id === newNoti.id ||
          (n.type === newNoti.type &&
            n.description === newNoti.description &&
            Math.abs(new Date(n.timestamp).getTime() - new Date(newNoti.timestamp).getTime()) <
              30000),
      );

      if (!isDuplicate) {
        list.unshift(newNoti);
        // 최대 100개 보관
        const trimmed = list.slice(0, 100);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
        window.dispatchEvent(new Event(ADMIN_NOTIFICATIONS_EVENT));
      }
    } catch (e) {
      console.error("Failed to add admin notification", e);
    }
  }

  return newNoti;
}

export function markAdminNotificationAsRead(id: string): void {
  if (typeof window === "undefined" || !id) return;
  try {
    const list = getAdminNotifications();
    const updated = list.map((item) => (item.id === id ? { ...item, read: true } : item));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(ADMIN_NOTIFICATIONS_EVENT));
  } catch (e) {
    console.error("Failed to mark admin notification as read", e);
  }
}

export function markAllAdminNotificationsAsRead(): void {
  if (typeof window === "undefined") return;
  try {
    const list = getAdminNotifications();
    const updated = list.map((item) => ({ ...item, read: true }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(ADMIN_NOTIFICATIONS_EVENT));
  } catch (e) {
    console.error("Failed to mark all admin notifications as read", e);
  }
}

export function clearAdminNotifications(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    window.dispatchEvent(new Event(ADMIN_NOTIFICATIONS_EVENT));
  } catch (e) {
    console.error("Failed to clear admin notifications", e);
  }
}

export function getUnreadAdminNotificationCount(): number {
  const list = getAdminNotifications();
  return list.filter((n) => !n.read).length;
}

/**
 * 상대 시간 표시 헬퍼 (예: "방금 전", "5분 전", "2시간 전")
 */
export function formatRelativeTime(isoString: string): string {
  try {
    const now = Date.now();
    const target = new Date(isoString).getTime();
    const diffSec = Math.floor((now - target) / 1000);

    if (diffSec < 60) return "방금 전";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}분 전`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour}시간 전`;
    const diffDays = Math.floor(diffHour / 24);
    if (diffDays < 7) return `${diffDays}일 전`;
    return new Date(isoString).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" });
  } catch {
    return "";
  }
}
