import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/StatusPill";
import { todayReservations } from "@/lib/demo-data";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "오늘의 업무판 — CheckOn 사업자" },
      {
        name: "description",
        content: "오늘 예약, 조율 중인 문의, 원장님 확인이 필요한 예약을 한 화면에서 확인합니다.",
      },
      { property: "og:title", content: "오늘의 업무판 — CheckOn 사업자" },
      {
        property: "og:description",
        content: "오늘 예약과 확인이 필요한 예약을 한 화면에서.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Overview,
});

function Overview() {
  const coordinating = todayReservations.filter((r) => r.status === "ai-coordinating").length;
  const needsOwner = todayReservations.filter((r) => r.status === "owner-review").length;

  return (
    <div>
      <h1 className="display-lg">좋은 하루예요, 원장님.</h1>

      <dl className="mt-8 grid grid-cols-3 gap-4 border-y border-foreground sm:gap-8">
        {[
          { label: "오늘 예약", value: `${todayReservations.length}건` },
          { label: "업무 파트너 조율 중", value: `${coordinating}건` },
          { label: "확인이 필요한 예약", value: `${needsOwner}건`, highlight: true },
        ].map((s) => (
          <div key={s.label} className="py-6 sm:py-8">
            <dt className="text-xs text-subtle">{s.label}</dt>
            <dd
              className={`mt-3 text-3xl font-semibold tabular-nums ${s.highlight ? "text-brand" : "text-foreground"}`}
            >
              {s.value}
            </dd>
          </div>
        ))}
      </dl>

      <section className="mt-12">
        <div className="flex items-end justify-between">
          <h2 className="eyebrow">오늘</h2>
          <Link to="/admin/reservations" className="text-sm text-subtle hover:text-foreground">
            전체 예약
          </Link>
        </div>

        <ul className="mt-4 divide-y divide-border border-t border-foreground">
          {todayReservations.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-center gap-x-5 gap-y-3 py-5"
            >
              <span className="w-14 text-sm tabular-nums text-foreground">{r.time}</span>
              <span className="w-16 text-sm text-foreground">{r.customer}</span>
              <span className="flex-1 text-sm text-body">{r.menu}</span>
              {r.note ? (
                <span className="order-last w-full text-xs text-subtle sm:order-none sm:w-auto">
                  {r.note}
                </span>
              ) : null}
              <StatusPill status={r.status} />
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="eyebrow">확인이 필요한 예약</h2>
        <div className="mt-4 border-t border-foreground py-6">
          <p className="text-sm text-subtle">15:30 · 이○○</p>
          <p className="mt-2 text-xl font-medium text-foreground">제거 + 젤 네일</p>
          <p className="mt-3 text-sm leading-[1.8] text-body">
            신규 고객이라 예약금 안내가 필요합니다. 업무 파트너가 조율한 내용을 확인해주세요.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button variant="plain" className="h-12 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground">
              예약 확정
            </Button>
            <Link
              to="/admin/conversations"
              className="flex h-12 items-center rounded-md border border-input px-6 text-sm font-medium text-foreground"
            >
              대화 보기
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
