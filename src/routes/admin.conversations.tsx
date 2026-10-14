import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/StatusPill";
import { conversations, conversationStages } from "@/lib/demo-data";

export const Route = createFileRoute("/admin/conversations")({
  head: () => ({
    meta: [
      { title: "대화 관리 — CheckOn 사업자" },
      {
        name: "description",
        content: "고객 대화와 예약 진행 단계를 함께 확인합니다.",
      },
      { property: "og:title", content: "대화 관리 — CheckOn 사업자" },
      { property: "og:description", content: "고객 대화와 예약 진행 단계를 함께 확인합니다." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Conversations,
});

function Conversations() {
  const [activeId, setActiveId] = useState(conversations[0]?.id);
  const active = conversations.find((c) => c.id === activeId) ?? conversations[0];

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
                  className={`block h-auto w-full min-w-0 whitespace-normal p-4 text-left transition-colors ${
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
                className="h-11 rounded-full bg-[#111111] dark:bg-emerald-500 px-6 text-sm font-medium text-white dark:text-zinc-950 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black dark:hover:bg-emerald-400 hover:text-white shadow-xs hover:shadow-md"
              >
                예약 확정하기
              </Button>
              <Button
                variant="plain"
                className="h-11 rounded-full border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-6 text-sm font-medium text-[#111111] dark:text-zinc-200 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:text-[#111111] dark:hover:text-white hover:border-zinc-400 dark:hover:border-zinc-600 shadow-2xs hover:shadow-sm"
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
