"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Search,
  Ticket,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Phone,
  Copy,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  ChevronRight,
  Share2,
  CreditCard,
  FileText,
  AlertTriangle,
  RotateCcw,
  Check,
  ShieldCheck,
  Building,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusPill } from "@/components/StatusPill";
import {
  formatPrice,
  statusLabel,
  todayReservations,
  upcomingReservations,
  cleanReservationSummaryText,
  extractCoreReservationNote,
  type Reservation,
} from "@/lib/demo-data";
import {
  useShopBySlug,
  getCustomerBookings,
  rescheduleCustomerBooking,
  cancelCustomerBooking,
  calculateCancellationPolicy,
  RESERVATIONS_EVENT,
  type CancellationPolicyResult,
  getBlockedSlots,
} from "@/lib/shop-store";
import { fetchReservationsFromSupabase } from "@/lib/supabase-db";
import { parseSpecialRequest, addMinutesToTimeString } from "@/lib/special-request-parser";
import { getAvailableSlotsForDay } from "@/lib/virtual-shop-data";

interface LookupClientPageProps {
  slug: string;
}

export default function LookupClientPage({ slug }: LookupClientPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPhone = searchParams.get("phone") || searchParams.get("customer") || "";
  const initialResId = searchParams.get("id") || "";

  const { shop } = useShopBySlug(slug);

  // Search state
  const [phoneInput, setPhoneInput] = useState(initialPhone);
  const [hasSearched, setHasSearched] = useState(!!initialPhone || !!initialResId);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selectedResId, setSelectedResId] = useState<string>("");
  const [isCopied, setIsCopied] = useState(false);

  // Self-service modal states
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState<"today" | "tomorrow">("today");
  const [selectedRescheduleTime, setSelectedRescheduleTime] = useState<string>("");

  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("개인 일정 변경");
  const [cancelPolicy, setCancelPolicy] = useState<CancellationPolicyResult | null>(null);

  // Auto-format phone number (010-XXXX-XXXX)
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^\d]/g, "");
    if (raw.length <= 3) {
      setPhoneInput(raw);
    } else if (raw.length <= 7) {
      setPhoneInput(`${raw.slice(0, 3)}-${raw.slice(3)}`);
    } else {
      setPhoneInput(`${raw.slice(0, 3)}-${raw.slice(3, 7)}-${raw.slice(7, 11)}`);
    }
  };

  // Sync customer reservations from localStorage & Supabase
  const loadAllReservations = () => {
    const localList = getCustomerBookings<Reservation>();
    const combined = [...localList, ...todayReservations, ...upcomingReservations];
    return combined;
  };

  // Load and filter reservations matching input
  const executeSearch = useCallback(
    (targetQuery?: string) => {
      const q = (targetQuery !== undefined ? targetQuery : phoneInput).trim();
      if (!q) {
        toast.error("조회하실 휴대폰 번호 또는 성함을 입력해 주세요.");
        return;
      }

      setHasSearched(true);
      const cleanedDigits = q.replace(/[^\d]/g, "");
      const all = loadAllReservations();

      let matched = all.filter((r) => {
        if (initialResId && r.id === initialResId) return true;
        if (cleanedDigits && cleanedDigits.length >= 4) {
          const rPhoneDigits = (r.customerPhone || "").replace(/[^\d]/g, "");
          if (rPhoneDigits.includes(cleanedDigits) || cleanedDigits.includes(rPhoneDigits)) {
            return true;
          }
        }
        if (r.customer && r.customer.toLowerCase().includes(q.toLowerCase())) {
          return true;
        }
        return false;
      });

      // Deduplicate by id
      const seen = new Set<string>();
      matched = matched.filter((r) => {
        if (seen.has(r.id)) return false;
        seen.add(r.id);
        return true;
      });

      setReservations(matched);
      if (matched.length > 0) {
        setSelectedResId(matched[0].id);
        toast.success(`${matched.length}건의 예약 내역을 찾았습니다.`);
      } else {
        setSelectedResId("");
        toast.info("일치하는 예약 내역이 없습니다. 번호를 다시 확인해 주세요.");
      }
    },
    [phoneInput, initialResId],
  );

  // Initial lookup if query parameter exists
  useEffect(() => {
    if (initialPhone || initialResId) {
      executeSearch(initialPhone);
    }
  }, [initialPhone, initialResId, executeSearch]);

  // Real-time synchronization on reservation events
  useEffect(() => {
    const sync = () => {
      if (hasSearched && phoneInput) {
        executeSearch(phoneInput);
      }
    };
    window.addEventListener(RESERVATIONS_EVENT, sync);
    window.addEventListener("storage", sync);

    // Also fetch remote Supabase bookings
    fetchReservationsFromSupabase(slug).then((remoteList) => {
      if (remoteList && remoteList.length > 0 && hasSearched && phoneInput) {
        const cleanedDigits = phoneInput.replace(/[^\d]/g, "");
        const matched = remoteList.filter((r) => {
          const rDigits = (r.customerPhone || "").replace(/[^\d]/g, "");
          return rDigits.includes(cleanedDigits) || r.customer.includes(phoneInput);
        });
        if (matched.length > 0) {
          setReservations((prev) => {
            const ids = new Set(prev.map((p) => p.id));
            const merged = [...prev];
            for (const m of matched) {
              if (!ids.has(m.id)) {
                merged.unshift(m);
                ids.add(m.id);
              }
            }
            return merged;
          });
        }
      }
    });

    return () => {
      window.removeEventListener(RESERVATIONS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [hasSearched, phoneInput, slug, executeSearch]);

  // Currently viewed reservation
  const activeReservation = useMemo(() => {
    return reservations.find((r) => r.id === selectedResId) || reservations[0] || null;
  }, [reservations, selectedResId]);

  // Parse smart details for active reservation
  const specialRequestInfo = useMemo(() => {
    if (!activeReservation) return null;
    return parseSpecialRequest(activeReservation);
  }, [activeReservation]);

  // End time calculation
  const calculatedEndTime = useMemo(() => {
    if (!activeReservation) return "16:00";
    const durMin = specialRequestInfo?.recommendedDurationMinutes || 60;
    return addMinutesToTimeString(activeReservation.time || "14:00", durMin);
  }, [activeReservation, specialRequestInfo]);

  // Reschedule available slots
  const availableRescheduleSlots = useMemo(() => {
    const day = rescheduleDate === "today" ? "today" : "tomorrow";
    const blockedList = getBlockedSlots(slug);
    const dur = specialRequestInfo?.recommendedDurationMinutes || 60;

    return getAvailableSlotsForDay(day, {
      bufferMinutes: 15,
      treatmentDurationMinutes: dur,
      closedDays: shop.closedDays || ["일"],
    });
  }, [rescheduleDate, slug, specialRequestInfo, shop.closedDays]);

  // Open reschedule modal
  const handleOpenReschedule = () => {
    if (!activeReservation) return;
    setRescheduleDate(activeReservation.date?.includes("10-01") ? "tomorrow" : "today");
    setSelectedRescheduleTime(activeReservation.time || "");
    setIsRescheduleOpen(true);
  };

  // Submit reschedule
  const handleConfirmReschedule = () => {
    if (!activeReservation || !selectedRescheduleTime) {
      toast.error("변경하실 시간대를 선택해 주세요.");
      return;
    }

    const newDateStr = rescheduleDate === "today" ? "9월 30일 (오늘)" : "10월 1일 (내일)";
    const newIso = rescheduleDate === "today" ? "2026-09-30" : "2026-10-01";

    const res = rescheduleCustomerBooking(
      activeReservation.id,
      newDateStr,
      selectedRescheduleTime,
      { newIsoDate: newIso, reason: "고객 셀프 일정 변경" },
    );

    if (res.success && res.reservation) {
      toast.success(
        `🎉 예약 일정이 ${newDateStr} ${selectedRescheduleTime}(으)로 성공적으로 변경되었습니다!`,
        { description: "원장님 캘린더에 실시간으로 즉시 반영되었습니다." },
      );
      setIsRescheduleOpen(false);
      executeSearch(phoneInput);
    } else {
      toast.error("일정 변경 처리에 실패했습니다. 매장으로 문의해 주세요.");
    }
  };

  // Open cancel modal
  const handleOpenCancel = () => {
    if (!activeReservation) return;
    const policy = calculateCancellationPolicy(
      activeReservation.date,
      activeReservation.time,
      activeReservation.depositAmount || "20,000",
    );
    setCancelPolicy(policy);
    setIsCancelOpen(true);
  };

  // Submit cancel
  const handleConfirmCancel = () => {
    if (!activeReservation) return;
    const res = cancelCustomerBooking(activeReservation.id, {
      reason: cancelReason,
      cancelledBy: "customer",
    });

    if (res.success && res.reservation) {
      toast.success("예약이 정상적으로 취소되었습니다.", {
        description: res.policy?.policyDescription,
      });
      setIsCancelOpen(false);
      executeSearch(phoneInput);
    } else {
      toast.error("예약 취소 처리에 실패했습니다.");
    }
  };

  // Copy account info
  const handleCopyAccount = (textToCopy: string) => {
    navigator.clipboard.writeText(textToCopy);
    setIsCopied(true);
    toast.success("입금 계좌번호가 클립보드에 복사되었습니다!");
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Copy address
  const handleCopyAddress = (addr: string) => {
    navigator.clipboard.writeText(addr);
    toast.success("매장 주소가 복사되었습니다.");
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 flex flex-col font-sans transition-colors">
      <SiteHeader />

      <main className="flex-1 py-6 sm:py-10 px-4 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-6">
          {/* Top Shop Banner / Navigation */}
          <div className="flex items-center justify-between gap-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold flex items-center justify-center text-lg shrink-0">
                {(shop.name || "모").slice(0, 1)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm sm:text-base font-extrabold text-foreground">
                    {shop.name}
                  </h1>
                  <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
                    모바일 예약증
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  실시간 예약 상태 조회 &amp; 모바일 스마트 티켓
                </p>
              </div>
            </div>

            <Link
              href={`/${slug}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:border-emerald-500 hover:text-emerald-600 transition-colors shadow-2xs cursor-pointer shrink-0"
            >
              <span>← 예약 신청하기</span>
            </Link>
          </div>

          {/* Search Box Card */}
          <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-sm space-y-4">
            <div className="flex items-start sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                  <Ticket className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <span>내 예약 간편 조회</span>
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  예약 신청 시 입력하셨던 <strong>휴대폰 번호</strong>를 입력하시면 실시간 예약증이
                  즉시 조회됩니다.
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeSearch();
              }}
              className="flex flex-col sm:flex-row gap-2.5 pt-1"
            >
              <div className="relative flex-1">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
                <input
                  type="text"
                  value={phoneInput}
                  onChange={handlePhoneChange}
                  placeholder="010-XXXX-XXXX 또는 고객 성함"
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/60 text-sm font-medium text-foreground placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800 transition-all"
                />
              </div>
              <button
                type="submit"
                className="h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 shrink-0"
              >
                <Search className="h-4 w-4" />
                <span>예약증 조회하기</span>
              </button>
            </form>

            {/* Quick Demo Filter Chips */}
            <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px] text-zinc-400">
              <span className="font-semibold text-zinc-500">빠른 테스트 조회:</span>
              {["010-1234-5678", "010-9876-5432", "이○○", "박○○", "강○○"].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setPhoneInput(chip);
                    executeSearch(chip);
                  }}
                  className="px-2 py-0.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-emerald-500 hover:text-emerald-600 transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Multiple Reservations Tabs (if > 1) */}
          {reservations.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-xs font-bold text-zinc-500 shrink-0">
                예약 목록 ({reservations.length}건):
              </span>
              {reservations.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedResId(r.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    activeReservation?.id === r.id
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50"
                  }`}
                >
                  <span>{r.date}</span>
                  <span className="font-mono">{r.time}</span>
                  <StatusPill status={r.status} />
                </button>
              ))}
            </div>
          )}

          {/* ================= 3. DIGITAL SMART RESERVATION TICKET ================= */}
          {activeReservation ? (
            <div className="relative overflow-hidden rounded-3xl border-2 border-emerald-500/80 bg-white dark:bg-zinc-900 shadow-xl transition-all animate-in fade-in zoom-in-95 duration-200">
              {/* Ticket Top Ribbon */}
              <div className="bg-emerald-600 text-white px-5 sm:px-7 py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="font-extrabold tracking-wider uppercase text-[11px]">
                    체크온 공식 실시간 모바일 예약증
                  </span>
                </div>
                <span className="font-mono text-[11px] opacity-90">
                  NO. {activeReservation.id.slice(0, 10).toUpperCase()}
                </span>
              </div>

              {/* Ticket Content */}
              <div className="p-5 sm:p-7 space-y-6">
                {/* 1. Status Alert Banner */}
                {activeReservation.status === "confirmed" ? (
                  <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/90 dark:bg-emerald-950/40 p-4 text-emerald-950 dark:text-emerald-100 flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                      <Check className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                          🎉 예약이 최종 확정되었습니다!
                        </strong>
                        <span className="text-[10px] bg-emerald-200 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-200 px-2 py-0.5 rounded font-extrabold">
                          방문 확정
                        </span>
                      </div>
                      <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1 leading-relaxed">
                        원장님께서 예약을 확인하고 최종 확정하셨습니다. 예약 시간에 맞춰 늦지 않게
                        매장으로 방문해 주시면 정성껏 맞이하겠습니다.
                      </p>
                    </div>
                  </div>
                ) : activeReservation.status === "coordinated" ||
                  activeReservation.depositStatus === "pending" ? (
                  <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 p-4 text-amber-950 dark:text-amber-100 space-y-3">
                    <div className="flex items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
                        <CreditCard className="h-4 w-4" />
                      </span>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <strong className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
                            예약금 입금 대기 중 ({activeReservation.depositAmount || "20,000"}원)
                          </strong>
                          <span className="text-[10px] bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 px-2 py-0.5 rounded font-extrabold">
                            입금 대기
                          </span>
                        </div>
                        <p className="text-xs text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">
                          노쇼 방지를 위한 예약금 입금이 확인되면 원장님께서 확인 즉시 최종 예약
                          확정으로 전환해 드립니다.
                        </p>
                      </div>
                    </div>

                    {/* Bank Account Info Box */}
                    <div className="rounded-xl border border-amber-300/80 dark:border-amber-800/80 bg-white dark:bg-zinc-800/90 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase">
                          입금 계좌번호
                        </span>
                        <p className="text-xs sm:text-sm font-black font-mono text-foreground">
                          {shop.depositSettings?.account || "카카오뱅크 3333-12-3456789 (체크온)"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyAccount(
                            shop.depositSettings?.account || "카카오뱅크 3333-12-3456789 (체크온)",
                          )
                        }
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95 shrink-0"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{isCopied ? "복사 완료 ✓" : "계좌번호 복사"}</span>
                      </button>
                    </div>
                  </div>
                ) : activeReservation.status === "owner-review" ? (
                  <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 p-4 text-amber-950 dark:text-amber-100 flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
                      <AlertCircle className="h-5 w-5" />
                    </span>
                    <div>
                      <strong className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
                        원장님 확인 및 조율 진행 중
                      </strong>
                      <p className="text-xs text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">
                        남겨주신 특이사항 또는 요청 메모를 원장님께서 확인하고 계십니다. 승인 시
                        실시간으로 확정 처리됩니다.
                      </p>
                    </div>
                  </div>
                ) : activeReservation.status === "done" ? (
                  <div className="rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100/80 dark:bg-zinc-800/50 p-4 text-zinc-700 dark:text-zinc-300 flex items-center gap-3">
                    <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                    <div>
                      <strong className="text-sm font-bold text-foreground">
                        시술이 완료되었습니다 ✨
                      </strong>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        방문해 주셔서 감사드리며, 다음 예약도 체크온에서 간편하게 진행해 보세요!
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40 p-4 text-rose-900 dark:text-rose-200 flex items-center gap-3">
                    <X className="h-6 w-6 text-rose-600" />
                    <div>
                      <strong className="text-sm font-bold">취소된 예약입니다</strong>
                      <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                        {activeReservation.cancellationReason ||
                          "고객 요청에 의해 취소 처리되었습니다."}
                      </p>
                    </div>
                  </div>
                )}

                {/* 2. Customer & Schedule Highlight Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-zinc-400 uppercase flex items-center gap-1">
                      <CalendarIcon className="h-3.5 w-3.5 text-emerald-600" />
                      예약 일자
                    </span>
                    <p className="text-base sm:text-lg font-black text-foreground">
                      {activeReservation.date}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-zinc-400 uppercase flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-emerald-600" />
                      시술 시간 (소요시간)
                    </span>
                    <p className="text-base sm:text-lg font-black font-mono text-foreground flex items-center gap-2">
                      <span>
                        {activeReservation.time} ~ {calculatedEndTime}
                      </span>
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                        {specialRequestInfo?.recommendedDurationMinutes || 60}분
                      </span>
                    </p>
                  </div>

                  <div className="space-y-1 pt-3 sm:pt-2 border-t sm:border-t-0 border-zinc-200 dark:border-zinc-700">
                    <span className="text-[11px] font-bold text-zinc-400 uppercase flex items-center gap-1">
                      <User className="h-3.5 w-3.5 text-emerald-600" />
                      예약 고객
                    </span>
                    <p className="text-sm sm:text-base font-extrabold text-foreground flex items-center gap-2">
                      <span>{activeReservation.customer} 님</span>
                      {activeReservation.customerPhone && (
                        <span className="text-xs font-mono font-medium text-zinc-500">
                          ({activeReservation.customerPhone})
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="space-y-1 pt-3 sm:pt-2 border-t sm:border-t-0 border-zinc-200 dark:border-zinc-700">
                    <span className="text-[11px] font-bold text-zinc-400 uppercase flex items-center gap-1">
                      <CreditCard className="h-3.5 w-3.5 text-emerald-600" />총 결제 금액
                    </span>
                    <p className="text-base sm:text-lg font-black text-foreground tabular-nums flex items-center gap-2">
                      <span>{formatPrice(activeReservation.price)}</span>
                      {activeReservation.depositStatus === "paid" && (
                        <span className="text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                          예약금 완료
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* 3. Treatment Details Card */}
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
                    <span className="flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-emerald-600" />
                      시술 내역 상세
                    </span>
                    <span>{activeReservation.menu}</span>
                  </div>
                  <p className="text-sm font-extrabold text-foreground">
                    {cleanReservationSummaryText(activeReservation.summary) ||
                      activeReservation.menu}
                  </p>

                  {/* Special requests if parsed */}
                  {specialRequestInfo && specialRequestInfo.items.length > 0 && (
                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
                      <span className="text-[11px] font-bold text-zinc-500">
                        확인된 특이사항 &amp; 추가 시술:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {specialRequestInfo.items.map((item) => (
                          <span
                            key={item.id}
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${item.badgeClass}`}
                          >
                            <span>{item.icon}</span>
                            <span>{item.title}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Customer note */}
                  {extractCoreReservationNote(activeReservation.note) && (
                    <div className="text-xs bg-amber-50/60 dark:bg-amber-950/30 p-2.5 rounded-xl border border-amber-200/60 dark:border-amber-900/40 text-amber-900 dark:text-amber-200 leading-relaxed">
                      <strong>고객 전달 메모: </strong>
                      <span>{extractCoreReservationNote(activeReservation.note)}</span>
                    </div>
                  )}
                </div>

                {/* 4. Store Location & Guide */}
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-500 flex items-center gap-1.5">
                      <Building className="h-4 w-4 text-emerald-600" />
                      매장 위치 및 오시는 길
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <p className="font-extrabold text-foreground">{shop.name}</p>
                      <p className="text-zinc-600 dark:text-zinc-300">{shop.address}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyAddress(shop.address)}
                      className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] font-bold hover:border-emerald-500 transition-colors shrink-0 cursor-pointer"
                    >
                      주소 복사
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={`https://map.naver.com/v5/search/${encodeURIComponent(shop.address)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#03C75A] text-white font-bold text-xs shadow-2xs hover:opacity-90 transition-opacity"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      <span>네이버 지도 길찾기</span>
                    </a>
                    <a
                      href={`https://map.kakao.com/link/search/${encodeURIComponent(shop.address)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEE500] text-[#191919] font-bold text-xs shadow-2xs hover:opacity-90 transition-opacity"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      <span>카카오맵 길찾기</span>
                    </a>
                    {shop.phone && (
                      <a
                        href={`tel:${shop.phone}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-foreground font-bold text-xs hover:border-emerald-500 transition-colors ml-auto"
                      >
                        <Phone className="h-3.5 w-3.5 text-emerald-600" />
                        <span>전화 문의</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* 5. Self-Service Action Bar (일정 변경 & 취소 신청) */}
                {activeReservation.status !== "failed" && activeReservation.status !== "done" && (
                  <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      일정 변경 및 취소는 방문 24시간 전까지 체크온에서 100% 무료로 가능합니다.
                    </p>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={handleOpenReschedule}
                        className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-bold text-xs shadow-xs hover:bg-black dark:hover:bg-zinc-100 transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>일정 변경하기</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenCancel}
                        className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-bold text-xs hover:bg-rose-100 transition-colors cursor-pointer"
                      >
                        취소 신청
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : hasSearched ? (
            /* Empty State */
            <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 sm:p-12 text-center space-y-3 shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400">
                <Search className="h-7 w-7" />
              </div>
              <h3 className="text-base font-bold text-foreground">조회된 예약 내역이 없습니다</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
                입력하신 번호({phoneInput})로 접수된 최근 예약이 없거나 이미 지난 내역일 수
                있습니다. 연락처를 다시 확인해 주세요.
              </p>
              <div className="pt-2">
                <Link
                  href={`/${slug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-all"
                >
                  <span>새 예약 신청하러 가기 →</span>
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </main>

      {/* ================= 4. RESCHEDULE MODAL ================= */}
      {isRescheduleOpen && activeReservation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-lg rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-emerald-600" />
                <span>예약 일정 변경</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsRescheduleOpen(false)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-500">
              현재 예약:{" "}
              <strong>
                {activeReservation.date} {activeReservation.time}
              </strong>
              <br />
              변경을 원하시는 날짜와 100% 예약 가능한 시간대를 선택해 주세요.
            </p>

            {/* Date Tabs */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRescheduleDate("today")}
                className={`py-2 rounded-xl text-xs font-bold transition-all ${
                  rescheduleDate === "today"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                }`}
              >
                9월 30일 (오늘)
              </button>
              <button
                type="button"
                onClick={() => setRescheduleDate("tomorrow")}
                className={`py-2 rounded-xl text-xs font-bold transition-all ${
                  rescheduleDate === "tomorrow"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                }`}
              >
                10월 1일 (내일)
              </button>
            </div>

            {/* Available Slots Grid */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-zinc-500">
                실시간 예약 가능 슬롯 ({availableRescheduleSlots.length}개):
              </span>
              <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                {availableRescheduleSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedRescheduleTime(slot)}
                    className={`py-2 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer ${
                      selectedRescheduleTime === slot
                        ? "bg-emerald-600 text-white ring-2 ring-emerald-500 shadow-xs"
                        : "border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-emerald-500"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            {/* Confirm Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsRescheduleOpen(false)}
                className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-600 dark:text-zinc-300"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmReschedule}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-all"
              >
                일정 변경 확정
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 5. CANCEL MODAL ================= */}
      {isCancelOpen && activeReservation && cancelPolicy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-md rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-rose-600 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                <span>예약 취소 신청</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCancelOpen(false)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Refund Calculation Box */}
            <div
              className={`rounded-2xl p-4 text-xs space-y-2 border ${
                cancelPolicy.canCancelFree
                  ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 text-emerald-900 dark:text-emerald-200"
                  : "bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 text-rose-900 dark:text-rose-200"
              }`}
            >
              <div className="flex items-center justify-between font-extrabold text-sm">
                <span>
                  {cancelPolicy.canCancelFree
                    ? "✓ 100% 전액 환불 대상"
                    : "⚠️ 당일 취소 위약금 적용"}
                </span>
                <span>환불율 {cancelPolicy.refundPercentage}%</span>
              </div>
              <p className="leading-relaxed">{cancelPolicy.policyDescription}</p>
              <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-700/60 flex items-center justify-between font-mono font-bold">
                <span>환불 예정액:</span>
                <span className="text-sm">{cancelPolicy.refundAmount.toLocaleString()}원</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-600 dark:text-zinc-300">
                취소 사유 (선택)
              </label>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="예: 갑작스러운 야근, 개인 일정"
                className="mt-1 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3.5 py-2 text-xs text-foreground focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsCancelOpen(false)}
                className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-600 dark:text-zinc-300"
              >
                돌아가기
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-xs transition-all"
              >
                예약 취소 확정
              </button>
            </div>
          </div>
        </div>
      )}

      <SiteFooter />
    </div>
  );
}
