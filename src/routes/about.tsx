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
          "CheckOn은 시술 중에도 고객 문의를 받고 예약 조건을 조율해 예약 직전까지 정리해두는 예약 파트너 서비스입니다.",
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
    <div className="flex min-h-screen flex-col bg-white dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 transition-colors">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-5 pt-20 pb-16 sm:px-8 sm:pt-28 sm:pb-20">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-600/20">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            서비스 소개
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111111] dark:text-white mt-6 max-w-2xl leading-tight break-keep">
            시술에 집중하는 동안
            <br />
            예약은 정리되어 있습니다.
          </h1>
          <p className="mt-7 max-w-lg text-base leading-[1.85] text-[#4B5563] dark:text-zinc-300 sm:text-lg break-keep">
            CheckOn은 고객 문의부터 예약 조건 조율까지 대신 처리하고, 원장님에게는 확인이 필요한
            것만 남깁니다.
          </p>
        </section>

        <section className="border-t border-[#E5E7EB] dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40">
          <div className="mx-auto grid max-w-5xl gap-x-16 gap-y-12 px-5 py-20 sm:grid-cols-2 sm:px-8 sm:py-24">
            {points.map((p) => (
              <div
                key={p.title}
                className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-6 shadow-2xs"
              >
                <h2 className="text-lg font-bold text-[#111111] dark:text-zinc-100 break-keep">
                  {p.title}
                </h2>
                <p className="mt-3 text-sm leading-[1.85] text-[#4B5563] dark:text-zinc-400 break-keep">
                  {p.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-[#E5E7EB] dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-950/20">
          <div className="mx-auto max-w-5xl px-5 py-20 sm:px-8 sm:py-24">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#111111] dark:text-white max-w-2xl break-keep leading-tight">
              저희는 오직 사장님의 편의만을 고민했습니다.
            </h2>
            <p className="mt-4 max-w-2xl text-base sm:text-lg leading-[1.8] text-[#4B5563] dark:text-zinc-300 break-keep">
              어렵고 복잡한 기존 서비스들과 달리, 사장님이 번거로운 업무 없이 매장 운영에만 집중하실
              수 있도록 최선의 환경을 제공합니다.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/experience"
                className="inline-flex h-12 items-center justify-center rounded-full bg-[#111111] dark:bg-white px-8 text-[0.9375rem] font-medium text-white dark:text-zinc-900 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black dark:hover:bg-zinc-200 shadow-sm hover:shadow-md"
              >
                AI 예약 체험하기 →
              </Link>
              <Link
                to="/login"
                className="inline-flex h-12 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-900 px-8 text-[0.9375rem] font-medium text-[#111111] dark:text-zinc-100 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-zinc-100 dark:hover:bg-zinc-800 shadow-2xs hover:shadow-sm"
              >
                CheckOn 시작하기
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
