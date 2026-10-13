import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "서비스 소개 — CheckOn" },
      {
        name: "description",
        content:
          "CheckOn는 시술 중에도 고객 문의를 받고 예약 조건을 조율해 예약 직전까지 정리해두는 예약 서비스입니다.",
      },
      { property: "og:title", content: "서비스 소개 — CheckOn" },
      {
        property: "og:description",
        content: "시술 중에도 문의를 받고 예약 조건을 조율해두는 예약 서비스.",
      },
    ],
  }),
  component: About,
});

const points = [
  {
    title: "놓친 문의가 없습니다",
    body: "손이 비지 않는 시간에도 문의는 그대로 접수되고, 답변이 이어집니다.",
  },
  {
    title: "조건까지 조율합니다",
    body: "제거 여부, 소요 시간, 버퍼, 브레이크타임을 반영해 실제 가능한 시간만 제안합니다.",
  },
  {
    title: "확인은 한 번",
    body: "정리된 예약 내용만 확인하면 됩니다. 되묻는 대화가 반복되지 않습니다.",
  },
  {
    title: "작게 시작할 수 있습니다",
    body: "1인 네일, 속눈썹, 에스테틱 샵에 맞춰 설정 항목을 최소한으로 유지했습니다.",
  },
];

function About() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-5 pt-20 pb-16 sm:px-8 sm:pt-28 sm:pb-20">
          <p className="eyebrow">서비스 소개</p>
          <h1 className="display-xl mt-6 max-w-2xl">
            시술에 집중하는 동안
            <br />
            예약은 정리되어 있습니다.
          </h1>
          <p className="mt-7 max-w-lg text-base leading-[1.85] text-body sm:text-lg">
            CheckOn는 고객 문의부터 예약 조건 조율까지 대신 처리하고, 원장님에게는 확인이 필요한
            것만 남깁니다.
          </p>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto grid max-w-5xl gap-x-16 gap-y-12 px-5 py-20 sm:grid-cols-2 sm:px-8 sm:py-24">
            {points.map((p) => (
              <div key={p.title}>
                <h2 className="text-xl font-medium">{p.title}</h2>
                <p className="mt-3 text-sm leading-[1.85] text-body">{p.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-5xl px-5 py-20 sm:px-8 sm:py-24">
            <h2 className="display-lg max-w-md">먼저 예약 경험을 확인해보세요.</h2>
            <Link
              to="/$shopSlug" params={{ shopSlug: "momonail" }}
              className="mt-10 inline-flex h-14 items-center justify-center rounded-md bg-primary px-8 text-[0.9375rem] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              예약하기
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
