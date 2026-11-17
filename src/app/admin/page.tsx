"use client";

import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import {
  Calendar,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  MessageSquare,
  ChevronRight,
  Tag,
  Check,
  AlertTriangle,
  User,
  FileText,
  Copy,
  ExternalLink,
  Store,
  BarChart3,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/StatusPill";
import { useAuth } from "@/lib/auth-store";
import {
  useShopProfile,
  getShopBookingUrl,
  getCustomerBookings,
  getCustomerConversations,
  updateCustomerBooking,
  RESERVATIONS_EVENT,
  CONVERSATIONS_EVENT,
  type CustomerConversation,
} from "@/lib/shop-store";
import { fetchReservationsFromSupabase, subscribeRealtimeReservations } from "@/lib/supabase-db";
import {
  todayReservations,
  upcomingReservations,
  conversations,
  formatPrice,
  getReservationTags,
  getReservationSummary,
  extractCoreReservationNote,
  cleanReservationNoteText,
  getTagCategory,
  getTagBadgeClass,
  type Reservation,
} from "@/lib/demo-data";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsDashboard";

// 3단계 시간대별 감성 멘트 생성 함수
function getDynamicGreeting(shopName: string, isRegistered: boolean) {
  const hour = new Date().getHours();

  // 1. 아침 오픈 (06:00 ~ 11:59)
  if (hour >= 6 && hour < 12) {
    return {
      title: isRegistered
        ? `좋은 아침입니다, ${shopName} 대표님! ☀️`
        : "좋은 아침입니다, 대표님! ☀️",
      subtitle: "오늘도 활기찬 하루 시작하세요. 고객 예약과 문의는 체크온이 꼼꼼히 챙길게요!",
      badge: "오전 오픈 준비 중",
      timeLabel: "아침 오픈",
    };
  }

  // 2. 점심 & 오후 (12:00 ~ 17:59)
  if (hour >= 12 && hour < 18) {
    return {
      title: isRegistered
        ? `${shopName} 대표님, 맛있는 점심 식사는 챙기셨나요? ☕`
        : "대표님, 맛있는 점심 식사는 챙기셨나요? ☕",
      subtitle:
        "바쁜 시술 중에도 물 한 잔, 커피 한 잔의 여유 잊지 마세요. 스케줄 조율은 체크온에 맡겨두세요!",
      badge: "오후 시술 집중 시간",
      timeLabel: "점심 & 오후",
    };
  }

  // 3. 저녁 마감 & 심야 (18:00 ~ 05:59)
  return {
    title: isRegistered
      ? `오늘 하루도 정말 고생 많으셨어요, ${shopName} 대표님 🌙`
      : "오늘 하루도 정말 고생 많으셨어요, 대표님 🌙",
    subtitle:
      "오늘도 쉼 없이 달려오시느라 수고하셨습니다. 편안한 밤 되세요. 야간 예약은 체크온이 밤새 든든하게 챙겨드릴게요 :)",
    badge: "영업 마감 · 24시간 실시간 자동응대",
    timeLabel: "저녁 마감 & 심야",
  };
}

export default function Overview() {
  const { user, isTesterApproved, isMaster, setTesterApproved } = useAuth();
  const { shop } = useShopProfile(user?.uid);
  const isRegistered = !!shop.isRegistered;

  const [todayList, setTodayList] = useState<Reservation[]>([]);
  const [customerConvs, setCustomerConvs] = useState<CustomerConversation[]>([]);
  const [scheduleFilter, setScheduleFilter] = useState<"all" | "memo" | "owner-review">("all");
  const [confirmed, setConfirmed] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  // [10단계] 메인 탭 전환: 오늘 예약 스케줄 vs 실시간 매출 & 경영 분석
  const [activeMainTab, setActiveMainTab] = useState<"schedule" | "analytics">("schedule");

  // All combined reservations for analytics
  const allReservationsForAnalytics = useMemo(() => {
    return [...todayList, ...upcomingReservations];
  }, [todayList]);

  // Today & Month revenue calculations for top mini bar
  const todayRevenueTotal = useMemo(() => {
    return todayList.reduce((acc: number, r: Reservation) => acc + (r.price || 50000), 0);
  }, [todayList]);

  const monthRevenueTotal = useMemo(() => {
    return allReservationsForAnalytics.reduce(
      (acc: number, r: Reservation) => acc + (r.price || 50000),
      0,
    );
  }, [allReservationsForAnalytics]);

  // [최근 문의 실시간 연동] 실제 고객 대화(customerConvs)가 있으면 우선 연동, 없으면 데모 대화(conversations)와 완전 연동
  const displayInquiries = useMemo(() => {
    const hasRealConvs = isRegistered && customerConvs.length > 0;
    if (hasRealConvs) {
      return customerConvs.map((c) => {
        const isDone = c.status === "done" || c.status === "confirmed";
        const isReview = c.status === "owner-review";
        const isCoordinating = c.status === "ai-coordinating";
        const isCoordinated = c.status === "coordinated";

        let statusLabel = c.statusLabel || "조율중";
        let statusType: "done" | "review" | "coordinating" | "idle" = "coordinating";

        if (isDone) {
          statusLabel = c.status === "confirmed" ? "예약확정" : "완료";
          statusType = "done";
        } else if (isReview) {
          statusLabel = "확인필요";
          statusType = "review";
        } else if (isCoordinated) {
          statusLabel = "조율완료";
          statusType = "done";
        } else if (isCoordinating) {
          statusLabel = "체크온 조율중";
          statusType = "coordinating";
        }

        return {
          id: c.id,
          customer: c.customer || "고객",
          preview:
            c.lastMessage ||
            (c.summary?.menuName ? `${c.summary.menuName} 상담 진행 중` : "고객 문의 대화 진행 중"),
          time: c.timestamp || "방금",
          status: statusLabel,
          statusType,
          avatar: (c.customer || "고").slice(0, 1),
          href: `/admin/conversations?id=${c.id}`,
        };
      });
    }

    // 데모 모드: conversations (c1 이○○, c2 최○○, c3 정○○, c4 서○○) 완전 연동
    return conversations.map((c) => {
      let statusLabel = "조율중";
      let statusType: "done" | "review" | "coordinating" | "idle" = "coordinating";

      if (c.status === "owner-review") {
        statusLabel = "확인필요";
        statusType = "review";
      } else if (c.status === "done" || c.status === "coordinated") {
        statusLabel = c.status === "done" ? "완료" : "조율완료";
        statusType = "done";
      } else if (c.status === "failed") {
        statusLabel = "마감안내";
        statusType = "idle";
      } else {
        statusLabel = "체크온 조율중";
        statusType = "coordinating";
      }

      return {
        id: c.id,
        customer: c.customer,
        preview: c.preview,
        time: c.updatedAt,
        status: statusLabel,
        statusType,
        avatar: c.customer.slice(0, 1),
        href: `/admin/conversations?id=${c.id}`,
      };
    });
  }, [isRegistered, customerConvs]);

  // Sync today's reservations & customer conversations
  useEffect(() => {
    const sync = () => {
      const customerList = getCustomerBookings();
      if (isRegistered) {
        setTodayList(customerList);
      } else {
        const map = new Map<string, Reservation>();
        todayReservations.forEach((r) => map.set(r.id, r));
        customerList.forEach((r) => map.set(r.id, r));
        setTodayList(Array.from(map.values()));
      }
      const convList = getCustomerConversations(shop.slug);
      setCustomerConvs(convList);
    };
    sync();
    window.addEventListener(RESERVATIONS_EVENT, sync);
    window.addEventListener(CONVERSATIONS_EVENT, sync);
    window.addEventListener("storage", sync);

    // Supabase 원격 DB에서 최신 예약 목록 조회
    if (isRegistered && shop.slug) {
      fetchReservationsFromSupabase(shop.slug).then((remoteList) => {
        if (remoteList.length > 0) {
          setTodayList((prev) => {
            const map = new Map<string, Reservation>();
            prev.forEach((r) => map.set(r.id, r));
            remoteList.forEach((r) => map.set(r.id, r));
            return Array.from(map.values());
          });
        }
      });
    }

    // 대시보드 실시간 예약 변경 구독 (고객 신규 예약 즉시 카운트 반영)
    const unsubscribeRealtime = subscribeRealtimeReservations({
      shopSlug: isRegistered ? shop.slug : undefined,
      onInsert: (newRes) => {
        setTodayList((prev) => [newRes, ...prev.filter((r) => r.id !== newRes.id)]);
      },
      onUpdate: (updatedRes) => {
        setTodayList((prev) => prev.map((r) => (r.id === updatedRes.id ? updatedRes : r)));
      },
      onDelete: (deletedId) => {
        setTodayList((prev) => prev.filter((r) => r.id !== deletedId));
      },
    });

    return () => {
      window.removeEventListener(RESERVATIONS_EVENT, sync);
      window.removeEventListener(CONVERSATIONS_EVENT, sync);
      window.removeEventListener("storage", sync);
      unsubscribeRealtime();
    };
  }, [isRegistered, shop.slug]);

  const greeting = getDynamicGreeting(shop.name, isRegistered);

  const handleCopyShopLink = () => {
    navigator.clipboard.writeText(getShopBookingUrl(shop.slug));
    setLinkCopied(true);
    toast.success(
      `'${shop.name}' 예약 링크가 복사되었습니다! 인스타그램이나 카카오톡에 공유하세요.`,
    );
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const completedCount = todayList.filter(
    (r) => r.status === "done" || r.status === "coordinated",
  ).length;

  const coordinatingConvs = customerConvs.filter((c) => c.status === "ai-coordinating").length;
  const reviewConvs = customerConvs.filter((c) => c.status === "owner-review").length;

  const coordinating =
    todayList.filter((r) => r.status === "ai-coordinating").length + coordinatingConvs;
  const needsOwner = todayList.filter((r) => r.status === "owner-review").length + reviewConvs;
  const memoCount = todayList.filter((r) => !!extractCoreReservationNote(r.note)).length;

  const handleApproveToday = (r: Reservation) => {
    const updated: Reservation = {
      ...r,
      status: "confirmed",
      depositStatus: "paid",
      note: r.note ? `${r.note} (원장 승인 완료)` : "원장 승인 완료",
    };
    updateCustomerBooking(updated);
    setTodayList((prev) => prev.map((item) => (item.id === r.id ? updated : item)));
    toast.success(`${r.customer} 고객님의 오늘 예약이 확정되었습니다.`);
  };

  const filteredSchedule = todayList.filter((r) => {
    if (scheduleFilter === "owner-review") return r.status === "owner-review";
    if (scheduleFilter === "memo") return !!extractCoreReservationNote(r.note);
    return true;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Welcome Header with 3-Stage Dynamic Greeting */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
              {greeting.badge}
            </span>
            <span className="text-xs text-zinc-400">·</span>
            <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
              {isRegistered ? shop.name : "체크온 체험 예시"}
            </span>
            {!isRegistered && (
              <span className="text-[0.625rem] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 px-2 py-0.5 rounded-full border border-zinc-200 dark:border-zinc-700">
                예시 대시보드
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-white">
            {greeting.title}
          </h1>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-zinc-400">{greeting.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 self-start flex-wrap">
          <Link
            href="/admin/reservations"
            className="flex items-center gap-2 rounded-full border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] px-4 py-2 text-xs font-semibold text-[#374151] dark:text-zinc-300 shadow-2xs hover:border-[#10B981] hover:text-[#10B981] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
          >
            <Calendar className="h-3.5 w-3.5 text-[#10B981]" />
            <span>예약 캘린더 보기 →</span>
          </Link>
        </div>
      </div>

      {/* Unregistered State: Tester Approval & Onboarding Guidance */}
      {!isRegistered && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-2xs space-y-3 animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                {isTesterApproved ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertCircle className="h-5 w-5" />
                )}
              </span>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {isTesterApproved
                      ? "🎉 베타 테스터 승인이 완료되었습니다!"
                      : "🔒 1기 베타 테스터 승인 대기 중"}
                  </span>
                  <span
                    className={`text-[0.6875rem] rounded-full px-2 py-0.5 font-bold ${
                      isTesterApproved
                        ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                        : "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                    }`}
                  >
                    {isTesterApproved ? "매장 등록 가능" : "체험 예시 화면 표시 중"}
                  </span>
                </div>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 leading-relaxed">
                  {isTesterApproved
                    ? "대표님 매장의 기본 정보와 시술 메뉴를 등록하시면, 우리 매장 전용 24시간 실시간 예약 링크가 생성됩니다."
                    : "현재 화면은 체크온 기능 이해를 돕기 위한 예시 화면입니다. 관리자 승인 후 내 매장 등록 및 실시간 24시간 자동 연동이 활성화됩니다."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isTesterApproved ? (
                <Link
                  href="/register-shop"
                  className="rounded-xl bg-[#111111] dark:bg-white text-white dark:text-zinc-900 px-4 py-2.5 text-xs font-bold shadow-xs hover:scale-[1.02] active:scale-95 transition-all"
                >
                  내 매장 등록하기 →
                </Link>
              ) : isMaster && user ? (
                <button
                  type="button"
                  onClick={() => {
                    setTesterApproved(user.email, true);
                    toast.success(`${user.email} 계정이 테스터로 승인되었습니다.`);
                  }}
                  className="rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-3.5 py-2 text-xs font-bold shadow-xs cursor-pointer transition-all active:scale-95"
                >
                  ⚡ 관리자: 테스터 승인 처리
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Registered State: Unique Shop Booking Link Banner */}
      {isRegistered && (
        <div className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-emerald-50/70 dark:bg-emerald-950/20 dark:border-emerald-500/20 p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 tracking-wide">
                  실시간 24시간 파트너 예약 연동 중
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
                인스타그램 프로필이나 카카오톡 채널에 이 링크를 넣으면 고객이 체크온과 1:1로 실시간
                예약을 진행합니다.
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
      )}

      {/* 2.5. [10단계] 실시간 매출 & 경영 지표 퀵 서머리 바 + 메인 탭 스위처 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xs">
        {/* Left: Live Revenue Chips */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-zinc-500 dark:text-zinc-400">오늘 확정 매출:</span>
            <strong className="text-sm font-extrabold text-[#111111] dark:text-white tabular-nums">
              {formatPrice(todayRevenueTotal)}
            </strong>
            <span className="text-[0.6875rem] text-zinc-400 font-medium">
              ({todayList.length}건 확정)
            </span>
          </div>

          <span className="text-zinc-300 dark:text-zinc-700 hidden sm:inline">|</span>

          <div className="flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-zinc-500 dark:text-zinc-400">이번 달 누적:</span>
            <strong className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatPrice(monthRevenueTotal)}
            </strong>
          </div>
        </div>

        {/* Right: Main View Tabs */}
        <div className="inline-flex rounded-xl bg-zinc-100 dark:bg-zinc-800 p-1 border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveMainTab("schedule")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeMainTab === "schedule"
                ? "bg-white dark:bg-zinc-900 text-foreground font-bold shadow-2xs"
                : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            <Calendar className="h-3.5 w-3.5 text-emerald-600" />
            <span>오늘 예약 스케줄 ({todayList.length}건)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMainTab("analytics")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeMainTab === "analytics"
                ? "bg-white dark:bg-zinc-900 text-foreground font-bold shadow-2xs"
                : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5 text-blue-600" />
            <span>경영 분석 & 매출 대시보드 📊</span>
          </button>
        </div>
      </div>

      {activeMainTab === "analytics" ? (
        /* [10단계] 실시간 매출 & 경영 분석 대시보드 뷰 */
        <AnalyticsDashboard
          reservations={allReservationsForAnalytics}
          shopName={shop.name}
          menuItems={shop.menuItems}
        />
      ) : (
        /* 기본: 예약 스케줄 및 실시간 현황 뷰 */
        <>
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
                  {completedCount}건
                </p>
                <p className="mt-2 flex items-center justify-between text-xs text-[#6B7280] dark:text-zinc-400">
                  <span>예약 조율 완료</span>
                  <span className="font-medium text-[#10B981]">상세보기 →</span>
                </p>
              </div>
            </Link>

            {/* Card 2: 진행 중 */}
            <Link
              href="/admin/conversations?filter=ai-coordinating"
              className="group relative overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs transition-all hover:border-blue-500/50 hover:shadow-md cursor-pointer"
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
                  <span>체크온 응대 중</span>
                  <span className="font-medium text-blue-600 dark:text-blue-400">상세보기 →</span>
                </p>
              </div>
            </Link>

            {/* Card 3: 확인 필요 */}
            <Link
              href="/admin/conversations?filter=owner-review"
              className="group relative overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs transition-all hover:border-amber-500/50 hover:shadow-md cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400 ring-1 ring-amber-600/20">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" /> 확인
                  필요
                </span>
                <div className="flex items-center gap-1">
                  {needsOwner > 0 && <span className="h-2 w-2 rounded-full bg-amber-500" />}
                  <ChevronRight className="h-4 w-4 text-[#9CA3AF] transition-transform group-hover:translate-x-1" />
                </div>
              </div>
              <div className="mt-4">
                <p className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111111] dark:text-white tabular-nums">
                  {needsOwner}건
                </p>
                <p className="mt-2 flex items-center justify-between text-xs text-[#6B7280] dark:text-zinc-400">
                  <span>대표님 확인 대기</span>
                  <span className="font-medium text-amber-600 dark:text-amber-400">
                    바로 확인 →
                  </span>
                </p>
              </div>
            </Link>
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
                  <span>
                    오늘 등록 예약{" "}
                    <strong className="font-semibold text-foreground">{todayList.length}건</strong>
                  </span>
                  {needsOwner > 0 && (
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      · 확인 필요 {needsOwner}건
                    </span>
                  )}
                  {memoCount > 0 && (
                    <span className="font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                      · 특이사항 메모 {memoCount}건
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
                      <span>특이사항 메모</span>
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

            {/* Reservations Schedule List - Intuitive Timeline Card UI with Scrollbar */}
            <div className="space-y-3 max-h-[520px] sm:max-h-[580px] overflow-y-auto pr-1.5 custom-scrollbar">
              {filteredSchedule.map((r) => {
                const isReview = r.status === "owner-review";
                const isCoordinating = r.status === "ai-coordinating";
                const isDone = r.status === "done" || r.status === "coordinated";
                const tags = getReservationTags(r);

                return (
                  <div
                    key={r.id}
                    className={`relative overflow-hidden rounded-2xl border transition-all duration-200 ${
                      isReview
                        ? "border-amber-300 dark:border-amber-700/80 bg-amber-50/50 dark:bg-amber-950/20 shadow-xs"
                        : "border-border/80 dark:border-zinc-800 bg-white dark:bg-[#121215] hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-xs"
                    }`}
                  >
                    {/* Left Vertical Status Stripe */}
                    <div
                      className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                        isReview ? "bg-amber-500" : isDone ? "bg-emerald-500" : "bg-blue-500"
                      }`}
                    />

                    <div className="p-4 sm:p-5 pl-5 sm:pl-6">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        {/* Left: Time Anchor + Main Details */}
                        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                          {/* 1. Time Block (Anchor for quick scanning) */}
                          <div className="flex flex-col items-center justify-center min-w-[70px] sm:min-w-[78px] py-2 px-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 text-center shrink-0">
                            <span className="text-base sm:text-lg font-black font-mono tracking-tight text-foreground tabular-nums">
                              {r.time}
                            </span>
                            <span className="text-[0.6875rem] font-semibold text-subtle flex items-center gap-0.5 mt-0.5">
                              <Clock className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>{r.duration || "60분"}</span>
                            </span>
                          </div>

                          {/* 2. Customer & Treatment Info Hierarchy */}
                          <div className="min-w-0 flex-1 space-y-1.5">
                            {/* Row 1: Customer Name + CRM Tier Badge + Phone + Link */}
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-base font-extrabold text-foreground shrink-0">
                                {r.customer} 님
                              </span>

                              {/* Customer CRM Tier & Visit Count Badge */}
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.6875rem] font-bold border whitespace-nowrap shrink-0 ${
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

                              {r.customerPhone && (
                                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800 px-1.5 py-0.5 rounded border border-zinc-200/60 dark:border-zinc-700/60 whitespace-nowrap shrink-0">
                                  {r.customerPhone}
                                </span>
                              )}

                              <Link
                                href={`/admin/customers?search=${encodeURIComponent(r.customer)}`}
                                className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap shrink-0"
                                title="고객 특이사항 및 히스토리"
                              >
                                <User className="h-2.5 w-2.5 shrink-0" />
                                <span>고객 카드</span>
                              </Link>
                            </div>

                            {/* Row 2: Treatment summary */}
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5 break-keep">
                                <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span>{getReservationSummary(r)}</span>
                              </p>
                            </div>

                            {/* Row 3: Clean Core Hashtags as crisp badges */}
                            {tags.slice(0, 3).length > 0 && (
                              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                {tags.slice(0, 3).map((t, idx) => {
                                  const category = getTagCategory(t);
                                  const badgeClass = getTagBadgeClass(category);
                                  return (
                                    <span
                                      key={idx}
                                      className={`text-[0.6875rem] font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${badgeClass}`}
                                    >
                                      #{t}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Price & Status & Quick Action Button */}
                        <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2.5 md:pt-0 border-t md:border-t-0 border-zinc-100 dark:border-zinc-800/80">
                          <div className="text-left md:text-right shrink-0">
                            <p className="text-base sm:text-lg font-black text-foreground tabular-nums whitespace-nowrap">
                              {formatPrice(r.price)}
                            </p>
                            <div className="mt-0.5 flex md:justify-end whitespace-nowrap shrink-0">
                              <StatusPill status={r.status} />
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-1.5 pl-2 shrink-0 flex-nowrap">
                            {isReview && (
                              <button
                                type="button"
                                onClick={() => handleApproveToday(r)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                              >
                                <Check className="h-3.5 w-3.5 shrink-0" />
                                <span className="whitespace-nowrap">예약 승인</span>
                              </button>
                            )}

                            {isCoordinating && (
                              <Link
                                href="/admin/conversations"
                                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 px-3 py-2 text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-all shadow-2xs whitespace-nowrap shrink-0"
                              >
                                <span className="whitespace-nowrap">대화 확인</span>
                                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Callout Note (특이사항 / 전달사항 메모 - 핵심만 추출) */}
                      {extractCoreReservationNote(r.note) && (
                        <div
                          className={`mt-3 flex items-start gap-2.5 rounded-xl p-2.5 sm:p-3 text-xs border ${
                            isReview
                              ? "bg-amber-100/70 dark:bg-amber-950/40 border-amber-300/80 dark:border-amber-700/80 text-amber-900 dark:text-amber-100"
                              : "bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
                          }`}
                        >
                          <AlertCircle
                            className={`h-4 w-4 shrink-0 mt-0.5 ${isReview ? "text-amber-600 dark:text-amber-400" : "text-zinc-500"}`}
                          />
                          <div className="min-w-0 flex-1 leading-relaxed break-keep">
                            <strong className="font-bold mr-1.5">
                              {isReview ? "확인 필요 사항:" : "고객 요청 / 특이사항:"}
                            </strong>
                            <span>{extractCoreReservationNote(r.note)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredSchedule.length === 0 &&
                (todayList.length === 0 && isRegistered ? (
                  <div className="rounded-2xl border border-dashed border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 p-8 text-center space-y-4 my-2">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 shadow-2xs">
                      <Store className="h-7 w-7" />
                    </div>
                    <div className="max-w-md mx-auto space-y-1.5">
                      <h3 className="text-base font-bold text-[#111111] dark:text-white">
                        🎉 {shop.name} 대표님, 첫 예약 받을 준비가 완료되었습니다!
                      </h3>
                      <p className="text-xs text-[#6B7280] dark:text-zinc-400 leading-relaxed">
                        아직 접수된 오늘 예약이 없습니다. 대표님의 고유 예약 링크를 복사하여
                        인스타그램 프로필이나 카카오톡 채널에 등록해 보세요. 고객이 체크온과 나눈
                        예약이 이곳에 실시간으로 연동됩니다.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={handleCopyShopLink}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
                      >
                        {linkCopied ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{linkCopied ? "예약 링크 복사 완료 ✓" : "내 예약 링크 복사"}</span>
                      </button>
                      <Link
                        href={`/${shop.slug}`}
                        target="_blank"
                        className="flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-emerald-500/60 px-4 py-2.5 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>고객 예약 화면 열기</span>
                      </Link>
                      <Link
                        href="/admin/settings"
                        className="flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-emerald-500/60 px-4 py-2.5 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                      >
                        <span>매장 규칙 설정 →</span>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="py-10 text-center text-xs text-zinc-500">
                    해당 필터 조건에 맞는 예약이 없습니다.
                  </div>
                ))}
            </div>
          </div>

          {/* 2. Secondary Grid: Left Recent Inquiries vs Right Needs Attention Card */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Recent Inquiries (최근 문의 Table) with Scrollbar */}
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs lg:col-span-7 flex flex-col">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-4 shrink-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-white">
                    최근 문의
                  </h2>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                    {displayInquiries.length}건
                  </span>
                </div>
                <Link
                  href="/admin/conversations"
                  className="text-xs font-semibold text-[#10B981] hover:text-emerald-700 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors px-2 py-1 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                >
                  전체 대화창 <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-2 flex-1">
                {isRegistered && customerConvs.length === 0 ? (
                  <div className="py-12 text-center text-xs text-zinc-500">
                    <MessageSquare className="h-7 w-7 mx-auto mb-2 text-zinc-300 dark:text-zinc-600" />
                    <p className="font-semibold text-zinc-700 dark:text-zinc-300">
                      아직 접수된 고객 대화가 없습니다
                    </p>
                    <p className="mt-1 text-zinc-400">
                      대표님의 고유 예약 링크를 공유하면 고객이 나눈 문의와 예약이 실시간으로
                      연동됩니다.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-[380px] sm:max-h-[420px] overflow-y-auto pr-1 divide-y divide-[#F3F4F6] dark:divide-zinc-800 custom-scrollbar">
                    {displayInquiries.map((inq) => (
                      <Link
                        key={inq.id}
                        href={inq.href}
                        className="flex items-center justify-between py-3.5 px-2 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/50 rounded-xl transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0 pr-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#111111] dark:bg-white text-xs font-bold text-white dark:text-zinc-900 shadow-2xs group-hover:scale-105 transition-transform">
                            {inq.avatar}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-[#111111] dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                {inq.customer}
                              </p>
                              <span className="text-[11px] text-[#9CA3AF] dark:text-zinc-500 tabular-nums">
                                {inq.time}
                              </span>
                            </div>
                            <p className="text-xs text-[#6B7280] dark:text-zinc-400 truncate max-w-[200px] sm:max-w-xs md:max-w-md">
                              {inq.preview}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-2">
                          {inq.statusType === "done" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                              {inq.status}
                            </span>
                          )}
                          {inq.statusType === "coordinating" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 px-2.5 py-0.5 text-xs font-bold text-blue-700 dark:text-blue-400">
                              {inq.status}
                            </span>
                          )}
                          {inq.statusType === "review" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                              {inq.status}
                            </span>
                          )}
                          {inq.statusType === "idle" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                              {inq.status}
                            </span>
                          )}
                          <ChevronRight className="h-4 w-4 text-zinc-400 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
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
                      대표님 확인 필요
                    </h2>
                  </div>
                  <span className="rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                    {isRegistered ? `${needsOwner}건 대기` : "1건 대기"}
                  </span>
                </div>

                {isRegistered && needsOwner === 0 ? (
                  <div className="py-12 text-center text-xs text-zinc-500">
                    <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-emerald-500" />
                    <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                      확인 대기 중인 문의나 예약이 없습니다
                    </p>
                    <p className="mt-1 text-zinc-400">모든 일정이 원활히 조율되고 있습니다.</p>
                  </div>
                ) : (
                  <div className="space-y-3 mt-4">
                    {/* 1. Customer Direct Inquiry Review Box (if any) */}
                    {reviewConvs > 0 && customerConvs.find((c) => c.status === "owner-review") && (
                      <div className="rounded-xl border border-amber-300 dark:border-amber-800/80 bg-white dark:bg-[#121215] p-4.5 space-y-3 shadow-2xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
                              {customerConvs
                                .find((c) => c.status === "owner-review")!
                                .customer.slice(0, 1)}
                            </div>
                            <span className="text-sm font-bold text-[#111111] dark:text-white">
                              {customerConvs.find((c) => c.status === "owner-review")!.customer}{" "}
                              고객님
                            </span>
                          </div>
                          <span className="text-xs text-amber-700 dark:text-amber-400 font-bold bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 rounded-md">
                            고객 직접 문의
                          </span>
                        </div>

                        <div className="space-y-1.5 text-xs text-[#4B5563] dark:text-zinc-300">
                          <p className="bg-amber-50/80 dark:bg-amber-950/40 p-2.5 rounded-lg border border-amber-200/80 dark:border-amber-800/60 leading-relaxed font-medium text-amber-950 dark:text-amber-100">
                            &quot;
                            {customerConvs.find((c) => c.status === "owner-review")!.lastMessage}
                            &quot;
                          </p>
                          {customerConvs.find((c) => c.status === "owner-review")!
                            .customerPhone && (
                            <p className="text-[11px] text-zinc-500">
                              연락처:{" "}
                              <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
                                {
                                  customerConvs.find((c) => c.status === "owner-review")!
                                    .customerPhone
                                }
                              </span>
                            </p>
                          )}
                        </div>

                        <Link
                          href="/admin/conversations?filter=owner-review"
                          className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>문의 대화 확인 및 직접 답변하기 →</span>
                        </Link>
                      </div>
                    )}

                    {/* 2. Reservation Review Box (if any or demo) */}
                    {(!isRegistered || todayList.some((r) => r.status === "owner-review")) && (
                      <div className="rounded-xl border border-amber-200/70 dark:border-amber-800/60 bg-white dark:bg-[#121215] p-4.5 space-y-3 shadow-2xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 dark:bg-white text-xs font-bold text-white dark:text-zinc-900">
                              {isRegistered && todayList.find((r) => r.status === "owner-review")
                                ? todayList
                                    .find((r) => r.status === "owner-review")!
                                    .customer.slice(0, 1)
                                : "박"}
                            </div>
                            <span className="text-sm font-bold text-[#111111] dark:text-white">
                              {isRegistered && todayList.find((r) => r.status === "owner-review")
                                ? `${todayList.find((r) => r.status === "owner-review")!.customer} 고객님`
                                : "박서연 고객님"}
                            </span>
                          </div>
                          <span className="text-xs text-amber-700 dark:text-amber-400 font-semibold bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-md">
                            시간 겹침 확인
                          </span>
                        </div>

                        <div className="space-y-1.5 text-xs text-[#4B5563] dark:text-zinc-300">
                          <p>
                            <strong className="text-[#111111] dark:text-white">요청 시술:</strong>{" "}
                            {isRegistered && todayList.find((r) => r.status === "owner-review")
                              ? todayList.find((r) => r.status === "owner-review")!.menu
                              : "이달의 아트 + 파츠 추가 (약 120분)"}
                          </p>
                          <p>
                            <strong className="text-[#111111] dark:text-white">희망 일시:</strong>{" "}
                            {isRegistered && todayList.find((r) => r.status === "owner-review")
                              ? `오늘 ${todayList.find((r) => r.status === "owner-review")!.time}`
                              : "오늘 17:00"}
                          </p>
                          <p className="text-[#DC2626] dark:text-red-400 font-medium bg-red-50 dark:bg-red-950/40 p-2 rounded-lg border border-red-100 dark:border-red-900/40">
                            {isRegistered && todayList.find((r) => r.status === "owner-review")
                              ? cleanReservationNoteText(
                                  todayList.find((r) => r.status === "owner-review")!.note,
                                ) || "일정 조율 필요"
                              : "기존 18:00 예약과 30분 겹칠 가능성이 있어 자동 확정하지 않고 대표님 확인으로 분류했습니다."}
                          </p>
                        </div>

                        {confirmed && (
                          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/50 p-2.5 text-center text-xs font-semibold text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            ✓ 17:00 예약이 승인되어 고객에게 안내 메시지가 전송되었습니다.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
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
                      href="/admin/conversations?filter=owner-review"
                      className="flex h-11 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-6 text-sm font-medium text-[#111111] dark:text-zinc-100 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-zinc-100 dark:hover:bg-zinc-700 shadow-2xs hover:shadow-sm"
                    >
                      확인 필요 문의 보기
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
        </>
      )}
    </div>
  );
}
