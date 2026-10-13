import { statusLabel, type ReservationStatus } from "@/lib/demo-data";

const statusStyles: Record<ReservationStatus, string> = {
  done: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  coordinated: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  "smart-handoff": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  "ai-coordinating": "bg-blue-50 text-blue-700 ring-1 ring-blue-600/20",
  "owner-review": "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
  failed: "bg-red-50 text-red-700 ring-1 ring-red-600/20",
};

export function StatusPill({ status }: { status: ReservationStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap transition-colors ${
        statusStyles[status] || "bg-zinc-100 text-zinc-600"
      }`}
    >
      {statusLabel[status]}
    </span>
  );
}
