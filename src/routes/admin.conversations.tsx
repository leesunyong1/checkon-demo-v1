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
    <div>
      <h1 className="display-lg">대화</h1>

      <div className="mt-8 grid min-w-0 gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <ul className="min-w-0 divide-y divide-border border-t border-foreground">
          {conversations.map((c) => (
            <li key={c.id}>
              <Button variant="plain"
                type="button"
                onClick={() => setActiveId(c.id)}
                className={`block h-auto w-full min-w-0 whitespace-normal px-5 py-4 text-left transition-colors ${
                  c.id === activeId ? "bg-accent" : "hover:bg-secondary"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-foreground">{c.customer}</span>
                  <span className="text-xs text-subtle">{c.updatedAt}</span>
                </div>
                <p className="mt-1.5 truncate text-xs text-body">{c.preview}</p>
                <div className="mt-2.5">
                  <StatusPill status={c.status} />
                </div>
              </Button>
            </li>
          ))}
        </ul>

        <div className="min-w-0 border-t border-foreground bg-card">
          <div className="border-b border-border px-3 py-5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-medium text-foreground">{active.customer}</h2>
              <StatusPill status={active.status} />
            </div>

            <ol className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-2">
              {conversationStages.map((stage, i) => {
                const reached = i <= active.stageIndex;
                return (
                  <li key={stage} className="flex items-center gap-2">
                    <span
                      className={`text-xs ${
                        i === active.stageIndex
                          ? "font-medium text-brand"
                          : reached
                            ? "text-foreground"
                            : "text-subtle"
                      }`}
                    >
                      {stage}
                    </span>
                    {i < conversationStages.length - 1 ? (
                      <span className="text-xs text-subtle">→</span>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="space-y-5 px-3 py-7 sm:px-6">
            {active.messages.map((m, i) => (
              <div key={i} className={m.from === "ai" ? "" : "flex justify-end"}>
                {m.from === "ai" ? (
                  <div className="max-w-[80%]">
                    <p className="mb-1 text-[0.625rem] tracking-normal text-subtle">CheckOn</p>
                    <p className="text-sm leading-[1.8] text-foreground">{m.text}</p>
                  </div>
                ) : (
                  <p className="max-w-[80%] rounded-lg bg-secondary px-4 py-2.5 text-sm leading-[1.7] text-body">
                    {m.text}
                  </p>
                )}
              </div>
            ))}
          </div>

          {active.status === "owner-review" ? (
            <div className="flex flex-wrap gap-2.5 border-t border-border px-3 py-5 sm:px-6">
              <Button variant="plain" className="h-12 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground">
                예약 확정
              </Button>
              <Button variant="plain" className="h-12 rounded-md border border-input px-6 text-sm font-medium text-foreground">
                다른 시간 제안
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
