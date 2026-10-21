"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  User,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Filter,
  Check,
  Tag,
  Edit3,
  X,
  Plus,
  AlertTriangle,
  Flame,
} from "lucide-react";
import { toast } from "sonner";
import { StatusPill } from "@/components/StatusPill";
import {
  formatPrice,
  statusLabel,
  getReservationIsoDate,
  getReservationTags,
  getTagCategory,
  getTagBadgeClass,
  type Reservation,
  type ReservationStatus,
} from "@/lib/demo-data";
import { getKoreanHoliday, getDayInfo } from "@/lib/holidays";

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

  // State for in-place note editing in right inspector
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState("");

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
    let specialNotesCount = 0;

    const mPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`;
    reservations.forEach((r) => {
      const iso = getReservationIsoDate(r, currentYear);
      if (iso.startsWith(mPrefix)) {
        total++;
        if (r.status === "done") done++;
        else if (r.status === "owner-review") ownerReview++;
        else if (r.status === "coordinated") coordinated++;
        else if (r.status === "ai-coordinating") coordinating++;

        const tags = getReservationTags(r);
        if (r.note || tags.some((t) => getTagCategory(t) === "warning")) {
          specialNotesCount++;
        }
      }
    });

    return { total, done, ownerReview, coordinated, coordinating, specialNotesCount };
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
      status: "done",
      note: r.note ? `${r.note} (원장 승인 완료)` : "원장 승인 완료",
    };
    onUpdateReservation?.(updated);
    toast.success(`${r.customer} 고객님의 예약이 확정되었습니다.`, {
      description: `${r.time} · ${r.menu} (${formatPrice(r.price)})`,
    });
  };

  // Start editing a note
  const handleStartEditNote = (r: Reservation) => {
    setEditingId(r.id);
    setEditingNoteText(r.note || "");
  };

  // Save edited note
  const handleSaveNote = (r: Reservation) => {
    const trimmed = editingNoteText.trim();
    const existingTags = r.tags || [];
    // If a new note has warning keywords, ensure relevant tags
    let updatedTags = [...existingTags];
    if (trimmed && !updatedTags.some((t) => t.includes("메모") || t.includes("특이사항"))) {
      if (trimmed.includes("주의") && !updatedTags.includes("주의사항")) {
        updatedTags.push("주의사항");
      }
    }

    const updated: Reservation = {
      ...r,
      note: trimmed || undefined,
      tags: updatedTags,
    };
    onUpdateReservation?.(updated);
    setEditingId(null);
    setEditingNoteText("");
    toast.success(`${r.customer} 고객님의 특이사항 메모가 저장되었습니다.`);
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
                이 달의 총 예약 <strong className="font-semibold text-foreground">{currentMonthStats.total}건</strong>
              </span>
              {currentMonthStats.ownerReview > 0 && (
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  · 확인 필요 {currentMonthStats.ownerReview}건
                </span>
              )}
              {currentMonthStats.specialNotesCount > 0 && (
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full text-[0.6875rem]">
                  <AlertCircle className="h-3 w-3" />
                  특이사항 {currentMonthStats.specialNotesCount}건
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Month Summary Chips & Weekend Guide */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Weekend & Holiday Legend */}
          <div className="hidden sm:flex items-center gap-2 mr-1 px-2.5 py-1 rounded-full bg-zinc-100/70 dark:bg-zinc-800/50 text-[0.6875rem] text-zinc-500 dark:text-zinc-400">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              토요일
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              일·공휴일
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 px-3 py-1 text-xs font-medium text-body">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            완료 <strong className="font-bold text-foreground">{currentMonthStats.done}</strong>
          </span>
          {currentMonthStats.ownerReview > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 px-3 py-1 text-xs font-medium text-amber-800 dark:text-amber-300 animate-pulse">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              확인 필요 <strong className="font-bold">{currentMonthStats.ownerReview}</strong>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 px-3 py-1 text-xs font-medium text-body">
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            조율 중 <strong className="font-bold text-foreground">{currentMonthStats.coordinating}</strong>
          </span>
        </div>
      </div>

      {/* 2. Main Calendar Grid & Day Details Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Full Interactive Calendar Grid (8 cols on lg) */}
        <div className="lg:col-span-8 rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] overflow-hidden shadow-2xs">
          {/* Weekday Row: Distinct styling for Sunday(Red) and Saturday(Blue) */}
          <div className="grid grid-cols-7 border-b border-[#E5E7EB] dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/70 text-center py-2.5 text-xs">
            {WEEKDAYS.map((w, idx) => (
              <div
                key={idx}
                className={`${w.color} flex items-center justify-center gap-1`}
              >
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
            {calendarCells.map((cell) => {
              const allDayList = reservationsByDate.get(cell.dateStr) || [];
              const dayList =
                filterStatus === "all"
                  ? allDayList
                  : allDayList.filter((r) => r.status === filterStatus);

              const isSelected = selectedDate === cell.dateStr;
              const hasReview = allDayList.some((r) => r.status === "owner-review");
              const hasWarningNote = allDayList.some(
                (r) =>
                  r.note ||
                  getReservationTags(r).some((t) => getTagCategory(t) === "warning")
              );

              // Background tint based on Holiday / Weekend / Weekday
              let cellBgClass = "bg-white dark:bg-[#121215] text-foreground hover:bg-zinc-50 dark:hover:bg-zinc-800/40";
              if (!cell.isCurrentMonth) {
                cellBgClass = "bg-zinc-50/40 dark:bg-zinc-950/30 text-zinc-400 dark:text-zinc-600 opacity-55";
              } else if (cell.isHoliday || cell.isSunday) {
                // Red / Rose tint for Sunday & Holidays
                cellBgClass = "bg-rose-500/[0.035] dark:bg-rose-500/[0.06] hover:bg-rose-500/[0.07] text-foreground";
              } else if (cell.isSaturday) {
                // Blue tint for Saturday
                cellBgClass = "bg-blue-500/[0.035] dark:bg-blue-500/[0.06] hover:bg-blue-500/[0.07] text-foreground";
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
                  className={`group relative min-h-[96px] sm:min-h-[110px] p-1.5 sm:p-2 transition-all duration-150 cursor-pointer select-none flex flex-col justify-between ${cellBgClass} ${selectedClass}`}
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

                        {/* Public Holiday Badge (빨간날 공휴일명 표기) */}
                        {cell.isHoliday && cell.holidayName && (
                          <span
                            className="inline-block truncate max-w-[56px] sm:max-w-[70px] text-[0.625rem] font-bold text-rose-700 dark:text-rose-300 bg-rose-100/90 dark:bg-rose-950/80 px-1.5 py-0.5 rounded border border-rose-200/80 dark:border-rose-900/60 leading-none shrink-0"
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

                      {/* Right top badges: Count & Special Note Alert */}
                      <div className="flex items-center gap-1 shrink-0">
                        {hasWarningNote && (
                          <span
                            className="flex h-4 w-4 items-center justify-center rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 text-[0.625rem] font-bold"
                            title="특이사항 있는 예약 존재"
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

                    {/* Reservation Chips in Cell with Key Special Note Badges */}
                    <div className="mt-1.5 space-y-1 overflow-hidden">
                      {dayList.slice(0, 2).map((r) => {
                        const isReview = r.status === "owner-review";
                        const isCoordinating = r.status === "ai-coordinating";
                        const isDone = r.status === "done";
                        const tags = getReservationTags(r);
                        const firstTag = tags[0];
                        const isWarning =
                          !!r.note || tags.some((t) => getTagCategory(t) === "warning");

                        return (
                          <div
                            key={r.id}
                            className={`rounded px-1.5 py-0.5 text-[0.6875rem] font-medium leading-tight flex items-center justify-between gap-1 transition-all ${
                              isReview
                                ? "bg-amber-100/95 dark:bg-amber-950/80 text-amber-900 dark:text-amber-100 border border-amber-300 dark:border-amber-800 font-semibold"
                                : isCoordinating
                                  ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900"
                                  : isDone
                                    ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900"
                                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                            }`}
                          >
                            <div className="flex items-center gap-1 truncate">
                              <span
                                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                  isReview
                                    ? "bg-amber-500 animate-pulse"
                                    : isCoordinating
                                      ? "bg-blue-500"
                                      : isDone
                                        ? "bg-emerald-500"
                                        : "bg-zinc-400"
                                }`}
                              />
                              <span className="tabular-nums font-semibold shrink-0">
                                {r.time}
                              </span>
                              <span className="truncate">{r.customer}</span>
                            </div>

                            {/* Brief Tag Preview if special note exists */}
                            {firstTag && (
                              <span
                                className={`hidden sm:inline-block truncate max-w-[42px] text-[0.5625rem] px-1 py-0.2 rounded font-semibold shrink-0 ${
                                  isWarning
                                    ? "bg-rose-200/80 dark:bg-rose-900/80 text-rose-900 dark:text-rose-200"
                                    : "bg-white/80 dark:bg-zinc-700/80 text-zinc-600 dark:text-zinc-300"
                                }`}
                                title={firstTag}
                              >
                                {firstTag}
                              </span>
                            )}
                          </div>
                        );
                      })}

                      {dayList.length > 2 && (
                        <p className="text-[0.625rem] font-medium text-[#6B7280] dark:text-zinc-400 pl-1">
                          +{dayList.length - 2}건 더보기
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Hover Quick Preview Popover (마우스 호버 시 특이사항 1초 훑어보기) */}
                  {allDayList.length > 0 && (
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden md:group-hover:flex flex-col z-30 w-64 p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white/95 dark:bg-zinc-900/95 shadow-xl backdrop-blur-md pointer-events-none transition-all duration-150 animate-in fade-in zoom-in-95">
                      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-1.5 mb-1.5 text-xs font-bold text-foreground">
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <CalendarIcon className="h-3 w-3" />
                          {cell.dateStr}
                        </span>
                        <span className="text-[0.6875rem] font-semibold text-zinc-500">
                          총 {allDayList.length}건의 예약
                        </span>
                      </div>

                      <div className="space-y-1.5 max-h-48 overflow-y-auto text-[0.6875rem]">
                        {allDayList.map((r) => {
                          const tags = getReservationTags(r);
                          return (
                            <div
                              key={r.id}
                              className="p-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800"
                            >
                              <div className="flex items-center justify-between font-bold text-foreground">
                                <span>
                                  {r.time} · {r.customer}
                                </span>
                                <span className="text-[0.625rem] text-zinc-500">{r.menu}</span>
                              </div>
                              {/* Tags preview */}
                              {tags.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {tags.map((t, idx) => (
                                    <span
                                      key={idx}
                                      className={`px-1 py-0.2 rounded text-[0.5625rem] font-semibold border ${getTagBadgeClass(
                                        getTagCategory(t)
                                      )}`}
                                    >
                                      #{t}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {r.note && (
                                <p className="mt-1 text-[0.625rem] text-rose-600 dark:text-rose-400 font-medium">
                                  ⚠️ {r.note}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-1.5 pt-1 border-t border-zinc-100 dark:border-zinc-800 text-[0.625rem] text-zinc-400 text-center">
                        클릭하여 우측 상세 패널에서 확인 및 메모 관리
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
                <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-bold text-foreground tabular-nums">
                  {selectedDayReservations.length}건
                </span>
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

            {/* List of Reservations on Selected Date */}
            <div className="space-y-3.5 max-h-[540px] overflow-y-auto pr-1">
              {selectedDayReservations.map((r) => {
                const isReview = r.status === "owner-review";
                const isCoordinating = r.status === "ai-coordinating";
                const tags = getReservationTags(r);
                const isEditingThis = editingId === r.id;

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
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-foreground">
                          <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          {r.time}
                        </span>
                        <span className="text-sm font-bold text-foreground">
                          {r.customer}
                        </span>
                      </div>
                      <StatusPill status={r.status} />
                    </div>

                    {/* Menu & Price */}
                    <div className="mt-2 flex items-center justify-between text-xs text-body">
                      <span className="font-medium text-foreground">{r.menu}</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatPrice(r.price)}
                      </span>
                    </div>

                    {/* Customer Specific Characteristic Tags (특이사항 태그 뱃지) */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <Tag className="h-3 w-3 text-zinc-400 shrink-0" />
                      {tags.map((tag, tIdx) => {
                        const category = getTagCategory(tag);
                        const badgeClass = getTagBadgeClass(category);
                        return (
                          <span
                            key={tIdx}
                            className={`inline-flex items-center text-[0.6875rem] font-semibold px-2 py-0.5 rounded-md border ${badgeClass}`}
                          >
                            #{tag}
                          </span>
                        );
                      })}
                    </div>

                    {/* Special Note Box & In-line Editor */}
                    <div className="mt-2.5 rounded-lg bg-white/90 dark:bg-zinc-800/90 p-2.5 border border-zinc-200/80 dark:border-zinc-700/80 text-xs">
                      {isEditingThis ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[0.6875rem] font-bold text-foreground">
                            <span>특이사항 메모 수정</span>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <textarea
                            value={editingNoteText}
                            onChange={(e) => setEditingNoteText(e.target.value)}
                            placeholder="고객 특이사항을 입력하세요 (예: 손톱 얇음, 알러지 주의, 시간 연장 등)"
                            rows={2}
                            className="w-full rounded-md border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 p-2 text-xs text-foreground placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-2 py-1 rounded text-[0.6875rem] font-medium text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                            >
                              취소
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveNote(r)}
                              className="px-2.5 py-1 rounded bg-[#10B981] hover:bg-emerald-600 text-white text-[0.6875rem] font-bold shadow-2xs cursor-pointer"
                            >
                              메모 저장
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="flex items-start gap-1.5 text-zinc-700 dark:text-zinc-200">
                            {isReview ? (
                              <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                            ) : r.note ? (
                              <Sparkles className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            ) : (
                              <User className="h-3.5 w-3.5 text-zinc-400 shrink-0 mt-0.5" />
                            )}
                            <span className="leading-snug">
                              {r.note || "등록된 특이사항 메모가 없습니다."}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleStartEditNote(r)}
                            className="shrink-0 p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                            title="특이사항 메모 수정/추가"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-3 flex items-center gap-2 pt-1 border-t border-zinc-200/60 dark:border-zinc-800/60">
                      {isReview && (
                        <button
                          type="button"
                          onClick={() => handleApproveReservation(r)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-white px-3 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          예약 확정
                        </button>
                      )}

                      {isCoordinating && (
                        <Link
                          href="/admin/conversations"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-black dark:hover:bg-zinc-100 px-3 py-1.5 text-xs font-bold transition-all shadow-xs"
                        >
                          대화 보기
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}

                      {/* Status changer toggle */}
                      <select
                        aria-label="예약 상태 변경"
                        value={r.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value as ReservationStatus;
                          onUpdateReservation?.({ ...r, status: nextStatus });
                          toast.success(`상태가 [${statusLabel[nextStatus]}]으로 변경되었습니다.`);
                        }}
                        className="rounded-lg border border-border bg-white dark:bg-zinc-800 px-2 py-1 text-[0.6875rem] font-medium text-body hover:border-zinc-400 cursor-pointer"
                      >
                        <option value="owner-review">원장 확인 필요</option>
                        <option value="coordinated">조율 완료</option>
                        <option value="ai-coordinating">조율 중</option>
                        <option value="done">예약 완료</option>
                        <option value="failed">예약 실패</option>
                      </select>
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
            <Sparkles className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
            <span>AI 비서가 24시간 실시간으로 고객 일정을 자동 조율합니다.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
