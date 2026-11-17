"use client";

import { useState, useEffect } from "react";
import {
  X,
  Phone,
  User,
  Clock,
  Calendar,
  DollarSign,
  Tag,
  Check,
  FileText,
  Scissors,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { formatPrice, type Reservation } from "@/lib/demo-data";
import {
  useShopProfile,
  type ShopMenuItem,
  DEFAULT_MENU_ITEMS,
  saveCustomerBooking,
  recordCustomerBookingCRM,
} from "@/lib/shop-store";

interface ManualBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveSuccess?: (newBooking: Reservation) => void;
  defaultDate?: string; // "2026-09-30" or "9월 30일"
  defaultTime?: string; // "14:00"
}

const BOOKING_CHANNELS = [
  { id: "phone", label: "📞 전화 예약", tag: "전화예약" },
  { id: "walkin", label: "🚶 방문(워크인)", tag: "방문접수" },
  { id: "instagram", label: "💬 인스타 DM", tag: "인스타DM" },
  { id: "referral", label: "👥 지인 소개", tag: "지인소개" },
];

const COMMON_DURATIONS = [
  { value: 30, label: "30분" },
  { value: 60, label: "60분 (1시간)" },
  { value: 90, label: "90분 (1.5시간)" },
  { value: 120, label: "120분 (2시간)" },
];

const TIME_OPTIONS = [
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
];

export function ManualBookingModal({
  isOpen,
  onClose,
  onSaveSuccess,
  defaultDate = "2026-09-30",
  defaultTime = "14:00",
}: ManualBookingModalProps) {
  const { shop } = useShopProfile();
  const menuList: ShopMenuItem[] =
    shop.menuItems && shop.menuItems.length > 0 ? shop.menuItems : DEFAULT_MENU_ITEMS;

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [date, setDate] = useState("2026-09-30");
  const [time, setTime] = useState("14:00");
  const [selectedMenuId, setSelectedMenuId] = useState<string>(menuList[0]?.id || "m1");
  const [customMenuName, setCustomMenuName] = useState("");
  const [price, setPrice] = useState<number>(menuList[0]?.price || 50000);
  const [priceInput, setPriceInput] = useState<string>(
    (menuList[0]?.price || 50000).toLocaleString(),
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(
    menuList[0]?.durationMinutes || 60,
  );
  const [channel, setChannel] = useState("phone");
  const [depositStatus, setDepositStatus] = useState<"paid" | "waived" | "pending">("waived");
  const [note, setNote] = useState("");
  const [soakOff, setSoakOff] = useState("제거 없음");

  // Sync state whenever modal opens
  useEffect(() => {
    if (!isOpen) return;

    setCustomerName("");
    setCustomerPhone("");
    setDate(defaultDate.includes("-") ? defaultDate : "2026-09-30");
    setTime(defaultTime || "14:00");
    if (menuList.length > 0) {
      const first = menuList[0];
      setSelectedMenuId(first.id);
      setCustomMenuName(first.name);
      setPrice(first.price);
      setPriceInput(first.price.toLocaleString());
      setDurationMinutes(first.durationMinutes);
    }
    setChannel("phone");
    setDepositStatus("waived");
    setNote("");
    setSoakOff("제거 없음");
  }, [isOpen, defaultDate, defaultTime, menuList]);

  // Phone auto hyphen
  const handlePhoneChange = (val: string) => {
    const digits = val.replace(/[^0-9]/g, "");
    let formatted = digits;
    if (digits.length <= 3) {
      formatted = digits;
    } else if (digits.length <= 7) {
      formatted = `${digits.slice(0, 3)}-${digits.slice(3)}`;
    } else {
      formatted = `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 11)}`;
    }
    setCustomerPhone(formatted);
  };

  // Menu Select handler
  const handleMenuSelect = (menuId: string) => {
    setSelectedMenuId(menuId);
    if (menuId === "custom") {
      setCustomMenuName("");
      return;
    }
    const found = menuList.find((m) => m.id === menuId);
    if (found) {
      setCustomMenuName(found.name);
      setPrice(found.price);
      setPriceInput(found.price.toLocaleString());
      setDurationMinutes(found.durationMinutes);
    }
  };

  // Price handler
  const handlePriceChange = (val: string) => {
    const rawNumber = val.replace(/[^0-9]/g, "");
    if (!rawNumber) {
      setPrice(0);
      setPriceInput("");
      return;
    }
    const num = parseInt(rawNumber, 10);
    setPrice(num);
    setPriceInput(num.toLocaleString());
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      toast.error("고객 성함을 입력해 주세요.");
      return;
    }

    const menuName =
      selectedMenuId === "custom"
        ? customMenuName.trim() || "맞춤 시술"
        : menuList.find((m) => m.id === selectedMenuId)?.name || "기본 젤네일";

    // Format human-readable date label (e.g., "9월 30일")
    const dateParts = date.split("-");
    const formattedDate =
      dateParts.length === 3
        ? `${parseInt(dateParts[1], 10)}월 ${parseInt(dateParts[2], 10)}일`
        : "9월 30일";

    const channelTag = BOOKING_CHANNELS.find((c) => c.id === channel)?.tag || "전화예약";
    const tags = [channelTag];
    if (soakOff && soakOff !== "제거 없음") tags.push(soakOff);

    const newBooking: Reservation = {
      id: `manual-${Date.now()}`,
      customer: customerName.trim(),
      customerPhone: customerPhone.trim() || "010-0000-0000",
      date: formattedDate,
      time,
      isoDate: date,
      menu: menuName,
      price,
      duration: `${durationMinutes}분`,
      status: "done", // 원장님 직접 수기 등록은 바로 확정 완료!
      summary: `${menuName} (${soakOff} · ${durationMinutes}분)`,
      note: note.trim() || undefined,
      soakOff,
      tags,
      depositStatus,
      depositAmount: depositStatus === "paid" ? "20,000" : undefined,
    };

    try {
      // 1. Save to local storage & dispatch events
      saveCustomerBooking(newBooking);

      // 2. Register to CRM customer management
      recordCustomerBookingCRM({
        shopSlug: shop.slug || "momo-nail",
        name: newBooking.customer,
        phone: newBooking.customerPhone || "",
        menuName: newBooking.menu,
        price: newBooking.price,
        date: newBooking.date,
      }).catch(() => {});

      toast.success(`🎉 ${newBooking.customer} 고객님의 수기 예약이 확정 등록되었습니다!`, {
        description: `${newBooking.date} ${newBooking.time} · ${formatPrice(newBooking.price)} (${durationMinutes}분)`,
      });

      onSaveSuccess?.(newBooking);
      onClose();
    } catch {
      toast.error("수기 예약 등록 중 오류가 발생했습니다.");
    }
  };

  // Render check AFTER all hooks
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 px-4 py-3.5 sm:px-5 sm:py-4 bg-zinc-50/50 dark:bg-zinc-900/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
              <Phone className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-[#111111] dark:text-white">
                  전화 / 워크인 수기 예약 등록
                </h2>
                <span className="text-[0.625rem] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800/60">
                  즉시 확정
                </span>
              </div>
              <p className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400 line-clamp-1">
                등록 즉시 캘린더에 배정되며 온라인 해당 슬롯이 0초 마감됩니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body - Scrollable */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-4 sm:p-6 space-y-4 flex-1 overflow-y-auto overscroll-contain">
            {/* 1. Channel Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                접수 경로 (채널) *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {BOOKING_CHANNELS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setChannel(c.id)}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border active:scale-95 ${
                      channel === c.id
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs font-bold"
                        : "bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Customer Name & Phone (2 cols) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <User className="h-3.5 w-3.5 text-emerald-600" />
                    고객 성함 *
                  </span>
                  <span className="text-[0.6875rem] text-zinc-400 font-normal">필수</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="예: 김민지, 단골 고객"
                  className="h-11 sm:h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-bold text-foreground focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-emerald-600" />
                  휴대폰 번호
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="010-XXXX-XXXX"
                  className="h-11 sm:h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-semibold text-foreground focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* 3. Date & Time Selection (2 cols) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-blue-600" />
                  방문 날짜 *
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11 sm:h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-bold text-foreground focus:border-emerald-500 focus:outline-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-blue-600" />
                  시작 시간 *
                </label>
                <select
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="h-11 sm:h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-bold text-foreground focus:border-emerald-500 focus:outline-none cursor-pointer"
                >
                  {TIME_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4. Menu & Soakoff (2 cols) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                <Scissors className="h-3.5 w-3.5 text-emerald-600" />
                시술 메뉴 선택 *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={selectedMenuId}
                  onChange={(e) => handleMenuSelect(e.target.value)}
                  className="h-11 sm:h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-bold text-foreground focus:border-emerald-500 focus:outline-none cursor-pointer"
                >
                  {menuList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.price.toLocaleString()}원 / {m.durationMinutes}분)
                    </option>
                  ))}
                  <option value="custom">+ 직접 입력하기</option>
                </select>

                <select
                  value={soakOff}
                  onChange={(e) => setSoakOff(e.target.value)}
                  className="h-11 sm:h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-semibold text-foreground focus:border-emerald-500 focus:outline-none cursor-pointer"
                >
                  <option value="제거 없음">쏙오프: 제거 없음</option>
                  <option value="자샵 젤제거">쏙오프: 자샵 젤제거 (+15분)</option>
                  <option value="타샵 젤제거">쏙오프: 타샵 젤제거 (+30분)</option>
                </select>
              </div>

              {selectedMenuId === "custom" && (
                <input
                  type="text"
                  value={customMenuName}
                  onChange={(e) => setCustomMenuName(e.target.value)}
                  placeholder="시술명 직접 입력 (예: 이달의 아트 + 파츠 추가)"
                  className="h-11 sm:h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-medium text-foreground focus:border-emerald-500 focus:outline-none"
                />
              )}
            </div>

            {/* 5. Duration & Price (2 cols) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 p-3 space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                  <span>시술 시간(분)</span>
                  <span className="text-[0.6875rem] font-bold text-blue-600 dark:text-blue-400">
                    {durationMinutes}분 슬롯 점유
                  </span>
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={15}
                    step={5}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10) || 60)}
                    className="h-10 sm:h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-bold text-foreground focus:border-emerald-500 focus:outline-none"
                  />
                  <span className="text-xs font-bold text-zinc-500 shrink-0">분</span>
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {COMMON_DURATIONS.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setDurationMinutes(d.value)}
                      className={`min-h-[28px] text-[0.625rem] px-2.5 py-0.5 rounded font-semibold transition-colors cursor-pointer border active:scale-95 ${
                        durationMinutes === d.value
                          ? "bg-blue-600 text-white border-blue-600 font-bold"
                          : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                      }`}
                    >
                      {d.label.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 p-3 space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                  <span>시술 결제 금액</span>
                  <span className="text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400">
                    {price.toLocaleString()}원
                  </span>
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={priceInput}
                    onChange={(e) => handlePriceChange(e.target.value)}
                    placeholder="50,000"
                    className="h-10 sm:h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-bold text-foreground focus:border-emerald-500 focus:outline-none"
                  />
                  <span className="text-xs font-bold text-zinc-500 shrink-0">원</span>
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {[10000, 20000, 50000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        const next = price + amt;
                        setPrice(next);
                        setPriceInput(next.toLocaleString());
                      }}
                      className="min-h-[28px] text-[0.625rem] px-2 py-0.5 rounded font-semibold bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500 cursor-pointer active:scale-95"
                    >
                      +{amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 6. Deposit Status & Note */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  예약금 상태
                </label>
                <div className="flex items-center gap-1 text-xs flex-wrap">
                  {(
                    [
                      { id: "waived", label: "현장 결제 / 면제" },
                      { id: "paid", label: "입금 완료" },
                      { id: "pending", label: "입금 대기" },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setDepositStatus(s.id)}
                      className={`min-h-[28px] px-2.5 py-1 rounded-lg text-xs sm:text-[0.6875rem] font-semibold transition-colors cursor-pointer border active:scale-95 ${
                        depositStatus === s.id
                          ? "bg-emerald-600 text-white border-emerald-600 font-bold"
                          : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="원장님 수기 관리 메모 (예: 큐티클 얇음, 단골 손님, 11월 생일)"
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 text-sm sm:text-xs text-foreground placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Sticky Bottom Footer Actions for Easy One-Thumb Submit on Mobile */}
          <div className="p-3.5 sm:px-6 sm:py-3.5 border-t border-zinc-100 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md sticky bottom-0 shrink-0 flex items-center justify-end gap-2 safe-area-bottom">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 sm:flex-none rounded-xl border border-zinc-200 dark:border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-95 transition-all cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="min-h-[44px] flex-[2] sm:flex-none rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-5 py-2 text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>확정 예약 등록하기 ✓</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
