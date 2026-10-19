import { statusLabel, type ReservationStatus } from "@/lib/demo-data";

const statusStyles: Record<ReservationStatus, string> = {
  done: "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-600/20 dark:ring-emerald-500/30",
  coordinated:
    "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-600/20 dark:ring-emerald-500/30",
  "ai-coordinating":
    "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 ring-1 ring-blue-600/20 dark:ring-blue-500/30",
  "owner-review":
    "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 ring-1 ring-amber-600/20 dark:ring-amber-500/30",
  failed:
    "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 ring-1 ring-red-600/20 dark:ring-red-500/30",
};

export function StatusPill({ status }: { status: ReservationStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap transition-colors ${
        statusStyles[status] || "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
      }`}
    >
      {statusLabel[status]}
    </span>
  );
}
