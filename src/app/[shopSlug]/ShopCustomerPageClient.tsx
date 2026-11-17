"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import {
  Store,
  CheckCircle2,
  Clock,
  Phone,
  MapPin,
  Calendar as CalendarIcon,
  Send,
  MessageSquare,
  CreditCard,
  Copy,
  Check,
  Share2,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  X,
  Info,
  Tag,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  Gift,
  RotateCcw,
  AlertCircle,
  AlertTriangle,
  ShoppingBag,
  HelpCircle,
  Ticket,
  Flame,
} from "lucide-react";
import { toast } from "sonner";
import {
  useShopBySlug,
  saveCustomerBooking,
  getCustomerBookings,
  getBlockedSlots,
  cancelCustomerBooking,
  rescheduleCustomerBooking,
  calculateCancellationPolicy,
  RESERVATIONS_EVENT,
  BLOCKED_SLOTS_EVENT,
  type BlockedSlot,
  saveCustomerConversation,
  recordCustomerBookingCRM,
  getShopBookingUrl,
  type ShopMenuItem,
  type CustomerConversation,
  DEFAULT_MENU_ITEMS,
} from "@/lib/shop-store";
import { type Reservation, type Customer, getReservationTags } from "@/lib/demo-data";
import { ChatMessage, sendBookingChatMessage } from "@/lib/gemini-booking-service";
import {
  type BookingSummaryData,
  getAvailableSlotsForDay,
  checkSlotAvailability,
  generateShopSlots,
  type BookedSlotInterval,
  type SlotAvailabilityResult,
  allBusinessSlots,
} from "@/lib/virtual-shop-data";

interface ShopCustomerPageClientProps {
  slug: string;
}

const AVAILABLE_DATES = [
  {
    dateStr: "2026-09-30 (화)",
    shortDate: "09.30",
    day: "30",
    dow: "화",
    label: "오늘",
    available: true,
  },
  {
    dateStr: "2026-10-01 (수)",
    shortDate: "10.01",
    day: "01",
    dow: "수",
    label: "내일",
    available: true,
  },
  { dateStr: "2026-10-02 (목)", shortDate: "10.02", day: "02", dow: "목", available: true },
  {
    dateStr: "2026-10-03 (금)",
    shortDate: "10.03",
    day: "03",
    dow: "금",
    label: "개천절",
    available: true,
  },
  { dateStr: "2026-10-04 (토)", shortDate: "10.04", day: "04", dow: "토", available: true },
  {
    dateStr: "2026-10-05 (일)",
    shortDate: "10.05",
    day: "05",
    dow: "일",
    label: "정기휴무",
    available: false,
  },
  { dateStr: "2026-10-06 (월)", shortDate: "10.06", day: "06", dow: "월", available: true },
];

export default function ShopCustomerPageClient({ slug }: ShopCustomerPageClientProps) {
  const { shop, mounted } = useShopBySlug(slug);

  // Chat interactive date tab state
  const [chatActiveDateTab, setChatActiveDateTab] = useState<"today" | "tomorrow">("today");

  // Selected treatment menu (filter out isHidden for customers)
  const rawMenuList: ShopMenuItem[] =
    shop.menuItems && shop.menuItems.length > 0 ? shop.menuItems : DEFAULT_MENU_ITEMS;
  const menuList = useMemo(() => {
    const visible = rawMenuList.filter((m) => !m.isHidden);
    return visible.length > 0 ? visible : rawMenuList;
  }, [rawMenuList]);

  const [selectedMenu, setSelectedMenu] = useState<ShopMenuItem>(() => {
    return menuList.find((m) => !m.isSoldOut) || menuList[0] || DEFAULT_MENU_ITEMS[0];
  });

  // 실시간 예약 이벤트 구독 (다른 고객이나 탭에서 예약 발생 시 즉시 감지하여 슬롯 동기화)
  const [reservationsVersion, setReservationsVersion] = useState(0);

  useEffect(() => {
    const handleSync = () => setReservationsVersion((v) => v + 1);
    window.addEventListener(RESERVATIONS_EVENT, handleSync);
    window.addEventListener(BLOCKED_SLOTS_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(RESERVATIONS_EVENT, handleSync);
      window.removeEventListener(BLOCKED_SLOTS_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  // 실제 저장된 실시간 고객 예약 및 원장님 차단 스케줄을 오늘/내일 인터벌로 파싱 (중복 예약 방지 연동)
  const additionalBookedIntervals = useMemo(() => {
    const list = getCustomerBookings();
    const todayList: BookedSlotInterval[] = [];
    const tomorrowList: BookedSlotInterval[] = [];

    for (const r of list) {
      if (r.status === "failed") continue;
      const isToday =
        r.date?.includes("09-30") ||
        r.date?.includes("09.30") ||
        r.date?.includes("오늘") ||
        r.isoDate === "2026-09-30";
      const isTomorrow =
        r.date?.includes("10-01") ||
        r.date?.includes("10.01") ||
        r.date?.includes("내일") ||
        r.isoDate === "2026-10-01";

      const durMatch = (r.duration || "").match(/(\d+)/);
      const durMin = durMatch ? parseInt(durMatch[1], 10) : 60;

      if (r.time) {
        const [sh, sm] = r.time.split(":").map(Number);
        const startVal = (sh || 0) * 60 + (sm || 0);
        const endVal = startVal + durMin;
        const eh = Math.floor(endVal / 60);
        const em = endVal % 60;
        const endStr = `${String(eh).padStart(2, "0")}:${String(em).padStart(2, "0")}`;

        const interval: BookedSlotInterval = {
          start: r.time,
          end: endStr,
          customer: r.customer,
          menu: r.menu,
          durationMinutes: durMin,
        };

        if (isToday) todayList.push(interval);
        if (isTomorrow) tomorrowList.push(interval);
      }
    }

    // [4단계] 원장님 커스텀 차단 스케줄 슬롯 연동
    const blockedList = getBlockedSlots(shop.slug);
    for (const b of blockedList) {
      const isToday =
        b.date?.includes("09-30") ||
        b.date?.includes("09.30") ||
        b.date?.includes("9월 30일") ||
        b.date?.includes("오늘") ||
        b.isoDate === "2026-09-30";
      const isTomorrow =
        b.date?.includes("10-01") ||
        b.date?.includes("10.01") ||
        b.date?.includes("10월 1일") ||
        b.date?.includes("내일") ||
        b.isoDate === "2026-10-01";

      const [sh, sm] = b.startTime.split(":").map(Number);
      const [eh, em] = b.endTime.split(":").map(Number);
      const dur = eh * 60 + (em || 0) - (sh * 60 + (sm || 0));

      const interval: BookedSlotInterval = {
        start: b.startTime,
        end: b.endTime,
        customer: `[원장님 개인 일정: ${b.reason}]`,
        menu: b.reason,
        durationMinutes: dur > 0 ? dur : 60,
        isBlocked: true,
        blockReason: b.reason,
      };

      if (isToday) todayList.push(interval);
      if (isTomorrow) tomorrowList.push(interval);
    }

    void reservationsVersion;
    return { today: todayList, tomorrow: tomorrowList };
  }, [reservationsVersion, shop.slug]);

  // 실시간 실제 예약 가능 슬롯 동적 계산 (매장 운영 규칙 실시간 동기화 + 실시간 예약 잠금)
  const todayAvailableSlots = useMemo(() => {
    return getAvailableSlotsForDay("today", {
      bufferMinutes: shop.bufferTimeEnabled === false ? 0 : (shop.bufferTimeMinutes ?? 15),
      closedDays: shop.closedDays || ["일"],
      additionalBooked: additionalBookedIntervals.today,
      treatmentDurationMinutes: selectedMenu?.durationMinutes || 60,
      openTime: shop.openTime || "10:00",
      closeTime: shop.closeTime || "20:00",
      intervalMinutes: shop.slotIntervalMinutes || 30,
      breakTimeEnabled: shop.breakTimeEnabled ?? true,
      breakTimeStart: shop.breakTimeStart || "13:00",
      breakTimeEnd: shop.breakTimeEnd || "14:00",
    });
  }, [
    shop.bufferTimeEnabled,
    shop.bufferTimeMinutes,
    shop.closedDays,
    shop.openTime,
    shop.closeTime,
    shop.slotIntervalMinutes,
    shop.breakTimeEnabled,
    shop.breakTimeStart,
    shop.breakTimeEnd,
    additionalBookedIntervals.today,
    selectedMenu?.durationMinutes,
  ]);

  const tomorrowAvailableSlots = useMemo(() => {
    return getAvailableSlotsForDay("tomorrow", {
      bufferMinutes: shop.bufferTimeEnabled === false ? 0 : (shop.bufferTimeMinutes ?? 15),
      closedDays: shop.closedDays || ["일"],
      additionalBooked: additionalBookedIntervals.tomorrow,
      treatmentDurationMinutes: selectedMenu?.durationMinutes || 60,
      openTime: shop.openTime || "10:00",
      closeTime: shop.closeTime || "20:00",
      intervalMinutes: shop.slotIntervalMinutes || 30,
      breakTimeEnabled: shop.breakTimeEnabled ?? true,
      breakTimeStart: shop.breakTimeStart || "13:00",
      breakTimeEnd: shop.breakTimeEnd || "14:00",
    });
  }, [
    shop.bufferTimeEnabled,
    shop.bufferTimeMinutes,
    shop.closedDays,
    shop.openTime,
    shop.closeTime,
    shop.slotIntervalMinutes,
    shop.breakTimeEnabled,
    shop.breakTimeStart,
    shop.breakTimeEnd,
    additionalBookedIntervals.tomorrow,
    selectedMenu?.durationMinutes,
  ]);

  // 대화창 상단 스마트 체크 바용 슬롯 (오직 실제 예약 가능한 슬롯만 버튼으로 생성)
  const activeChatSlots = useMemo(() => {
    const slots = chatActiveDateTab === "today" ? todayAvailableSlots : tomorrowAvailableSlots;
    return slots.map((time, idx, arr) => {
      let label = "가능";
      const h = parseInt(time.split(":")[0], 10);
      if (idx === arr.length - 1) label = "마지막";
      else if (h < 12) label = "오전";
      else if (time === "14:00" || time === "16:00") label = "추천";
      else if (h >= 17) label = "인기";
      return { time, label };
    });
  }, [chatActiveDateTab, todayAvailableSlots, tomorrowAvailableSlots]);

  // 중복 예약 충돌 발생 시 대안 유도 카드 상태
  const [conflictNotice, setConflictNotice] = useState<{
    requestedTime: string;
    reason: string;
    nextBestSlot: string | null;
    suggestedSlots: string[];
  } | null>(null);

  // 대안 슬롯 원클릭 변경 핸들러
  const handleApplyNextBestSlot = (newTime: string) => {
    setSelectedTime(newTime);
    setSummary((prev) => ({
      ...prev,
      time: newTime,
    }));
    setConflictNotice(null);
    toast.success(`대안 시간인 ${newTime}으로 변경되었습니다 ✨`);
    handleSendMessage(`${newTime}으로 변경해서 예약 계속 진행할게요`, {
      time: newTime,
    });
  };

  // Category filter state
  const [activeCategory, setActiveCategory] = useState("전체");
  const availableCategories = [
    "전체",
    ...Array.from(new Set(menuList.map((m) => m.category || "기본 시술"))).filter(Boolean),
  ];
  const displayedMenuList =
    activeCategory === "전체"
      ? menuList
      : menuList.filter((m) => (m.category || "기본 시술") === activeCategory);

  // Booking mode: "ai" (default: 체크온 상담 예약) vs "calendar" (캘린더 예약하기)
  const [bookingMode, setBookingMode] = useState<"ai" | "calendar">("ai");
  const [closedSlotNotice, setClosedSlotNotice] = useState<{ time: string; reason: string } | null>(
    null,
  );

  // Booking details state
  const [selectedDate, setSelectedDate] = useState("2026-09-30 (화)");
  const [selectedTime, setSelectedTime] = useState("14:00");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerMemo, setCustomerMemo] = useState("");
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [confirmedReservation, setConfirmedReservation] = useState<Reservation | null>(null);
  const [conversationId] = useState<string>(() => `conv-${Date.now()}`);

  // 원장님이 관리자 화면에서 예약금을 확인하고 최종 확정한 경우 실시간 감지하여 고객 화면 업데이트
  useEffect(() => {
    if (confirmedReservation?.id) {
      const list = getCustomerBookings<Reservation>();
      const found = list.find((r) => r.id === confirmedReservation.id);
      if (
        found &&
        (found.status !== confirmedReservation.status ||
          found.depositStatus !== confirmedReservation.depositStatus)
      ) {
        setConfirmedReservation(found);
        if (found.status === "confirmed" && confirmedReservation.status !== "confirmed") {
          toast.success("🎉 원장님께서 예약금 입금을 확인하여 예약이 최종 확정되었습니다!", {
            duration: 6000,
          });
        }
      }
    }
  }, [
    reservationsVersion,
    confirmedReservation?.id,
    confirmedReservation?.status,
    confirmedReservation?.depositStatus,
  ]);

  // 3단계: 예약 일정 변경 및 취소 모달 상태
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [rescheduleDateTab, setRescheduleDateTab] = useState<"today" | "tomorrow">("today");
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReasonText, setCancelReasonText] = useState("");

  // [3단계] 고객 예약 취소 핸들러
  const handleConfirmCancelReservation = () => {
    if (!confirmedReservation?.id) return;

    const res = cancelCustomerBooking(confirmedReservation.id, {
      reason: cancelReasonText || "고객 요청 취소",
      cancelledBy: "customer",
    });

    if (res.success && res.reservation) {
      setConfirmedReservation(res.reservation);
      setIsCancelModalOpen(false);
      setCancelReasonText("");
      toast.info("예약이 정상적으로 취소되었습니다.", {
        description: res.policy?.policyDescription,
        duration: 5000,
      });

      // 안내 메시지를 대화창에도 추가
      const botMsg: ChatMessage = {
        id: `sys-cancel-${Date.now()}`,
        role: "assistant",
        content: `고객님, 요청하신 예약 취소가 정상적으로 처리되었습니다.\n\n• 취소 일정: ${res.reservation.date} ${res.reservation.time}\n• 시술: ${res.reservation.menu}\n• 취소 사유: ${cancelReasonText || "고객 요청 취소"}\n• 환불 규정: ${res.policy?.policyDescription}\n\n기존 슬롯은 즉시 반환되었습니다. 다시 예약이 필요하실 때 언제든 말씀해 주세요 😊`,
        timestamp: new Date().toLocaleTimeString("ko-KR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, botMsg]);
    }
  };

  // [3단계] 고객 예약 일정 변경(Reschedule) 핸들러
  const handleConfirmReschedule = (newDateStr: string, newTimeStr: string) => {
    if (!confirmedReservation?.id) return;

    const dayKey =
      newDateStr.includes("10-01") || newDateStr.includes("10.01") || newDateStr.includes("내일")
        ? "tomorrow"
        : "today";

    const durMin = confirmedReservation.duration
      ? parseInt(confirmedReservation.duration, 10) || 60
      : 60;

    // Filter out our own current booking from conflict check
    const bookedIntervals = (
      dayKey === "tomorrow" ? additionalBookedIntervals.tomorrow : additionalBookedIntervals.today
    ).filter(
      (b) => b.start !== confirmedReservation.time || b.customer !== confirmedReservation.customer,
    );

    const check = checkSlotAvailability(dayKey, newTimeStr, durMin, {
      bufferMinutes: shop.bufferTimeEnabled === false ? 0 : (shop.bufferTimeMinutes ?? 15),
      closedDays: shop.closedDays || ["일"],
      additionalBooked: bookedIntervals,
      openTime: shop.openTime || "10:00",
      closeTime: shop.closeTime || "20:00",
      intervalMinutes: shop.slotIntervalMinutes || 30,
      breakTimeEnabled: shop.breakTimeEnabled ?? true,
      breakTimeStart: shop.breakTimeStart || "13:00",
      breakTimeEnd: shop.breakTimeEnd || "14:00",
    });

    if (!check.isAvailable) {
      toast.error(`⚠️ [${newTimeStr}] 타임은 방금 다른 예약으로 마감되었습니다.`);
      return;
    }

    const res = rescheduleCustomerBooking(confirmedReservation.id, newDateStr, newTimeStr, {
      newIsoDate: dayKey === "tomorrow" ? "2026-10-01" : "2026-09-30",
    });

    if (res.success && res.reservation) {
      setConfirmedReservation(res.reservation);
      setSelectedDate(newDateStr);
      setSelectedTime(newTimeStr);
      setIsRescheduleOpen(false);
      toast.success(`✨ 예약 일정이 [${newDateStr} ${newTimeStr}]으로 변경되었습니다!`, {
        description: "기존 시간대 슬롯은 정상 반환되었습니다.",
      });

      const botMsg: ChatMessage = {
        id: `sys-resched-${Date.now()}`,
        role: "assistant",
        content: `고객님, 요청하신 예약 일정이 변경 완료되었습니다 ✨\n\n• 새 일정: ${newDateStr} ${newTimeStr}\n• 시술: ${res.reservation.menu}\n\n기존 슬롯은 실시간으로 반환되었으며, 변경된 일정으로 원장님 캘린더에 동기화되었습니다 😊`,
        timestamp: new Date().toLocaleTimeString("ko-KR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, botMsg]);
    }
  };

  // Deposit settings (from shop profile, or localStorage fallback)
  const [depositSettings, setDepositSettings] = useState({
    enabled: true,
    amount: "20,000",
    account: "카카오뱅크 3333-12-3456789 (체크온)",
  });

  useEffect(() => {
    if (shop.depositSettings) {
      setDepositSettings({
        enabled: shop.depositSettings.enabled,
        amount: shop.depositSettings.amount || "20,000",
        account: shop.depositSettings.account || "카카오뱅크 3333-12-3456789 (체크온)",
      });
      return;
    }

    try {
      const stored = localStorage.getItem("checkon_deposit_settings");
      if (stored) {
        const parsed = JSON.parse(stored);
        setDepositSettings((prev) => ({
          ...prev,
          enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : prev.enabled,
          amount: parsed.amount || prev.amount,
          account: parsed.account || prev.account,
        }));
      }
    } catch {
      // ignore
    }
  }, [shop.depositSettings]);

  // 캘린더 직접 예약 탭용 슬롯 (매장 운영 규칙 실시간 동기화: 오픈/마감/간격/브레이크)
  const calendarSlots = useMemo(() => {
    const isTomorrow =
      selectedDate.includes("10-01") ||
      selectedDate.includes("10.01") ||
      selectedDate.includes("10/1") ||
      selectedDate.includes("내일");
    const availableSet = new Set(isTomorrow ? tomorrowAvailableSlots : todayAvailableSlots);

    const businessSlots = generateShopSlots(
      shop.openTime || "10:00",
      shop.closeTime || "20:00",
      shop.slotIntervalMinutes || 30,
    );

    const breakEnabled = shop.breakTimeEnabled ?? true;
    const [bsh = 13, bsm = 0] = (shop.breakTimeStart || "13:00").split(":").map(Number);
    const [beh = 14, bem = 0] = (shop.breakTimeEnd || "14:00").split(":").map(Number);
    const breakStartVal = (bsh ?? 13) * 60 + (bsm ?? 0);
    const breakEndVal = (beh ?? 14) * 60 + (bem ?? 0);

    return businessSlots.map((time, idx, arr) => {
      const [th = 0, tm = 0] = time.split(":").map(Number);
      const timeVal = (th ?? 0) * 60 + (tm ?? 0);
      const isBreak = breakEnabled && timeVal >= breakStartVal && timeVal < breakEndVal;
      const isAvail = availableSet.has(time);
      const h = th ?? 0;
      const period = h < 12 ? "오전" : "오후";
      const status: "available" | "booked" | "break" = isBreak
        ? "break"
        : isAvail
          ? "available"
          : "booked";
      const label = isBreak
        ? "휴게/소독"
        : isAvail
          ? idx === arr.length - 1
            ? "마지막"
            : "가능"
          : "마감";
      return { time, period, status, label };
    });
  }, [
    selectedDate,
    todayAvailableSlots,
    tomorrowAvailableSlots,
    shop.openTime,
    shop.closeTime,
    shop.slotIntervalMinutes,
    shop.breakTimeEnabled,
    shop.breakTimeStart,
    shop.breakTimeEnd,
  ]);

  // 1:1 파트너 조율 상담 상태 및 메시지 내역
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "partner-init",
      role: "assistant",
      content: `안녕하세요! '${shop.name}' 예약 전담 파트너 체크온입니다 😊\n\n현재 예약 가능한 실시간 시간대입니다:\n• 오늘(9/30 화): ${todayAvailableSlots.join(", ")}\n• 내일(10/1 수): ${tomorrowAvailableSlots.join(", ")}\n\n원하시는 시술 메뉴와 편하신 시간대를 선택해 주시면 빠르게 예약을 도와드리겠습니다 ✨`,
      timestamp: "방금 전",
    },
  ]);

  const [summary, setSummary] = useState<BookingSummaryData>({
    customerName: "",
    menuName: selectedMenu?.name || "기본 시술",
    addons: [],
    date: "오늘 9/30 (화)",
    time: todayAvailableSlots[0] || "14:00",
    durationMinutes: selectedMenu?.durationMinutes || 60,
    totalPrice: selectedMenu?.price || 50000,
    isComplete: false,
    notes: "체크온과 대화하며 예약 조건을 조율해 보세요.",
  });

  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 대화창 내부만 스크롤 (외부 전체 페이지 스크롤 방지)
  const scrollToChatBottom = useCallback((smooth = true) => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      });
    }
  }, []);

  // 메시지 개수가 늘어나거나 답변 수신 시에만 내부 대화창 스크롤 (입력 중에는 스크롤 고정)
  useEffect(() => {
    scrollToChatBottom();
  }, [messages.length, isLoading, scrollToChatBottom]);

  // Sync initial greeting message when shop name, events or available slots are loaded/updated
  useEffect(() => {
    if (shop?.name) {
      const todayList = todayAvailableSlots.join(", ");
      const tomorrowList = tomorrowAvailableSlots.join(", ");
      const eventNotice =
        shop.hasEvent !== false && shop.eventTitle
          ? `\n\n🎁 [${shop.eventBadge || "이달의 혜택"}] ${shop.eventTitle} 진행 중!`
          : "";

      setMessages((prev) => {
        if (prev.length === 1 && (prev[0].id === "partner-init" || prev[0].id === "ai-init")) {
          return [
            {
              ...prev[0],
              content: `안녕하세요! '${shop.name}' 예약 전담 파트너 체크온입니다 😊\n\n현재 예약 가능한 실시간 시간대입니다:\n• 오늘(9/30 화): ${todayList}\n• 내일(10/1 수): ${tomorrowList}${eventNotice}\n\n원하시는 시술 메뉴와 시간대를 선택해 주시면 체크온이 빠르게 예약을 도와드리겠습니다 ✨`,
            },
          ];
        }
        return prev;
      });
    }
  }, [
    shop?.name,
    shop?.hasEvent,
    shop?.eventBadge,
    shop?.eventTitle,
    todayAvailableSlots,
    tomorrowAvailableSlots,
  ]);

  // Sync menu when shop profile loads
  useEffect(() => {
    if (menuList && menuList.length > 0) {
      setSelectedMenu((prev) => {
        const found = menuList.find((m) => m.id === prev.id && !m.isSoldOut);
        if (found) return found;
        const firstAvailable = menuList.find((m) => !m.isSoldOut);
        return firstAvailable || menuList[0];
      });
    }
  }, [menuList]);

  // Real-time live typing extraction: immediately updates the summary card as the customer types!
  const [isTypingDetected, setIsTypingDetected] = useState(false);

  // Top smart check / action popup state (대화창 상단 스마트 체크 팝업)
  const [isTopPopupOpen, setIsTopPopupOpen] = useState(false);
  const isReadyToConfirm =
    Boolean(summary.isComplete) ||
    (Boolean(customerPhone || summary.customerPhone) && Boolean(selectedTime || summary.time));

  // Auto-expand confirmation sheet when all conditions are met
  useEffect(() => {
    if (isReadyToConfirm && !confirmedReservation) {
      setIsTopPopupOpen(true);
    }
  }, [isReadyToConfirm, confirmedReservation]);

  useEffect(() => {
    if (!inputText.trim()) {
      setIsTypingDetected(false);
      return;
    }

    const text = inputText.toLowerCase();

    // 1. Detect date
    let detectedDate: string | undefined;
    if (text.includes("오늘")) detectedDate = "오늘 (09.30)";
    else if (text.includes("내일")) detectedDate = "내일 (10.01)";
    else if (text.includes("모레")) detectedDate = "모레 (10.02)";
    else if (text.includes("토요일") || text.includes("토욜")) detectedDate = "10.04 (토)";
    else if (text.includes("수요일") || text.includes("수욜")) detectedDate = "10.01 (수)";
    else if (text.includes("목요일") || text.includes("목욜")) detectedDate = "10.02 (목)";

    // 2. Detect time
    let detectedTime: string | undefined;
    const timeMatch = text.match(/(오전|오후|저녁|낮)?\s*(\d{1,2})시(\s*반|\s*30분)?/);
    if (timeMatch) {
      const period = timeMatch[1] || "";
      let hour = parseInt(timeMatch[2], 10);
      const isHalf = Boolean(timeMatch[3]);
      if ((period.includes("오후") || period.includes("저녁")) && hour < 12) {
        hour += 12;
      }
      const minute = isHalf ? "30" : "00";
      detectedTime = `${String(hour).padStart(2, "0")}:${minute}`;
    } else {
      const directMatch = text.match(/(\d{1,2}):(\d{2})/);
      if (directMatch) {
        detectedTime = `${directMatch[1].padStart(2, "0")}:${directMatch[2]}`;
      }
    }

    // 3. Detect menu from shop.menuItems
    let detectedMenu: ShopMenuItem | undefined;
    if (menuList && menuList.length > 0) {
      detectedMenu = menuList.find(
        (m) =>
          text.includes(m.name.toLowerCase()) ||
          (m.category && text.includes(m.category.toLowerCase())) ||
          (m.name.includes("젤") && text.includes("젤")) ||
          (m.name.includes("펌") && text.includes("펌")) ||
          (m.name.includes("컷") && text.includes("컷")),
      );
    }

    // 4. Detect addons (쏙오프/제거, 연장, 아트 등)
    const detectedAddons: string[] = [];
    if (text.includes("제거") || text.includes("쏙오프") || text.includes("쏙")) {
      detectedAddons.push("타샵 젤 제거 (+15,000원)");
    }
    if (text.includes("연장") || text.includes("팁")) {
      detectedAddons.push("손톱 팁 연장 (+30,000원)");
    }
    if (text.includes("아트") || text.includes("파츠")) {
      detectedAddons.push("포인트 파츠/아트 (+10,000원)");
    }

    // 5. Detect customer name if typed ("이름은 김민지", "제 이름은 ...")
    const nameMatch = text.match(/(?:이름(?:은|이)?|성함(?:은|이)?)\s*([가-힣a-zA-Z]{2,5})/);
    const detectedName = nameMatch ? nameMatch[1] : undefined;

    // 6. Detect mobile phone number if typed ("010-1234-5678", "010 1234 5678", "01012345678")
    const phoneMatch = text.match(/(?:010[-.\s]?\d{3,4}[-.\s]?\d{4})/);
    const detectedPhone = phoneMatch ? phoneMatch[0].replace(/[.\s]/g, "-") : undefined;

    const hasMatch = Boolean(
      detectedDate ||
      detectedTime ||
      detectedMenu ||
      detectedAddons.length > 0 ||
      detectedName ||
      detectedPhone,
    );
    setIsTypingDetected(hasMatch);

    if (hasMatch) {
      setSummary((prev) => {
        const targetMenu = detectedMenu || selectedMenu;
        const basePrice = targetMenu ? targetMenu.price : prev.totalPrice || 50000;
        const addonTotal =
          (detectedAddons.length > 0 ? detectedAddons.length : prev.addons?.length || 0) * 15000;
        const duration = targetMenu ? targetMenu.durationMinutes : prev.durationMinutes;

        const liveNotes = [
          detectedDate && `일자: ${detectedDate}`,
          detectedTime && `시간: ${detectedTime}`,
          detectedMenu && `시술: ${detectedMenu.name}`,
          detectedAddons.length > 0 && `옵션: ${detectedAddons.join(", ")}`,
          detectedName && `고객명: ${detectedName}`,
          detectedPhone && `연락처: ${detectedPhone}`,
        ]
          .filter(Boolean)
          .join(" · ");

        return {
          ...prev,
          customerName: detectedName || prev.customerName || customerName,
          customerPhone: detectedPhone || prev.customerPhone || customerPhone,
          menuName: targetMenu ? targetMenu.name : prev.menuName,
          date: detectedDate || prev.date,
          time: detectedTime || prev.time,
          addons: detectedAddons.length > 0 ? detectedAddons : prev.addons,
          totalPrice: basePrice + addonTotal,
          durationMinutes: duration,
          notes: liveNotes ? `⚡ 실시간 타이핑 감지: ${liveNotes}` : prev.notes,
        };
      });

      if (detectedDate) {
        if (detectedDate.includes("오늘")) setSelectedDate("2026-09-30 (화)");
        else if (detectedDate.includes("내일")) setSelectedDate("2026-10-01 (수)");
        else if (detectedDate.includes("모레")) setSelectedDate("2026-10-02 (목)");
        else if (detectedDate.includes("토")) setSelectedDate("2026-10-04 (토)");
      }
      if (detectedTime) setSelectedTime(detectedTime);
      if (detectedMenu) setSelectedMenu(detectedMenu);
      if (detectedName) setCustomerName(detectedName);
      if (detectedPhone) setCustomerPhone(detectedPhone);
    }
  }, [inputText, menuList, selectedMenu, customerName, customerPhone]);

  // Sync customer form fields directly with summary card in real-time
  useEffect(() => {
    if (customerName) {
      setSummary((prev) => ({ ...prev, customerName }));
    }
  }, [customerName]);

  useEffect(() => {
    if (customerPhone) {
      setSummary((prev) => ({ ...prev, customerPhone }));
    }
  }, [customerPhone]);

  useEffect(() => {
    if (selectedDate) {
      setSummary((prev) => ({ ...prev, date: selectedDate }));
    }
  }, [selectedDate]);

  useEffect(() => {
    if (selectedTime) {
      setSummary((prev) => ({ ...prev, time: selectedTime }));
    }
  }, [selectedTime]);

  // Handle customer message send with real API integration
  const handleSendMessage = async (
    textToSend?: string,
    overrideSummary?: Partial<BookingSummaryData>,
  ) => {
    const text = (textToSend ?? inputText).trim();
    if (!text || isLoading) return;

    if (text.length > 200) {
      setErrorMessage("입력은 최대 200자까지 가능합니다.");
      return;
    }

    setErrorMessage(null);
    setInputText("");

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString("ko-KR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    // Client-side instant extraction of phone & name if typed
    let nextCustomerName = customerName;
    let nextCustomerPhone = customerPhone;
    const phoneMatch = text.match(/01[016789]-?\d{3,4}-?\d{4}/);
    if (phoneMatch) {
      const raw = phoneMatch[0].replace(/-/g, "");
      const formatted = `${raw.slice(0, 3)}-${raw.slice(3, 7)}-${raw.slice(7)}`;
      nextCustomerPhone = formatted;
      setCustomerPhone(formatted);

      const textWithoutPhone = text
        .replace(phoneMatch[0], "")
        .replace(/(제|이름은|성함은|연락처는|이고|이며|입니다|예요|요|네)/g, " ")
        .trim();
      const nameMatch = textWithoutPhone.match(/[가-힣]{2,4}/);
      if (
        nameMatch &&
        !["오늘", "내일", "저녁", "오후", "오전", "예약", "시술", "네일", "시간"].includes(
          nameMatch[0],
        )
      ) {
        nextCustomerName = nameMatch[0];
        setCustomerName(nameMatch[0]);
      }
    }

    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    setIsLoading(true);

    try {
      const response = await sendBookingChatMessage({
        data: {
          history: newHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          currentSummary: {
            ...summary,
            ...overrideSummary,
            customerName: nextCustomerName || overrideSummary?.customerName || summary.customerName,
            customerPhone:
              nextCustomerPhone || overrideSummary?.customerPhone || summary.customerPhone,
          },
          shopInfo: {
            name: shop.name,
            category: shop.category,
            address: shop.address,
            hours: shop.hours,
            breakTime: shop.breakTime,
            closedDays: shop.closedDays,
            bufferTimeEnabled: shop.bufferTimeEnabled,
            bufferTimeMinutes: shop.bufferTimeMinutes,
            hasEvent: shop.hasEvent,
            eventBadge: shop.eventBadge,
            eventTitle: shop.eventTitle,
            eventDescription: shop.eventDescription,
            depositSettings: {
              enabled: depositSettings.enabled,
              amount: depositSettings.amount,
              account: depositSettings.account,
            },
            menuItems: menuList.map((m) => ({
              id: m.id,
              name: m.name,
              price: m.price,
              durationMinutes: m.durationMinutes,
              description: m.description,
              category: m.category,
            })),
          },
        },
      });

      if (response.success) {
        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: response.message,
          timestamp: new Date().toLocaleTimeString("ko-KR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };
        setMessages((prev) => [...prev, assistantMessage]);

        if (response.summary) {
          setSummary(response.summary);

          // 1. Sync Menu with selectedMenu if recognized
          if (response.summary.menuName) {
            const matched = menuList.find(
              (m) =>
                m.name.toLowerCase() === response.summary.menuName?.toLowerCase() ||
                response.summary.menuName?.toLowerCase().includes(m.name.toLowerCase()) ||
                m.name.toLowerCase().includes(response.summary.menuName?.toLowerCase() || ""),
            );
            if (matched) {
              setSelectedMenu(matched);
            }
          }

          // 2. Sync Time
          if (response.summary.time) {
            setSelectedTime(response.summary.time);
          }

          // 3. Sync Date
          if (response.summary.date) {
            if (response.summary.date.includes("내일")) {
              setSelectedDate("2026-10-01 (수)");
            } else if (response.summary.date.includes("오늘")) {
              setSelectedDate("2026-09-30 (화)");
            }
          }

          // 4. Sync Customer Name if recognized
          if (
            response.summary.customerName &&
            !["체험 고객", "고객", "예약 고객"].includes(response.summary.customerName)
          ) {
            setCustomerName(response.summary.customerName);
          }

          // 5. Sync Customer Phone if recognized
          if (response.summary.customerPhone) {
            setCustomerPhone(response.summary.customerPhone);
          }
        }

        // Sync conversation with admin conversations store
        const effectiveName = response.summary?.customerName || customerName || "온라인 문의 고객";
        const effectivePhone = response.summary?.customerPhone || customerPhone || "";
        const isOwnerReview =
          response.summary?.status === "owner-review" ||
          Boolean(response.summary?.needsOwnerReview);
        const convStatus = response.summary?.isComplete
          ? "done"
          : isOwnerReview
            ? "owner-review"
            : "ai-coordinating";
        const convStatusLabel = response.summary?.isComplete
          ? "조율완료"
          : isOwnerReview
            ? "확인필요"
            : "조율중";

        saveCustomerConversation({
          id: conversationId,
          customer: effectiveName,
          customerPhone: effectivePhone,
          shopSlug: shop.slug,
          lastMessage: response.message.slice(0, 100),
          timestamp: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
          date: new Date().toISOString().slice(0, 10),
          status: convStatus,
          statusLabel: convStatusLabel,
          messages: [...newHistory, assistantMessage],
          summary: response.summary
            ? {
                menuName: response.summary.menuName,
                date: response.summary.date,
                time: response.summary.time,
                totalPrice: response.summary.totalPrice,
                durationMinutes: response.summary.durationMinutes,
                addons: response.summary.addons,
                notes: response.summary.notes,
              }
            : undefined,
        });
      } else {
        setErrorMessage(response.message || "답변을 생성하지 못했습니다. 다시 시도해 주세요.");
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("네트워크 또는 서버 통신 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 100);
    }
  };

  // Clickable time slot selection directly inside AI chat
  const handleSelectTimeSlotInChat = (slotTime: string) => {
    const dayKey = chatActiveDateTab === "today" ? "today" : "tomorrow";
    const dateLabel = chatActiveDateTab === "today" ? "오늘" : "내일";
    const fullDate = chatActiveDateTab === "today" ? "2026-09-30 (화)" : "2026-10-01 (수)";
    const durMin = selectedMenu?.durationMinutes || summary.durationMinutes || 60;

    const bookedIntervals =
      dayKey === "tomorrow" ? additionalBookedIntervals.tomorrow : additionalBookedIntervals.today;

    const check = checkSlotAvailability(dayKey, slotTime, durMin, {
      bufferMinutes: shop.bufferTimeEnabled === false ? 0 : (shop.bufferTimeMinutes ?? 15),
      closedDays: shop.closedDays || ["일"],
      additionalBooked: bookedIntervals,
      openTime: shop.openTime || "10:00",
      closeTime: shop.closeTime || "20:00",
      intervalMinutes: shop.slotIntervalMinutes || 30,
      breakTimeEnabled: shop.breakTimeEnabled ?? true,
      breakTimeStart: shop.breakTimeStart || "13:00",
      breakTimeEnd: shop.breakTimeEnd || "14:00",
    });

    if (!check.isAvailable) {
      toast.error(`⚠️ [${slotTime}] 타임은 방금 다른 예약으로 마감되었습니다.`);
      setConflictNotice({
        requestedTime: slotTime,
        reason: check.conflictReason || `[${slotTime}] 타임은 이미 마감되었습니다.`,
        nextBestSlot: check.nextBestSlot,
        suggestedSlots: check.suggestedSlots,
      });
      return;
    }

    setConflictNotice(null);
    setSelectedDate(fullDate);
    setSelectedTime(slotTime);
    setSummary((prev) => ({
      ...prev,
      date: fullDate,
      time: slotTime,
    }));
    toast.success(`${dateLabel} ${slotTime} 선택됨`);
    setIsTopPopupOpen(false); // 선택 후 상단 팝업이 위로 닫힘/접힘!
    handleSendMessage(`${dateLabel} ${slotTime}으로 예약할게요`, {
      date: fullDate,
      time: slotTime,
    });
  };

  // Handle menu item click and immediately sync with AI consultation
  const handleSelectMenu = (item: ShopMenuItem) => {
    if (item.isSoldOut) {
      toast.error(`'${item.name}' 시술은 현재 품절(예약 마감) 상태입니다.`);
      return;
    }
    setSelectedMenu(item);
    setBookingMode("ai");
    const updatedSummaryPart = {
      menuName: item.name,
      totalPrice: item.price + (summary.addons?.length ? summary.addons.length * 15000 : 0),
      durationMinutes: item.durationMinutes,
      notes: `'${item.name}' 시술이 선택되었습니다.`,
    };
    setSummary((prev) => ({
      ...prev,
      ...updatedSummaryPart,
    }));
    toast.success(`'${item.name}' 시술이 선택되었습니다.`);

    // Automatically send message so the AI partner immediately recognizes the menu selection
    handleSendMessage(
      `'${item.name}'(${item.price.toLocaleString()}원) 시술로 예약하고 싶어요`,
      updatedSummaryPart,
    );

    // Smoothly scroll up to the AI chat interface
    setTimeout(() => {
      chatContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
  };

  // Reset chat coordination
  const handleResetChat = () => {
    const todayList = todayAvailableSlots.join(", ");
    const tomorrowList = tomorrowAvailableSlots.join(", ");
    const eventNotice =
      shop.hasEvent !== false && shop.eventTitle
        ? `\n\n🎁 [${shop.eventBadge || "이달의 혜택"}] ${shop.eventTitle} 진행 중!`
        : "";
    setMessages([
      {
        id: `partner-init-${Date.now()}`,
        role: "assistant",
        content: `안녕하세요! '${shop.name}' 예약 전담 파트너 체크온입니다 😊\n\n현재 예약 가능한 실시간 시간대입니다:\n• 오늘(9/30 화): ${todayList}\n• 내일(10/1 수): ${tomorrowList}${eventNotice}\n\n원하시는 시술 메뉴와 시간대를 선택해 주시면 빠르게 예약을 도와드리겠습니다 ✨`,
        timestamp: "방금 전",
      },
    ]);
    setSummary({
      customerName: "",
      customerPhone: "",
      menuName: selectedMenu?.name || "기본 시술",
      addons: [],
      date: selectedDate,
      time: selectedTime,
      durationMinutes: selectedMenu?.durationMinutes || 60,
      totalPrice: selectedMenu?.price || 50000,
      isComplete: false,
      notes: "대화가 초기화되었습니다. 조건을 말씀해 주세요.",
    });
    setInputText("");
    setErrorMessage(null);
    toast.info("예약 상담 대화가 초기화되었습니다.");
  };

  // Transfer handoff from closed calendar slot to partner scheduling
  const handleRequestPartnerCoordinateForSlot = (time: string) => {
    setBookingMode("ai");
    setClosedSlotNotice(null);
    const query = `${selectedDate} ${time} 타임 예약이 마감되었는데, 가능한 가장 가까운 다른 시간대로 조율해 주세요.`;
    handleSendMessage(query);
  };

  // Submit Final Reservation
  const handleConfirmReservation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const finalCustomer = (customerName || summary.customerName || "").trim();
    const finalPhone = (customerPhone || summary.customerPhone || "").trim();

    if (!finalCustomer) {
      toast.error("예약자 성함을 입력해 주세요.");
      return;
    }
    if (!finalPhone) {
      toast.error("예약자 연락처(휴대폰 번호)를 입력해 주세요.");
      return;
    }

    const finalMenuName = summary.menuName || selectedMenu.name;
    const finalPrice = summary.totalPrice || selectedMenu.price;
    const finalDuration = summary.durationMinutes || selectedMenu.durationMinutes || 60;
    const finalTime = selectedTime || summary.time || "14:00";
    const finalDate = selectedDate || summary.date || "2026-09-30 (화)";

    // [실시간 중복 예약 방지] 원자적 슬롯 가용성 및 충돌 검증
    const dayKey =
      finalDate.includes("10-01") ||
      finalDate.includes("10.01") ||
      finalDate.includes("10/01") ||
      finalDate.includes("내일")
        ? "tomorrow"
        : "today";
    const bookedIntervalsForDay =
      dayKey === "tomorrow" ? additionalBookedIntervals.tomorrow : additionalBookedIntervals.today;

    const slotCheck = checkSlotAvailability(dayKey, finalTime, finalDuration, {
      bufferMinutes: shop.bufferTimeEnabled === false ? 0 : (shop.bufferTimeMinutes ?? 15),
      closedDays: shop.closedDays || ["일"],
      additionalBooked: bookedIntervalsForDay,
      openTime: shop.openTime || "10:00",
      closeTime: shop.closeTime || "20:00",
      intervalMinutes: shop.slotIntervalMinutes || 30,
      breakTimeEnabled: shop.breakTimeEnabled ?? true,
      breakTimeStart: shop.breakTimeStart || "13:00",
      breakTimeEnd: shop.breakTimeEnd || "14:00",
    });

    if (!slotCheck.isAvailable) {
      setConflictNotice({
        requestedTime: finalTime,
        reason:
          slotCheck.conflictReason || `[${finalTime}] 타임은 방금 다른 예약으로 마감되었습니다.`,
        nextBestSlot: slotCheck.nextBestSlot,
        suggestedSlots: slotCheck.suggestedSlots,
      });

      toast.error(`⚠️ [${finalTime}] 타임은 방금 마감되었습니다.`);

      const altText = slotCheck.nextBestSlot
        ? `가장 가까운 가능 시간인 [${slotCheck.nextBestSlot}] 타임으로 즉시 변경해 드릴까요?`
        : `다른 원하시는 시간대를 말씀해 주시면 빠르게 조율해 드리겠습니다.`;

      // 체크온 대화창에도 친절한 대안 안내 메시지 전달
      const botAlertMsg: ChatMessage = {
        id: `assistant-conflict-${Date.now()}`,
        role: "assistant",
        content: `고객님 죄송합니다! 방금 다른 고객님께서 먼저 [${finalTime}] 타임 예약을 확정하셔서 해당 시간대가 마감되었습니다 😢\n\n${altText}\n(화면의 '⚡ 즉시 변경' 버튼을 누르시면 바로 적용됩니다 ✨)`,
        timestamp: new Date().toLocaleTimeString("ko-KR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, botAlertMsg]);
      return;
    }

    // 통과 시 충돌 알림 초기화
    setConflictNotice(null);

    // 1. CRM 회원 관리 연동: 기존 회원이면 누적 방문 횟수 및 단골/VIP 등급 승급, 신규 회원이면 자동 신규 등록
    let crmCust: Customer | null = null;
    try {
      crmCust = await recordCustomerBookingCRM({
        shopSlug: shop.slug,
        name: finalCustomer,
        phone: finalPhone,
        menuName: finalMenuName,
        price: finalPrice,
        date: finalDate.includes("10-01") ? "2026-10-01" : "2026-09-30",
      });
    } catch (err) {
      console.warn("Failed to auto-record customer CRM:", err);
    }

    const tier = crmCust?.tier || "new";
    const visitCount = crmCust?.visitCount || 1;
    const tierLabel =
      tier === "vip"
        ? "단골 VIP"
        : tier === "regular"
          ? "단골"
          : tier === "warning"
            ? "주의 고객"
            : tier === "blacklisted"
              ? "블랙리스트"
              : "신규";

    const newRes = {
      id: `res-${Date.now()}`,
      time: finalTime,
      date: finalDate.includes("10-01") ? "10.01" : "09.30",
      isoDate: finalDate.includes("10-01") ? "2026-10-01" : "2026-09-30",
      customer: finalCustomer,
      customerPhone: finalPhone,
      customerTier: tier,
      customerVisitCount: visitCount,
      menu: finalMenuName,
      price: finalPrice,
      status: "coordinated" as const,
      summary: `${finalMenuName}${finalDuration ? ` · ${finalDuration}분` : ""}`,
      duration: `${finalDuration}분`,
      soakOff:
        summary.addons && summary.addons.length > 0 ? summary.addons.join(", ") : "해당 없음",
      note:
        (customerMemo ? customerMemo.trim() : "") ||
        (summary.notes && !summary.notes.includes("조율 완료") ? summary.notes.trim() : ""),
      tags: getReservationTags({
        id: "",
        time: finalTime,
        date: finalDate,
        customer: finalCustomer,
        menu: finalMenuName,
        price: finalPrice,
        status: "coordinated",
        soakOff: summary.addons?.join(", "),
        note: customerMemo || summary.notes,
        summary: `${finalMenuName} · ${finalDuration}분`,
      }),
      conversationId,
      depositStatus: depositSettings.enabled ? ("pending" as const) : ("waived" as const),
      depositAmount: depositSettings.enabled ? depositSettings.amount : undefined,
      shopSlug: shop.slug,
    };

    // Save to customer bookings so admin calendar displays it immediately!
    saveCustomerBooking(newRes);

    // [0-클릭 자동 문자/알림톡 발송] 고객이 누르지 않아도 예약 신청 즉시 백그라운드 자동 발송
    if (finalPhone) {
      fetch("/api/send-notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: finalCustomer,
          customerPhone: finalPhone,
          shopName: shop.name,
          shopAddress: shop.address || "",
          shopPhone: shop.phone,
          date: finalDate,
          time: finalTime,
          menu: finalMenuName,
          depositAmount: depositSettings.enabled ? depositSettings.amount : undefined,
          type: "confirmed",
        }),
      }).catch(() => {});
    }

    // Save conversation session to admin conversations
    saveCustomerConversation({
      id: conversationId,
      reservationId: newRes.id,
      depositStatus: depositSettings.enabled ? ("pending" as const) : ("waived" as const),
      depositAmount: depositSettings.enabled ? depositSettings.amount : undefined,
      customer: finalCustomer,
      customerPhone: finalPhone,
      shopSlug: shop.slug,
      lastMessage: `🎉 예약 신청 접수 완료 (${finalMenuName} · ${finalDate} ${finalTime})`,
      timestamp: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
      date: new Date().toISOString().slice(0, 10),
      status: "done",
      statusLabel: "조율완료 (접수)",
      messages: [
        ...messages,
        {
          id: `sys-confirm-${Date.now()}`,
          role: "assistant",
          content: `🎉 ${finalCustomer} 고객님의 '${finalMenuName}' 예약 신청이 성공적으로 접수되었습니다!\n일정: ${finalDate} ${finalTime}\n예상 결제 금액: ${finalPrice.toLocaleString()}원${
            depositSettings.enabled
              ? `\n\n[노쇼 방지 예약금 안내]\n• 예약금: ${depositSettings.amount}원\n• 입금 계좌: ${depositSettings.account}\n• 입금 확인 시 원장님 승인 문자가 최종 전송됩니다.`
              : ""
          }\n\n원장님 캘린더에 바로 등록되었습니다.`,
          timestamp: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
        },
      ],
      summary: {
        menuName: finalMenuName,
        date: finalDate,
        time: finalTime,
        totalPrice: finalPrice,
        durationMinutes: finalDuration,
        notes: `연락처: ${finalPhone} ${customerMemo ? `/ 메모: ${customerMemo}` : ""}`,
      },
    });

    setConfirmedReservation(newRes);
    setBookingConfirmed(true);
    toast.success("🎉 예약 신청이 정상적으로 완료되었습니다!");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCopyShopUrl = () => {
    navigator.clipboard.writeText(getShopBookingUrl(shop.slug));
    toast.success("매장 링크가 복사되었습니다!");
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 flex flex-col font-sans transition-colors">
        <SiteHeader />
        <main className="flex-1 flex flex-col items-center justify-center py-24 px-4">
          <div className="flex flex-col items-center gap-4 text-center max-w-sm">
            <div className="relative flex items-center justify-center">
              <div className="h-12 w-12 rounded-full border-3 border-emerald-500/20 border-t-emerald-500 animate-spin" />
              <Store className="h-5 w-5 text-emerald-500 absolute" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">매장 예약 페이지 로딩 중</p>
              <p className="text-xs text-[#6B7280] dark:text-zinc-400">
                실시간 예약 정보를 안전하게 불러오고 있습니다...
              </p>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 flex flex-col font-sans transition-colors">
      <SiteHeader />

      <main className="flex-1 py-6 sm:py-10 px-4 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-6">
          {/* ================= 1. STORE COVER & PROFILE HEADER ================= */}
          <div className="overflow-hidden rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
            {/* Store Cover Image */}
            <div className="relative h-48 sm:h-64 w-full bg-zinc-800 overflow-hidden">
              <img
                src={
                  shop.imageUrl ||
                  "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1200&q=80"
                }
                alt={shop.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

              {/* Status pill on cover */}
              <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-black/60 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white border border-white/20">
                <span className="flex h-2 w-2 rounded-full bg-emerald-400" />
                <span>24시간 실시간 파트너 예약 가능</span>
              </div>

              {/* Store Title on Cover bottom */}
              <div className="absolute bottom-4 left-4 sm:left-6 right-4 text-white space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-emerald-500 text-zinc-950 px-2 py-0.5 text-xs font-extrabold tracking-wide">
                    {shop.category || "뷰티샵"}
                  </span>
                  <span className="text-xs text-white/80 font-mono">checkon.kr/{shop.slug}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-sm">
                  {shop.name}
                </h1>
              </div>
            </div>

            {/* Store Meta Info & Quick Actions Bar */}
            <div className="p-5 sm:p-6 space-y-4">
              <p className="text-xs sm:text-sm text-[#4B5563] dark:text-zinc-300 leading-relaxed font-medium">
                {shop.bio || "1:1 맞춤 예약제로 원장님이 직접 정성을 다해 시술합니다."}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-xs text-[#4B5563] dark:text-zinc-300">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    <strong>영업시간:</strong> {shop.hours || "10:00 ~ 20:00"}{" "}
                    {shop.breakTime ? `(휴게: ${shop.breakTime})` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    <strong>정기휴무:</strong> 매주 일요일 정기 휴무
                  </span>
                </div>
                <div className="flex items-center gap-2 sm:col-span-2">
                  <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="truncate">
                    <strong>위치:</strong> {shop.address}
                  </span>
                </div>
              </div>

              {/* Quick Contact Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Link
                  href={`/${shop.slug}/lookup`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 transition-colors shadow-2xs"
                >
                  <Ticket className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>내 예약 조회 🎫</span>
                </Link>
                {shop.phone && (
                  <a
                    href={`tel:${shop.phone}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-colors shadow-2xs"
                  >
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    <span>전화 문의</span>
                  </a>
                )}
                {shop.address && (
                  <a
                    href={`https://map.naver.com/v5/search/${encodeURIComponent(shop.address)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-colors shadow-2xs"
                  >
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                    <span>지도 길찾기</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleCopyShopUrl}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-colors shadow-2xs cursor-pointer ml-auto"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>공유하기</span>
                </button>
              </div>
            </div>
          </div>

          {/* ================= 2. SUCCESS CONFIRMATION MODAL/CARD ================= */}
          {bookingConfirmed && confirmedReservation && (
            <div className="rounded-3xl border-2 border-emerald-500 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-lg space-y-5 animate-in zoom-in-95 duration-200">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-[#111111] dark:text-white">
                    예약 신청이 성공적으로 접수되었습니다!
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5">
                    원장님 캘린더에 실시간으로 등록되었으며, 아래 내역을 확인해 주세요.
                  </p>
                </div>
              </div>

              {/* Receipt Box */}
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-950/20 p-5 space-y-3 text-xs">
                <div className="flex justify-between py-1 border-b border-emerald-200/50 dark:border-emerald-900/40">
                  <span className="text-zinc-500 dark:text-zinc-400">예약 매장</span>
                  <span className="font-bold text-zinc-900 dark:text-white">{shop.name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-emerald-200/50 dark:border-emerald-900/40">
                  <span className="text-zinc-500 dark:text-zinc-400">선택 시술</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {confirmedReservation.menu} ({confirmedReservation.price.toLocaleString()}원)
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-emerald-200/50 dark:border-emerald-900/40">
                  <span className="text-zinc-500 dark:text-zinc-400">예약 일시</span>
                  <span className="font-bold text-zinc-900 dark:text-white">
                    {confirmedReservation.isoDate} {confirmedReservation.time}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-emerald-200/50 dark:border-emerald-900/40">
                  <span className="text-zinc-500 dark:text-zinc-400">예약자명</span>
                  <span className="font-bold text-zinc-900 dark:text-white">
                    {confirmedReservation.customer} 님
                  </span>
                </div>
                {depositSettings.enabled && (
                  <div className="pt-2 text-[0.6875rem] text-emerald-800 dark:text-emerald-300 leading-relaxed bg-white/60 dark:bg-zinc-900/60 p-3 rounded-xl border border-emerald-300/40">
                    <strong>• 노쇼 방지 예약금:</strong> {depositSettings.amount}원<br />
                    <strong>• 입금 계좌:</strong> {depositSettings.account}
                    <br />
                    안내 계좌로 입금 확인 시 원장님 승인 문자가 즉시 발송됩니다.
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <Link
                  href={`/${shop.slug}/lookup?phone=${encodeURIComponent(confirmedReservation.customerPhone || "")}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500 bg-white dark:bg-zinc-800 hover:bg-emerald-50 dark:hover:bg-zinc-700 text-emerald-700 dark:text-emerald-300 px-4 py-2.5 text-xs font-bold transition-all shadow-xs"
                >
                  <Ticket className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>실시간 모바일 예약증 확인 🎫</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setBookingConfirmed(false)}
                  className="rounded-full bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 text-xs font-bold transition-all cursor-pointer shadow-xs"
                >
                  추가 예약 또는 문의하기
                </button>
              </div>
            </div>
          )}

          {/* ================= 2.5. 이달의 스페셜 이벤트 (MONTHLY EVENT BANNER) ================= */}
          {shop.hasEvent !== false && (shop.eventTitle || shop.eventDescription) && (
            <div className="overflow-hidden rounded-3xl border border-emerald-500/20 bg-emerald-50/70 dark:bg-emerald-950/20 p-5 sm:p-6 shadow-xs relative">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shrink-0 shadow-xs">
                    <Gift className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[0.6875rem] font-extrabold tracking-wide">
                        <Gift className="h-3 w-3" />
                        {shop.eventBadge || "이달의 스페셜 혜택"}
                      </span>
                      <span className="text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400">
                        온라인 단독 프로모션
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#111111] dark:text-white">
                      {shop.eventTitle || "✨ 10월 첫 방문 10,000원 즉시 할인 & 영양 오일 증정"}
                    </h3>
                    <p className="text-xs text-[#4B5563] dark:text-zinc-300 leading-relaxed font-medium">
                      {shop.eventDescription ||
                        "체크온 링크로 첫 예약 시 전 시술 10,000원 즉시 할인 혜택이 자동 적용됩니다."}
                    </p>
                  </div>
                </div>

                <div className="sm:self-center shrink-0">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-white dark:bg-zinc-800 px-3 py-1.5 rounded-xl border border-emerald-300/60 dark:border-emerald-700/60 shadow-2xs">
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>예약 시 혜택 자동 적용</span>
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ================= 3. DUAL-MODE BOOKING: DIRECT CALENDAR & AI COORDINATION ================= */}
          <div className="space-y-4">
            {/* Mode Switcher Tabs */}
            <div className="flex items-center gap-2 p-1.5 bg-zinc-100 dark:bg-zinc-800/70 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/80">
              <button
                type="button"
                onClick={() => setBookingMode("ai")}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  bookingMode === "ai"
                    ? "bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-sm ring-1 ring-zinc-200/80 dark:ring-zinc-700/80"
                    : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                }`}
              >
                <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>실시간 간편 예약</span>
                <span className="text-[0.625rem] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-extrabold px-1.5 py-0.5 rounded-full">
                  1:1 대화
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBookingMode("calendar");
                  setClosedSlotNotice(null);
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  bookingMode === "calendar"
                    ? "bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-sm ring-1 ring-zinc-200/80 dark:ring-zinc-700/80"
                    : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                }`}
              >
                <CalendarIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>캘린더 예약하기</span>
              </button>
            </div>

            {bookingMode === "calendar" ? (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                {/* ================= LEFT: DIRECT CALENDAR / TIME SLOT SELECTION ================= */}
                <div className="lg:col-span-3 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[540px]">
                  <div className="space-y-5">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-2xs">
                          <CalendarIcon className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                              날짜 및 실시간 예약 가능 시간 선택
                            </h3>
                            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                          </div>
                          <p className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400 font-medium">
                            원하시는 날짜와 빈 시간대 버튼을 터치하시면 즉시 반영됩니다.
                          </p>
                        </div>
                      </div>

                      <div className="hidden sm:flex items-center gap-1.5 text-[0.6875rem] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                        <Clock className="h-3 w-3" />
                        <span>실시간 잔여 슬롯 조회 중</span>
                      </div>
                    </div>

                    {/* 1. Date Strip Slider */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                          <span>1. 예약 희망 날짜 선택</span>
                          <span className="text-[0.6875rem] font-normal text-emerald-600 dark:text-emerald-400 font-semibold">
                            (선택: {selectedDate})
                          </span>
                        </label>
                        <span className="text-[0.6875rem] text-zinc-400">일요일 정기휴무</span>
                      </div>

                      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                        {AVAILABLE_DATES.map((item) => {
                          const isSelected = selectedDate === item.dateStr;
                          return (
                            <button
                              key={item.dateStr}
                              type="button"
                              disabled={!item.available}
                              onClick={() => {
                                if (!item.available) return;
                                setSelectedDate(item.dateStr);
                                setSummary((prev) => ({ ...prev, date: item.dateStr }));
                                setClosedSlotNotice(null);
                                toast.success(`${item.dateStr} 선택됨`);
                              }}
                              className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl transition-all duration-200 cursor-pointer border text-center active:scale-[0.96] ${
                                !item.available
                                  ? "bg-zinc-100 dark:bg-zinc-800/40 border-zinc-200/50 dark:border-zinc-800 text-zinc-400 dark:text-zinc-600 cursor-not-allowed opacity-60"
                                  : isSelected
                                    ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25 scale-[1.02]"
                                    : "bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200/80 dark:border-zinc-700/80 text-zinc-700 dark:text-zinc-300 hover:border-emerald-500 hover:bg-emerald-50/50 dark:hover:bg-zinc-800"
                              }`}
                            >
                              <span
                                className={`text-[0.625rem] font-bold ${
                                  isSelected
                                    ? "text-emerald-100"
                                    : item.dow === "일"
                                      ? "text-rose-500"
                                      : item.dow === "토"
                                        ? "text-blue-500"
                                        : "text-zinc-500"
                                }`}
                              >
                                {item.dow}
                              </span>
                              <span
                                className={`text-sm sm:text-base font-extrabold my-0.5 ${isSelected ? "text-white" : "text-zinc-900 dark:text-zinc-100"}`}
                              >
                                {item.day}
                              </span>
                              <span
                                className={`text-[0.5625rem] font-medium px-1.5 py-0.2 rounded-full ${
                                  isSelected
                                    ? "bg-white/20 text-white font-bold"
                                    : item.label === "오늘"
                                      ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold"
                                      : item.label === "내일"
                                        ? "bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-bold"
                                        : item.label === "정기휴무"
                                          ? "bg-zinc-200 dark:bg-zinc-700 text-zinc-500"
                                          : "text-zinc-400"
                                }`}
                              >
                                {item.label || item.shortDate}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. Available Time Slots Grid */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                          <span>2. 예약 가능 시간대 선택</span>
                          <span className="text-[0.6875rem] font-normal text-emerald-600 dark:text-emerald-400 font-semibold">
                            (선택: {selectedTime})
                          </span>
                        </label>
                        <span className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400">
                          영업시간: {shop.hours || "10:00 ~ 20:00"}
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-2">
                        {calendarSlots.map((slot) => {
                          const isSelected =
                            selectedTime === slot.time && slot.status === "available";
                          const isBooked = slot.status === "booked";
                          const isBreak = slot.status === "break";

                          return (
                            <button
                              key={slot.time}
                              type="button"
                              onClick={() => {
                                if (isBreak) {
                                  toast.info(
                                    `${shop.breakTimeStart || "13:00"} ~ ${shop.breakTimeEnd || "14:00"}는 매장 소독 및 휴게 시간입니다.`,
                                  );
                                  return;
                                }
                                if (isBooked) {
                                  setClosedSlotNotice({
                                    time: slot.time,
                                    reason: `${selectedDate} ${slot.time} 타임은 이미 다른 예약이 확정되어 마감되었습니다.`,
                                  });
                                  return;
                                }
                                setSelectedTime(slot.time);
                                setSummary((prev) => ({
                                  ...prev,
                                  time: slot.time,
                                  date: selectedDate,
                                }));
                                setClosedSlotNotice(null);
                                toast.success(`${slot.time} 시간대가 선택되었습니다.`);
                              }}
                              className={`relative flex flex-col items-center justify-center py-3 px-2 rounded-2xl border transition-all duration-200 cursor-pointer active:scale-[0.97] ${
                                isBreak
                                  ? "bg-zinc-100 dark:bg-zinc-800/40 border-zinc-200/50 dark:border-zinc-800 text-zinc-400 dark:text-zinc-600 cursor-not-allowed opacity-50"
                                  : isBooked
                                    ? "bg-zinc-100/80 dark:bg-zinc-800/50 border-dashed border-zinc-300 dark:border-zinc-700 text-zinc-400 hover:border-amber-400 hover:bg-amber-50/30"
                                    : isSelected
                                      ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25 scale-[1.02] ring-2 ring-emerald-500/30"
                                      : "bg-zinc-50/80 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-emerald-500 hover:bg-emerald-50/40"
                              }`}
                            >
                              <span className="text-[0.625rem] text-zinc-400 dark:text-zinc-500 font-medium">
                                {slot.period}
                              </span>
                              <span
                                className={`text-sm sm:text-base font-extrabold tracking-tight ${
                                  isSelected
                                    ? "text-white"
                                    : isBooked
                                      ? "line-through text-zinc-400"
                                      : "text-zinc-900 dark:text-zinc-100"
                                }`}
                              >
                                {slot.time}
                              </span>

                              {slot.label && (
                                <span
                                  className={`text-[0.5625rem] px-1.5 py-0.2 rounded-full font-bold mt-0.5 ${
                                    isSelected
                                      ? "bg-white/20 text-white"
                                      : isBooked
                                        ? "bg-zinc-200 dark:bg-zinc-700 text-zinc-500"
                                        : slot.label === "추천"
                                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                          : "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                                  }`}
                                >
                                  {slot.label}
                                </span>
                              )}

                              {isSelected && (
                                <div className="absolute top-1 right-1.5">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Closed Slot Notice with AI Transfer CTA */}
                      {closedSlotNotice && (
                        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2 animate-in fade-in duration-200">
                          <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                            <span>{closedSlotNotice.reason}</span>
                          </div>
                          <p className="text-[0.6875rem] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                            원장님 시술 소요 시간과 중간 빈틈을 확인하여 가장 가까운 시간대로 체크온
                            파트너가 즉시 조율해 드릴 수 있습니다.
                          </p>
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleRequestPartnerCoordinateForSlot(closedSlotNotice.time)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs cursor-pointer transition-all active:scale-95"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              <span>
                                💬 파트너에게 {closedSlotNotice.time} 전후 대체 시간 조율 요청하기 ➜
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setClosedSlotNotice(null)}
                              className="px-2.5 py-1.5 text-[0.6875rem] text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                            >
                              닫기
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 3. Customer Memo */}
                    <div className="space-y-1.5 pt-1">
                      <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center justify-between">
                        <span>3. 원장님 전달 메모 (선택)</span>
                        <span className="text-[0.6875rem] font-normal text-zinc-400">
                          쏙오프 여부, 손톱 상태 등
                        </span>
                      </label>
                      <input
                        type="text"
                        value={customerMemo}
                        onChange={(e) => setCustomerMemo(e.target.value)}
                        placeholder="예: 타샵 젤 제거 있어요, 손톱이 얇아서 꼼꼼히 부탁드려요"
                        className="w-full h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/60 dark:bg-zinc-800/50 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800"
                      />
                    </div>
                  </div>

                  {/* Quick Guidance Footer on Left */}
                  <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-[0.6875rem] text-zinc-500">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      <span>원장님 직접 시술 · 100% 실시간 확정</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBookingMode("ai")}
                      className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>맞춤 상담이 필요하신가요? 파트너 조율 전환</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Right: Calendar Mode Summary & Confirmation Form (2 cols) */}
                <form
                  onSubmit={handleConfirmReservation}
                  className="lg:col-span-2 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-sm space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <ShoppingBag className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                          캘린더 예약 확인
                        </h3>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-600/30">
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                        캘린더 선택 완료
                      </span>
                    </div>

                    {/* 중복 예약 실시간 충돌 방지 및 대안 슬롯 원클릭 안내 카드 (캘린더 모드) */}
                    {conflictNotice && (
                      <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/20 p-3.5 space-y-2 animate-in slide-in-from-top-2 duration-200">
                        <div className="flex items-start gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="h-4 w-4" />
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-black text-rose-900 dark:text-rose-200">
                                [{conflictNotice.requestedTime}] 타임 마감 안내
                              </span>
                              <button
                                type="button"
                                onClick={() => setConflictNotice(null)}
                                className="text-[11px] text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                            <p className="text-[11px] text-rose-800 dark:text-rose-300 mt-0.5 leading-relaxed">
                              {conflictNotice.reason}
                            </p>
                          </div>
                        </div>

                        {conflictNotice.nextBestSlot && (
                          <div className="pt-2 border-t border-rose-200/60 dark:border-rose-900/40">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTime(conflictNotice.nextBestSlot!);
                                setSummary((prev) => ({
                                  ...prev,
                                  time: conflictNotice.nextBestSlot!,
                                }));
                                setConflictNotice(null);
                                toast.success(
                                  `대안 시간인 ${conflictNotice.nextBestSlot}으로 변경되었습니다 ✨`,
                                );
                              }}
                              className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer active:scale-95 transition-all"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>⚡ {conflictNotice.nextBestSlot}으로 즉시 변경</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Real-time Summary Card */}
                    <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between pb-1.5 border-b border-emerald-200/40 dark:border-emerald-900/40">
                        <span className="text-zinc-500 dark:text-zinc-400">예약 매장</span>
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {shop.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pb-1.5 border-b border-emerald-200/40 dark:border-emerald-900/40">
                        <span className="text-zinc-500 dark:text-zinc-400">선택 시술</span>
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">
                          {selectedMenu.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pb-1.5 border-b border-emerald-200/40 dark:border-emerald-900/40">
                        <span className="text-zinc-500 dark:text-zinc-400">예약 일시</span>
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">
                          {selectedDate} {selectedTime}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pb-1.5 border-b border-emerald-200/40 dark:border-emerald-900/40">
                        <span className="text-zinc-500 dark:text-zinc-400">예상 소요 시간</span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          약 {selectedMenu.durationMinutes}분
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-0.5">
                        <span className="text-zinc-500 dark:text-zinc-400 font-semibold">
                          총 예상 금액
                        </span>
                        <span className="font-extrabold text-sm text-emerald-700 dark:text-emerald-400">
                          {selectedMenu.price.toLocaleString()}원
                        </span>
                      </div>
                      {customerMemo && (
                        <div className="pt-2 text-[0.6875rem] text-emerald-800 dark:text-emerald-300 bg-white/70 dark:bg-zinc-900/70 p-2.5 rounded-xl border border-emerald-200/50 dark:border-emerald-900/50 leading-relaxed">
                          <span className="font-bold">전달 메모: </span>
                          <span>{customerMemo}</span>
                        </div>
                      )}
                    </div>

                    {/* Customer Name & Phone Input */}
                    <div className="space-y-2.5 pt-1">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[0.6875rem] font-bold text-zinc-700 dark:text-zinc-300">
                            예약자 성함 <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={customerName}
                            onChange={(e) => {
                              setCustomerName(e.target.value);
                              setSummary((prev) => ({ ...prev, customerName: e.target.value }));
                            }}
                            placeholder="예: 김민지"
                            className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[0.6875rem] font-bold text-zinc-700 dark:text-zinc-300">
                            휴대폰 연락처 <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="tel"
                            value={customerPhone}
                            onChange={(e) => {
                              setCustomerPhone(e.target.value);
                              setSummary((prev) => ({ ...prev, customerPhone: e.target.value }));
                            }}
                            placeholder="예: 010-1234-5678"
                            className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Deposit Notice Callout */}
                    {depositSettings.enabled && (
                      <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-800/40 text-[0.6875rem] space-y-1 text-zinc-600 dark:text-zinc-400">
                        <div className="flex items-center gap-1 font-bold text-zinc-900 dark:text-zinc-200">
                          <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
                          <span>노쇼 방지 예약금 안내</span>
                        </div>
                        <p>• 금액: {depositSettings.amount}원</p>
                        <p>• 계좌: {depositSettings.account}</p>
                        <p className="text-[0.625rem] text-zinc-500 dark:text-zinc-400">
                          신청 완료 후 계좌로 입금해 주시면 원장님 확인 후 최종 확정됩니다.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Submit Button */}
                  <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
                    <button
                      type="submit"
                      className="w-full h-11 rounded-full text-white text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>캘린더 예약 완료하기</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* ================= AI CHAT MODE: UNIFIED FULL-WIDTH CONSULTATION & INLINE AUTO-BOOKING ================= */
              <div className="w-full max-w-4xl mx-auto rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-sm flex flex-col min-h-[640px] lg:min-h-[720px]">
                {/* 1. Chat Header */}
                <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-2xs">
                      <MessageSquare className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                          {shop.name} 예약 전담 파트너 (체크온)
                        </h3>
                        <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                      </div>
                      <p className="text-[0.6875rem] text-emerald-600 dark:text-emerald-400 font-medium">
                        대화창에서 상담부터 자동예약까지 원스톱으로 처리됩니다
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setBookingMode("calendar")}
                      className="hidden sm:inline-flex items-center gap-1 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 cursor-pointer shadow-2xs"
                    >
                      <CalendarIcon className="h-3 w-3 text-emerald-600" />
                      <span>캘린더로 직접 선택</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetChat}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-700 shadow-2xs cursor-pointer"
                      title="대화 초기화"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>대화 초기화</span>
                    </button>
                  </div>
                </div>

                {/* 2. Top Smart Action & Check Popup Bar (대화창 상단 스마트 체크 팝업) */}
                {conflictNotice && (
                  <div className="mb-3 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/20 p-3.5 sm:p-4 shadow-sm animate-in slide-in-from-top-2 duration-200">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                        <AlertTriangle className="h-4 w-4" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-black text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                            선택하신 [{conflictNotice.requestedTime}] 타임 마감 안내
                          </span>
                          <button
                            type="button"
                            onClick={() => setConflictNotice(null)}
                            className="text-[11px] text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                          >
                            닫기 ✕
                          </button>
                        </div>
                        <p className="text-xs text-rose-800 dark:text-rose-300 mt-1 leading-relaxed">
                          {conflictNotice.reason}
                        </p>

                        {conflictNotice.nextBestSlot && (
                          <div className="mt-2.5 pt-2 border-t border-rose-200/60 dark:border-rose-900/40 flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                              가장 빠른 추천 타임:
                            </span>
                            <button
                              type="button"
                              onClick={() => handleApplyNextBestSlot(conflictNotice.nextBestSlot!)}
                              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-xs active:scale-95 transition-all cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>⚡ {conflictNotice.nextBestSlot}으로 즉시 변경</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {confirmedReservation ? (
                  confirmedReservation.status === "failed" ? (
                    /* 예약 취소 완료 상태 안내 */
                    <div className="mb-3 rounded-2xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 p-3.5 sm:p-4 text-xs text-zinc-600 dark:text-zinc-300 flex items-center justify-between shadow-2xs animate-in fade-in">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-zinc-200 dark:bg-zinc-700 text-zinc-500 font-bold">
                          ✕
                        </span>
                        <div>
                          <strong className="font-bold text-zinc-900 dark:text-zinc-100 block">
                            예약이 정상적으로 취소되었습니다
                          </strong>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            해당 시간대 슬롯은 정상 반환되었습니다. 언제든 다시 예약해 주세요.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmedReservation(null);
                          setBookingConfirmed(false);
                        }}
                        className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-zinc-900 shadow-2xs cursor-pointer"
                      >
                        새 예약하기
                      </button>
                    </div>
                  ) : confirmedReservation.status === "confirmed" ||
                    confirmedReservation.depositStatus === "paid" ? (
                    /* 예약금 입금 확인 완료 및 원장님 최종 확정 상태 */
                    <div className="mb-3 rounded-2xl bg-emerald-600 border border-emerald-500/60 p-3.5 sm:p-4 text-white shadow-md animate-in fade-in space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white shadow-xs">
                            <CheckCircle2 className="h-4 w-4" />
                          </span>
                          <div>
                            <strong className="font-extrabold text-xs sm:text-sm block">
                              🎉 예약금 확인 완료 · 예약 최종 확정!
                            </strong>
                            <p className="text-[11px] text-emerald-100 mt-0.5">
                              {confirmedReservation.menu || summary.menuName || selectedMenu.name} ·{" "}
                              {confirmedReservation.date || selectedDate}{" "}
                              {confirmedReservation.time || selectedTime} (원장님 확정 완료 ✨)
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-black bg-white text-emerald-800 px-2.5 py-1 rounded-full shadow-2xs shrink-0">
                          확정 완료 ✓
                        </span>
                      </div>

                      {/* [5단계 연동] 방문 전 길찾기 및 지각/노쇼 방지 안내 */}
                      <div className="rounded-xl bg-black/15 p-2.5 text-[11px] space-y-1.5 leading-relaxed text-emerald-50">
                        <div className="flex items-center justify-between font-semibold flex-wrap gap-1">
                          <span className="flex items-center gap-1">
                            <span>📍</span>
                            <span>{shop.address || "매장 위치 안내"}</span>
                          </span>
                          <a
                            href={`https://map.kakao.com/link/search/${encodeURIComponent(shop.address || shop.name)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="underline text-[10px] font-bold text-white hover:text-emerald-200 shrink-0"
                          >
                            카카오맵 길찾기 →
                          </a>
                        </div>
                        <p className="text-[10px] opacity-90">
                          * 1:1 예약제 특성상 15분 이상 지각 시 시술 제한이 있을 수 있으니 예약
                          시간을 지켜주시기 바랍니다.
                        </p>
                      </div>

                      {/* [3단계 액션] 일정 변경 & 예약 취소 버튼 */}
                      <div className="pt-2 border-t border-white/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 text-xs">
                        <span className="text-[11px] text-emerald-100 flex items-center gap-1">
                          <span>📱</span>
                          <span>예약 확정 안내가 고객님 휴대폰으로 자동 발송되었습니다.</span>
                        </span>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setIsRescheduleOpen(true)}
                            className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                          >
                            <CalendarIcon className="h-3.5 w-3.5" />
                            <span>일정 변경</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsCancelModalOpen(true)}
                            className="px-3 py-1.5 rounded-xl bg-black/20 hover:bg-black/30 text-rose-100 hover:text-white font-bold transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                          >
                            <span>예약 취소</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* 예약금 입금 확인 대기 상태 */
                    <div className="mb-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 p-3 sm:p-3.5 text-xs text-amber-900 dark:text-amber-200 shadow-2xs animate-in fade-in space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
                            <Clock className="h-4 w-4" />
                          </span>
                          <div>
                            <strong className="font-bold text-xs block text-amber-900 dark:text-amber-200">
                              ⏳ 예약 신청 접수 완료 (예약금 입금 확인 대기)
                            </strong>
                            <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                              {confirmedReservation.menu || summary.menuName || selectedMenu.name} ·{" "}
                              {confirmedReservation.date || selectedDate}{" "}
                              {confirmedReservation.time || selectedTime}
                              {depositSettings.enabled && ` (예약금: ${depositSettings.amount}원)`}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold bg-amber-200/80 dark:bg-amber-900/80 text-amber-800 dark:text-amber-200 px-2 py-0.5 rounded-lg shrink-0 self-start sm:self-auto">
                          입금 확인 중
                        </span>
                      </div>

                      {/* [3단계 액션] 일정 변경 & 예약 취소 버튼 */}
                      <div className="pt-2 border-t border-amber-200/60 dark:border-amber-900/40 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 text-xs">
                        <span className="text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-1">
                          <span>📱</span>
                          <span>예약 신청 접수 안내가 고객님 휴대폰으로 자동 발송되었습니다.</span>
                        </span>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setIsRescheduleOpen(true)}
                            className="px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-zinc-800 text-amber-900 dark:text-amber-200 font-bold hover:bg-amber-100 transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                          >
                            <CalendarIcon className="h-3.5 w-3.5" />
                            <span>일정 변경</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsCancelModalOpen(true)}
                            className="px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-zinc-800 text-rose-700 dark:text-rose-300 font-bold hover:bg-rose-50 transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                          >
                            <span>예약 취소</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                ) : isReadyToConfirm ? (
                  /* State A: Final Reservation Ready to Confirm */
                  <div className="mb-3 rounded-2xl border border-emerald-500/40 bg-emerald-600 text-white shadow-md transition-all overflow-hidden">
                    {/* Clickable Header Bar */}
                    <div
                      onClick={() => setIsTopPopupOpen((prev) => !prev)}
                      className="p-3 sm:p-3.5 flex items-center justify-between cursor-pointer hover:bg-black/5 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white shadow-xs">
                          <CheckCircle2 className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs sm:text-sm font-black tracking-tight">
                              ✨ 최종 예약 확인서 완성
                            </span>
                            <span className="text-[10px] bg-white text-emerald-800 font-extrabold px-2 py-0.5 rounded-full shadow-2xs">
                              {isTopPopupOpen ? "터치하여 닫기" : "터치하여 최종 확정"}
                            </span>
                          </div>
                          <p className="text-[11px] text-emerald-100 truncate mt-0.5">
                            {summary.menuName || selectedMenu.name} · {selectedDate || summary.date}{" "}
                            {selectedTime || summary.time} ·{" "}
                            {(summary.totalPrice || selectedMenu.price).toLocaleString()}원
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 pl-2">
                        <span className="hidden sm:inline text-xs font-bold text-white/90">
                          {isTopPopupOpen ? "접기 ▴" : "내용 확인 ▾"}
                        </span>
                        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/20 text-white">
                          {isTopPopupOpen ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Dropdown Card (Expanded) */}
                    {isTopPopupOpen && (
                      <div className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 p-4 sm:p-5 border-t border-emerald-500/30 space-y-3.5 animate-in slide-in-from-top-2 duration-200">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                          <div className="bg-zinc-50 dark:bg-zinc-800 p-2.5 rounded-xl border border-zinc-200/60 dark:border-zinc-700/60">
                            <span className="text-[10px] text-zinc-400 font-medium block">
                              예약 매장
                            </span>
                            <span className="font-bold text-zinc-900 dark:text-zinc-100 truncate block mt-0.5">
                              {shop.name}
                            </span>
                          </div>
                          <div className="bg-zinc-50 dark:bg-zinc-800 p-2.5 rounded-xl border border-zinc-200/60 dark:border-zinc-700/60">
                            <span className="text-[10px] text-zinc-400 font-medium block">
                              시술 메뉴
                            </span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-400 truncate block mt-0.5">
                              {summary.menuName || selectedMenu.name}
                              {summary.addons?.length ? ` (+${summary.addons.join(", ")})` : ""}
                            </span>
                          </div>
                          <div className="bg-zinc-50 dark:bg-zinc-800 p-2.5 rounded-xl border border-zinc-200/60 dark:border-zinc-700/60">
                            <span className="text-[10px] text-zinc-400 font-medium block">
                              예약 일시
                            </span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-400 truncate block mt-0.5">
                              {selectedDate || summary.date} {selectedTime || summary.time}
                            </span>
                          </div>
                          <div className="bg-zinc-50 dark:bg-zinc-800 p-2.5 rounded-xl border border-zinc-200/60 dark:border-zinc-700/60">
                            <span className="text-[10px] text-zinc-400 font-medium block">
                              소요 시간
                            </span>
                            <span className="font-semibold text-zinc-800 dark:text-zinc-200 block mt-0.5">
                              약 {summary.durationMinutes || selectedMenu.durationMinutes}분
                            </span>
                          </div>
                          <div className="bg-zinc-50 dark:bg-zinc-800 p-2.5 rounded-xl border border-zinc-200/60 dark:border-zinc-700/60">
                            <span className="text-[10px] text-zinc-400 font-medium block">
                              예약 고객
                            </span>
                            <span className="font-bold text-zinc-900 dark:text-zinc-100 truncate block mt-0.5">
                              {customerName || summary.customerName || "예약 고객"} 님 (
                              {customerPhone || summary.customerPhone})
                            </span>
                          </div>
                          <div className="bg-zinc-50 dark:bg-zinc-800 p-2.5 rounded-xl border border-zinc-200/60 dark:border-zinc-700/60">
                            <span className="text-[10px] text-zinc-400 font-medium block">
                              결제 예상액
                            </span>
                            <span className="font-extrabold text-emerald-700 dark:text-emerald-400 truncate block mt-0.5">
                              {(summary.totalPrice || selectedMenu.price).toLocaleString()}원
                            </span>
                          </div>
                        </div>

                        {depositSettings.enabled && (
                          <div className="p-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-[11px] text-amber-900 dark:text-amber-200">
                            <span>
                              예약금 안내: <strong>{depositSettings.amount}원</strong> (
                              {depositSettings.account})
                            </span>
                          </div>
                        )}

                        <button
                          type="button"
                          disabled={isLoading || Boolean(confirmedReservation)}
                          onClick={() => {
                            handleConfirmReservation();
                            setIsTopPopupOpen(false); // 승인 후 위로 넘어가 닫힘!
                          }}
                          className="w-full h-12 rounded-2xl text-white text-xs sm:text-sm font-bold shadow-md bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-5 w-5" />
                          <span>🎉 이대로 최종 예약 확정하기</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  /* State B: Active Coordinating & Time Slot Selector Bar */
                  <div className="mb-3 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/95 shadow-2xs transition-all overflow-hidden">
                    {/* Clickable Header Bar */}
                    <div
                      onClick={() => setIsTopPopupOpen((prev) => !prev)}
                      className="p-2.5 sm:p-3 flex items-center justify-between cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <Clock className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                              가능 시간대 확인
                            </span>
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.2 rounded font-semibold border border-emerald-200/50 dark:border-emerald-800/50">
                              터치하여 열기/접기
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                            선택:{" "}
                            <strong className="text-emerald-700 dark:text-emerald-400 font-bold">
                              {selectedMenu.name}
                            </strong>{" "}
                            · {selectedDate || summary.date} {selectedTime || summary.time}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                          isTopPopupOpen
                            ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-2xs"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                        }`}
                      >
                        <span>{isTopPopupOpen ? "접기 ▴" : "시간대 선택 ▾"}</span>
                      </button>
                    </div>

                    {/* Dropdown Time Picker (Expanded) */}
                    {isTopPopupOpen && (
                      <div className="p-3 sm:p-4 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-800/40 space-y-2.5 animate-in slide-in-from-top-2 duration-200">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            시간대를 터치하시면 대화창에 바로 반영되며 자동으로 접힙니다
                          </span>

                          {/* Date Switcher */}
                          <div className="flex items-center gap-1 bg-white dark:bg-zinc-800 p-0.5 rounded-xl border border-zinc-200/80 dark:border-zinc-700/80 shadow-2xs">
                            <button
                              type="button"
                              onClick={() => setChatActiveDateTab("today")}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                chatActiveDateTab === "today"
                                  ? "bg-emerald-600 text-white shadow-2xs"
                                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
                              }`}
                            >
                              오늘 9/30 (화)
                            </button>
                            <button
                              type="button"
                              onClick={() => setChatActiveDateTab("tomorrow")}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                chatActiveDateTab === "tomorrow"
                                  ? "bg-emerald-600 text-white shadow-2xs"
                                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
                              }`}
                            >
                              내일 10/1 (수)
                            </button>
                          </div>
                        </div>

                        {/* Clickable Time Buttons Grid */}
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2 pt-0.5">
                          {activeChatSlots.map((slot) => {
                            const isCurrentDate =
                              chatActiveDateTab === "today"
                                ? selectedDate.includes("09-30") || selectedDate.includes("오늘")
                                : selectedDate.includes("10-01") || selectedDate.includes("내일");
                            const isSelected =
                              isCurrentDate &&
                              (selectedTime === slot.time || summary.time === slot.time);

                            return (
                              <button
                                key={slot.time}
                                type="button"
                                disabled={isLoading}
                                onClick={() => {
                                  handleSelectTimeSlotInChat(slot.time);
                                  setIsTopPopupOpen(false); // 선택 후 상단 팝업이 위로 접힘!
                                }}
                                className={`py-2 px-1.5 rounded-xl border text-center transition-all duration-150 cursor-pointer flex flex-col items-center justify-center gap-0.5 active:scale-95 ${
                                  isSelected
                                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm ring-2 ring-emerald-500/30 font-bold scale-[1.02]"
                                    : "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-200 dark:border-zinc-700 hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30"
                                }`}
                              >
                                <span className="text-xs sm:text-sm font-bold tracking-tight">
                                  {slot.time}
                                </span>
                                <span
                                  className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                                    isSelected
                                      ? "bg-emerald-700 text-white"
                                      : "bg-zinc-100 dark:bg-zinc-700 text-emerald-700 dark:text-emerald-400"
                                  }`}
                                >
                                  {slot.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Chat Message Scroll Area (Clean Conversational Bubbles Only) */}
                <div
                  ref={chatContainerRef}
                  className="flex-1 overflow-y-auto py-2 space-y-4 pr-1 text-xs min-h-[320px] max-h-[520px]"
                >
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div className="flex items-end gap-2 max-w-[85%]">
                        {msg.role === "assistant" && (
                          <div className="mb-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-900 dark:bg-white text-[10px] font-bold text-white dark:text-zinc-900 shadow-2xs">
                            C
                          </div>
                        )}
                        <div
                          className={`rounded-2xl px-4 py-2.5 leading-relaxed whitespace-pre-wrap shadow-2xs ${
                            msg.role === "user"
                              ? "bg-emerald-600 text-white rounded-br-xs font-medium"
                              : "bg-[#F4F4F5] dark:bg-zinc-800 text-[#111111] dark:text-zinc-100 rounded-bl-xs"
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                      <span className="text-[0.625rem] text-zinc-400 mt-1 px-1">
                        {msg.timestamp}
                      </span>
                    </div>
                  ))}

                  {isLoading && (
                    <div className="flex items-start gap-2 max-w-[85%]">
                      <div className="mb-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-900 dark:bg-white text-[10px] font-bold text-white dark:text-zinc-900">
                        C
                      </div>
                      <div className="flex items-center gap-1.5 text-zinc-400 bg-[#F4F4F5] dark:bg-zinc-800 px-3.5 py-2.5 rounded-2xl rounded-bl-xs shadow-2xs">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-bounce" />
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:0.2s]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:0.4s]" />
                        <span className="text-[0.6875rem] ml-1 text-zinc-600 dark:text-zinc-300">
                          매장 일정 확인 및 조건 조율 중...
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* 4. Error Message */}
                {errorMessage && (
                  <div className="flex items-center gap-2 border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2 text-xs text-red-700 dark:text-red-300 rounded-xl my-2">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* 5. Dynamic Quick Prompt Chips */}
                <div className="py-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {(summary.isComplete ||
                  ((customerPhone || summary.customerPhone) && (selectedTime || summary.time))
                    ? [
                        "🎉 이대로 예약 확정할게요",
                        "다른 시간대로 변경할게요",
                        "🙋 원장님께 직접 문의",
                        "타샵 쏙오프 추가해주세요",
                      ]
                    : (summary.time || selectedTime) && !(customerPhone || summary.customerPhone)
                      ? [
                          "김민지 010-1234-5678",
                          "이지은 010-9876-5432",
                          "오늘 18:00으로 바꿀게요",
                          "🙋 원장님께 직접 문의",
                        ]
                      : [
                          "오늘 17:30으로 예약",
                          "내일 14:00으로 예약",
                          "🙋 원장님께 직접 문의",
                          "이벤트/할인 문의",
                          "타샵 젤 제거(쏙오프) 얼마예요?",
                        ]
                  ).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        if (chip === "🎉 이대로 예약 확정할게요") {
                          handleConfirmReservation();
                        } else {
                          handleSendMessage(chip);
                        }
                      }}
                      className="shrink-0 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-400 border border-transparent hover:border-emerald-200 dark:hover:border-emerald-800 text-[0.6875rem] font-medium text-zinc-700 dark:text-zinc-300 px-3 py-1 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* 6. Chat Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="pt-2 flex flex-col gap-1.5"
                >
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        ref={inputRef}
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="원하시는 시술과 일정을 편하게 말씀해 주세요 (예: 내일 오후 3시 예약할게요)"
                        maxLength={200}
                        disabled={isLoading}
                        className="w-full h-11 px-3.5 pr-14 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs font-medium focus:outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800 transition-colors disabled:opacity-50"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-zinc-400">
                        {inputText.length}/200
                      </span>
                    </div>
                    <button
                      type="submit"
                      disabled={!inputText.trim() || isLoading}
                      className="h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-xs"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                  {isTypingDetected && (
                    <div className="flex items-center gap-1.5 text-[0.6875rem] text-emerald-600 dark:text-emerald-400 font-semibold px-1">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>대화 내용에 맞춰 예약 가능 일정을 확인하고 있습니다...</span>
                    </div>
                  )}
                </form>
              </div>
            )}
          </div>

          {/* ================= 4. TREATMENT MENU & PRICING SELECTION ================= */}
          <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Tag className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-white">
                  시술 메뉴 & 가격 상세
                </h2>
              </div>
              <span className="text-xs text-[#6B7280] dark:text-zinc-400">
                원하시는 시술을 탭하면 파트너 상담창에 바로 반영됩니다
              </span>
            </div>

            {/* Category Filter Pills (전체, 페이스 케어, 바디 관리 등) */}
            {availableCategories.length > 2 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {availableCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`group relative px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center justify-center ${
                      activeCategory === cat
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-extrabold shadow-2xs"
                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                    }`}
                  >
                    <span>{cat}</span>
                    {activeCategory === cat ? (
                      <span
                        className="nav-active-bar pointer-events-none absolute -bottom-0.5 left-1/2 h-[2.5px] rounded-full bg-emerald-500"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className="pointer-events-none absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-[2px] w-0 rounded-full bg-emerald-500/40 opacity-0 transition-all duration-200 ease-out group-hover:w-3 group-hover:opacity-60"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {displayedMenuList.map((item) => {
                const isSelected = selectedMenu.id === item.id;
                const isSoldOut = !!item.isSoldOut;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectMenu(item)}
                    disabled={isSoldOut}
                    className={`p-4 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between ${
                      isSoldOut
                        ? "border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-800/50 opacity-60 cursor-not-allowed"
                        : isSelected
                          ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20 shadow-xs cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
                          : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/40 hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-xs cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {item.category && (
                            <span className="text-[0.625rem] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200/60 dark:border-emerald-800/60">
                              {item.category}
                            </span>
                          )}
                          {item.isPopular && (
                            <span className="inline-flex items-center gap-0.5 text-[0.625rem] font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-300/60">
                              <Flame className="h-3 w-3 text-amber-600" />
                              인기/대표
                            </span>
                          )}
                          {isSoldOut && (
                            <span className="inline-flex items-center gap-0.5 text-[0.625rem] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 px-2 py-0.5 rounded-md border border-rose-300/60">
                              <AlertCircle className="h-3 w-3 text-rose-600" />
                              품절 (예약 불가)
                            </span>
                          )}
                          <span
                            className={`font-bold text-sm ${isSoldOut ? "text-zinc-500 line-through" : "text-[#111111] dark:text-white"}`}
                          >
                            {item.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400 flex items-center gap-0.5">
                            <Clock className="h-3 w-3" />
                            {item.durationMinutes}분
                          </span>
                          {isSelected && !isSoldOut && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white text-[0.625rem]">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                      </div>
                      {item.description && (
                        <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-3 pt-2 border-t border-zinc-200/50 dark:border-zinc-700/50 flex items-center justify-between">
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {isSoldOut ? "예약 마감" : "시술 금액"}
                      </span>
                      <span
                        className={`text-sm font-extrabold ${isSoldOut ? "text-zinc-400 line-through" : "text-emerald-700 dark:text-emerald-400"}`}
                      >
                        {item.price.toLocaleString()}원
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* [3단계] 예약 취소 확인 및 환불 규정 팝업 모달 */}
        {isCancelModalOpen && confirmedReservation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <h3 className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-rose-500" />
                  <span>예약 취소 및 환불 안내</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(false)}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {(() => {
                const policy = calculateCancellationPolicy(
                  confirmedReservation.date,
                  confirmedReservation.time,
                  confirmedReservation.depositAmount,
                );
                return (
                  <div className="space-y-3.5 text-xs">
                    <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 p-3.5 space-y-2 border border-zinc-200/60 dark:border-zinc-700/60">
                      <div className="flex justify-between">
                        <span className="text-zinc-500">취소 대상 일정</span>
                        <strong className="text-zinc-900 dark:text-zinc-100 font-bold">
                          {confirmedReservation.date} {confirmedReservation.time}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500">예약 메뉴</span>
                        <strong className="text-zinc-900 dark:text-zinc-100 font-bold">
                          {confirmedReservation.menu}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500">예치 예약금</span>
                        <span className="font-mono text-zinc-800 dark:text-zinc-200 font-bold">
                          {confirmedReservation.depositAmount || "20,000"}원
                        </span>
                      </div>
                    </div>

                    {/* Refund Calculation Box */}
                    <div
                      className={`rounded-2xl p-4 border space-y-2 ${
                        policy.canCancelFree
                          ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                          : "bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200"
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-sm">
                        <span>환불 예정액</span>
                        <span className="font-mono font-black text-base">
                          {policy.refundAmount.toLocaleString()}원
                          {policy.canCancelFree ? " (전액 환불)" : " (환불 불가)"}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed opacity-90">
                        {policy.policyDescription}
                      </p>
                      {!policy.canCancelFree && (
                        <div className="mt-1 pt-1.5 border-t border-rose-200/60 dark:border-rose-800/60 text-[10px] text-rose-700 dark:text-rose-300">
                          💡 당일 취소 대신 <strong>[일정 무료 변경]</strong>을 이용하시면 예약금
                          소멸 없이 일정을 조정하실 수 있습니다.
                        </div>
                      )}
                    </div>

                    {/* Cancel Reason Input */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                        취소 사유 (선택)
                      </label>
                      <input
                        type="text"
                        value={cancelReasonText}
                        onChange={(e) => setCancelReasonText(e.target.value)}
                        placeholder="예: 급한 일정이 생겼어요 / 개인 사정 등"
                        className="w-full h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-rose-500"
                      />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsCancelModalOpen(false)}
                        className="flex-1 py-3 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        예약 유지하기
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmCancelReservation}
                        className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                      >
                        확인 및 예약 취소
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* [3단계] 예약 일정 변경 모달 */}
        {isRescheduleOpen && confirmedReservation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <h3 className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
                  <CalendarIcon className="h-5 w-5 text-emerald-600" />
                  <span>예약 일정 변경</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsRescheduleOpen(false)}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3.5 text-xs">
                <p className="text-zinc-600 dark:text-zinc-400">
                  원하시는 새 일자와 시간대를 선택해 주세요. 기존 시간대는 즉시 반환되며 새 일정으로
                  확정됩니다.
                </p>

                {/* Date Tabs */}
                <div className="flex items-center gap-2 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
                  <button
                    type="button"
                    onClick={() => setRescheduleDateTab("today")}
                    className={`flex-1 py-2 rounded-lg font-bold transition-all cursor-pointer ${
                      rescheduleDateTab === "today"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
                    }`}
                  >
                    오늘 (9/30 화)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRescheduleDateTab("tomorrow")}
                    className={`flex-1 py-2 rounded-lg font-bold transition-all cursor-pointer ${
                      rescheduleDateTab === "tomorrow"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
                    }`}
                  >
                    내일 (10/1 수)
                  </button>
                </div>

                {/* Time Slot Grid */}
                <div className="space-y-1.5">
                  <label className="font-bold text-zinc-700 dark:text-zinc-300">
                    변경 가능한 실시간 슬롯 (
                    {rescheduleDateTab === "today"
                      ? todayAvailableSlots.length
                      : tomorrowAvailableSlots.length}
                    개 가능)
                  </label>
                  <div className="grid grid-cols-4 gap-2 max-h-56 overflow-y-auto p-1">
                    {(rescheduleDateTab === "today"
                      ? todayAvailableSlots
                      : tomorrowAvailableSlots
                    ).map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          const targetDateStr =
                            rescheduleDateTab === "today" ? "2026-09-30 (화)" : "2026-10-01 (수)";
                          handleConfirmReschedule(targetDateStr, slot);
                        }}
                        className="py-2.5 px-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-500 font-extrabold text-xs text-zinc-900 dark:text-white transition-all cursor-pointer active:scale-95"
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setIsRescheduleOpen(false)}
                    className="w-full py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 font-semibold cursor-pointer hover:bg-zinc-50"
                  >
                    닫기
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
