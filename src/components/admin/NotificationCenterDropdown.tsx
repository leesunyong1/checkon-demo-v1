"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Calendar,
  MessageSquare,
  AlertTriangle,
  Zap,
  Send,
  X,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import {
  type AdminNotification,
  type AdminNotificationType,
  getAdminNotifications,
  markAdminNotificationAsRead,
  markAllAdminNotificationsAsRead,
  formatRelativeTime,
  ADMIN_NOTIFICATIONS_EVENT,
} from "@/lib/admin-notifications";

interface NotificationCenterDropdownProps {
  className?: string;
  buttonClassName?: string;
}

export function NotificationCenterDropdown({
  className = "",
  buttonClassName = "",
}: NotificationCenterDropdownProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync notifications
  useEffect(() => {
    const sync = () => setNotifications(getAdminNotifications());
    sync();
    window.addEventListener(ADMIN_NOTIFICATIONS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ADMIN_NOTIFICATIONS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredNotifications =
    filter === "unread" ? notifications.filter((n) => !n.read) : notifications;

  const handleItemClick = (noti: AdminNotification) => {
    markAdminNotificationAsRead(noti.id);
    setIsOpen(false);
    if (noti.link) {
      router.push(noti.link);
    }
  };

  const getNotificationIcon = (type: AdminNotificationType) => {
    switch (type) {
      case "new_booking":
        return <Calendar className="h-4 w-4 text-emerald-500" />;
      case "deposit_pending":
        return <Clock className="h-4 w-4 text-amber-500" />;
      case "deposit_confirmed":
        return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
      case "rescheduled":
        return <Zap className="h-4 w-4 text-blue-500" />;
      case "cancelled":
        return <AlertTriangle className="h-4 w-4 text-rose-500" />;
      case "customer_inquiry":
        return <MessageSquare className="h-4 w-4 text-purple-500" />;
      case "reminder_sent":
        return <Send className="h-4 w-4 text-indigo-500" />;
      default:
        return <Bell className="h-4 w-4 text-zinc-500" />;
    }
  };

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`relative flex h-9 w-9 items-center justify-center rounded-xl transition-all cursor-pointer select-none active:scale-95 ${
          isOpen
            ? "bg-white/20 text-white dark:bg-zinc-800"
            : "hover:bg-white/10 text-white dark:text-zinc-300"
        } ${buttonClassName}`}
        aria-label="알림 센터 열기"
        title="실시간 알림 센터"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-extrabold text-white shadow-xs animate-in zoom-in-50">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-zinc-900 dark:text-zinc-100">
          {/* Header */}
          <div className="p-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/70 dark:bg-zinc-900/70">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xs sm:text-sm text-foreground flex items-center gap-1.5">
                <Bell className="h-4 w-4 text-emerald-500" />
                실시간 알림 센터
              </span>
              {unreadCount > 0 && (
                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-400">
                  {unreadCount}건 미확인
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllAdminNotificationsAsRead()}
                  className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  모두 읽음
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-xs cursor-pointer p-0.5"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="px-3 py-2 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center gap-1 bg-white dark:bg-zinc-900 text-xs">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer text-[11px] ${
                filter === "all"
                  ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900"
                  : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              전체 ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer text-[11px] ${
                filter === "unread"
                  ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900"
                  : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              미확인 ({unreadCount})
            </button>
          </div>

          {/* Notification List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/60">
            {filteredNotifications.length === 0 ? (
              <div className="py-10 text-center space-y-1.5 text-zinc-400">
                <p className="text-xs font-semibold">새로운 알림이 없습니다.</p>
                <p className="text-[10px] text-zinc-500">
                  고객 예약, 일정 변경, 입금 요청이 발생하면 실시간으로 표시됩니다.
                </p>
              </div>
            ) : (
              filteredNotifications.map((noti) => (
                <div
                  key={noti.id}
                  onClick={() => handleItemClick(noti)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") handleItemClick(noti);
                  }}
                  className={`p-3 flex items-start gap-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition-colors cursor-pointer text-left relative ${
                    !noti.read
                      ? "bg-emerald-500/[0.04] dark:bg-emerald-500/[0.08]"
                      : "bg-white dark:bg-zinc-900"
                  }`}
                >
                  {/* Icon Box */}
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800">
                    {getNotificationIcon(noti.type)}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-extrabold text-xs text-foreground truncate">
                          {noti.title}
                        </span>
                        {noti.customerTier && (
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded shrink-0 ${
                              noti.customerTier === "vip"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                : noti.customerTier === "regular"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                  : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                            }`}
                          >
                            {noti.customerTier === "vip"
                              ? "VIP"
                              : noti.customerTier === "regular"
                                ? "단골"
                                : "신규"}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-zinc-400 tabular-nums shrink-0 font-medium">
                        {formatRelativeTime(noti.timestamp)}
                      </span>
                    </div>

                    <p className="text-[11px] text-zinc-600 dark:text-zinc-300 line-clamp-2 leading-relaxed">
                      {noti.description}
                    </p>
                  </div>

                  {/* Unread dot */}
                  {!noti.read && (
                    <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0 mt-1.5 shadow-xs" />
                  )}
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/70 flex items-center justify-between text-[10px] text-zinc-400">
            <span className="flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-emerald-500" />
              <span>체크온 24시간 실시간 무인 모니터링 가동 중</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                router.push("/admin/reservations");
              }}
              className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
            >
              <span>전체 예약 장부</span>
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

