import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/guide")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "FAQ — CheckOn" },
      {
        name: "description",
        content: "CheckOn 자주 묻는 질문(FAQ) 및 예약 안내입니다.",
      },
      { property: "og:title", content: "FAQ — CheckOn" },
      {
        property: "og:description",
        content: "자주 묻는 질문, 예약 방법, 예약금, 변경과 취소 안내.",
      },
    ],
  }),
  component: Guide,
});

const items = [
  {
    q: "어떻게 예약하나요?",
    a: "예약하기에서 원하는 시술을 고르고, 하고 싶은 내용을 그대로 적어주세요. 가능한 날짜와 시간을 안내해드립니다.",
  },
  {
    q: "예약금이 있나요?",
    a: "신규 고객은 예약금이 필요할 수 있습니다. 필요한 경우 예약 내용 확인 단계에서 함께 안내됩니다.",
  },
  {
    q: "시간이 맞지 않으면요?",
    a: "원하는 시간이 어렵다면 가까운 다른 시간을 다시 제안해드립니다. 대화 중에 바로 조율할 수 있습니다.",
  },
  {
    q: "변경이나 취소는요?",
    a: "예약 하루 전까지는 대화창에서 바로 변경하거나 취소할 수 있습니다. 당일 변경은 가게에 따라 달라집니다.",
  },
  {
    q: "원장님이 직접 확인하나요?",
    a: "조율이 끝난 예약은 원장님 화면에 정리되어 표시됩니다. 확인이 필요한 예약은 원장님이 직접 확인합니다.",
  },
];

function Guide() {
  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 transition-colors">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-5 pt-20 pb-12 sm:px-8 sm:pt-28 sm:pb-16">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-600/20">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            FAQ
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111111] dark:text-white mt-6 max-w-xl leading-tight break-keep">
            예약 전에 자주 묻는 것들,
            <br />
            짧게 정리했습니다.
          </h1>
        </section>

        <section className="border-t border-[#E5E7EB] dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 py-12 sm:py-16">
          <div className="mx-auto max-w-3xl px-5 sm:px-8 space-y-4">
            {items.map((it) => (
              <div
                key={it.q}
                className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-6 sm:p-7 shadow-2xs"
              >
                <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-zinc-100 break-keep">
                  {it.q}
                </h2>
                <p className="mt-2.5 text-sm leading-[1.8] text-[#4B5563] dark:text-zinc-400 break-keep">
                  {it.a}
                </p>
              </div>
            ))}
            <div className="pt-8 text-center sm:text-left">
              <Link
                to="/experience"
                className="inline-flex h-12 items-center justify-center rounded-full bg-[#111111] dark:bg-white px-8 text-[0.9375rem] font-medium text-white dark:text-zinc-900 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black dark:hover:bg-zinc-200 shadow-sm hover:shadow-md"
              >
                AI 예약 체험하기 →
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
