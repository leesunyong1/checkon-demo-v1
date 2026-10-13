import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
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
      { title: "예약 관리 — CheckOn 사업자" },
      {
        name: "description",
        content: "조율 중부터 예약 완료까지, 예약 상태를 한눈에 확인하고 관리합니다.",
      },
      { property: "og:title", content: "예약 관리 — CheckOn 사업자" },
      { property: "og:description", content: "예약 상태를 한눈에 확인하고 관리합니다." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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
    <div className="space-y-6">
      <div className="border-b border-[#E5E7EB] pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">예약 관리</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          조율 단계에 따라 상태가 구분됩니다. 확인이 필요한 예약부터 처리해주세요.
        </p>
      </div>

      {/* Filter Pill Tabs */}
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <Button
            variant="plain"
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`h-9 rounded-full px-4 text-xs font-semibold transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] ${
              filter === f
                ? "bg-[#111111] text-white shadow-xs"
                : "border border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#111111] hover:text-[#111111] hover:bg-zinc-50"
            }`}
          >
            {f === "all" ? "전체" : statusLabel[f]}
          </Button>
        ))}
      </div>

      {/* Reservation List Card */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden shadow-2xs">
        <ul className="divide-y divide-[#F3F4F6]">
          {rows.map((r) => (
            <li key={r.id} className="p-4 sm:p-5 hover:bg-zinc-50/50 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-y-2">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <span className="w-20 text-xs font-medium text-[#6B7280]">{r.date}</span>
                  <span className="w-14 text-sm font-semibold tabular-nums text-[#111111]">
                    {r.time}
                  </span>
                  <span className="w-16 text-sm font-medium text-[#111111]">{r.customer}</span>
                  <span className="text-sm text-[#4B5563]">{r.menu}</span>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-sm font-bold tabular-nums text-[#111111]">
                    {formatPrice(r.price)}
                  </span>
                  <StatusPill status={r.status} />
                </div>
              </div>
              {r.note && (
                <p className="mt-2 text-xs text-[#9CA3AF] pl-0 sm:pl-39">메모: {r.note}</p>
              )}
            </li>
          ))}
          {rows.length === 0 ? (
            <li className="px-6 py-12 text-center text-sm text-[#9CA3AF]">
              해당 상태의 예약이 없습니다.
            </li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}
