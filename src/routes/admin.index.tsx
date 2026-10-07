import { createFileRoute, Link } from "@tanstack/react-router";
import { StatusPill } from "@/components/StatusPill";
import { todayReservations } from "@/lib/demo-data";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "오늘의 업무판 — Call2Me 사업자" },
      {
        name: "description",
        content: "오늘 예약, AI 조율 중인 문의, 원장님 확인이 필요한 예약을 한 화면에서 확인합니다.",
      },
      { property: "og:title", content: "오늘의 업무판 — Call2Me 사업자" },
      {
        property: "og:description",
        content: "오늘 예약과 확인이 필요한 예약을 한 화면에서.",
      },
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
      <h1 className="display-lg">Good morning, 원장님.</h1>

      <dl className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
        {[
          { label: "오늘 예약", value: `${todayReservations.length}건` },
          { label: "업무 파트너 조율 중", value: `${coordinating}건` },
          { label: "확인이 필요한 예약", value: `${needsOwner}건`, highlight: true },
        ].map((s) => (
          <div key={s.label} className="bg-card px-6 py-6">
            <dt className="text-xs text-subtle">{s.label}</dt>
            <dd
              className={`mt-2 text-3xl font-semibold ${s.highlight ? "text-brand" : "text-foreground"}`}
            >
              {s.value}
            </dd>
          </div>
        ))}
      </dl>

      <section className="mt-12">
        <div className="flex items-end justify-between">
          <h2 className="eyebrow">Today</h2>
          <Link to="/admin/reservations" className="text-sm text-subtle hover:text-foreground">
            전체 예약
          </Link>
        </div>

        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {todayReservations.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 sm:px-6"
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
        <div className="mt-4 rounded-lg border border-foreground bg-card p-6">
          <p className="text-sm text-subtle">15:30 · 이○○</p>
          <p className="mt-2 text-xl font-medium text-foreground">제거 + 젤 네일</p>
          <p className="mt-3 text-sm leading-[1.8] text-body">
            신규 고객이라 예약금 안내가 필요합니다. 업무 파트너가 조율한 내용을 확인해주세요.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <button className="h-12 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground">
              예약 확정
            </button>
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
