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
} from "lucide-react";
import { toast } from "sonner";
import { StatusPill } from "@/components/StatusPill";
import { ReservationCalendar } from "@/components/admin/ReservationCalendar";
import {
  formatPrice,
  statusLabel,
  todayReservations,
  upcomingReservations,
  getReservationTags,
  getTagCategory,
  getTagBadgeClass,
  type Reservation,
  type ReservationStatus,
} from "@/lib/demo-data";
import { getCustomerBookings, RESERVATIONS_EVENT } from "@/lib/shop-store";

const filters: ("all" | ReservationStatus)[] = [
  "all",
  "ai-coordinating",
  "coordinated",
  "owner-review",
  "done",
  "failed",
];

export default function Reservations() {
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [filter, setFilter] = useState<"all" | ReservationStatus>("all");
  const [reservations, setReservations] = useState<Reservation[]>([
    ...todayReservations,
    ...upcomingReservations,
  ]);

  // Sync customer reservations from localStorage
  useEffect(() => {
    const sync = () => {
      const customerList = getCustomerBookings();
      setReservations([...customerList, ...todayReservations, ...upcomingReservations]);
    };
    sync();
    window.addEventListener(RESERVATIONS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(RESERVATIONS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // Handle in-place reservation updates (e.g. approve, change status)
  const handleUpdateReservation = (updated: Reservation) => {
    setReservations((prev) =>
      prev.map((r) => (r.id === updated.id ? updated : r))
    );
  };

  // Filtered rows for list view
  const rows = filter === "all" ? reservations : reservations.filter((r) => r.status === filter);

  // Compute status counts for filter badges
  const statusCounts = filters.reduce(
    (acc, f) => {
      acc[f] = f === "all" ? reservations.length : reservations.filter((r) => r.status === f).length;
      return acc;
    },
    {} as Record<string, number>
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
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] overflow-hidden shadow-2xs">
          <ul className="divide-y divide-[#F3F4F6] dark:divide-zinc-800">
            {rows.map((r) => {
              const isReview = r.status === "owner-review";
              return (
                <li
                  key={r.id}
                  className={`p-4 sm:p-5 transition-colors ${
                    isReview
                      ? "bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-50/60 dark:hover:bg-amber-950/30"
                      : "hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-y-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="w-18 text-xs font-semibold text-[#6B7280] dark:text-zinc-400">
                        {r.date}
                      </span>
                      <span className="w-14 text-sm font-bold tabular-nums text-[#111111] dark:text-zinc-100">
                        {r.time}
                      </span>
                      <span className="w-16 text-sm font-bold text-[#111111] dark:text-zinc-100">
                        {r.customer}
                      </span>

                      {/* Reservation Content Summary Pill & Hashtags */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-foreground border border-zinc-200/80 dark:border-zinc-700/80 shadow-2xs">
                          <FileText className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>{r.summary || r.menu}</span>
                        </span>

                        {r.duration && (
                          <span className="inline-flex items-center gap-1 text-[0.6875rem] text-zinc-500 dark:text-zinc-400 font-mono">
                            <Clock className="h-3 w-3" />
                            {r.duration}
                          </span>
                        )}

                        {/* Hashtag Badges */}
                        {getReservationTags(r).map((t, idx) => (
                          <span
                            key={idx}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${getTagBadgeClass(getTagCategory(t))}`}
                          >
                            #{t}
                          </span>
                        ))}

                        <Link
                          href={`/admin/customers?search=${encodeURIComponent(r.customer)}`}
                          className="text-[0.6875rem] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline ml-1"
                          title="고객 특이사항 및 프로필 보기"
                        >
                          회원정보 →
                        </Link>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold tabular-nums text-[#111111] dark:text-zinc-100">
                        {formatPrice(r.price)}
                      </span>
                      <StatusPill status={r.status} />

                      {/* Fast Action Buttons in list row */}
                      {isReview && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated: Reservation = {
                              ...r,
                              status: "done",
                              note: r.note ? `${r.note} (원장 승인 완료)` : "원장 승인 완료",
                            };
                            handleUpdateReservation(updated);
                            toast.success(`${r.customer} 고객님의 예약이 확정되었습니다.`);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-white px-2.5 py-1 text-xs font-bold transition-all shadow-xs cursor-pointer hover:scale-105 active:scale-95"
                        >
                          <Check className="h-3 w-3" />
                          확정
                        </button>
                      )}
                    </div>
                  </div>

                  {r.note && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 pl-0 sm:pl-36">
                      <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      <span className="text-zinc-700 dark:text-zinc-300 font-medium">
                        조율/확인 메모: {r.note}
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
            {rows.length === 0 ? (
              <li className="px-6 py-16 text-center space-y-2 text-[#9CA3AF] dark:text-zinc-500">
                <p className="text-sm font-semibold">해당 조건의 예약이 없습니다.</p>
                <p className="text-xs">상단 상태 필터를 '전체'로 변경해보세요.</p>
              </li>
            ) : null}
          </ul>
        </div>
      )}
    </div>
  );
}
