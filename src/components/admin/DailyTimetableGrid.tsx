"use client";

import { useState, useMemo } from "react";
import {
  Clock,
  User,
  Plus,
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  Phone,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Tag,
  DollarSign,
  Coffee,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { StatusPill } from "@/components/StatusPill";
import {
  formatPrice,
  statusLabel,
  extractCoreReservationNote,
  type Reservation,
} from "@/lib/demo-data";
import {
  type BlockedSlot,
  type ShopProfile,
  deleteBlockedSlot,
  saveBlockedSlot,
} from "@/lib/shop-store";

interface DailyTimetableGridProps {
  date: string; // "2026-09-30" or "9월 30일"
  onDateChange?: (newDate: string) => void;
  reservations: Reservation[];
  blockedSlots: BlockedSlot[];
  onOpenManualBooking: (time: string) => void;
  onOpenReminderModal: (reservation: Reservation) => void;
  onOpenApprovalModal: (reservation: Reservation) => void;
  shopProfile?: ShopProfile;
}

const TIMETABLE_HOURS = [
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
  "20:30",
];

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function DailyTimetableGrid({
  date,
  onDateChange,
  reservations,
  blockedSlots,
  onOpenManualBooking,
  onOpenReminderModal,
  onOpenApprovalModal,
  shopProfile,
}: DailyTimetableGridProps) {
  // Filter reservations for the active day
  const dayReservations = useMemo(() => {
    return reservations.filter((r) => {
      if (date === "2026-09-30" || date.includes("9월 30일")) {
        return (
          r.date.includes("9월 30일") ||
          r.date.includes("오늘") ||
          r.isoDate === "2026-09-30"
        );
      }
      return r.isoDate === date || r.date.includes(date);
    });
  }, [reservations, date]);

  // Filter blocked slots for the active day
  const dayBlockedSlots = useMemo(() => {
    return blockedSlots.filter((b) => {
      if (date === "2026-09-30" || date.includes("9월 30일")) {
        return (
          b.date.includes("9월 30일") ||
          b.isoDate === "2026-09-30" ||
          !b.isoDate
        );
      }
      return b.isoDate === date || b.date.includes(date);
    });
  }, [blockedSlots, date]);

  // Quick Block Slot Handler
  const handleQuickBlock = (slotTime: string) => {
    const startM = timeToMinutes(slotTime);
    const endM = startM + 60;
    const endH = Math.floor(endM / 60);
    const endMin = endM % 60;
    const endTime = `${String(endH).padStart(2, "0")}:${String(endMin).padStart(2, "0")}`;

    saveBlockedSlot({
      date: "9월 30일",
      isoDate: date.includes("-") ? date : "2026-09-30",
      startTime: slotTime,
      endTime,
      reason: "개인 사정 / 슬롯 차단",
    });
    toast.success(`${slotTime} ~ ${endTime} 시간대가 차단되었습니다.`);
  };

  const handleUnblock = (id: string) => {
    deleteBlockedSlot(id);
    toast.success("차단된 슬롯이 정상 해제되었습니다.");
  };

  // Day total metrics
  const dayTotalRevenue = dayReservations.reduce(
    (acc, r) => acc + (r.price || 50000),
    0,
  );
  const doneCount = dayReservations.filter((r) => r.status === "done").length;
  const reviewCount = dayReservations.filter(
    (r) => r.status === "owner-review",
  ).length;

  const formattedDateLabel = useMemo(() => {
    if (!date) return "2026.09.30 (화)";
    const parts = date.split("-").map(Number);
    if (parts.length === 3 && !isNaN(parts[0])) {
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      const dayNames = ["일", "월", "화", "수", "목", "금", "토"];
      return `${parts[0]}.${String(parts[1]).padStart(2, "0")}.${String(parts[2]).padStart(2, "0")} (${dayNames[d.getDay()]})`;
    }
    return date;
  }, [date]);

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xs overflow-hidden">
      {/* 1. Timetable Top Bar */}
      <div className="p-3.5 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-900/50">
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <div className="flex items-center gap-1.5">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="text-sm sm:text-base font-extrabold text-[#111111] dark:text-white flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-emerald-600" />
              당일 세로형 타임테이블
            </h3>
          </div>
          <span className="text-xs font-bold text-zinc-600 dark:text-zinc-300 bg-zinc-200/70 dark:bg-zinc-800 px-2.5 py-1 rounded-lg">
            {formattedDateLabel}
          </span>
        </div>

        {/* Day Stats & Action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="flex items-center justify-between sm:justify-start gap-2 text-xs font-semibold mr-1 flex-wrap">
            <span className="text-zinc-500">
              확정: <strong className="text-foreground">{doneCount}건</strong>
            </span>
            {reviewCount > 0 && (
              <span className="text-amber-600 font-bold">
                확인필요: {reviewCount}건
              </span>
            )}
            <span className="text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
              매출: {formatPrice(dayTotalRevenue)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOpenManualBooking("14:00")}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-3.5 py-2 sm:py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer min-h-[38px] sm:min-h-0"
          >
            <Phone className="h-3.5 w-3.5" />
            <span>+ 전화/방문 수기 등록</span>
          </button>
        </div>
      </div>

      {/* 2. Vertical Time Grid Slots */}
      <div className="p-3 sm:p-5 divide-y divide-zinc-100 dark:divide-zinc-800/80">
        {TIMETABLE_HOURS.map((slotTime) => {
          const slotMinutes = timeToMinutes(slotTime);

          // Find if there is a reservation starting at this slot
          const reservationAtSlot = dayReservations.find(
            (r) => r.time === slotTime,
          );

          // Find if this slot falls within an ongoing reservation
          const ongoingReservation = dayReservations.find((r) => {
            const startM = timeToMinutes(r.time);
            const durationM = parseInt(
              (r.duration || "60").replace(/[^0-9]/g, ""),
              10,
            ) || 60;
            return slotMinutes > startM && slotMinutes < startM + durationM;
          });

          // Find if blocked by owner
          const blockedSlot = dayBlockedSlots.find((b) => {
            const bStart = timeToMinutes(b.startTime);
            const bEnd = timeToMinutes(b.endTime);
            return slotMinutes >= bStart && slotMinutes < bEnd;
          });

          // Break time check
          const isBreakTime =
            shopProfile?.breakTimeEnabled !== false &&
            slotMinutes >= timeToMinutes(shopProfile?.breakTimeStart || "13:00") &&
            slotMinutes < timeToMinutes(shopProfile?.breakTimeEnd || "14:00");

          return (
            <div
              key={slotTime}
              className="py-2.5 flex items-start gap-3 sm:gap-4 group hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 transition-colors rounded-xl px-2"
            >
              {/* Left Time Column */}
              <div className="w-14 sm:w-16 shrink-0 pt-1 text-right">
                <span
                  className={`text-xs font-bold font-mono ${
                    slotTime.endsWith(":00")
                      ? "text-zinc-900 dark:text-zinc-100 text-[0.8125rem]"
                      : "text-zinc-400 dark:text-zinc-500"
                  }`}
                >
                  {slotTime}
                </span>
              </div>

              {/* Right Content Area */}
              <div className="flex-1 min-w-0">
                {/* Case 1: Reservation Starts at this slot */}
                {reservationAtSlot ? (
                  <div
                    className={`rounded-2xl border p-3.5 sm:p-4 space-y-2.5 shadow-2xs transition-all ${
                      reservationAtSlot.status === "owner-review"
                        ? "border-amber-400 bg-amber-50/40 dark:bg-amber-950/20 ring-1 ring-amber-400/30"
                        : reservationAtSlot.status === "done"
                          ? "border-emerald-500/50 bg-emerald-50/20 dark:bg-emerald-950/20"
                          : "border-blue-300 dark:border-blue-900/60 bg-blue-50/20 dark:bg-blue-950/20"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-[#111111] dark:text-white flex items-center gap-1.5">
                          <User className="h-4 w-4 text-emerald-600 shrink-0" />
                          {reservationAtSlot.customer} 고객님
                        </span>
                        <StatusPill status={reservationAtSlot.status} />

                        {reservationAtSlot.tags?.map((t) => (
                          <span
                            key={t}
                            className="text-[0.625rem] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatPrice(reservationAtSlot.price)}
                        </span>
                        <span className="text-[0.6875rem] font-semibold text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                          {reservationAtSlot.duration || "60분"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {reservationAtSlot.menu}
                        {reservationAtSlot.soakOff &&
                          ` (${reservationAtSlot.soakOff})`}
                      </span>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1.5">
                        {reservationAtSlot.note && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenApprovalModal(reservationAtSlot)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[0.6875rem] font-bold shadow-2xs transition-colors cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>특이사항 승인</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onOpenReminderModal(reservationAtSlot)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-emerald-500 text-zinc-700 dark:text-zinc-300 text-[0.6875rem] font-semibold transition-colors cursor-pointer"
                        >
                          <Phone className="h-3 w-3 text-emerald-600" />
                          <span>알림톡</span>
                        </button>
                      </div>
                    </div>

                    {reservationAtSlot.note && (
                      <p className="text-[0.6875rem] text-amber-800 dark:text-amber-300 bg-amber-100/60 dark:bg-amber-950/40 p-2 rounded-lg border border-amber-200 dark:border-amber-900/40">
                        💡 메모: {extractCoreReservationNote(reservationAtSlot.note)}
                      </p>
                    )}
                  </div>
                ) : ongoingReservation ? (
                  /* Case 2: Ongoing Treatment (Slot Occupied) */
                  <div className="h-9 rounded-xl border border-dashed border-emerald-300/60 dark:border-emerald-800/40 bg-emerald-50/15 dark:bg-emerald-950/10 px-3 flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500/80 animate-pulse" />
                      {ongoingReservation.customer} 님 시술 진행 중 ({ongoingReservation.menu})
                    </span>
                    <span className="text-[0.6875rem] text-zinc-400">
                      슬롯 점유 중
                    </span>
                  </div>
                ) : blockedSlot ? (
                  /* Case 3: Blocked by Owner */
                  <div className="rounded-xl border border-rose-300 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/20 p-3 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400">
                        <Lock className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <span className="font-bold text-rose-800 dark:text-rose-300">
                          🔒 원장님 스케줄 차단: {blockedSlot.reason}
                        </span>
                        <span className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400 ml-2">
                          ({blockedSlot.startTime} ~ {blockedSlot.endTime})
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUnblock(blockedSlot.id)}
                      className="px-2.5 py-1 rounded-lg border border-rose-300 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-[0.6875rem] font-bold transition-colors cursor-pointer"
                    >
                      차단 해제
                    </button>
                  </div>
                ) : isBreakTime ? (
                  /* Case 4: Break Time */
                  <div className="h-9 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-800/40 px-3 flex items-center justify-between text-xs text-zinc-500">
                    <span className="flex items-center gap-1.5">
                      <Coffee className="h-3.5 w-3.5" />
                      브레이크 타임 (휴식 및 식사 시간)
                    </span>
                    <span className="text-[0.6875rem]">예약 불가</span>
                  </div>
                ) : (
                  /* Case 5: Empty Slot (Available for Booking) - Mobile One-Touch Friendly */
                  <div
                    onClick={() => onOpenManualBooking(slotTime)}
                    className="min-h-[46px] rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/60 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 active:bg-emerald-50/50 dark:active:bg-emerald-950/30 px-3 py-1 flex items-center justify-between text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-all cursor-pointer active:scale-[0.99]"
                    title="터치하여 수기 예약 등록"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="flex h-2 w-2 rounded-full bg-emerald-500/40" />
                      <span className="font-mono text-xs sm:text-[0.6875rem] text-zinc-500 dark:text-zinc-400">
                        예약 가능 빈 슬롯
                      </span>
                    </div>

                    {/* Action buttons (Visible on touch & hover) */}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenManualBooking(slotTime);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs sm:text-[0.6875rem] font-bold shadow-2xs transition-all cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>수기 등록</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickBlock(slotTime);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-zinc-400 active:scale-95 text-zinc-600 dark:text-zinc-400 text-xs sm:text-[0.6875rem] font-semibold transition-all cursor-pointer"
                        title="이 슬롯 1시간 차단"
                      >
                        <Lock className="h-3 w-3" />
                        <span className="hidden sm:inline">차단</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

