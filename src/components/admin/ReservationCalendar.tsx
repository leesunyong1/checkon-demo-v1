"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Filter,
  Check,
  Tag,
  AlertTriangle,
  Flame,
  FileText,
  Bell,
  Phone,
  Plus,
  ListOrdered,
} from "lucide-react";
import { toast } from "sonner";
import { StatusPill } from "@/components/StatusPill";
import { ReminderModal } from "@/components/admin/ReminderModal";
import { DailyTimetableGrid } from "@/components/admin/DailyTimetableGrid";
import { ManualBookingModal } from "@/components/admin/ManualBookingModal";
import {
  formatPrice,
  statusLabel,
  getReservationIsoDate,
  getReservationSummary,
  extractCoreReservationNote,
  cleanReservationNoteText,
  getReservationTags,
  getTagCategory,
  getTagBadgeClass,
  type Reservation,
  type ReservationStatus,
} from "@/lib/demo-data";
import { getKoreanHoliday, getDayInfo } from "@/lib/holidays";
import {
  confirmReservationDeposit,
  cancelCustomerBooking,
  getBlockedSlots,
  saveBlockedSlot,
  deleteBlockedSlot,
  BLOCKED_SLOTS_EVENT,
  type BlockedSlot,
} from "@/lib/shop-store";

interface ReservationCalendarProps {
  reservations: Reservation[];
  onUpdateReservation?: (updated: Reservation) => void;
  filterStatus?: "all" | ReservationStatus;
  onFilterChange?: (status: "all" | ReservationStatus) => void;
}

const WEEKDAYS = [
  { label: "일", color: "text-rose-500 dark:text-rose-400 font-bold", isWeekend: true },
  { label: "월", color: "text-zinc-600 dark:text-zinc-400", isWeekend: false },
  { label: "화", color: "text-zinc-600 dark:text-zinc-400", isWeekend: false },
  { label: "수", color: "text-zinc-600 dark:text-zinc-400", isWeekend: false },
  { label: "목", color: "text-zinc-600 dark:text-zinc-400", isWeekend: false },
  { label: "금", color: "text-zinc-600 dark:text-zinc-400", isWeekend: false },
  { label: "토", color: "text-blue-500 dark:text-blue-400 font-bold", isWeekend: true },
];

export function ReservationCalendar({
  reservations,
  onUpdateReservation,
  filterStatus = "all",
  onFilterChange,
}: ReservationCalendarProps) {
  // Demo base is September 2026 (Month index 8 in JS Date)
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(8); // 8 = September, 9 = October
  const [selectedDate, setSelectedDate] = useState("2026-09-30");

  // [5단계] 노쇼 방지 알림톡 / 리마인더 모달 대상 예약
  const [selectedReminderReservation, setSelectedReminderReservation] =
    useState<Reservation | null>(null);

  // [신규] 캘린더 뷰 모드 토글: "calendar" (월간 캘린더) vs "timetable" (일일 세로 시간표)
  const [viewMode, setViewMode] = useState<"calendar" | "timetable">("calendar");

  // [신규] 전화/방문 수기 예약 모달 상태
  const [isManualBookingOpen, setIsManualBookingOpen] = useState(false);
  const [manualBookingTime, setManualBookingTime] = useState("14:00");
  const [manualBookingDate, setManualBookingDate] = useState("2026-09-30");

  const handleOpenManualBooking = (targetTime = "14:00") => {
    setManualBookingTime(targetTime);
    setManualBookingDate(selectedDate);
    setIsManualBookingOpen(true);
  };

  // [4단계] 원장님 커스텀 차단 스케줄 상태 및 실시간 동기화
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [isAddBlockOpen, setIsAddBlockOpen] = useState(false);
  const [blockStartTime, setBlockStartTime] = useState("16:00");
  const [blockEndTime, setBlockEndTime] = useState("17:00");
  const [blockReason, setBlockReason] = useState("외출 / 미팅");

  useEffect(() => {
    const sync = () => setBlockedSlots(getBlockedSlots());
    sync();
    window.addEventListener(BLOCKED_SLOTS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(BLOCKED_SLOTS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // 선택된 일자의 차단 슬롯 목록
  const selectedDayBlockedSlots = useMemo(() => {
    return blockedSlots.filter(
      (b) =>
        b.isoDate === selectedDate ||
        (selectedDate.includes("09-30") &&
          (b.date?.includes("09-30") || b.date?.includes("9월 30일"))) ||
        (selectedDate.includes("10-01") &&
          (b.date?.includes("10-01") || b.date?.includes("10월 1일"))),
    );
  }, [blockedSlots, selectedDate]);

  // Navigation handlers
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleGoToToday = () => {
    setCurrentYear(2026);
    setCurrentMonth(8); // September 2026
    setSelectedDate("2026-09-30");
  };

  // Group reservations by isoDate string (YYYY-MM-DD)
  const reservationsByDate = useMemo(() => {
    const map = new Map<string, Reservation[]>();
    for (const r of reservations) {
      const iso = getReservationIsoDate(r, currentYear);
      const list = map.get(iso) || [];
      list.push(r);
      map.set(iso, list);
    }
    // Sort each day's list chronologically by time
    map.forEach((list) => {
      list.sort((a, b) => a.time.localeCompare(b.time));
    });
    return map;
  }, [reservations, currentYear]);

  // Compute month calendar grid cells with holiday & weekend data
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay(); // 0 = Sun
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

    const cells: {
      dateStr: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isPrevMonth: boolean;
      isNextMonth: boolean;
      isToday: boolean;
      isSaturday: boolean;
      isSunday: boolean;
      isWeekend: boolean;
      isHoliday: boolean;
      holidayName: string | null;
    }[] = [];

    // Leading days from previous month
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const mStr = String(prevMonth + 1).padStart(2, "0");
      const dStr = String(day).padStart(2, "0");
      const dateStr = `${prevYear}-${mStr}-${dStr}`;
      const dayInfo = getDayInfo(dateStr);

      cells.push({
        dateStr,
        dayNumber: day,
        isCurrentMonth: false,
        isPrevMonth: true,
        isNextMonth: false,
        isToday: dateStr === "2026-09-30",
        isSaturday: dayInfo.isSaturday,
        isSunday: dayInfo.isSunday,
        isWeekend: dayInfo.isWeekend,
        isHoliday: dayInfo.isHoliday,
        holidayName: dayInfo.holidayName,
      });
    }

    // Days in current month
    for (let day = 1; day <= daysInMonth; day++) {
      const mStr = String(currentMonth + 1).padStart(2, "0");
      const dStr = String(day).padStart(2, "0");
      const dateStr = `${currentYear}-${mStr}-${dStr}`;
      const dayInfo = getDayInfo(dateStr);

      cells.push({
        dateStr,
        dayNumber: day,
        isCurrentMonth: true,
        isPrevMonth: false,
        isNextMonth: false,
        isToday: dateStr === "2026-09-30",
        isSaturday: dayInfo.isSaturday,
        isSunday: dayInfo.isSunday,
        isWeekend: dayInfo.isWeekend,
        isHoliday: dayInfo.isHoliday,
        holidayName: dayInfo.holidayName,
      });
    }

    // Trailing days from next month to make complete 7-day rows
    const totalFilled = cells.length;
    const remaining = totalFilled % 7 === 0 ? 0 : 7 - (totalFilled % 7);
    for (let day = 1; day <= remaining; day++) {
      const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
      const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
      const mStr = String(nextMonth + 1).padStart(2, "0");
      const dStr = String(day).padStart(2, "0");
      const dateStr = `${nextYear}-${mStr}-${dStr}`;
      const dayInfo = getDayInfo(dateStr);

      cells.push({
        dateStr,
        dayNumber: day,
        isCurrentMonth: false,
        isPrevMonth: false,
        isNextMonth: true,
        isToday: dateStr === "2026-09-30",
        isSaturday: dayInfo.isSaturday,
        isSunday: dayInfo.isSunday,
        isWeekend: dayInfo.isWeekend,
        isHoliday: dayInfo.isHoliday,
        holidayName: dayInfo.holidayName,
      });
    }

    return cells;
  }, [currentYear, currentMonth]);

  // Statistics for current month
  const currentMonthStats = useMemo(() => {
    let total = 0;
    let done = 0;
    let ownerReview = 0;
    let coordinated = 0;
    let coordinating = 0;
    let reviewCount = 0;

    const mPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`;
    reservations.forEach((r) => {
      const iso = getReservationIsoDate(r, currentYear);
      if (iso.startsWith(mPrefix)) {
        total++;
        if (r.status === "done") done++;
        else if (r.status === "owner-review") ownerReview++;
        else if (r.status === "coordinated") coordinated++;
        else if (r.status === "ai-coordinating") coordinating++;

        if (r.status === "owner-review" || r.note) {
          reviewCount++;
        }
      }
    });

    return { total, done, ownerReview, coordinated, coordinating, reviewCount };
  }, [reservations, currentYear, currentMonth]);

  // Reservations for currently selected day
  const selectedDayReservations = useMemo(() => {
    const list = reservationsByDate.get(selectedDate) || [];
    if (filterStatus === "all") return list;
    return list.filter((r) => r.status === filterStatus);
  }, [reservationsByDate, selectedDate, filterStatus]);

  // Selected day info
  const selectedDayInfo = useMemo(() => {
    return getDayInfo(selectedDate);
  }, [selectedDate]);

  // Handle one-click reservation approval
  const handleApproveReservation = (r: Reservation) => {
    const updated: Reservation = {
      ...r,
      status: "confirmed",
      depositStatus: "paid",
      note: r.note ? `${r.note} (원장 승인 완료)` : "원장 승인 완료",
    };
    onUpdateReservation?.(updated);
    toast.success(`${r.customer} 고객님의 예약이 확정되었습니다.`, {
      description: `${r.time} · ${getReservationSummary(r)} (${formatPrice(r.price)})`,
    });
  };

  // [2단계] 원장님 예약금 입금 확인 & 원클릭 최종 확정
  const handleConfirmDeposit = (r: Reservation, waived = false) => {
    const res = confirmReservationDeposit(r.id, { waived });
    if (res.success && res.reservation) {
      onUpdateReservation?.(res.reservation);
      toast.success(
        waived
          ? `${r.customer} 고객님의 예약이 면제 승인되어 최종 확정되었습니다.`
          : `${r.customer} 고객님의 예약금(${r.depositAmount || "20,000"}원) 입금이 확인되어 최종 확정되었습니다.`,
        {
          description: `${r.time} · ${getReservationSummary(r)} (고객에게 확정 알림톡 발송 완료)`,
        },
      );
    }
  };

  // [3단계] 원장님 예약 취소 및 슬롯 즉시 반환
  const handleCancelReservation = (r: Reservation) => {
    if (
      confirm(
        `정말 ${r.customer} 고객님의 예약을 취소 처리하시겠습니까?\n(${r.date} ${r.time} 슬롯이 즉시 반환됩니다)`,
      )
    ) {
      const res = cancelCustomerBooking(r.id, {
        reason: "원장님 직접 취소",
        cancelledBy: "owner",
        skipPenalty: true,
      });
      if (res.success && res.reservation) {
        onUpdateReservation?.(res.reservation);
        toast.info(`${r.customer} 고객님의 예약이 취소되었습니다. (슬롯 반환 완료)`);
      }
    }
  };

  // Format date display (e.g. 2026년 9월 30일 (화))
  const formatSelectedDateLabel = (dateStr: string) => {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    const dayNames = ["일", "월", "화", "수", "목", "금", "토"];
    const dayOfWeek = dayNames[dateObj.getDay()];
    return `${y}년 ${m}월 ${d}일 (${dayOfWeek})`;
  };

  return (
    <div className="space-y-6">
      {/* 1. Calendar Header & Month Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:scale-105 active:scale-95 cursor-pointer"
              title="이전 달"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:scale-105 active:scale-95 cursor-pointer"
              title="다음 달"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111111] dark:text-white">
                {currentYear}년 {currentMonth + 1}월
              </h2>
              <button
                type="button"
                onClick={handleGoToToday}
                className="rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-600/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors cursor-pointer"
              >
                오늘 (9.30)
              </button>
            </div>
            <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5 flex items-center gap-2 flex-wrap">
              <span>
                이 달의 총 예약{" "}
                <strong className="font-semibold text-foreground">
                  {currentMonthStats.total}건
                </strong>
              </span>
              {currentMonthStats.ownerReview > 0 && (
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  · 확인 필요 {currentMonthStats.ownerReview}건
                </span>
              )}
            </p>
          </div>
        </div>

        {/* View Mode Switcher & Quick Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          {/* View Mode Toggle: Calendar vs Timetable */}
          <div className="inline-flex rounded-xl bg-zinc-100 dark:bg-zinc-800 p-0.5 border border-zinc-200 dark:border-zinc-700 text-xs font-semibold w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={`flex-1 sm:flex-none justify-center px-3 py-2 sm:py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
                viewMode === "calendar"
                  ? "bg-white dark:bg-zinc-900 text-foreground font-bold shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              <span>월간 달력</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("timetable")}
              className={`flex-1 sm:flex-none justify-center px-3 py-2 sm:py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
                viewMode === "timetable"
                  ? "bg-white dark:bg-zinc-900 text-foreground font-bold shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-emerald-600" />
              <span>일일 시간표</span>
            </button>
          </div>

          {/* Quick Manual Booking Button */}
          <button
            type="button"
            onClick={() => handleOpenManualBooking("14:00")}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-3.5 py-2 sm:py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer min-h-[38px] sm:min-h-0"
          >
            <Phone className="h-3.5 w-3.5" />
            <span>+ 전화/방문 수기 등록</span>
          </button>
        </div>
      </div>

      {viewMode === "timetable" ? (
        /* [신규] 원장님 당일 세로형 타임테이블 뷰 */
        <DailyTimetableGrid
          date={selectedDate}
          onDateChange={setSelectedDate}
          reservations={reservations}
          blockedSlots={blockedSlots}
          onOpenManualBooking={handleOpenManualBooking}
          onOpenReminderModal={(r) => setSelectedReminderReservation(r)}
        />
      ) : (
        /* 기존 2. Main Calendar Grid & Day Details Split View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Full Interactive Calendar Grid (8 cols on lg) */}
          <div className="lg:col-span-8 rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] shadow-2xs">
            {/* Weekday Row: Distinct styling for Sunday(Red) and Saturday(Blue) */}
            <div className="grid grid-cols-7 border-b border-[#E5E7EB] dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/70 text-center py-2.5 text-xs rounded-t-2xl">
              {WEEKDAYS.map((w, idx) => (
                <div key={idx} className={`${w.color} flex items-center justify-center gap-1`}>
                  <span>{w.label}</span>
                  {w.label === "토" && (
                    <span className="hidden sm:inline-block text-[0.625rem] text-blue-500/80 font-normal">
                      (주말)
                    </span>
                  )}
                  {w.label === "일" && (
                    <span className="hidden sm:inline-block text-[0.625rem] text-rose-500/80 font-normal">
                      (휴일)
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Month Days Grid */}
            <div className="grid grid-cols-7 divide-x divide-y divide-[#E5E7EB]/60 dark:divide-zinc-800/80">
              {calendarCells.map((cell, cellIdx) => {
                const allDayList = reservationsByDate.get(cell.dateStr) || [];
                const dayList =
                  filterStatus === "all"
                    ? allDayList
                    : allDayList.filter((r) => r.status === filterStatus);

                const isSelected = selectedDate === cell.dateStr;
                const hasReview = allDayList.some((r) => r.status === "owner-review");
                const hasNote = allDayList.some((r) => !!r.note);

                // [4단계] 해당 일자의 차단 슬롯 목록
                const cellBlocked = blockedSlots.filter(
                  (b) =>
                    b.isoDate === cell.dateStr ||
                    (cell.dateStr.includes("09-30") &&
                      (b.date?.includes("09-30") || b.date?.includes("9월 30일"))) ||
                    (cell.dateStr.includes("10-01") &&
                      (b.date?.includes("10-01") || b.date?.includes("10월 1일"))),
                );

                // Smart popover position based on row and column (맨 위쪽 가려짐/잘림 완전 방지)
                const rowIndex = Math.floor(cellIdx / 7);
                const colIndex = cellIdx % 7;
                const isTopRows = rowIndex <= 1;
                const verticalPos = isTopRows ? "top-full mt-1.5" : "bottom-full mb-1.5";
                let horizontalPos = "left-1/2 -translate-x-1/2";
                if (colIndex <= 1) {
                  horizontalPos = "left-0";
                } else if (colIndex >= 5) {
                  horizontalPos = "right-0";
                }

                // Background tint based on Holiday / Weekend / Weekday
                let cellBgClass =
                  "bg-white dark:bg-[#121215] text-foreground hover:bg-zinc-50 dark:hover:bg-zinc-800/40";
                if (!cell.isCurrentMonth) {
                  cellBgClass =
                    "bg-zinc-50/40 dark:bg-zinc-950/30 text-zinc-400 dark:text-zinc-600 opacity-55";
                } else if (cell.isHoliday || cell.isSunday) {
                  // Red / Rose tint for Sunday & Holidays
                  cellBgClass =
                    "bg-rose-500/[0.035] dark:bg-rose-500/[0.06] hover:bg-rose-500/[0.07] text-foreground";
                } else if (cell.isSaturday) {
                  // Blue tint for Saturday
                  cellBgClass =
                    "bg-blue-500/[0.035] dark:bg-blue-500/[0.06] hover:bg-blue-500/[0.07] text-foreground";
                }

                // Selected ring highlight
                const selectedClass = isSelected
                  ? "ring-2 ring-[#10B981] bg-emerald-500/[0.06] dark:bg-emerald-500/[0.12] z-10 shadow-xs"
                  : "";

                // Date number text styling
                let dayNumberColor = "text-zinc-700 dark:text-zinc-300 group-hover:text-foreground";
                if (cell.isCurrentMonth) {
                  if (cell.isHoliday || cell.isSunday) {
                    dayNumberColor = "text-rose-600 dark:text-rose-400 font-extrabold";
                  } else if (cell.isSaturday) {
                    dayNumberColor = "text-blue-600 dark:text-blue-400 font-extrabold";
                  }
                }

                return (
                  <div
                    key={cell.dateStr}
                    onClick={() => setSelectedDate(cell.dateStr)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setSelectedDate(cell.dateStr);
                    }}
                    className={`group relative min-h-[96px] sm:min-h-[110px] p-1.5 sm:p-2 transition-all duration-150 cursor-pointer select-none flex flex-col justify-between hover:z-40 ${cellBgClass} ${selectedClass}`}
                  >
                    {/* Top Bar of Day Cell: Day Number, Holiday Label, and Reservation Count */}
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1 overflow-hidden">
                          <span
                            className={`inline-flex items-center justify-center text-xs font-bold transition-all ${
                              cell.isToday
                                ? "h-6 px-2 rounded-full bg-[#10B981] text-white font-bold shadow-xs"
                                : isSelected
                                  ? "h-6 w-6 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-bold"
                                  : `h-6 w-6 rounded-full ${dayNumberColor}`
                            }`}
                          >
                            {cell.dayNumber}
                          </span>

                          {/* Public Holiday Badge (휴무일/공휴일명: 개천절, 추석 등) */}
                          {cell.isHoliday && cell.holidayName && (
                            <span
                              className="inline-block truncate text-[0.6875rem] font-extrabold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/70 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-900/60 leading-none shrink-0"
                              title={cell.holidayName}
                            >
                              {cell.holidayName}
                            </span>
                          )}

                          {/* Saturday Mini Badge */}
                          {cell.isSaturday && !cell.isHoliday && cell.isCurrentMonth && (
                            <span className="hidden xl:inline-block text-[0.625rem] font-semibold text-blue-600 dark:text-blue-400 bg-blue-100/70 dark:bg-blue-950/60 px-1 py-0.5 rounded leading-none">
                              토
                            </span>
                          )}
                        </div>

                        {/* Right top badges: Blocked, Count & Special Note Alert */}
                        <div className="flex items-center gap-1 shrink-0">
                          {cellBlocked.length > 0 && (
                            <span
                              className="inline-flex items-center text-[0.625rem] font-bold px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200"
                              title={`${cellBlocked.length}개 시간대 원장님 차단`}
                            >
                              🔒{cellBlocked.length}
                            </span>
                          )}

                          {hasReview && (
                            <span
                              className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400 text-[0.625rem] font-bold"
                              title="확인필요 예약 존재"
                            >
                              !
                            </span>
                          )}

                          {allDayList.length > 0 && (
                            <span
                              className={`text-[0.6875rem] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                                hasReview
                                  ? "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 ring-1 ring-amber-500/30 font-extrabold"
                                  : isSelected
                                    ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400"
                                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                              }`}
                            >
                              {allDayList.length}건
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Reservation & Block Chips in Cell */}
                      <div className="mt-1.5 space-y-1 overflow-hidden">
                        {/* 차단된 시간대 칩 */}
                        {cellBlocked.slice(0, 1).map((b) => (
                          <div
                            key={b.id}
                            className="rounded px-1.5 py-0.5 text-xs font-semibold leading-tight flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-300 border border-dashed border-zinc-300 dark:border-zinc-700 truncate"
                            title={`[차단] ${b.startTime}~${b.endTime} (${b.reason})`}
                          >
                            <span className="text-[10px]">🔒</span>
                            <span className="tabular-nums font-bold text-[0.6875rem] text-zinc-800 dark:text-zinc-200">
                              {b.startTime}
                            </span>
                            <span className="truncate text-[0.6875rem] text-zinc-500 dark:text-zinc-400">
                              {b.reason}
                            </span>
                          </div>
                        ))}

                        {dayList.slice(0, cellBlocked.length > 0 ? 1 : 2).map((r) => {
                          const isReview = r.status === "owner-review";
                          const isCoordinating = r.status === "ai-coordinating";
                          const isDone = r.status === "done";

                          return (
                            <div
                              key={r.id}
                              className={`rounded px-1.5 py-0.5 text-xs font-medium leading-tight flex items-center gap-1.5 transition-all overflow-hidden ${
                                isReview
                                  ? "bg-amber-100/95 dark:bg-amber-950/80 text-amber-900 dark:text-amber-100 border border-amber-300 dark:border-amber-800 font-semibold"
                                  : isCoordinating
                                    ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900"
                                    : isDone
                                      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900"
                                      : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                              }`}
                              title={`${r.time} ${r.customer} · ${getReservationSummary(r)}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                  isReview
                                    ? "bg-amber-500"
                                    : isCoordinating
                                      ? "bg-blue-500"
                                      : isDone
                                        ? "bg-emerald-500"
                                        : "bg-zinc-400"
                                }`}
                              />
                              <span className="tabular-nums font-bold shrink-0 text-foreground text-[0.6875rem]">
                                {r.time}
                              </span>
                              <span className="truncate font-semibold text-foreground text-[0.6875rem]">
                                {r.customer}
                              </span>
                            </div>
                          );
                        })}

                        {dayList.length > (cellBlocked.length > 0 ? 1 : 2) && (
                          <p className="text-[0.625rem] font-medium text-[#6B7280] dark:text-zinc-400 pl-1">
                            +{dayList.length - (cellBlocked.length > 0 ? 1 : 2)}건 더보기
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Hover Quick Preview Popover */}
                    {(allDayList.length > 0 || cellBlocked.length > 0) && (
                      <div
                        className={`absolute ${horizontalPos} ${verticalPos} hidden md:group-hover:flex flex-col z-50 w-72 p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white/98 dark:bg-zinc-900/98 shadow-2xl backdrop-blur-md pointer-events-none transition-all duration-150 animate-in fade-in zoom-in-95`}
                      >
                        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-1.5 mb-1.5 text-xs font-bold text-foreground">
                          <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <CalendarIcon className="h-3 w-3" />
                            {cell.dateStr}
                          </span>
                          <div className="flex items-center gap-1.5 text-[0.6875rem]">
                            {cellBlocked.length > 0 && (
                              <span className="font-bold text-amber-600 dark:text-amber-400">
                                🔒 {cellBlocked.length}건 차단
                              </span>
                            )}
                            <span className="font-semibold text-zinc-500">
                              총 {allDayList.length}건 예약
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5 max-h-56 overflow-y-auto text-[0.6875rem]">
                          {/* 차단 스케줄 미리보기 */}
                          {cellBlocked.map((b) => (
                            <div
                              key={b.id}
                              className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 flex items-center justify-between font-semibold"
                            >
                              <span className="flex items-center gap-1 text-zinc-800 dark:text-zinc-200">
                                <span>🔒</span>
                                <span className="font-mono">
                                  {b.startTime}~{b.endTime}
                                </span>
                              </span>
                              <span className="text-zinc-500 text-[11px] font-medium">
                                [{b.reason}]
                              </span>
                            </div>
                          ))}

                          {allDayList.map((r) => {
                            const tags = getReservationTags(r);
                            return (
                              <div
                                key={r.id}
                                className="p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800 space-y-1.5"
                              >
                                <div className="flex items-center justify-between font-bold text-foreground">
                                  <span>
                                    {r.time} · {r.customer}
                                  </span>
                                  <span className="text-[0.6875rem] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                    {formatPrice(r.price)}
                                  </span>
                                </div>
                                {/* Reservation Content Summary */}
                                <div className="text-[0.6875rem] font-semibold text-foreground bg-white dark:bg-zinc-900 p-1.5 rounded border border-zinc-200/60 dark:border-zinc-700/60 flex items-center gap-1">
                                  <FileText className="h-3 w-3 text-emerald-500 shrink-0" />
                                  <span className="truncate">{getReservationSummary(r)}</span>
                                </div>
                                {/* Hashtags in Popover (최대 3개) */}
                                {tags.slice(0, 3).length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1">
                                    {tags.slice(0, 3).map((t, idx) => (
                                      <span
                                        key={idx}
                                        className={`text-[0.5625rem] font-semibold px-1.5 py-0.2 rounded border ${getTagBadgeClass(getTagCategory(t))}`}
                                      >
                                        #{t}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {extractCoreReservationNote(r.note) && (
                                  <p className="text-[0.625rem] text-amber-600 dark:text-amber-400 font-medium">
                                    📌 {extractCoreReservationNote(r.note)}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-1.5 pt-1 border-t border-zinc-100 dark:border-zinc-800 text-[0.625rem] text-zinc-400 text-center">
                          클릭하여 우측 상세 패널에서 예약 내용 요약 및 일정 관리
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Day Timeline & Detail Inspector (4 cols on lg) */}
          <div className="lg:col-span-4 rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 shadow-2xs flex flex-col justify-between">
            <div className="space-y-4">
              {/* Inspector Header with Holiday & Weekend Badges */}
              <div className="border-b border-[#E5E7EB] dark:border-zinc-800 pb-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <CalendarIcon className="h-3.5 w-3.5" />
                    일별 예약 상세
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddBlockOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      <span>🔒 {isAddBlockOpen ? "차단 폼 닫기" : "+ 시간대 차단"}</span>
                    </button>
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-bold text-foreground tabular-nums">
                      {selectedDayReservations.length}건
                    </span>
                  </div>
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-lg font-bold text-[#111111] dark:text-white">
                    {formatSelectedDateLabel(selectedDate)}
                  </h3>

                  {/* Badges for Holidays / Weekends */}
                  <div className="flex items-center gap-1.5">
                    {selectedDayInfo.isHoliday && selectedDayInfo.holidayName && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-800 px-2 py-0.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                        <Flame className="h-3 w-3 text-rose-600" />
                        {selectedDayInfo.holidayName}
                      </span>
                    )}
                    {selectedDayInfo.isSaturday && !selectedDayInfo.isHoliday && (
                      <span className="rounded-md bg-blue-100 dark:bg-blue-950/70 border border-blue-300 dark:border-blue-800 px-2 py-0.5 text-xs font-bold text-blue-700 dark:text-blue-300">
                        토요일 주말
                      </span>
                    )}
                    {selectedDayInfo.isSunday && !selectedDayInfo.isHoliday && (
                      <span className="rounded-md bg-rose-100 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-800 px-2 py-0.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                        일요일 주말
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* [4단계] 원장님 커스텀 스케줄 차단 추가 폼 */}
              {isAddBlockOpen && (
                <div className="rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 p-3.5 space-y-3 animate-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                      🔒 원장님 스케줄 차단 설정
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddBlockOpen(false)}
                      className="text-zinc-400 hover:text-zinc-600 text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Reason Presets */}
                  <div className="space-y-1">
                    <span className="text-[10px] text-zinc-500 font-semibold block">사유 선택</span>
                    <div className="flex flex-wrap gap-1">
                      {[
                        "외출 / 미팅",
                        "병원 진료",
                        "개인 사정",
                        "재료 구매",
                        "세미나 / 교육",
                        "조기 마감",
                      ].map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setBlockReason(reason)}
                          className={`text-[0.625rem] px-2 py-1 rounded-md font-bold transition-all cursor-pointer ${
                            blockReason === reason
                              ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-2xs"
                              : "bg-white dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100"
                          }`}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time Selection */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-zinc-500 font-semibold block mb-0.5">
                        시작 시간
                      </span>
                      <select
                        value={blockStartTime}
                        onChange={(e) => setBlockStartTime(e.target.value)}
                        className="w-full h-8 px-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-900 dark:text-white cursor-pointer"
                      >
                        {[
                          "10:00",
                          "10:30",
                          "11:00",
                          "11:30",
                          "12:00",
                          "12:30",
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
                        ].map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 font-semibold block mb-0.5">
                        종료 시간
                      </span>
                      <select
                        value={blockEndTime}
                        onChange={(e) => setBlockEndTime(e.target.value)}
                        className="w-full h-8 px-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-900 dark:text-white cursor-pointer"
                      >
                        {[
                          "10:30",
                          "11:00",
                          "11:30",
                          "12:00",
                          "12:30",
                          "13:00",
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
                        ].map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      saveBlockedSlot({
                        date: formatSelectedDateLabel(selectedDate),
                        isoDate: selectedDate,
                        startTime: blockStartTime,
                        endTime: blockEndTime,
                        reason: blockReason || "개인 일정",
                      });
                      setIsAddBlockOpen(false);
                      toast.success(
                        `🔒 [${blockStartTime} ~ ${blockEndTime}] 시간대가 차단되었습니다.`,
                        {
                          description: "고객 예약창에서 해당 슬롯이 즉시 마감되었습니다.",
                        },
                      );
                    }}
                    className="w-full py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-bold text-xs shadow-xs hover:bg-black transition-all cursor-pointer active:scale-95"
                  >
                    🔒 이 시간대 예약 차단 적용
                  </button>
                </div>
              )}

              {/* [4단계] 해당 날짜에 차단된 시간대 카드 목록 */}
              {selectedDayBlockedSlots.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                    차단된 시간대 ({selectedDayBlockedSlots.length}건)
                  </span>
                  {selectedDayBlockedSlots.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100/80 dark:bg-zinc-800/80 p-2.5 flex items-center justify-between text-xs animate-in fade-in"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-amber-500 font-bold shrink-0">🔒</span>
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-zinc-900 dark:text-white">
                            {b.startTime} ~ {b.endTime}
                          </span>
                          <span className="ml-1.5 font-semibold text-[11px] text-zinc-600 dark:text-zinc-300">
                            [{b.reason}]
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          deleteBlockedSlot(b.id);
                          toast.info(
                            `[${b.startTime} ~ ${b.endTime}] 차단이 해제되었습니다. (슬롯 오픈 완료)`,
                          );
                        }}
                        className="text-[0.625rem] font-bold text-rose-600 dark:text-rose-400 hover:underline px-2 py-1 rounded bg-white dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 cursor-pointer shrink-0"
                      >
                        차단 해제
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* List of Reservations on Selected Date */}
              <div className="space-y-3.5 max-h-[540px] overflow-y-auto pr-1">
                {selectedDayReservations.map((r) => {
                  const isConfirmed = r.status === "confirmed";
                  const isReview = r.status === "owner-review";
                  const isCoordinating = r.status === "ai-coordinating";
                  const isDone = r.status === "done";
                  const isDepositPending =
                    !isConfirmed &&
                    !isDone &&
                    r.status !== "failed" &&
                    r.depositStatus !== "paid" &&
                    r.depositStatus !== "waived" &&
                    (r.status === "coordinated" || r.depositStatus === "pending");
                  const tags = getReservationTags(r);

                  return (
                    <div
                      key={r.id}
                      className={`rounded-xl border p-3.5 transition-all ${
                        isReview
                          ? "border-amber-300 dark:border-amber-700/80 bg-amber-50/60 dark:bg-amber-950/30 ring-1 ring-amber-400/30"
                          : "border-[#E5E7EB] dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40"
                      }`}
                    >
                      {/* Time, Customer Name & Status */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-foreground whitespace-nowrap shrink-0">
                            <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            {r.time}
                          </span>
                          <span className="text-sm font-bold text-foreground shrink-0">
                            {r.customer}
                          </span>
                          <span
                            className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 text-[0.625rem] font-bold border whitespace-nowrap shrink-0 ${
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
                              ? "VIP"
                              : (r.customerTier || "new") === "regular"
                                ? "단골"
                                : (r.customerTier || "new") === "warning"
                                  ? "주의"
                                  : (r.customerTier || "new") === "blacklisted"
                                    ? "블랙"
                                    : "신규"}
                            <span>· {r.customerVisitCount || 1}회</span>
                          </span>
                          {r.customerPhone && (
                            <span className="text-[0.6875rem] font-mono text-zinc-400 whitespace-nowrap shrink-0">
                              {r.customerPhone}
                            </span>
                          )}
                        </div>
                        <div className="shrink-0 whitespace-nowrap">
                          <StatusPill status={r.status} />
                        </div>
                      </div>

                      {/* Dedicated Reservation Content Summary Box (예약 내용 요약) */}
                      <div className="mt-2.5 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-3 space-y-2 shadow-2xs">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 whitespace-nowrap shrink-0">
                            <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            예약 내용 요약
                          </span>
                          <span className="font-bold tabular-nums text-foreground whitespace-nowrap shrink-0">
                            {formatPrice(r.price)}
                          </span>
                        </div>

                        <p className="text-sm font-bold text-foreground leading-snug break-keep">
                          {getReservationSummary(r)}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {r.duration && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium text-[0.6875rem] whitespace-nowrap shrink-0">
                              <Clock className="h-3 w-3 text-zinc-400 shrink-0" />
                              소요시간 {r.duration}
                            </span>
                          )}
                          {r.soakOff && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium text-[0.6875rem] whitespace-nowrap shrink-0">
                              <Tag className="h-3 w-3 text-zinc-400 shrink-0" />
                              {r.soakOff}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Dedicated Hashtags Badges (핵심 키워드 최대 3개) */}
                      {tags.slice(0, 3).length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {tags.slice(0, 3).map((tag, tIdx) => {
                            const category = getTagCategory(tag);
                            const badgeClass = getTagBadgeClass(category);
                            return (
                              <span
                                key={tIdx}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap shrink-0 ${badgeClass}`}
                              >
                                <Tag className="h-3 w-3 opacity-70 shrink-0" />#{tag}
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {/* Read-only reservation coordination notice if exists */}
                      {extractCoreReservationNote(r.note) && (
                        <div className="mt-2.5 rounded-lg border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/30 p-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start justify-between gap-2">
                          <div className="flex items-start gap-1.5 flex-1 min-w-0">
                            <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            <span className="text-[0.6875rem] font-medium leading-relaxed break-keep">
                              <strong className="font-bold mr-1">
                                {isReview ? "확인 필요 사항:" : "고객 요청 / 특이사항:"}
                              </strong>
                              <span>{extractCoreReservationNote(r.note)}</span>
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Customer Profile Link in Customer Management */}
                      <div className="mt-2.5 flex items-center justify-between text-xs px-1">
                        <span className="text-[0.6875rem] text-zinc-400 dark:text-zinc-500 flex items-center gap-1 whitespace-nowrap shrink-0">
                          <User className="h-3 w-3 shrink-0" />
                          원장 메모 / 특이사항
                        </span>
                        <Link
                          href={`/admin/customers?search=${encodeURIComponent(r.customer)}`}
                          className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                        >
                          <span>회원관리에서 메모 보기 →</span>
                        </Link>
                      </div>

                      {/* Action Buttons */}
                      <div className="mt-3 flex flex-wrap items-center gap-2 pt-1.5 border-t border-zinc-200/60 dark:border-zinc-800/60">
                        {isDepositPending && (
                          <button
                            type="button"
                            onClick={() => handleConfirmDeposit(r, false)}
                            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                            title="예약금 입금 확인 후 예약 최종 확정"
                          >
                            <Check className="h-3.5 w-3.5 shrink-0" />
                            <span className="whitespace-nowrap">입금 확인 & 확정</span>
                          </button>
                        )}

                        {/* [7단계] 특이사항 분석 & 스마트 승인 파이프라인 */}
                        {isReview && (
                          <button
                            type="button"
                            onClick={() => handleApproveReservation(r)}
                            className="flex-1 min-w-[100px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
                          >
                            <Check className="h-3.5 w-3.5 shrink-0" />
                            <span className="whitespace-nowrap">예약 승인</span>
                          </button>
                        )}

                        {isCoordinating && (
                          <Link
                            href="/admin/conversations"
                            className="flex-1 min-w-[100px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-black dark:hover:bg-zinc-100 px-3 py-1.5 text-xs font-bold transition-all shadow-xs whitespace-nowrap shrink-0"
                          >
                            <span className="whitespace-nowrap">대화 보기</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                        )}

                        {/* Status changer toggle */}
                        <select
                          aria-label="예약 상태 변경"
                          value={r.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as ReservationStatus;
                            if (nextStatus === "failed") {
                              handleCancelReservation(r);
                              return;
                            }
                            onUpdateReservation?.({ ...r, status: nextStatus });
                            toast.success(
                              `상태가 [${statusLabel[nextStatus]}]으로 변경되었습니다.`,
                            );
                          }}
                          className="rounded-lg border border-border bg-white dark:bg-zinc-800 px-2 py-1 text-[0.6875rem] font-medium text-body hover:border-zinc-400 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <option value="owner-review">확인필요</option>
                          <option value="coordinated">입금대기</option>
                          <option value="confirmed">예약확정</option>
                          <option value="ai-coordinating">조율중</option>
                          <option value="done">시술완료</option>
                          <option value="failed">취소/실패</option>
                        </select>

                        {/* [5단계] 노쇼 방지 알림톡 / 리마인더 시뮬레이터 버튼 */}
                        {r.status !== "failed" && (
                          <button
                            type="button"
                            onClick={() => setSelectedReminderReservation(r)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100 px-2 py-1 text-[0.6875rem] font-bold cursor-pointer transition-all shadow-2xs active:scale-95 whitespace-nowrap shrink-0"
                            title="노쇼 방지 카카오 알림톡/문자 리마인더 발송"
                          >
                            <Bell className="h-3 w-3 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span className="whitespace-nowrap">알림톡</span>
                          </button>
                        )}

                        {/* [3단계] 취소 버튼 */}
                        {r.status !== "failed" && (
                          <button
                            type="button"
                            onClick={() => handleCancelReservation(r)}
                            className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 px-2 py-1 text-[0.6875rem] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
                            title="예약 취소 및 슬롯 즉시 반환"
                          >
                            <span className="whitespace-nowrap">취소</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {selectedDayReservations.length === 0 && (
                  <div className="py-12 px-4 text-center space-y-2">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400">
                      <CalendarIcon className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-foreground">
                      이 날짜에는 예약이 없습니다
                    </p>
                    <p className="text-xs text-[#6B7280] dark:text-zinc-400">
                      다른 날짜를 클릭하여 예약 일정을 확인하세요.
                    </p>
                    <button
                      type="button"
                      onClick={handleGoToToday}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      오늘 예약 보기 (9월 30일) →
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Tip Footer */}
            <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-zinc-800 text-[0.6875rem] text-[#6B7280] dark:text-zinc-400 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
              <span>체크온이 24시간 실시간으로 고객 일정을 자동 조율합니다.</span>
            </div>
          </div>
        </div>
      )}

      {/* [5단계] 노쇼 방지 알림톡 / 문자 리마인더 모달 */}
      <ReminderModal
        isOpen={!!selectedReminderReservation}
        onClose={() => setSelectedReminderReservation(null)}
        reservation={selectedReminderReservation}
      />

      {/* [신규] 전화 / 워크인 손님 원클릭 수기 예약 등록 모달 */}
      <ManualBookingModal
        isOpen={isManualBookingOpen}
        onClose={() => setIsManualBookingOpen(false)}
        defaultDate={manualBookingDate}
        defaultTime={manualBookingTime}
        onSaveSuccess={(newRes) => {
          onUpdateReservation?.(newRes);
        }}
      />
    </div>
  );
}
