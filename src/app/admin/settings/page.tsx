"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { formatPrice, menuItems } from "@/lib/demo-data";
import {
  CreditCard,
  Check,
  Info,
  Copy,
  Store,
  ExternalLink,
  Gift,
  FileText,
  MessageSquare,
  Clock,
  Coffee,
  HelpCircle,
  Save,
  ShieldCheck,
  Lock,
  ChevronDown,
  ChevronUp,
  CalendarX,
  AlertCircle,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Flame,
  RotateCcw,
  Tag,
  Scissors,
} from "lucide-react";
import {
  useShopProfile,
  sanitizeShopSlug,
  getShopBookingUrl,
  type ShopMenuItem,
  addShopMenuItem,
  updateShopMenuItem,
  deleteShopMenuItem,
  toggleMenuItemSoldOut,
  toggleMenuItemHidden,
  resetShopMenuItemsToDefault,
} from "@/lib/shop-store";
import { useAuth } from "@/lib/auth-store";
import { MenuItemEditModal } from "@/components/admin/MenuItemEditModal";

interface DepositSettings {
  enabled: boolean;
  amount: string;
  target: string;
  account: string;
  message: string;
}

const DEPOSIT_TEMPLATES = [
  {
    name: "기본 신규 2만원형",
    amount: "20,000",
    target: "신규 고객",
    account: "카카오뱅크 3333-12-3456789 (체크온)",
    text: `안녕하세요, 고객님! 원활한 예약 진행과 노쇼 방지를 위해 예약금 20,000원 입금 확인 후 예약이 최종 확정됩니다.\n\n• 입금 계좌: 카카오뱅크 3333-12-3456789 (체크온)\n• 환불 규정: 예약 24시간 전 취소 시 100% 환불 / 당일 취소 또는 노쇼 시 환불 불가\n\n입금 후 성함을 말씀해주시면 즉시 예약을 확정해 드리겠습니다.`,
  },
  {
    name: "간편 1시간 이내형",
    amount: "10,000",
    target: "신규 고객",
    account: "토스뱅크 1000-12-345678 (체크온)",
    text: `노쇼 방지를 위한 예약금 안내입니다. 원활한 스케줄 조율을 위해 안내드리는 계좌(토스뱅크 1000-12-345678 체크온)로 예약금 10,000원을 1시간 이내에 입금해주시면 예약이 자동 확정됩니다. (예약 1일 전까지 무료 취소 가능)`,
  },
  {
    name: "엄격 3만원 당일환불불가형",
    amount: "30,000",
    target: "모든 고객",
    account: "신한은행 110-123-456789 (체크온)",
    text: `체크온은 1:1 맞춤 예약제로 운영됩니다. 소중한 시술 시간 확보를 위해 노쇼 방지 예약금 30,000원이 적용되며, 당일 시간 변경 및 취소 시 예약금은 위약금으로 반환되지 않는 점 양해 부탁드립니다.\n\n• 입금 계좌: 신한은행 110-123-456789 (체크온)\n• 입금 확인 시 예약 확정 알림이 전송됩니다.`,
  },
];

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="py-3.5 border-b border-[#F3F4F6] dark:border-zinc-800 last:border-b-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100">{label}</span>
          {hint && <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5">{hint}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

// iOS 스타일 온오프 슬라이딩 토글 스위치
function ToggleSwitch({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  label?: string;
  id?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 ease-in-out focus:outline-none ${
        checked ? "bg-emerald-600" : "bg-zinc-200 dark:bg-zinc-700"
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function timeToMinutes(t: string, fallback = 600): number {
  if (!t || !t.includes(":")) return fallback;
  const [h = 10, m = 0] = t.split(":").map(Number);
  return (h ?? 10) * 60 + (m ?? 0);
}

function minutesToTime(mins: number): string {
  const clamped = Math.max(0, Math.min(1440, mins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function formatDurationKorean(startMins: number, endMins: number): string {
  const diff = Math.max(0, endMins - startMins);
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  if (h === 0) return `${m}분`;
  if (m === 0) return `${h}시간`;
  return `${h}시간 ${m}분`;
}

export default function Settings() {
  const { user } = useAuth();
  const { shop, updateShop } = useShopProfile(user?.uid);
  const [saved, setSaved] = useState(false);
  const [shopLinkCopied, setShopLinkCopied] = useState(false);

  // 1. 운영 시간
  const [openTime, setOpenTime] = useState(shop.openTime || "10:00");
  const [closeTime, setCloseTime] = useState(shop.closeTime || "20:00");

  // 2. 브레이크 타임 토글 & 시간
  const [breakTimeEnabled, setBreakTimeEnabled] = useState(shop.breakTimeEnabled ?? true);
  const [breakTimeStart, setBreakTimeStart] = useState(shop.breakTimeStart || "13:00");
  const [breakTimeEnd, setBreakTimeEnd] = useState(shop.breakTimeEnd || "14:00");

  // 3. 예약 간격 (15분, 30분, 60분)
  const [slotIntervalMinutes, setSlotIntervalMinutes] = useState(shop.slotIntervalMinutes ?? 30);

  // 4. 버퍼 타임 토글 & 시간 (10분, 15분, 20분, 30분) & ? 가이드 아코디언
  const [bufferTimeEnabled, setBufferTimeEnabled] = useState(shop.bufferTimeEnabled ?? true);
  const [bufferTimeMinutes, setBufferTimeMinutes] = useState(shop.bufferTimeMinutes ?? 15);
  const [showBufferHelp, setShowBufferHelp] = useState(false);

  // 5. 휴무일 다중 선택 (월~일 중복 체크 가능, 1인 샵 유동적 휴무 지원)
  const [closedDays, setClosedDays] = useState<string[]>(shop.closedDays || ["일"]);

  // 7. [9단계] 시술 메뉴 관리 state & 핸들러
  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<ShopMenuItem | null>(null);
  const [menuFilterCategory, setMenuFilterCategory] = useState<string>("전체");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const menuList: ShopMenuItem[] =
    shop.menuItems && shop.menuItems.length > 0 ? shop.menuItems : [];
  const existingCategories = Array.from(
    new Set(menuList.map((m) => m.category || "기본 시술")),
  ).filter(Boolean);

  const filteredMenuItems =
    menuFilterCategory === "전체"
      ? menuList
      : menuList.filter((m) => (m.category || "기본 시술") === menuFilterCategory);

  const handleOpenAddMenu = () => {
    setEditingMenuItem(null);
    setIsMenuModalOpen(true);
  };

  const handleOpenEditMenu = (item: ShopMenuItem) => {
    setEditingMenuItem(item);
    setIsMenuModalOpen(true);
  };

  const handleSaveMenuItem = (item: Omit<ShopMenuItem, "id"> | ShopMenuItem) => {
    if ("id" in item && item.id) {
      updateShopMenuItem(item.id, item, user?.uid);
      toast.success(`'${item.name}' 시술 정보가 수정되었습니다.`);
    } else {
      addShopMenuItem(item, user?.uid);
      toast.success(`'${item.name}' 신규 시술이 등록되었습니다!`);
    }
  };

  const handleDeleteMenu = (id: string, name: string) => {
    deleteShopMenuItem(id, user?.uid);
    setDeleteConfirmId(null);
    toast.success(`'${name}' 시술이 삭제되었습니다.`);
  };

  const handleToggleSoldOut = (id: string, name: string) => {
    const next = toggleMenuItemSoldOut(id, user?.uid);
    toast.success(
      next
        ? `'${name}' 시술이 [품절 (예약 불가)] 처리되었습니다.`
        : `'${name}' 시술이 판매 재개되었습니다.`,
    );
  };

  const handleToggleHidden = (id: string, name: string) => {
    const next = toggleMenuItemHidden(id, user?.uid);
    toast.success(
      next
        ? `'${name}' 시술이 고객 예약창에서 [숨김] 처리되었습니다.`
        : `'${name}' 시술이 고객 예약창에 다시 노출됩니다.`,
    );
  };

  const handleResetMenus = () => {
    if (confirm("정말 기본 추천 메뉴 목록으로 초기화하시겠습니까?")) {
      resetShopMenuItemsToDefault(user?.uid);
      toast.success("기본 메뉴 목록으로 복원되었습니다.");
    }
  };

  // 이달의 스페셜 이벤트 설정
  const [hasEvent, setHasEvent] = useState(true);
  const [eventBadge, setEventBadge] = useState("이달의 스페셜 혜택");
  const [eventTitle, setEventTitle] = useState(
    "✨ 10월 첫 방문 10,000원 즉시 할인 & 영양 오일 증정",
  );
  const [eventDescription, setEventDescription] = useState(
    "체크온 전용 링크로 첫 예약 시 전 시술 10,000원 즉시 할인과 함께 시술 맞춤형 프리미엄 영양 오일을 무료로 증정해 드립니다.",
  );

  // Business Owner No-show Deposit Settings
  const [depositEnabled, setDepositEnabled] = useState(true);
  const [depositAmount, setDepositAmount] = useState("20,000");
  const [depositTarget, setDepositTarget] = useState("신규 고객");
  const [depositAccount, setDepositAccount] = useState("카카오뱅크 3333-12-3456789 (체크온)");
  const [depositMessage, setDepositMessage] = useState(
    `안녕하세요, 고객님! 원활한 예약 진행과 노쇼 방지를 위해 예약금 20,000원 입금 확인 후 예약이 최종 확정됩니다.\n\n• 입금 계좌: 카카오뱅크 3333-12-3456789 (체크온)\n• 환불 규정: 예약 24시간 전 취소 시 100% 환불 / 당일 취소 또는 노쇼 시 환불 불가\n\n입금 후 성함을 말씀해주시면 즉시 예약을 확정해 드리겠습니다.`,
  );

  // Sync state from shop
  useEffect(() => {
    if (shop) {
      if (shop.openTime) setOpenTime(shop.openTime);
      if (shop.closeTime) setCloseTime(shop.closeTime);
      if (typeof shop.breakTimeEnabled === "boolean") setBreakTimeEnabled(shop.breakTimeEnabled);
      if (shop.breakTimeStart) setBreakTimeStart(shop.breakTimeStart);
      if (shop.breakTimeEnd) setBreakTimeEnd(shop.breakTimeEnd);
      if (typeof shop.slotIntervalMinutes === "number")
        setSlotIntervalMinutes(shop.slotIntervalMinutes);
      if (typeof shop.bufferTimeEnabled === "boolean") setBufferTimeEnabled(shop.bufferTimeEnabled);
      if (typeof shop.bufferTimeMinutes === "number") setBufferTimeMinutes(shop.bufferTimeMinutes);
      if (Array.isArray(shop.closedDays)) setClosedDays(shop.closedDays);

      setHasEvent(shop.hasEvent !== false);
      if (shop.eventBadge) setEventBadge(shop.eventBadge);
      if (shop.eventTitle) setEventTitle(shop.eventTitle);
      if (shop.eventDescription) setEventDescription(shop.eventDescription);
    }
  }, [shop]);

  // Load saved deposit settings from shop profile or localStorage
  useEffect(() => {
    if (shop.depositSettings) {
      setDepositEnabled(shop.depositSettings.enabled);
      if (shop.depositSettings.amount) setDepositAmount(shop.depositSettings.amount);
      if (shop.depositSettings.target) setDepositTarget(shop.depositSettings.target);
      if (shop.depositSettings.account) setDepositAccount(shop.depositSettings.account);
      if (shop.depositSettings.message) setDepositMessage(shop.depositSettings.message);
      return;
    }

    try {
      const userKey = user?.uid
        ? `checkon_deposit_settings_${user.uid}`
        : "checkon_deposit_settings";
      const stored =
        localStorage.getItem(userKey) || localStorage.getItem("checkon_deposit_settings");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (typeof parsed.enabled === "boolean") setDepositEnabled(parsed.enabled);
        if (parsed.amount) setDepositAmount(parsed.amount);
        if (parsed.target) setDepositTarget(parsed.target);
        if (parsed.account) setDepositAccount(parsed.account);
        if (parsed.message) setDepositMessage(parsed.message);
      }
    } catch {
      // ignore
    }
  }, [shop.depositSettings, user]);

  const handleCopyLink = () => {
    const fullUrl = getShopBookingUrl(shop.slug);
    navigator.clipboard.writeText(fullUrl);
    setShopLinkCopied(true);
    toast.success("내 매장 예약 링크가 복사되었습니다! 인스타그램이나 카카오톡에 공유하세요.");
    setTimeout(() => setShopLinkCopied(false), 2000);
  };

  const handleApplyTemplate = (tpl: (typeof DEPOSIT_TEMPLATES)[0]) => {
    setDepositAmount(tpl.amount);
    setDepositTarget(tpl.target);
    setDepositAccount(tpl.account);
    setDepositMessage(tpl.text);
    toast.success(`'${tpl.name}' 템플릿이 적용되었습니다.`);
  };

  // 휴무일 다중 선택 토글
  const toggleClosedDay = (day: string) => {
    setClosedDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  // 연중무휴 (휴무 없음)
  const handleSetNoHoliday = () => {
    setClosedDays([]);
    toast.info("연중무휴 (휴무 없음)으로 설정되었습니다.");
  };

  const handleSaveAll = () => {
    const depositPayload: DepositSettings = {
      enabled: depositEnabled,
      amount: depositAmount,
      target: depositTarget,
      account: depositAccount,
      message: depositMessage,
    };

    try {
      localStorage.setItem("checkon_deposit_settings", JSON.stringify(depositPayload));
      if (user?.uid) {
        localStorage.setItem(
          `checkon_deposit_settings_${user.uid}`,
          JSON.stringify(depositPayload),
        );
      }
    } catch {
      // ignore
    }

    // Save shop rules and events
    updateShop({
      openTime,
      closeTime,
      hours: `${openTime} ~ ${closeTime}`,
      breakTimeEnabled,
      breakTimeStart,
      breakTimeEnd,
      breakTime: breakTimeEnabled ? `${breakTimeStart} ~ ${breakTimeEnd}` : undefined,
      slotIntervalMinutes,
      bufferTimeEnabled,
      bufferTimeMinutes,
      closedDays,
      hasEvent,
      eventBadge: hasEvent ? eventBadge.trim() : undefined,
      eventTitle: hasEvent ? eventTitle.trim() : undefined,
      eventDescription: hasEvent ? eventDescription.trim() : undefined,
      depositSettings: depositPayload,
    });

    setSaved(true);
    toast.success("매장 운영 규칙 및 설정이 성공적으로 저장되었습니다.");
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-3xl space-y-8 animate-in fade-in duration-300">
      <div className="border-b border-[#E5E7EB] dark:border-zinc-800 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-zinc-100">
          매장 규칙 및 설정
        </h1>
        <p className="mt-1 text-sm text-[#6B7280] dark:text-zinc-400">
          고객에게 자동 안내할 운영 규칙과 노쇼 방지 예약금 설정을 관리합니다.
        </p>
      </div>

      {/* Shop Booking Link Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-50/50 dark:bg-emerald-950/20 p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
            <Store className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#111111] dark:text-white">{shop.name}</span>
              <span className="text-[0.625rem] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-full">
                실시간 파트너 예약 연동 중
              </span>
            </div>
            <p className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
              checkon.kr/{shop.slug}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            {shopLinkCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{shopLinkCopied ? "복사 완료 ✓" : "예약 링크 복사"}</span>
          </button>
          <Link
            href={`/${shop.slug}`}
            target="_blank"
            className="flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:border-emerald-500 transition-colors shadow-2xs"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>고객 화면 열기</span>
          </Link>
        </div>
      </div>

      {/* Operating Rules Section */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-3">
          <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100">
            운영 시간 및 예약 규칙
          </h2>
          <button
            type="button"
            onClick={handleSaveAll}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
          >
            {saved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            <span>{saved ? "저장 완료" : "규칙 저장"}</span>
          </button>
        </div>

        <div className="divide-y divide-[#F3F4F6] dark:divide-zinc-800">
          {/* 1. 영업시간 (드래그형 타임 레인지 슬라이더) */}
          <div className="py-4 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  영업시간 (오픈 ~ 마감)
                </span>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5">
                  양쪽 핸들을 드래그하거나 ±15분 버튼으로 자유롭게 시간을 맞출 수 있습니다.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 shadow-2xs">
                  <span>
                    {openTime} ~ {closeTime}
                  </span>
                  <span className="text-[0.6875rem] text-emerald-600 dark:text-emerald-400 font-semibold">
                    ({formatDurationKorean(timeToMinutes(openTime), timeToMinutes(closeTime))} 운영)
                  </span>
                </span>
              </div>
            </div>

            {/* Slider track: 06:00 (360) ~ 24:00 (1440) */}
            <div className="pt-2 pb-1 px-1">
              <Slider
                min={360}
                max={1440}
                step={15}
                value={[timeToMinutes(openTime, 600), timeToMinutes(closeTime, 1200)]}
                onValueChange={(vals) => {
                  if (vals && vals.length >= 2) {
                    const [s, e] = vals as [number, number];
                    if (e - s >= 60) {
                      setOpenTime(minutesToTime(s));
                      setCloseTime(minutesToTime(e));
                    }
                  }
                }}
                className="w-full"
              />
              <div className="flex justify-between items-center text-[0.6875rem] text-zinc-400 font-mono mt-1.5 px-0.5">
                <span>06:00</span>
                <span>09:00</span>
                <span>12:00</span>
                <span>15:00</span>
                <span>18:00</span>
                <span>21:00</span>
                <span>24:00</span>
              </div>
            </div>

            {/* Micro adjustment buttons & Quick presets */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                {/* Open time micro adjustment */}
                <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/70 rounded-xl px-2.5 py-1 border border-zinc-200/70 dark:border-zinc-700">
                  <span className="text-[0.6875rem] font-bold text-zinc-600 dark:text-zinc-400 mr-1">
                    오픈 {openTime}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenTime(minutesToTime(Math.max(360, timeToMinutes(openTime) - 15)))
                    }
                    className="px-1.5 py-0.5 rounded text-[0.625rem] font-bold bg-white dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 border border-zinc-300 dark:border-zinc-600 cursor-pointer active:scale-95"
                  >
                    -15분
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenTime(
                        minutesToTime(
                          Math.min(timeToMinutes(closeTime) - 60, timeToMinutes(openTime) + 15),
                        ),
                      )
                    }
                    className="px-1.5 py-0.5 rounded text-[0.625rem] font-bold bg-white dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 border border-zinc-300 dark:border-zinc-600 cursor-pointer active:scale-95"
                  >
                    +15분
                  </button>
                </div>

                {/* Close time micro adjustment */}
                <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/70 rounded-xl px-2.5 py-1 border border-zinc-200/70 dark:border-zinc-700">
                  <span className="text-[0.6875rem] font-bold text-zinc-600 dark:text-zinc-400 mr-1">
                    마감 {closeTime}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCloseTime(
                        minutesToTime(
                          Math.max(timeToMinutes(openTime) + 60, timeToMinutes(closeTime) - 15),
                        ),
                      )
                    }
                    className="px-1.5 py-0.5 rounded text-[0.625rem] font-bold bg-white dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 border border-zinc-300 dark:border-zinc-600 cursor-pointer active:scale-95"
                  >
                    -15분
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCloseTime(minutesToTime(Math.min(1440, timeToMinutes(closeTime) + 15)))
                    }
                    className="px-1.5 py-0.5 rounded text-[0.625rem] font-bold bg-white dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 border border-zinc-300 dark:border-zinc-600 cursor-pointer active:scale-95"
                  >
                    +15분
                  </button>
                </div>
              </div>

              {/* Quick Presets */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-[0.6875rem]">
                <span className="text-zinc-400 text-[0.625rem]">추천:</span>
                {[
                  { label: "10~20시", start: "10:00", end: "20:00" },
                  { label: "09~19시", start: "09:00", end: "19:00" },
                  { label: "11~21시", start: "11:00", end: "21:00" },
                  { label: "10~22시 (야간)", start: "10:00", end: "22:00" },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setOpenTime(preset.start);
                      setCloseTime(preset.end);
                    }}
                    className="px-2 py-1 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 transition-colors whitespace-nowrap cursor-pointer active:scale-95"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. 브레이크타임 (온오프 토글 & 슬라이더) */}
          <div className="py-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                  <Coffee className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  브레이크타임
                </span>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5">
                  식사/휴게 시간대 예약 자동 차단
                </p>
              </div>
              <ToggleSwitch
                checked={breakTimeEnabled}
                onChange={setBreakTimeEnabled}
                label="브레이크타임 온오프"
              />
            </div>

            {breakTimeEnabled && (
              <div className="rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 p-3.5 space-y-3 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1">
                    휴게 구간: {breakTimeStart} ~ {breakTimeEnd}
                  </span>
                  <span className="text-[0.6875rem] font-bold text-amber-700 dark:text-amber-300">
                    (
                    {formatDurationKorean(
                      timeToMinutes(breakTimeStart),
                      timeToMinutes(breakTimeEnd),
                    )}{" "}
                    휴식)
                  </span>
                </div>

                <div className="pt-2 pb-1 px-1">
                  <Slider
                    min={Math.max(360, timeToMinutes(openTime))}
                    max={Math.min(1440, timeToMinutes(closeTime))}
                    step={15}
                    value={[timeToMinutes(breakTimeStart, 780), timeToMinutes(breakTimeEnd, 840)]}
                    onValueChange={(vals) => {
                      if (vals && vals.length >= 2) {
                        const [s, e] = vals as [number, number];
                        if (e - s >= 30) {
                          setBreakTimeStart(minutesToTime(s));
                          setBreakTimeEnd(minutesToTime(e));
                        }
                      }
                    }}
                    className="w-full"
                  />
                  <div className="flex justify-between items-center text-[0.625rem] text-amber-800/60 dark:text-amber-400/60 font-mono mt-1 px-0.5">
                    <span>영업 시작 ({openTime})</span>
                    <span>점심 피크</span>
                    <span>영업 마감 ({closeTime})</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[0.6875rem] text-zinc-500 font-medium">미세조정:</span>
                    <button
                      type="button"
                      onClick={() => {
                        const s = timeToMinutes(breakTimeStart);
                        if (s - 15 >= timeToMinutes(openTime)) {
                          setBreakTimeStart(minutesToTime(s - 15));
                        }
                      }}
                      className="px-2 py-0.5 rounded text-[0.625rem] font-bold bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-amber-300 dark:border-amber-800 cursor-pointer active:scale-95"
                    >
                      시작 -15분
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const s = timeToMinutes(breakTimeStart);
                        const e = timeToMinutes(breakTimeEnd);
                        if (s + 15 <= e - 30) {
                          setBreakTimeStart(minutesToTime(s + 15));
                        }
                      }}
                      className="px-2 py-0.5 rounded text-[0.625rem] font-bold bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-amber-300 dark:border-amber-800 cursor-pointer active:scale-95"
                    >
                      시작 +15분
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const e = timeToMinutes(breakTimeEnd);
                        if (e + 15 <= timeToMinutes(closeTime)) {
                          setBreakTimeEnd(minutesToTime(e + 15));
                        }
                      }}
                      className="px-2 py-0.5 rounded text-[0.625rem] font-bold bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-amber-300 dark:border-amber-800 cursor-pointer active:scale-95"
                    >
                      종료 +15분
                    </button>
                  </div>

                  <div className="flex items-center gap-1 text-[0.6875rem]">
                    {[
                      { label: "13~14시", start: "13:00", end: "14:00" },
                      { label: "12:30~13:30", start: "12:30", end: "13:30" },
                      { label: "14~15시", start: "14:00", end: "15:00" },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setBreakTimeStart(p.start);
                          setBreakTimeEnd(p.end);
                        }}
                        className="px-2 py-0.5 rounded bg-white/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-amber-200 dark:border-amber-900 hover:bg-white cursor-pointer active:scale-95"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3. 예약 간격 */}
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                예약 간격
              </span>
              <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5">
                고객 선택 시간 단위
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {[
                { value: 15, label: "15분" },
                { value: 30, label: "30분 (추천)" },
                { value: 60, label: "60분" },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setSlotIntervalMinutes(item.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    slotIntervalMinutes === item.value
                      ? "bg-[#111111] dark:bg-emerald-500 text-white dark:text-zinc-950 font-bold shadow-xs"
                      : "border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4. 버퍼타임 (개별 토글 + ? 설명 보기 & 시각적 타임라인 애니메이션) */}
          <div className="py-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div>
                  <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    시술 간 버퍼타임
                  </span>
                  <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5">
                    시술 후 환기·정리 시간 확보
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBufferHelp(!showBufferHelp)}
                  className="rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 px-2 py-0.5 text-[0.6875rem] font-bold border border-amber-300/80 dark:border-amber-700/80 cursor-pointer"
                >
                  {showBufferHelp ? "닫기" : "? 예시"}
                </button>
              </div>
              <ToggleSwitch
                checked={bufferTimeEnabled}
                onChange={setBufferTimeEnabled}
                label="버퍼타임 온오프"
              />
            </div>

            {/* ? Animated Explainer & Visual Timeline Box (펼쳐짐) */}
            {showBufferHelp && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/30 p-3 sm:p-4 space-y-2.5 animate-in fade-in duration-200">
                <div className="flex items-center justify-between text-xs font-bold text-amber-950 dark:text-amber-200">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    버퍼타임 적용 예시 (60분 시술 + 15분 버퍼)
                  </span>
                  <span className="text-[0.625rem] text-emerald-600 dark:text-emerald-400 font-semibold">
                    다음 손님 15:30부터 예약 가능
                  </span>
                </div>

                {/* Timeline Graphic Bar */}
                <div className="grid grid-cols-12 gap-1 text-center text-xs font-bold rounded-lg p-1.5 bg-white dark:bg-zinc-900 border border-amber-200/80 dark:border-zinc-800 shadow-2xs">
                  <div className="col-span-7 bg-blue-500/15 border border-blue-400/40 text-blue-700 dark:text-blue-300 py-1.5 rounded flex flex-col items-center justify-center">
                    <span className="text-[0.5625rem] text-blue-500 font-mono">14:00~15:00</span>
                    <span className="text-[0.6875rem] font-bold">손님 시술 (60분)</span>
                  </div>

                  <div className="col-span-2 bg-amber-500/25 border border-amber-400 text-amber-800 dark:text-amber-200 py-1.5 rounded flex flex-col items-center justify-center relative">
                    <span className="text-[0.5625rem] text-amber-600 dark:text-amber-400 font-mono">
                      15:00~15:15
                    </span>
                    <span className="text-[0.6875rem] font-extrabold">🔒 버퍼 (정리)</span>
                  </div>

                  <div className="col-span-3 bg-emerald-500/15 border border-emerald-400/40 text-emerald-700 dark:text-emerald-300 py-1.5 rounded flex flex-col items-center justify-center">
                    <span className="text-[0.5625rem] text-emerald-600 dark:text-emerald-400 font-mono">
                      15:30~
                    </span>
                    <span className="text-[0.6875rem] font-bold">다음 예약 오픈 ✓</span>
                  </div>
                </div>

                <p className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400 text-center">
                  시술이 끝난 후 설정한 시간 동안 예약을 자동으로 막아 환기 및 다음 손님 준비 시간을
                  보장합니다.
                </p>
              </div>
            )}

            {/* Buffer Time Minute Picker (When Enabled) */}
            {bufferTimeEnabled && (
              <div className="flex flex-wrap items-center gap-2 pt-1 animate-in fade-in duration-200">
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mr-1">
                  정리 시간:
                </span>
                {[
                  { value: 10, label: "10분" },
                  { value: 15, label: "15분 (추천)" },
                  { value: 20, label: "20분" },
                  { value: 30, label: "30분" },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setBufferTimeMinutes(item.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      bufferTimeMinutes === item.value
                        ? "bg-[#111111] dark:bg-emerald-500 text-white dark:text-zinc-950 font-bold shadow-xs"
                        : "border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 노쇼 방지 예약금 안내 & 사업자 맞춤 멘트 설정 */}
          <div className="py-4 border-b border-[#F3F4F6] dark:border-zinc-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                    <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    노쇼 방지 예약금 안내
                  </span>
                  {depositEnabled ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                      안내 활성화됨
                    </span>
                  ) : (
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[0.6875rem] font-medium text-zinc-500">
                      미사용
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                  노쇼 방지를 위해 고객에게 예약금 및 입금 계좌를 자동 안내합니다.
                </p>
              </div>

              <ToggleSwitch
                checked={depositEnabled}
                onChange={setDepositEnabled}
                label="예약금 안내 온오프"
              />
            </div>

            {/* Active State: Custom Amount, Target, Account, Message & Live Preview */}
            {depositEnabled && (
              <div className="space-y-4 pt-2 animate-in fade-in zoom-in-98 duration-200">
                {/* 1. Quick Config Cards: Amount, Target & Account */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Card 1: Deposit Amount */}
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 space-y-2">
                    <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                      <span>예약금 금액</span>
                      <span className="text-[0.6875rem] text-zinc-400 font-normal">직접 입력</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        placeholder="예: 20,000"
                        className="h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm font-bold text-foreground focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] focus:outline-none"
                      />
                      <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400 shrink-0">
                        원
                      </span>
                    </div>
                    {/* Fast chips */}
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {["10,000", "20,000", "30,000", "50,000"].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setDepositAmount(amt)}
                          className={`text-[0.625rem] px-1.5 py-0.5 rounded font-medium transition-colors cursor-pointer ${
                            depositAmount === amt
                              ? "bg-emerald-600 text-white font-bold"
                              : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                          }`}
                        >
                          {amt}원
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Card 2: Target */}
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 space-y-2">
                    <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      안내 대상 구분
                    </label>
                    <select
                      value={depositTarget}
                      onChange={(e) => setDepositTarget(e.target.value)}
                      className="h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2.5 text-xs font-medium text-foreground focus:border-[#10B981] focus:outline-none cursor-pointer"
                    >
                      <option value="신규 고객">신규 고객만 (추천)</option>
                      <option value="노쇼 주의/이력 고객">노쇼 이력 고객</option>
                      <option value="모든 고객">모든 예약 고객</option>
                    </select>
                  </div>

                  {/* Card 3: Account */}
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 space-y-2">
                    <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      입금 계좌 정보
                    </label>
                    <input
                      type="text"
                      value={depositAccount}
                      onChange={(e) => setDepositAccount(e.target.value)}
                      placeholder="은행명 계좌번호 (예금주)"
                      className="h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-xs font-medium text-foreground focus:border-[#10B981] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 2. Custom Business Notice Message Editor */}
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/30 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-zinc-200/80 dark:border-zinc-800 pb-2.5">
                    <div className="flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="text-xs font-bold text-foreground">안내 멘트 작성</h3>
                    </div>

                    {/* Quick Template Picker */}
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[0.625rem] text-zinc-400 font-semibold mr-1">
                        템플릿:
                      </span>
                      {DEPOSIT_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.name}
                          type="button"
                          onClick={() => handleApplyTemplate(tpl)}
                          className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-1 text-[0.6875rem] font-semibold text-zinc-700 dark:text-zinc-300 hover:border-emerald-500 hover:text-emerald-600 transition-colors cursor-pointer shadow-2xs"
                        >
                          {tpl.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Textarea */}
                  <div className="space-y-1.5">
                    <textarea
                      value={depositMessage}
                      onChange={(e) => setDepositMessage(e.target.value)}
                      rows={4}
                      placeholder="매장의 노쇼 방지 예약금 안내 멘트를 입력해주세요."
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-xs leading-relaxed text-foreground placeholder:text-zinc-400 focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] focus:outline-none transition-all"
                    />
                    <div className="flex justify-end text-[0.6875rem] text-zinc-400 px-1">
                      <span className="tabular-nums font-mono font-medium">
                        {depositMessage.length}자
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3. Live Customer Preview Box */}
                <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5 sm:p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-300">
                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      카카오톡 알림톡 미리보기
                    </span>
                    <span className="text-[0.6875rem] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 font-semibold text-emerald-800 dark:text-emerald-300">
                      고객 수신 화면
                    </span>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-zinc-900 p-3.5 border border-emerald-200/60 dark:border-emerald-800/50 shadow-2xs space-y-2">
                    <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-2">
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#10B981] text-[0.5625rem] font-bold text-white shadow-xs">
                        ON
                      </div>
                      <div className="text-[0.6875rem]">
                        <span className="font-bold text-foreground">체크온 예약 파트너</span>
                        <span className="text-zinc-400 ml-1.5">알림톡</span>
                      </div>
                    </div>

                    <div className="text-xs text-foreground leading-relaxed whitespace-pre-wrap font-sans bg-zinc-50/80 dark:bg-zinc-800/50 p-2.5 rounded-lg border border-zinc-200/50 dark:border-zinc-700/50">
                      {depositMessage || "(안내 멘트를 입력하면 미리보기가 표시됩니다.)"}
                    </div>

                    <div className="flex items-center justify-between pt-0.5 text-[0.625rem] text-zinc-400">
                      <span>• 대상: {depositTarget}</span>
                      <span>• 금액: {depositAmount}원</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 6. 휴무일 설정 (유동적 다중 선택 지원) */}
          <div className="pt-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                    <CalendarX className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    휴무일 설정
                  </span>
                  {closedDays.length > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 text-[0.6875rem] font-bold text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                      주 {closedDays.length}일 휴무 ({closedDays.join(", ")}요일)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                      연중무휴
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                  정기 또는 유동적으로 쉬시는 요일을 자유롭게 선택하세요.
                </p>
              </div>

              {/* Quick No-Holiday Button */}
              <button
                type="button"
                onClick={handleSetNoHoliday}
                className={`self-start sm:self-auto rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer border ${
                  closedDays.length === 0
                    ? "bg-emerald-600 text-white border-emerald-600 font-bold shadow-xs"
                    : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                }`}
              >
                연중무휴로 설정
              </button>
            </div>

            {/* Multiple Day Select Grid */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 pt-1">
              {["월", "화", "수", "목", "금", "토", "일"].map((d) => {
                const isSelected = closedDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleClosedDay(d)}
                    className={`h-11 rounded-xl text-xs font-bold transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      isSelected
                        ? "bg-rose-600 hover:bg-rose-500 text-white shadow-xs ring-2 ring-rose-400/40"
                        : "border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[#4B5563] dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                    }`}
                  >
                    <span>{d}요일</span>
                    <span
                      className={`text-[0.625rem] font-normal ${isSelected ? "text-rose-100 font-bold" : "text-zinc-400"}`}
                    >
                      {isSelected ? "휴무 ✓" : "영업"}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Status Summary Banner */}
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/50 p-2.5 sm:p-3 text-xs border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-between">
              <span className="text-zinc-600 dark:text-zinc-300">
                {closedDays.length === 0
                  ? "🌿 연중무휴 (매일 예약 가능)"
                  : `🗓️ 휴무: ${closedDays.map((d) => `${d}요일`).join(", ")}`}
              </span>
              <span className="text-[0.6875rem] text-emerald-600 dark:text-emerald-400 font-semibold">
                예약 자동 차단 ✓
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* [9단계] 원장님 시술 메뉴·가격·소요시간(분) 실시간 관리 에디터 */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-2xs space-y-5">
        {/* Header & Main Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E5E7EB] dark:border-zinc-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Scissors className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100">
                시술 메뉴·가격·소요시간 관리
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60">
                총 {menuList.length}개 메뉴
              </span>
            </div>
            <p className="text-xs text-[#6B7280] dark:text-zinc-400">
              신메뉴 추가, 시술 시간(분) 및 가격 변경, 품절/숨김을 관리합니다. 수정 즉시 고객 예약창
              및 체크온 슬롯 계산 엔진에 0초 실시간 반영됩니다.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetMenus}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300 transition-colors shadow-2xs cursor-pointer"
              title="업종별 기본 추천 메뉴 목록으로 복원"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">추천 기본 메뉴로 복원</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAddMenu}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>새 시술 메뉴 추가</span>
            </button>
          </div>
        </div>

        {/* Quick Summary Pill Bar */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold">
            정상 판매:{" "}
            <strong className="text-emerald-600 dark:text-emerald-400">
              {menuList.filter((m) => !m.isSoldOut && !m.isHidden).length}개
            </strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold border border-rose-200/50 dark:border-rose-900/40">
            품절(예약불가): <strong>{menuList.filter((m) => m.isSoldOut).length}개</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 text-zinc-500 font-semibold">
            숨김 보관: <strong>{menuList.filter((m) => m.isHidden).length}개</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold border border-amber-200/50 dark:border-amber-900/40">
            대표/인기: <strong>{menuList.filter((m) => m.isPopular).length}개</strong>
          </span>
        </div>

        {/* Category Filter Tabs */}
        {existingCategories.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {["전체", ...existingCategories].map((cat) => {
              const count =
                cat === "전체"
                  ? menuList.length
                  : menuList.filter((m) => (m.category || "기본 시술") === cat).length;
              const isActive = menuFilterCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMenuFilterCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                    isActive
                      ? "bg-[#111111] dark:bg-emerald-500 text-white dark:text-zinc-950 border-[#111111] dark:border-emerald-500 shadow-2xs font-bold"
                      : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Menu Cards List */}
        {filteredMenuItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 p-8 text-center space-y-3 bg-zinc-50/50 dark:bg-zinc-900/40">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-200 dark:bg-zinc-800 text-zinc-500 mx-auto">
              <Scissors className="h-5 w-5" />
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              선택한 카테고리에 등록된 메뉴가 없습니다.
            </p>
            <button
              type="button"
              onClick={handleOpenAddMenu}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-bold shadow-xs cursor-pointer hover:bg-emerald-500"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>새 시술 메뉴 추가하기</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredMenuItems.map((item) => {
              const isDeleteMode = deleteConfirmId === item.id;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all duration-200 ${
                    item.isSoldOut
                      ? "border-rose-200 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/20"
                      : item.isHidden
                        ? "border-zinc-300 dark:border-zinc-800 bg-zinc-100/60 dark:bg-zinc-800/40 opacity-75"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-emerald-500/50 shadow-2xs"
                  }`}
                >
                  {/* Top Item Info */}
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200/60 dark:border-emerald-800/60">
                          {item.category || "기본 시술"}
                        </span>
                        {item.isPopular && (
                          <span className="inline-flex items-center gap-0.5 text-[0.6875rem] font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-300/60 dark:border-amber-800/60">
                            <Flame className="h-3 w-3 text-amber-600" />
                            인기/대표
                          </span>
                        )}
                        {item.isSoldOut && (
                          <span className="inline-flex items-center gap-0.5 text-[0.6875rem] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 px-2 py-0.5 rounded-md border border-rose-300/60">
                            <AlertCircle className="h-3 w-3 text-rose-600" />
                            품절 (예약 불가)
                          </span>
                        )}
                        {item.isHidden && (
                          <span className="inline-flex items-center gap-0.5 text-[0.6875rem] font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-200/80 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                            <EyeOff className="h-3 w-3" />
                            고객 숨김
                          </span>
                        )}
                      </div>

                      {/* Right quick price & duration badge */}
                      <div className="text-right shrink-0">
                        <p className="text-base font-extrabold text-[#111111] dark:text-white tabular-nums">
                          {formatPrice(item.price)}
                        </p>
                        <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center justify-end gap-1">
                          <Clock className="h-3 w-3" />
                          <span>{item.durationMinutes}분 소요</span>
                        </p>
                      </div>
                    </div>

                    <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                      {item.name}
                    </h3>

                    {item.description && (
                      <p className="text-xs text-[#6B7280] dark:text-zinc-400 leading-relaxed line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>

                  {/* Bottom Action Buttons */}
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                    {/* State Toggles (Sold Out, Hidden) */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleToggleSoldOut(item.id, item.name)}
                        className={`px-2.5 py-1 rounded-lg text-[0.6875rem] font-bold transition-colors cursor-pointer border ${
                          item.isSoldOut
                            ? "bg-rose-600 text-white border-rose-600 shadow-2xs"
                            : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:border-rose-400"
                        }`}
                        title={item.isSoldOut ? "클릭 시 판매 재개" : "클릭 시 품절 처리"}
                      >
                        {item.isSoldOut ? "품절 해제 (판매)" : "품절 토글"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleHidden(item.id, item.name)}
                        className={`px-2.5 py-1 rounded-lg text-[0.6875rem] font-bold transition-colors cursor-pointer border ${
                          item.isHidden
                            ? "bg-zinc-700 text-white border-zinc-700 shadow-2xs"
                            : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                        }`}
                        title={
                          item.isHidden
                            ? "클릭 시 고객 예약창 노출"
                            : "클릭 시 고객 예약창에서 숨김"
                        }
                      >
                        {item.isHidden ? "노출로 복구" : "숨김"}
                      </button>
                    </div>

                    {/* Edit & Delete Controls */}
                    <div className="flex items-center gap-1.5 ml-auto">
                      {isDeleteMode ? (
                        <div className="flex items-center gap-1 animate-in fade-in duration-150">
                          <span className="text-[0.6875rem] font-bold text-rose-600 mr-1">
                            삭제할까요?
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteMenu(item.id, item.name)}
                            className="px-2 py-1 rounded-md bg-rose-600 text-white text-[0.6875rem] font-bold hover:bg-rose-500 shadow-2xs cursor-pointer"
                          >
                            확인
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="px-2 py-1 rounded-md bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-[0.6875rem] font-semibold cursor-pointer"
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenEditMenu(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-emerald-500 hover:text-emerald-600 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>수정</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-400 hover:border-rose-400 hover:text-rose-600 text-xs font-semibold transition-colors cursor-pointer"
                            title="시술 메뉴 삭제"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Real-time Calculation Tip */}
        <div className="rounded-xl bg-blue-50/60 dark:bg-blue-950/20 p-3 border border-blue-200/60 dark:border-blue-900/40 text-xs text-blue-900 dark:text-blue-300 flex items-start gap-2">
          <Clock className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>0초 실시간 슬롯 연동:</strong> 시술 시간(분)을 변경하면 고객 예약 화면의 슬롯
            계산 엔진이 즉시 해당 시간에 맞추어 연속 슬롯(30분/60분/90분/120분) 배정을 자동
            재계산합니다.
          </p>
        </div>
      </div>

      {/* Monthly Event & Promotion Section */}
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-950/20 p-5 sm:p-7 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-emerald-200/50 dark:border-emerald-800/40 pb-3">
          <div className="flex items-center gap-2">
            <Gift className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100">
              이달의 이벤트 안내
            </h2>
            {hasEvent && (
              <span className="text-[0.625rem] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-full">
                고객 노출 중
              </span>
            )}
          </div>

          <ToggleSwitch checked={hasEvent} onChange={setHasEvent} label="이벤트 노출 온오프" />
        </div>

        {hasEvent && (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  이벤트 라벨 뱃지
                </label>
                <input
                  type="text"
                  value={eventBadge}
                  onChange={(e) => setEventBadge(e.target.value)}
                  placeholder="예: 이달의 스페셜 혜택"
                  className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  이벤트 제목
                </label>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="예: ✨ 10월 첫 방문 10,000원 즉시 할인 & 영양 오일 증정"
                  className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                이벤트 혜택 상세 안내
              </label>
              <textarea
                rows={2}
                value={eventDescription}
                onChange={(e) => setEventDescription(e.target.value)}
                placeholder="예: 체크온 링크로 첫 예약 시 전 시술 10,000원 즉시 할인과 함께 프리미엄 영양 오일을 무료로 증정해 드립니다."
                className="w-full p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500 leading-relaxed resize-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Submit Button */}
      <div>
        <Button
          onClick={handleSaveAll}
          className="h-12 w-full rounded-full bg-[#111111] dark:bg-emerald-500 text-sm font-semibold text-white dark:text-zinc-950 transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] hover:bg-black dark:hover:bg-emerald-400 hover:text-white dark:hover:text-zinc-950 shadow-sm hover:shadow-md cursor-pointer"
        >
          {saved ? "설정이 저장되었습니다 ✓" : "설정 저장하기"}
        </Button>
      </div>

      {/* [9단계] 시술 메뉴 추가 / 수정 모달 */}
      <MenuItemEditModal
        isOpen={isMenuModalOpen}
        onClose={() => {
          setIsMenuModalOpen(false);
          setEditingMenuItem(null);
        }}
        onSave={handleSaveMenuItem}
        initialItem={editingMenuItem}
        existingCategories={existingCategories}
      />
    </div>
  );
}
