import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { StatusPill } from "@/components/StatusPill";
import {
  formatPrice,
  statusLabel,
  todayReservations,
  upcomingReservations,
  type ReservationStatus,
} from "@/lib/demo-data";

export const Route = createFileRoute("/admin/reservations")({
  head: () => ({
    meta: [
      { title: "예약 관리 — Call2Me 사업자" },
      {
        name: "description",
        content: "AI 조율 중부터 예약 완료까지, 예약 상태를 한눈에 확인하고 관리합니다.",
      },
      { property: "og:title", content: "예약 관리 — Call2Me 사업자" },
      { property: "og:description", content: "예약 상태를 한눈에 확인하고 관리합니다." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Reservations,
});

const filters: ("all" | ReservationStatus)[] = [
  "all",
  "ai-coordinating",
  "coordinated",
  "smart-handoff",
  "owner-review",
  "done",
  "failed",
];

function Reservations() {
  const [filter, setFilter] = useState<"all" | ReservationStatus>("all");
  const all = [...todayReservations, ...upcomingReservations];
  const rows = filter === "all" ? all : all.filter((r) => r.status === filter);

  return (
    <div>
      <h1 className="display-lg">예약</h1>
      <p className="mt-3 text-sm text-body">
        조율 단계에 따라 상태가 구분됩니다. 확인이 필요한 예약부터 처리해주세요.
      </p>

      <div className="mt-8 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`h-10 rounded-full border px-4 text-sm transition-colors ${
              filter === f
                ? "border-foreground bg-primary text-primary-foreground"
                : "border-border bg-card text-body hover:border-foreground"
            }`}
          >
            {f === "all" ? "전체" : statusLabel[f]}
          </button>
        ))}
      </div>

      <ul className="mt-6 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {rows.map((r) => (
          <li key={r.id} className="px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="w-24 text-sm text-subtle">{r.date}</span>
              <span className="w-14 text-sm tabular-nums text-foreground">{r.time}</span>
              <span className="w-16 text-sm text-foreground">{r.customer}</span>
              <span className="flex-1 text-sm text-body">{r.menu}</span>
              <span className="text-sm tabular-nums text-body">{formatPrice(r.price)}</span>
              <StatusPill status={r.status} />
            </div>
            {r.note ? <p className="mt-2 text-xs text-subtle">{r.note}</p> : null}
          </li>
        ))}
        {rows.length === 0 ? (
          <li className="px-6 py-10 text-center text-sm text-subtle">해당 상태의 예약이 없습니다.</li>
        ) : null}
      </ul>
    </div>
  );
}
