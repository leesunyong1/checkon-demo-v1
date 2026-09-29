import { statusLabel, statusTone, type ReservationStatus } from "@/lib/demo-data";

export function StatusPill({ status }: { status: ReservationStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs whitespace-nowrap ${statusTone[status]}`}
    >
      {statusLabel[status]}
    </span>
  );
}
