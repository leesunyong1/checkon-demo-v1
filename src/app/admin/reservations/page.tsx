"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  List as ListIcon,
  Check,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Filter,
  FileText,
  Clock,
  Bell,
} from "lucide-react";
import { toast } from "sonner";
import { StatusPill } from "@/components/StatusPill";
import { ReservationCalendar } from "@/components/admin/ReservationCalendar";
import { ReminderModal } from "@/components/admin/ReminderModal";
import { SpecialRequestApprovalModal } from "@/components/admin/SpecialRequestApprovalModal";
import {
  formatPrice,
  statusLabel,
  todayReservations,
  upcomingReservations,
  getReservationTags,
  getReservationSummary,
  extractCoreReservationNote,
  cleanReservationNoteText,
  getTagCategory,
  getTagBadgeClass,
  type Reservation,
  type ReservationStatus,
} from "@/lib/demo-data";
import { useAuth } from "@/lib/auth-store";
import {
  getCustomerBookings,
  updateCustomerBooking,
  confirmReservationDeposit,
  cancelCustomerBooking,
  RESERVATIONS_EVENT,
  useShopProfile,
} from "@/lib/shop-store";
import { fetchReservationsFromSupabase, subscribeRealtimeReservations } from "@/lib/supabase-db";
import { playNotificationSound } from "@/lib/notification-sound";

const filters: ("all" | ReservationStatus)[] = [
  "all",
  "coordinated",
  "confirmed",
  "owner-review",
  "ai-coordinating",
  "done",
  "failed",
];

export default function Reservations() {
  const { user, isTesterApproved } = useAuth();
  const { shop } = useShopProfile(user?.uid);
  const isRegistered = !!shop.isRegistered;

  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [filter, setFilter] = useState<"all" | ReservationStatus>("all");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selectedReminderReservation, setSelectedReminderReservation] = useState<Reservation | null>(null);
  const [selectedApprovalReservation, setSelectedApprovalReservation] = useState<Reservation | null>(null);

  // Sync customer reservations: 로컬스토리지 우선 로딩 + Supabase DB & Realtime 실시간 동기화
  useEffect(() => {
    const sync = () => {
      const customerList = getCustomerBookings<Reservation>();
      if (user || isRegistered) {
        setReservations(customerList);
      } else {
        setReservations([...todayReservations, ...upcomingReservations]);
      }
    };
    sync();
    window.addEventListener(RESERVATIONS_EVENT, sync);
    window.addEventListener("storage", sync);

    // 1. Asynchronously fetch from Supabase cloud DB
    if (user || isRegistered) {
      fetchReservationsFromSupabase(isRegistered ? shop.slug : undefined).then((remoteList) => {
        if (remoteList && remoteList.length > 0) {
          setReservations((prev) => {
            const ids = new Set(prev.map((r) => r.id));
            const merged = [...prev];
            for (const r of remoteList) {
              if (!ids.has(r.id)) {
                merged.unshift(r);
                ids.add(r.id);
              }
            }
            return merged;
          });
        }
      });
    }

    // 2. Realtime WebSocket listener
    const unsubscribeRealtime = subscribeRealtimeReservations({
      shopSlug: isRegistered ? shop.slug : undefined,
      onInsert: (newRes) => {
        playNotificationSound();
        toast.info(`🔔 새 고객 예약 실시간 접수! (${newRes.customer} 님)`, {
          description: `${newRes.date} ${newRes.time} · ${newRes.menu}`,
        });
        setReservations((prev) => [newRes, ...prev.filter((r) => r.id !== newRes.id)]);
      },
      onUpdate: (updatedRes) => {
        setReservations((prev) => prev.map((r) => (r.id === updatedRes.id ? updatedRes : r)));
      },
      onDelete: (deletedId) => {
        setReservations((prev) => prev.filter((r) => r.id !== deletedId));
      },
    });

    return () => {
      window.removeEventListener(RESERVATIONS_EVENT, sync);
      window.removeEventListener("storage", sync);
      unsubscribeRealtime();
    };
  }, [user, isRegistered, shop.slug]);

  // Handle in-place reservation updates (e.g. approve, change status)
  const handleUpdateReservation = (updated: Reservation) => {
    updateCustomerBooking(updated);
    setReservations((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  // [2단계] 원장님 예약금 입금 확인 & 원클릭 최종 확정 핸들러
  const handleConfirmDeposit = (r: Reservation, waived = false) => {
    const res = confirmReservationDeposit(r.id, { waived });
    if (res.success && res.reservation) {
      handleUpdateReservation(res.reservation);
      toast.success(
        waived
          ? `🎉 ${r.customer} 고객님의 예약이 면제 승인되어 최종 확정되었습니다!`
          : `🎉 ${r.customer} 고객님의 예약금(${r.depositAmount || "20,000"}원) 입금이 확인되어 최종 확정되었습니다!`,
        {
          description: `${r.date} ${r.time} · ${r.menu} (고객에게 확정 알림톡 발송 완료)`,
        },
      );
    }
  };

  // [3단계] 원장님 예약 취소 및 슬롯 즉시 반환 핸들러
  const handleCancelReservation = (r: Reservation) => {
    if (
      confirm(
        `정말 ${r.customer} 고객님의 예약을 취소 처리하시겠습니까?\n(${r.date} ${r.time} 슬롯이 즉시 반환되어 다른 고객이 예약할 수 있게 됩니다)`,
      )
    ) {
      const res = cancelCustomerBooking(r.id, {
        reason: "원장님 직접 취소",
        cancelledBy: "owner",
        skipPenalty: true,
      });
      if (res.success && res.reservation) {
        handleUpdateReservation(res.reservation);
        toast.info(`${r.customer} 고객님의 예약이 취소되었습니다. (슬롯 반환 완료)`);
      }
    }
  };

  // Filtered rows for list view
  const rows = filter === "all" ? reservations : reservations.filter((r) => r.status === filter);

  // Compute status counts for filter badges
  const statusCounts = filters.reduce(
    (acc, f) => {
      acc[f] =
        f === "all" ? reservations.length : reservations.filter((r) => r.status === f).length;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header with View Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-zinc-100">
            예약 관리
          </h1>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-zinc-400">
            조율 단계에 따라 상태가 구분됩니다. 캘린더와 목록으로 손쉽게 일정을 확인하세요.
          </p>
        </div>

        {/* View Switcher: Calendar vs List */}
        <div className="flex items-center rounded-xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-1 shadow-2xs self-start">
          <button
            type="button"
            onClick={() => setViewMode("calendar")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer ${
              viewMode === "calendar"
                ? "bg-[#111111] dark:bg-white text-white dark:text-zinc-900 shadow-xs"
                : "text-[#6B7280] dark:text-zinc-400 hover:text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
            }`}
          >
            <CalendarIcon className="h-3.5 w-3.5" />
            <span>캘린더 뷰</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer ${
              viewMode === "list"
                ? "bg-[#111111] dark:bg-white text-white dark:text-zinc-900 shadow-xs"
                : "text-[#6B7280] dark:text-zinc-400 hover:text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
            }`}
          >
            <ListIcon className="h-3.5 w-3.5" />
            <span>목록 뷰</span>
          </button>
        </div>
      </div>

      {/* Unregistered State Notice Banner (체험 모드 전용) */}
      {!isRegistered && !user && (
        <div className="relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    체크온 체험 예시
                  </span>
                  <span className="text-[0.6875rem] rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 font-semibold text-zinc-600 dark:text-zinc-400">
                    예시 예약 데이터 표시 중
                  </span>
                </div>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5 leading-relaxed">
                  현재는 화면 둘러보기를 위한 예시 예약 데이터입니다. 테스터 승인 후 내 매장을
                  등록하시면 대표님 매장의 실제 고객 예약만 실시간으로 표시됩니다.
                </p>
              </div>
            </div>
            {isTesterApproved && (
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/register-shop"
                  className="rounded-xl bg-[#111111] dark:bg-white text-white dark:text-zinc-900 px-3.5 py-2 text-xs font-bold shadow-xs hover:scale-[1.02] active:scale-95 transition-all"
                >
                  내 매장 등록하기 →
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filter Pill Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[#6B7280] dark:text-zinc-400 mr-1 flex items-center gap-1">
          <Filter className="h-3 w-3" />
          상태 필터:
        </span>
        {filters.map((f) => {
          const isActive = filter === f;
          const count = statusCounts[f] ?? 0;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`h-8.5 rounded-full px-3.5 text-xs font-semibold transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] cursor-pointer inline-flex items-center gap-1.5 ${
                isActive
                  ? "bg-[#111111] dark:bg-emerald-500 text-white dark:text-zinc-950 hover:bg-zinc-900 dark:hover:bg-emerald-400 shadow-xs"
                  : "border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 text-[#4B5563] dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-500 hover:text-[#111111] dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-zinc-800"
              }`}
            >
              <span>{f === "all" ? "전체" : statusLabel[f]}</span>
              <span
                className={`text-[0.6875rem] px-1.5 py-0.2 rounded-full tabular-nums ${
                  isActive
                    ? "bg-white/20 dark:bg-zinc-900/30 text-white dark:text-zinc-950 font-bold"
                    : "bg-zinc-100 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main View: Calendar or List */}
      {viewMode === "calendar" ? (
        <ReservationCalendar
          reservations={reservations}
          onUpdateReservation={handleUpdateReservation}
          filterStatus={filter}
          onFilterChange={setFilter}
        />
      ) : (
        /* Reservation List Card */
        <div className="space-y-3">
          {rows.map((r) => {
            const isConfirmed = r.status === "confirmed";
            const isCoordinated = r.status === "coordinated";
            const isReview = r.status === "owner-review";
            const isCoordinating = r.status === "ai-coordinating";
            const isDone = r.status === "done";
            const isDepositPending =
              (r.status === "coordinated" || !r.depositStatus || r.depositStatus === "pending") &&
              !isDone &&
              r.status !== "failed";
            const tags = getReservationTags(r);

            return (
              <div
                key={r.id}
                className={`relative overflow-hidden rounded-2xl border transition-all duration-200 ${
                  isReview
                    ? "border-amber-300 dark:border-amber-700/80 bg-gradient-to-r from-amber-500/[0.08] via-amber-500/[0.02] to-transparent bg-white dark:bg-[#121215] shadow-xs ring-1 ring-amber-400/30"
                    : isConfirmed
                      ? "border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#121215] shadow-xs ring-1 ring-emerald-500/20"
                      : "border-border/80 dark:border-zinc-800 bg-white dark:bg-[#121215] hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-xs"
                }`}
              >
                {/* Left Vertical Status Stripe */}
                <div
                  className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                    isReview
                      ? "bg-rose-500"
                      : isConfirmed
                        ? "bg-emerald-500"
                        : isCoordinated
                          ? "bg-amber-500"
                          : isDone
                            ? "bg-zinc-400"
                            : "bg-blue-500"
                  }`}
                />

                <div className="p-4 sm:p-5 pl-5 sm:pl-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Left: Date + Time Anchor + Main Details */}
                    <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                      {/* Date & Time Block */}
                      <div className="flex flex-col items-center justify-center min-w-[76px] sm:min-w-[84px] py-2 px-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 text-center shrink-0">
                        <span className="text-[0.6875rem] font-bold text-subtle font-mono">
                          {r.date}
                        </span>
                        <span className="text-base sm:text-lg font-black font-mono tracking-tight text-foreground tabular-nums my-0.5">
                          {r.time}
                        </span>
                        <span className="text-[0.625rem] font-semibold text-subtle flex items-center gap-0.5">
                          <Clock className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>{r.duration || "60분"}</span>
                        </span>
                      </div>

                      {/* Customer & Treatment Info Hierarchy */}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base font-extrabold text-foreground">
                            {r.customer} 님
                          </span>

                          {/* Customer CRM Tier & Visit Count Badge */}
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.6875rem] font-bold border ${
                              (r.customerTier || "new") === "vip"
                                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                                : (r.customerTier || "new") === "regular"
                                  ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                                  : (r.customerTier || "new") === "warning"
                                    ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800"
                                    : (r.customerTier || "new") === "blacklisted"
                                      ? "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800"
                                      : "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
                            }`}
                          >
                            {(r.customerTier || "new") === "vip"
                              ? "⭐ 단골 VIP"
                              : (r.customerTier || "new") === "regular"
                                ? "단골"
                                : (r.customerTier || "new") === "warning"
                                  ? "⚠️ 주의 고객"
                                  : (r.customerTier || "new") === "blacklisted"
                                    ? "🚨 블랙리스트"
                                    : "신규 (NEW)"}
                            <span className="opacity-75 font-normal">
                              · 방문 {r.customerVisitCount || 1}회차
                            </span>
                          </span>

                          {/* Deposit Status Pill (2단계) */}
                          {r.depositStatus === "paid" ? (
                            <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.6875rem] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                              💰 예약금 확인완료
                            </span>
                          ) : r.depositStatus === "waived" ? (
                            <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.6875rem] font-bold bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                              예약금 면제
                            </span>
                          ) : isDepositPending ? (
                            <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.6875rem] font-bold bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800 animate-pulse">
                              💰 예약금({r.depositAmount || "20,000"}원) 입금대기
                            </span>
                          ) : null}

                          {r.customerPhone && (
                            <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800 px-1.5 py-0.5 rounded border border-zinc-200/60 dark:border-zinc-700/60">
                              {r.customerPhone}
                            </span>
                          )}

                          <Link
                            href={`/admin/customers?search=${encodeURIComponent(r.customer)}`}
                            className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
                            title="고객 특이사항 및 히스토리"
                          >
                            <span>고객 카드</span>
                          </Link>

                          {/* Clean Core Hashtags as crisp badges */}
                          {tags.slice(0, 3).map((t, idx) => {
                            const category = getTagCategory(t);
                            const badgeClass = getTagBadgeClass(category);
                            return (
                              <span
                                key={idx}
                                className={`text-[0.6875rem] font-semibold px-2 py-0.5 rounded-md border ${badgeClass}`}
                              >
                                #{t}
                              </span>
                            );
                          })}
                        </div>

                        {/* Treatment summary */}
                        <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200 truncate flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>{getReservationSummary(r)}</span>
                        </p>
                      </div>
                    </div>

                    {/* Right: Price & Status & Fast Action Button */}
                    <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2.5 md:pt-0 border-t md:border-t-0 border-zinc-100 dark:border-zinc-800/80">
                      <div className="text-left md:text-right">
                        <p className="text-base sm:text-lg font-black text-foreground tabular-nums">
                          {formatPrice(r.price)}
                        </p>
                        <div className="mt-0.5 flex md:justify-end">
                          <StatusPill status={r.status} />
                        </div>
                      </div>

                      {/* [2단계 액션] 원장님 예약금 입금 확인 & 최종 확정 원클릭 버튼 */}
                      {isDepositPending && (
                        <div className="flex items-center gap-1.5 pl-2">
                          <button
                            type="button"
                            onClick={() => handleConfirmDeposit(r, false)}
                            className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-3 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                            title="계좌 입금 확인 후 예약 최종 확정"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>💰 입금 확인 & 확정</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmDeposit(r, true)}
                            className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-300 px-2.5 py-1.5 text-xs font-semibold cursor-pointer active:scale-95"
                            title="단골/지인 예약금 면제 후 확정"
                          >
                            <span>면제 확정</span>
                          </button>
                        </div>
                      )}

                      {isConfirmed && (
                        <div className="flex items-center gap-2 pl-2">
                          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <Check className="h-3.5 w-3.5" />
                            최종 확정
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const updated: Reservation = {
                                ...r,
                                status: "done",
                                note: r.note ? `${r.note} (시술 완료)` : "시술 완료",
                              };
                              handleUpdateReservation(updated);
                              toast.success(`${r.customer} 고객님의 시술이 완료 처리되었습니다.`);
                            }}
                            className="text-[0.6875rem] font-bold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2 py-1 rounded-lg cursor-pointer"
                          >
                            시술 완료
                          </button>
                        </div>
                      )}

                      {/* [7단계 액션] 체크온 특이사항 분석 & 스마트 승인 파이프라인 버튼 */}
                      {(isReview || !!extractCoreReservationNote(r.note)) &&
                        r.status !== "done" &&
                        r.status !== "failed" && (
                          <div className="pl-2">
                            <button
                              type="button"
                              onClick={() => setSelectedApprovalReservation(r)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-3.5 py-2 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                              title="체크온 특이사항 분석 및 시간/요금 스마트 승인"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>⚡ 특이사항 승인</span>
                            </button>
                          </div>
                        )}

                      {isReview && !extractCoreReservationNote(r.note) && (
                        <div className="pl-2">
                          <button
                            type="button"
                            onClick={() => {
                              const updated: Reservation = {
                                ...r,
                                status: "confirmed",
                                depositStatus: "paid",
                                note: r.note ? `${r.note} (원장 승인 완료)` : "원장 승인 완료",
                              };
                              handleUpdateReservation(updated);
                              toast.success(`${r.customer} 고객님의 예약이 확정되었습니다.`);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>예약 승인</span>
                          </button>
                        </div>
                      )}

                      {/* [5단계 액션] 노쇼 방지 알림톡/리마인더 시뮬레이터 버튼 */}
                      {r.status !== "failed" && (
                        <div className="pl-1">
                          <button
                            type="button"
                            onClick={() => setSelectedReminderReservation(r)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 px-2 py-1 text-[0.6875rem] font-bold cursor-pointer transition-all shadow-2xs active:scale-95"
                            title="노쇼 방지 카카오 알림톡/문자 리마인더 발송"
                          >
                            <Bell className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                            <span>알림톡</span>
                          </button>
                        </div>
                      )}

                      {/* [3단계 액션] 예약 취소 & 슬롯 즉시 반환 버튼 */}
                      {r.status !== "failed" && r.status !== "done" && (
                        <div className="pl-1">
                          <button
                            type="button"
                            onClick={() => handleCancelReservation(r)}
                            className="text-[0.6875rem] font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 px-2 py-1 rounded-lg cursor-pointer transition-colors"
                            title="예약 취소 및 슬롯 즉시 반환"
                          >
                            취소
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom Callout Note (특이사항 / 전달사항 메모 - 핵심만 추출) */}
                  {extractCoreReservationNote(r.note) && (
                    <div
                      className={`mt-3 flex items-start justify-between gap-2.5 rounded-xl p-2.5 sm:p-3 text-xs border ${
                        isReview
                          ? "bg-amber-100/70 dark:bg-amber-950/40 border-amber-300/80 dark:border-amber-700/80 text-amber-900 dark:text-amber-100"
                          : "bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0 flex-1 leading-relaxed">
                        <AlertCircle
                          className={`h-4 w-4 shrink-0 mt-0.5 ${isReview ? "text-amber-600 dark:text-amber-400" : "text-zinc-500"}`}
                        />
                        <div>
                          <strong className="font-bold mr-1.5">
                            {isReview ? "확인 필요 사항:" : "고객 요청 / 특이사항:"}
                          </strong>
                          <span>{extractCoreReservationNote(r.note)}</span>
                        </div>
                      </div>
                      {r.status !== "done" && r.status !== "failed" && (
                        <button
                          type="button"
                          onClick={() => setSelectedApprovalReservation(r)}
                          className="shrink-0 text-[10px] font-bold text-amber-800 dark:text-amber-200 bg-amber-200/80 dark:bg-amber-900/80 px-2 py-1 rounded-lg hover:bg-amber-300/80 transition-colors cursor-pointer"
                        >
                          요약 분석보기 →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {rows.length === 0 ? (
            <div className="rounded-2xl border border-border/80 bg-white dark:bg-[#121215] px-6 py-16 text-center space-y-2 text-[#9CA3AF] dark:text-zinc-500">
              <p className="text-sm font-semibold">해당 조건의 예약이 없습니다.</p>
              <p className="text-xs">상단 상태 필터를 '전체'로 변경해보세요.</p>
            </div>
          ) : null}
        </div>
      )}

      {/* [5단계] 노쇼 방지 알림톡 / 문자 리마인더 모달 */}
      <ReminderModal
        isOpen={!!selectedReminderReservation}
        onClose={() => setSelectedReminderReservation(null)}
        reservation={selectedReminderReservation}
      />

      {/* [7단계] 체크온 특이사항 분석 & 승인 파이프라인 모달 */}
      <SpecialRequestApprovalModal
        isOpen={!!selectedApprovalReservation}
        onClose={() => setSelectedApprovalReservation(null)}
        reservation={selectedApprovalReservation}
        onApproveSuccess={(updated) => {
          handleUpdateReservation(updated);
        }}
      />
    </div>
  );
}
