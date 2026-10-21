"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import {
  Store,
  Sparkles,
  CheckCircle2,
  Clock,
  Phone,
  MapPin,
  Calendar as CalendarIcon,
  Send,
  CreditCard,
  Copy,
  Check,
  Share2,
  ChevronRight,
  Info,
  Tag,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  Gift,
} from "lucide-react";
import { toast } from "sonner";
import {
  useShopBySlug,
  saveCustomerBooking,
  getShopBookingUrl,
  type ShopMenuItem,
  DEFAULT_MENU_ITEMS,
} from "@/lib/shop-store";

interface ShopCustomerPageClientProps {
  slug: string;
}

export default function ShopCustomerPageClient({ slug }: ShopCustomerPageClientProps) {
  const { shop, mounted } = useShopBySlug(slug);

  // Selected treatment menu
  const menuList: ShopMenuItem[] =
    shop.menuItems && shop.menuItems.length > 0 ? shop.menuItems : DEFAULT_MENU_ITEMS;
  const [selectedMenu, setSelectedMenu] = useState<ShopMenuItem>(menuList[0] || DEFAULT_MENU_ITEMS[0]);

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

  // Booking details state
  const [selectedDate, setSelectedDate] = useState("2026-09-30 (화)");
  const [selectedTime, setSelectedTime] = useState("14:00");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerMemo, setCustomerMemo] = useState("");
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [confirmedReservation, setConfirmedReservation] = useState<any>(null);

  // Deposit settings (from localStorage or defaults)
  const [depositSettings, setDepositSettings] = useState({
    enabled: true,
    amount: "20,000",
    account: "카카오뱅크 3333-12-3456789 (체크온)",
  });

  useEffect(() => {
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
  }, []);

  // AI Chat state for 1:1 coordination
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; role: "ai" | "user"; text: string; time: string }>>([
    {
      id: "ai-init",
      role: "ai",
      text: `안녕하세요! '${shop.name}' 24시간 실시간 AI 예약 비서입니다.\n\n원하시는 시술과 희망하시는 날짜·시간을 편하게 말씀해 주세요. (예: 내일 오후 2시에 예약 가능한가요?)`,
      time: "방금 전",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const scrollToChatBottom = () => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToChatBottom();
  }, [chatMessages, isAiTyping]);

  // Handle customer message send
  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isAiTyping) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user" as const,
      text,
      time: "방금",
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsAiTyping(true);

    setTimeout(() => {
      let reply = "";
      if (text.includes("내일") || text.includes("오늘") || text.includes("시간") || text.includes("예약")) {
        reply = `네, 고객님! 말씀해주신 시간대 가능합니다. 원장님 시술 스케줄과 겹치지 않도록 조율을 완료했습니다. 아래 예약 신청서에서 성함과 연락처를 남겨주시면 확정됩니다.`;
        if (text.includes("3시") || text.includes("15시")) setSelectedTime("15:00");
        else if (text.includes("4시") || text.includes("16시")) setSelectedTime("16:00");
        else if (text.includes("오전") || text.includes("11시")) setSelectedTime("11:00");
      } else if (text.includes("가격") || text.includes("얼마")) {
        reply = `선택하신 '${selectedMenu.name}'의 시술 가격은 ${selectedMenu.price.toLocaleString()}원(소요시간 약 ${selectedMenu.durationMinutes}분)입니다. 추가 문의사항이 있으신가요?`;
      } else {
        reply = `네, 확인했습니다! '${selectedMenu.name}' 시술로 ${selectedDate} ${selectedTime}에 예약 접수가 준비되었습니다.`;
      }

      setChatMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: "ai",
          text: reply,
          time: "방금",
        },
      ]);
      setIsAiTyping(false);
    }, 700);
  };

  // Submit Final Reservation
  const handleConfirmReservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      toast.error("예약자 성함을 입력해 주세요.");
      return;
    }
    if (!customerPhone.trim()) {
      toast.error("예약자 연락처(휴대폰 번호)를 입력해 주세요.");
      return;
    }

    const newRes = {
      id: `res-${Date.now()}`,
      time: selectedTime,
      date: "09.30",
      isoDate: "2026-09-30",
      customer: customerName.trim(),
      menu: selectedMenu.name,
      price: selectedMenu.price,
      status: "coordinated",
      summary: `${selectedMenu.name} · ${selectedMenu.durationMinutes}분 (고유 링크 접수)`,
      duration: `${selectedMenu.durationMinutes}분`,
      soakOff: "해당 없음",
      note: `고객 연락처: ${customerPhone.trim()} ${customerMemo ? `/ 메모: ${customerMemo.trim()}` : ""}`,
      tags: ["고유링크예약", "온라인신규"],
    };

    // Save to customer bookings so admin calendar displays it immediately!
    saveCustomerBooking(newRes);

    setConfirmedReservation(newRes);
    setBookingConfirmed(true);
    toast.success("🎉 예약 신청이 정상적으로 완료되었습니다!");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCopyShopUrl = () => {
    navigator.clipboard.writeText(getShopBookingUrl(shop.slug));
    toast.success("매장 링크가 복사되었습니다!");
  };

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
                src={shop.imageUrl || "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1200&q=80"}
                alt={shop.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

              {/* Status pill on cover */}
              <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-black/60 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white border border-white/20">
                <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>24시간 실시간 AI 예약 가능</span>
              </div>

              {/* Store Title on Cover bottom */}
              <div className="absolute bottom-4 left-4 sm:left-6 right-4 text-white space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-emerald-500 text-zinc-950 px-2 py-0.5 text-xs font-extrabold tracking-wide">
                    {shop.category || "뷰티샵"}
                  </span>
                  <span className="text-xs text-white/80 font-mono">
                    checkon.kr/{shop.slug}
                  </span>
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
                    <strong>영업시간:</strong> {shop.hours || "10:00 ~ 20:00"} {shop.breakTime ? `(휴게: ${shop.breakTime})` : ""}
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
                    <strong>• 입금 계좌:</strong> {depositSettings.account}<br />
                    안내 계좌로 입금 확인 시 원장님 승인 문자가 즉시 발송됩니다.
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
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
            <div className="overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-teal-500/10 dark:from-emerald-950/40 dark:via-zinc-900 dark:to-teal-950/30 p-5 sm:p-6 shadow-xs relative">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shrink-0 shadow-xs">
                    <Gift className="h-6 w-6 animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[0.6875rem] font-extrabold tracking-wide">
                        <Sparkles className="h-3 w-3" />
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

          {/* ================= 3. TREATMENT MENU & PRICING SELECTION ================= */}
          <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Tag className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-white">
                  시술 메뉴 & 가격 선택
                </h2>
              </div>
              <span className="text-xs text-[#6B7280] dark:text-zinc-400">
                원하시는 시술을 탭하세요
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
                        className="nav-active-bar pointer-events-none absolute -bottom-0.5 left-1/2 h-[2.5px] rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 shadow-[0_0_8px_rgba(16,185,129,0.7)]"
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
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedMenu(item);
                      toast.success(`'${item.name}' 시술이 선택되었습니다.`);
                    }}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20 shadow-xs"
                        : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/40 hover:border-zinc-300"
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
                          <span className="font-bold text-sm text-[#111111] dark:text-white">
                            {item.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400 flex items-center gap-0.5">
                            <Clock className="h-3 w-3" />
                            {item.durationMinutes}분
                          </span>
                          {isSelected && (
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
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">시술 금액</span>
                      <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                        {item.price.toLocaleString()}원
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ================= 4. AI 1:1 BOOKING COORDINATION & FORM ================= */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Left: AI 1:1 Live Chat (3 cols) */}
            <div className="lg:col-span-3 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-sm flex flex-col h-[520px]">
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                      AI 1:1 실시간 예약 도우미
                    </h3>
                    <p className="text-[0.6875rem] text-emerald-600 dark:text-emerald-400 font-semibold">
                      ● 24시간 실시간 응답 중
                    </p>
                  </div>
                </div>
              </div>

              {/* Chat Message Scroll Area */}
              <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1 text-xs">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 leading-relaxed whitespace-pre-wrap ${
                        msg.role === "user"
                          ? "bg-emerald-600 text-white rounded-br-xs font-medium"
                          : "bg-zinc-100 dark:bg-zinc-800 text-[#111111] dark:text-zinc-100 rounded-bl-xs"
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[0.625rem] text-zinc-400 mt-1 px-1">
                      {msg.time}
                    </span>
                  </div>
                ))}
                {isAiTyping && (
                  <div className="flex items-center gap-1.5 text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-3 py-2 rounded-xl w-fit">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-bounce" />
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-bounce delay-100" />
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-bounce delay-200" />
                    <span className="text-[0.6875rem] ml-1">AI 일정 조율 중...</span>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Quick Prompt Chips */}
              <div className="py-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {[
                  "내일 오후 2시 가능한가요?",
                  "오늘 저녁 예약 원해요",
                  "소요 시간은 얼마나 걸리나요?",
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleSendMessage(chip)}
                    className="shrink-0 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-[0.6875rem] font-medium text-zinc-700 dark:text-zinc-300 px-3 py-1 transition-colors cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Chat Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="pt-2 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="예: 내일 오후 3시 예약하고 싶어요"
                  className="flex-1 h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs font-medium focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || isAiTyping}
                  className="h-10 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold transition-all cursor-pointer flex items-center justify-center shrink-0"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>

            {/* Right: Booking Form & Final Confirmation (2 cols) */}
            <form
              onSubmit={handleConfirmReservation}
              className="lg:col-span-2 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-sm space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3">
                  <h3 className="text-sm font-bold text-[#111111] dark:text-white flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>예약자 정보 및 일정 확인</span>
                  </h3>
                  <p className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400 mt-0.5">
                    아래 정보를 확인 후 예약 신청을 완료해 주세요.
                  </p>
                </div>

                {/* Selected Menu Pill */}
                <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-500/20 text-xs space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-500 dark:text-zinc-400">선택한 시술:</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {selectedMenu.name}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-500 dark:text-zinc-400">시술 가격:</span>
                    <span className="font-extrabold text-zinc-900 dark:text-white">
                      {selectedMenu.price.toLocaleString()}원
                    </span>
                  </div>
                </div>

                {/* Date & Time Select */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[0.6875rem] font-bold text-zinc-700 dark:text-zinc-300">
                      희망 일자
                    </label>
                    <select
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full h-9 px-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="2026-09-30 (화)">9월 30일 (화)</option>
                      <option value="2026-10-01 (수)">10월 1일 (수)</option>
                      <option value="2026-10-02 (목)">10월 2일 (목)</option>
                      <option value="2026-10-04 (토)">10월 4일 (토)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[0.6875rem] font-bold text-zinc-700 dark:text-zinc-300">
                      희망 시간
                    </label>
                    <select
                      value={selectedTime}
                      onChange={(e) => setSelectedTime(e.target.value)}
                      className="w-full h-9 px-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="10:30">10:30</option>
                      <option value="11:30">11:30</option>
                      <option value="14:00">14:00</option>
                      <option value="15:00">15:00</option>
                      <option value="16:30">16:30</option>
                      <option value="17:30">17:30</option>
                      <option value="18:30">18:30</option>
                    </select>
                  </div>
                </div>

                {/* Customer Name & Phone */}
                <div className="space-y-1">
                  <label className="text-[0.6875rem] font-bold text-zinc-700 dark:text-zinc-300">
                    예약자 성함 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="예: 김민지"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[0.6875rem] font-bold text-zinc-700 dark:text-zinc-300">
                    휴대폰 연락처 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="예: 010-1234-5678"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[0.6875rem] font-medium text-zinc-500">
                    원장님 전달 메모 (선택)
                  </label>
                  <input
                    type="text"
                    value={customerMemo}
                    onChange={(e) => setCustomerMemo(e.target.value)}
                    placeholder="예: 타샵 젤 제거 있어요, 손톱이 얇아요"
                    className="w-full h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500"
                  />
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
                  className="w-full h-11 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>예약 신청 완료하기</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
