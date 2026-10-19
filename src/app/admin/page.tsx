"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Calendar,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  MessageSquare,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/StatusPill";
import { todayReservations, conversations } from "@/lib/demo-data";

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
  const coordinating = todayReservations.filter((r) => r.status === "ai-coordinating").length;
  const needsOwner = todayReservations.filter((r) => r.status === "owner-review").length;
  const [confirmed, setConfirmed] = useState(false);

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

      {/* Main Grid: Left Recent Inquiries vs Right Needs Attention Card */}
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

      {/* Today's Full Schedule Table */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-white">
              오늘 예약 현황
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-zinc-400">
              총 {todayReservations.length}건의 예약이 등록되어 있습니다.
            </p>
          </div>
          <Link
            href="/admin/reservations"
            className="text-xs font-medium text-[#6B7280] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white flex items-center gap-1 transition-colors"
          >
            전체 예약 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <ul className="divide-y divide-[#F3F4F6] dark:divide-zinc-800 mt-1">
          {todayReservations.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-y-2 py-4 hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 rounded-xl px-2 transition-colors"
            >
              <div className="flex items-center gap-4">
                <span className="w-14 text-sm font-semibold tabular-nums text-[#111111] dark:text-zinc-100">
                  {r.time}
                </span>
                <span className="w-16 text-sm font-medium text-[#111111] dark:text-zinc-100">
                  {r.customer}
                </span>
                <span className="text-sm text-[#4B5563] dark:text-zinc-300">{r.menu}</span>
              </div>

              <div className="flex items-center gap-3">
                {r.note && (
                  <span className="hidden sm:inline text-xs text-[#9CA3AF] dark:text-zinc-500 max-w-xs truncate">
                    {r.note}
                  </span>
                )}
                <StatusPill status={r.status} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
