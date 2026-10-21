"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import {
  Calendar,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  MessageSquare,
  ChevronRight,
  Sparkles,
  Tag,
  Check,
  AlertTriangle,
  User,
  FileText,
  Copy,
  ExternalLink,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/StatusPill";
import { useShopProfile, getShopBookingUrl, getCustomerBookings, RESERVATIONS_EVENT } from "@/lib/shop-store";
import {
  todayReservations,
  conversations,
  formatPrice,
  getReservationTags,
  getTagCategory,
  getTagBadgeClass,
  type Reservation,
} from "@/lib/demo-data";

// Demo inquiries matching reference table
const recentInquiries = [
  {
    id: "inq-1",
    customer: "김민지",
    preview: "내일 예약하고 싶어요",
    time: "10:24",
    status: "완료",
    statusType: "done",
    avatar: "김",
  },
  {
    id: "inq-2",
    customer: "허수진",
    preview: "젤네일 + 제거 가능한가요?",
    time: "10:18",
    status: "조율 중",
    statusType: "coordinating",
    avatar: "허",
  },
  {
    id: "inq-3",
    customer: "박서연",
    preview: "5시에 예약 가능한가요?",
    time: "10:12",
    status: "확인 필요",
    statusType: "review",
    avatar: "박",
  },
  {
    id: "inq-4",
    customer: "정하은",
    preview: "첫 방문 할인 되나요?",
    time: "10:05",
    status: "대기 중",
    statusType: "idle",
    avatar: "정",
  },
];

export default function Overview() {
  const [todayList, setTodayList] = useState<Reservation[]>(todayReservations);
  const [scheduleFilter, setScheduleFilter] = useState<"all" | "memo" | "owner-review">("all");
  const [confirmed, setConfirmed] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const { shop } = useShopProfile();

  // Sync today's reservations with newly booked customer reservations
  useEffect(() => {
    const sync = () => {
      const customerList = getCustomerBookings();
      setTodayList([...customerList, ...todayReservations]);
    };
    sync();
    window.addEventListener(RESERVATIONS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(RESERVATIONS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const handleCopyShopLink = () => {
    navigator.clipboard.writeText(getShopBookingUrl(shop.slug));
    setLinkCopied(true);
    toast.success(`'${shop.name}' 예약 링크가 복사되었습니다! 인스타그램이나 카카오톡에 공유하세요.`);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const coordinating = todayList.filter((r) => r.status === "ai-coordinating").length;
  const needsOwner = todayList.filter((r) => r.status === "owner-review").length;
  const memoCount = todayList.filter((r) => !!r.note).length;

  const handleApproveToday = (r: Reservation) => {
    setTodayList((prev) =>
      prev.map((item) =>
        item.id === r.id
          ? {
              ...item,
              status: "done",
              note: item.note ? `${item.note} (원장 승인 완료)` : "원장 승인 완료",
            }
          : item
      )
    );
    toast.success(`${r.customer} 고객님의 오늘 예약이 확정되었습니다.`);
  };

  const filteredSchedule = todayList.filter((r) => {
    if (scheduleFilter === "owner-review") return r.status === "owner-review";
    if (scheduleFilter === "memo") return !!r.note;
    return true;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Welcome Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-white">
            안녕하세요, 원장님
          </h1>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-zinc-400">오늘도 수고 많으셨어요.</p>
        </div>

        <Link
          href="/admin/reservations"
          className="flex items-center gap-2 self-start rounded-full border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] px-4 py-2 text-xs font-semibold text-[#374151] dark:text-zinc-300 shadow-2xs hover:border-[#10B981] hover:text-[#10B981] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
        >
          <Calendar className="h-3.5 w-3.5 text-[#10B981]" />
          <span>오늘의 예약 2026.09.30 (화) · 캘린더 보기 →</span>
        </Link>
      </div>

      {/* Unique Shop Booking Link Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/10 via-emerald-500/[0.04] to-transparent p-5 sm:p-6 dark:border-emerald-500/25 dark:bg-emerald-950/20 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 tracking-wide">
                실시간 24시간 AI 예약 연동 중
              </span>
              <span className="text-xs text-[#9CA3AF] dark:text-zinc-500">·</span>
              <div className="flex items-center gap-1 text-xs font-semibold text-[#111111] dark:text-zinc-200">
                <Store className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{shop.name}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-sm font-semibold text-[#111111] dark:text-white">
                내 매장 고유 예약 링크:
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-zinc-900 px-3 py-1 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-300/60 dark:border-emerald-800/60 shadow-2xs">
                checkon.kr/{shop.slug}
              </span>
            </div>

            <p className="text-xs text-[#6B7280] dark:text-zinc-400 leading-relaxed">
              인스타그램 프로필이나 카카오톡 채널에 이 링크를 넣으면 고객이 AI와 1:1로 실시간 예약을 진행합니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 pt-1 sm:pt-0">
            <button
              type="button"
              onClick={handleCopyShopLink}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              {linkCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{linkCopied ? "복사 완료 ✓" : "예약 링크 복사"}</span>
            </button>
            <Link
              href={`/${shop.slug}`}
              target="_blank"
              className="flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-emerald-500/60 text-xs font-semibold text-[#374151] dark:text-zinc-200 px-3.5 py-2.5 shadow-2xs transition-all hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>고객 화면 열기</span>
            </Link>
            <Link
              href="/admin/settings"
              className="flex items-center gap-1 rounded-xl text-xs font-semibold text-[#6B7280] hover:text-[#111111] dark:text-zinc-400 dark:hover:text-white px-2.5 py-2.5 transition-colors"
            >
              <span>매장 정보 수정 →</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 3 Metric Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6">
        {/* Card 1: 완료 */}
        <Link
          href="/admin/reservations"
          className="group relative overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs transition-all hover:border-[#10B981]/50 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-600/20">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" /> 완료
            </span>
            <ChevronRight className="h-4 w-4 text-[#9CA3AF] transition-transform group-hover:translate-x-1" />
          </div>
          <div className="mt-4">
            <p className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111111] dark:text-white tabular-nums">
              8건
            </p>
            <p className="mt-2 flex items-center justify-between text-xs text-[#6B7280] dark:text-zinc-400">
              <span>예약 조율 완료</span>
              <span className="font-medium text-[#10B981]">상세보기 →</span>
            </p>
          </div>
        </Link>

        {/* Card 2: 진행 중 */}
        <Link
          href="/admin/conversations"
          className="group relative overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs transition-all hover:border-blue-500/50 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/40 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-400 ring-1 ring-blue-600/20">
              <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> 진행 중
            </span>
            <ChevronRight className="h-4 w-4 text-[#9CA3AF] transition-transform group-hover:translate-x-1" />
          </div>
          <div className="mt-4">
            <p className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111111] dark:text-white tabular-nums">
              {coordinating}건
            </p>
            <p className="mt-2 flex items-center justify-between text-xs text-[#6B7280] dark:text-zinc-400">
              <span>AI 고객 응대 중</span>
              <span className="font-medium text-blue-600 dark:text-blue-400">상세보기 →</span>
            </p>
          </div>
        </Link>

        {/* Card 3: 확인 필요 */}
        <div className="relative overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs transition-all hover:border-amber-500/50 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400 ring-1 ring-amber-600/20">
              <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" /> 확인 필요
            </span>
            {needsOwner > 0 && <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />}
          </div>
          <div className="mt-4">
            <p className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111111] dark:text-white tabular-nums">
              {needsOwner}건
            </p>
            <p className="mt-2 flex items-center justify-between text-xs text-[#6B7280] dark:text-zinc-400">
              <span>원장님 확인 대기</span>
              <span className="font-medium text-amber-600 dark:text-amber-400">바로 확인 →</span>
            </p>
          </div>
        </div>
      </div>

      {/* 1. Today's Full Schedule Table - Positioned at top for immediate visibility */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs space-y-4">
        {/* Header with Date, Summary Badges & Quick Filters */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-white flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#10B981]" />
                오늘 예약 현황
              </h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                2026.09.30 (화)
              </span>
            </div>
            <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1 flex items-center gap-2 flex-wrap">
              <span>오늘 등록 예약 <strong className="font-semibold text-foreground">{todayList.length}건</strong></span>
              {needsOwner > 0 && (
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  · 확인 필요 {needsOwner}건
                </span>
              )}
              {memoCount > 0 && (
                <span className="font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                  · 조율 메모 {memoCount}건
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Quick Filter Buttons */}
            <div className="flex items-center rounded-xl border border-[#E5E7EB] dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setScheduleFilter("all")}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  scheduleFilter === "all"
                    ? "bg-white dark:bg-zinc-800 text-foreground font-bold shadow-2xs"
                    : "text-zinc-500 hover:text-foreground"
                }`}
              >
                전체 ({todayList.length})
              </button>
              {needsOwner > 0 && (
                <button
                  type="button"
                  onClick={() => setScheduleFilter("owner-review")}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                    scheduleFilter === "owner-review"
                      ? "bg-amber-500 text-white font-bold shadow-2xs"
                      : "text-amber-600 dark:text-amber-400 hover:text-amber-700"
                  }`}
                >
                  <span>확인 필요</span>
                  <span className="tabular-nums">({needsOwner})</span>
                </button>
              )}
              {memoCount > 0 && (
                <button
                  type="button"
                  onClick={() => setScheduleFilter("memo")}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                    scheduleFilter === "memo"
                      ? "bg-blue-600 text-white font-bold shadow-2xs"
                      : "text-blue-600 dark:text-blue-400 hover:text-blue-700"
                  }`}
                >
                  <span>조율 메모</span>
                  <span className="tabular-nums">({memoCount})</span>
                </button>
              )}
            </div>

            <Link
              href="/admin/reservations"
              className="text-xs font-semibold text-[#10B981] hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center gap-1 transition-colors px-2.5 py-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              캘린더 뷰 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Reservations Schedule List */}
        <div className="space-y-3">
          {filteredSchedule.map((r) => {
            const isReview = r.status === "owner-review";
            const isCoordinating = r.status === "ai-coordinating";

            return (
              <div
                key={r.id}
                className={`rounded-xl border p-3.5 sm:p-4 transition-all ${
                  isReview
                    ? "border-amber-300 dark:border-amber-700/80 bg-amber-50/50 dark:bg-amber-950/20 ring-1 ring-amber-400/30"
                    : "border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  {/* Left: Time, Customer, Menu & Price */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {/* Time Badge */}
                    <div className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 text-xs font-bold font-mono tabular-nums text-foreground shadow-2xs">
                      <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      {r.time}
                    </div>

                    {/* Customer Name with Avatar */}
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 dark:bg-white text-xs font-bold text-white dark:text-zinc-900 shadow-2xs">
                        {r.customer.slice(0, 1)}
                      </div>
                      <span className="text-sm font-bold text-foreground">
                        {r.customer}
                      </span>
                    </div>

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
                        title="회원 관리에서 특이사항 및 프로필 보기"
                      >
                        회원정보 →
                      </Link>
                    </div>
                  </div>

                  {/* Right: Price & Status & Actions */}
                  <div className="flex items-center gap-3 ml-auto lg:ml-2">
                    <span className="text-sm font-bold tabular-nums text-[#111111] dark:text-zinc-100">
                      {formatPrice(r.price)}
                    </span>

                    <StatusPill status={r.status} />

                    {/* Fast Action Buttons */}
                    {isReview && (
                      <button
                        type="button"
                        onClick={() => handleApproveToday(r)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-white px-2.5 py-1 text-xs font-bold transition-all shadow-xs cursor-pointer hover:scale-105 active:scale-95"
                      >
                        <Check className="h-3 w-3" />
                        확정
                      </button>
                    )}

                    {isCoordinating && (
                      <Link
                        href="/admin/conversations"
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-all shadow-2xs"
                      >
                        대화 보기
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>

                {/* Bottom Callout Note (조율/확인 메모) */}
                {r.note && (
                  <div
                    className={`mt-2.5 flex items-center gap-2 rounded-lg p-2 text-xs border ${
                      isReview
                        ? "bg-amber-100/70 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-100 font-medium"
                        : "bg-zinc-100/70 dark:bg-zinc-800/70 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200"
                    }`}
                  >
                    <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span className="font-bold shrink-0">조율/확인 메모:</span>
                    <span className="truncate">{r.note}</span>
                  </div>
                )}
              </div>
            );
          })}

          {filteredSchedule.length === 0 && (
            <div className="py-10 text-center text-xs text-zinc-500">
              해당 필터 조건에 맞는 예약이 없습니다.
            </div>
          )}
        </div>
      </div>

      {/* 2. Secondary Grid: Left Recent Inquiries vs Right Needs Attention Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Inquiries (최근 문의 Table) */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-4">
            <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-white">
              최근 문의
            </h2>
            <Link
              href="/admin/conversations"
              className="text-xs font-medium text-[#6B7280] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white flex items-center gap-1 transition-colors"
            >
              전체 보기 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#F3F4F6] dark:divide-zinc-800 mt-1">
            {recentInquiries.map((inq) => (
              <div
                key={inq.id}
                className="flex items-center justify-between py-3.5 hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 rounded-xl px-2 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#111111] dark:bg-white text-xs font-bold text-white dark:text-zinc-900 shadow-2xs">
                    {inq.avatar}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-[#111111] dark:text-zinc-100">
                        {inq.customer}
                      </p>
                      <span className="text-[11px] text-[#9CA3AF] dark:text-zinc-500 tabular-nums">
                        {inq.time}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B7280] dark:text-zinc-400 truncate max-w-[200px] sm:max-w-xs">
                      {inq.preview}
                    </p>
                  </div>
                </div>

                <div>
                  {inq.statusType === "done" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {inq.status}
                    </span>
                  )}
                  {inq.statusType === "coordinating" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/40 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-400">
                      {inq.status}
                    </span>
                  )}
                  {inq.statusType === "review" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                      {inq.status}
                    </span>
                  )}
                  {inq.statusType === "idle" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                      {inq.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Needs Attention Feature Card */}
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 p-5 sm:p-6 shadow-2xs lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-amber-200/60 dark:border-amber-900/40 pb-4">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500 text-white shadow-2xs">
                  <AlertCircle className="h-4 w-4" />
                </span>
                <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-white">
                  원장님 확인 필요
                </h2>
              </div>
              <span className="rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                1건 대기
              </span>
            </div>

            <div className="mt-4 rounded-xl border border-amber-200/70 dark:border-amber-800/60 bg-white dark:bg-[#121215] p-4.5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 dark:bg-white text-xs font-bold text-white dark:text-zinc-900">
                    박
                  </div>
                  <span className="text-sm font-bold text-[#111111] dark:text-white">
                    박서연 고객님
                  </span>
                </div>
                <span className="text-xs text-amber-700 dark:text-amber-400 font-semibold bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-md">
                  시간 겹침 확인
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-[#4B5563] dark:text-zinc-300">
                <p>
                  <strong className="text-[#111111] dark:text-white">요청 시술:</strong> 이달의 아트
                  + 파츠 추가 (약 120분)
                </p>
                <p>
                  <strong className="text-[#111111] dark:text-white">희망 일시:</strong> 오늘 17:00
                </p>
                <p className="text-[#DC2626] dark:text-red-400 font-medium bg-red-50 dark:bg-red-950/40 p-2 rounded-lg border border-red-100 dark:border-red-900/40">
                  기존 18:00 예약과 30분 겹칠 가능성이 있어 자동 확정하지 않고 원장님 확인으로
                  분류했습니다.
                </p>
              </div>

              {confirmed && (
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/50 p-2.5 text-center text-xs font-semibold text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  ✓ 17:00 예약이 승인되어 고객에게 안내 메시지가 전송되었습니다.
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-2">
            {!confirmed ? (
              <>
                <Button
                  variant="plain"
                  onClick={() => setConfirmed(true)}
                  className="h-11 flex-1 rounded-full bg-[#111111] dark:bg-white px-6 text-sm font-medium text-white dark:text-zinc-900 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black dark:hover:bg-zinc-200 shadow-xs hover:shadow-md cursor-pointer"
                >
                  예약 확정하기
                </Button>
                <Link
                  href="/admin/conversations"
                  className="flex h-11 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-6 text-sm font-medium text-[#111111] dark:text-zinc-100 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-zinc-100 dark:hover:bg-zinc-700 shadow-2xs hover:shadow-sm"
                >
                  대화 내용 보기
                </Link>
              </>
            ) : (
              <Button
                variant="plain"
                onClick={() => setConfirmed(false)}
                className="h-10 text-xs text-[#6B7280] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white cursor-pointer"
              >
                테스트 상태 초기화
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
