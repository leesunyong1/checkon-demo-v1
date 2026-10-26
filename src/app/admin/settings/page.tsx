"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
  Sparkles,
  ShieldCheck,
  Lock,
  ChevronDown,
  ChevronUp,
  CalendarX,
  AlertCircle,
} from "lucide-react";
import { useShopProfile, sanitizeShopSlug, getShopBookingUrl } from "@/lib/shop-store";
import { useAuth } from "@/lib/auth-store";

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
    <div className="py-4 border-b border-[#F3F4F6] dark:border-zinc-800 last:border-b-0">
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

  // 5. 당일 직전 예약 제한 토글 & 시간
  const [leadTimeEnabled, setLeadTimeEnabled] = useState(shop.leadTimeEnabled ?? false);
  const [leadTimeHours, setLeadTimeHours] = useState(shop.leadTimeHours ?? 1);

  // 6. 휴무일 다중 선택 (월~일 중복 체크 가능, 1인 샵 유동적 휴무 지원)
  const [closedDays, setClosedDays] = useState<string[]>(shop.closedDays || ["일"]);

  // 이달의 스페셜 이벤트 설정
  const [hasEvent, setHasEvent] = useState(true);
  const [eventBadge, setEventBadge] = useState("이달의 스페셜 혜택");
  const [eventTitle, setEventTitle] = useState("✨ 10월 첫 방문 10,000원 즉시 할인 & 영양 오일 증정");
  const [eventDescription, setEventDescription] = useState(
    "체크온 전용 링크로 첫 예약 시 전 시술 10,000원 즉시 할인과 함께 시술 맞춤형 프리미엄 영양 오일을 무료로 증정해 드립니다."
  );

  // Business Owner No-show Deposit Settings
  const [depositEnabled, setDepositEnabled] = useState(true);
  const [depositAmount, setDepositAmount] = useState("20,000");
  const [depositTarget, setDepositTarget] = useState("신규 고객");
  const [depositAccount, setDepositAccount] = useState("카카오뱅크 3333-12-3456789 (체크온)");
  const [depositMessage, setDepositMessage] = useState(
    `안녕하세요, 고객님! 원활한 예약 진행과 노쇼 방지를 위해 예약금 20,000원 입금 확인 후 예약이 최종 확정됩니다.\n\n• 입금 계좌: 카카오뱅크 3333-12-3456789 (체크온)\n• 환불 규정: 예약 24시간 전 취소 시 100% 환불 / 당일 취소 또는 노쇼 시 환불 불가\n\n입금 후 성함을 말씀해주시면 즉시 예약을 확정해 드리겠습니다.`
  );

  // Sync state from shop
  useEffect(() => {
    if (shop) {
      if (shop.openTime) setOpenTime(shop.openTime);
      if (shop.closeTime) setCloseTime(shop.closeTime);
      if (typeof shop.breakTimeEnabled === "boolean") setBreakTimeEnabled(shop.breakTimeEnabled);
      if (shop.breakTimeStart) setBreakTimeStart(shop.breakTimeStart);
      if (shop.breakTimeEnd) setBreakTimeEnd(shop.breakTimeEnd);
      if (typeof shop.slotIntervalMinutes === "number") setSlotIntervalMinutes(shop.slotIntervalMinutes);
      if (typeof shop.bufferTimeEnabled === "boolean") setBufferTimeEnabled(shop.bufferTimeEnabled);
      if (typeof shop.bufferTimeMinutes === "number") setBufferTimeMinutes(shop.bufferTimeMinutes);
      if (typeof shop.leadTimeEnabled === "boolean") setLeadTimeEnabled(shop.leadTimeEnabled);
      if (typeof shop.leadTimeHours === "number") setLeadTimeHours(shop.leadTimeHours);
      if (Array.isArray(shop.closedDays)) setClosedDays(shop.closedDays);

      setHasEvent(shop.hasEvent !== false);
      if (shop.eventBadge) setEventBadge(shop.eventBadge);
      if (shop.eventTitle) setEventTitle(shop.eventTitle);
      if (shop.eventDescription) setEventDescription(shop.eventDescription);
    }
  }, [shop]);

  // Load saved deposit settings from localStorage
  useEffect(() => {
    try {
      const userKey = user?.uid ? `checkon_deposit_settings_${user.uid}` : "checkon_deposit_settings";
      const stored = localStorage.getItem(userKey) || localStorage.getItem("checkon_deposit_settings");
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
  }, [user]);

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
    setClosedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  // 연중무휴 (휴무 없음)
  const handleSetNoHoliday = () => {
    setClosedDays([]);
    toast.info("연중무휴 (휴무 없음)으로 설정되었습니다.");
  };

  const handleSaveAll = () => {
    try {
      const payload: DepositSettings = {
        enabled: depositEnabled,
        amount: depositAmount,
        target: depositTarget,
        account: depositAccount,
        message: depositMessage,
      };
      localStorage.setItem("checkon_deposit_settings", JSON.stringify(payload));
      if (user?.uid) {
        localStorage.setItem(`checkon_deposit_settings_${user.uid}`, JSON.stringify(payload));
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
      leadTimeEnabled,
      leadTimeHours,
      closedDays,
      hasEvent,
      eventBadge: hasEvent ? eventBadge.trim() : undefined,
      eventTitle: hasEvent ? eventTitle.trim() : undefined,
      eventDescription: hasEvent ? eventDescription.trim() : undefined,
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
                AI 실시간 예약 연동 중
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
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E5E7EB] dark:border-zinc-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100">
              운영 시간 및 예약 규칙
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5">
              각 기능마다 스위치 토글로 매장 상황에 맞게 자유롭게 켜고 끌 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveAll}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
          >
            {saved ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{saved ? "저장 완료 ✓" : "규칙 저장"}</span>
          </button>
        </div>

        <div>
          {/* 1. 영업시간 */}
          <Field label="영업시간" hint="고객이 예약 가능한 하루 시작과 마감 시간입니다.">
            <input
              aria-label="영업 시작 시간"
              value={openTime}
              onChange={(e) => setOpenTime(e.target.value)}
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] focus:outline-none"
              placeholder="10:00"
            />
            <span className="text-[#9CA3AF] dark:text-zinc-500">—</span>
            <input
              aria-label="영업 종료 시간"
              value={closeTime}
              onChange={(e) => setCloseTime(e.target.value)}
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] focus:outline-none"
              placeholder="20:00"
            />
          </Field>

          {/* 2. 브레이크 타임 (개별 토글) */}
          <div className="py-4 border-b border-[#F3F4F6] dark:border-zinc-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                    <Coffee className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    브레이크 타임 (휴게/식사 시간)
                  </span>
                  {breakTimeEnabled ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                      사용 중 ({breakTimeStart} ~ {breakTimeEnd})
                    </span>
                  ) : (
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[0.6875rem] font-medium text-zinc-500">
                      미사용 (종일 예약 가능)
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                  점심 및 식사 시간 동안 AI가 해당 시간대의 예약을 자동으로 차단합니다.
                </p>
              </div>

              {/* Toggle Switch */}
              <label className="flex items-center gap-2 text-sm text-[#111111] dark:text-zinc-200 font-semibold cursor-pointer shrink-0 select-none bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 transition-colors">
                <input
                  type="checkbox"
                  aria-label="브레이크 타임 활성화"
                  checked={breakTimeEnabled}
                  onChange={(e) => setBreakTimeEnabled(e.target.checked)}
                  className="size-4.5 rounded accent-[#10B981] cursor-pointer"
                />
                <span>브레이크타임 켜기</span>
              </label>
            </div>

            {breakTimeEnabled ? (
              <div className="flex items-center gap-2 pt-1 animate-in fade-in duration-200">
                <span className="text-xs font-semibold text-zinc-500">휴게 시간 설정:</span>
                <input
                  aria-label="브레이크 시작 시간"
                  value={breakTimeStart}
                  onChange={(e) => setBreakTimeStart(e.target.value)}
                  className="h-9 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-xs font-bold text-foreground focus:border-[#10B981] focus:outline-none"
                  placeholder="13:00"
                />
                <span className="text-zinc-400">—</span>
                <input
                  aria-label="브레이크 종료 시간"
                  value={breakTimeEnd}
                  onChange={(e) => setBreakTimeEnd(e.target.value)}
                  className="h-9 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-xs font-bold text-foreground focus:border-[#10B981] focus:outline-none"
                  placeholder="14:00"
                />
                <span className="text-[0.6875rem] text-zinc-400 ml-1">
                  (이 시간대에는 고객 예약이 잡히지 않습니다)
                </span>
              </div>
            ) : (
              <p className="text-[0.6875rem] text-zinc-400 bg-zinc-50 dark:bg-zinc-800/40 p-2.5 rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800">
                💡 브레이크타임이 비활성화되어 영업시간 내 모든 시간대에 예약이 오픈됩니다.
              </p>
            )}
          </div>

          {/* 3. 예약 간격 (슬롯 단위) */}
          <div className="py-4 border-b border-[#F3F4F6] dark:border-zinc-800 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  예약 간격 (슬롯 단위)
                </span>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                  고객 예약 화면에서 시간표가 몇 분 단위로 쪼개져 보일지 결정합니다.
                </p>
              </div>

              {/* Interval Chips */}
              <div className="flex items-center gap-1.5 shrink-0">
                {[
                  { value: 15, label: "15분 간격" },
                  { value: 30, label: "30분 간격 (추천)" },
                  { value: 60, label: "60분 간격 (1시간)" },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setSlotIntervalMinutes(item.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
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
            <p className="text-[0.6875rem] text-zinc-400">
              * 현재 설정: 고객 예약창에 <strong>{slotIntervalMinutes}분 단위</strong>(예: 1:00, 1:{slotIntervalMinutes === 15 ? "15, 1:30..." : slotIntervalMinutes === 30 ? "30, 2:00..." : "00, 2:00..."})로 예약 시간이 제공됩니다.
            </p>
          </div>

          {/* 4. 버퍼타임 (개별 토글 + ? 설명 보기 & 시각적 타임라인 애니메이션) */}
          <div className="py-4 border-b border-[#F3F4F6] dark:border-zinc-800 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    시술 간 버퍼타임 (정리/소독/환기 시간)
                  </span>
                  {bufferTimeEnabled ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                      {bufferTimeMinutes}분 휴식 보장
                    </span>
                  ) : (
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[0.6875rem] font-medium text-zinc-500">
                      비활성화 (연속 예약)
                    </span>
                  )}

                  {/* ? Help Button */}
                  <button
                    type="button"
                    onClick={() => setShowBufferHelp(!showBufferHelp)}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-2.5 py-0.5 text-[0.6875rem] font-bold border border-amber-300/80 dark:border-amber-700/80 transition-all cursor-pointer shadow-2xs"
                  >
                    <HelpCircle className="h-3 w-3" />
                    <span>기능 설명 & 예시 애니메이션</span>
                    {showBufferHelp ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                </div>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                  앞 손님 시술 후 결제·환기·도구 소독 시간을 확보할 수 있도록 AI가 다음 예약을 자동으로 띄워줍니다.
                </p>
              </div>

              {/* Toggle Switch */}
              <label className="flex items-center gap-2 text-sm text-[#111111] dark:text-zinc-200 font-semibold cursor-pointer shrink-0 select-none bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 transition-colors">
                <input
                  type="checkbox"
                  aria-label="버퍼타임 활성화"
                  checked={bufferTimeEnabled}
                  onChange={(e) => setBufferTimeEnabled(e.target.checked)}
                  className="size-4.5 rounded accent-[#10B981] cursor-pointer"
                />
                <span>버퍼타임 켜기</span>
              </label>
            </div>

            {/* ? Animated Explainer & Visual Timeline Box (펼쳐짐) */}
            {showBufferHelp && (
              <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/30 p-4 sm:p-5 space-y-4 animate-in fade-in zoom-in-98 duration-200">
                <div className="flex items-start justify-between gap-2 border-b border-amber-200/80 dark:border-amber-800/60 pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <h3 className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-200">
                      💡 버퍼타임(Buffer Time)이란? 왜 1인 샵에 필수일까요?
                    </h3>
                  </div>
                  <span className="text-[0.625rem] font-bold bg-amber-200/80 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200 px-2 py-0.5 rounded-full">
                    실제 예약 알고리즘 예시
                  </span>
                </div>

                {/* Animated Interactive Timeline Visualization */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[0.6875rem] font-bold text-zinc-600 dark:text-zinc-400">
                    <span>⏰ 14:00 예약 손님 (60분 시술 기준)</span>
                    <span className="text-emerald-600 dark:text-emerald-400">15분 버퍼 적용 시</span>
                  </div>

                  {/* Timeline Graphic Bar */}
                  <div className="grid grid-cols-12 gap-1.5 text-center text-xs font-bold rounded-xl p-2 bg-white dark:bg-zinc-900 border border-amber-200/80 dark:border-zinc-800 shadow-2xs">
                    {/* Part 1: Service (60 mins, 8 cols) */}
                    <div className="col-span-7 sm:col-span-7 bg-blue-500/15 border border-blue-400/40 text-blue-700 dark:text-blue-300 py-2.5 px-1 rounded-lg flex flex-col items-center justify-center">
                      <span className="text-[0.625rem] text-blue-500 font-mono">14:00 ~ 15:00</span>
                      <span className="text-xs font-bold">손님 A 시술 (60분)</span>
                    </div>

                    {/* Part 2: Buffer Lock with Pulse Animation (15 mins, 2 cols) */}
                    <div className="col-span-2 sm:col-span-2 bg-amber-500/25 border border-amber-400 text-amber-800 dark:text-amber-200 py-2.5 px-1 rounded-lg flex flex-col items-center justify-center relative overflow-hidden animate-pulse">
                      <span className="text-[0.625rem] text-amber-600 dark:text-amber-400 font-mono flex items-center gap-0.5">
                        <Lock className="h-2.5 w-2.5" /> 15:00~15:15
                      </span>
                      <span className="text-[0.6875rem] font-extrabold tracking-tight">🔒 버퍼 (정리/소독)</span>
                      <span className="text-[0.5625rem] text-amber-700 dark:text-amber-300">예약 차단</span>
                    </div>

                    {/* Part 3: Next Booking Available (3 cols) */}
                    <div className="col-span-3 sm:col-span-3 bg-emerald-500/15 border border-emerald-400/40 text-emerald-700 dark:text-emerald-300 py-2.5 px-1 rounded-lg flex flex-col items-center justify-center">
                      <span className="text-[0.625rem] text-emerald-600 dark:text-emerald-400 font-mono">15:30 ~</span>
                      <span className="text-xs font-bold">손님 B 입장 가능 ✓</span>
                    </div>
                  </div>
                </div>

                {/* Compare: Buffer ON vs OFF */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-red-200 dark:border-red-950/60 bg-red-50/50 dark:bg-red-950/20 p-3 space-y-1">
                    <p className="font-bold text-red-700 dark:text-red-400 flex items-center gap-1">
                      ❌ 버퍼타임 OFF (비활성화 시)
                    </p>
                    <p className="text-[0.6875rem] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      2시 시술이 끝나자마자 <strong>3:00 정각에 다음 손님이 문 열고 들어옵니다.</strong> 원장님은 앞 손님 결제나 도구 소독도 못 하고 숨이 차서 패닉이 올 수 있습니다.
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-950/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3 space-y-1">
                    <p className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      ⭕ 버퍼타임 ON (활성화 시 - 적극 추천)
                    </p>
                    <p className="text-[0.6875rem] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      시술 후 15분간 AI가 예약을 차단하여, <strong>다음 손님이 3:30부터 안전하게 예약</strong>됩니다. 원장님이 여유 있게 환기하고 다음 시술을 준비할 수 있습니다!
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Buffer Time Minute Picker (When Enabled) */}
            {bufferTimeEnabled ? (
              <div className="flex flex-wrap items-center gap-2 pt-1 animate-in fade-in duration-200">
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mr-1">
                  휴식 & 정리 시간:
                </span>
                {[
                  { value: 10, label: "10분" },
                  { value: 15, label: "15분 (가장 추천)" },
                  { value: 20, label: "20분" },
                  { value: 30, label: "30분 (여유형)" },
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
            ) : (
              <p className="text-[0.6875rem] text-zinc-400 bg-zinc-50 dark:bg-zinc-800/40 p-2.5 rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800">
                💡 버퍼타임이 비활성화되어 시술이 끝난 직후 시간대부터 연속으로 바로 다음 손님 예약이 열립니다.
              </p>
            )}
          </div>

          {/* 5. 당일 직전 예약 제한 (개별 토글) */}
          <div className="py-4 border-b border-[#F3F4F6] dark:border-zinc-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                    당일 직전 예약 제한 (최소 준비 시간)
                  </span>
                  {leadTimeEnabled ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                      방문 {leadTimeHours}시간 전 마감
                    </span>
                  ) : (
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[0.6875rem] font-medium text-zinc-500">
                      미사용 (직전 즉시 예약 허용)
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                  매장 방문 직전(예: 10분 전) 갑작스러운 예약을 방지하고 최소 준비 시간을 확보합니다.
                </p>
              </div>

              {/* Toggle Switch */}
              <label className="flex items-center gap-2 text-sm text-[#111111] dark:text-zinc-200 font-semibold cursor-pointer shrink-0 select-none bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 transition-colors">
                <input
                  type="checkbox"
                  aria-label="당일 직전 예약 제한 활성화"
                  checked={leadTimeEnabled}
                  onChange={(e) => setLeadTimeEnabled(e.target.checked)}
                  className="size-4.5 rounded accent-[#10B981] cursor-pointer"
                />
                <span>당일 제한 켜기</span>
              </label>
            </div>

            {leadTimeEnabled ? (
              <div className="flex flex-wrap items-center gap-2 pt-1 animate-in fade-in duration-200">
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mr-1">
                  최소 마감 기준:
                </span>
                {[
                  { value: 1, label: "최소 1시간 전 마감" },
                  { value: 2, label: "최소 2시간 전 마감" },
                  { value: 3, label: "최소 3시간 전 마감" },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setLeadTimeHours(item.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      leadTimeHours === item.value
                        ? "bg-[#111111] dark:bg-emerald-500 text-white dark:text-zinc-950 font-bold shadow-xs"
                        : "border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : null}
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
                      <Check className="h-3 w-3" /> 안내 활성화됨
                    </span>
                  ) : (
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[0.6875rem] font-medium text-zinc-500">
                      비활성화 (미사용)
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                  노쇼 방지를 위해 고객에게 예약금을 안내하고, 매장 상황에 맞는 맞춤 멘트를 직접 기재합니다.
                </p>
              </div>

              {/* Checkbox Toggle */}
              <label className="flex items-center gap-2 text-sm text-[#111111] dark:text-zinc-200 font-semibold cursor-pointer shrink-0 select-none bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 transition-colors">
                <input
                  type="checkbox"
                  aria-label="노쇼 방지 예약금 안내 활성화"
                  checked={depositEnabled}
                  onChange={(e) => setDepositEnabled(e.target.checked)}
                  className="size-4.5 rounded accent-[#10B981] cursor-pointer"
                />
                <span>예약금 안내 사용</span>
              </label>
            </div>

            {/* Inactive State Notice */}
            {!depositEnabled && (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3.5 text-xs text-zinc-500 dark:text-zinc-400 flex items-start gap-2.5 animate-in fade-in duration-200">
                <Info className="h-4 w-4 text-zinc-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-zinc-700 dark:text-zinc-300">
                    현재 예약금 안내가 비활성화되어 있습니다.
                  </p>
                  <p className="text-[0.6875rem] leading-relaxed">
                    고객 예약 시 예약금 입금 절차 없이 즉시 확정 단계로 진행됩니다. 매장 규칙상 예약금이 필요하시면 상단 '예약금 안내 사용'을 체크해 활성화해주세요.
                  </p>
                </div>
              </div>
            )}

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
                      <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400 shrink-0">원</span>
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
                      <option value="신규 고객">신규 고객만 (가장 추천)</option>
                      <option value="노쇼 주의/이력 고객">노쇼 주의/이력 고객</option>
                      <option value="모든 고객">모든 예약 고객</option>
                    </select>
                    <p className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400">
                      단골 고객은 예약금 없이 빠른 확정을 권장합니다.
                    </p>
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
                    <p className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400">
                      안내 멘트 내 입금 계좌로 전달됩니다.
                    </p>
                  </div>
                </div>

                {/* 2. Custom Business Notice Message Editor */}
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/30 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-zinc-200/80 dark:border-zinc-800 pb-2.5">
                    <div>
                      <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        사업자 맞춤 안내 멘트 기재란
                      </h3>
                      <p className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        매장마다 다른 노쇼 예약금 규정과 환불 내용을 직접 작성하세요. AI가 고객 응대 시 그대로 안내합니다.
                      </p>
                    </div>

                    {/* Quick Template Picker */}
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[0.625rem] text-zinc-400 font-semibold mr-1">추천 템플릿:</span>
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
                      rows={5}
                      placeholder="매장의 노쇼 방지 예약금 안내 멘트를 자유롭게 기재해주세요."
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-xs leading-relaxed text-foreground placeholder:text-zinc-400 focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] focus:outline-none transition-all"
                    />
                    <div className="flex items-center justify-between text-[0.6875rem] text-zinc-400 px-1">
                      <span>💡 팁: 입금 계좌, 확인 기한, 취소 시 환불 기준을 구체적으로 기재하면 분쟁을 예방할 수 있습니다.</span>
                      <span className="tabular-nums font-mono font-medium">{depositMessage.length}자</span>
                    </div>
                  </div>
                </div>

                {/* 3. Live Customer Preview Box */}
                <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-300">
                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      실제 고객 발송 카카오톡/문자 실시간 미리보기
                    </span>
                    <span className="text-[0.6875rem] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 font-semibold text-emerald-800 dark:text-emerald-300">
                      고객 수신 화면
                    </span>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-zinc-900 p-3.5 border border-emerald-200/60 dark:border-emerald-800/50 shadow-2xs space-y-2">
                    <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#10B981] text-[0.625rem] font-bold text-white shadow-xs">
                        AI
                      </div>
                      <div className="text-[0.6875rem]">
                        <span className="font-bold text-foreground">체크온 예약 비서</span>
                        <span className="text-zinc-400 ml-1.5">카카오톡 알림톡</span>
                      </div>
                    </div>

                    <div className="text-xs text-foreground leading-relaxed whitespace-pre-wrap font-sans bg-zinc-50/80 dark:bg-zinc-800/50 p-3 rounded-lg border border-zinc-200/50 dark:border-zinc-700/50">
                      {depositMessage || "(안내 멘트를 기재하시면 이곳에 실시간 미리보기가 표시됩니다.)"}
                    </div>

                    <div className="flex items-center justify-between pt-1 text-[0.625rem] text-zinc-400">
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
                    휴무일 설정 (유동적 다중 선택)
                  </span>
                  {closedDays.length > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 text-[0.6875rem] font-bold text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                      주 {closedDays.length}일 휴무 ({closedDays.join(", ")}요일)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                      연중무휴 (휴무 없음)
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                  1인 샵은 일정에 따라 휴무가 유동적인 경우가 많습니다. 쉬시는 요일을 자유롭게 <strong>중복 선택</strong>하세요.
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
                연중무휴로 설정 (휴무 없음)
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
                    <span className={`text-[0.625rem] font-normal ${isSelected ? "text-rose-100 font-bold" : "text-zinc-400"}`}>
                      {isSelected ? "휴무 ✓" : "영업"}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Status Summary Banner */}
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/50 p-3 text-xs border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-between">
              <span className="text-zinc-600 dark:text-zinc-300">
                {closedDays.length === 0
                  ? "🌿 연중무휴 상태입니다. 모든 요일에 고객 예약이 가능합니다."
                  : `🗓️ 선택된 휴무 요일: ${closedDays.map((d) => `${d}요일`).join(", ")} (총 ${closedDays.length}일)`}
              </span>
              <span className="text-[0.6875rem] text-emerald-600 dark:text-emerald-400 font-semibold">
                AI 예약 자동 동기화됨 ✓
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Management Section */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-3">
          <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100">
            메뉴 및 시술 항목
          </h2>
          <Button
            variant="plain"
            className="h-8 rounded-full border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3.5 text-xs font-medium text-[#111111] dark:text-zinc-200 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 hover:text-[#111111] dark:hover:text-white"
          >
            + 메뉴 추가
          </Button>
        </div>

        <ul className="divide-y divide-[#F3F4F6] dark:divide-zinc-800 mt-1">
          {menuItems.map((m) => (
            <li key={m.name} className="flex items-center justify-between py-3.5">
              <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100">
                {m.name}
              </span>
              <div className="text-right">
                <p className="text-sm font-bold tabular-nums text-[#111111] dark:text-zinc-100">
                  {formatPrice(m.price)}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 tabular-nums">
                  {m.minutes}분 소요
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Monthly Event & Promotion Section */}
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-950/20 p-5 sm:p-7 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-emerald-200/50 dark:border-emerald-800/40 pb-3">
          <div className="flex items-center gap-2">
            <Gift className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100">
              이달의 스페셜 이벤트 & 프로모션
            </h2>
            <span className="text-[0.625rem] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-full">
              고객 화면 실시간 반영
            </span>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={hasEvent}
              onChange={(e) => setHasEvent(e.target.checked)}
              className="size-4 rounded accent-[#10B981] cursor-pointer"
            />
            <span>이벤트 노출</span>
          </label>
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
    </div>
  );
}
