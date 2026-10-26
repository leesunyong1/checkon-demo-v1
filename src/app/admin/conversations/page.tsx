"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/StatusPill";
import { conversations, conversationStages } from "@/lib/demo-data";
import { useAuth } from "@/lib/auth-store";
import { useShopProfile, getCustomerBookings } from "@/lib/shop-store";
import { MessageSquare, Link as LinkIcon } from "lucide-react";
import Link from "next/link";

export default function Conversations() {
  const { user } = useAuth();
  const { shop } = useShopProfile(user?.uid);
  const isRegistered = !!shop.isRegistered;

  const [activeId, setActiveId] = useState(conversations[0]?.id);
  const active = conversations.find((c) => c.id === activeId) ?? conversations[0];

  // 매장 등록된 상태이고 실제 고객 대화가 아직 없는 경우: 깔끔한 빈 캔버스 Empty State
  if (isRegistered) {
    return (
      <div className="space-y-6">
        <div className="border-b border-[#E5E7EB] dark:border-zinc-800 pb-5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-zinc-100">
            고객 대화
          </h1>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-zinc-400">
            고객 문의와 실시간 조건 조율 진행 상태를 확인합니다.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-12 text-center shadow-2xs">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 mx-auto mb-4">
            <MessageSquare className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            아직 접수된 고객 대화가 없습니다
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto mt-2 leading-relaxed">
            대표님의 고유 예약 링크를 인스타그램 프로필이나 카카오톡 채널에 등록해 보세요. 고객이 AI 비서와 1:1로 나눈 일정 문의와 조건 조율 내역이 이곳에 실시간으로 표시됩니다.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-zinc-900 px-4 py-2.5 text-xs font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-all shadow-xs"
            >
              <LinkIcon className="h-3.5 w-3.5" />
              <span>고유 예약 링크 확인하기</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!active) return null;

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E7EB] dark:border-zinc-800 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-zinc-100">
          고객 대화
        </h1>
        <p className="mt-1 text-sm text-[#6B7280] dark:text-zinc-400">
          고객 문의와 실시간 조건 조율 진행 상태를 확인합니다.
        </p>
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        {/* Left Conversation List */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
          <div className="border-b border-[#E5E7EB] dark:border-zinc-800 px-5 py-3.5 bg-zinc-50/50 dark:bg-zinc-950/40">
            <span className="text-xs font-semibold text-[#374151] dark:text-zinc-300">
              대화 목록
            </span>
          </div>
          <ul className="divide-y divide-[#F3F4F6] dark:divide-zinc-800">
            {conversations.map((c) => (
              <li key={c.id}>
                <Button
                  variant="plain"
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className={`block h-auto w-full min-w-0 whitespace-normal p-4 text-left transition-colors cursor-pointer ${
                    c.id === activeId
                      ? "bg-zinc-50 dark:bg-zinc-800/60 border-l-3 border-[#10B981]"
                      : "hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100">
                      {c.customer}
                    </span>
                    <span className="text-xs text-[#9CA3AF] dark:text-zinc-500 tabular-nums">
                      {c.updatedAt}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-xs text-[#4B5563] dark:text-zinc-400">
                    {c.preview}
                  </p>
                  <div className="mt-2.5">
                    <StatusPill status={c.status} />
                  </div>
                </Button>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Chat View */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs flex flex-col justify-between">
          <div>
            {/* Header */}
            <div className="border-b border-[#E5E7EB] dark:border-zinc-800 px-5 py-4 sm:px-6 bg-zinc-50/40 dark:bg-zinc-950/40">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 font-semibold text-xs text-[#111111] dark:text-zinc-100">
                    {active.customer.slice(0, 1)}
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-zinc-100">
                    {active.customer}
                  </h2>
                </div>
                <StatusPill status={active.status} />
              </div>

              {/* Progress Stage Tracker */}
              <ol className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 pt-3 border-t border-[#E5E7EB] dark:border-zinc-800">
                {conversationStages.map((stage, i) => {
                  const reached = i <= active.stageIndex;
                  return (
                    <li key={stage} className="flex items-center gap-2">
                      <span
                        className={`text-xs ${
                          i === active.stageIndex
                            ? "font-semibold text-[#10B981]"
                            : reached
                              ? "text-[#111111] dark:text-zinc-200 font-medium"
                              : "text-[#9CA3AF] dark:text-zinc-500"
                        }`}
                      >
                        {stage}
                      </span>
                      {i < conversationStages.length - 1 ? (
                        <span className="text-xs text-[#D1D5DB] dark:text-zinc-600">→</span>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Messages Stream */}
            <div className="space-y-4 p-5 sm:p-6 bg-zinc-50/20 dark:bg-zinc-950/20 max-h-[460px] overflow-y-auto">
              {active.messages.map((m, i) => (
                <div
                  key={i}
                  className={m.from === "ai" ? "flex justify-start" : "flex justify-end"}
                >
                  {m.from === "ai" ? (
                    <div className="max-w-[85%] rounded-2xl rounded-tl-xs border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-800/80 p-4 shadow-2xs">
                      <p className="mb-1 text-[0.625rem] font-semibold tracking-wider text-[#10B981]">
                        CHECKON AI
                      </p>
                      <p className="text-sm leading-relaxed text-[#111111] dark:text-zinc-200">
                        {m.text}
                      </p>
                    </div>
                  ) : (
                    <div className="max-w-[85%] rounded-2xl rounded-tr-xs bg-[#111111] dark:bg-emerald-600 px-4 py-3 text-sm leading-relaxed text-white shadow-2xs">
                      {m.text}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Action Bottom */}
          {active.status === "owner-review" ? (
            <div className="flex flex-wrap gap-3 border-t border-[#E5E7EB] dark:border-zinc-800 p-4 sm:px-6 bg-zinc-50/50 dark:bg-zinc-950/40">
              <Button
                variant="plain"
                className="h-11 rounded-full bg-[#111111] dark:bg-emerald-500 px-6 text-sm font-medium text-white dark:text-zinc-950 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black dark:hover:bg-emerald-400 hover:text-white shadow-xs hover:shadow-md cursor-pointer"
              >
                예약 확정하기
              </Button>
              <Button
                variant="plain"
                className="h-11 rounded-full border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-6 text-sm font-medium text-[#111111] dark:text-zinc-200 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:text-[#111111] dark:hover:text-white hover:border-zinc-400 dark:hover:border-zinc-600 shadow-2xs hover:shadow-sm cursor-pointer"
              >
                다른 시간 제안
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
